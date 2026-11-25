#!/usr/bin/env node
// Tier 1 + key Tier 2 rehearsal against a PRODUCTION build.
// Usage: PORT=3010 node scripts/tier1-check.mjs
import puppeteer from "puppeteer-core";
import { existsSync } from "node:fs";

const PORT = process.env.PORT ?? 3010;
const BASE = `http://localhost:${PORT}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  const candidates = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  ];
  for (const p of candidates) if (existsSync(p)) return p;
  throw new Error("No Chrome or Edge found.");
}

const check = (condition, message) => {
  if (!condition) throw new Error(message);
  console.log(`  ✓ ${message}`);
};

const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("pageerror", (e) => errors.push(String(e)));

try {
  // Start from a genuinely first-run browser.
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "domcontentloaded" });

  await page.waitForSelector('[data-testid="first-run-tour"]', { timeout: 8000 });
  check(true, "first-run tour appears on the home page");
  for (let step = 0; step < 4; step += 1) {
    await page.click('[data-testid="tour-next"]');
    await wait(120);
  }
  check(!(await page.$('[data-testid="first-run-tour"]')), "tour finishes and stays dismissed");

  // Spanish chrome proves the i18n scaffold is wired, not just a file.
  await page.select(".locale-select", "es");
  await wait(200);
  const navText = await page.$eval("nav[aria-label='Main']", (el) => el.textContent ?? "");
  check(navText.includes("Inicio"), "language switcher translates navigation to Spanish");
  await page.select(".locale-select", "en");

  // Ctrl+K palette runs a real navigation.
  await page.keyboard.down("Control");
  await page.keyboard.press("k");
  await page.keyboard.up("Control");
  await page.waitForSelector('[data-testid="command-palette"]');
  check(true, "Ctrl+K opens the command palette");
  await page.keyboard.type("demo");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => location.pathname.startsWith("/builder/"), { timeout: 20000 });
  await page.waitForSelector(".wb-canvas-page [data-node-id]");
  check(true, "palette action opens the zero-setup demo");
  check(
    (await page.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length))) > 0,
    "offline service worker registers in the production build"
  );

  // Accessibility panel: real CSS switches and bundled font.
  await page.click('[data-testid="a11y-toggle"]');
  await page.waitForSelector(".a11y-option input");
  const boxes = await page.$$(".a11y-option input");
  await boxes[0].click();
  await boxes[1].click();
  await wait(150);
  const attrs = await page.evaluate(() => ({
    dyslexic: document.documentElement.dataset.dyslexic,
    contrast: document.documentElement.dataset.contrast,
  }));
  check(attrs.dyslexic === "on" && attrs.contrast === "high", "dyslexia font and high contrast toggle real CSS");
  await boxes[0].click();
  await boxes[1].click();
  await page.keyboard.press("Escape");

  // Create a classroom challenge from this page.
  await page.click('[data-testid="open-challenge"]');
  await page.waitForSelector('[data-testid="challenge-modal"] input[readonly]', { timeout: 10000 });
  const challengeLink = await page.$eval(
    '[data-testid="challenge-modal"] input[readonly]',
    (el) => el.value
  );
  check(challengeLink.includes("/challenge#c="), "challenge link is serverless URL-hash based");
  check(!!(await page.$('[data-testid="challenge-modal"] .wb-qr svg')), "challenge QR is drawn locally");

  await page.goto(challengeLink, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('[data-testid="challenge-title"]');
  check((await page.$$('[data-testid="challenge-rubric"] li')).length === 5, "challenge shows a five-point rubric");
  await page.click('[data-testid="start-challenge"]');
  await page.waitForFunction(() => location.pathname.startsWith("/builder/"), { timeout: 20000 });
  await page.waitForSelector('[data-testid="challenge-proof"]');
  check(true, "challenge starts a private editable copy with a proof banner");

  await page.click('[data-testid="open-doctor"]');
  await page.waitForSelector('[data-testid="page-doctor"]');
  for (let fix = 0; fix < 12; fix += 1) {
    const button = await page.$('[data-testid="doctor-fix"]');
    if (!button) break;
    await button.click();
    await wait(250);
  }
  const score = Number.parseInt(
    await page.$eval('[data-testid="doctor-score"]', (el) => el.textContent ?? "0"),
    10
  );
  check(score === 100, `Doctor reaches 100 on the challenge copy (${score})`);
  await page.keyboard.press("Escape");
  await wait(300);

  await page.click('[data-testid="challenge-proof"]');
  await page.waitForSelector('[data-testid="achievements-modal"]');
  check(
    !!(await page.$('[data-testid="badge-challenge"].is-earned')),
    "Challenge Pro badge unlocks from the real score"
  );
  check(!!(await page.$('[data-testid="print-certificate"]')), "printable certificate unlocks");
  await page.keyboard.press("Escape");
  await wait(300);

  check(errors.length === 0, `no console errors (${errors.length})`);

  // Offline indicator is checked last so failed network requests cannot pollute
  // the console-error assertion above.
  await page.setOfflineMode(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await wait(250);
  check(!!(await page.$(".wb-offline")), "offline indicator clearly reports saved-on-device state");
  await page.setOfflineMode(false);

  console.log("\nTIER 1 + TIER 2 CHECKS PASSED\n");
} finally {
  await browser.close();
}
