export type Day = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday

/** "HH:MM"; "24:00" means midnight at the end of the day. */
export type HHMM = string;

export interface Hours {
  open: HHMM;
  close: HHMM;
}

/** Opening hours per weekday; null = closed all day. */
export type WeeklyHours = Record<Day, Hours | null>;

export interface Building {
  id: string;
  name: string;
  short: string;
  hours: WeeklyHours;
}

export type SpaceType = "study" | "lab" | "class" | "hall";
export type StudyMode = "group" | "individual";
export type Lighting = "bright" | "dim" | "none";

export interface ClassSlot {
  start: HHMM;
  end: HHMM;
  label: string;
}

export interface Room {
  id: string;
  building: string;
  name: string;
  type: SpaceType;
  mode: StudyMode;
  lighting: Lighting;
  seats: number;
  features: string[];
  /** Weekly timetable: weekday -> booked slots. */
  schedule: Partial<Record<Day, ClassSlot[]>>;
}

/** Live, crowd-sourced state for one room (what the database stores). */
export interface LiveRoom {
  /** Expiry timestamps (ms) of active check-ins, one per student. */
  checkins: number[];
  /** Room reported full until this timestamp (ms). */
  fullUntil: number;
}

export type LiveState = Record<string, LiveRoom>;

export type StatusKey = "free" | "soon" | "full" | "busy" | "closed";

export interface RoomStatus {
  key: StatusKey;
  label: string;
  detail: string;
  /** Minutes the room stays usable from now (0 if not usable). */
  freeFor: number;
  here: number;
  rank: number;
}

export interface Moment {
  day: Day;
  minutes: number;
  live: boolean;
}
