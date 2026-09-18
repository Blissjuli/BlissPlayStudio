// Block-shape CSS regression guard for the Scratch-style editor.
// Reads globals.css and asserts the jigsaw block language the editor UI
// depends on is still present — palette hexes, dot-grid canvas, tab/socket
// pseudo-elements, C-block tail and the drag snap target. Catches CSS
// reshuffles that would silently flatten the blocks back to boring boxes.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(__dirname, "..", "app", "globals.css"), "utf8");

const SCRATCH_HEXES: Record<string, string> = {
  "--scratch-motion": "#4c97ff",
  "--scratch-looks": "#9966ff",
  "--scratch-sound": "#cf63cf",
  "--scratch-events": "#ffbf00",
  "--scratch-control": "#ffab19",
  "--scratch-sensing": "#5cb1d6",
  "--scratch-operators": "#59c059",
  "--scratch-data": "#ff8c1a",
  "--scratch-myblocks": "#ff6680",
};

describe("scratch block category palette", () => {
  for (const [token, hex] of Object.entries(SCRATCH_HEXES)) {
    it(`${token} is exactly ${hex}`, () => {
      expect(css).toContain(`${token}: ${hex};`);
    });
  }
});

describe("scripts canvas styling", () => {
  it("uses an off-white canvas with a dot grid (Scratch tray)", () => {
    const block = css.match(/\.editor-scratch \.scripts-canvas\s*{([^}]*)}/s)?.[1] ?? "";
    expect(block).toContain("var(--editor-bg-sunken)");
    expect(block).toContain("radial-gradient");
    expect(block).toContain("background-size: 24px 24px");
  });
  it("canvas token is the physical Scratch off-white #f4f6f6", () => {
    expect(css).toContain("--editor-bg-sunken: #f4f6f6;");
  });
});

describe("jigsaw block shapes", () => {
  it("stack blocks get a puzzle TAB via a top pseudo-element", () => {
    expect(css).toMatch(
      /\.editor-scratch \.scratch-block:not\(\.scratch-block-top\)::before\s*{/
    );
  });
  it("stack blocks get a female SOCKET notch via a bottom pseudo-element", () => {
    expect(css).toMatch(
      /\.editor-scratch \.scratch-block:not\(\.scratch-block-top\):not\(\.scratch-block-c-shape\)::after\s*{/
    );
  });
  it("hat blocks expose a socket at their base too", () => {
    expect(css).toMatch(/\.editor-scratch \.scratch-block-top::after\s*{/);
  });
  it("C-blocks (if / repeat) keep a tail socket", () => {
    expect(css).toMatch(/\.editor-scratch \.scratch-block-c-shape::after\s*{/);
  });
  it("blocks cast a soft directional shadow", () => {
    const block = css.match(/\.editor-scratch \.scratch-block\s*{([^}]*)}/s)?.[1] ?? "";
    expect(block).toContain("box-shadow:");
    expect(block).toMatch(/rgba\(0,\s*0,\s*0,\s*0\.2\d?\)/);
  });
  it("drag-to-connect snap target is styled", () => {
    expect(css).toContain(".editor-scratch .script-stack.drag-snap");
    expect(css).toContain("outline: 3px solid var(--editor-accent)");
  });
});