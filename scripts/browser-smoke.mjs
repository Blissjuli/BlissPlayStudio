#!/usr/bin/env node
// scripts/browser-smoke.mjs
// Real-Chrome smoke test for the Blocks-mode palette + canvas + interpreter.
// Requires: dev server running on PORT, puppeteer-core + installed Chrome/Edge.
// Usage: PORT=3001 node scripts/browser-smoke.mjs
import puppeteer from "puppeteer-core";
import { readFileSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";

const PORT = process.env.PORT ?? 3000;
const BASE = `http://localhost:${PORT}`;
const PROJECT_ID = "smoke-test-browser";

// ── helpers ─────────────────────────────────────────────────
const fail = (msg) => { console.error(`FAIL: ${msg}`); process.exit(1); };
const ok = (msg) => console.log(`  ✓ ${msg}`);

function findChrome() {
  const candidates = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    join(process.env.LOCALAPPDATA ?? "", "Google/Chrome/Application/chrome.exe"),
  ];
  for (const p of candidates) if (existsSync(p)) return p;
  throw new Error("No Chrome or Edge found");
}

// ── project doc seeded into localStorage ─────────────────────
const PLAYER_ID = "player_smoke";
const FLAG_ROOT_ID = "flag1";
const MOVE_BLOCK_ID = "move1";
const PROJECT_DOC = {
  version: 2,
  project: { id: PROJECT_ID, name: "Smoke Test", ownerId: "local", createdAt: Date.now(), updatedAt: Date.now() },
  stage: { width: 960, height: 540, background: "#101426" },
  objects: [
    {
      id: PLAYER_ID, name: "Player", type: "player",
      x: 0, y: 200, width: 48, height: 48, rotation: 0,
      style: { fill: "#22d3ee", radius: 14, opacity: 1, shadow: true, borderWidth: 0, borderColor: "#fff", animation: "none", text: "", fontSize: 24, textColor: "#fff" },
      physics: { gravity: true, speed: 220, jumpPower: 520, solid: false },
      logic: [], locked: false, costumes: ["costume1"], currentCostume: 0, sound: "beep", visible: true, scale: 100, flipX: false, layer: 1,
    },
  ],
  variables: { score: 0, health: 3, watchScore: true, watchHealth: true },
  decorations: {},
  settings: { snap: 10, grid: true, scriptMode: "blocks" },
  blockScripts: {
    [PLAYER_ID]: {
      stacks: [
        {
          id: "stack_smoke1",
          x: 40, y: 40,
          root: {
            id: FLAG_ROOT_ID, opcode: "when_flag", shape: "hat",
            inputs: {}, fields: {}, children: {}, next: {
              id: MOVE_BLOCK_ID, opcode: "move_steps", shape: "stack",
              inputs: { dir: { kind: "literal", value: "right" }, steps: { kind: "literal", value: 50 } },
              fields: {}, children: {}, next: null,
            },
          },
        },
      ],
    },
  },
};

const PROJECT_INDEX = JSON.stringify([{ id: PROJECT_ID, name: "Smoke Test", updatedAt: Date.now(), createdAt: Date.now(), objectCount: 1 }]);

// ── all 9 category IDs to check ────────────────────────────
const CATEGORIES = ["motion","looks","sound","events","control","sensing","operators","variables","myblocks"];

