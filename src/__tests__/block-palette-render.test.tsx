// Wrapper-level render test: mounts the REAL BlockPalette in blocks mode and
// asserts that clicking every one of the 9 category tabs renders draggable
// jigsaw rows in the DOM. Guards against the "empty palette" regression the
// data-level smoke test cannot see (BLOCKDEFS non-empty but UI failing to
// mount/iterate them). jsdom cannot verify drag/drop or pixel rendering —
// that is covered by scripts/browser-smoke.mjs against a real browser.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useEditor } from "../stores/editor";
import { createProjectDoc } from "../lib/defaults";
import BlockPalette from "../components/editor/BlockPalette";
import { CATEGORIES, type CategoryMeta } from "../lib/catalog";
import { BLOCKDEFS } from "../lib/blockCatalog";

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  const doc = createProjectDoc("Palette Render");
  doc.settings.scriptMode = "blocks";
  useEditor.getState().load(doc);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const renderPalette = async () => {
  await act(async () => {
    root.render(<BlockPalette />);
  });
};

// the 9 vertical category-strip tabs (title === category label)
const categoryTabs = () =>
  Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      "aside.scratch-palette button"
    )
  );

const rows = () => document.querySelectorAll(".blk-palette-row");

const clickTab = async (label: string) => {
  const tab = categoryTabs().find((b) => (b.title || "").trim() === label);
  expect(tab, `category tab "${label}" exists`).toBeTruthy();
  await act(async () => {
    tab!.click();
  });
};

describe("BlockPalette in blocks mode renders blocks for every category", () => {
  it("shows all 9 category tabs plus the Motion tab selected by default", async () => {
    await renderPalette();
    expect(categoryTabs().length).toBe(9);
    for (const c of CATEGORIES) {
      expect(
        categoryTabs().some((b) => (b.title || "").trim() === c.label),
        `${c.label} tab missing`
      ).toBe(true);
    }
    expect(rows().length).toBeGreaterThan(0);
  });

  for (const cat of CATEGORIES) {
    it(`${cat.label} (${cat.id}) renders one draggable row per BLOCKDEFS entry`, async () => {
      await renderPalette();
      await clickTab(cat.label);

      const expected = BLOCKDEFS.filter((d) => d.category === cat.id).length;
      expect(expected).toBeGreaterThan(0);
      expect(rows().length, `"${cat.label}" rendered ${rows().length} rows, expected ${expected}`).toBe(expected);

      // rows must be real draggable jigsaw blocks, not an "empty" placeholder
      for (const row of rows()) {
        expect(row.getAttribute("draggable")).toBe("true");
        expect(row.className).toContain("canvas-blk");
      }
      expect(
        document.body.textContent?.includes("No blocks in this category yet."),
        "empty-category placeholder should never appear"
      ).toBe(false);
    });
  }

  it("switch every category tab and back — palette stays populated", async () => {
    await renderPalette();
    for (const c of CATEGORIES as CategoryMeta[]) {
      await clickTab(c.label);
      const n = BLOCKDEFS.filter((d) => d.category === c.id).length;
      expect(rows().length, `${c.id} after switch`).toBe(n);
    }
  });
});