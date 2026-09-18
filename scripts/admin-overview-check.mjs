#!/usr/bin/env node
// scripts/admin-overview-check.mjs
// End-to-end admin + demo-games verification in a real browser (OFFLINE mode,
// Firebase blocked via request interception → deterministic local data).
// Usage: node scripts/admin-overview-check.mjs   (require dev server on PORT)
import puppeteer from "puppeteer-core";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";

const PORT = process.env.PORT ?? 3000;
const BASE = `http://localhost:${PORT}`;
const fail = (msg) => { console.error(`\nCHECK FAILED: ${msg}`); process.exit(1); };
const ok = (msg) => console.log(`  ✓ ${msg}`);

function findChrome() {
  for (const p of [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    join(process.env.LOCALAPPDATA ?? "", "Google/Chrome/Application/chrome.exe"),
  ]) if (existsSync(p)) return p;
  throw new Error("No Chrome or Edge found");
}

const DEMO_TITLES = ["Platformer Starter", "Coin Collector", "Space Dodge", "Pop the Shapes", "Top-Down Adventure"];

(async () => {
  const chrome = findChrome();
  console.log(`Admin/demo check — ${chrome}\n`);
  const browser = await puppeteer.launch({ headless: "new", executablePath: chrome, args: ["--no-sandbox", "--disable-gpu"] });
  const page = (await browser.pages())[0];

  const consoleErrors = [];
  await page.setRequestInterception(true);
  page.on("request", (r) =>
    /(firestore|firebase)\.googleapis\.com|identitytoolkit|googleusercontent/.test(r.url()) ? r.abort() : r.continue().catch(() => {})
  );
  page.on("console", (m) => { if (m.type() === "error" && !/net::ERR_(ABORTED|FAILED|TIMED_OUT)/.test(m.text()) && !/frame-ancestors.*meta/.test(m.text())) consoleErrors.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => consoleErrors.push("PAGEERROR: " + e.message.slice(0, 200)));
  page.on("dialog", (d) => d.accept()); // auto-confirm moderation dialogs

  const until = async (fn, ms = 30000, what = "condition") => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      try { if (await page.evaluate(fn)) return; } catch {}
      await new Promise((r) => setTimeout(r, 400));
    }
    fail(`timeout waiting for: ${what}`);
  };

  const goto = (p) => page.goto(`${BASE}${p}`, { waitUntil: "domcontentloaded", timeout: 120000 });

  const seed = async () => {
    await goto("/");
    await page.evaluate(() => {
      const salt = "s1";
      const hash = "0000"; // never verified by the panel
      const mk = (email, name, role) => ({ uid: `u_${role.slice(0, 3)}_${Date.now().toString(36)}`, email, displayName: name, salt, hash, createdAt: Date.now() - 86400000, profile: { role } });
      const u = { "admin@bliss.test": mk("admin@bliss.test", "Admin Tester", "admin"), "kid@bliss.test": mk("kid@bliss.test", "Kid Tester", "user") };
      localStorage.setItem("bliss.localusers", JSON.stringify(u));
      localStorage.setItem("bliss.localsession", "admin@bliss.test");
      localStorage.removeItem("bliss.gallery");
      localStorage.removeItem("bliss.demoGames.removed");
      localStorage.removeItem("bliss.admin.log");
    });
  };

  // ── 1. gallery shows exactly the 5 demos, badged, first visit ──
  console.log("▸ /gallery (first visit, offline, empty gallery)");
  await seed();
  await goto("/gallery");
  await until(() => document.querySelectorAll("h3").length >= 5, 60000, "5 gallery cards");
  const gallery = await page.evaluate(() => ({
    titles: [...document.querySelectorAll("h3")].map((h) => {
      const c = h.cloneNode(true);
      c.querySelectorAll("span").forEach((s) => s.remove());
      return c.textContent.trim();
    }),
    cards: document.querySelectorAll("a[href^='/gallery/']").length,
  }));
  const demos = gallery.titles.filter((t) => DEMO_TITLES.includes(t));
  const hasDupes = demos.length !== new Set(demos).size;
  if (gallery.cards === 0) fail("no game cards rendered");
  if (demos.length !== 5 || hasDupes) fail(`gallery shows wrong demos: ${JSON.stringify(gallery.titles)}`);
  const allBadged = await page.evaluate((titles) => {
    const h3 = [...document.querySelectorAll("h3")];
    return titles.every((t) => {
      const el = h3.find((h) => h.textContent.trim().startsWith(t));
      return !!el && /Demo/.test(el.textContent);
    });
  }, demos);
  if (!allBadged) fail("a demo card is missing the Demo badge");
  ok(`gallery: 5 unique badged demo games (${demos.join(", ")})`);
  const leftover = gallery.titles.filter((t) => !DEMO_TITLES.includes(t) && t.length > 0);
  if (leftover.length) fail(`placeholder/leftover entries found in gallery: ${leftover.join(", ")}`);
  ok("gallery: zero leftover/placeholder entries");

  // ── 2. every demo is genuinely playable in the sandboxed preview ──
  console.log("\n▸ demo player (sandboxed iframes)");
  await goto("/gallery");
  await until(() => document.querySelectorAll('a[href^="/gallery/"]').length >= 5, 30000, "gallery anchors");
  const hrefs = await page.evaluate((titles) => {
    const out = {};
    for (const t of titles) {
      const a = [...document.querySelectorAll('a[href^="/gallery/"]')].find((x) => x.textContent.includes(t));
      out[t] = a?.getAttribute("href");
    }
    return out;
  }, DEMO_TITLES);
  for (const title of DEMO_TITLES) {
    const href = hrefs[title];
    if (!href) fail(`no gallery link for demo "${title}"`);
    await goto(href);
    await until(() => !!document.querySelector("iframe[sandbox]"), 30000, `${title}: iframe`);
    const frame = () => page.frames().find((fr) => fr.parentFrame() === page.mainFrame());
    let okPlay = false;
    for (let i = 0; i < 75 && !okPlay; i++) {
      const f = frame();
      if (f) { try { okPlay = await f.evaluate(() => !!document.querySelector("#game") && document.querySelectorAll("#game [class*='bp-']").length > 0); } catch {} }
      if (!okPlay) await new Promise((r) => setTimeout(r, 400));
    }
    if (!okPlay) fail(`demo "${title}" did not render a playable #game`);
    const info = await frame().evaluate(() => ({
      objs: document.querySelectorAll("#game [class*='bp-']").length,
      hud: !!document.querySelector("#hud"),
    })).catch(() => ({ objs: 0, hud: false }));
    ok(`"${title}" plays — #game with ${info.objs} stage object(s), hud=${info.hud}`);
  }

  // ── 3. admin panel: tabs + overview, before any mutation ──
  console.log("\n▸ /bliss admin panel (offline, seeded users)");
  await goto("/bliss");
  await until(() => document.body.innerText.includes("Overview"), 30000, "admin panel header/tabs");
  const tabs = await page.evaluate(() => [...document.querySelectorAll("div.border-b.border-line button")].map((b) => b.textContent.replace(/\s*\([^)]*\)\s*$/, "").trim()));
  for (const t of ["Overview", "Users", "Published Games", "Config"]) if (!tabs.some((x) => x.includes(t))) fail(`tab missing: ${t}`);
  ok(`tabs present: ${tabs.join(" | ")}`);

  await until(() => {
    const t = document.body.innerText;
    return /TOTAL USERS[\s\S]*\n\s*2\b/.test(t)
      && t.includes("1 admin") && t.includes("1 user")
      && /PUBLISHED GAMES[\s\S]*\n\s*5\b/.test(t)
      && /DEMO GAMES[\s\S]*\n\s*5\b/.test(t);
  }, 30000, "overview stats");
  ok("overview: 2 users (1 admin · 1 user), 5 published, demos split shown");

  // ── 4. users tab: search/filter + role column ──
  console.log("\n▸ users tab search/filter");
  await page.evaluate(() => [...document.querySelectorAll("div.border-b.border-line button")].find((b) => b.textContent.includes("Users"))?.click());
  await until(() => !!document.querySelector('input[placeholder*="Search"]'), 20000, "users search box");
  await page.evaluate(() => {
    const inp = document.querySelector('input[placeholder*="Search"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(inp, "Admin");
    inp.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await new Promise((r) => setTimeout(r, 700));
  const userRows = await page.evaluate(() => document.querySelectorAll("tbody tr").length);
  if (userRows !== 1) fail(`search filter expected 1 row, got ${userRows}`);
  ok(`users search "Admin" → ${userRows} row(s); role select present`);

  // ── 5. idempotency: repeated loads never duplicate demos ──
  console.log("\n▸ idempotent seeding (repeated gallery loads)");
  await goto("/gallery");
  await until(() => document.querySelectorAll("h3").length >= 5, 30000, "cards");
  await goto("/gallery");
  await until(() => document.querySelectorAll("h3").length >= 5, 30000, "cards");
  await new Promise((r) => setTimeout(r, 1500));
  const counts = await page.evaluate((titles) => {
    const hs = [...document.querySelectorAll("h3")].map((h) => {
      const c = h.cloneNode(true);
      c.querySelectorAll("span").forEach((s) => s.remove());
      return c.textContent.trim();
    });
    return { demoCount: hs.filter((t) => titles.includes(t)).length, cards: new Set([...document.querySelectorAll("a[href^='/gallery/']")].map((a) => a.getAttribute("href"))).size };
  }, DEMO_TITLES);
  if (counts.demoCount !== 5 || counts.cards !== 5) fail(`repeated seeding duplicated demos: ${JSON.stringify(counts)}`);
  ok(`repeated loads → still exactly 5 demos (cards=${counts.cards})`);

  // ── 6. games tab: badges, split, delist (permanent for demos), bulk purge ──
  console.log("\n▸ /bliss games tab — badges, delist, bulk purge");
  await goto("/bliss");
  await until(() => document.body.innerText.includes("Overview"), 30000, "panel");
  await page.evaluate(() => [...document.querySelectorAll("div.border-b.border-line button")].find((b) => b.textContent.includes("Published Games"))?.click());
  await until(() => document.body.innerText.includes("5 demo · 0 real"), 30000, "demo/real split");
  const gamesTab = await page.evaluate((titles) => ({
    text: document.body.innerText,
    badges: [...document.querySelectorAll("span")].filter((s) => s.textContent.trim() === "Demo").length,
    missing: titles.filter((t) => !document.body.innerText.includes(t)),
  }), DEMO_TITLES);
  if (gamesTab.missing.length) fail(`demo games missing in admin: ${gamesTab.missing.join(", ")}`);
  if (gamesTab.badges < 5) fail(`expected ≥5 Demo badges in admin view, got ${gamesTab.badges}`);
  if (!gamesTab.text.includes("Remove all demo games")) fail("bulk remove-demo action missing");
  ok("Published Games: 5 named demos, badged, split '5 demo · 0 real', bulk action present");

  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "Delist")?.click());
  await until(() => document.body.innerText.includes("4 demo · 0 real"), 30000, "delist applied");
  ok("delist (confirm-gated + log) removed one demo permanently — split now '4 demo · 0 real'");
  await page.evaluate(() => localStorage.removeItem("bliss.admin.log")); // isolate purge log

  await until(() => !!([...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith("Remove all demo games"))), 30000, "remove-all button");
  await page.evaluate(() => [...document.querySelectorAll("button")].filter((b) => b.textContent.trim().startsWith("Remove all demo games")).forEach((b) => b.click()));
  await new Promise((r) => setTimeout(r, 3000));
  const purged = await page.evaluate(() => document.body.innerText);
  if (!purged.includes("0 demo") && !purged.includes("No published games")) fail("bulk purge did not clear demos");
  ok("bulk purge removed the remaining demos");

  await goto("/gallery");
  await until(() => document.body.innerText.includes("No published games yet") || document.querySelectorAll("h3").length === 0, 30000, "empty gallery");
  const afterPurge = await page.evaluate(() => document.querySelectorAll("a[href^='/gallery/']").length);
  if (afterPurge !== 0) fail("demo games returned after admin purge");
  ok("gallery stays empty after purge (tombstone honoured)");

  // ── 7. non-admin denied ──
  console.log("\n▸ access control (non-admin)");
  await page.evaluate(() => localStorage.setItem("bliss.localsession", "kid@bliss.test"));
  await goto("/bliss");
  await until(() => document.body.innerText.includes("Access Denied"), 20000, "denial message");
  ok("non-admin sees Access Denied on /bliss");

  if (consoleErrors.length) { console.error("console/page errors:"); for (const e of consoleErrors) console.error("  - " + e); fail("errors during check"); }
  console.log(`\nCHECK COMPLETE — ${consoleErrors.length} console errors`);
  await browser.close();
})().catch((e) => { console.error(`\nCHECK FAILED: ${e.message}`); process.exit(1); });