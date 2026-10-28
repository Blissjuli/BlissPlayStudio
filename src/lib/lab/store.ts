"use client";

// ─────────────────────────────────────────────────────────────
// Code Lab store — the project, selection, stars and undo-friendly
// edits. The palette end of the UI never re-renders on project
// changes because it only reads the static registry.
// ─────────────────────────────────────────────────────────────

import { create } from "zustand";
import { useAuth } from "@/stores/auth";
import { useProgress } from "@/stores/progress";
import { makeLabBlock, getLabBlockDef } from "./registry";
import {
  countBlocks,
  emptyProject,
  findBlock,
  findBlockLocation,
  insertBlock,
  moveInList,
  removeBlock,
  starterProject,
  updateBlockFields,
} from "./project";
import {
  LAB_RECREATE_TASKS,
  LAB_CHALLENGES,
  maskFromEarned,
  starCount,
} from "./challenges";
import {
  loadBestStars,
  readLocalDraft,
  writeCloudStars,
  writeLocalDraft,
  writeLocalStars,
  type LabStars,
} from "./storage";
import { MAX_BLOCKS } from "./safety";
import type { LabBlock, LabProject } from "./types";

type Branch = "children" | "elseChildren";

interface LabState {
  project: LabProject;
  selectedId: string | null;
  stars: LabStars;
  uid: string | null;
  hydratedFor: string | null;
  ready: boolean;
  /** True once local + cloud stars have been merged. */
  starsReady: boolean;
  announce: string;
  announceAt: number;

  hydrate: (uid?: string | null) => Promise<void>;
  select: (id: string | null) => void;
  setTitle: (title: string) => void;
  addBlock: (
    type: string,
    parentId?: string | null,
    index?: number,
    branch?: Branch
  ) => void;
  remove: (id: string) => void;
  updateFields: (id: string, fields: Record<string, string>) => void;
  move: (id: string, parentId: string | null, index: number, branch?: Branch) => void;
  moveIn: (id: string, direction: -1 | 1) => void;
  replaceProject: (project: LabProject, message?: string) => void;
  reset: () => void;
  awardStars: (id: string, earned: boolean[]) => void;
  say: (message: string) => void;
}

function announceText(message: string): string {
  return message.slice(0, 180);
}

let draftTimer: ReturnType<typeof setTimeout> | null = null;

