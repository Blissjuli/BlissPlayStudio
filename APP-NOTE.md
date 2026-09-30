# BlissPlay Studio — Complete App Description (Note / System Prompt)

A self-contained developer note describing the **entire** web application so any agent or human can pick up the codebase and work on it without re-discovering everything.

---

## 1. What This App Is

**BlissPlay Studio** (`blissplay-studio` v0.1.0) is a **Scratch-inspired visual game builder for the web**. Its tagline: *"Build. Play. Learn. Create."* It lets kids (and learners) build tile-based/multi-sprite games visually and, under the hood, it **generates real HTML, CSS and JavaScript** that learners can read and learn from. It is a "teaching tool disguised as a game editor."

The platform is **local-first and works fully offline** with no Firebase configuration. It persists projects and published games to `localStorage` (and to Firestore when Firebase is configured). Firebase is a lazy, optional cloud tier: **Auth** (email/password) + **Firestore** (user profiles, projects, the community `/gallery`).

- Framework: Next.js 15.3 (App Router), React 19.1, TypeScript 5.6, strict mode
- State: Zustand 5 (stores: `editor`, `auth`, `progress`)
- Backend (optional): Firebase 11, served via helpers in `src/lib/firebase.ts`
- Styling: Tailwind CSS 4 + custom CSS tokens in `src/app/globals.css` / `src/app/blocks.css`
- Tests: Vitest 4 + jsdom (`npm test`, 11 files / 117 tests) + real-browser checks via puppeteer-core (dev server required): `scripts/browser-smoke.mjs`, `scripts/route-audit.mjs`, `scripts/admin-overview-check.mjs`, `scripts/cloud-share-check.mjs`
- Scripts: `dev`, `build` (runs theme guard then `next build`), `start`, `typecheck`, `test`, `test:browser`, `check:editor-theme`, `check:codegen`. Vitest config lives in `vitest.config.mjs` (ESM — Vite's native config loader warns on `.ts` ESM-as-CJS).

---

## 2. Routes & Pages (`src/app`)

| Route | File | Purpose |
|---|---|---|
| `/` | `page.tsx` | Marketing/landing page |
| `/login`, `/signup` | `login/page.tsx`, `signup/page.tsx` | Auth pages (Firebase **or** offline local mode) |
| `/dashboard` | `dashboard/page.tsx` | Projects grid, XP, level bar, streak, badges, missions, weekly challenge |
| `/settings` | `settings/page.tsx` | Profile, parental controls, data export |
| `/templates` | `templates/page.tsx` | Starter template gallery |
| `/editor/[projectId]` | `editor/[projectId]/page.tsx` | **The core visual editor** (rules + blocks modes) |
| `/gallery` | `gallery/page.tsx` | Community-published game list (cloud + local merged) |
| `/gallery/[gameId]` | `gallery/[gameId]/page.tsx` | Play a published game |
| `/learn` | `learn/page.tsx` | Course index |
| `/learn/[lessonId]` | `learn/[lessonId]/page.tsx` | 20 lessons, 3 difficulty levels, quizzes |
| `/bliss` | `bliss/page.tsx` | Admin panel (admin-code gate; overview / published / users tabs) |
| Root | `layout.tsx` | Root layout; `editor/[projectId]/loading.tsx` is the skeleton loader |

---

## 3. The Editor — Two Scripting Modes (`project.settings.scriptMode`)

The editor (`src/components/editor/EditorShell.tsx` is the orchestrator) has **two mutually exclusive ways to write game logic**, toggled in the scripts toolbar:

### A. Rules mode (default) — `LogicBuilder.tsx`
Scratch-like **WHEN → DO** rule cards:
- `WHEN <event>` triggers: start, green flag, win, game over, keyboard, click, collisions, timer.
- `DO <action>` list: move/jump, score/health, say/win/gameover, spawn/destroy, sound, wait, restart.
- Actions support **expression slots** (`∑`) where operators (add, sub, mul, div, random, trig, log) plug into numeric fields.
- Drag-and-drop action reordering, conditionals (`if`/`repeat`), block comments (emitted as `//` in generated code).
- Stored as `obj.logic: LogicRule[]`.

### B. Blocks mode (Scratch jigsaw) — `BlockCanvas.tsx` + `BlockPalette.tsx`
- **`BlockPalette.tsx`**: left category strip, **9 categories** (Motion, Looks, Sound, Events, Control, Sensing, Operators, Data, My Blocks), exact Scratch hex colors, blocks draggable via `application/x-bliss-block`.
- **`BlockCanvas.tsx`**: pannable/zoomable dotted canvas; palette drop, stack repositioning, **snap-on-drop onto tails**, **C-block mouth nesting**, reporter/boolean nesting, in-place field editing, live **"Blocks: N"** counter.
- Blocks render as CSS jigsaw shapes (hat/stack/C/reporter/boolean/cap) from `src/app/blocks.css`; shapes/colors are tokens guarded by `scripts/check-editor-theme.mjs`.
- **`BlockStageCanvas.tsx`** renders the stage in blocks mode; **`GameStage.tsx`** in rules mode.
- Execution via **`src/lib/useBlockInterpreter.ts`** (green flag / stop all / threads).

Note: the `/editor/[projectId]` page calls `init()` on mount so a signed-in Firebase session is restored even though the editor renders **no SiteHeader** (so no avatar/sign-out button lives on the editor page).

---

## 4. Data Model (`src/lib/types.ts`, `DOC_VERSION=2`)

```
ProjectDoc {
  id, name, createdAt, updatedAt,
  settings: { scriptMode: "rules" | "blocks", theme?: "light"|"dark" },  // light theme enforced
  variables: { score, health, watchScore, watchHealth, watchCustom, custom: {name→value} },
  decorations (backdrop list, tilemap, walls, coins, goal),
  objects: GameObject[],
  blockScripts: Record<objectId, BlockScriptSet>,  // blocks-mode scripts
}
```

- **`GameObject`** (sprite): `id`, `type` (player/enemy/coin/platform/text/button/shape...), `x, y, size, rotation(deg), layer, visible, costume(s), color, text, width/height, collider/gravity/jump, hidden`.
- **`LogicRule`**: `{ id, enabled, event: ScenarioEvent, actions: ActionDef[], comment? }`.
- **`ActionDef`**: union (move, jump, say, win, gameover, next_costume, play_sound, changeScore, changeHealth, destroySelf, destroyType, spawn, restart, wait, if, repeat, showMessage...).
- **`BlockScriptSet`**: `{ stacks: BlockStack[] }`; **`BlockStack`**: `{ id, root: BlockNode, x, y }`; **`BlockNode`**: `{ id, opcode, shape: "hat"|"stack"|"c"|"reporter"|"boolean"|"cap", inputs, fields, children: { do }, next }`.
- **`BlockDef2`** (registry): `{ opcode, category, shape, label({slot}), slots, fields, isHat, isCap, isC, branches }`.

Security: `src/lib/security.ts` — `sanitizeText()`, `validateProjectDoc()` (max 200 objects). Versioning: `src/lib/migration.ts`.

---

## 5. State Manipulation

### `src/stores/editor.ts` — Zustand
- `doc`, `dirty`, `selection`, `activeLogicObject`, `operatorTarget`, `serializeDay/playStamp`, `dragBlock` (ephemeral — never in doc, never dirty, never in history).
- **`pushHistory()` + `mutate(draft, { history })` + `undo()/redo()`**: 60-deep undo stack. Every user action snapshots once; mutations commit without a second snapshot (drag-state test contract).
- `load()`, `save()`, `addObject()`, `deleteObject()`, `setDirty()`, debounced autosave from `EditorShell`, keyboard shortcuts, mode switching.

### `src/stores/auth.ts` — Firebase auth OR local offline mode
- `user`, `role`, `mode: "firebase" | "offline"`, sign-up/sign-in/sign-out, `claimAdmin`. Offline accounts live in `localStorage` (`bliss.localusers`, salted-sha256).
- **Backend resolution (`backendAvailable()`)** is deliberately **not optimistic**: it demands a real probe result and re-probes once if the first timed out (a single flaky probe used to lock the session into offline mode and break cloud sign-in).
- **Reachability probe** (`src/lib/firebase.ts` `probeReachability()`): `HEAD` + `mode: "no-cors"` against `https://firestore.googleapis.com/v1/projects/<projectId>/databases/(default)/documents`, 5s abort, cached per session. `no-cors` matters: Google's Firestore REST returns **no CORS headers** to browsers, so a normal `fetch` probe always failed and falsely forced offline mode. The JS SDK later talks over a CORS-enabled transport.
- **REST sign-in fallback**: when the probe says offline and the email has **no local account**, `signIn` first attempts a best-effort REST call to `identitytoolkit.googleapis.com/v1/accounts:signInWithPassword` (Auth lives on a different host than Firestore and may still be reachable). On success the user is signed in (`mode: "firebase"`); on an explicit `INVALID_PASSWORD`/`EMAIL_NOT_FOUND` that error is surfaced verbatim; only a genuine network failure falls through to the honest offline message.

### `src/stores/progress.ts` — gamification
- XP, levels, badges, missions (5-step chain in `src/lib/missions.ts`, +20 XP each), lessons progress, streaks, counters.

---

## 6. Core Library (`src/lib`)

| File | Role |
|---|---|
| `codegen.ts` | **Pure `ProjectDoc → HTML + CSS + JS`** (ES5-style). Renders sprites as absolutely-positioned divs, tilemap, HUD (score/health watchers), event listeners (keyboard, click, collision from `<div>` rects), inline audio via Web Audio (10 named sounds), sprite `rotate()`. Shown in `CodeView.tsx`. |
| `catalog.ts` | Legacy/v1 human-readable block catalog + `CATEGORIES` (9 categories, Scratch hexes). |
| `blockCatalog.ts` | Authoritative block-definition registry (`BLOCKDEFS`, `BlockDef2`), `categoryColor()`, `createBlock()`, `blockDef()`, `SlotDef`s. |
| `blockTree.ts` | Pure immutable-ish tree ops: `findBlock`, `addStack`, `attachToTail`, `detachSubtree`, `emptySlot`, `setLiteral`, `setField`, `moveStack`, `chainTail`, `countBlocksInSet`. |
| `blockCompiler.ts` | Bridge: flattens `BlockScriptSet → LogicRule[]` so blocks-mode scripts reuse the rules-mode codegen. |
| `useBlockInterpreter.ts` | Thread-based async executor (`greenFlag`, `stopAll`, `evalReporter`, `evalBoolean`, C-block `forever/repeat/if`, motion, sensing). |
| `defaults.ts` | `createProjectDoc()`, `createObject()`, default styles. |
| `id.ts`, `uid()` | Unique id generator. |
| `courses.ts` | 20 lessons (3 levels) with quizzes. |
| `missions.ts` | XP mission chain. |
| `templates.ts` | 6 starter docs: Blank Canvas, Platformer Starter, Coin Collector, Space Dodge, Pop the Shapes, Top-Down Adventure. |
| `gallery.ts` | Game publishing (`publishGame` → `PublishResult { id, shared, reason?, cloudError? }`), cloud writes include `ownerId` + `visibility: "public"` (rules-compliant: `ownerId == auth.uid`), local mirror first, **cloud + local merged by id (cloud wins)**, like counts, admin purge/tombstone. |
| `projects.ts` | Project index + per-project storage, version snapshots (localStorage). |
| `security.ts` | Sanitizers + doc validation. |
| `firebase.ts` | Lazy Firebase SDK import, reachability probe (HEAD/no-cors), `getFirebase()`/`getDb()`. |
| `admin.ts` | Admin-code validation, user role promotion, Firestore user lists, merged gallery list (cloud + local). |
| `highlight.tsx` | Regex-based syntax highlighter. |
| `runtimeMessages.ts` | Friendly runtime errors + preflight warnings. |

**Community gallery / demos**: the gallery is seeded with **5 real demo games** (one per non-blank template, author "BlissPlay Team", `isSystemDemo: true`, `localOnly` — shipped per-browser via `localStorage`, never written to the shared cloud collection). An admin "purge demos" sets a localStorage tombstone. `currentUid()` in `gallery.ts` reads the auth **store** (dynamic import — no duplicate module-instance issues).

---

## 7. Admin Panel (`/bliss`)

`src/components/admin/AdminPanel.tsx` + `src/lib/admin.ts` — gated by an admin code (`NEXT_PUBLIC_ADMIN_CODE`) via `claimAdmin`. Tabs:
- **Overview**: cumulative totals (users, projects, published games, demos, likes, play-stamps) and system checks (backend ONLINE/OFFLINE, Firestore rules state, storage rules).
- **Published games**: merged cloud + local list with owner, title, like/play counts, and admin actions — **delist (soft-hide)** and **purge demos**.
- **Users tab**: Firestore user list with roles.

---

## 8. Backend (Firebase — optional)

- **Auth** via `src/lib/firebase.ts`; offline fallback so the app runs with zero config.
- **Firestore**: `firestore.rules` — collections `users`, `projects`, `gallery` (published games), `lessons`. Ownership rule for `/gallery` publishes: `signedIn() && request.resource.data.ownerId == request.auth.uid && isValidString(title, 120) && size <= 5242880` — the app writes exactly `ownerId` + `visibility: "public"`, so **no rules change was required** for cloud publishing (the admin-doc rule in `firestore.rules` is present but deliberately **not deployed**).
- **Storage**: `storage.rules` (uploaded sprites/costumes/media).
- Published-game flow: `gallery.ts` → localStorage first, Firestore when online; `/gallery/[gameId]` plays static public docs; `PreviewModal.tsx` runs a **sandboxed** preview.
- Env vars: `.env.example` (Firebase web keys + admin code). `README.md` documents deploy steps.

---

## 9. Gamification & Learning Content

- **`/learn/[lessonId]`**: 20 lessons from `src/lib/courses.ts`, three difficulty levels, quizzes.
- **XP/levels/badges/streaks/counters**: `src/stores/progress.ts`; shown on `/dashboard`. Badges are emoji-based (`BADGES` in `progress.ts`).
- **Parental controls & data export**: `/settings`.

---

## 10. Tests & Verification (11 files, 117 tests, all passing)

| File | Guards |
|---|---|
| `codegen.test.ts` | slugify, HTML/CSS/JS generation, HUD, actions, sounds, comments, costumes, variables, operators, expressions |
| `scratch-block-css.test.ts` | CSS tokens, dot-grid canvas, C-block pseudo-elements |
| `scratch-workspace.test.ts` | sticky notes, zoom toolbar |
| `editor-drag-state.test.ts` | drag-state isolation; one undo step per drop |
| `block-palette-smoke.test.ts` | 9 categories populated, instantiation, counter, new opcodes reachable |
| `block-palette-render.test.tsx` | mounts the REAL `BlockPalette`; every category renders one row per BLOCKDEFS entry |
| `demo-games.test.ts` | demos are local-only (`shared:false`), publishes write rules-compliant entries (ownerId/visibility), merge behavior |
| `progress.test.ts` / `missions.test.ts` / `defaults.test.ts` / `courses.test.ts` | gamification, missions, defaults, course data |

**Browser/script gates** (dev server on :3000 required):
- `npm run test:browser` → `scripts/browser-smoke.mjs`: 9 palettes render real blocks, drag-drop updates the "Blocks: N" counter, green flag moves a sprite.
- `node scripts/route-audit.mjs`: visits **every** route (incl. admin + editor, offline mode with Firebase blocked) and fails on any console/page/request error. Run it after installing/cleaning `.next`.
- `node scripts/admin-overview-check.mjs`: admin-panel UI regression (overview totals, badges, published-games, delist/purge, users tab, access control).
- `node scripts/cloud-share-check.mjs`: **live end-to-end** — signs up a throwaway Firebase account, publishes a game from the editor, asserts the Firestore doc carries `ownerId`+`visibility:public`, confirms a second signed-out browser sees it, confirms guest publishes are local-only, then deletes the doc + auth account (`KEEP=1` skips cleanup).

---

## 11. How to Run

```bash
npm install
npm run dev        # http://localhost:3000 (works fully offline, no Firebase config needed)
npm run typecheck  # tsc --noEmit
npm test           # vitest (11 files)
npm run test:browser  # real-browser smoke — needs `npm run dev` first
npm run build      # theme guard + next build — NOT while the dev server is running
```

> **Important**: `next build` and `next dev` share the `.next` folder. Running `npm run build` while the dev server is live **corrupts the cache** (dynamic routes start returning 500 with `Cannot find module './vendor-chunks/...'` and static assets come back as `text/plain`). If that happens: stop the dev server, delete `.next`, and restart `npm run dev`.

---

## 12. Key Conventions & Constraints

- **DO NOT** edit the working shell components (stage, sprite info bar, sprite list, backdrop strip, nav) casually — keep light theme.
- Blocks palette/canvas must follow the `BlockDef2`/`BlockTree` APIs; new blocks need a catalog entry + interpreter case + (optionally) compiler/codegen case.
- All block shapes/colors come from CSS tokens (guarded by `check-editor-theme.mjs`); keep the smoke + CSS tests green.
- The background reachability probe must stay CORS-safe (`no-cors`) and the auth path must keep the offline REST fallback — cloud accounts must never be soft-locked behind a failing Firestore probe.
- Functional fixes over redesigns; every change must end with `typecheck` clean and tests passing.
- Never log or commit secrets (Firebase admin code, env vars). `.env.local` is git-ignored.