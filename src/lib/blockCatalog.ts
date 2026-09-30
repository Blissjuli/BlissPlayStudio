// Block definition catalog for the scratch-style snap-together canvas.
// Each entry declares the visual shape, its named input slots (literal
// value boxes vs. reporter/boolean sockets) and dropdown fields. This is
// the single source of truth used by the renderer (BlockCanvas) and the
// compiler (codegen's blockScripts → EventDef[] pass).
//
// Slot types:
//   "num"    — numeric literal box
//   "txt"    — text literal box
//   "report" — oval socket that accepts a reporter block
//   "bool"   — hexagon socket that accepts a boolean block
//   "name"   — a dropdown pulled from a fixed list in `options`

import type { BlockShape } from "./types";

export type BlockCategory =
  | "events"
  | "motion"
  | "looks"
  | "sound"
  | "control"
  | "sensing"
  | "operators"
  | "variables"
  | "myblocks";

export type SlotKind = "num" | "txt" | "report" | "bool" | "name";

export interface SlotDef {
  kind: SlotKind;
  /** Default literal value when the slot is empty / filled by default. */
  default: number | string | boolean;
  /** For "name" slots: allowed options. */
  options?: string[];
}

export interface FieldDef {
  options: string[];
  default: string;
}

export interface BlockDef2 {
  opcode: string;            // canonical id, e.g. "move_steps"
  category: BlockCategory;
  shape: BlockShape;
  label: string;             // display template with {name} placeholders
  /** Where each literal/name placeholder sits in the label, keyed by
   *  the same names used in a BlockNode's slots. */
  slots: Record<string, SlotDef>;
  fields: Record<string, FieldDef>;
  /** Whether this block begins a script (hat). */
  isHat: boolean;
  /** Whether this block terminates a stack (cap). */
  isCap: boolean;
  /** Whether this block wraps a body (C-block). Used for repeat/forever/if. */
  isC: boolean;
  /** Branch map for C-blocks, e.g. { do: "repeat", else: "if-else" }. */
  branches?: Record<string, string>;
}