// ── main ────────────────────────────────────────────────────
(async () => {
  const chromePath = findChrome();
  console.log(`Browser smoke test — using ${chromePath}\n`);

  const browser = await puppeteer.launch({ headless: "new", executablePath: chromePath, args: ["--no-sandbox", "--disable-gpu"] });
  const page = (await browser.pages())[0] ?? await browser.newPage();
  page.on("pageerror", (err) => console.error("  [pageerror]", err.message));

  // seed localStorage before navigating to editor
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.evaluate((pid, doc, idx) => {
    localStorage.setItem(`bliss.project.${pid}`, doc);
    localStorage.setItem("bliss.projects.index", idx);
  }, PROJECT_ID, JSON.stringify(PROJECT_DOC), PROJECT_INDEX);

  // navigate to the editor in blocks mode — dev first-compile is slow
  await page.goto(`${BASE}/editor/${PROJECT_ID}`, { waitUntil: "domcontentloaded", timeout: 120000 });
  // wait for the palette rail to appear (React has mounted)
  await page.waitForSelector(".scratch-palette", { timeout: 90000 }).catch(() => fail("Editor shell did not mount (.scratch-palette not found)"));

  // ── CHECK 1: palette renders all 9 categories with real blocks ──
  let totalPaletteBlocks = 0;
  for (const catId of CATEGORIES) {
    // click the category button
    const catButton = await page.$(`button[data-cat="${catId}"]`);
    // if no data-cat, it's the React palette — use nth button
    let clicked = false;
    if (catButton) {
      await catButton.click(); clicked = true; // legacy
    } else {
      // React palette: find the button whose title matches the category label
      const labelMap = { motion:"Motion", looks:"Looks", sound:"Sound", events:"Events", control:"Control", sensing:"Sensing", operators:"Operators", variables:"Data", myblocks:"My Blocks" };
      const buttons = await page.$$("aside button");
      for (const btn of buttons) {
        const title = await page.evaluate((b) => b.title || b.textContent?.trim() || "", btn);
        if (title === labelMap[catId]) { await btn.click(); clicked = true; break; }
      }
    }
    if (!clicked) fail(`Could not find/click category button for ${catId}`);

    // wait a tick for React render
    await new Promise((r) => setTimeout(r, 150));

    const count = await page.evaluate(() => document.querySelectorAll(".blk-palette-row").length);
    if (count === 0) {
      const body = await page.evaluate(() => document.querySelector("body")?.innerText?.slice(0, 500));
      fail(`Category ${catId}: palette row count = 0. Page text:\n${body}`);
    }
    totalPaletteBlocks += count;
    ok(`Category "${catId}": ${count} blocks rendered`);
  }
  ok(`Total palette blocks across all 9 categories: ${totalPaletteBlocks}`);
  if (totalPaletteBlocks < 20) fail(`Expected ≥20 palette blocks, got ${totalPaletteBlocks}`);

  // ── CHECK 2: canvas "Blocks: N" badge exists ───────────────
  // (the badge div has a colored span child, so match by body text, not leaf nodes)
  const badgeText = await page.evaluate(() => {
    const m = document.body.innerText.match(/Blocks:\s*\d+/);
    return m ? m[0] : null;
  });
  if (!badgeText) fail("Canvas badge 'Blocks: N' not found in DOM");
  ok(`Canvas counter: "${badgeText}"`);

  // ── CHECK 3: drag a block from palette onto canvas ──────────
  // Select motion category first
  const motionBtn = await page.$("aside button[title='Motion']");
  if (motionBtn) await motionBtn.click();
  else {
    const buttons = await page.$$("aside button");
    for (const btn of buttons) {
      const title = await page.evaluate((b) => b.title || b.textContent?.trim() || "", btn);
      if (title === "Motion") { await btn.click(); break; }
    }
  }
  await new Promise((r) => setTimeout(r, 100));

  const firstBlock = await page.$(".blk-palette-row");
  if (!firstBlock) fail("No draggable block found in palette");
  const blockBB = await firstBlock.boundingBox();
  if (!blockBB) fail("First block has no bounding box");
  const canvas = await page.$(".blk-workspace");
  if (!canvas) fail("Canvas (.blk-workspace) not found");
  const canvasBB = await canvas.boundingBox();
  if (!canvasBB) fail("Canvas has no bounding box");

  // simulate drag: full dragstart/dragenter/dragover/drop sequence on the palette row → canvas
  const seedBlockCount = await page.evaluate(() => document.querySelectorAll("[data-block]").length);
  const dropOk = await page.evaluate(({ ox, oy }) => {
    const row = document.querySelector(".blk-palette-row");
    const ws = document.querySelector(".blk-workspace");
    if (!row || !ws) return "missing-el";
    const dt = new DataTransfer();
    const def = JSON.stringify({ opcode: "move_steps" });
    dt.setData("application/x-bliss-block", def);

    row.dispatchEvent(new DragEvent("dragstart", { dataTransfer: dt, bubbles: true, cancelable: true }));
    ws.dispatchEvent(new DragEvent("dragenter", { dataTransfer: dt, clientX: ox, clientY: oy, bubbles: true, cancelable: true }));
    ws.dispatchEvent(new DragEvent("dragover", { dataTransfer: dt, clientX: ox, clientY: oy, bubbles: true, cancelable: true }));
    ws.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, clientX: ox, clientY: oy, bubbles: true, cancelable: true }));
    return "dispatched";
  }, { ox: canvasBB.x + canvasBB.width / 2, oy: canvasBB.y + canvasBB.height / 2 });
  if (dropOk !== "dispatched") fail(`Drop dispatch failed: ${dropOk}`);

  // wait for React mutate + render
  await new Promise((r) => setTimeout(r, 500));

  const newBadge = await page.evaluate(() => {
    const m = document.body.innerText.match(/Blocks:\s*\d+/);
    return m ? m[0] : null;
  });
  if (!newBadge) fail("Badge not found after drop");
  const match = newBadge.match(/Blocks:\s*(\d+)/);
  if (!match || parseInt(match[1]) <= seedBlockCount) fail(`Badge should increment above ${seedBlockCount} after drop, got "${newBadge}"`);
  ok(`After drag-drop: counter = "${newBadge}" (was ${seedBlockCount})`);

  // ── CHECK 4: block appears in canvas ───────────────────────
  const canvasBlockCount = await page.evaluate(() => document.querySelectorAll("[data-block]").length);
  if (canvasBlockCount <= seedBlockCount) fail(`Canvas block count should exceed seeded ${seedBlockCount}, got ${canvasBlockCount}`);
  ok(`Canvas has ${canvasBlockCount} block element(s) after drop (seeded ${seedBlockCount})`);

  // ── CHECK 5: green flag runs interpreter, sprite moves ──────
  // Read the cyan-sprite centroid on the stage canvas before the run.
  const readSpriteX = () =>
    page.evaluate(() => {
      const canvas = document.querySelector(".relative.bg-sky-100 canvas") ?? document.querySelector("canvas");
      if (!canvas) return null;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      const { width, height } = canvas;
      const data = ctx.getImageData(0, 0, width, height).data;
      let sx = 0, n = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        // near #22d3ee (34,211,238) — the seeded player sprite fill
        if (a > 0 && Math.abs(r - 34) < 40 && Math.abs(g - 211) < 40 && Math.abs(b - 238) < 45) {
          sx += (i / 4) % width;
          n++;
        }
      }
      return n ? { x: sx / n, count: n } : { x: null, count: 0 };
    });

  const before = await readSpriteX();
  ok(`Sprite before green flag: ${before.count > 0 ? `x=${before.x.toFixed(1)} (${before.count} px sampled)` : "not found"}`);

  const greenFlagBtn = await page.$("button[title^='Green Flag']");
  if (!greenFlagBtn) fail("Green flag button not found");
  await greenFlagBtn.click();

  // move_steps animates over 150ms; sample after it finishes
  await new Promise((r) => setTimeout(r, 700));
  const after = await readSpriteX();

  if (before.count === 0 || after.count === 0) fail(`Sprite pixels not found (before=${before.count}, after=${after.count})`);
  const delta = after.x - before.x;
  if (delta <= 5) fail(`Sprite did not move right: x ${before.x.toFixed(1)} → ${after.x.toFixed(1)} (delta ${delta.toFixed(1)})`);
  ok(`Sprite moved: x ${before.x.toFixed(1)} → ${after.x.toFixed(1)} (delta ${delta.toFixed(1)} px on 480px stage)`);

  // ── screenshot ──────────────────────────────────────────────
  const screenshotPath = resolve(process.env.LOCALAPPDATA ?? ".", "Temp", "opencode", "browser-smoke.png");
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`\nScreenshot saved: ${screenshotPath}\n`);

  await browser.close();

  console.log("ALL CHECKS PASSED");
  process.exit(0);
})().catch((err) => {
  console.error("BROWSER SMOKE FAILED:", err);
  process.exit(1);
});
