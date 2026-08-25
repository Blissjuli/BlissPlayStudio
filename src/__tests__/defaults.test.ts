import { describe, it, expect } from "vitest";
import { createObject, createProjectDoc, clamp } from "../lib/defaults";

describe("createObject", () => {
  it("creates a player at the right position", () => {
    const o = createObject("player", 100, 200);
    expect(o.type).toBe("player");
    expect(o.x).toBe(100);
    expect(o.y).toBe(200);
    expect(o.physics.gravity).toBe(true);
    expect(o.style.fill).toBe("#22d3ee");
  });

  it("creates enemy with no gravity", () => {
    const o = createObject("enemy", 0, 0);
    expect(o.physics.gravity).toBe(false);
    expect(o.style.fill).toBe("#fb7185");
  });

  it("creates platform as solid", () => {
    const o = createObject("platform", 0, 0);
    expect(o.physics.solid).toBe(true);
  });

  it("creates coin with pulse animation", () => {
    const o = createObject("coin", 0, 0);
    expect(o.style.animation).toBe("pulse");
  });

  it("appends index to name for duplicates", () => {
    const o = createObject("coin", 0, 0, 2);
    expect(o.name).toBe("Coin 2");
  });

  it("does not append index for first instance", () => {
    const o = createObject("coin", 0, 0, 1);
    expect(o.name).toBe("Coin");
  });
});

describe("createProjectDoc", () => {
  it("creates a valid empty project", () => {
    const doc = createProjectDoc("My Game");
    expect(doc.project.name).toBe("My Game");
    expect(doc.objects).toHaveLength(0);
    expect(doc.stage.width).toBe(960);
    expect(doc.stage.height).toBe(540);
    expect(doc.variables.score).toBe(0);
    expect(doc.variables.health).toBe(3);
  });
});

describe("clamp", () => {
  it("clamps to min", () => expect(clamp(-5, 0, 100)).toBe(0));
  it("clamps to max", () => expect(clamp(200, 0, 100)).toBe(100));
  it("passes through", () => expect(clamp(50, 0, 100)).toBe(50));
});
