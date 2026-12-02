import { describe, expect, it } from "vitest";
import { BUILDING_BY_ID } from "../data/buildings";
import { ROOMS } from "../data/rooms";
import { statusOf } from "./status";
import type { Day } from "../types";

const at = (day: Day, hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return { day, minutes: h * 60 + m, live: false };
};
const room = (id: string) => ROOMS.find((r) => r.id === id)!;
const st = (id: string, day: Day, t: string) =>
  statusOf(room(id), BUILDING_BY_ID[room(id).building], at(day, t));

describe("library hours", () => {
  it("is open until midnight on weekdays", () => {
    expect(st("lib-gs1", 3, "23:30").key).toBe("free");
    expect(st("lib-gs1", 3, "23:30").detail).toContain("midnight");
  });
  it("closes at 22:00 on weekends", () => {
    expect(st("lib-gs1", 6, "21:00").key).toBe("free");
    expect(st("lib-gs1", 6, "22:00").key).toBe("closed");
    expect(st("lib-gs1", 0, "22:30").key).toBe("closed");
  });
  it("is closed before opening", () => {
    expect(st("lib-gs1", 1, "06:30").detail).toBe("Opens at 07:00");
  });
});

describe("timetable and lighting", () => {
  it("shows a room as in class during a scheduled slot", () => {
    expect(st("nut-100", 1, "08:30").key).toBe("busy");
  });
  it("counts free time up to the next class", () => {
    expect(st("nut-100", 1, "12:00").detail).toContain("Free until 13:30");
  });
  it("marks unlit rooms unusable after sunset", () => {
    expect(st("nut-lounge", 2, "19:00").label).toBe("Too dark");
  });
  it("academic buildings are closed on Sunday", () => {
    expect(st("nut-207", 0, "12:00").key).toBe("closed");
  });
});
