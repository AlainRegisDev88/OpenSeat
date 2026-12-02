import type { Hours, Lighting, Room, RoomHours, SpaceType, StudyMode } from "../types";

// Source: ASC Academic Committee — "Revision and Final Exams Classroom Schedule",
// 2025/2026 Spring Semester. Where the sheet says "Closed", the room hosts exams
// that day: it is never shown as closed, only busy during sittings (see status.ts).
// The library keeps its regular (non-exam) hours.
// Seat counts and lighting are estimates.

const h = (open: string, close: string): Hours => ({ open, close });
const LATE5 = h("07:00", "05:00");   // 7:00 AM – 5:00 AM (next day)
const LATE2 = h("07:00", "02:00");   // 7:00 AM – 2:00 AM (next day)
const LABDAY = h("08:00", "18:00");  // 8:00 AM – 6:00 PM
const W5 = h("09:00", "05:00");      // weekend 9:00 AM – 5:00 AM
const W2 = h("09:00", "02:00");      // weekend 9:00 AM – 2:00 AM
const W12 = h("09:00", "24:00");     // weekend 9:00 AM – 12:00 AM (midnight)
const EXAM = null; // exam day — see EXAM_DAY_HOURS / EXAM_SITTINGS

const hrs = (weekday: Hours | null, sat: Hours | null, sun: Hours | null): RoomHours => ({ weekday, sat, sun });

const room = (
  id: string, building: string, name: string, type: SpaceType, mode: StudyMode,
  seats: number, features: string[], hours: RoomHours, lighting: Lighting = "bright",
): Room => ({ id, building, name, type, mode, lighting, seats, features, hours });

export const ROOMS: Room[] = [
  room("nut-100", "nutor", "Nutor Hall 100", "class", "general", 60, ["Projector", "AC"], hrs(LATE5, W5, EXAM)),
  room("nut-115", "nutor", "Nutor Hall 115", "class", "general", 45, ["Projector", "AC"], hrs(LATE2, W12, W12)),
  room("nut-216", "nutor", "Nutor Hall 216", "study", "group", 30, ["Whiteboard", "AC"], hrs(LATE2, W12, W12)),
  room("apt-217", "apt", "Apt Hall 217", "class", "quiet", 40, ["AC"], hrs(LATE5, W2, EXAM)),
  room("apt-216", "apt", "Apt Hall 216", "class", "general", 40, ["Projector", "AC"], hrs(LATE5, W2, EXAM)),
  room("jac-115", "jackson", "Jackson Hall 115", "study", "group", 45, ["Projector", "AC"], hrs(LATE5, W2, EXAM)),
  room("jac-116", "jackson", "Jackson Hall 116", "class", "general", 45, ["Projector", "AC"], hrs(LATE5, W5, EXAM)),
  room("jac-221", "jackson", "Jackson Hall 221 (Computer Lab)", "lab", "general", 36, ["PCs", "AC"], hrs(LATE5, W5, EXAM)),
  room("jac-222", "jackson", "Jackson Hall 222 (Computer Lab)", "lab", "general", 36, ["PCs", "AC"], hrs(LATE2, EXAM, W12)),
  room("dbk-218", "databank", "Databank Hall 218", "class", "quiet", 40, ["AC"], hrs(LATE5, W12, W2)),
  room("greene", "greene", "Greene Lounge", "study", "group", 30, ["Sofas", "Sockets"], hrs(LATE5, W5, EXAM), "dim"),
  room("mcnulty", "labs", "McNulty Foundation Design Lab", "lab", "general", 24, ["Design tools", "Whiteboard"], hrs(LATE5, W5, EXAM)),
  room("fab-103", "fablab", "Fab Lab 103", "lab", "general", 20, ["Workbenches"], hrs(LABDAY, EXAM, EXAM)),
  room("fab-203", "fablab", "Fab Lab 203", "study", "group", 24, ["Tables", "Sockets"], hrs(LATE2, W2, W2)),
  room("fab-303", "fablab", "Fab Lab 303", "study", "group", 24, ["Tables", "Sockets"], hrs(LATE2, W2, W2)),
  room("nmh-207a", "nmh", "Norton Motulsky 207A", "study", "group", 20, ["Whiteboard"], hrs(LATE2, EXAM, W12)),
  room("nmh-207b", "nmh", "Norton Motulsky 207B", "class", "general", 20, ["Whiteboard"], hrs(LATE2, EXAM, W12)),
  room("eee-lab", "labs", "Electrical & Electronics Lab", "lab", "general", 24, ["Workbenches", "Oscilloscopes"], hrs(LABDAY, EXAM, EXAM)),
  room("eng-ws", "labs", "Engineering Workshop", "lab", "general", 20, ["Tools", "Workbenches"], hrs(LABDAY, EXAM, EXAM)),
  room("mech-lab", "labs", "Mech Lab", "lab", "general", 20, ["Workbenches"], hrs(LABDAY, EXAM, EXAM)),
  room("wet-labs", "nutor", "Wet Labs (Nutor Building)", "lab", "general", 24, ["Lab benches"], hrs(LABDAY, EXAM, EXAM)),
  room("dry-labs", "nutor", "Dry Labs (Nutor Building)", "lab", "general", 24, ["Lab benches"], hrs(LABDAY, EXAM, EXAM)),
  room("bio-lab", "labs", "Bio Engineering Lab", "lab", "general", 20, ["Lab benches"], hrs(LABDAY, EXAM, EXAM)),
  room("sci-lab", "labs", "Science Lab", "lab", "general", 24, ["Lab benches"], hrs(LABDAY, EXAM, EXAM)),
  room("lib-group", "library", "Library Group Study Rooms", "study", "group", 24, ["Whiteboard", "Screen", "AC"],
    hrs(h("07:00", "24:00"), h("09:00", "22:00"), h("09:00", "22:00"))),
  // Library keeps its regular hours: midnight on weekdays, 10pm on weekends.
  room("library", "library", "Warren Library", "library", "quiet", 150, ["Silent", "Sockets", "Wi-Fi"],
    hrs(h("07:00", "24:00"), h("09:00", "22:00"), h("09:00", "22:00"))),
];

export const TYPE_LABEL: Record<SpaceType, string> = {
  study: "Study space", lab: "Lab", class: "Classroom", library: "Library",
};
export const MODE_LABEL: Record<StudyMode, string> = {
  group: "Group space", quiet: "Quiet / individual", general: "General study",
};
export const LIGHT_LABEL: Record<Lighting, string> = {
  bright: "Bright", dim: "Dim", none: "No lights",
};

/** Spaces not open to general revision (from the same schedule). */
export const EXCLUSIVE_NOTE =
  "King Engineering 202 & 204 and the new Multipurpose Lecture Hall are exclusive to Mechatronics Masters classes.";
