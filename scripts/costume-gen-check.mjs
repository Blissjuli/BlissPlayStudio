#!/usr/bin/env node
// scripts/costume-gen-check.mjs
// End-to-end check of the Scratch-style Costume/Backdrop Studio:
//
//  1. opens the editor in OFFLINE mode (Firebase blocked) with a seeded v3 project
//  2. opens the Costumes tab and asserts the sprite's costume thumbnails render
//  3. adds a costume from the built-in library (the offline fallback) and
//     asserts it appears in the strip
//  4. opens the ✨ Generate-with-AI modal and asserts it either reports the
//     server as not configured (IMAGEGEN_ENDPOINT unset → button disabled) or
//     arms a usable Generate button — never a blank/broken modal
//  5. waits for autosave, RELOADS the page and asserts the new costume
//     survived the round-trip through localStorage (bliss.project.<id>)
//  6. KEEP=1 skips cleanup (leaves the seeded project in the browser profile)
//
// Usage: npm run dev, then   node scripts/costume-gen-check.mjs
import puppeteer from "puppeteer-core";
import { existsSync } from "node:fs";
import { join } from "node:path";

const PORT = process.env.PORT ?? 3000;
const BASE = `http://localhost:${PORT}`;
const KEEP = process.env.KEEP === "1";

const fail = (msg) => { console.error(`\nCHECK FAILED: ${msg}`); process.exit(1); };
const ok = (msg) => console.log(`  ✓ ${msg}`);

function findChrome() {
  const cands = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    join(process.env.LOCALAPPDATA ?? "", "Google/Chrome/Application/chrome.exe"),
  ];
  for (const c of cands) if (existsSync(c)) return c;
  throw new Error("no Chrome/Edge");
}

const PROJ_ID = "costume-check";
const PROJ_NAME = "Costume Check";
const PLAYER_ID = "cc_player";

const PROJECT_DOC = {
  version: 3,
  project: { id: PROJ_ID, name: PROJ_NAME, ownerId: "u_seed", createdAt: Date.now(), updatedAt: Date.now() },
  stage: { width: 960, height: 540, background: "#101426" },
  objects: [
    {
      id: PLAYER_ID, name: "Hero", type: "player",
      x: 100, y: 200, width: 48, height: 48, rotation: 0, scale: 100,
      style: { fill: "#22d3ee", radius: 14, opacity: 1, borderWidth: 0, borderColor: "#ffffff", text: "", fontSize: 24, textColor: "#ffffff" },
      physics: { gravity: true, speed: 220, jumpPower: 520, solid: false },
      logic: [], locked: false,
      costumes: [
        { id: "c1", name: "Hero Look", fill: "#22d3ee", radius: 14, borderWidth: 0, borderColor: "#ffffff", source: "builtin", createdAt: Date.now() },
      ],
      currentCostumeIndex: 0,
    },
  ],
  variables: { score: 0, health: 3 },
  decorations: {
    backdrops: [
      { id: "b1", name: "Backdrop 1", fill: "#101426", radius: 0, borderWidth: 0, borderColor: "#ffffff", source: "builtin", createdAt: Date.now() },
    ],
    currentBackdropIndex: 0,
  },
  settings: { snap: 10, grid: true, scriptMode: "blocks" },
  blockScripts: {},
};

