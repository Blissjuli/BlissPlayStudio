import puppeteer from "puppeteer-core";
import { existsSync } from "node:fs";
const exe = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
].find((p) => existsSync(p));
const browser = await puppeteer.launch({ executablePath: exe, headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
await page.goto("http://localhost:3010/demo", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => location.pathname.startsWith("/builder/"));
await page.waitForSelector(".wb-canvas-page [data-node-id]");
await page.click('[data-testid="open-doctor"]');
await page.waitForSelector('[data-testid="page-doctor"]');
await page.click('[data-testid="doctor-fix"]');
await new Promise((r) => setTimeout(r, 600));
console.log("doctor open");
await page.keyboard.press("Escape");
await new Promise((r) => setTimeout(r, 300));
await page.keyboard.press("Escape");
await new Promise((r) => setTimeout(r, 700));
console.log("doctor visible after escape:", await page.$eval('[data-testid="page-doctor"]', () => true).catch(() => false));
console.log("export buttons:", await page.$$eval('[data-testid="open-export"]', (e) => e.length));
await page.click('[data-testid="open-export"]');
await new Promise((r) => setTimeout(r, 1200));
console.log("export modal:", await page.$eval('[data-testid="export-modal"]', () => true).catch(() => false));
console.log("errors:", errors);
await browser.close();
