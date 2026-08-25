import { describe, it, expect } from "vitest";
import { levelFor, levelFloor, currentStreak } from "../stores/progress";

describe("levelFor", () => {
  it("returns level 1 for 0 xp", () => expect(levelFor(0)).toBe(1));
  it("returns level 3 for 200 xp", () => expect(levelFor(200)).toBe(3));
  it("scales with xp", () => {
    const l5 = levelFor(levelFloor(5));
    expect(l5).toBeGreaterThanOrEqual(4);
  });
});

describe("levelFloor", () => {
  it("floor of level 1 is 0", () => expect(levelFloor(1)).toBe(0));
  it("floor of level 2 is 50", () => expect(levelFloor(2)).toBe(50));
  it("floor of level 3 is 200", () => expect(levelFloor(3)).toBe(200));
});

describe("currentStreak", () => {
  it("returns 0 for empty dates", () => expect(currentStreak([])).toBe(0));
  it("counts consecutive days", () => {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    expect(currentStreak([today, yesterday])).toBe(2);
  });
});
