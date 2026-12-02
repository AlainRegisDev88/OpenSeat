import type { ClassSlot, Day, Room, SpaceType, StudyMode, Lighting } from "../types";

// Room labels and timetable are DEMO DATA.
// Replace with the Registrar's timetable export.

type Raw = [start: string, end: string, label: string];
type Sched = Partial<Record<Day, ClassSlot[]>>;

const slots = (rows: Raw[]): ClassSlot[] => rows.map(([start, end, label]) => ({ start, end, label }));
const MWF = (rows: Raw[]): Sched => ({ 1: slots(rows), 3: slots(rows), 5: slots(rows) });
const TTh = (rows: Raw[]): Sched => ({ 2: slots(rows), 4: slots(rows) });
const merge = (...s: Sched[]): Sched => {
  const out: Sched = {};
  for (const part of s) for (const [d, v] of Object.entries(part)) {
    const k = Number(d) as Day;
    out[k] = [...(out[k] ?? []), ...(v ?? [])];
  }
  return out;
};

const room = (
  id: string, building: string, name: string, type: SpaceType, mode: StudyMode,
  lighting: Lighting, seats: number, features: string[], schedule: Sched = {},
): Room => ({ id, building, name, type, mode, lighting, seats, features, schedule });

export const ROOMS: Room[] = [
  // Todd & Ruth Warren Library
  room("lib-gs1", "library", "Group Study Room 1", "study", "group", "bright", 8, ["Whiteboard", "Screen", "AC"]),
  room("lib-gs2", "library", "Group Study Room 2", "study", "group", "bright", 8, ["Whiteboard", "AC"]),
  room("lib-gs3", "library", "Group Study Room 3", "study", "group", "dim", 6, ["Whiteboard"]),
  room("lib-quiet", "library", "Quiet Reading Area", "study", "individual", "bright", 40, ["Silent", "Sockets"]),
  room("lib-carrels", "library", "Study Carrels (Upper Floor)", "study", "individual", "dim", 16, ["Silent", "Desk lamps"]),

  // Nutor Hall
  room("nut-100", "nutor", "Nutor 100", "class", "group", "bright", 60, ["Projector", "AC"],
    merge(MWF([["08:00", "09:30", "Calculus I"], ["13:30", "15:00", "Statistics"]]), TTh([["10:30", "12:00", "Written & Oral Comm."]]))),
  room("nut-115", "nutor", "Nutor 115", "class", "group", "bright", 45, ["Projector", "AC"],
    merge(MWF([["10:30", "12:00", "Leadership I"]]), TTh([["08:00", "09:30", "Microeconomics"], ["15:00", "16:30", "Africana"]]))),
  room("nut-207", "nutor", "Nutor 207", "class", "individual", "bright", 35, ["Projector", "Sockets"],
    TTh([["13:30", "15:00", "Data Structures"]])),
  room("nut-216", "nutor", "Nutor 216 Seminar", "study", "group", "bright", 14, ["Whiteboard", "AC"],
    MWF([["15:00", "16:30", "Faculty seminar"]])),
  room("nut-lounge", "nutor", "Nutor Ground Floor Lounge", "study", "individual", "none", 12, ["Sockets", "Lights out after 18:00"]),

  // King Engineering Building
  room("eng-101", "king", "Engineering 101", "class", "group", "bright", 60, ["Projector", "AC"],
    merge(MWF([["08:00", "09:30", "Physics I"], ["10:30", "12:00", "Circuits"]]), TTh([["13:30", "15:00", "Thermodynamics"]]))),
  room("eng-elab", "king", "Electronics Lab", "lab", "group", "bright", 24, ["Workbenches", "Oscilloscopes"],
    TTh([["08:00", "11:00", "ECE Lab"]])),
  room("eng-cad", "king", "CAD Lab", "lab", "individual", "dim", 30, ["PCs", "SolidWorks"],
    MWF([["13:30", "15:00", "Engineering Design"]])),

  // Radichel Hall
  room("rad-mpr", "radichel", "Radichel MPR", "class", "group", "bright", 80, ["Projector", "AC"],
    merge(MWF([["09:30", "10:30", "Leadership Seminar"]]), TTh([["10:30", "12:00", "Intro to Business"]]))),
  room("rad-217", "radichel", "Radichel 217", "class", "individual", "bright", 40, ["Projector"],
    TTh([["08:00", "09:30", "Financial Accounting"], ["15:00", "16:30", "Marketing"]])),
  room("rad-cl", "radichel", "Computer Lab", "lab", "individual", "bright", 36, ["PCs", "AC"],
    merge(MWF([["10:30", "12:00", "Programming I"]]), TTh([["13:30", "15:00", "Web Technologies"]]))),

  // The Garage
  room("gar-mech", "garage", "Mechatronics Lab", "lab", "group", "bright", 20, ["Workbenches"],
    MWF([["13:30", "16:30", "Mechatronics"]])),
  room("gar-cs", "garage", "CS Project Lab", "lab", "group", "dim", 24, ["PCs", "Whiteboard"],
    TTh([["10:30", "12:00", "Software Engineering"]])),

  // Norton Motulsky Hall
  room("nmh-main", "nmh", "Main Hall", "hall", "individual", "bright", 150, ["Exam venue", "AC"],
    merge(MWF([["14:00", "17:00", "Exam sitting"]]), TTh([["09:00", "12:00", "Exam sitting"]]))),
];

export const TYPE_LABEL: Record<SpaceType, string> = {
  study: "Study room", lab: "Lab", class: "Classroom", hall: "Hall",
};
export const MODE_LABEL: Record<StudyMode, string> = {
  group: "Group study", individual: "Individual",
};
export const LIGHT_LABEL: Record<Lighting, string> = {
  bright: "Bright", dim: "Dim", none: "No lights",
};
