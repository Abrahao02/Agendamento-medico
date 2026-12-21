import { describe, it, expect } from "vitest";
import {
  normalizeAppointmentStatusString,
  sanitizePublicAppointmentRow,
} from "./publicScheduleRowSanitize";
import { APPOINTMENT_STATUS } from "../../constants/appointmentStatus";

describe("publicScheduleRowSanitize", () => {
  it("normaliza status com case diferente", () => {
    expect(normalizeAppointmentStatusString("  confirmado  ")).toBe(
      APPOINTMENT_STATUS.CONFIRMED
    );
  });

  it("normaliza horário HH:mm:ss para HH:mm", () => {
    const row = sanitizePublicAppointmentRow({
      date: "2026-05-01",
      time: "09:30:00",
      status: "Confirmado",
    });
    expect(row).toMatchObject({
      date: "2026-05-01",
      time: "09:30",
      status: APPOINTMENT_STATUS.CONFIRMED,
    });
  });

  it("retorna null sem status ou time", () => {
    expect(sanitizePublicAppointmentRow({ date: "2026-05-01", time: "10:00" })).toBeNull();
    expect(sanitizePublicAppointmentRow({ date: "2026-05-01", status: "Pendente" })).toBeNull();
  });
});
