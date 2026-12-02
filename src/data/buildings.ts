import type { Building, Hours, WeeklyHours } from "../types";

// Real Ashesi University (Berekuso) buildings.
// Hours are configurable — adjust to the official schedule.

const week = (weekday: Hours | null, sat: Hours | null, sun: Hours | null): WeeklyHours => ({
  0: sun, 1: weekday, 2: weekday, 3: weekday, 4: weekday, 5: weekday, 6: sat,
});

/** Library: open until midnight on weekdays, 10pm on weekends. */
const LIBRARY = week(
  { open: "07:00", close: "24:00" },
  { open: "09:00", close: "22:00" },
  { open: "09:00", close: "22:00" },
);

/** Academic buildings: evenings on weekdays, shorter Saturday, closed Sunday. */
const ACADEMIC = week(
  { open: "07:00", close: "22:00" },
  { open: "08:00", close: "18:00" },
  null,
);

/** Labs need technician cover: daytime only. */
const LABS = week(
  { open: "08:00", close: "20:00" },
  { open: "09:00", close: "15:00" },
  null,
);

export const BUILDINGS: Building[] = [
  { id: "library", name: "Todd & Ruth Warren Library", short: "Library", hours: LIBRARY },
  { id: "nutor", name: "Nutor Hall", short: "Nutor", hours: ACADEMIC },
  { id: "king", name: "King Engineering Building", short: "Engineering", hours: LABS },
  { id: "radichel", name: "Radichel Hall", short: "Radichel", hours: ACADEMIC },
  { id: "garage", name: "The Garage", short: "Garage", hours: LABS },
  { id: "nmh", name: "Norton Motulsky Hall", short: "Norton Motulsky", hours: ACADEMIC },
];

export const BUILDING_BY_ID: Record<string, Building> = Object.fromEntries(
  BUILDINGS.map((b) => [b.id, b]),
);
