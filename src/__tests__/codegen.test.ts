import { describe, it, expect } from "vitest";
import {
  generateCode,
  objectSlugs,
  slugify,
  scanVarUse,
  exprToJS,
} from "../lib/codegen";
import { createProjectDoc, createObject } from "../lib/defaults";
import type { NumExpr, ProjectDoc } from "../lib/types";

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

  it("emits rule comments as JS comments", () => {
    const doc = createProjectDoc();
    const obj = createObject("coin", 0, 0);
    obj.logic = [{
      id: "r1",
      enabled: true,
      comment: "Doubles every ring of the score bell",
      event: { type: "click" },
      actions: [{ type: "changeScore", delta: 1 }],
    }];
    doc.objects = [obj];
    const bundle = generateCode(doc);
    expect(bundle.js).toContain("// 💬 Doubles every ring of the score bell");
  });

  it("generates nextCostume calls with valid syntax", () => {
    const doc = createProjectDoc();
    const obj = createObject("player", 0, 0);
    obj.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "start" },
      actions: [{ type: "nextCostume" }],
    }];
    doc.objects = [obj];
    expect(() => generateCode(doc)).not.toThrow();
    expect(generateCode(doc).js).toContain("nextCostume(");
  });

  it("serializes costume lists for the next-costume engine", () => {
    const doc = createProjectDoc();
    const obj = createObject("player", 0, 0);
    obj.costumes = [
      { id: "c2", name: "Costume 2", fill: "#ff0000", radius: 50, borderWidth: 0, borderColor: "#ffffff" },
    ];
    doc.objects = [obj];
    const bundle = generateCode(doc);
    expect(bundle.js).toContain("var COSTUMES = {");
    expect(bundle.js).toContain('"player"');
    expect(bundle.js).toContain("#ff0000");
    expect(bundle.js).toContain("function nextCostume");
  });

  it("shows a watcher for a variable even when no rule touches it", () => {
    const doc = createProjectDoc();
    doc.variables.score = 7;
    doc.variables.watchScore = true;
    doc.objects = [createObject("player", 0, 0)];
    const bundle = generateCode(doc);
    expect(bundle.html).toContain("hud-score");
    expect(bundle.html).toContain("Score: 7");
  });

  it("emits watchers + state for user-created (Make a Variable) variables", () => {
    const doc = createProjectDoc();
    doc.variables.custom = { Coins: 4, Lives: 2 };
    doc.variables.watchCustom = ["Coins"];
    doc.objects = [createObject("player", 0, 0)];
    const bundle = generateCode(doc);
    expect(bundle.html).toContain('id="hud-coins"');
    expect(bundle.html).toContain('data-label="Coins"');
    expect(bundle.html).toContain("Coins: 4");
    expect(bundle.html).not.toContain("hud-lives");
    expect(bundle.js).toContain("state.coins = 4;");
    expect(bundle.js).toContain("state.lives = 2;");
    expect(bundle.js).toContain("function setVariable");
  });

  it("scales object size (size %) in generated CSS", () => {
    const doc = createProjectDoc();
    const obj = createObject("coin", 120, 80);
    obj.scale = 150;
    doc.objects = [obj];
    const bundle = generateCode(doc);
    // coin default is 30x30 → 150% = 45x45
    expect(bundle.css).toContain("width: 45px;");
    expect(bundle.css).toContain("height: 45px;");
    expect(bundle.css).toContain("left: 120px;");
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

  it("detects variables referenced inside an operator expression", () => {
    const doc = createProjectDoc();
    const obj = createObject("coin", 0, 0);
    obj.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "start" },
      actions: [{
        type: "changeScore",
        delta: 1,
        expr: { e: "sqrt", x: { e: "var", name: "health" } },
      }],
    }];
    doc.objects = [obj];
    const u = scanVarUse(doc);
    expect(u.score).toBe(true);
    expect(u.health).toBe(true);
  });
});

