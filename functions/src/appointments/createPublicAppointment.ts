/**
 * Cloud Function: createPublicAppointment
 * 
 * Secure backend endpoint for public appointment creation.
 * Validates all inputs server-side and prevents abuse.
 * 
 * Requirements:
 * - Validates slot exists in availability
 * - Validates slot is not already booked (active appointment)
 * - Validates slot belongs to correct doctor (via slug)
 * - Enforces plan limits (monthly consultation limit)
 * - Creates appointment atomically
 * 
 * Security Model:
 * - Never trusts frontend data
 * - All validation happens server-side
 * - Firestore rules block direct client creation
 */

import { onCall } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import * as admin from 'firebase-admin';
import { publicWebCallableOptions } from '../constants/callablePublicAccess';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// Constants
const FREE_PLAN_MONTHLY_LIMIT = 10;
const ACTIVE_STATUSES = ['Confirmado', 'Pendente', 'Msg enviada'];

// Helper: Get slot time (handles both string and object formats)
function getSlotTime(slot: any): string | null {
  if (typeof slot === 'string') return slot;
  if (typeof slot === 'object' && slot?.time) return slot.time;
  return null;
}

// Helper: Check if appointment status is active
function isActiveStatus(status: string): boolean {
  return ACTIVE_STATUSES.includes(status);
}

/**
 * Validate and create public appointment
 */
