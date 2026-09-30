"use client";

// Block interpreter — async execution engine for snap-together block scripts.
// Ported from block-editor/js/interpreter.js into a React hook. Reads
// doc.blockScripts, starts threads on green flag / hat events, and
// mutates doc.objects[] sprite state via the editor store.

import { useCallback, useRef } from "react";
import { useEditor } from "@/stores/editor";
import { blockDef } from "@/lib/blockCatalog";
import type { BlockNode, GameObject, ProjectDoc } from "@/lib/types";

interface Thread {
  objectId: string;
  stack: BlockNode[];
  index: number;
  dead: boolean;
}

interface BlockInterpreter {
  greenFlag: () => void;
  stopAll: () => void;
  isRunning: () => boolean;
}

const STAGE_W = 480;
const STAGE_H = 360;

let timerStart = Date.now();

const mouseX = () => STAGE_W / 2;
const mouseY = () => STAGE_H / 2;

/** Convert object direction (Scratch convention: 90 = right, 0 = up) to dx/dy. */
function dirToVector(deg: number): { dx: number; dy: number } {
  const rad = (normDir(deg) * Math.PI) / 180;
  return { dx: Math.sin(rad), dy: -Math.cos(rad) };
}

function litNum(node: BlockNode, key: string, fallback: number): number {
  const v = node.inputs[key];
  if (v?.kind === "literal") {
    const n = Number(v.value);
    return Number.isFinite(n) ? n : fallback;
  }
  if (v?.kind === "node") {
    const child = v.node;
    if (child) return evalReporter(child);
  }
  return fallback;
}

function litStr(node: BlockNode, key: string, fallback: string): string {
  const v = node.inputs[key];
  if (v?.kind === "literal") {
    return typeof v.value === "string" && v.value !== "" ? v.value : fallback;
  }
  if (v?.kind === "node") {
    return fallback;
  }
  return fallback;
}

function litBool(node: BlockNode, key: string): boolean {
  const v = node.inputs[key];
  if (v?.kind === "literal") {
    if (typeof v.value === "boolean") return v.value;
    if (typeof v.value === "number") return v.value !== 0;
    if (typeof v.value === "string") return v.value !== "" && v.value !== "false";
    return true;
  }
  if (v?.kind === "node") {
    return evalBoolean(v.node);
  }
  return true;
}

function evalReporter(n: BlockNode): number {
  switch (n.opcode) {
    case "add":   return litNum(n, "a", 0) + litNum(n, "b", 0);
    case "sub":   return litNum(n, "a", 0) - litNum(n, "b", 0);
    case "mul":   return litNum(n, "a", 0) * litNum(n, "b", 0);
    case "div":   { const b = litNum(n, "b", 1); return b !== 0 ? litNum(n, "a", 0) / b : 0; }
    case "mod":   { const b = litNum(n, "b", 1); return b !== 0 ? litNum(n, "a", 0) % b : 0; }
    case "random": {
      const a = litNum(n, "a", 1), b = litNum(n, "b", 10);
      const lo = Math.min(a, b), hi = Math.max(a, b);
      return lo + Math.random() * (hi - lo);
    }
    case "sqrt":  return Math.sqrt(Math.max(0, litNum(n, "x", 0)));
    case "abs":   return Math.abs(litNum(n, "x", 0));
    case "floor": return Math.floor(litNum(n, "x", 0));
    case "ceil":  return Math.ceil(litNum(n, "x", 0));
    case "round": return Math.round(litNum(n, "x", 0));
    case "sin":   return Math.sin((litNum(n, "x", 0) * Math.PI) / 180);
    case "cos":   return Math.cos((litNum(n, "x", 0) * Math.PI) / 180);
    case "tan":   return Math.tan((litNum(n, "x", 0) * Math.PI) / 180);
    case "ln":    return Math.log(Math.max(1e-10, litNum(n, "x", 1)));
    case "log10": return Math.log10(Math.max(1e-10, litNum(n, "x", 1)));
    case "mouse_x": return mouseX();
    case "mouse_y": return mouseY();
    case "timer":   return Math.round(((Date.now() - timerStart) / 1000) * 100) / 100;
    default:      return 0;
  }
}

