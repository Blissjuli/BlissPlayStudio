// ─────────────────────────────────────────────────────────────
// Input sanitization utilities.
//
// Client-side validation is UX only — never the security boundary.
// These helpers prevent XSS in rendered user text and validate
// shapes/sizes before writes reach Firestore.
// ─────────────────────────────────────────────────────────────

/**
 * Strip HTML tags and dangerous characters from user text.
 * React escapes by default in JSX, but this adds defense-in-depth
 * for any text rendered via dangerouslySetInnerHTML or innerHTML.
 */
export function sanitizeText(input: string, maxLen = 500): string {
  return input
    .replace(/[<>]/g, "")           // strip angle brackets
    .replace(/javascript:/gi, "")    // strip js: URIs
    .replace(/on\w+\s*=/gi, "")     // strip inline event handlers
    .trim()
    .slice(0, maxLen);
}

/**
 * Validate a project document shape before writing to Firestore.
 * Returns an error message string if invalid, or null if OK.
 */
export function validateProjectDoc(doc: Record<string, unknown>): string | null {
  if (!doc || typeof doc !== "object") return "Invalid document";
  if (typeof doc.version !== "number") return "Missing version";
  if (!doc.project || typeof doc.project !== "object") return "Missing project metadata";
  const p = doc.project as Record<string, unknown>;
  if (typeof p.id !== "string" || p.id.length === 0) return "Missing project id";
  if (typeof p.name !== "string" || p.name.length > 120) return "Invalid project name";
  if (typeof p.ownerId !== "string" || p.ownerId.length === 0) return "Missing ownerId";
  if (!Array.isArray(doc.objects)) return "Invalid objects array";
  if (doc.objects.length > 200) return "Too many objects (max 200)";
  if (typeof doc.stage !== "object" || doc.stage === null) return "Missing stage config";
  if (doc.blockScripts !== undefined) {
    if (typeof doc.blockScripts !== "object" || doc.blockScripts === null) return "Invalid block scripts";
    for (const [k, v] of Object.entries(doc.blockScripts as Record<string, unknown>)) {
      if (!v || typeof v !== "object") return "Invalid block script set";
      const stacks = (v as Record<string, unknown>).stacks;
      if (!Array.isArray(stacks)) return "Invalid block stacks";
      if (stacks.length > 100) return "Too many block stacks (max 100)";
      let count = 0;
      for (const s of stacks) {
        const root = (s as Record<string, unknown>).root;
        count += countTree(root, 0);
        if (count > 2000) return "Too many blocks (max 2000)";
      }
    }
  }
  return null;
}

/** Count nodes in a block subtree, guarding against runaway/deep structures. */
function countTree(node: unknown, depth: number): number {
  if (!node || typeof node !== "object") return 0;
  if (depth > 200) return 0;
  const n = node as Record<string, unknown>;
  let c = 1;
  if (n.next) c += countTree(n.next, depth + 1);
  if (n.children && typeof n.children === "object") {
    for (const branch of Object.values(n.children as Record<string, unknown>)) {
      if (Array.isArray(branch)) {
        for (const child of branch) c += countTree(child, depth + 1);
      }
    }
  }
  return c;
}

/**
 * Validate a published game doc before publishing.
 */
export function validatePublishedGame(game: Record<string, unknown>): string | null {
  if (!game || typeof game !== "object") return "Invalid game";
  if (typeof game.title !== "string" || game.title.length === 0 || game.title.length > 120) return "Invalid title";
  if (typeof game.authorId !== "string" || game.authorId.length === 0) return "Missing authorId";
  if (typeof game.authorName !== "string" || game.authorName.length > 80) return "Invalid author name";
  if (!game.doc || typeof game.doc !== "object") return "Missing game document";
  return validateProjectDoc(game.doc as Record<string, unknown>);
}

/**
 * Sanitize a filename for safe storage upload paths.
 */
export function sanitizeFilename(name: string): string {
  return name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .slice(0, 100);
}
