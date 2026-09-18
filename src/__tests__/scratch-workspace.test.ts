// Regression guard for the Scratch-style workspace tooling pass:
// sticky-note block comments, the scripts-canvas zoom toolbar, and the
// "next costume" yellow-note accent. Fails loudly if globals.css is
// reshuffled so these features silently lose their styling.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "..", "app", "globals.css"), "utf8");

describe("block comment sticky notes", () => {
  it("defines the Scratch note-yellow token", () => {
    expect(css).toContain("--scratch-note: #ffd24d;");
    expect(css).toContain("--scratch-note-dark: #d9a928;");
  });
  it("styles the open note with a folded corner", () => {
    expect(css).toMatch(/\.editor-scratch \.bp-note\s*{/);
    expect(css).toMatch(/\.editor-scratch \.bp-note::after\s*{/);
    expect(css).toContain("var(--scratch-note)");
  });
  it("styles the note textarea and edit buttons", () => {
    expect(css).toMatch(/\.editor-scratch \.bp-note textarea\s*{/);
    expect(css).toMatch(/\.editor-scratch \.bp-note-btn\s*{/);
  });
  it("collapses to a tiny folded square", () => {
    expect(css).toMatch(/\.editor-scratch \.bp-note-min\s*{/);
  });
});

describe("scripts-canvas zoom toolbar", () => {
  it("styles the bottom-left zoom bar", () => {
    expect(css).toMatch(/\.editor-scratch \.bp-zoombar\s*{/);
  });
  it("keeps zoom and clean-up buttons legible on the light canvas", () => {
    expect(css).toMatch(/\.editor-scratch \.bp-zoombar button\s*{/);
    expect(css).toContain("var(--editor-text-primary)");
    expect(css).toMatch(/\.editor-scratch \.bp-zoombar \.bp-tidy\s*{/);
    expect(css).toContain("var(--editor-accent-text)");
  });
});