export const useLab = create<LabState>((set, get) => {
  const scheduleDraft = (project: LabProject) => {
    if (typeof window === "undefined") return;
    if (draftTimer) clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      writeLocalDraft(get().uid, project);
    }, 500);
  };

  const commit = (project: LabProject, message?: string) => {
    set({
      project,
      ...(message
        ? { announce: announceText(message), announceAt: Date.now() }
        : {}),
    });
    scheduleDraft(project);
  };

  return {
    project: starterProject(),
    selectedId: null,
    stars: {},
    uid: null,
    hydratedFor: null,
    ready: false,
    starsReady: false,
    announce: "",
    announceAt: 0,

    hydrate: async (uid = null) => {
      const scope = uid ?? "guest";
      if (get().hydratedFor === scope) {
        set({ starsReady: true });
        return;
      }
      set({ hydratedFor: scope, uid });

      if (!get().ready) {
        const draft = readLocalDraft(uid);
        set({
          project: draft ?? starterProject(),
          ready: true,
        });
      }

      const stars = await loadBestStars(uid);
      set((state) => ({
        stars: { ...state.stars, ...stars },
        starsReady: true,
      }));
    },

    select: (id) => set({ selectedId: id }),

    setTitle: (title) => {
      const clean = title.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 80);
      commit({ ...get().project, title: clean || "My Code Lab page" });
    },

    addBlock: (type, parentId = null, index, branch = "children") => {
      const project = get().project;
      if (countBlocks(project.blocks) >= MAX_BLOCKS) {
        get().say("This page is full. Delete a block before adding another.");
        return;
      }
      const block = makeLabBlock(type, `b_${Math.random().toString(36).slice(2, 9)}`);
      if (!block) return;
      const def = getLabBlockDef(type);
      if (parentId) {
        const parent = findBlock(project.blocks, parentId);
        const parentDef = parent ? getLabBlockDef(parent.type) : undefined;
        if (!parent || !parentDef?.wrapper) return;
        if (parentDef.wrapper !== def?.category) {
          get().say("That block does not fit inside this wrapper.");
          return;
        }
        if (branch === "elseChildren" && !parent.elseChildren) return;
      }
      const next = insertBlock(project, block, parentId, index, branch);
      set({ selectedId: block.id });
      commit(next, `Added ${type.replace(/_/g, " ")}.`);
    },

    remove: (id) => {
      const project = get().project;
      const block = findBlock(project.blocks, id);
      const next = removeBlock(project, id);
      set({ selectedId: get().selectedId === id ? null : get().selectedId });
      commit(next, `Removed ${block?.type.replace(/_/g, " ") ?? "block"}.`);
    },

    updateFields: (id, fields) => {
      commit(updateBlockFields(get().project, id, fields));
    },

    move: (id, parentId, index, branch = "children") => {
      const project = get().project;
      const from = findBlockLocation(project.blocks, id);
      if (!from) return;

      if (parentId === id) return;
      if (parentId && findBlock(from.block.children ?? [], parentId)) return;

      const destinationParent = parentId
        ? findBlock(project.blocks, parentId)
        : null;
      if (parentId && !destinationParent) return;
      if (destinationParent) {
        const parentDef = getLabBlockDef(destinationParent.type);
        const movingDef = getLabBlockDef(from.block.type);
        if (!parentDef?.wrapper || parentDef.wrapper !== movingDef?.category) {
          get().say("That block does not fit inside this wrapper.");
          return;
        }
      }

      const next = JSON.parse(JSON.stringify(project)) as LabProject;
      const location = findBlockLocation(next.blocks, id);
      if (!location) return;
      const [moving] = location.list.splice(location.index, 1);

      if (!parentId) {
        let at = Math.max(0, Math.min(next.blocks.length, index));
        if (location.list === next.blocks && location.index < index) at -= 1;
        next.blocks.splice(Math.max(0, at), 0, moving);
        commit(next, "Moved block.");
        return;
      }

      const parent = findBlock(next.blocks, parentId);
      if (!parent) {
        next.blocks.push(moving);
        commit(next);
        return;
      }
      const list =
        branch === "elseChildren"
          ? (parent.elseChildren ??= [])
          : parent.children;
      let at = Math.max(0, Math.min(list.length, index));
      if (location.list === list && location.index < index) at -= 1;
      list.splice(Math.max(0, at), 0, moving);
      commit(next, "Moved block.");
    },

    moveIn: (id, direction) => {
      const next = moveInList(get().project, id, direction);
      if (next !== get().project) commit(next, "Reordered block.");
    },

    replaceProject: (project, message) => {
      set({ selectedId: null });
      commit(project, message);
    },

    reset: () => {
      const next = emptyProject();
      set({ selectedId: null });
      commit(next, "Started a fresh page.");
    },

    awardStars: (id, earned) => {
      const previous = get().stars[id] ?? 0;
      const mask = maskFromEarned(earned, previous);
      if (mask === previous) return;
      const stars = { ...get().stars, [id]: mask };
      set({ stars });
      writeLocalStars(get().uid, stars);

      const freshly = starCount(mask) - starCount(previous);
      if (freshly > 0) {
        const title =
          LAB_CHALLENGES.find((item) => item.id === id)?.title ??
          LAB_RECREATE_TASKS.find((item) => item.id === id)?.title ??
          "Code Lab";
        useProgress
          .getState()
          .addXP(
            freshly * 10,
            `${title}: ${freshly} star${freshly === 1 ? "" : "s"}!`
          );
      }

      const auth = useAuth.getState();
      if (auth.user && auth.mode === "firebase") {
        void writeCloudStars(auth.user.uid, stars);
      }
    },

    say: (message) => set({ announce: announceText(message), announceAt: Date.now() }),
  };
});

// Imported lazily to keep the dependency list above readable.
export { LAB_CHALLENGES, LAB_RECREATE_TASKS };
export type { LabBlock };
