/**
 * check-editor-theme.mjs
 * ------------------------------------------------------------------
 * Enforcement guard for editor theming.
 *
 * Editor components must use ONLY semantic tokens
 *   bg-[var(--editor-*)] / text-[var(--editor-*)] / border-*[...]
 * defined once in .editor-scratch (see globals.css).
 *
 * This script fails if any raw Tailwind theme color utility
 * (bg-panel, bg-ink, bg-white, text-snow, text-fog, border-line,
 * text-rose/amber/cyan/mint, accent-as-class, ...) is found inside
 * a component under src/components/editor/ or src/app/editor/.
 *
 * Runner:  node scripts/check-editor-theme.mjs
 * Exit:    0 = clean, 1 = violations found.
 *
 * The ONLY allowed exceptions (intentional dark regions that live
 * OUTSIDE the .editor-scratch light boundary):
 *   - PreviewModal  (full-screen dark player, portal'd to <body>)
 *   - EditorLoading (pre-boundary dark loading placeholder)
 * Plus inline-safe tokens: text-black (dark glyphs on colored
 * sprite/block surfaces) and bg-black/<opacity> (remove buttons that
 * sit on top of colored blocks).
 */
import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join, dirname, extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// Directories to scan (component tree + route tree). You may override or
// extend these with CLI args, e.g.:
//   node scripts/check-editor-theme.mjs src/components/editor src/app/editor
// Args may be absolute paths or paths relative to the repo root.
const SCAN_DIRS = [
  join(ROOT, "src", "components", "editor"),
  join(ROOT, "src", "app", "editor"),
];

const EXTENSIONS = new Set([".tsx", ".jsx", ".ts", ".js"]);

// Files exempt from checking (intentional dark regions outside .editor-scratch).
// Matched against the FILE NAME (portable, not path-dependent).
const EXEMPT_FILES = new Set(["PreviewModal.tsx", "EditorLoading.tsx"]);

// Explicit allowlist: paths (relative to repo root, POSIX separators) that
// legitimately use banned patterns — e.g. CodeView owns its own dark
// --code-* tokens via .code-dark. Prefer the inline directive below over
// editing this list when a single file needs an opt-out.
const ALLOWLIST = new Set([
  // "src/components/editor/CodeView.tsx",
]);

// Inline opt-out: put `editor-theme:ignore` in a comment on the first line of
// a file and the scanner will skip it. Self-documenting — the reason should be
// written right next to it, e.g.:
//   // editor-theme:ignore — intentional dark code area (uses --code-* tokens)
const IGNORE_DIRECTIVE = "editor-theme:ignore";

// Forbidden raw theme utilities. Actively discouraged classes for a
// themed editor surface (used to be the dark-theme globals).
const FORBIDDEN = new RegExp(
  "\\b(?:" +
    [
      "bg-white(?:\\/[0-9]+)?",
      "bg-ink(?:-[0-9]+)?",
      "bg-panel(?:-[0-9]+)?",
      "text-snow",
      "text-fog",
      "border-line(?:-[0-9]+)?",
      "bg-line",
      "text-accent",
      "bg-accent(?:\\/[0-9]+)?",
      "border-accent",
      "text-rose",
      "text-amber",
      "text-cyan",
      "text-mint",
      "bg-mint",
      "border-mint",
      "border-amber",
      "border-rose",
    ].join("|") +
    ")\\b"
);

// Substring shortcuts for fast pre-check (catches quoted class strings)
const BANNED_SUBSTRINGS = [
  "bg-panel",
  "bg-ink-",
  "text-snow",
  "text-fog",
  "bg-white/[",
  "bg-white/0",
  "bg-white/3",
  "bg-white/8",
  "border-white/",
  "bg-line",
  "border-line",
  "text-accent",
  "bg-accent",
  "border-accent",
  "text-rose",
  "text-amber",
  "text-cyan",
  "text-mint",
  "bg-mint",
  "border-mint",
  "border-amber",
  "border-rose",
];

function walk(dir, files = []) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return files; // dir may not exist in this project layout — skip
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    const st = lstatSync(full);
    if (st.isDirectory()) {
      if (entry === "node_modules" || entry === ".next") continue;
      walk(full, files);
    } else if (EXTENSIONS.has(extname(entry))) {
      files.push(full);
    }
  }
  return files;
}

