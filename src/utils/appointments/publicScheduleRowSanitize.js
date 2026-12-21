// ============================================
// Sanitiza linhas mínimas retornadas pela CF getPublicScheduleAppointments
// (trim, status canônico, horário HH:mm) para ACTIVE / filtros baterem com a agenda interna
// ============================================

import { APPOINTMENT_STATUS } from "../../constants/appointmentStatus";
import { normalizeTimeForComparison } from "../availability/slotUtils";

const CANONICAL_STATUSES = Object.values(APPOINTMENT_STATUS);

/**
 * Mapeia string de status (com trim / case) para valor canônico de appointmentStatus.js
 */
export function normalizeAppointmentStatusString(status) {
  if (status == null || typeof status !== "string") return "";
  const t = status.trim();
  if (!t) return "";
  const exact = CANONICAL_STATUSES.find((v) => v === t);
  if (exact) return exact;
  const ci = CANONICAL_STATUSES.find((v) => v.toLowerCase() === t.toLowerCase());
  return ci || t;
}

/**
 * @param {object} raw - objeto com date, time, status (e opcionais)
 * @returns {object | null} linha sanitizada ou null se inválida
 */
export function sanitizePublicAppointmentRow(raw) {
  if (!raw || typeof raw !== "object") return null;

  const date = typeof raw.date === "string" ? raw.date.trim() : "";
  const timeNorm = normalizeTimeForComparison(typeof raw.time === "string" ? raw.time : "");
  const status = normalizeAppointmentStatusString(raw.status);

  if (!date || !timeNorm || !status) return null;

  const appointmentType =
    raw.appointmentType === undefined || raw.appointmentType === null
      ? null
      : String(raw.appointmentType).trim() || null;

  const location =
    raw.location === undefined || raw.location === null
      ? null
      : String(raw.location).trim() || null;

  return {
    ...raw,
    date,
    time: timeNorm,
    status,
    appointmentType,
    location,
  };
}

/**
 * @param {Array} rows
 * @returns {Array<object>}
 */
export function sanitizePublicAppointmentsArray(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map(sanitizePublicAppointmentRow).filter(Boolean);
}