describe("exprToJS (Operators)", () => {
  it("compiles a literal", () => {
    expect(exprToJS({ e: "num", n: 5 })).toBe("5");
  });
  it("compiles a variable reference to live state", () => {
    expect(exprToJS({ e: "var", name: "score" })).toBe("state.score");
  });
  it("compiles binary arithmetic with parentheses", () => {
    const e: NumExpr = {
      e: "mul",
      a: { e: "add", a: { e: "num", n: 1 }, b: { e: "num", n: 2 } },
      b: { e: "var", name: "score" },
    };
    expect(exprToJS(e)).toBe("((1 + 2) * state.score)");
  });
  it("compiles pick random", () => {
    const e: NumExpr = { e: "pickRandom", a: { e: "num", n: 1 }, b: { e: "num", n: 10 } };
    expect(exprToJS(e)).toContain("Math.random()");
  });
  it("compiles math functions to Math.* calls", () => {
    const e: NumExpr = { e: "sqrt", x: { e: "num", n: 9 } };
    expect(exprToJS(e)).toBe("Math.sqrt(9)");
    expect(exprToJS({ e: "abs", x: { e: "num", n: -3 } })).toBe("Math.abs(-3)");
    expect(exprToJS({ e: "floor", x: { e: "num", n: 3.7 } })).toBe("Math.floor(3.7)");
    expect(exprToJS({ e: "round", x: { e: "num", n: 3.5 } })).toBe("Math.round(3.5)");
    expect(exprToJS({ e: "ln", x: { e: "num", n: 1 } })).toBe("Math.log(1)");
    expect(exprToJS({ e: "log10", x: { e: "num", n: 100 } })).toBe("Math.log10(100)");
  });
  it("compiles power operators", () => {
    expect(exprToJS({ e: "exp", x: { e: "num", n: 1 } })).toBe("Math.exp(1)");
    expect(exprToJS({ e: "pow10", x: { e: "num", n: 2 } })).toBe("Math.pow(10, 2)");
  });
});

describe("generateCode with operator expressions", () => {
  it("emits addScore with a real expression and valid JS", () => {
    const doc = createProjectDoc();
    const obj = createObject("coin", 0, 0);
    obj.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "start" },
      actions: [{
        type: "changeScore",
        delta: 1,
        expr: { e: "add", a: { e: "var", name: "score" }, b: { e: "num", n: 10 } },
      }],
    }];
    doc.objects = [obj];
    const bundle = generateCode(doc);
    expect(bundle.js).toContain("addScore((state.score + 10));");
    expect(bundle.fullDocument).toContain("<!DOCTYPE html>");
  });

  it("emits moveBy with a signed expression", () => {
    const doc = createProjectDoc();
    const obj = createObject("player", 0, 0);
    obj.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "start" },
      actions: [{
        type: "move",
        dir: "left",
        px: 10,
        expr: { e: "mul", a: { e: "num", n: 2 }, b: { e: "num", n: 50 } },
      }],
    }];
    doc.objects = [obj];
    const bundle = generateCode(doc);
    expect(bundle.js).toContain("moveBy(player, -(2 * 50), 0);");
  });

  it("emits jump with an expression", () => {
    const doc = createProjectDoc();
    const obj = createObject("player", 0, 0);
    obj.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "start" },
      actions: [{
        type: "jump",
        power: 520,
        expr: { e: "mul", a: { e: "num", n: 2 }, b: { e: "num", n: 260 } },
      }],
    }];
    doc.objects = [obj];
    const bundle = generateCode(doc);
    expect(bundle.js).toContain("jump(player, (2 * 260));");
  });

  it("shows a HUD for variables referenced only through an expression", () => {
    const doc = createProjectDoc();
    const obj = createObject("coin", 0, 0);
    obj.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "start" },
      actions: [{
        type: "changeHealth",
        delta: -1,
        expr: { e: "sqrt", x: { e: "var", name: "score" } },
      }],
    }];
    doc.objects = [obj];
    const bundle = generateCode(doc);
    expect(bundle.html).toContain("hud-score");
    expect(bundle.html).toContain("hud-health");
  });

  it("emits a random range in a real expression", () => {
    const doc = createProjectDoc();
    const obj = createObject("coin", 0, 0);
    obj.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "start" },
      actions: [{
        type: "changeScore",
        delta: 1,
        expr: { e: "pickRandom", a: { e: "num", n: 1 }, b: { e: "num", n: 10 } },
      }],
    }];
    doc.objects = [obj];
    const bundle = generateCode(doc);
    expect(bundle.js).toContain("addScore((Math.random() * (10 - 1) + 1));");
  });
});
