#!/usr/bin/env node
// Judge-proof audit against a PRODUCTION build: every public route at three
// widths, checking overflow, console errors, failed requests, dead controls,
// fake copy and small touch targets.
// Usage: PORT=3010 node scripts/judge-audit.mjs
import puppeteer from "puppeteer-core";
import { existsSync } from "node:fs";

const PORT = process.env.PORT ?? 3010;
const BASE = `http://localhost:${PORT}`;
const VIEWPORTS = [
  [360, 800],
  [768, 900],
  [1024, 900],
  [1280, 900],
  [1440, 900],
];
const ROUTES = [
  "/",
  "/demo",
  "/builder/demo-login?demo=1",
  "/dashboard/new",
  "/dashboard",
  "/learn",
  "/lab",
  "/login",
  "/signup",
  "/settings",
  "/gallery",
  "/templates",
  "/share",
  "/challenge",
];
const EXPECT_ERROR_STATE = new Set(["/share", "/challenge"]);

function findChrome() {
  const candidates = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  ];
  for (const path of candidates) if (existsSync(path)) return path;
  throw new Error("No Chrome or Edge found");
}

const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage();
let failures = 0;
let touchWarnings = 0;

try {
  for (const [width, height] of VIEWPORTS) {
    console.log(`\n── Judge audit at ${width}×${height} ──`);
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.goto(`${BASE}/demo`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => location.pathname.startsWith("/builder/"), { timeout: 20000 });

    for (const route of ROUTES) {
      const errors = [];
      const failed = [];
      const onConsole = (message) => {
        if (message.type() === "error") errors.push(message.text().slice(0, 200));
      };
      const onPageError = (error) => errors.push(String(error).slice(0, 200));
      const onRequestFailed = (request) => {
        const url = request.url();
        if (/_rsc=/.test(url) || /firestore|firebase|identitytoolkit/.test(url)) return;
        failed.push(`${request.failure()?.errorText ?? "?"} ${url.slice(0, 120)}`);
      };
      page.on("console", onConsole);
      page.on("pageerror", onPageError);
      page.on("requestfailed", onRequestFailed);

      await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 60000 });
      await new Promise((r) => setTimeout(r, 650));

      const metrics = await page.evaluate(() => {
        const visible = (element) => {
          const style = getComputedStyle(element);
          return style.display !== "none" && style.visibility !== "hidden" && element.offsetParent !== null;
        };
        const interactive = [...document.querySelectorAll("button, a, input, select, textarea, summary")]
          .filter(visible);
        const small = interactive
          .map((element) => {
            const rect = element.getBoundingClientRect();
            return { tag: element.tagName.toLowerCase(), text: (element.textContent || "").trim().slice(0, 24), w: Math.round(rect.width), h: Math.round(rect.height) };
          })
          .filter((item) => item.w > 0 && item.h > 0 && (item.w < 44 || item.h < 44));
        const dead = [...document.querySelectorAll("button, a")]
          .filter(visible)
          .filter((element) => element instanceof HTMLAnchorElement && element.getAttribute("href") === "#")
          .map((element) => (element.textContent || "").trim().slice(0, 30));
        const body = document.body.innerText;
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          small,
          dead,
          fake: /coming soon|lorem ipsum|TODO:/i.test(body) ? body.match(/coming soon|lorem ipsum|TODO:/i)?.[0] : "",
          errorState: /That (challenge|link) did not open|This link has no|did not work/i.test(body),
          title: document.title,
        };
      });

      page.off("console", onConsole);
      page.off("pageerror", onPageError);
      page.off("requestfailed", onRequestFailed);

      const issues = [];
      if (metrics.overflow > 0) issues.push(`overflow ${metrics.overflow}px`);
      if (errors.length) issues.push(`console: ${errors[0]}`);
      if (failed.length) issues.push(`request: ${failed[0]}`);
      if (metrics.fake) issues.push(`fake copy: ${metrics.fake}`);
      if (metrics.dead.length) issues.push(`dead controls: ${metrics.dead.join(", ")}`);
      if (EXPECT_ERROR_STATE.has(route) && !metrics.errorState) issues.push("expected friendly empty state missing");

      if (issues.length) {
        failures += issues.length;
        console.log(`  ✗ ${route} — ${issues.join(" | ")}`);
      } else {
        console.log(`  ✓ ${route}`);
      }
      if (metrics.small.length) {
        touchWarnings += metrics.small.length;
        if (width === 360) {
          console.log(`      small targets (${metrics.small.length}): ${metrics.small.slice(0, 4).map((s) => `${s.tag}:${s.w}×${s.h}`).join(", ")}`);
        }
      }
    }
  }
} finally {
  await browser.close();
}

console.log(`\nAudit failures: ${failures}`);
console.log(`Small-target warnings: ${touchWarnings}`);
if (failures > 0) process.exit(1);
console.log("JUDGE AUDIT PASSED\n");
