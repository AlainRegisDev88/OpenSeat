import { describe, expect, it } from "vitest";
import { ROOMS } from "../data/rooms";
import { statusOf } from "./status";
import type { Day } from "../types";

const at = (day: Day, hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return { day, minutes: h * 60 + m, live: false };
};
const st = (id: string, day: Day, t: string) => statusOf(ROOMS.find((r) => r.id === id)!, at(day, t));

describe("exam-period schedule", () => {
  it("keeps 7am–5am rooms open past midnight", () => {
    expect(st("nut-100", 2, "03:00").key).toBe("free");       // Tue 3am, from Mon window
    expect(st("nut-100", 2, "03:00").detail).toContain("05:00");
    expect(st("nut-100", 2, "05:30").key).toBe("closed");     // gap 5–7am
  });
  it("library: 8am–2am weekdays, 9am–midnight Sat, 2pm–midnight Sun", () => {
    expect(st("library", 3, "01:00").key).toBe("free");
    expect(st("library", 6, "23:30").detail).toContain("midnight");
    expect(st("library", 0, "10:00").detail).toBe("Opens today 14:00");
    expect(st("library", 0, "15:00").key).toBe("free");
  });
  it("shows 'Closed' days as exam venues, not closed", () => {
    expect(st("fab-103", 6, "12:00").key).toBe("exam");
    expect(st("nmh-207a", 6, "12:00").label).toBe("Exam venue");
  });
  it("Saturday overnight carries into Sunday", () => {
    expect(st("nut-100", 0, "04:00").key).toBe("free");       // Sat 9am–5am
    expect(st("nut-100", 0, "10:00").key).toBe("exam");       // Sunday exams
  });
  it("labs keep 8am–6pm on weekdays", () => {
    expect(st("mech-lab", 1, "17:45").key).toBe("soon");
    expect(st("mech-lab", 1, "18:00").key).not.toBe("free");
  });
});
