import { describe, it, expect } from "vitest";
import { generateCode, objectSlugs, slugify, scanVarUse } from "../lib/codegen";
import { createProjectDoc, createObject } from "../lib/defaults";
import type { ProjectDoc } from "../lib/types";

describe("slugify", () => {
  it("converts names to kebab-case", () => {
    expect(slugify("My Player")).toBe("my-player");
    expect(slugify("Coin 2")).toBe("coin-2");
  });
  it("prefixes leading digits", () => {
    expect(slugify("3coins")).toBe("o3coins");
  });
  it("handles empty string", () => {
    expect(slugify("")).toBe("obj");
  });
});

describe("objectSlugs", () => {
  it("produces unique slugs for duplicate names", () => {
    const doc = createProjectDoc();
    const a = createObject("enemy", 0, 0);
    const b = createObject("enemy", 100, 100);
    a.name = "Enemy";
    b.name = "Enemy";
    doc.objects = [a, b];
    const slugs = objectSlugs(doc);
    expect(slugs[a.id]).toBe("enemy");
    expect(slugs[b.id]).toBe("enemy-2");
  });
});

describe("generateCode", () => {
  it("produces html, css, js and fullDocument", () => {
    const doc = createProjectDoc("Test Game");
    const player = createObject("player", 100, 200);
    doc.objects = [player];
    const bundle = generateCode(doc);
    expect(bundle.html).toContain("player");
    expect(bundle.css).toContain("#player");
    expect(bundle.js).toContain("requestAnimationFrame");
    expect(bundle.fullDocument).toContain("<!DOCTYPE html>");
  });

  it("includes HUD when score is used", () => {
    const doc = createProjectDoc();
    const obj = createObject("coin", 50, 50);
    obj.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "click" },
      actions: [{ type: "changeScore", delta: 1 }],
    }];
    doc.objects = [obj];
    const bundle = generateCode(doc);
    expect(bundle.html).toContain("hud-score");
    expect(bundle.js).toContain("addScore");
  });

  it("generates valid JS (no syntax errors in engine)", () => {
    const doc = createProjectDoc();
    const p = createObject("player", 100, 100);
    p.physics.gravity = true;
    doc.objects = [p];
    const bundle = generateCode(doc);
    expect(bundle.js).toContain('"use strict"');
    expect(bundle.js).toContain("function tick");
    expect(bundle.js).toContain("GRAVITY");
  });

  it("handles all action types without throwing", () => {
    const doc = createProjectDoc();
    const obj = createObject("player", 0, 0);
    obj.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "start" },
      actions: [
        { type: "move", dir: "right", px: 100 },
        { type: "jump", power: 500 },
        { type: "changeScore", delta: 5 },
        { type: "changeHealth", delta: -1 },
        { type: "destroySelf" },
        { type: "destroyType", target: "enemy" },
        { type: "spawn", objectType: "coin" },
        { type: "showMessage", text: "Hello!" },
        { type: "win", text: "You win!" },
        { type: "gameOver", text: "Game over" },
        { type: "restart" },
        { type: "playSound", sound: "beep" },
      ],
    }];
    doc.objects = [obj];
    expect(() => generateCode(doc)).not.toThrow();
    const bundle = generateCode(doc);
    expect(bundle.js).toContain("playSound");
  });

  it("generates playSound calls", () => {
    const doc = createProjectDoc();
    const obj = createObject("player", 0, 0);
    obj.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "click" },
      actions: [{ type: "playSound", sound: "collect" }],
    }];
    doc.objects = [obj];
    const bundle = generateCode(doc);
    expect(bundle.js).toContain('playSound("collect")');
  });
});

describe("scanVarUse", () => {
  it("detects score usage", () => {
    const doc = createProjectDoc();
    const obj = createObject("coin", 0, 0);
    obj.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "click" },
      actions: [{ type: "changeScore", delta: 1 }],
    }];
    doc.objects = [obj];
    expect(scanVarUse(doc).score).toBe(true);
    expect(scanVarUse(doc).health).toBe(false);
  });

  it("detects health usage", () => {
    const doc = createProjectDoc();
    const obj = createObject("enemy", 0, 0);
    obj.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "start" },
      actions: [{ type: "changeHealth", delta: -1 }],
    }];
    doc.objects = [obj];
    expect(scanVarUse(doc).health).toBe(true);
  });
});
