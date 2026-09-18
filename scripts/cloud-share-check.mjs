#!/usr/bin/env node
// scripts/cloud-share-check.mjs
// LIVE cloud-gallery verification (hits the real Firestore project).
//
//  1. signs up a throwaway account (real Firebase auth)
//  2. publishes a game from the editor while signed in + online
//  3. verifies the doc landed in Firestore with ownerId==uid + visibility=public
//  4. opens a SECOND, signed-out browser context and confirms the game is visible
//  5. confirms a signed-out publish is reported as local-only (not shared)
//  6. cleans up: deletes the gallery doc and the auth account
//
// Usage: npm run dev, then  node scripts/cloud-share-check.mjs
// Set KEEP=1 to skip cleanup (leaves the test game + account for manual inspection).
import puppeteer from "puppeteer-core";
import { existsSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const PORT = process.env.PORT ?? 3000;
const BASE = `http://localhost:${PORT}`;
const KEEP = process.env.KEEP === "1";

const fail = (msg) => { console.error(`\nCHECK FAILED: ${msg}`); throw new Error(msg); };
const ok = (msg) => console.log(`  ✓ ${msg}`);

function loadEnv() {
  const p = join(process.cwd(), ".env.local");
  if (!existsSync(p)) throw new Error("no .env.local");
  const env = {};
  for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim();
  }
  const apiKey = env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const projectId = env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!apiKey || !projectId) throw new Error("firebase env missing");
  return { apiKey, projectId };
}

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

const { apiKey, projectId } = loadEnv();
const FS = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
const IT = "https://identitytoolkit.googleapis.com/v1";

const stamp = Date.now().toString(36);
const EMAIL = `blissplay.cloudtest.${stamp}@gmail.com`;
const PASSWORD = "CloudTest123!";
const DISPLAY = "Cloud Tester";
const TITLE = `Cloud Share Test ${stamp}`;
const PROJ_ID = `cloudtest-${stamp}`;

const PROJECT_DOC = {
  version: 2,
  project: { id: PROJ_ID, name: TITLE, ownerId: "u_seed", createdAt: Date.now(), updatedAt: Date.now() },
  stage: { width: 960, height: 540, background: "#101426" },
  objects: [
    {
      id: "ct_player", name: "Hero", type: "player",
      x: 120, y: 200, width: 48, height: 48, rotation: 0,
      style: { fill: "#22d3ee", radius: 14, opacity: 1, shadow: true, borderWidth: 0, borderColor: "#fff", animation: "none", text: "", fontSize: 24, textColor: "#fff" },
      physics: { gravity: true, speed: 220, jumpPower: 520, solid: false },
      logic: [], locked: false, costumes: ["costume1"], currentCostume: 0, sound: "beep", visible: true, scale: 100, flipX: false, layer: 1,
    },
  ],
  variables: { score: 0, health: 3 },
  decorations: {},
  settings: { snap: 10, grid: true, scriptMode: "blocks" },
  blockScripts: {
    ct_player: { stacks: [{ id: "s1", x: 40, y: 40, root: { id: "h1", opcode: "when_flag", shape: "hat", inputs: {}, fields: {}, children: {}, next: null } }] },
  },
};

