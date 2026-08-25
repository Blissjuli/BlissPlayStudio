import { describe, it, expect } from "vitest";
import { MISSION_STEPS, missionProgress } from "../lib/missions";
import { createProjectDoc, createObject } from "../lib/defaults";

describe("MISSION_STEPS", () => {
  it("has 6 steps", () => {
    expect(MISSION_STEPS.length).toBe(6);
  });

  it("each step awards XP", () => {
    for (const s of MISSION_STEPS) {
      expect(s.xp).toBeGreaterThan(0);
    }
  });
});

describe("missionProgress", () => {
  it("returns false for empty project", () => {
    const doc = createProjectDoc();
    const progress = missionProgress(doc);
    expect(progress.every((p) => p === false)).toBe(true);
  });

  it("m1 passes when player exists", () => {
    const doc = createProjectDoc();
    doc.objects = [createObject("player", 0, 0)];
    const progress = missionProgress(doc);
    expect(progress[0]).toBe(true);
  });
});
