/**
 * Normaliza horário para comparação (HH:mm), aceitando H:mm ou HH:mm:ss.
 */
export const normalizeTimeForComparison = (time) => {
  if (time == null || typeof time !== "string") return "";
  const trimmed = time.trim();
  if (!trimmed) return "";
  const match = trimmed.match(/^([0-1]?[0-9]|2[0-3]):([0-5][0-9])(?::[0-5][0-9])?$/);
  if (!match) return trimmed;
  const h = String(Number(match[1])).padStart(2, "0");
  return `${h}:${match[2]}`;
};

export const timesEqual = (timeA, timeB) =>
  normalizeTimeForComparison(timeA) === normalizeTimeForComparison(timeB);

export const getSlotTime = (slot) => {
  if (typeof slot === "string") return slot;
  if (slot && typeof slot === "object" && slot.time) return slot.time;
  return null;
};

export const getSlotTimes = (slots = []) => slots.map(getSlotTime).filter(Boolean);

export const uniqueSlotTimes = (times = []) => Array.from(new Set(times));

export const sortSlotTimes = (times = []) => [...times].sort((a, b) => a.localeCompare(b));

export const combineSlotTimes = (slots = [], appointments = []) => {
  const slotTimes = getSlotTimes(slots);
  const appointmentTimes = appointments.map((appt) => appt.time).filter(Boolean);
  return sortSlotTimes(uniqueSlotTimes([...slotTimes, ...appointmentTimes]));
};

export const sortSlotsByTime = (slots = []) =>
  [...slots].sort((a, b) => {
    const timeA = getSlotTime(a) || "";
    const timeB = getSlotTime(b) || "";
    return timeA.localeCompare(timeB);
  });