(async () => {
  const chromePath = findChrome();
  console.log(`Costume/gen check — ${chromePath} · offline mode (Firebase blocked)\n`);
  const browser = await puppeteer.launch({ headless: "new", executablePath: chromePath, args: ["--no-sandbox", "--disable-gpu"] });
  const page = (await browser.pages())[0] ?? await browser.newPage();
  page.setDefaultTimeout(60000);

  const consoleErrors = [];
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => consoleErrors.push("PAGE: " + e.message.slice(0, 200)));

  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const u = req.url();
    if (/(firestore|firebase)\.googleapis\.com|identitytoolkit|googleusercontent/.test(u)) req.abort();
    else req.continue().catch(() => {});
  });

  try {
    // ── seed the project (offline local mode) ──
    await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 120000 });
    await page.evaluate(({ doc, projId, name }) => {
      localStorage.setItem("bliss.localusers", JSON.stringify({ "kid@bliss.test": { uid: "u_cc", email: "kid@bliss.test", displayName: "Kid", salt: "s", hash: "h", createdAt: Date.now(), profile: { role: "user", isChild: true } } }));
      localStorage.setItem("bliss.localsession", "kid@bliss.test");
      localStorage.setItem(`bliss.project.${projId}`, JSON.stringify(doc));
      localStorage.setItem("bliss.projects.index", JSON.stringify([{ id: projId, name, updatedAt: Date.now(), createdAt: Date.now(), objectCount: 1 }]));
    }, { doc: PROJECT_DOC, projId: PROJ_ID, name: PROJ_NAME });

    // ── 2. open the Costumes tab ──
    await page.goto(`${BASE}/editor/${PROJ_ID}`, { waitUntil: "domcontentloaded", timeout: 180000 });
    await page.waitForSelector(".scratch-palette", { timeout: 90000 }).catch(() => {});
    await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Costumes")?.click());
    await page.waitForSelector("[data-testid=costume-studio]", { timeout: 30000 }).catch((e) => fail("Costumes tab didn't render the studio: " + e.message));
    const thumbs = () => page.evaluate(() => document.querySelectorAll("[data-testid=costume-thumb]").length);
    let n1 = await thumbs();
    if (n1 !== 1) fail(`expected 1 seeded costume thumbnail, saw ${n1}`);
    ok(`Costumes tab rendered the sprite studio (${n1} seeded look)`);

    // ── 3. add a costume from the built-in library ──
    await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "+ Add")?.click());
    await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Choose from library/.test(b.textContent || ""))?.click());
    await page.evaluate(() => {
      const modal = [...document.querySelectorAll("button")].filter((b) => /Costume \d/.test(b.textContent || ""));
      modal[0]?.click();
    });
    await new Promise((r) => setTimeout(r, 400));
    const n2 = await thumbs();
    if (n2 !== 2) fail(`library add didn't produce a 2nd thumbnail (saw ${n2})`);
    ok("library add produced a 2nd costume thumbnail");

    // ── 4. AI generator modal is present + correctly gated ──
    await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "+ Add")?.click());
    await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Generate with AI/.test(b.textContent || ""))?.click());
    await new Promise((r) => setTimeout(r, 1200)); // let imagegenAvailable probe settle
    const gen = await page.evaluate(() => {
      const text = document.body.innerText ?? "";
      const genBtn = [...document.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Generate");
      return {
        configuredMessage: text.includes("Not set up on this server"),
        disabled: genBtn ? genBtn.disabled : null,
      };
    });
    if (!gen.configuredMessage && !(gen.disabled === false)) {
      fail("AI modal is neither gated off nor offering an enabled Generate button");
    }
    if (gen.configuredMessage) ok("AI modal correctly reports the server is unconfigured (button disabled)");
    else ok("AI modal armed an enabled Generate button (imagegen configured on this server)");
    await page.keyboard.press("Escape");

    // ── 5. autosave → RELOAD → the added costume must persist ──
    await new Promise((r) => setTimeout(r, 1500)); // autosave debounce (900ms)
    await page.reload({ waitUntil: "domcontentloaded", timeout: 180000 });
    await page.waitForSelector(".scratch-palette", { timeout: 90000 }).catch(() => {});
    await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Costumes")?.click());
    await page.waitForSelector("[data-testid=costume-studio]", { timeout: 30000 }).catch(() => {});
    const n3 = await thumbs();
    const persisted = await page.evaluate((projId) => {
      const raw = localStorage.getItem(`bliss.project.${projId}`);
      if (!raw) return null;
      const d = JSON.parse(raw);
      return { costumes: d.objects?.[0]?.costumes?.length ?? 0, backdrops: d.decorations?.backdrops?.length ?? 0 };
    }, PROJ_ID);
    if (n3 !== 2 || !persisted || persisted.costumes !== 2) {
      fail(`reload lost the added costume — thumbs=${n3}, persisted=${JSON.stringify(persisted)}`);
    }
    ok(`costume persisted across reload (${persisted.costumes} looks, ${persisted.backdrops} backdrops in the saved project)`);

    const realErrors = consoleErrors.filter((e) => !/Failed to load resource/.test(e));
    if (realErrors.length) {
      console.error(`\n  console/page errors during check:`);
      for (const e of realErrors) console.error(`    - ${e}`);
      fail(`${realErrors.length} console/page error(s)`);
    }

    console.log("\nCHECK COMPLETE — costume studio CRUD + AI gating + persistence verified end-to-end");
  } catch (e) {
    await page.screenshot({ path: "C:/Users/USER/AppData/Local/Temp/opencode/costume-check-fail.png" }).catch(() => {});
    console.error(e.stack || e.message);
    process.exit(1);
  } finally {
    if (!KEEP) {
      await page.evaluate((projId) => {
        localStorage.removeItem(`bliss.project.${projId}`);
      }, PROJ_ID).catch(() => {});
      console.log("cleanup: removed seeded project from profile.");
    } else {
      console.log(`KEEP=1 — left project "${PROJ_NAME}" in the profile.`);
    }
    await browser.close();
  }
})();