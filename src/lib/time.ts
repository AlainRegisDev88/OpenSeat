import type { Day, HHMM, Moment } from "../types";

export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function toMin(t: HHMM): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

/** Formats minutes since the start of a day; values past 24:00 wrap to the next day. */
export function fmt(min: number): string {
  if (min === 1440) return "midnight";
  const w = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(w / 60);
  const m = w % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function duration(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function currentMoment(d = new Date()): Moment {
  return { day: d.getDay() as Day, minutes: d.getHours() * 60 + d.getMinutes(), live: true };
}