function nameOf(p) {
  return p.split(/[\\/]/).pop();
}

function toPosix(p) {
  return p.split(/[\\/]/).join("/");
}

function scanFile(filePath) {
  const relPath = toPosix(relative(ROOT, filePath));
  const fileName = nameOf(filePath);

  // Skip exempt files
  if (EXEMPT_FILES.has(fileName)) return [];

  // Skip allowlisted files (matched by repo-relative path)
  if (ALLOWLIST.has(relPath)) return [];

  const src = readFileSync(filePath, "utf8");

  // Inline opt-out directive must appear in the file to take effect
  if (src.includes(IGNORE_DIRECTIVE)) return [];

  // Strip block comments and line comments to avoid false positives
  const stripped = src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "");

  // Extract string literals (template, double, single quotes)
  const strings = [
    ...stripped.matchAll(/`([^`]*)`|"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g),
  ].map((m) => m[1] ?? m[2] ?? m[3]);

  // Also scan raw content for banned substrings (catches className= patterns)
  const lines = src.split("\n");
  const hits = [];

  // Check extracted strings against regex patterns
  for (const s of strings) {
    if (FORBIDDEN.test(s)) {
      // Find which line this string is on
      const idx = src.indexOf(s);
      const lineNum = idx >= 0 ? src.slice(0, idx).split("\n").length : 0;
      hits.push({ line: lineNum, match: s.slice(0, 90), type: "pattern" });
    }
  }

  // Check raw lines for banned substrings (catches inline className)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Skip comment-only lines
    const trimmed = line.trim();
    if (trimmed.startsWith("//") || trimmed.startsWith("/*") || trimmed.startsWith("*")) continue;

    for (const needle of BANNED_SUBSTRINGS) {
      if (line.includes(needle)) {
        // Make sure it's not inside a comment on this line
        const withoutComments = line.replace(/\/\/.*/, "").replace(/\/\*.*?\*\//g, "");
        if (withoutComments.includes(needle)) {
          hits.push({ line: i + 1, match: needle, type: "substring", text: trimmed.slice(0, 120) });
          break; // one hit per line is enough
        }
      }
    }
  }

  return hits.map((h) => ({
    file: relPath,
    line: h.line,
    match: h.match,
    text: h.text || h.match,
  }));
}

// ── main ──
// Optional CLI args override/extend the default scan directories.
const cliDirs = process.argv.slice(2).map((arg) =>
  resolve(ROOT, arg)
);
const scanDirs = cliDirs.length > 0 ? cliDirs : SCAN_DIRS;

const files = scanDirs.flatMap((dir) => walk(dir));
let totalHits = 0;
const perFile = new Map();

for (const file of files) {
  const hits = scanFile(file);
  if (hits.length === 0) continue;
  totalHits += hits.length;
  perFile.set(hits[0].file, hits.length);
  console.error(`\n✗ ${hits[0].file} (${hits.length} hit${hits.length === 1 ? "" : "s"})`);
  for (const hit of hits) {
    if (hit.text && hit.text !== hit.match) {
      console.error(`  L${hit.line}: matched "${hit.match}"`);
      console.error(`    ${hit.text}`);
    } else {
      console.error(`  L${hit.line}: ${hit.match}`);
    }
  }
}

if (totalHits > 0) {
  console.error(
    `\n${totalHits} raw dark-theme class(es) found across ${perFile.size} file(s):`
  );
  for (const [file, n] of perFile) console.error(`  - ${file} (${n})`);
  console.error(
    "\nReplace them with semantic tokens: bg-[var(--editor-*)] / text-[var(--editor-*)] / border-*.\n" +
      "See editor-theme.css § .editor-scratch for the full token list.\n" +
      `To opt a file out, add "${IGNORE_DIRECTIVE}" to its header comment.`
  );
  process.exit(1);
} else {
  console.log(
    `✅ Editor theming guard passed — ${files.length} file(s) scanned across ` +
      `${scanDirs.length} director${scanDirs.length === 1 ? "y" : "ies"} (` +
      scanDirs.map((d) => toPosix(relative(ROOT, d) || ".")).join(", ") +
      ") use semantic tokens."
  );
}
