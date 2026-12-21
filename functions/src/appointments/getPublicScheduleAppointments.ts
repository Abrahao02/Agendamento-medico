/**
 * Cloud Function: getPublicScheduleAppointments
 *
 * Returns minimal appointment data for the public booking page (no PII).
 * Client-side Firestore reads are denied for unauthenticated users; this uses Admin SDK.
 */

import { onCall } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import * as admin from 'firebase-admin';
import { publicWebCallableOptions } from '../constants/callablePublicAccess';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

/** HH:mm a partir de HH:mm ou HH:mm:ss (alinha com slotUtils no app) */
function normalizeTimeForComparison(time: string): string {
  const trimmed = time.trim();
  const match = trimmed.match(/^([0-1]?[0-9]|2[0-3]):([0-5][0-9])(?::[0-5][0-9])?$/);
  if (!match) return trimmed;
  const h = String(Number(match[1])).padStart(2, '0');
  return `${h}:${match[2]}`;
}

type SanitizedPublicAppointment = {
  date: string;
  time: string;
  status: string;
  appointmentType: string | null;
  location: string | null;
};

export const getPublicScheduleAppointments = onCall(publicWebCallableOptions, async (request) => {
    try {
      const { doctorSlug } = request.data;

      if (!doctorSlug || typeof doctorSlug !== 'string') {
        throw new Error('doctorSlug é obrigatório');
      }

      const trimmedSlug = doctorSlug.trim();
      if (!trimmedSlug) {
        throw new Error('doctorSlug é obrigatório');
      }

      const doctorQuery = await db
        .collection('doctors')
        .where('slug', '==', trimmedSlug)
        .limit(1)
        .get();

      if (doctorQuery.empty) {
        throw new Error('Médico não encontrado');
      }

      const doctorId = doctorQuery.docs[0].id;

      const appointmentsSnapshot = await db
        .collection('appointments')
        .where('doctorId', '==', doctorId)
        .get();

      const appointments: SanitizedPublicAppointment[] = appointmentsSnapshot.docs.map((doc) => {
        const d = doc.data();
        const dateRaw = typeof d.date === 'string' ? d.date.trim() : '';
        const timeRaw = typeof d.time === 'string' ? d.time.trim() : '';
        const statusRaw = typeof d.status === 'string' ? d.status.trim() : '';
        const time = timeRaw ? normalizeTimeForComparison(timeRaw) : '';
        return {
          date: dateRaw,
          time,
          status: statusRaw,
          appointmentType:
            d.appointmentType === undefined || d.appointmentType === null
              ? null
              : String(d.appointmentType).trim() || null,
          location:
            d.location === undefined || d.location === null
              ? null
              : String(d.location).trim() || null,
        };
      }).filter((a) => a.date && a.time && a.status);

      return {
        success: true,
        appointments,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao carregar agenda pública';
      logger.error('getPublicScheduleAppointments error', { message });
      throw new Error(message);
    }
});
