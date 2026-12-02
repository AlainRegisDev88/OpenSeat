import type { Building } from "../types";

export const BUILDINGS: Building[] = [
  { id: "library", name: "Todd & Ruth Warren Library", short: "Library" },
  { id: "nutor", name: "Nutor Hall", short: "Nutor" },
  { id: "apt", name: "Apt Hall", short: "Apt" },
  { id: "jackson", name: "Jackson Hall", short: "Jackson" },
  { id: "databank", name: "Databank Hall", short: "Databank" },
  { id: "nmh", name: "Norton Motulsky Hall", short: "Norton Motulsky" },
  { id: "greene", name: "Greene Lounge", short: "Greene Lounge" },
  { id: "fablab", name: "Fab Lab", short: "Fab Lab" },
  { id: "labs", name: "Engineering & Science Labs", short: "Eng. & Science Labs" },
];

export const BUILDING_BY_ID: Record<string, Building> = Object.fromEntries(
  BUILDINGS.map((b) => [b.id, b]),
);
