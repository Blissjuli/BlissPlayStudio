"use client";

// State for the website builder: one document, selection, undo/redo and
// debounced local autosave. Kept separate from the game editor store.

import { create } from "zustand";
import { uid } from "@/lib/id";
import { emptyWebDoc, getWebTemplate } from "./templates";
import {
  MAX_NODES,
  cloneWithNewIds,
  countNodes,
  findNode,
  findParent,
  insertIntoTree,
  isContainer,
  moveInTree,
  patchNode,
  removeFromTree,
  type NodeStyle,
  type WebDoc,
  type WebNode,
  type WebNodeType,
  type WebTheme,
} from "./types";

const INDEX_KEY = "blissweb:index";
const DOC_PREFIX = "blissweb:doc:";
/** Shown when the browser refuses to store an imported page. */
export const STORAGE_FULL_MESSAGE =
  "This browser is out of space for saved pages. Delete a page in My Projects, then try again.";
const PLACEHOLDER =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MDAiIGhlaWdodD0iNDAwIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImciIHgxPSIwIiB5MT0iMCIgeDI9IjEiIHkyPSIxIj48c3RvcCBzdG9wLWNvbG9yPSIjMzAyNjRmIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjNjI0NmY1Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjYwMCIgaGVpZ2h0PSI0MDAiIGZpbGw9InVybCgjZykiLz48dGV4dCB4PSI0MCIgeT0iMzYwIiBmaWxsPSIjZjdmNWZmIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSI0MCI+WW91ciBwaWN0dXJlPC90ZXh0Pjwvc3ZnPg==";

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: number;
  status: "draft" | "published";
}

export function saveWebDoc(doc: WebDoc): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(`${DOC_PREFIX}${doc.id}`, JSON.stringify(doc));
    const list = listWebDocs().filter((item) => item.id !== doc.id);
    list.unshift({
      id: doc.id,
      name: doc.name,
      updatedAt: doc.updatedAt,
      status: doc.status,
    });
    localStorage.setItem(INDEX_KEY, JSON.stringify(list.slice(0, 100)));
    return true;
  } catch {
    return false;
  }
}

