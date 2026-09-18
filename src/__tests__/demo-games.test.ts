import { describe, it, expect, beforeEach } from "vitest";
import {
  ensureDemoGames,
  removeAllDemoGames,
  listPublishedGames,
  publishGame,
  DEMO_AUTHOR,
} from "../lib/gallery";
import { TEMPLATES } from "../lib/templates";
import { generateCode } from "../lib/codegen";

const DEMO_TITLES = [
  "Platformer Starter",
  "Coin Collector",
  "Space Dodge",
  "Pop the Shapes",
  "Top-Down Adventure",
].sort();

beforeEach(() => {
  localStorage.clear();
});

describe("official demo games", () => {
  it("seeds exactly the 5 named demo games", async () => {
    await ensureDemoGames();
    const games = await listPublishedGames();
    const demos = games.filter((g) => g.isSystemDemo);
    expect(demos.map((d) => d.title).sort()).toEqual(DEMO_TITLES);
    for (const d of demos) expect(d.authorName).toBe(DEMO_AUTHOR);
  });

  it("never ships Blank Canvas as a demo", async () => {
    await ensureDemoGames();
    const demos = (await listPublishedGames()).filter((g) => g.isSystemDemo);
    expect(demos.some((d) => d.title === "Blank Canvas")).toBe(false);
    expect(demos.map((d) => d.templateOrigin).sort()).toEqual(
      ["platformer", "collector", "falling-stars", "popper", "dungeon"].sort()
    );
    expect(demos).toHaveLength(5);
  });

  it("is idempotent — running twice adds no duplicate entries", async () => {
    await ensureDemoGames();
    const first = await listPublishedGames();
    const before = first.length;
    expect(first.filter((g) => g.isSystemDemo)).toHaveLength(5);
    await ensureDemoGames();
    await ensureDemoGames();
    const after = await listPublishedGames();
    expect(after).toHaveLength(before);
    expect(after.filter((g) => g.isSystemDemo)).toHaveLength(5);
    expect(new Set(after.map((g) => g.id)).size).toBe(after.length);
  });

  it("each demo compiles to real, playable code via codegen", async () => {
    // build docs through the template path the gallery seeding uses
    for (const t of TEMPLATES) {
      if (t.id === "blank" || !["platformer", "collector", "falling-stars", "popper", "dungeon"].includes(t.id)) continue;
      const doc = t.build();
      doc.project.name = t.name;
      const bundle = generateCode(doc);
      expect(bundle.html.length).toBeGreaterThan(0);
      expect(bundle.css.length).toBeGreaterThan(0);
      expect(bundle.js.length).toBeGreaterThan(0);
      expect(bundle.js).toContain("function ");
      expect(bundle.fullDocument).toContain('<div id="game">');
    }
    // and the published entries carry the same working docs
    await ensureDemoGames();
    const demos = (await listPublishedGames()).filter((g) => g.isSystemDemo);
    for (const d of demos) {
      expect(() => generateCode(d.doc)).not.toThrow();
    }
  });

  it("purge removes every demo and prevents re-seeding", async () => {
    await ensureDemoGames();
    const removed = await removeAllDemoGames();
    expect(removed).toBe(5);
    expect((await listPublishedGames()).filter((g) => g.isSystemDemo)).toHaveLength(0);
    await ensureDemoGames();
    await ensureDemoGames();
    expect((await listPublishedGames()).filter((g) => g.isSystemDemo)).toHaveLength(0);
  });

  it("demos are local-only — they never claim to be shared", async () => {
    // localOnly publish short-circuits before any cloud/auth path
    const t = TEMPLATES.find((x) => x.id === "platformer")!;
    const res = await publishGame(t.build(), DEMO_AUTHOR, { isSystemDemo: true, localOnly: true });
    expect(res.shared).toBe(false);
  });
});

describe("publishing to the shared gallery", () => {
  it("writes a rules-compliant public entry with ownerId + visibility", async () => {
    const t = TEMPLATES.find((x) => x.id === "collector")!;
    const doc = t.build();
    const res = await publishGame(doc, "Kid Creator");

    // Test env has no Firebase config, so this is a local-only publish.
    expect(res.shared).toBe(false);
    const stored = JSON.parse(localStorage.getItem("bliss.gallery") || "[]");
    const g = stored.find((x: { id: string }) => x.id === res.id);
    expect(g).toBeTruthy();
    expect(g.authorName).toBe("Kid Creator");
    expect(g.isSystemDemo).toBe(false);
    expect(g.visibility).toBe("public");
    // both fields the Firestore create rule cares about must be present
    expect(typeof g.ownerId).toBe("string");
    expect(g.ownerId.length).toBeGreaterThan(0);
    expect(g.authorId).toBe(g.ownerId);
    // and it shows up in the gallery list
    expect((await listPublishedGames()).some((x) => x.id === res.id)).toBe(true);
  });
});