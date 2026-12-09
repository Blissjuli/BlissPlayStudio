#!/usr/bin/env node
// Golden-path rehearsal: /demo → edit → theme → Page Doctor → export → share → remix.
// Usage: PORT=3010 node scripts/golden-path.mjs
import puppeteer from "puppeteer-core";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const PORT = process.env.PORT ?? 3010;
const BASE = `http://localhost:${PORT}`;
const DOWNLOADS = join(process.cwd(), ".golden-downloads");

const fail = (msg) => {
  console.error(`\nFAIL: ${msg}`);
  process.exit(1);
};
const ok = (msg) => console.log(`  ✓ ${msg}`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH ?? "",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    join(process.env.LOCALAPPDATA ?? "", "Google/Chrome/Application/chrome.exe"),
  ];
  for (const p of candidates) if (existsSync(p)) return p;
  throw new Error("No Chrome or Edge found.");
}

async function text(page, selector) {
  return page.$eval(selector, (el) => el.textContent?.trim() ?? "");
}

/** At narrow widths the inspector and canvas share one mobile panel. */
async function pane(page, label) {
  const active = await page
    .$eval('.wb-mobile-tab[aria-selected="true"]', (el) => el.textContent?.trim() ?? "")
    .catch(() => null);
  if (active === null || active === label) return;
  await page.$$eval(
    ".wb-mobile-tab",
    (tabs, wanted) => {
      const tab = tabs.find((item) => item.textContent?.trim() === wanted);
      if (tab) tab.click();
    },
    label
  );
  await wait(200);
}

