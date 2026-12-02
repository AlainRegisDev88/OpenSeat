import type { Building, Day, LiveRoom, Moment, Room, RoomStatus } from "../types";
import { DAY_NAMES, duration, fmt, toMin } from "./time";

/** Sunset in Berekuso is ~18:00–18:20 all year; unlit rooms are unusable after this. */
export const SUNSET = toMin("18:15");
const SOON_THRESHOLD = 30;

function nextOpening(b: Building, from: Day): string {
  for (let i = 1; i <= 7; i++) {
    const d = ((from + i) % 7) as Day;
    const h = b.hours[d];
    if (h) return `${i === 1 ? "tomorrow" : DAY_NAMES[d]} ${h.open}`;
  }
  return "—";
}

export function statusOf(room: Room, building: Building, t: Moment, live?: LiveRoom, now = Date.now()): RoomStatus {
  const here = live ? live.checkins.filter((x) => x > now).length : 0;
  const reportedFull = live ? live.fullUntil > now : false;
  const hours = building.hours[t.day];

  // 1. Building closed (whole day, before opening, or after closing)
  if (!hours) {
    return { key: "closed", label: "Closed", rank: 5, freeFor: 0, here,
      detail: `${building.short} is closed today · opens ${nextOpening(building, t.day)}` };
  }
  const open = toMin(hours.open);
  const close = toMin(hours.close);
  if (t.minutes < open) {
    return { key: "closed", label: "Closed", rank: 5, freeFor: 0, here, detail: `Opens at ${hours.open}` };
  }
  if (t.minutes >= close) {
    return { key: "closed", label: "Closed", rank: 5, freeFor: 0, here,
      detail: `Closed at ${fmt(close)} · opens ${nextOpening(building, t.day)}` };
  }

  // 2. Unlit room after dark
  const darkAt = room.lighting === "none" ? SUNSET : Infinity;
  if (t.minutes >= darkAt) {
    return { key: "closed", label: "Too dark", rank: 4, freeFor: 0, here,
      detail: "No lights in this room after sunset" };
  }

  // 3. Class in session
  const today = (room.schedule[t.day] ?? [])
    .map((c) => ({ s: toMin(c.start), e: toMin(c.end), label: c.label }))
    .sort((a, b) => a.s - b.s);
  const current = today.find((c) => t.minutes >= c.s && t.minutes < c.e);
  if (current) {
    return { key: "busy", label: "In class", rank: 3, freeFor: 0, here,
      detail: `${current.label} until ${fmt(current.e)}` };
  }

  // 4. Free — how long until the next class, closing, or dark?
  const next = today.find((c) => c.s > t.minutes);
  const limits: { at: number; why: string }[] = [{ at: close, why: `${building.short} closes` }];
  if (next) limits.push({ at: next.s, why: next.label });
  if (darkAt !== Infinity) limits.push({ at: darkAt, why: "dark (no lights)" });
  const end = limits.reduce((a, b) => (b.at < a.at ? b : a));
  const freeFor = end.at - t.minutes;
  const detail = `Free until ${fmt(end.at)} (${duration(freeFor)}) · then ${end.why}`;

  if (reportedFull || here >= room.seats) {
    return { key: "full", label: "Full", rank: 2, freeFor, here, detail: "Reported full by students" };
  }
  if (freeFor < SOON_THRESHOLD) {
    return { key: "soon", label: "Free briefly", rank: 1, freeFor, here, detail };
  }
  return { key: "free", label: here ? "Seats free" : "Empty", rank: 0, freeFor, here, detail };
}

export const isUsable = (s: RoomStatus) => s.key === "free" || s.key === "soon";