export const BLOCKDEFS: BlockDef2[] = [
  // ── events ────────────────────────────────────────────────
  { opcode: "when_flag",      category: "events", shape: "hat",   label: "when ⚑ clicked",
    slots: {}, fields: {}, isHat: true, isCap: false, isC: false },
  { opcode: "when_key",       category: "events", shape: "hat",   label: "when {key} pressed",
    slots: { key: { kind: "name", default: "space", options: ["left", "right", "up", "down", "space"] } },
    fields: {}, isHat: true, isCap: false, isC: false },
  { opcode: "when_clicked",   category: "events", shape: "hat",   label: "when this clicked",
    slots: {}, fields: {}, isHat: true, isCap: false, isC: false },
  { opcode: "when_touching",  category: "events", shape: "hat",   label: "when touching {target}",
    slots: { target: { kind: "name", default: "any", options: ["any", "coin", "enemy", "platform", "text", "button", "shape", "player"] } },
    fields: {}, isHat: true, isCap: false, isC: false },
  { opcode: "when_every",     category: "events", shape: "hat",   label: "every {secs} secs",
    slots: { secs: { kind: "num", default: 2 } }, fields: {}, isHat: true, isCap: false, isC: false },

  // ── motion ────────────────────────────────────────────────
  { opcode: "move_steps",     category: "motion", shape: "stack", label: "move {dir} {steps} px",
    slots: { dir: { kind: "name", default: "right", options: ["left", "right", "up", "down"] }, steps: { kind: "num", default: 10 } },
    fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "jump",           category: "motion", shape: "stack", label: "jump {power}",
    slots: { power: { kind: "num", default: 15 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "turn_cw",        category: "motion", shape: "stack", label: "turn {degrees}° clockwise",
    slots: { degrees: { kind: "num", default: 15 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "turn_ccw",       category: "motion", shape: "stack", label: "turn {degrees}° counter-clockwise",
    slots: { degrees: { kind: "num", default: 15 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "goto_xy",        category: "motion", shape: "stack", label: "go to x: {x} y: {y}",
    slots: { x: { kind: "num", default: 0 }, y: { kind: "num", default: 0 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "glide_xy",       category: "motion", shape: "stack", label: "glide {secs} secs to x: {x} y: {y}",
    slots: { secs: { kind: "num", default: 1 }, x: { kind: "num", default: 0 }, y: { kind: "num", default: 0 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "point_dir",      category: "motion", shape: "stack", label: "point in direction {dir}",
    slots: { dir: { kind: "num", default: 90 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "bounce",         category: "motion", shape: "stack", label: "if on edge, bounce",
    slots: {}, fields: {}, isHat: false, isCap: false, isC: false },

  // ── looks ─────────────────────────────────────────────────
  { opcode: "say",            category: "looks",  shape: "stack", label: "say {text}",
    slots: { text: { kind: "txt", default: "Hello!" } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "win",            category: "looks",  shape: "stack", label: "win level: {text}",
    slots: { text: { kind: "txt", default: "You win!" } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "gameover",       category: "looks",  shape: "stack", label: "game over: {text}",
    slots: { text: { kind: "txt", default: "Game Over!" } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "next_costume",   category: "looks",  shape: "stack", label: "next costume",
    slots: {}, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "switch_costume", category: "looks",  shape: "stack", label: "switch costume to {name}",
    slots: { name: { kind: "name", default: "Costume 1", options: [] } },
    fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "next_backdrop",  category: "looks",  shape: "stack", label: "next backdrop",
    slots: {}, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "switch_backdrop", category: "looks", shape: "stack", label: "switch backdrop to {name}",
    slots: { name: { kind: "name", default: "Backdrop 1", options: [] } },
    fields: {}, isHat: false, isCap: false, isC: false },

  // ── sound ─────────────────────────────────────────────────
  { opcode: "play_sound",     category: "sound",  shape: "stack", label: "play {sound}",
    slots: { sound: { kind: "name", default: "beep", options: ["beep", "pop", "jump", "collect", "hurt", "win", "lose", "click", "sparkle", "whoosh"] } },
    fields: {}, isHat: false, isCap: false, isC: false },

  // ── sensing ──────────────────────────────────────────────
  { opcode: "ask",            category: "sensing", shape: "stack", label: "ask {question}",
    slots: { question: { kind: "txt", default: "What's your name?" } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "mouse_x",        category: "sensing", shape: "reporter", label: "mouse x",
    slots: {}, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "mouse_y",        category: "sensing", shape: "reporter", label: "mouse y",
    slots: {}, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "timer",          category: "sensing", shape: "reporter", label: "timer",
    slots: {}, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "key_pressed_b",  category: "sensing", shape: "boolean", label: "key {key} pressed?",
    slots: { key: { kind: "name", default: "space", options: ["left", "right", "up", "down", "space"] } },
    fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "touching_b",     category: "sensing", shape: "boolean", label: "touching {target}?",
    slots: { target: { kind: "name", default: "edge", options: ["edge", "mouse-pointer", "any", "coin", "enemy", "platform", "player"] } },
    fields: {}, isHat: false, isCap: false, isC: false },

  // ── control ───────────────────────────────────────────────
  { opcode: "if",             category: "control", shape: "c",   label: "if {cond} ◀",
    slots: { cond: { kind: "bool", default: true } }, fields: {},
    isHat: false, isCap: false, isC: true, branches: { do: "if" } },
  { opcode: "repeat",         category: "control", shape: "c",   label: "repeat {times} ▶",
    slots: { times: { kind: "num", default: 3 } }, fields: {},
    isHat: false, isCap: false, isC: true, branches: { do: "repeat" } },
  { opcode: "forever",        category: "control", shape: "c",   label: "forever ▶",
    slots: {}, fields: {}, isHat: false, isCap: false, isC: true, branches: { do: "forever" } },
  { opcode: "restart",        category: "control", shape: "stack", label: "restart game",
    slots: {}, fields: {}, isHat: false, isCap: false, isC: false },

  // ── variables ─────────────────────────────────────────────
  { opcode: "change_score",   category: "variables", shape: "stack", label: "change score by {delta}",
    slots: { delta: { kind: "num", default: 1 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "change_health",  category: "variables", shape: "stack", label: "change health by {delta}",
    slots: { delta: { kind: "num", default: 1 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "destroy_self",   category: "variables", shape: "stack", label: "destroy self",
    slots: {}, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "destroy_type",   category: "variables", shape: "stack", label: "destroy {target}s",
    slots: { target: { kind: "name", default: "coin", options: ["coin", "enemy", "platform", "text", "button", "shape", "player"] } },
    fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "spawn",          category: "variables", shape: "stack", label: "spawn {target}",
    slots: { target: { kind: "name", default: "enemy", options: ["coin", "enemy", "platform", "text", "button", "shape", "player"] } },
    fields: {}, isHat: false, isCap: false, isC: false },

  // ── operators (reporters / booleans) ──────────────────────
  { opcode: "add",            category: "operators", shape: "reporter", label: "{a} + {b}",
    slots: { a: { kind: "report", default: 0 }, b: { kind: "report", default: 0 } },
    fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "sub",            category: "operators", shape: "reporter", label: "{a} − {b}",
    slots: { a: { kind: "report", default: 0 }, b: { kind: "report", default: 0 } },
    fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "mul",            category: "operators", shape: "reporter", label: "{a} × {b}",
    slots: { a: { kind: "report", default: 0 }, b: { kind: "report", default: 0 } },
    fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "div",            category: "operators", shape: "reporter", label: "{a} ÷ {b}",
    slots: { a: { kind: "report", default: 0 }, b: { kind: "report", default: 1 } },
    fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "mod",            category: "operators", shape: "reporter", label: "{a} mod {b}",
    slots: { a: { kind: "report", default: 0 }, b: { kind: "report", default: 1 } },
    fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "random",         category: "operators", shape: "reporter", label: "pick random {a} to {b}",
    slots: { a: { kind: "report", default: 1 }, b: { kind: "report", default: 10 } },
    fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "sqrt",           category: "operators", shape: "reporter", label: "√{x}",
    slots: { x: { kind: "report", default: 0 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "abs",            category: "operators", shape: "reporter", label: "abs {x}",
    slots: { x: { kind: "report", default: 0 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "floor",          category: "operators", shape: "reporter", label: "floor {x}",
    slots: { x: { kind: "report", default: 0 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "ceil",           category: "operators", shape: "reporter", label: "ceil {x}",
    slots: { x: { kind: "report", default: 0 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "round",          category: "operators", shape: "reporter", label: "round {x}",
    slots: { x: { kind: "report", default: 0 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "sin",            category: "operators", shape: "reporter", label: "sin {x}",
    slots: { x: { kind: "report", default: 0 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "cos",            category: "operators", shape: "reporter", label: "cos {x}",
    slots: { x: { kind: "report", default: 0 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "tan",            category: "operators", shape: "reporter", label: "tan {x}",
    slots: { x: { kind: "report", default: 0 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "ln",             category: "operators", shape: "reporter", label: "ln {x}",
    slots: { x: { kind: "report", default: 1 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "log10",          category: "operators", shape: "reporter", label: "log₁₀ {x}",
    slots: { x: { kind: "report", default: 1 } }, fields: {}, isHat: false, isCap: false, isC: false },

  // ── boolean operators (hexagon, condition sockets) ────────
  { opcode: "cond_touching",  category: "operators", shape: "boolean", label: "touching {target}?",
    slots: { target: { kind: "name", default: "coin", options: ["coin", "enemy", "platform", "text", "button", "shape", "player", "any"] } },
    fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "cond_key",       category: "operators", shape: "boolean", label: "key {key} pressed?",
    slots: { key: { kind: "name", default: "space", options: ["left", "right", "up", "down", "space"] } },
    fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "score_ge",       category: "operators", shape: "boolean", label: "score ≥ {n}",
    slots: { n: { kind: "num", default: 5 } }, fields: {}, isHat: false, isCap: false, isC: false },
  { opcode: "health_le",      category: "operators", shape: "boolean", label: "health ≤ {n}",
    slots: { n: { kind: "num", default: 0 } }, fields: {}, isHat: false, isCap: false, isC: false },

  // ── my blocks ────────────────────────────────────────────
  { opcode: "define_block",   category: "myblocks", shape: "hat", label: "define {block_name}",
    slots: { block_name: { kind: "txt", default: "my block" } }, fields: {}, isHat: true, isCap: false, isC: false },
  { opcode: "call_block",     category: "myblocks", shape: "stack", label: "call {block_name}",
    slots: { block_name: { kind: "txt", default: "my block" } }, fields: {}, isHat: false, isCap: false, isC: false },
];

const byOpcode = new Map<string, BlockDef2>();
for (const d of BLOCKDEFS) byOpcode.set(d.opcode, d);

export function blockDef(opcode: string): BlockDef2 | undefined {
  return byOpcode.get(opcode);
}

/** Color for a category (exact Scratch 3.0 hex). */
export function categoryColor(cat: BlockCategory): string {
  switch (cat) {
    case "events":    return "#ffbf00";
    case "motion":    return "#4c97ff";
    case "looks":     return "#9966ff";
    case "sound":     return "#cf63cf";
    case "control":   return "#ffab19";
    case "sensing":   return "#5cb1d6";
    case "operators": return "#59c059";
    case "variables": return "#ff8c1a";
    case "myblocks":  return "#ff6680";
  }
}

/** Build a fresh BlockNode of a given opcode with default slot values. */
export function createBlock(opcode: string): { node: import("./types").BlockNode; shape: BlockShape } | null {
  const def = blockDef(opcode);
  if (!def) return null;
  const node: import("./types").BlockNode = {
    id: "",
    opcode,
    shape: def.shape,
    inputs: {},
    fields: {},
    next: null,
  };
  for (const [name, slot] of Object.entries(def.slots)) {
    if (slot.kind === "report" || slot.kind === "bool") {
      node.inputs[name] = { kind: "empty" };
    } else if (slot.kind === "name") {
      // dropdown → fields (and mirror literal into inputs for easy reads)
      node.fields[name] = String(slot.default);
      node.inputs[name] = { kind: "literal", value: String(slot.default) };
    } else {
      node.inputs[name] = { kind: "literal", value: slot.default as string | number };
    }
  }
  if (def.isC) node.children = {};
  return { node, shape: def.shape };
}

export function isReporter(opcode: string): boolean {
  const d = blockDef(opcode);
  return !!d && d.shape === "reporter";
}
