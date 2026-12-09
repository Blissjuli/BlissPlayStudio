#!/usr/bin/env node
// scripts/route-audit.mjs
// Heads-up browser audit: visits every route of the app (including the admin
// panel, editor, gallery player, lessons) and reports console errors,
// page exceptions and problematic failed requests.
//
// Firebase is blocked over the network (request interception) so the app runs
// deterministically in OFFLINE MODE with seeded local data — this exercises
// the real client rendering of every page without depending on cloud state.
//
// Usage: npm run dev (or next dev on PORT), then:
//   node scripts/route-audit.mjs            # PORT default 3000
import puppeteer from "puppeteer-core";
import { createHash } from "node:crypto";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";

const PORT = process.env.PORT ?? 3000;
const BASE = `http://localhost:${PORT}`;

const fail = (msg) => { console.error(`\nAUDIT FAILED: ${msg}`); process.exit(1); };
const ok = (msg) => console.log(`  ✓ ${msg}`);

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH ?? "",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    join(process.env.LOCALAPPDATA ?? "", "Google/Chrome/Application/chrome.exe"),
  ];
  for (const p of candidates) if (existsSync(p)) return p;
  throw new Error("No Chrome or Edge found");
}

// ── offline local data ─────────────────────────────────────
const ADMIN_EMAIL = "admin@bliss.test";
const SALT = "audit-salt";
const PASSWORD = "secret123";
const hash = createHash("sha256").update(SALT + PASSWORD).digest("hex");
const mkUser = (email, name, role) => ({
  uid: `u_${role}_${Date.now().toString(36)}`,
  email,
  displayName: name,
  salt: SALT,
  hash,
  createdAt: Date.now() - 86400000,
  profile: { role, isChild: false },
});

const LOCAL_USERS = {
  [ADMIN_EMAIL]: mkUser(ADMIN_EMAIL, "Admin Tester", "admin"),
  ["kid@bliss.test"]: mkUser("kid@bliss.test", "Kid Tester", "user"),
};

// small valid project with ONE sprite so the block workspace actually renders
const PROJ_ID = "audit-proj";
const PLAYER_ID = "audit_player";
const PROJECT_DOC = {
  version: 2,
  project: { id: PROJ_ID, name: "Audit Project", ownerId: "u_audit", createdAt: Date.now(), updatedAt: Date.now() },
  stage: { width: 960, height: 540, background: "#101426" },
  objects: [
    {
      id: PLAYER_ID, name: "Player", type: "player",
      x: 100, y: 200, width: 48, height: 48, rotation: 0,
      style: { fill: "#22d3ee", radius: 14, opacity: 1, shadow: true, borderWidth: 0, borderColor: "#fff", animation: "none", text: "", fontSize: 24, textColor: "#fff" },
      physics: { gravity: true, speed: 220, jumpPower: 520, solid: false },
      logic: [], locked: false, costumes: ["costume1"], currentCostume: 0, sound: "beep", visible: true, scale: 100, flipX: false, layer: 1,
    },
  ],
  variables: { score: 0, health: 3 },
  decorations: {},
  settings: { snap: 10, grid: true, scriptMode: "blocks" },
  blockScripts: {
    [PLAYER_ID]: {
      stacks: [
        {
          id: "st1", x: 40, y: 40,
          root: { id: "flag1", opcode: "when_flag", shape: "hat", inputs: {}, fields: {}, children: {}, next: null },
        },
      ],
    },
  },
};
const PROJECT_INDEX = JSON.stringify([{ id: PROJ_ID, name: "Audit Project", updatedAt: Date.now(), createdAt: Date.now(), objectCount: 0 }]);

const PUB_ID = "pub_audit_smoke";
const PUBLISHED_GAME = {
  id: PUB_ID,
  title: "Audit Game",
  description: "audit",
  authorId: "u_audit",
  authorName: "Audit Tester",
  templateOrigin: "",
  objectCount: 1,
  publishedAt: Date.now(),
  playCount: 0,
  likes: 0,
  doc: {
    version: 2,
    project: { id: PUB_ID, name: "Audit Game", ownerId: "u_audit", createdAt: Date.now(), updatedAt: Date.now() },
    stage: { width: 960, height: 540, background: "#101426" },
    objects: [],
    variables: { score: 0, health: 3 },
    decorations: {},
    settings: { scriptMode: "rules" },
  },
};

