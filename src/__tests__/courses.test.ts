import { describe, it, expect } from "vitest";
import { LESSONS, getLesson, LEVEL_META } from "../lib/courses";

describe("LESSONS", () => {
  it("has 16 website-development lessons", () => {
    expect(LESSONS.length).toBe(16);
  });

  it("each has a unique id", () => {
    const ids = LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("each has at least one quiz question", () => {
    for (const l of LESSONS) {
      expect(l.quiz.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("covers all three levels", () => {
    const levels = new Set(LESSONS.map((l) => l.level));
    expect(levels.has("beginner")).toBe(true);
    expect(levels.has("intermediate")).toBe(true);
    expect(levels.has("advanced")).toBe(true);
  });
});

describe("getLesson", () => {
  it("returns a lesson by id", () => {
    const l = getLesson("html-structure");
    expect(l).toBeDefined();
    expect(l!.title).toBe("HTML Structure and Semantic Elements");
  });

  it("returns undefined for unknown id", () => {
    expect(getLesson("nonexistent")).toBeUndefined();
  });
});

describe("LEVEL_META", () => {
  it("has labels for all levels", () => {
    expect(LEVEL_META.beginner.label).toBe("Beginner");
    expect(LEVEL_META.intermediate.label).toBe("Intermediate");
    expect(LEVEL_META.advanced.label).toBe("Advanced");
  });
});
