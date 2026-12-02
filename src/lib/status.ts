import type { Day, Hours, LiveRoom, Moment, Room, RoomStatus } from "../types";
import { DAY_NAMES, duration, fmt, toMin } from "./time";

/** Sunset in Berekuso is ~18:00–18:20 all year; unlit rooms are unusable after this. */
export const SUNSET = toMin("18:15");
const SOON_THRESHOLD = 30;

export function hoursOn(room: Room, day: Day): Hours | null {
  if (day === 0) return room.hours.sun;
  if (day === 6) return room.hours.sat;
  return room.hours.weekday;
}

/** Opening window for a day in minutes from that day's 00:00; close may exceed 1440 (overnight). */
export function windowOn(room: Room, day: Day): { open: number; close: number } | null {
  const h = hoursOn(room, day);
  if (!h) return null;
  const open = toMin(h.open);
  let close = toMin(h.close);
  if (close <= open) close += 1440;
  return { open, close };
}

export function hoursLabel(room: Room, day: Day): string {
  const h = hoursOn(room, day);
  if (!h) return "Exams";
  const w = windowOn(room, day)!;
  return `${h.open}–${fmt(w.close)}${w.close > 1440 ? " (next day)" : ""}`;
}

const prevDay = (d: Day) => ((d + 6) % 7) as Day;

function nextOpening(room: Room, t: Moment): string {
  const today = windowOn(room, t.day);
  if (today && t.minutes < today.open) return `today ${fmt(today.open)}`;
  for (let i = 1; i <= 7; i++) {
    const d = ((t.day + i) % 7) as Day;
    const w = windowOn(room, d);
    if (w) return `${i === 1 ? "tomorrow" : DAY_NAMES[d]} ${fmt(w.open)}`;
  }
  return "—";
}

/** If the room is open at t, minutes from now until it closes; otherwise null. */
function openFor(room: Room, t: Moment): number | null {
  const y = windowOn(room, prevDay(t.day));
  if (y && y.close > 1440 && t.minutes < y.close - 1440) return y.close - 1440 - t.minutes;
  const w = windowOn(room, t.day);
  if (w && t.minutes >= w.open && t.minutes < w.close) return w.close - t.minutes;
  return null;
}

export function statusOf(room: Room, t: Moment, live?: LiveRoom, now = Date.now()): RoomStatus {
  const here = live ? live.checkins.filter((x) => x > now).length : 0;
  const reportedFull = live ? live.fullUntil > now : false;

  const left = openFor(room, t);
  if (left === null) {
    if (!hoursOn(room, t.day) && t.minutes >= 6 * 60) {
      return { key: "exam", label: "Exam venue", rank: 4, freeFor: 0, here,
        detail: `Reserved for exams today · open again ${nextOpening(room, t)}` };
    }
    return { key: "closed", label: "After hours", rank: 5, freeFor: 0, here,
      detail: `Opens ${nextOpening(room, t)}` };
  }

  // Unlit rooms stop being useful after sunset.
  let end = t.minutes + left;
  let why = "closes";
  if (room.lighting === "none") {
    if (t.minutes >= SUNSET) {
      return { key: "closed", label: "Too dark", rank: 5, freeFor: 0, here, detail: "No lights in this room after sunset" };
    }
    if (SUNSET < end) { end = SUNSET; why = "gets dark (no lights)"; }
  }
  const freeFor = end - t.minutes;
  const detail = `Open until ${fmt(end)} (${duration(freeFor)} left) · then ${why}`;

  if (reportedFull || here >= room.seats) {
    return { key: "full", label: "Full", rank: 2, freeFor, here, detail: "Reported full by students" };
  }
  if (freeFor < SOON_THRESHOLD) {
    return { key: "soon", label: "Closing soon", rank: 1, freeFor, here, detail };
  }
  return { key: "free", label: here ? "Seats free" : "Empty", rank: 0, freeFor, here, detail };
}

export const isUsable = (s: RoomStatus) => s.key === "free" || s.key === "soon";