function evalBoolean(n: BlockNode): boolean {
  switch (n.opcode) {
    case "cond_touching": return false;
    case "cond_key":      return false;
    case "score_ge":      return false;
    case "health_le":     return false;
    case "touching_b":    return false;
    case "key_pressed_b": return false;
    default:              return true;
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((res) => setTimeout(res, ms));
}

async function animate(ms: number, updater: (t: number) => void): Promise<void> {
  const total = Math.max(50, ms);
  const steps = Math.ceil(total / 16);
  for (let i = 1; i <= steps; i++) {
    await wait(16);
    updater(i / steps);
  }
  updater(1);
}

function normDir(d: number): number {
  return ((d % 360) + 360) % 360;
}

export function useBlockInterpreter(): BlockInterpreter {
  const threadsRef = useRef<Thread[]>([]);
  const stopRef = useRef(false);
  const runningRef = useRef(false);

  const getDoc = useCallback(() => useEditor.getState().doc, []);

  const patchObj = useCallback((objId: string, fn: (o: GameObject) => void) => {
    useEditor.getState().mutate((d) => {
      const o = d.objects.find((x) => x.id === objId);
      if (o) fn(o);
    }, { history: false });
  }, []);

  const execBlock = useCallback(async (objId: string, node: BlockNode): Promise<boolean> => {
    if (stopRef.current) return false;

    const doc = getDoc();
    if (!doc) return false;

    const obj = doc.objects.find((o) => o.id === objId);
    if (!obj) return false;

    const yPx = obj.y;

    switch (node.opcode) {
      case "move_steps": {
        const dir = litStr(node, "dir", "right");
        const steps = litNum(node, "steps", 10);
        const angle = dir === "up" ? 0 : dir === "down" ? 180 : dir === "left" ? 270 : 90;
        const rad = (normDir(angle) * Math.PI) / 180;
        const dx = steps * Math.sin(rad);
        const dy = -steps * Math.cos(rad);
        const sx = obj.x, sy = obj.y;
        await animate(150, (t) => {
          patchObj(objId, (o) => { o.x = Math.round(sx + dx * t); o.y = Math.round(sy + dy * t); });
        });
        break;
      }
      case "jump": {
        const power = litNum(node, "power", 15);
        await animate(120, (t) => {
          patchObj(objId, (o) => { o.y = Math.round(yPx - power * t); });
        });
        break;
      }
      case "turn_cw": {
        const deg = litNum(node, "degrees", 15);
        patchObj(objId, (o) => { o.rotation = normDir(o.rotation + deg); });
        break;
      }
      case "turn_ccw": {
        const deg = litNum(node, "degrees", 15);
        patchObj(objId, (o) => { o.rotation = normDir(o.rotation - deg); });
        break;
      }
      case "point_dir": {
        const dir = litNum(node, "dir", 90);
        patchObj(objId, (o) => { o.rotation = normDir(dir); });
        break;
      }
      case "goto_xy": {
        const gx = litNum(node, "x", 0), gy = litNum(node, "y", 0);
        patchObj(objId, (o) => { o.x = Math.round(gx); o.y = Math.round(gy); });
        break;
      }
      case "glide_xy": {
        const secs = Math.max(0.1, litNum(node, "secs", 1));
        const gx = litNum(node, "x", 0), gy = litNum(node, "y", 0);
        const sx = obj.x, sy = obj.y;
        await animate(secs * 1000, (t) => {
          patchObj(objId, (o) => { o.x = Math.round(sx + (gx - sx) * t); o.y = Math.round(sy + (gy - sy) * t); });
        });
        break;
      }
      case "bounce": {
        const r = normDir(obj.rotation);
        const v = dirToVector(r);
        let nx = v.dx, ny = v.dy;
        if (obj.x <= 0 || obj.x >= STAGE_W) nx = -nx;
        if (obj.y <= 0 || obj.y >= STAGE_H) ny = -ny;
        if (nx !== v.dx || ny !== v.dy) {
          const deg = (Math.atan2(nx, -ny) * 180) / Math.PI;
          patchObj(objId, (o) => { o.rotation = normDir(deg); });
        }
        break;
      }
      case "ask":
        break;
      case "call_block":
      case "define_block":
        break;
      case "say":
        break;
      case "win":
        break;
      case "gameover":
        break;
      case "next_costume":
        useEditor.getState().mutate((d) => {
          const o = d.objects.find((x) => x.id === objId);
          if (!o || !o.costumes?.length) return;
          o.currentCostumeIndex = ((o.currentCostumeIndex ?? 0) + 1) % o.costumes.length;
        }, { history: false });
        break;
      case "switch_costume": {
        const name = litStr(node, "name", "");
        useEditor.getState().mutate((d) => {
          const o = d.objects.find((x) => x.id === objId);
          const i = o?.costumes?.findIndex((c) => c.name === name);
          if (o && i != null && i >= 0) o.currentCostumeIndex = i;
        }, { history: false });
        break;
      }
      case "next_backdrop":
        useEditor.getState().mutate((d) => {
          const b = d.decorations?.backdrops;
          if (!b?.length) return;
          d.decorations = d.decorations ?? { backdrops: b, currentBackdropIndex: 0 };
          const cur = d.decorations.currentBackdropIndex ?? 0;
          d.decorations.currentBackdropIndex = (cur + 1) % b.length;
        }, { history: false });
        break;
      case "switch_backdrop": {
        const name = litStr(node, "name", "");
        useEditor.getState().mutate((d) => {
          const b = d.decorations?.backdrops;
          const i = b?.findIndex((x) => x.name === name);
          if (b && i != null && i >= 0) {
            d.decorations = d.decorations ?? { backdrops: b, currentBackdropIndex: 0 };
            d.decorations.currentBackdropIndex = i;
          }
        }, { history: false });
        break;
      }
      case "play_sound":
        break;
      case "change_score": {
        const delta = litNum(node, "delta", 1);
        useEditor.getState().mutate((d) => {
          d.variables.score += delta;
        }, { history: false });
        break;
      }
      case "change_health": {
        const delta = litNum(node, "delta", 1);
        useEditor.getState().mutate((d) => {
          d.variables.health += delta;
        }, { history: false });
        break;
      }
      case "destroy_self":
        patchObj(objId, (o) => { o.hidden = true; });
        return false;
      case "destroy_type": {
        const target = litStr(node, "target", "coin");
        const doc2 = getDoc();
        if (doc2) {
          for (const o of doc2.objects) {
            if (o.type === target) {
              patchObj(o.id, (oo) => { oo.hidden = true; });
            }
          }
        }
        break;
      }
      case "spawn": {
        const target = litStr(node, "target", "enemy");
        useEditor.getState().addObject(target as any, STAGE_W / 2, STAGE_H / 2);
        break;
      }
      case "restart":
        break;
      case "wait": {
        const secs = litNum(node, "steps", 1);
        await wait(Math.max(50, secs * 1000));
        break;
      }
      default:
        break;
    }
    return true;
  }, [getDoc, patchObj]);

  const runCBlock = useCallback(async (objId: string, node: BlockNode, thread: Thread): Promise<boolean> => {
    if (stopRef.current) return false;
    const body = node.children?.do ?? [];

    switch (node.opcode) {
      case "forever": {
        while (!stopRef.current && !thread.dead) {
          for (const child of body) {
            if (stopRef.current || thread.dead) return false;
            await execBlock(objId, child);
            if (child.next) {
              let cur: BlockNode | null = child.next;
              while (cur && !stopRef.current && !thread.dead) {
                await execBlock(objId, cur);
                cur = cur.next;
              }
            }
          }
        }
        return false;
      }
      case "repeat": {
        const times = Math.max(0, litNum(node, "times", 3));
        for (let i = 0; i < times; i++) {
          if (stopRef.current || thread.dead) return false;
          for (const child of body) {
            if (stopRef.current || thread.dead) return false;
            await execBlock(objId, child);
            if (child.next) {
              let cur: BlockNode | null = child.next;
              while (cur && !stopRef.current && !thread.dead) {
                await execBlock(objId, cur);
                cur = cur.next;
              }
            }
          }
        }
        return true;
      }
      case "if": {
        const cond = litBool(node, "cond");
        if (cond) {
          for (const child of body) {
            if (stopRef.current || thread.dead) return false;
            await execBlock(objId, child);
            if (child.next) {
              let cur: BlockNode | null = child.next;
              while (cur && !stopRef.current && !thread.dead) {
                await execBlock(objId, cur);
                cur = cur.next;
              }
            }
          }
        }
        return true;
      }
      default:
        return true;
    }
  }, [execBlock]);

  const runStackAsync = useCallback(async (objId: string, stack: BlockNode[], thread: Thread): Promise<void> => {
    for (let i = 0; i < stack.length; i++) {
      if (thread.dead || stopRef.current) return;
      const node = stack[i];
      const def = blockDef(node.opcode);
      if (!def) continue;

      if (def.isC) {
        await runCBlock(objId, node, thread);
      } else {
        await execBlock(objId, node);
        if (node.next) {
          let cur: BlockNode | null = node.next;
          while (cur && !thread.dead && !stopRef.current) {
            const curDef = blockDef(cur.opcode);
            if (!curDef) { cur = cur.next; continue; }
            if (curDef.isC) {
              await runCBlock(objId, cur, thread);
            } else {
              await execBlock(objId, cur);
            }
            cur = cur.next;
          }
        }
      }
    }
  }, [execBlock, runCBlock]);

  const greenFlag = useCallback(() => {
    stopAll();
    stopRef.current = false;
    runningRef.current = true;

    const doc = getDoc();
    if (!doc) return;

    for (const obj of doc.objects) {
      const set = doc.blockScripts?.[obj.id];
      if (!set) continue;

      for (const stack of set.stacks) {
        const root = stack.root;
        if (root.opcode === "when_flag" && root.shape === "hat") {
          const body = root.next ? [root.next] : [];
          if (body.length === 0) continue;

          const thread: Thread = {
            objectId: obj.id,
            stack: body,
            index: 0,
            dead: false,
          };
          threadsRef.current.push(thread);
          runStackAsync(obj.id, body, thread).then(() => {
            const idx = threadsRef.current.indexOf(thread);
            if (idx >= 0) threadsRef.current.splice(idx, 1);
            if (threadsRef.current.length === 0) runningRef.current = false;
          });
        }
      }
    }
  }, [getDoc, runStackAsync]);

  const stopAll = useCallback(() => {
    stopRef.current = true;
    runningRef.current = false;
    for (const t of threadsRef.current) t.dead = true;
    threadsRef.current = [];
  }, []);

  return {
    greenFlag,
    stopAll,
    isRunning: () => runningRef.current,
  };
}