async function restSignIn() {
  const r = await fetch(`${IT}/accounts:signInWithPassword?key=${apiKey}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD, returnSecureToken: true }),
  });
  return r.json();
}

async function restDeleteAccount(idToken) {
  await fetch(`${IT}/accounts:delete?key=${apiKey}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
}

async function cloudHasTitle(title) {
  const r = await fetch(`${FS}/gallery?pageSize=300&key=${apiKey}`);
  const j = await r.json();
  if (j.error) throw new Error(`firestore list: ${j.error.status} ${j.error.message}`);
  const docs = j.documents ?? [];
  const hit = docs.find((d) => {
    const f = d.fields ?? {};
    return f.title?.stringValue === title || d.name.endsWith("/" + title);
  });
  if (!hit) return null;
  const f = hit.fields ?? {};
  return {
    name: hit.name,
    id: hit.name.split("/").pop(),
    ownerId: f.ownerId?.stringValue ?? null,
    visibility: f.visibility?.stringValue ?? null,
    authorId: f.authorId?.stringValue ?? null,
    isSystemDemo: f.isSystemDemo?.booleanValue ?? false,
  };
}

(async () => {
  const chromePath = findChrome();
  const profile = mkdtempSync(join(tmpdir(), "bliss-cloud-"));
  console.log(`Cloud share check — ${chromePath}\n  account: ${EMAIL}\n  game:    "${TITLE}"\n`);
  const browser = await puppeteer.launch({
    headless: "new", executablePath: chromePath, userDataDir: profile,
    args: ["--no-sandbox", "--disable-gpu"],
  });

  let docId = null;
  try {
    // ── 1. sign up a real account ──
    const page = await browser.newPage();
    page.setDefaultTimeout(90000);
    await page.goto(`${BASE}/signup`, { waitUntil: "domcontentloaded", timeout: 120000 });
    // Allow hydration + Firebase SDK loading (probe → init → SDK chunks) to settle.
    await new Promise((r) => setTimeout(r, 2500));
    // Trusted keyboard input — the only reliable way to drive React 19 controlled inputs
    // in headless Chromium. Focus each field first, then type with trusted key events.
    await page.$eval('input[placeholder="PixelWizard"]', (el) => {
      el.scrollIntoView({ block: "center" });
      el.focus();
    });
    await page.keyboard.type(DISPLAY);
    await page.$eval('input[type="email"]', (el) => el.focus());
    await page.keyboard.type(EMAIL);
    await page.$eval('input[type="password"]', (el) => el.focus());
    await page.keyboard.type(PASSWORD);
    // Enter in the password field triggers implicit form submit (fires onSubmit in React 19).
    await page.keyboard.press("Enter");
    for (let i = 0; i < 90 && !page.url().includes("/dashboard"); i++) await new Promise((r) => setTimeout(r, 500));
    if (!page.url().includes("/dashboard")) {
      const err = await page.$eval("body", (b) => b.innerText.slice(0, 300)).catch(() => "");
      fail(`signup did not reach dashboard. Page said:\n${err}`);
    }
    ok("signed up (real Firebase account) and reached dashboard");

    // confirm the app itself is in firebase mode
    const mode = await page.evaluate(() => localStorage.getItem("bliss.localsession"));
    if (mode) fail("app fell back to an offline-local session (mode=offline)");

    // ── session persistence across a FULL page reload ──
    await page.goto(`${BASE}/dashboard`, { waitUntil: "domcontentloaded", timeout: 120000 });
    await page.waitForFunction(
      () => [...document.querySelectorAll("button[title]")].some((b) => (b.title || "").includes("sign out")),
      { timeout: 45000 }
    ).catch(() => fail("Firebase session did not survive a full page reload (avatar absent on /dashboard)"));
    ok("session survives a full page reload on /dashboard");

    // ── 2. seed a project and publish from the editor ──
    await page.evaluate(({ doc, projId, name }) => {
      localStorage.setItem(`bliss.project.${projId}`, JSON.stringify(doc));
      localStorage.setItem("bliss.projects.index", JSON.stringify([{ id: projId, name, updatedAt: Date.now(), createdAt: Date.now(), objectCount: 1 }]));
    }, { doc: PROJECT_DOC, projId: PROJ_ID, name: TITLE });

    let dialogText = null;
    page.on("dialog", async (d) => { dialogText = d.message(); await d.accept().catch(() => {}); });

    await page.goto(`${BASE}/editor/${PROJ_ID}`, { waitUntil: "domcontentloaded", timeout: 120000 });
    await page.waitForFunction(
      () => [...document.querySelectorAll("button")].some((b) => /Publish/.test(b.textContent || "")),
      { timeout: 90000 }
    );
    // The editor has no SiteHeader, so session restoration after a fresh load
    // is async. Retry Publish until the restored session lets the game through
    // to the cloud — this both waits for init() and proves the cloud write.
    let attempts = 0;
    for (attempts = 1; attempts <= 12; attempts++) {
      dialogText = null;
      await page.evaluate(() => {
        const btn = [...document.querySelectorAll("button")].find((b) => /Publish/.test(b.textContent || ""));
        btn.click();
      });
      for (let i = 0; i < 12 && !dialogText; i++) await new Promise((r) => setTimeout(r, 500));
      if (dialogText && /live on the community gallery/i.test(dialogText)) break;
      await new Promise((r) => setTimeout(r, 2000));
    }
    if (!dialogText) fail("no dialog after clicking Publish");
    if (!/live on the community gallery/i.test(dialogText)) {
      const diag = await page.evaluate(() => {
        const all = JSON.parse(localStorage.getItem("bliss.gallery") || "[]");
        const newest = all[0];
        return { authorName: newest?.authorName ?? null, ownerId: newest?.ownerId ?? null, path: location.pathname };
      }).catch(() => null);
      fail(`publish reported not-shared: "${dialogText}" (after ${attempts} attempt(s))\n  diag: ${JSON.stringify(diag)}`);
    }
    ok(`publish reported shared — "${dialogText}" (attempt ${attempts})`);

    // local mirror should carry a real uid as ownerId (not "u_seed"/"local")
    const entry = await page.evaluate((t) => {
      const all = JSON.parse(localStorage.getItem("bliss.gallery") || "[]");
      const g = all.find((x) => x.title === t);
      return g ? { id: g.id, ownerId: g.ownerId, visibility: g.visibility, docOwner: g.doc?.project?.ownerId } : null;
    }, TITLE);
    if (!entry) fail("published game missing from local mirror");
    if (!entry.ownerId || entry.ownerId === "u_seed" || entry.ownerId === "local") fail(`ownerId not rewritten to the auth uid: ${entry.ownerId}`);
    if (entry.visibility !== "public") fail(`visibility not public: ${entry.visibility}`);
    if (entry.docOwner !== entry.ownerId) fail(`doc.project.ownerId (${entry.docOwner}) != ownerId (${entry.ownerId})`);
    docId = entry.id;
    ok(`local entry carries auth uid (${entry.ownerId.slice(0, 8)}…) + visibility=public`);

    // ── 3. verify it actually landed in Firestore ──
    let cloud = null;
    for (let i = 0; i < 10 && !cloud; i++) { await new Promise((r) => setTimeout(r, 700)); cloud = await cloudHasTitle(TITLE); }
    if (!cloud) fail("game never appeared in the Firestore gallery collection");
    if (cloud.ownerId !== entry.ownerId) fail(`cloud ownerId (${cloud.ownerId}) != uid (${entry.ownerId})`);
    if (cloud.visibility !== "public") fail(`cloud visibility not public: ${cloud.visibility}`);
    ok(`Firestore doc present — id=${cloud.id}, ownerId matches, visibility=public, demo=${cloud.isSystemDemo}`);

    // ── 4. a second, signed-out browser must see it ──
    const ctx2 = await browser.createBrowserContext();
    const p2 = await ctx2.newPage();
    p2.setDefaultTimeout(90000);
    await p2.goto(`${BASE}/gallery`, { waitUntil: "domcontentloaded", timeout: 120000 });
    let visible = false;
    for (let i = 0; i < 40 && !visible; i++) {
      visible = await p2.evaluate((t) => document.body.innerText.includes(t), TITLE);
      if (!visible) await new Promise((r) => setTimeout(r, 500));
    }
    if (!visible) fail("second (signed-out) browser did NOT see the published game in the gallery");
    const stillDemos = await p2.evaluate((t) => {
      const hs = [...document.querySelectorAll("h3")].map((h) => h.textContent);
      return hs.some((x) => x.includes(t));
    }, TITLE);
    ok(`second browser sees "${TITLE}" in /gallery${stillDemos ? " (cloud + local demos merged)" : ""}`);

    // ── 5. signed-out publish is local-only, not shared ──
    await p2.evaluate(({ doc, projId, name }) => {
      localStorage.setItem(`bliss.project.${projId}`, JSON.stringify(doc));
      localStorage.setItem("bliss.projects.index", JSON.stringify([{ id: projId, name, updatedAt: Date.now(), createdAt: Date.now(), objectCount: 1 }]));
    }, { doc: { ...PROJECT_DOC, project: { ...PROJECT_DOC.project, id: "ct-guest", name: "Guest Game" } }, projId: "ct-guest", name: "Guest Game" });
    let guestDialog = null;
    p2.on("dialog", async (d) => { guestDialog = d.message(); await d.accept().catch(() => {}); });
    await p2.goto(`${BASE}/editor/ct-guest`, { waitUntil: "domcontentloaded", timeout: 120000 });
    // Publish is disabled until auth state is initialized (store `ready`) — wait for it.
    await p2.waitForFunction(() => {
      const b = [...document.querySelectorAll("button")].find((x) => /Publish/.test(x.textContent || ""));
      return b && !b.disabled;
    }, { timeout: 90000 });
    await p2.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Publish/.test(b.textContent || "")).click());
    for (let i = 0; i < 40 && !guestDialog; i++) await new Promise((r) => setTimeout(r, 500));
    if (!guestDialog) fail("no dialog for signed-out publish");
    if (!/Sign in to share/i.test(guestDialog)) fail(`signed-out publish gave wrong message: "${guestDialog}"`);
    ok(`signed-out publish correctly reports local-only — "${guestDialog}"`);

    console.log("\nCHECK COMPLETE — cloud gallery sharing verified end-to-end");
  } finally {
    if (!KEEP) {
      // ── 6. cleanup: remove the test game + auth account ──
      try {
        const auth = await restSignIn();
        if (auth.idToken) {
          if (docId) await fetch(`${FS}/gallery/${docId}?key=${apiKey}`, { method: "DELETE", headers: { Authorization: `Bearer ${auth.idToken}` } });
          await fetch(`${FS}/users/${auth.localId}?key=${apiKey}`, { method: "DELETE", headers: { Authorization: `Bearer ${auth.idToken}` } }).catch(() => {});
          await restDeleteAccount(auth.idToken);
          console.log(autoCleanupMsg(docId, !!auth.idToken));
        } else {
          console.log("cleanup: could not sign in to delete test data:", JSON.stringify(auth).slice(0, 200));
        }
      } catch (e) {
        console.log("cleanup error:", e.message);
      }
    } else {
      console.log(`KEEP=1 — left game "${TITLE}" (id ${docId}) and account ${EMAIL} in place.`);
    }
    await browser.close();
    rmSync(profile, { recursive: true, force: true });
  }
})().catch((e) => { console.error(e.stack || e.message); process.exit(1); });

function autoCleanupMsg(docId, signedIn) {
  return signedIn && docId ? `cleanup: deleted test gallery doc ${docId} + auth account` : "cleanup: partial";
}