async function run(width, height) {
  console.log(`\n── Golden path at ${width}×${height} ──`);
  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", `--window-size=${width},${height}`],
  });
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });

  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(String(error)));

  const client = await page.createCDPSession();
  await client.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: DOWNLOADS });

  try {
    await page.goto(`${BASE}/demo`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => location.pathname.startsWith("/builder/"), { timeout: 20000 });
    await page.waitForSelector(".wb-canvas-page [data-node-id]", { timeout: 20000 });
    ok("demo opens the seeded builder");

    if (!(await page.$('[data-testid="reset-demo"]'))) fail("Reset demo button is missing");
    ok("Reset demo is visible");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    if (overflow > 0) fail(`horizontal overflow of ${overflow}px at ${width}px`);
    ok("no horizontal overflow");

    // Pick the first heading in the canvas.
    const nodeId = await page.$eval(".wb-canvas-page h1, .wb-canvas-page h2, .wb-canvas-page h3", (el) =>
      el.getAttribute("data-node-id")
    );
    await page.click(`[data-node-id="${nodeId}"]`);
    await page.waitForSelector(`[data-node-id="${nodeId}"].wb-selected`);
    ok(`clicking a block selects it (${nodeId})`);

    await pane(page, "Settings");
    await page.click('[data-testid="inspector-tab-code"]');
    await page.waitForSelector(".wb-code-line.is-selected", { timeout: 8000 });
    const selectedOwner = await page.$eval(".wb-code-line.is-selected", (el) =>
      el.getAttribute("data-owner")
    );
    if (selectedOwner !== nodeId) fail(`code highlight owner ${selectedOwner} does not match ${nodeId}`);
    ok("block → matching code lines highlight");

    await page.hover(".wb-code-line.is-linked");
    await page.waitForSelector(".wb-node.wb-hovered", { timeout: 5000 });
    ok("code → canvas hover highlight");

    await page.click('[data-testid="inspector-tab-style"]');
    const originalText = await page.$eval(".wb-canvas-page h1, .wb-canvas-page h2, .wb-canvas-page h3", (el) => el.textContent);
    const textInput = await page.$(".wb-inspector .wb-section .input");
    await textInput.click({ clickCount: 3 });
    await textInput.type("Golden path heading");
    await wait(400);
    await pane(page, "Canvas");
    const updatedText = await page.$eval(".wb-canvas-page h1, .wb-canvas-page h2, .wb-canvas-page h3", (el) => el.textContent);
    if (!updatedText.includes("Golden path heading")) fail("text edit did not reach the canvas");
    if (updatedText === originalText) fail("text edit did not change the heading");
    ok("text edits update the canvas live");

    await pane(page, "Settings");
    await page.click('[data-testid="inspector-tab-theme"]');
    await page.waitForSelector('[data-testid="theme-paper"]');
    await page.click('[data-testid="theme-paper"]');
    await wait(500);
    const canvasBg = await page.$eval(".wb-canvas-page", (el) => getComputedStyle(el).backgroundColor);
    if (canvasBg === "rgb(8, 7, 16)") fail("theme preset did not recolour the canvas");
    ok(`theme preset recolours the page (${canvasBg})`);

    await page.click('[data-testid="open-doctor"]');
    await page.waitForSelector('[data-testid="page-doctor"]');
    const readScore = async () =>
      Number.parseInt(await text(page, '[data-testid="doctor-score"]'), 10);
    const scoreBefore = await readScore();
    if (!(scoreBefore < 100)) fail(`expected real issues, score was ${scoreBefore}`);
    ok(`Page Doctor finds real issues (score ${scoreBefore})`);
    await page.click('[data-testid="doctor-fix"]');
    await wait(800);
    const scoreAfter = await readScore();
    if (!(scoreAfter > scoreBefore)) fail(`score did not rise: ${scoreBefore} → ${scoreAfter}`);
    ok(`Fix it raises the score (${scoreBefore} → ${scoreAfter})`);
    await page.keyboard.press("Escape");
    await wait(300);

    await page.click('[data-testid="open-export"]');
    await page.waitForSelector('[data-testid="export-modal"]');
    for (const id of ["export-zip", "export-folder", "export-blissweb"]) {
      if (!(await page.$(`[data-testid="${id}"]`))) fail(`${id} missing from export modal`);
    }
    ok("export modal offers ZIP, folder and .blissweb");
    await page.click('[data-testid="export-zip"]');
    let zips = [];
    for (let attempt = 0; attempt < 20; attempt += 1) {
      zips = readdirSync(DOWNLOADS).filter((name) => name.endsWith(".zip"));
      if (zips.length > 0) break;
      await wait(500);
    }
    if (zips.length === 0) fail("Download ZIP produced no file");
    ok(`ZIP downloaded (${zips[0]})`);
    await page.keyboard.press("Escape");
    await wait(300);

    await page.click('[data-testid="open-share"]');
    await page.waitForSelector('[data-testid="share-modal"] input[readonly]', { timeout: 10000 });
    const shareLink = await page.$eval('[data-testid="share-modal"] input[readonly]', (el) => el.value);
    if (!shareLink.includes("/share#p=")) fail(`unexpected share link: ${shareLink}`);
    if (!(await page.$(".wb-share-qr svg"))) fail("share modal has no QR code");
    ok("share link and client-side QR generated");

    await page.goto(shareLink, { waitUntil: "networkidle0" });
    await page.waitForSelector(".share-title", { timeout: 15000 });
    ok("shared page opens in the read-only viewer");
    const frame = await page.waitForSelector(".share-frame");
    const frameContent = await frame.contentFrame();
    if (!frameContent) fail("read-only viewer has no rendered page");
    ok("shared page renders inside the viewer");

    await page.click('[data-testid="remix"]');
    await page.waitForFunction(() => location.pathname.startsWith("/builder/"), { timeout: 15000 });
    await page.waitForSelector(".wb-canvas-page [data-node-id]", { timeout: 15000 });
    await page.waitForSelector('[data-testid="inspector-tab-style"]');
    ok("Remix opens an editable copy");

    if (errors.length > 0) fail(`console errors:\n${errors.join("\n")}`);
    ok("no console errors");
  } finally {
    await browser.close();
  }
}

rmSync(DOWNLOADS, { recursive: true, force: true });
mkdirSync(DOWNLOADS, { recursive: true });

await run(1440, 900);
await run(360, 800);

console.log("\nGOLDEN PATH PASSED\n");
