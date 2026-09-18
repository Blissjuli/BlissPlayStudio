// Smoke test: the block palette must offer all 9 Scratch categories with
// real, droppable blocks, and dropping a block onto a script set must move
// the "Blocks: N" counter from 0 → 1. Guards the palette-empty regression.
import { describe, it, expect } from "vitest";
import { CATEGORIES } from "../lib/catalog";
import { BLOCKDEFS, blockDef, categoryColor } from "../lib/blockCatalog";
import { createBlock } from "../lib/blockCatalog";
import { addStack, countBlocksInSet } from "../lib/blockTree";
import type { BlockScriptSet } from "../lib/types";

describe("palette has all 9 Scratch categories populated", () => {
  for (const cat of CATEGORIES) {
    it(`${cat.label} (${cat.id}) has at least one block in BLOCKDEFS`, () => {
      const defs = BLOCKDEFS.filter((d) => d.category === cat.id);
      expect(defs.length).toBeGreaterThan(0);
    });
  }

  it("exposes the exact Scratch colors for the categories", () => {
    expect(categoryColor("motion")).toBe("#4c97ff");
    expect(categoryColor("looks")).toBe("#9966ff");
    expect(categoryColor("sound")).toBe("#cf63cf");
    expect(categoryColor("events")).toBe("#ffbf00");
    expect(categoryColor("control")).toBe("#ffab19");
    expect(categoryColor("sensing")).toBe("#5cb1d6");
    expect(categoryColor("operators")).toBe("#59c059");
    expect(categoryColor("variables")).toBe("#ff8c1a");
    expect(categoryColor("myblocks")).toBe("#ff6680");
  });
});

describe("dropping a block onto the canvas increments the block counter", () => {
  it("every block def can be instantiated and every category can be dragged in", () => {
    for (const def of BLOCKDEFS) {
      const created = createBlock(def.opcode);
      expect(created).not.toBeNull();
      if (!created) continue;
      expect(created.node.opcode).toBe(def.opcode);
      const viaDef = blockDef(def.opcode);
      expect(viaDef?.category).toBe(def.category);
    }
  });

  it("Blocks: 0 → Blocks: 1 when a stack is added, and → N with a chain", () => {
    const set: BlockScriptSet = { stacks: [] };
    expect(countBlocksInSet(set)).toBe(0);

    const created = createBlock("move_steps");
    expect(created).not.toBeNull();
    if (!created) throw new Error("move_steps should exist");
    addStack(set, created.node, 40, 40);
    expect(countBlocksInSet(set)).toBe(1);

    const second = createBlock("turn_cw");
    expect(second).not.toBeNull();
    if (!second) throw new Error("turn_cw should exist");
    addStack(set, second.node, 40, 80);
    expect(countBlocksInSet(set)).toBe(2);
  });

  it("newly added motion + sensing + myblocks opcodes are reachable from the catalog", () => {
    for (const opcode of [
      "turn_cw",
      "turn_ccw",
      "goto_xy",
      "glide_xy",
      "point_dir",
      "bounce",
      "ask",
      "mouse_x",
      "mouse_y",
      "timer",
      "key_pressed_b",
      "touching_b",
      "define_block",
      "call_block",
    ]) {
      expect(blockDef(opcode)?.opcode).toBe(opcode);
    }
  });
});