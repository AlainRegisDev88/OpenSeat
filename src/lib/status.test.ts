import { describe, expect, it } from "vitest";
import { ROOMS } from "../data/rooms";
import { statusOf } from "./status";
import type { Day } from "../types";

const at = (day: Day, hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return { day, minutes: h * 60 + m, live: false };
};
const st = (id: string, day: Day, t: string) => statusOf(ROOMS.find((r) => r.id === id)!, at(day, t));

describe("revision-period schedule", () => {
  it("keeps 7am–5am rooms open past midnight", () => {
    expect(st("nut-100", 2, "03:00").key).toBe("free");
    expect(st("nut-100", 2, "03:00").detail).toContain("05:00");
    expect(st("nut-100", 2, "05:30").key).toBe("after");
  });
  it("library: regular hours — midnight weekdays, 22:00 weekends", () => {
    expect(st("library", 3, "23:30").detail).toContain("midnight");
    expect(st("library", 6, "21:00").key).toBe("free");
    expect(st("library", 6, "22:00").key).toBe("after");
    expect(st("library", 0, "10:00").key).toBe("free");
  });
  it("never shows 'closed' on exam days: busy during sittings, free between", () => {
    expect(st("fab-103", 6, "10:00").key).toBe("exam");
    expect(st("fab-103", 6, "12:30").key).toBe("free");
    expect(st("fab-103", 6, "12:30").detail).toContain("exam sitting");
    expect(st("fab-103", 6, "18:00").key).toBe("free");
    for (const r of ROOMS) for (const d of [0, 1, 6] as Day[]) {
      expect(statusOf(r, at(d, "13:00")).key).not.toBe("after");
    }
  });
  it("Saturday overnight carries into Sunday", () => {
    expect(st("nut-100", 0, "04:00").key).toBe("free");
  });
  it("labs keep 8am–6pm on weekdays", () => {
    expect(st("mech-lab", 1, "17:45").key).toBe("soon");
    expect(st("mech-lab", 1, "18:00").key).toBe("after");
  });
});
