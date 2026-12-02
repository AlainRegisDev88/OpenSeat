// Ashesi University (Berekuso) — spaces students can study in.
// Building names are real Ashesi buildings. Room labels and timetable
// are demo data — replace with the Registrar's timetable export.

export const BUILDINGS = [
  { id: "library", name: "Todd & Ruth Warren Library", short: "Library" },
  { id: "nutor", name: "Nutor Hall", short: "Nutor" },
  { id: "king", name: "King Engineering Building", short: "Engineering" },
  { id: "radichel", name: "Radichel Hall", short: "Radichel" },
  { id: "garage", name: "The Garage", short: "Garage" },
  { id: "nmh", name: "Norton Motulsky Hall", short: "Norton Motulsky" },
];

export const TYPES = {
  study: "Study room",
  lab: "Lab",
  class: "Classroom",
  hall: "Hall",
};

// sched: weekday (1=Mon..5=Fri) -> list of [start, end, label]
const MWF = (slots) => ({ 1: slots, 3: slots, 5: slots });
const TTh = (slots) => ({ 2: slots, 4: slots });
const merge = (...s) => Object.assign({}, ...s);

export const ROOMS = [
  // Library
  { id: "lib-gs1", building: "library", name: "Group Study Room 1", type: "study", seats: 8, features: ["Whiteboard", "Screen"], sched: {} },
  { id: "lib-gs2", building: "library", name: "Group Study Room 2", type: "study", seats: 8, features: ["Whiteboard"], sched: {} },
  { id: "lib-gs3", building: "library", name: "Group Study Room 3", type: "study", seats: 6, features: ["Whiteboard"], sched: {} },
  { id: "lib-quiet", building: "library", name: "Quiet Reading Area", type: "study", seats: 40, features: ["Silent", "Sockets"], sched: {} },

  // Nutor Hall
  { id: "nut-100", building: "nutor", name: "Nutor 100", type: "class", seats: 60, features: ["Projector", "AC"],
    sched: merge(MWF([["08:00", "09:30", "Calculus I"], ["13:30", "15:00", "Statistics"]]), TTh([["10:30", "12:00", "Written & Oral Comm."]])) },
  { id: "nut-115", building: "nutor", name: "Nutor 115", type: "class", seats: 45, features: ["Projector", "AC"],
    sched: merge(MWF([["10:30", "12:00", "Leadership I"]]), TTh([["08:00", "09:30", "Microeconomics"], ["15:00", "16:30", "Africana"]])) },
  { id: "nut-207", building: "nutor", name: "Nutor 207", type: "class", seats: 35, features: ["Projector"],
    sched: merge(TTh([["13:30", "15:00", "Data Structures"]])) },
  { id: "nut-216", building: "nutor", name: "Nutor 216 Seminar", type: "study", seats: 14, features: ["Whiteboard", "AC"],
    sched: merge(MWF([["15:00", "16:30", "Faculty seminar"]])) },

  // King Engineering Building
  { id: "eng-101", building: "king", name: "Engineering 101", type: "class", seats: 60, features: ["Projector", "AC"],
    sched: merge(MWF([["08:00", "09:30", "Physics I"], ["10:30", "12:00", "Circuits"]]), TTh([["13:30", "15:00", "Thermodynamics"]])) },
  { id: "eng-elab", building: "king", name: "Electronics Lab", type: "lab", seats: 24, features: ["Workbenches", "Oscilloscopes"],
    sched: merge(TTh([["08:00", "11:00", "ECE Lab"]])) },
  { id: "eng-cad", building: "king", name: "CAD Lab", type: "lab", seats: 30, features: ["PCs", "SolidWorks"],
    sched: merge(MWF([["13:30", "15:00", "Engineering Design"]])) },

  // Radichel Hall
  { id: "rad-mpr", building: "radichel", name: "Radichel MPR", type: "class", seats: 80, features: ["Projector", "AC"],
    sched: merge(MWF([["09:30", "10:30", "Leadership Seminar"]]), TTh([["10:30", "12:00", "Intro to Business"]])) },
  { id: "rad-217", building: "radichel", name: "Radichel 217", type: "class", seats: 40, features: ["Projector"],
    sched: merge(TTh([["08:00", "09:30", "Financial Accounting"], ["15:00", "16:30", "Marketing"]])) },
  { id: "rad-cl", building: "radichel", name: "Computer Lab", type: "lab", seats: 36, features: ["PCs", "AC"],
    sched: merge(MWF([["10:30", "12:00", "Programming I"]]), TTh([["13:30", "15:00", "Web Technologies"]])) },

  // The Garage
  { id: "gar-mech", building: "garage", name: "Mechatronics Lab", type: "lab", seats: 20, features: ["Workbenches"],
    sched: merge(MWF([["13:30", "16:30", "Mechatronics"]])) },
  { id: "gar-cs", building: "garage", name: "CS Project Lab", type: "lab", seats: 24, features: ["PCs", "Whiteboard"],
    sched: merge(TTh([["10:30", "12:00", "Software Engineering"]])) },

  // Norton Motulsky Hall
  { id: "nmh-main", building: "nmh", name: "Main Hall", type: "hall", seats: 150, features: ["Exam venue", "AC"],
    sched: merge(MWF([["14:00", "17:00", "Exam sitting"]]), TTh([["09:00", "12:00", "Exam sitting"]])) },
];