// ── route list ─────────────────────────────────────────────
const ROUTES = [
  ["/", "Landing (guest)"],
  ["/login", "Login page", { signedOut: true }],
  ["/signup", "Signup page", { signedOut: true }],
  ["/templates", "Templates"],
  ["/dashboard", "Dashboard (admin)"],
  ["/settings", "Settings (admin)"],
  ["/learn", "Lessons index"],
  ["/learn/html-structure", "Lesson detail"],
  ["/learn/css-colours-fonts-spacing", "Lesson quizzes"],
  ["/gallery", "Gallery"],
  ["/gallery/audit-missing", "Gallery — missing game"],
  ["/bliss", "Admin panel (admin)"],
];

// ── main ───────────────────────────────────────────────────
(async () => {
  const chromePath = findChrome();
  console.log(`Route audit — using ${chromePath} · offline mode (Firebase blocked)\n`);

  const browser = await puppeteer.launch({ headless: "new", executablePath: chromePath, args: ["--no-sandbox", "--disable-gpu"] });
  const page = (await browser.pages())[0] ?? await browser.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  // Block Firebase so the app runs fully offline & deterministically
  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const url = req.url();
    if (/(firestore|firebase)\.googleapis\.com|identitytoolkit|googleusercontent/.test(url)) {
      req.abort();
    } else {
      req.continue().catch(() => {});
    }
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const txt = msg.text();
      // resource-load noise we block on purpose (Firebase) or favicon/etc
      if (/net::ERR_(ABORTED|FAILED|TIMED_OUT)/.test(txt) && /firestore|firebase|identitytoolkit/.test(msg.location().url ?? txt)) return;
      consoleErrors.push({ url: page.url(), text: txt.slice(0, 300) });
    }
  });
  page.on("pageerror", (err) => pageErrors.push({ url: page.url(), msg: err.message.slice(0, 300) }));
  page.on("requestfailed", (req) => {
    const url = req.url();
    if (/(firestore|firebase)\.googleapis\.com|identitytoolkit|googleusercontent/.test(url)) return;
    // React Server Component background prefetches (_rsc=) are competitively
    // aborted by navigation all the time — they are not errors.
    if (/_rsc=/.test(url)) return;
    failedRequests.push({ url: url.slice(0, 160), reason: req.failure()?.errorText ?? "?" });
  });

  // seed offline mode data
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.evaluate(({ users, adminEmail, projId, projDoc, projIdx, pubGame }) => {
    localStorage.setItem("bliss.localusers", JSON.stringify(users));
    localStorage.setItem("bliss.localsession", adminEmail);
    localStorage.setItem(`bliss.project.${projId}`, JSON.stringify(projDoc));
    localStorage.setItem("bliss.projects.index", projIdx);
    localStorage.setItem("bliss.gallery", JSON.stringify([pubGame]));
  }, { users: LOCAL_USERS, adminEmail: ADMIN_EMAIL, projId: PROJ_ID, projDoc: PROJECT_DOC, projIdx: PROJECT_INDEX, pubGame: PUBLISHED_GAME });

  const visit = async (path, label) => {
    consoleErrors.length = 0; pageErrors.length = 0; failedRequests.length = 0;
    console.log(`\n▸ ${label}  (${path})`);
    try {
      await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded", timeout: 120000 });
      await new Promise((r) => setTimeout(r, 1200));
    } catch (e) {
      fail(`${path} — navigation: ${e.message}`);
    }
    const errs = consoleErrors.filter((c) => !c.url.includes("/gallery/audit-missing"));
    const pageEs = [...pageErrors];
    const fexs = failedRequests.filter((f) => !/audit-missing/.test(f.url));
    if (errs.length) console.error(`    console errors: ${errs.length}`); for (const e of errs) console.error(`      - ${e.text}`);
    if (pageEs.length) console.error(`    page errors: ${pageEs.length}`); for (const e of pageEs) console.error(`      - ${e.msg}`);
    if (fexs.length) console.error(`    failed requests: ${fexs.length}`); for (const f of fexs) console.error(`      - ${f.reason} ${f.url}`);
    return errs.length + pageEs.length + fexs.length;
  };

  let total = 0;

  // real routes
  for (const [path, label] of ROUTES) total += await visit(path, label);

  // admin panel: click through all tabs
  await page.goto(`${BASE}/bliss`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await new Promise((r) => setTimeout(r, 800));
  console.log("\n▸ Admin panel — click all tabs");
  const tabs = await page.$$("div.border-b.border-line button");
  let tabErrors = 0;
  for (let i = 0; i < tabs.length; i++) {
    await page.$$("div.border-b.border-line button").then((b) => b[i].click()).catch(() => {});
    await new Promise((r) => setTimeout(r, 500));
  }
  consoleErrors.forEach((e) => { console.error(`      - ${e.text}`); });
  tabErrors = consoleErrors.length + pageErrors.length;
  total += tabErrors;

  // editor: wait for the palette to actually render, then probe canvas
  await visit(`/editor/${PROJ_ID}`, "Editor — blocks mode");
  await page.waitForSelector(".scratch-palette", { timeout: 60000 }).catch(() => {});
  await page.waitForSelector(".blk-workspace", { timeout: 60000 }).catch(() => {});
  const editorProbe = await page.evaluate(() => {
    const rows = document.querySelectorAll(".blk-palette-row").length;
    const canvas = !!document.querySelector(".blk-workspace");
    return { rows, canvas };
  });
  console.log(`    editor render probe: ${editorProbe.rows} palette rows, canvas=${editorProbe.canvas}`);
  if (editorProbe.rows === 0 || !editorProbe.canvas) fail("Editor did not render blocks palette/canvas");

  // Costume studio + Sounds tabs (Scratch-style Costumes / Backdrops panel)
  consoleErrors.length = 0; pageErrors.length = 0; failedRequests.length = 0;
  await page.goto(`${BASE}/editor/${PROJ_ID}`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForSelector(".scratch-palette", { timeout: 60000 }).catch(() => {});
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Costumes");
    btn?.click();
  });
  await new Promise((r) => setTimeout(r, 900));
  const studio = await page.evaluate(() => ({
    tab: !!document.querySelector("[data-testid=costume-studio]"),
    thumbs: document.querySelectorAll("[data-testid=costume-thumb]").length,
  }));
  console.log(`    costume studio probe: ${studio.tab ? "rendered" : "MISSING"}, ${studio.thumbs} costume thumb(s)`);
  if (!studio.tab) fail("Costume studio did not render in the Costumes tab");

  await page.evaluate(() => {
    const btn = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Sounds");
    btn?.click();
  });
  await new Promise((r) => setTimeout(r, 700));
  const sounds = await page.evaluate(() => !!document.querySelector("[data-testid=sounds-panel]"));
  console.log(`    sounds panel probe: ${sounds ? "rendered" : "MISSING"}`);
  if (!sounds) fail("Sounds panel did not render in the Sounds tab");
  const studioErrors = consoleErrors.length + pageErrors.length + failedRequests.length;
  if (studioErrors > 0) {
    console.error(`    tab navigation errors: ${studioErrors}`);
    for (const e of consoleErrors) console.error(`      - ${e.text}`);
    for (const e of pageErrors) console.error(`      - ${e.msg}`);
  }
  total += studioErrors;

  // signed-out admin check
  await page.evaluate(() => localStorage.removeItem("bliss.localsession"));
  await visit("/bliss", "Admin panel (guest — should gate)");

  console.log(`\nAUDIT COMPLETE — ${total === 0 ? "no console/page/request errors on any route" : total + " error(s) reported above"}`);
  if (total > 0) process.exitCode = 1;

  try {
    const shots = resolve(process.env.LOCALAPPDATA ?? ".", "Temp", "opencode");
    await page.goto(`${BASE}/bliss`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.screenshot({ path: join(shots, "route-audit.png") });
  } catch {}

  await browser.close();
})();