import type { Day, Hours, LiveRoom, Moment, Room, RoomStatus } from "../types";
import { DAY_NAMES, duration, fmt, toMin } from "./time";

/** Sunset in Berekuso is ~18:00–18:20 all year; unlit rooms are unusable after this. */
export const SUNSET = toMin("18:15");
const SOON_THRESHOLD = 30;

/**
 * Exam days: where the revision schedule says "Closed", the room hosts exams.
 * It is never shown as closed — it is usable between sittings, within these hours.
 */
export const EXAM_DAY_HOURS: Hours = { open: "08:00", close: "22:00" };
export const EXAM_SITTINGS: [string, string][] = [["09:00", "12:00"], ["14:00", "17:00"]];

export const isExamDay = (room: Room, day: Day) => hoursOn(room, day) === null;

export function hoursOn(room: Room, day: Day): Hours | null {
  if (day === 0) return room.hours.sun;
  if (day === 6) return room.hours.sat;
  return room.hours.weekday;
}

/** Opening window for a day in minutes from that day's 00:00; close may exceed 1440 (overnight). */
export function windowOn(room: Room, day: Day): { open: number; close: number } {
  const h = hoursOn(room, day) ?? EXAM_DAY_HOURS;
  const open = toMin(h.open);
  let close = toMin(h.close);
  if (close <= open) close += 1440;
  return { open, close };
}

export function hoursLabel(room: Room, day: Day): string {
  const w = windowOn(room, day);
  const base = `${fmt(w.open)}–${fmt(w.close)}${w.close > 1440 ? " (next day)" : ""}`;
  return isExamDay(room, day) ? `${base}, exams ${EXAM_SITTINGS.map(([a, b]) => `${a}–${b}`).join(" & ")}` : base;
}

const prevDay = (d: Day) => ((d + 6) % 7) as Day;

function nextOpening(room: Room, t: Moment): string {
  const today = windowOn(room, t.day);
  if (t.minutes < today.open) return `today ${fmt(today.open)}`;
  const d = ((t.day + 1) % 7) as Day;
  return `tomorrow ${fmt(windowOn(room, d).open)}`;
}

/** If the room is open at t, minutes from now until it closes; otherwise null. */
function openFor(room: Room, t: Moment): number | null {
  const y = windowOn(room, prevDay(t.day));
  if (y.close > 1440 && t.minutes < y.close - 1440) return y.close - 1440 - t.minutes;
  const w = windowOn(room, t.day);
  if (t.minutes >= w.open && t.minutes < w.close) return w.close - t.minutes;
  return null;
}

export function statusOf(room: Room, t: Moment, live?: LiveRoom, now = Date.now()): RoomStatus {
  const here = live ? live.checkins.filter((x) => x > now).length : 0;
  const reportedFull = live ? live.fullUntil > now : false;
  const examDay = isExamDay(room, t.day);
  const base = { here, examDay };

  const left = openFor(room, t);
  if (left === null) {
    return { ...base, key: "after", label: `Opens ${nextOpening(room, t).replace(/^(today|tomorrow) /, "")}`, rank: 5, freeFor: 0,
      detail: `Opens ${nextOpening(room, t)}` };
  }

  let end = t.minutes + left;
  let why = "closes";

  if (examDay) {
    const sittings = EXAM_SITTINGS.map(([a, b]) => ({ s: toMin(a), e: toMin(b) }));
    const current = sittings.find((x) => t.minutes >= x.s && t.minutes < x.e);
    if (current) {
      return { ...base, key: "exam", label: "Exam in progress", rank: 4, freeFor: 0,
        detail: `Exam sitting until ${fmt(current.e)} · free again after` };
    }
    const next = sittings.find((x) => x.s > t.minutes && x.s < end);
    if (next) { end = next.s; why = "exam sitting"; }
  }

  if (room.lighting === "none") {
    if (t.minutes >= SUNSET && t.minutes < 1440) {
      return { ...base, key: "after", label: "Too dark", rank: 5, freeFor: 0, detail: "No lights in this room after sunset" };
    }
    if (SUNSET < end && t.minutes < SUNSET) { end = SUNSET; why = "gets dark"; }
  }

  const freeFor = end - t.minutes;
  const detail = `Until ${fmt(end)} · ${duration(freeFor)} left, then ${why}`;

  if (reportedFull || here >= room.seats) {
    return { ...base, key: "full", label: "Full", rank: 2, freeFor, detail: "Reported full by students" };
  }
  if (freeFor < SOON_THRESHOLD) {
    return { ...base, key: "soon", label: "Free briefly", rank: 1, freeFor, detail };
  }
  return { ...base, key: "free", label: here ? `${room.seats - here} seats free` : "Empty", rank: 0, freeFor, detail };
}

export const isUsable = (s: RoomStatus) => s.key === "free" || s.key === "soon";

export { DAY_NAMES };
