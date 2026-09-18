"use client";

// ─────────────────────────────────────────────────────────────
// Editor store — the single source of truth for the project doc.
// Includes undo/redo history, selection state and mutation
// helpers used by the stage, inspector and logic builder.
// ─────────────────────────────────────────────────────────────

import { create } from "zustand";
import { clamp, createObject } from "@/lib/defaults";
import { uid } from "@/lib/id";
import { migrateDoc } from "@/lib/migration";
import type {
  ActionDef,
  BlockNode,
  BlockStack,
  GameObject,
  LogicRule,
  ObjectType,
  ProjectDoc,
} from "@/lib/types";

const MAX_HISTORY = 60;

/**
 * Names a live, focused numeric slot inside an action block that the
 * Operators palette should insert a reporter into. Set by LogicBuilder
 * when a user toggles a numeric input into "expression" mode; consumed
 * by the palette's operator chips.
 */
export interface OperatorTarget {
  objectId: string;
  ruleId: string;
  /** Path to the ActionDef in the rule's (possibly nested) action list. */
  path: number[];
  kind: "move" | "jump" | "changeScore" | "changeHealth";
  param: "px" | "power" | "delta";
}

interface EditorState {
  doc: ProjectDoc | null;
  selection: string[];
  past: string[];
  future: string[];
  dirty: boolean;
  lastSavedAt: number | null;
  activeLogicObject: string | null; // object whose rules show in the Logic dock

  // ── ephemeral UI state ────────────────────────────────────
  // The in-flight palette block being dragged. Deliberately held OUTSIDE
  // `doc` (and therefore outside autosave + undo history) so a mid-drag
  // preview can never contaminate the project document.
  dragBlock: { label: string; category: string } | null;
  setDragBlock: (b: { label: string; category: string } | null) => void;

  /** Focused numeric expression slot (set by LogicBuilder, read by palette). */
  operatorTarget: OperatorTarget | null;
  setOperatorTarget: (t: OperatorTarget | null) => void;

  load: (doc: ProjectDoc) => void;
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  markSaved: () => void;

  mutate: (fn: (doc: ProjectDoc) => void, opts?: { history?: boolean }) => void;

  select: (ids: string[]) => void;
  toggleSelect: (id: string) => void;

  addObject: (type: ObjectType, x: number, y: number) => string | null;
  updateObjects: (ids: string[], fn: (o: GameObject) => void, history?: boolean) => void;
  deleteSelection: () => void;
  duplicateSelection: () => void;
  nudge: (dx: number, dy: number) => void;
  reorderLayer: (id: string, op: "front" | "back" | "forward" | "backward") => void;

  addRule: (objectId: string, rule: LogicRule) => void;
  updateRule: (objectId: string, ruleId: string, fn: (r: LogicRule) => void) => void;
  deleteRule: (objectId: string, ruleId: string) => void;

  /** Switch the script editor mode for the whole project. */
  setScriptMode: (mode: "rules" | "blocks") => void;
}

function clone(doc: ProjectDoc): ProjectDoc {
  return JSON.parse(JSON.stringify(doc)) as ProjectDoc;
}

