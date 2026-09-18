// ─────────────────────────────────────────────────────────────
// Document migration — bumps older ProjectDoc versions to the
// current DOC_VERSION. Called once on load before the editor
// hydrates.  All migrations are additive-only; they never
// remove or rewrite existing fields so old projects keep
// working exactly as before.
// ─────────────────────────────────────────────────────────────

import { DOC_VERSION } from "./types";
import type { ProjectDoc } from "./types";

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

  // Future migrations go here as:
  // if (doc.version < N) { ... doc.version = N; changed = true; }

  return changed;
}