export function loadWebDoc(id: string): WebDoc | null {
  if (typeof window === "undefined" || !id) return null;
  try {
    const raw = localStorage.getItem(`${DOC_PREFIX}${id}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WebDoc;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.nodes)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function listWebDocs(): ProjectSummary[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    const parsed = raw ? (JSON.parse(raw) as ProjectSummary[]) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item) => item && typeof item.id === "string")
      : [];
  } catch {
    return [];
  }
}

export function deleteWebDoc(id: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(`${DOC_PREFIX}${id}`);
    const list = listWebDocs().filter((item) => item.id !== id);
    localStorage.setItem(INDEX_KEY, JSON.stringify(list));
  } catch {
    // ignore storage failures
  }
}

export function createWebDoc(templateId?: string): WebDoc {
  const template = templateId ? getWebTemplate(templateId) : undefined;
  const doc = template ? template.build() : emptyWebDoc();
  doc.id = uid("web");
  doc.updatedAt = doc.createdAt = Date.now();
  saveWebDoc(doc);
  return doc;
}

/**
 * Stores a document that came from a project file. If this browser already
 * has a page with the same id, the import becomes a separate copy so the
 * existing work is never overwritten. `stored` is false when the browser
 * refuses to save (for example, storage is full).
 */
export function importWebDoc(doc: WebDoc): { doc: WebDoc; stored: boolean } {
  const collision = loadWebDoc(doc.id) !== null;
  const next: WebDoc = collision
    ? {
        ...doc,
        id: uid("web"),
        name: `${doc.name} (imported)`.slice(0, 80),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
    : doc;
  return { doc: next, stored: saveWebDoc(next) };
}

function nodeFor(type: WebNodeType): WebNode {
  const base = { id: uid("n"), type, style: {}, children: [] as WebNode[] };
  switch (type) {
    case "heading":
      return { ...base, text: "New heading", level: 2, style: { fontSize: 30, fontWeight: 800 } };
    case "paragraph":
      return { ...base, text: "Write something here.", style: { color: "#a6a0c3" } };
    case "button":
      return {
        ...base,
        text: "Get started",
        style: { background: "#6246f5", color: "#f7f5ff", padding: 12, radius: 10, fontWeight: 700, width: "170px" },
      };
    case "link":
      return { ...base, text: "Open link", href: "https://example.com", style: { fontSize: 15 } };
    case "input":
      return { ...base, placeholder: "Your email", inputType: "email" };
    case "checkbox":
      return { ...base, text: "I agree" };
    case "image":
      return { ...base, src: PLACEHOLDER, alt: "Your picture", style: { radius: 12 } };
    case "divider":
      return base;
    case "navbar":
      return {
        ...base,
        text: "My site",
        style: { padding: 18, background: "#100d1e" },
        children: ["Home", "About", "Contact"].map((label) => ({
          ...base,
          id: uid("n"),
          type: "link",
          text: label,
          href: "#",
          style: { color: "#a6a0c3", fontSize: 14 },
        })),
      };
    case "footer":
      return { ...base, text: "© 2026 My site", style: { padding: 24, color: "#a6a0c3", fontSize: 13, align: "center" } };
    case "form":
      return {
        ...base,
        style: { gap: 12, padding: 8 },
        children: [
          { ...base, id: uid("n"), type: "input", placeholder: "Your email", inputType: "email" },
          {
            ...base,
            id: uid("n"),
            type: "button",
            text: "Send",
            style: { background: "#6246f5", color: "#f7f5ff", padding: 12, radius: 10, fontWeight: 700 },
          },
        ],
      };
    case "card":
      return { ...base, style: { padding: 20, radius: 14, border: true }, children: [] };
    case "section":
    default:
      return { ...base, style: { padding: 24 }, children: [] };
  }
}

export type InspectorTab = "style" | "theme" | "code" | "coach";

interface WebState {
  doc: WebDoc | null;
  selectedId: string | null;
  hoveredId: string | null;
  inspectorTab: InspectorTab;
  doctorOpen: boolean;
  past: WebDoc[];
  future: WebDoc[];
  saveState: "saved" | "saving" | "error";
  device: "desktop" | "tablet" | "phone";
  init: (doc: WebDoc) => void;
  load: (id: string) => boolean;
  select: (id: string | null) => void;
  hover: (id: string | null) => void;
  setTheme: (theme: WebTheme) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  setDoctorOpen: (open: boolean) => void;
  rename: (name: string) => void;
  update: (id: string, patch: Partial<WebNode>) => void;
  updateStyle: (id: string, style: NodeStyle) => void;
  insert: (type: WebNodeType, parentId?: string | null) => void;
  remove: (id: string) => void;
  duplicate: (id: string) => void;
  move: (id: string, direction: -1 | 1) => void;
  replaceNodes: (nodes: WebNode[]) => void;
  undo: () => void;
  redo: () => void;
  setDevice: (device: "desktop" | "tablet" | "phone") => void;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let lastCommitKey: string | null = null;
let lastCommitAt = 0;

export const useWebBuilder = create<WebState>()((set, get) => {
  const persist = (doc: WebDoc) => {
    if (saveTimer) clearTimeout(saveTimer);
    set({ saveState: "saving" });
    saveTimer = setTimeout(() => {
      const ok = saveWebDoc(get().doc ?? doc);
      set({ saveState: ok ? "saved" : "error" });
    }, 600);
  };

  const commit = (nodes: WebNode[], extra: Partial<WebDoc> = {}, key?: string) => {
    const doc = get().doc;
    if (!doc) return;
    const next: WebDoc = { ...doc, ...extra, nodes, updatedAt: Date.now() };
    const now = Date.now();
    // Coalesce rapid edits (typing, dragging a slider) into one undo step.
    const coalesce = !!key && key === lastCommitKey && now - lastCommitAt < 900;
    lastCommitKey = key ?? null;
    lastCommitAt = now;
    set({
      doc: next,
      past: coalesce ? get().past : [...get().past, doc].slice(-60),
      future: [],
      saveState: "saving",
    });
    persist(next);
  };

  return {
    doc: null,
    selectedId: null,
    hoveredId: null,
    inspectorTab: "style",
    doctorOpen: false,
    past: [],
    future: [],
    saveState: "saved",
    device: "desktop",

    init: (doc) =>
      set({
        doc,
        selectedId: null,
        hoveredId: null,
        inspectorTab: "style",
        doctorOpen: false,
        past: [],
        future: [],
        saveState: "saved",
      }),

    load: (id) => {
      const doc = loadWebDoc(id);
      if (!doc) return false;
      get().init(doc);
      return true;
    },

    select: (id) => set({ selectedId: id, hoveredId: null }),

    hover: (id) => set({ hoveredId: id }),

    setTheme: (theme) => {
      const doc = get().doc;
      if (!doc) return;
      commit(doc.nodes, { theme }, "theme");
    },

    setInspectorTab: (tab) => set({ inspectorTab: tab }),

    setDoctorOpen: (open) => set({ doctorOpen: open }),

    rename: (name) => {
      const clean = name.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 80);
      const doc = get().doc;
      if (!doc) return;
      const next = { ...doc, name: clean || "Untitled page", updatedAt: Date.now() };
      set({ doc: next, saveState: "saving" });
      persist(next);
    },

    update: (id, patch) => {
      const doc = get().doc;
      if (!doc) return;
      commit(patchNode(doc.nodes, id, patch), {}, `update:${id}:${Object.keys(patch).join(",")}`);
    },

    updateStyle: (id, style) => {
      const doc = get().doc;
      if (!doc) return;
      const node = findNode(doc.nodes, id);
      if (!node) return;
      commit(
        patchNode(doc.nodes, id, { style: { ...node.style, ...style } }),
        {},
        `style:${id}:${Object.keys(style).join(",")}`
      );
    },

    insert: (type, parentId) => {
      const doc = get().doc;
      if (!doc) return;
      if (countNodes(doc.nodes) >= MAX_NODES) return;
      const block = nodeFor(type);
      const selected = get().selectedId ? findNode(doc.nodes, get().selectedId!) : null;

      let targetParent: string | null = parentId ?? null;
      let targetIndex: number | undefined;

      if (parentId === undefined) {
        if (selected && isContainer(selected)) {
          targetParent = selected.id;
        } else if (selected) {
          const location = findParent(doc.nodes, selected.id);
          targetParent = location?.parent?.id ?? null;
          targetIndex = location ? location.index + 1 : undefined;
        }
      }

      const nodes = insertIntoTree(doc.nodes, block, targetParent, targetIndex);
      set({ selectedId: block.id });
      commit(nodes);
    },

    remove: (id) => {
      const doc = get().doc;
      if (!doc) return;
      const nodes = removeFromTree(doc.nodes, id);
      const stillThere = get().selectedId ? findNode(nodes, get().selectedId!) : null;
      set({ selectedId: stillThere ? get().selectedId : null });
      commit(nodes);
    },

    duplicate: (id) => {
      const doc = get().doc;
      if (!doc) return;
      if (countNodes(doc.nodes) >= MAX_NODES) return;
      const location = findParent(doc.nodes, id);
      if (!location) return;
      const copy = cloneWithNewIds(location.list[location.index], () => uid("n"));
      const nodes = insertIntoTree(
        doc.nodes,
        copy,
        location.parent?.id ?? null,
        location.index + 1
      );
      set({ selectedId: copy.id });
      commit(nodes);
    },

    move: (id, direction) => {
      const doc = get().doc;
      if (!doc) return;
      commit(moveInTree(doc.nodes, id, direction));
    },

    replaceNodes: (nodes) => {
      const doc = get().doc;
      if (!doc) return;
      if (nodes.length === 0) return;
      if (countNodes(nodes) > MAX_NODES) return;
      set({ selectedId: null });
      commit(nodes);
    },

    undo: () => {
      const past = [...get().past];
      const previous = past.pop();
      const current = get().doc;
      if (!previous || !current) return;
      set({
        doc: previous,
        past,
        future: [current, ...get().future].slice(0, 60),
        selectedId: null,
        saveState: "saving",
      });
      persist(previous);
    },

    redo: () => {
      const future = [...get().future];
      const next = future.shift();
      const current = get().doc;
      if (!next || !current) return;
      set({
        doc: next,
        future,
        past: [...get().past, current].slice(-60),
        selectedId: null,
        saveState: "saving",
      });
      persist(next);
    },

    setDevice: (device) => set({ device }),
  };
});
