// Block compiler — converts a snap-together BlockScriptSet tree
// (stored on ProjectDoc.blockScripts) into the existing LogicRule[]
// that the classic codegen consumes, WITHOUT modifying codegen.ts.
//
// This is the "bridge": the new scratch-style canvas writes a block tree;
// we flatten it down to game object `logic` rules so the untouched
// generator keeps turning projects into real HTML/CSS/JS.

import type {
  ActionDef,
  BlockNode,
  BlockScriptSet,
  Cond,
  EventDef,
  LogicRule,
  NumExpr,
  ProjectDoc,
} from "./types";
import { uid } from "./id";

// ── helpers ─────────────────────────────────────────────────
function lit(n: BlockNode, slotId: string): string | number {
  const v = n.inputs[slotId];
  return v?.kind === "literal" ? v.value : "";
}

function litNum(n: BlockNode, slotId: string, fallback: number): number {
  const v = lit(n, slotId);
  const num = Number(v);
  return Number.isFinite(num) ? num : fallback;
}

function litStr(n: BlockNode, slotId: string, fallback: string): string {
  const v = lit(n, slotId);
  return typeof v === "string" && v !== "" ? v : fallback;
}

function hasReporter(n: BlockNode, slotId: string): boolean {
  return n.inputs[slotId]?.kind === "node";
}

function reporterNode(n: BlockNode, slotId: string): BlockNode | null {
  const v = n.inputs[slotId];
  return v?.kind === "node" ? v.node : null;
}

// ── reporter → NumExpr ──────────────────────────────────────
function reporterToExpr(n: BlockNode): NumExpr {
  const lit = (slotId: string): NumExpr => {
    const child = n.inputs[slotId]?.kind === "node" ? n.inputs[slotId].node : null;
    return child ? reporterToExpr(child) : { e: "num", n: litNum(n, slotId, 0) };
  };
  switch (n.opcode) {
    case "add":   return { e: "add", a: lit("a"), b: lit("b") };
    case "sub":   return { e: "sub", a: lit("a"), b: lit("b") };
    case "mul":   return { e: "mul", a: lit("a"), b: lit("b") };
    case "div":   return { e: "div", a: lit("a"), b: lit("b") };
    case "mod":   return { e: "mod", a: lit("a"), b: lit("b") };
    case "random": return { e: "pickRandom", a: lit("a"), b: lit("b") };
    case "sqrt":  return { e: "sqrt", x: lit("x") };
    case "abs":   return { e: "abs", x: lit("x") };
    case "floor": return { e: "floor", x: lit("x") };
    case "ceil":  return { e: "ceil", x: lit("x") };
    case "round": return { e: "round", x: lit("x") };
    case "sin":   return { e: "sin", x: lit("x") };
    case "cos":   return { e: "cos", x: lit("x") };
    case "tan":   return { e: "tan", x: lit("x") };
    case "ln":    return { e: "ln", x: lit("x") };
    case "log10": return { e: "log10", x: lit("x") };
    default:      return lit("x");
  }
}

// ── boolean → Cond ──────────────────────────────────────────
function booleanToCond(n: BlockNode): Cond {
  switch (n.opcode) {
    case "cond_key":
      return { kind: "keyDown", key: litStr(n, "key", "space") as never };
    case "cond_touching":
      return { kind: "touching", target: litStr(n, "target", "any") as never };
    default: {
      const num = litNum(n, "x", 0);
      return { kind: "scoreAtLeast", n: num };
    }
  }
}

// ── body blocks → ActionDef[] ───────────────────────────────
function bodyToActions(body: BlockNode[]): ActionDef[] {
  const out: ActionDef[] = [];
  for (const n of body) out.push(...nodeToActions(n));
  return out;
}

/** Convert a single non-hat block (plus its `next` chain / C-branches)
 *  into one or more ActionDefs. A hat returns an empty list. */
