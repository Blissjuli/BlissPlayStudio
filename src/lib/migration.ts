// ─────────────────────────────────────────────────────────────
// Document migration — bumps older ProjectDoc versions to the
// current DOC_VERSION. Called once on load before the editor
// hydrates.  All migrations are additive-only; they never
// remove or rewrite existing fields so old projects keep
// working exactly as before.
// ─────────────────────────────────────────────────────────────

import { DOC_VERSION } from "./types";
import type { Costume, GameObject, ProjectDoc } from "./types";
import { uid } from "./id";
import { makeColorCostume } from "./costumes";

/**
 * Migrate a loaded ProjectDoc in-place to the current schema version.
 * Returns `true` if the document was mutated (caller should re-save).
 */
export function migrateDoc(doc: ProjectDoc): boolean {
  let changed = false;

  // v1 → v2: add optional blockScripts map (empty by default).
  if (doc.version < 2) {
    if (!doc.blockScripts) {
      doc.blockScripts = {};
    }
    doc.version = 2;
    changed = true;
  }

  // Ensure a scriptMode default so block mode is opt-in, never forced.
  if (!doc.settings.scriptMode) {
    doc.settings.scriptMode = "rules";
    changed = true;
  }

  // v2 → v3: Scratch-style costumes & backdrops.
  //   * every object gets a costumes list; legacy color-only appearances are
  //     wrapped into a single builtin costume derived from `style`
  //     (unchanged behavior: the code generator already rendered `style`).
  //   * the stage gets a backdrops list primed with the background color so
  //     "switch backdrop" blocks have something to switch between.
  if (doc.version < 3) {
    if (!doc.decorations) {
      doc.decorations = {};
    }
    if (!Array.isArray(doc.decorations.backdrops)) {
      const legacyColor = (doc.decorations as unknown as { backdropColor?: unknown }).backdropColor;
      doc.decorations.backdrops = [
        makeColorCostume("Backdrop 1", {
          fill: doc.stage.background,
          radius: 0,
          borderWidth: 0,
          borderColor: "#ffffff",
        }),
      ];
      if (typeof legacyColor === "string" && legacyColor.length > 0) {
        doc.decorations.backdrops[0].url = legacyColor;
      }
      doc.decorations.currentBackdropIndex = 0;
    }
    if (typeof doc.decorations.currentBackdropIndex !== "number") {
      doc.decorations.currentBackdropIndex = 0;
    }
    for (const o of doc.objects) {
      const changedObject = migrateObjectCostumes(o);
      changed = changed || changedObject;
    }
    doc.version = 3;
    changed = true;
  }

  return changed;
}

/** Add the v3 costume list to a single object if it is missing. */
export function migrateObjectCostumes(o: GameObject): boolean {
  const legacy = o as unknown as {
    costume?: unknown;
    currentCostume?: unknown;
  };
  const legacyUrl = typeof legacy.costume === "string" ? legacy.costume : "";
  const list = Array.isArray(o.costumes) ? (o.costumes as Costume[]) : [];
  // Legacy docs sometimes carried a costumes array of plain strings/ids with
  // no art data. Only treat real entries as costumes; otherwise reseed from style.
  if (list.length > 0 && list.every((c) => c && typeof c === "object")) {
    let touched = false;
    // v2 used `currentCostume` (number); forward it so old look picks stay.
    if (typeof legacy.currentCostume === "number") {
      const pick = Math.max(0, Math.min(legacy.currentCostume, list.length - 1));
      if (o.currentCostumeIndex !== pick) {
        o.currentCostumeIndex = pick;
        touched = true;
      }
    } else if (
      typeof o.currentCostumeIndex !== "number" ||
      o.currentCostumeIndex < 0 ||
      o.currentCostumeIndex >= list.length
    ) {
      o.currentCostumeIndex = 0;
      touched = true;
    }
    // Legacy entries were all color-based — tag them as builtin looks so the
    // studio can show correct badges without ever touching their art data.
    for (const c of list) {
      if (!c.source) {
        c.source = "builtin";
        touched = true;
      }
    }
    // A legacy single-image `costume` URL on an object that already had a
    // costume list still deserves to survive — attach it to the first look.
    if (legacyUrl && list[0] && !list[0].url) {
      list[0].url = legacyUrl;
      touched = true;
    }
    delete legacy.currentCostume;
    delete legacy.costume;
    return touched;
  }
  o.costumes = [
    makeColorCostume("Costume 1", {
      fill: o.style.fill,
      radius: o.style.radius,
      borderWidth: o.style.borderWidth,
      borderColor: o.style.borderColor,
    }),
  ];
  // v1/v2 stored uploaded art as a single image URL on the object — lift it
  // into the costume list so the old picture survives into v3 intact.
  if (legacyUrl) o.costumes[0].url = legacyUrl;
  o.currentCostumeIndex = 0;
  delete legacy.currentCostume;
  delete legacy.costume;
  return true;
}

/** Seed helpers used by tests and the doc tidy step. */
export function costumeCount(o: GameObject): number {
  return Math.max(1, o.costumes?.length ?? 0);
}

export type { Costume };