export const useEditor = create<EditorState>((set, get) => ({
  doc: null,
  selection: [],
  past: [],
  future: [],
  dirty: false,
  lastSavedAt: null,
  activeLogicObject: null,
  dragBlock: null,
  operatorTarget: null,

  load: (doc) => {
    const d = clone(doc);
    migrateDoc(d);
    set({ doc: d, selection: [], past: [], future: [], dirty: false });
  },

  setDragBlock: (b) => set({ dragBlock: b }),

  setOperatorTarget: (t) => set({ operatorTarget: t }),

  pushHistory: () => {
    const { doc, past } = get();
    if (!doc) return;
    set({
      past: [...past.slice(-MAX_HISTORY), JSON.stringify(doc)],
      future: [],
    });
  },

  undo: () => {
    const { doc, past, future } = get();
    if (!doc || !past.length) return;
    const prev = past[past.length - 1];
    set({
      doc: JSON.parse(prev),
      past: past.slice(0, -1),
      future: [JSON.stringify(doc), ...future].slice(0, MAX_HISTORY),
      dirty: true,
      selection: [],
    });
  },

  redo: () => {
    const { doc, past, future } = get();
    if (!doc || !future.length) return;
    const next = future[0];
    set({
      doc: JSON.parse(next),
      past: [...past, JSON.stringify(doc)].slice(-MAX_HISTORY),
      future: future.slice(1),
      dirty: true,
      selection: [],
    });
  },

  markSaved: () => set({ dirty: false, lastSavedAt: Date.now() }),

  /** Central mutation entry — clones, applies, commits history. */
  mutate: (fn, opts) => {
    const { doc } = get();
    if (!doc) return;
    if (opts?.history !== false) get().pushHistory();
    const next = clone(doc);
    fn(next);
    next.project.updatedAt = Date.now();
    set({ doc: next, dirty: true });
  },

  select: (ids) => set({ selection: ids }),
  toggleSelect: (id) => {
    const sel = get().selection;
    set({
      selection: sel.includes(id) ? sel.filter((s) => s !== id) : [...sel, id],
    });
  },

  addObject: (type, x, y) => {
    const doc = get().doc;
    if (!doc) return null;
    const n = doc.objects.filter((o) => o.type === type).length + 1;
    const obj = createObject(type, x, y, n);
    get().mutate((d) => {
      d.objects.push(obj);
    });
    set({ selection: [obj.id], activeLogicObject: obj.id });
    return obj.id;
  },

  updateObjects: (ids, fn, history = true) =>
    get().mutate(
      (d) => {
        for (const o of d.objects) if (ids.includes(o.id)) fn(o);
      },
      { history }
    ),

  deleteSelection: () => {
    const { selection } = get();
    if (!selection.length) return;
    get().mutate((d) => {
      d.objects = d.objects.filter((o) => !selection.includes(o.id));
    });
    set({ selection: [], activeLogicObject: null });
  },

  duplicateSelection: () => {
    const { selection, doc } = get();
    if (!doc || !selection.length) return;
    const newIds: string[] = [];
    get().mutate((d) => {
      const copies = d.objects
        .filter((o) => selection.includes(o.id))
        .map((o) => {
          const c: GameObject = JSON.parse(JSON.stringify(o));
          c.id = uid(c.type);
          c.name = `${o.name} copy`;
          c.x += 24;
          c.y += 24;
          c.logic = c.logic.map((r) => ({ ...r, id: uid("r") }));
          newIds.push(c.id);
          return c;
        });
      d.objects.push(...copies);
    });
    set({ selection: newIds });
  },

  nudge: (dx, dy) => {
    const { selection } = get();
    if (!selection.length) return;
    get().updateObjects(selection, (o) => {
      o.x += dx;
      o.y += dy;
    });
  },

  reorderLayer: (id, op) =>
    get().mutate((d) => {
      const i = d.objects.findIndex((o) => o.id === id);
      if (i < 0) return;
      const [o] = d.objects.splice(i, 1);
      let j = i;
      if (op === "front") j = d.objects.length;
      else if (op === "back") j = 0;
      else j = clamp(op === "forward" ? i + 1 : i - 1, 0, d.objects.length);
      d.objects.splice(j, 0, o);
    }),

  addRule: (objectId, rule) =>
    get().mutate((d) => {
      const o = d.objects.find((x) => x.id === objectId);
      if (o) o.logic.push(rule);
    }),

  updateRule: (objectId, ruleId, fn) =>
    get().mutate((d) => {
      const r = d.objects.find((x) => x.id === objectId)?.logic.find((l) => l.id === ruleId);
      if (r) {
        fn(r);
        if (!r.actions.length) return; // keep empty rules out of codegen
      }
    }),

  deleteRule: (objectId, ruleId) =>
    get().mutate((d) => {
      const o = d.objects.find((x) => x.id === objectId);
      if (o) o.logic = o.logic.filter((l) => l.id !== ruleId);
    }),

  setScriptMode: (mode) =>
    get().mutate((d) => {
      d.blockScripts = d.blockScripts ?? {};
      d.settings.scriptMode = mode;
    }),
}));

/** Helper: build a fresh logic action quickly. */
export function quickAction(partial: Partial<ActionDef> & { type: ActionDef["type"] }): ActionDef {
  return partial as ActionDef;
}