function nodeToActions(n: BlockNode): ActionDef[] {
  const action = (a: ActionDef): ActionDef[] => {
    const tail = n.next ? nodeToActions(n.next) : [];
    return [a, ...tail];
  };

  switch (n.opcode) {
    case "move_steps": {
      const dir = litStr(n, "dir", "right") as "left" | "right" | "up" | "down";
      const expr = reporterNode(n, "steps") ? reporterToExpr(reporterNode(n, "steps")!) : undefined;
      return action({ type: "move", dir, px: litNum(n, "steps", 10), expr });
    }
    case "jump": {
      const expr = reporterNode(n, "power") ? reporterToExpr(reporterNode(n, "power")!) : undefined;
      return action({ type: "jump", power: litNum(n, "power", 15), expr });
    }
    case "say":
      return action({ type: "showMessage", text: litStr(n, "text", "Hello!") });
    case "win":
      return action({ type: "win", text: litStr(n, "text", "You win!") });
    case "gameover":
      return action({ type: "gameOver", text: litStr(n, "text", "Game Over!") });
    case "next_costume":
      return action({ type: "nextCostume" });
    case "switch_costume":
      return action({ type: "switchCostume", name: litStr(n, "name", "Costume 1") });
    case "next_backdrop":
      return action({ type: "nextBackdrop" });
    case "switch_backdrop":
      return action({ type: "switchBackdrop", name: litStr(n, "name", "Backdrop 1") });
    case "play_sound":
      return action({ type: "playSound", sound: litStr(n, "sound", "beep") as never });
    case "if": {
      const condNode = reporterNode(n, "cond");
      const condition: Cond = condNode ? booleanToCond(condNode) : { kind: "scoreAtLeast", n: 1 };
      const actions = bodyToActions(n.children?.do ?? []);
      return action({ type: "if", condition, actions });
    }
    case "repeat": {
      const actions = bodyToActions(n.children?.do ?? []);
      return action({ type: "repeat", times: litNum(n, "times", 3), actions });
    }
    case "forever": {
      const actions = bodyToActions(n.children?.do ?? []);
      // classic codegen clamps repeat to 50 — a faithful "forever" would
      // need engine support we deliberately did not add to codegen.
      return action({ type: "repeat", times: 50, actions });
    }
    case "restart":
      return action({ type: "restart" });
    case "change_score": {
      const expr = reporterNode(n, "delta") ? reporterToExpr(reporterNode(n, "delta")!) : undefined;
      return action({ type: "changeScore", delta: litNum(n, "delta", 1), expr });
    }
    case "change_health": {
      const slotId = n.inputs["health"] ? "health" : "delta";
      const expr = reporterNode(n, slotId) ? reporterToExpr(reporterNode(n, slotId)!) : undefined;
      return action({ type: "changeHealth", delta: litNum(n, slotId, 1), expr });
    }
    case "destroy_self":
      return action({ type: "destroySelf" });
    case "destroy_type":
      return action({ type: "destroyType", target: litStr(n, "target", "coin") as never });
    case "spawn":
      return action({ type: "spawn", objectType: litStr(n, "target", "enemy") as never });
    default:
      return n.next ? nodeToActions(n.next) : [];
  }
}

// ── hat → EventDef ──────────────────────────────────────────
function hatToEvent(n: BlockNode): EventDef {
  switch (n.opcode) {
    case "when_flag": return { type: "start" };
    case "when_clicked": return { type: "click" };
    case "when_key":
      return { type: "key", key: litStr(n, "key", "space") as never };
    case "when_touching":
      return { type: "collisionWith", target: litStr(n, "target", "any") as never };
    case "when_every":
      return { type: "every", seconds: litNum(n, "secs", 2) };
    default: return { type: "start" };
  }
}

/** Compile a single block stack (whose root is a hat) into a LogicRule. */
export function stackToRule(stackRoot: BlockNode): LogicRule | null {
  if (stackRoot.shape !== "hat") return null;
  const actions = stackRoot.next ? nodeToActions(stackRoot.next) : [];
  return {
    id: uid("blk"),
    enabled: true,
    event: hatToEvent(stackRoot),
    actions,
  };
}

/** Merge every block stack in a set into LogicRule[]. */
export function blockSetToRules(set: BlockScriptSet | undefined): LogicRule[] {
  if (!set) return [];
  const rules: LogicRule[] = [];
  for (const stack of set.stacks) {
    const rule = stackToRule(stack.root);
    if (rule) rules.push(rule);
  }
  return rules;
}

/** Rebuild every object's `.logic` from its block canvas (this is the
 *  source of truth when block mode is active). */
export function applyBlockScripts(doc: ProjectDoc): void {
  const scripts = doc.blockScripts;
  for (const o of doc.objects) {
    const set = scripts?.[o.id];
    o.logic = blockSetToRules(set);
  }
}

/**
 * Return a cloned, codegen-ready copy of `doc`. When the project's
 * scriptMode is "blocks", each object's `logic` in the returned clone is
 * rebuilt from its block canvas. This is NON-destructive — the original
 * doc keeps its rule-row `logic` intact, so switching back to rule mode
 * never loses work. Pass the return value to generateCode().
 */
export function makeCodegenDoc(doc: ProjectDoc): ProjectDoc {
  const next: ProjectDoc = JSON.parse(JSON.stringify(doc));
  if (next.settings.scriptMode === "blocks") {
    for (const o of next.objects) {
      const set = next.blockScripts?.[o.id];
      o.logic = blockSetToRules(set);
    }
  }
  return next;
}
