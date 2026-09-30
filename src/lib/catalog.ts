// Block palette catalog — the full set of Scratch-style blocks a learner
// can snap into a script. Kept a separate module so the editor shell can
// import it (and the selected project) together on route load.

import type { ActionDef, EventDef, NumExpr } from "./types";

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

export interface CategoryMeta {
  id: BlockCategory;
  label: string;
  color: string; // exact Scratch category hex
  icon: string;
}

// Exact Scratch 3.0 category colors.
export const CATEGORIES: CategoryMeta[] = [
  { id: "motion",    label: "Motion",    color: "var(--scratch-motion)",    icon: "➤" },
  { id: "looks",     label: "Looks",     color: "var(--scratch-looks)",     icon: "✪" },
  { id: "sound",     label: "Sound",     color: "var(--scratch-sound)",     icon: "♪" },
  { id: "events",    label: "Events",    color: "var(--scratch-events)",    icon: "⚑" },
  { id: "control",   label: "Control",   color: "var(--scratch-control)",   icon: "⟳" },
  { id: "sensing",   label: "Sensing",   color: "var(--scratch-sensing)",   icon: "📡" },
  { id: "operators", label: "Operators", color: "var(--scratch-operators)", icon: "∑" },
  { id: "variables", label: "Data",      color: "var(--scratch-data)",      icon: "🅧" },
  { id: "myblocks",  label: "My Blocks", color: "var(--scratch-myblocks)",  icon: "🧩" },
];

export interface BlockDef {
  label: string;
  category: BlockCategory;
  event?: EventDef;
  action?: ActionDef;
  /** Attached operator reporter (Operators palette chips). Clicking one
      drops a default instance of this operator into the focused expression
      slot of the active logic block. */
  operator?: NumExpr;
}

