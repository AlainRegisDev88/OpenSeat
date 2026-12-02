export type Day = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday

/** "HH:MM". A close time at or before the open time means "next day" (e.g. 07:00–05:00). "24:00" = midnight. */
export type HHMM = string;

export interface Hours {
  open: HHMM;
  close: HHMM;
}

/** Opening hours for weekdays, Saturday and Sunday. null = exam day (schedule says "Closed"). */
export interface RoomHours {
  weekday: Hours | null;
  sat: Hours | null;
  sun: Hours | null;
}

export interface Building {
  id: string;
  name: string;
  short: string;
}

export type SpaceType = "study" | "lab" | "class" | "library";
export type StudyMode = "group" | "quiet" | "general";
export type Lighting = "bright" | "dim" | "none";

export interface Room {
  id: string;
  building: string;
  name: string;
  type: SpaceType;
  mode: StudyMode;
  lighting: Lighting;
  /** Estimated capacity (used for the "full" meter). */
  seats: number;
  features: string[];
  hours: RoomHours;
  /** Optional photo path, e.g. "/rooms/apt-217.jpg" (in public/). */
  photo?: string;
}

/** Live, crowd-sourced state for one room (what the database stores). */
export interface LiveRoom {
  /** Expiry timestamps (ms) of active check-ins, one per student. */
  checkins: number[];
  /** Room reported full until this timestamp (ms). */
  fullUntil: number;
}

export type LiveState = Record<string, LiveRoom>;

export type StatusKey = "free" | "soon" | "full" | "exam" | "after";

export interface RoomStatus {
  key: StatusKey;
  label: string;
  detail: string;
  /** Minutes the room stays open from now (0 if not open). */
  freeFor: number;
  here: number;
  rank: number;
  /** Room hosts exam sittings today (the schedule marks it "Closed"). */
  examDay: boolean;
}

export interface Moment {
  day: Day;
  minutes: number;
  live: boolean;
}