export const createPublicAppointment = onCall(publicWebCallableOptions, async (request) => {
    try {
      const {
        doctorSlug,
        date,
        time,
        patientName,
        patientWhatsapp,
        appointmentType,
        location,
      } = request.data;

      // ========================================
      // INPUT VALIDATION
      // ========================================
      if (!doctorSlug || typeof doctorSlug !== 'string') {
        throw new Error('doctorSlug é obrigatório');
      }

      if (!date || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new Error('Data inválida. Use formato YYYY-MM-DD');
      }

      if (!time || typeof time !== 'string' || !/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(time)) {
        throw new Error('Horário inválido. Use formato HH:mm');
      }

      // Validate appointment is not in the past
      const appointmentDateTime = new Date(`${date}T${time}:00`);
      const now = new Date();
      if (appointmentDateTime <= now) {
        throw new Error('Não é possível agendar consultas no passado');
      }

      if (!patientName || typeof patientName !== 'string' || patientName.trim().length === 0) {
        throw new Error('Nome do paciente é obrigatório');
      }

      if (!patientWhatsapp || typeof patientWhatsapp !== 'string') {
        throw new Error('WhatsApp do paciente é obrigatório');
      }

      // Clean WhatsApp (numbers only)
      const cleanWhatsapp = patientWhatsapp.replace(/\D/g, '');
      if (cleanWhatsapp.length < 10 || cleanWhatsapp.length > 15) {
        throw new Error('WhatsApp inválido');
      }

      // ========================================
      // GET DOCTOR BY SLUG
      // ========================================
      const doctorQuery = await db
        .collection('doctors')
        .where('slug', '==', doctorSlug)
        .limit(1)
        .get();

      if (doctorQuery.empty) {
        throw new Error('Médico não encontrado');
      }

      const doctorDoc = doctorQuery.docs[0];
      const doctorId = doctorDoc.id;
      const doctorData = doctorDoc.data();
      const doctorPlan = doctorData?.plan || 'free';

      // ========================================
      // VALIDATE PLAN LIMIT
      // ========================================
      if (doctorPlan === 'free') {
        // Calculate current month range
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const startDate = `${year}-${month}-01`;
        const endDate = `${year}-${month}-31`;

        // Query confirmed appointments for current month
        const appointmentsSnapshot = await db
          .collection('appointments')
          .where('doctorId', '==', doctorId)
          .where('status', '==', 'Confirmado')
          .get();

        const appointments = appointmentsSnapshot.docs.map((doc) => doc.data());
        const confirmedThisMonth = appointments.filter(
          (appointment) => appointment.date >= startDate && appointment.date <= endDate
        ).length;

        if (confirmedThisMonth >= FREE_PLAN_MONTHLY_LIMIT) {
          throw new Error(
            'Limite de consultas confirmadas do mês atingido. Entre em contato com o médico.'
          );
        }
      }

      // ========================================
      // VALIDATE SLOT EXISTS IN AVAILABILITY
      // ========================================
      const availabilityId = `${doctorId}_${date}`;
      const availabilityRef = db.collection('availability').doc(availabilityId);
      const availabilityDoc = await availabilityRef.get();

      if (!availabilityDoc.exists) {
        throw new Error('Horário não disponível');
      }

      const availabilityData = availabilityDoc.data();
      const slots = availabilityData?.slots || [];

      // Find slot (handles both string and object formats)
      const slotExists = slots.some((slot: any) => {
        const slotTime = getSlotTime(slot);
        return slotTime === time;
      });

      if (!slotExists) {
        throw new Error('Horário não disponível');
      }

      // ========================================
      // VALIDATE SLOT IS NOT ALREADY BOOKED
      // Note: Final check happens inside transaction for atomicity
      // ========================================

      // ========================================
      // VALIDATE APPOINTMENT TYPE & LOCATION
      // ========================================
      const appointmentTypeConfig = doctorData?.appointmentTypeConfig || {
        mode: 'disabled',
        fixedType: 'online',
        locations: [],
      };

      // Validate appointment type if provided
      if (appointmentType) {
        if (appointmentTypeConfig.mode === 'disabled') {
          throw new Error('Tipo de atendimento não configurado');
        }

        if (appointmentTypeConfig.mode === 'fixed') {
          if (appointmentType !== appointmentTypeConfig.fixedType) {
            throw new Error(`Tipo de atendimento deve ser ${appointmentTypeConfig.fixedType}`);
          }
        }

        // Validate location for presencial appointments
        if (appointmentType === 'presencial') {
          if (!location) {
            throw new Error('Local é obrigatório para atendimento presencial');
          }

          const validLocations = appointmentTypeConfig.locations || [];
          const locationExists = validLocations.some((loc: any) => loc.name === location);

          if (!locationExists) {
            throw new Error('Local inválido');
          }
        }
      }

      // ========================================
      // CALCULATE APPOINTMENT VALUE
      // ========================================
      // If appointmentType is not configured (disabled mode), use defaultValueSchedule
      let appointmentValue = doctorData?.defaultValueSchedule || 0;

      // If appointmentType is provided, use the specific values
      if (appointmentType) {
        if (appointmentType === 'presencial' && location) {
          const validLocations = appointmentTypeConfig.locations || [];
          
          // Try to find location (case-insensitive and trimmed)
          const locationTrimmed = location.trim();
          const selectedLocation = validLocations.find(
            (loc: any) => loc.name && loc.name.trim().toLowerCase() === locationTrimmed.toLowerCase()
          );
          
          logger.info('Searching for location', {
            requestedLocation: location,
            locationTrimmed,
            availableLocations: validLocations.map((loc: any) => ({
              name: loc.name,
              defaultValue: loc.defaultValue,
            })),
            foundLocation: selectedLocation ? {
              name: selectedLocation.name,
              defaultValue: selectedLocation.defaultValue,
            } : null,
          });
          
          if (selectedLocation) {
            // Use location's defaultValue if it exists and is not null/undefined
            if (selectedLocation.defaultValue !== undefined && selectedLocation.defaultValue !== null) {
              appointmentValue = Number(selectedLocation.defaultValue) || 0;
            } else {
              // Fallback to defaultValuePresencial
              appointmentValue = Number(appointmentTypeConfig.defaultValuePresencial) || 0;
            }
          } else {
            // Location not found, use defaultValuePresencial
            appointmentValue = Number(appointmentTypeConfig.defaultValuePresencial) || 0;
            logger.warn('Location not found, using defaultValuePresencial', {
              requestedLocation: location,
              defaultValuePresencial: appointmentTypeConfig.defaultValuePresencial,
            });
          }
          
          logger.info('Calculating presencial appointment value', {
            location,
            selectedLocation: selectedLocation ? { name: selectedLocation.name, defaultValue: selectedLocation.defaultValue } : null,
            defaultValuePresencial: appointmentTypeConfig.defaultValuePresencial,
            calculatedValue: appointmentValue,
          });
        } else if (appointmentType === 'online') {
          appointmentValue = Number(appointmentTypeConfig.defaultValueOnline) || 0;
        }
      }
      
      logger.info('Final appointment value calculated', {
        appointmentType,
        location,
        appointmentValue,
        defaultValueSchedule: doctorData?.defaultValueSchedule,
      });

      // ========================================
      // CREATE APPOINTMENT ATOMICALLY
      // ========================================
      const patientId = `${doctorId}_${cleanWhatsapp}`;

      // Use transaction to ensure atomicity
      // Note: Firestore transactions require all reads before writes
      // For queries, we validate before transaction, then use transaction for final check + write
      const appointmentRef = db.collection('appointments').doc();
      
      await db.runTransaction(async (transaction) => {
        // Re-validate slot is still available in transaction
        const availabilitySnapshot = await transaction.get(availabilityRef);
        if (!availabilitySnapshot.exists) {
          throw new Error('Horário não disponível');
        }

        // Query appointments within transaction to atomically check for conflicts
        // This prevents race conditions: if two requests run concurrently, only one will succeed
        const appointmentsQuery = db
          .collection('appointments')
          .where('doctorId', '==', doctorId)
          .where('date', '==', date)
          .where('time', '==', time);
        const appointmentsSnapshot = await transaction.get(appointmentsQuery);

        // Check for active bookings atomically
        const hasActiveBooking = appointmentsSnapshot.docs.some((doc) => {
          const appointment = doc.data();
          return isActiveStatus(appointment.status);
        });

        if (hasActiveBooking) {
          throw new Error('Este horário já foi agendado');
        }

        // Create appointment
        transaction.set(appointmentRef, {
          doctorId,
          patientId,
          patientName: patientName.trim(),
          patientWhatsapp: cleanWhatsapp,
          date,
          time,
          value: appointmentValue,
          status: 'Pendente',
          appointmentType: appointmentType || null,
          location: location || null,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      });

      logger.info('Appointment created successfully', {
        doctorId,
        doctorSlug,
        date,
        time,
        patientName: patientName.trim(),
        value: appointmentValue,
      });

      return {
        success: true,
        appointmentId: appointmentRef.id,
        message: 'Agendamento criado com sucesso',
        value: appointmentValue,
      };
    } catch (error: any) {
      logger.error('Error creating public appointment', {
        message: error.message,
        doctorSlug: request.data?.doctorSlug,
        date: request.data?.date,
        time: request.data?.time,
      });

      // Return user-friendly error message
      throw new Error(error.message || 'Erro ao criar agendamento. Tente novamente.');
    }
});