export const BLOCKS: BlockDef[] = [
  // Events
  { label: "when game starts",       category: "events", event: { type: "start" } },
  { label: "when ← pressed",         category: "events", event: { type: "key", key: "left" } },
  { label: "when → pressed",         category: "events", event: { type: "key", key: "right" } },
  { label: "when ↑ pressed",         category: "events", event: { type: "key", key: "up" } },
  { label: "when ↓ pressed",         category: "events", event: { type: "key", key: "down" } },
  { label: "when space pressed",     category: "events", event: { type: "key", key: "space" } },
  { label: "when clicked",           category: "events", event: { type: "click" } },
  { label: "when touches…",          category: "events", event: { type: "collisionWith", target: "any" } },
  { label: "every 2 seconds",        category: "events", event: { type: "every", seconds: 2 } },

  // Motion
  { label: "move right 10px",        category: "motion", action: { type: "move", dir: "right", px: 10 } },
  { label: "move left 10px",         category: "motion", action: { type: "move", dir: "left", px: 10 } },
  { label: "move up 10px",           category: "motion", action: { type: "move", dir: "up", px: 10 } },
  { label: "move down 10px",         category: "motion", action: { type: "move", dir: "down", px: 10 } },
  { label: "jump",                   category: "motion", action: { type: "jump", power: 520 } },

  // Looks
  { label: "show message",           category: "looks", action: { type: "showMessage", text: "Hello!" } },
  { label: "win level",              category: "looks", action: { type: "win", text: "You win!" } },
  { label: "game over",              category: "looks", action: { type: "gameOver", text: "Game Over!" } },
  { label: "next costume",           category: "looks", action: { type: "nextCostume" } },
  { label: "switch costume",         category: "looks", action: { type: "switchCostume", name: "Costume 1" } },
  { label: "next backdrop",          category: "looks", action: { type: "nextBackdrop" } },
  { label: "switch backdrop",        category: "looks", action: { type: "switchBackdrop", name: "Backdrop 1" } },

  // Sound
  { label: "play beep",             category: "sound", action: { type: "playSound", sound: "beep" } },
  { label: "play pop",              category: "sound", action: { type: "playSound", sound: "pop" } },
  { label: "play jump",             category: "sound", action: { type: "playSound", sound: "jump" } },
  { label: "play collect",          category: "sound", action: { type: "playSound", sound: "collect" } },
  { label: "play hurt",             category: "sound", action: { type: "playSound", sound: "hurt" } },
  { label: "play win",              category: "sound", action: { type: "playSound", sound: "win" } },
  { label: "play sparkle",          category: "sound", action: { type: "playSound", sound: "sparkle" } },

  // Control
  { label: "if score ≥ 5",           category: "control", action: { type: "if", condition: { kind: "scoreAtLeast", n: 5 }, actions: [] } },
  { label: "if health ≤ 0",          category: "control", action: { type: "if", condition: { kind: "healthAtMost", n: 0 }, actions: [] } },
  { label: "if touching…",           category: "control", action: { type: "if", condition: { kind: "touching", target: "any" }, actions: [] } },
  { label: "repeat 3×",              category: "control", action: { type: "repeat", times: 3, actions: [] } },
  { label: "repeat 5×",              category: "control", action: { type: "repeat", times: 5, actions: [] } },
  { label: "restart game",           category: "control", action: { type: "restart" } },

  // Sensing
  { label: "ask and wait",           category: "sensing", action: { type: "showMessage", text: "What's your name?" } },
  { label: "key pressed?",           category: "sensing", action: { type: "if", condition: { kind: "keyDown", key: "space" }, actions: [] } },
  { label: "touching edge?",         category: "sensing", action: { type: "if", condition: { kind: "touching", target: "any" }, actions: [] } },

  // Variables
  { label: "change score +1",        category: "variables", action: { type: "changeScore", delta: 1 } },
  { label: "change score −1",        category: "variables", action: { type: "changeScore", delta: -1 } },
  { label: "change health +1",       category: "variables", action: { type: "changeHealth", delta: 1 } },
  { label: "change health −1",       category: "variables", action: { type: "changeHealth", delta: -1 } },
  { label: "destroy self",           category: "variables", action: { type: "destroySelf" } },
  { label: "destroy type",           category: "variables", action: { type: "destroyType", target: "coin" } },
  { label: "spawn enemy",            category: "variables", action: { type: "spawn", objectType: "enemy" } },

  // Operators — reporter blocks. These produce a value that gets inserted
  // into a numeric slot (e.g. "change score by…", "jump by…") rather than
  // forming their own script. Defaults are the "empty" two-operand shapes.
  { label: "▢ + ▢",                  category: "operators", operator: { e: "add", a: { e: "num", n: 0 }, b: { e: "num", n: 0 } } },
  { label: "▢ − ▢",                  category: "operators", operator: { e: "sub", a: { e: "num", n: 0 }, b: { e: "num", n: 0 } } },
  { label: "▢ × ▢",                  category: "operators", operator: { e: "mul", a: { e: "num", n: 0 }, b: { e: "num", n: 0 } } },
  { label: "▢ ÷ ▢",                  category: "operators", operator: { e: "div", a: { e: "num", n: 0 }, b: { e: "num", n: 0 } } },
  { label: "▢ mod ▢",                category: "operators", operator: { e: "mod", a: { e: "num", n: 0 }, b: { e: "num", n: 1 } } },
  { label: "pick random ▢ to ▢",     category: "operators", operator: { e: "pickRandom", a: { e: "num", n: 1 }, b: { e: "num", n: 10 } } },
  { label: "sqrt of ▢",              category: "operators", operator: { e: "sqrt", x: { e: "num", n: 0 } } },
  { label: "abs of ▢",               category: "operators", operator: { e: "abs", x: { e: "num", n: 0 } } },
  { label: "floor of ▢",             category: "operators", operator: { e: "floor", x: { e: "num", n: 0 } } },
  { label: "ceil of ▢",              category: "operators", operator: { e: "ceil", x: { e: "num", n: 0 } } },
  { label: "round of ▢",             category: "operators", operator: { e: "round", x: { e: "num", n: 0 } } },
  { label: "sin of ▢",               category: "operators", operator: { e: "sin", x: { e: "num", n: 0 } } },
  { label: "cos of ▢",               category: "operators", operator: { e: "cos", x: { e: "num", n: 0 } } },
  { label: "tan of ▢",               category: "operators", operator: { e: "tan", x: { e: "num", n: 0 } } },
  { label: "ln of ▢",                category: "operators", operator: { e: "ln", x: { e: "num", n: 1 } } },
  { label: "log₁₀ of ▢",             category: "operators", operator: { e: "log10", x: { e: "num", n: 1 } } },
  { label: "e^▢",                    category: "operators", operator: { e: "exp", x: { e: "num", n: 0 } } },
  { label: "10^▢",                   category: "operators", operator: { e: "pow10", x: { e: "num", n: 0 } } },

  // My Blocks
  { label: "define my block",        category: "myblocks", event: { type: "start" } },
  { label: "call my block",          category: "myblocks", action: { type: "playSound", sound: "beep" } },
];