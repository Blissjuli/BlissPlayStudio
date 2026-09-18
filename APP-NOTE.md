# BlissPlay Studio — Complete App Description (Note / System Prompt)

A self-contained developer note describing the **entire** web application so any agent or human can pick up the codebase and work on it without re-discovering everything.

---

## 1. What This App Is

**BlissPlay Studio** (`blissplay-studio` v0.1.0) is a **Scratch-inspired visual game builder for the web**. Its tagline: *"Build. Play. Learn. Create."* It lets kids (and learners) build tile-based/multi-sprite games visually and, under the hood, it **generates real HTML, CSS and JavaScript** that learners can read and learn from. It is a "teaching tool disguised as a game editor."

The platform is **local-first and works fully offline** with no Firebase configuration. It persists projects to `localStorage` (and to Firestore when Firebase is configured).

- Framework: Next.js 15.3 (App Router), React 19.1, TypeScript 5.6
- State: Zustand 5
- Backend (optional): Firebase 11 (Auth, Firestore, Storage), served via helpers in `src/lib/firebase.ts`
- Styling: Tailwind CSS 4 + custom CSS tokens in `src/app/globals.css` / `src/app/blocks.css`
- Tests: Vitest 4 + jsdom (`npm run test`) + real-browser smoke via puppeteer-core (`npm run test:browser`, needs dev server running)
- Scripts: `dev`, `build` (runs theme guard then `next build`), `start`, `typecheck`, `test`, `test:browser`, `check:editor-theme`, `check:codegen`

---

## 2. Routes & Pages (`src/app`)

| Route | File | Purpose |
|---|---|---|
| `/` | `page.tsx` | Marketing/landing page |
| `/login`, `/signup` | `login/page.tsx`, `signup/page.tsx` | Auth pages (Firebase or offline local mode) |
| `/dashboard` | `dashboard/page.tsx` | Projects grid, XP, badges, missions, challenges |
| `/settings` | `settings/page.tsx` | Profile, parental controls, data export |
| `/templates` | `templates/page.tsx` | Starter template gallery |
| `/editor/[projectId]` | `editor/[projectId]/page.tsx` | **The core visual editor** |
| `/gallery` | `gallery/page.tsx` | Community-published game list |
| `/gallery/[gameId]` | `gallery/[gameId]/page.tsx` | Play a published game |
| `/learn` | `learn/page.tsx` | Course index |
| `/learn/[lessonId]` | `learn/[lessonId]/page.tsx` | 20 lessons, 3 difficulty levels, quizzes |
| `/bliss` | `bliss/page.tsx` | Admin panel (admin code gate) |
| Root | `layout.tsx` | Root layout; `editor/[projectId]/loading.tsx` is the skeleton loader |

---

## 3. The Editor — Two Scripting Modes (`scriptMode`)

The editor (`src/components/editor/EditorShell.tsx`, the orchestrator) has **two mutually exclusive ways to write game logic**, toggled in the scripts toolbar:

### A. Rules mode (default) — `LogicBuilder.tsx` (~1497 lines)
Scratch-like **WHEN → DO** rule cards:
- `WHEN <event>` triggers: start, green flag, win, game over, keyboard, etc.
- `DO <action>` list: move/jump, score/health, say/win/gameover, spawn/destroy, sound, wait, restart
- Actions support **expression slots** (`∑`) where operators (add, sub, mul, div, random, trig, log) plug into numeric fields
- Drag-and-drop reordering of actions, conditionals (`if`/`repeat`), block comments (emitted as `//` in generated code)
- Stored as `obj.logic: LogicRule[]` in the project doc

### B. Blocks mode (Scratch jigsaw) — `BlockCanvas.tsx` + `BlockPalette.tsx`
Full Scratch-style editor:
- **`BlockPalette.tsx`** (387 lines): left panel, vertical category strip with **9 categories** (Motion, Looks, Sound, Events, Control, Sensing, Operators, Data, My Blocks), each with exact Scratch hex colors. Blocks are draggable (`application/x-bliss-block` dataTransfer). Uses `BLOCKDEFS` from `src/lib/blockCatalog.ts`.
- **`BlockCanvas.tsx`** (~708 lines): pannable/zoomable dotted canvas where block stacks live. Supports palette drag-and-drop, stack repositioning, **snap-on-drop onto stack tails**, **C-block mouth nesting**, reporter/boolean nesting into sockets, in-place field editing, and a live **"Blocks: N"** counter. Stored as `doc.blockScripts[objectId]: BlockScriptSet`.
- Blocks render as CSS jigsaw shapes (hat/stack/C/reporter/boolean/cap) from `src/app/blocks.css`.
- **`BlockStageCanvas.tsx`** renders the stage in blocks mode; **`GameStage.tsx`** renders it in rules mode.
- Execution via **`src/lib/useBlockInterpreter.ts`** (green flag / stop all / threads).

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
- **`ActionDef`**: union of action types (move, jump, say, win, gameover, next_costume, play_sound, changeScore, changeHealth, destroySelf, destroyType, spawn, restart, wait, if, repeat, showMessage...).
- **`BlockScriptSet`**: `{ stacks: BlockStack[] }`; **`BlockStack`**: `{ id, root: BlockNode, x, y }`; **`BlockNode`**: `{ id, opcode, shape: "hat"|"stack"|"c"|"reporter"|"boolean"|"cap", inputs: Record<name, InputSlotValue>, fields, children: { do: BlockNode[] }, next: BlockNode|null }`.
- **`BlockDef2`** (registry entry): `{ opcode, category, shape, label (with {slot} placeholders), slots: Record<name, SlotDef>, fields, isHat, isCap, isC, branches }`.

Security: `src/lib/security.ts` — `sanitizeText()`, `validateProjectDoc()` (max 200 objects). Versioning: `src/lib/migration.ts` migrates old docs to `DOC_VERSION`.

---

## 5. State Manipulation

### `src/stores/editor.ts` — Zustand
- `doc`, `dirty`, `selection`, `activeLogicObject`, `operatorTarget`, `serializeDay/playStamp`, `dragBlock` (ephemeral — never in doc, never dirty, never in history).
- **`pushHistory()` + `mutate(draft, { history })` + `undo()/redo()`**: 60-deep undo stack. Every user action snapshots once, mutations commit without a second snapshot (see the drag-state test contract).
- `load()`, `save()`, `addObject()`, `deleteObject()`, `setDirty()`, autosave wiring done by `EditorShell` (debounced), keyboard shortcuts, mode switching.

### `src/stores/auth.ts` — Firebase auth OR local offline mode
- `user`, `role`, sign-in/sign-up/sign-out (Firebase when configured, otherwise simulated local user), persisted under known localStorage keys.
- **Backend resolution for auth (`backendAvailable()`)** is NOT optimistic: it always demands a real probe result and re-probes once if the first attempt timed out. A single timed-out reachability probe (slow dev machine, busy CPU) used to lock the whole session into silent offline mode — making cloud accounts impossible to sign in to and showing a confusing "no account in this browser" error. The probe timeout in `src/lib/firebase.ts` is 5s (measured ~1.5s on dev), with the double-check as belt-and-braces.
- Offline no-account error explicitly explains that offline accounts live only in that browser.

### `src/stores/progress.ts` — gamification
- XP, levels, badges, missions (5-step chain in `src/lib/missions.ts`, +20 XP each), lessons progress, streaks, counters.

---

## 6. Core Library (`src/lib`)

| File | Role |
|---|---|
| `codegen.ts` | **Pure `ProjectDoc → HTML + CSS + JS`** (ES5-style). Renders sprites as absolutely-positioned divs, tilemap, HUD (score/health watchers), event listeners (keyboard, click, collision from `<div>` rects), inline audio via Web Audio (10 named sounds), sprite `transform: rotate()` from `rotation`. Output shown in `CodeView.tsx`. |
| `catalog.ts` | Legacy/v1 human-readable block catalog + `CATEGORIES` (9 categories, exact Scratch hexes via CSS vars). |
| `blockCatalog.ts` | The authoritative **block definition registry** (`BLOCKDEFS`, `BlockDef2`), `categoryColor()`, `createBlock()`, `blockDef()`, `SlotDef`s. |
| `blockTree.ts` | Pure immutable-ish tree ops: `findBlock`, `addStack`, `attachToTail`, `detachSubtree`, `emptySlot`, `setLiteral`, `setField`, `moveStack`, `chainTail`, `countBlocksInSet`. |
| `blockCompiler.ts` | Bridge: flattens `BlockScriptSet` → `LogicRule[]` so blocks-mode scripts reuse the rules-mode engine/codegen. |
| `useBlockInterpreter.ts` | Thread-based async executor (`greenFlag`, `stopAll`, `evalReporter`, `evalBoolean`, C-block `forever/repeat/if`, motion via `rotation`, sensing reporters). |
| `defaults.ts` | `createProjectDoc()`, `createObject()`, default styles/token values. |
| `id.ts`, `uid()` | Unique id generator. |
| `courses.ts` | 20 lessons (3 levels) with quizzes and code examples. |
| `missions.ts` | XP mission chain. |
| `templates.ts` | "Blank" + "Coin Jump" platformer template projects. |
| `gallery.ts` | Game publishing: `pub_<id>` docs; localStorage (max 100) + Firestore `games` collection; like counts. |
| `projects.ts` | Project index + per-project storage, version snapshots (localStorage). |
| `security.ts` | Sanitizers + doc validation. |
| `firebase.ts` | Lazy Firebase SDK import, offline detection. |
| `admin.ts` | Admin-code validation, user promotion, Firestore user listing. |
| `highlight.tsx` | Regex-based syntax highlighter for code view. |
| `runtimeMessages.ts` | Friendly runtime errors + preflight warnings. |

---

## 7. Backend (Firebase — optional)

- **Auth** via `src/lib/firebase.ts`; offline fallback so the app runs with zero config.
- **Firestore**: `firestore.rules` (128 lines) defines collections for `users`, `projects`, `games` (published), `lessons`; ownership rules (owner writes, public reads), admin role checks.
- **Storage**: `storage.rules` (51 lines) for uploaded sprites/costumes/media.
- Published games flow: `gallery.ts` → localStorage first, Firestore when online; `gallery/[gameId]` plays static public docs; `CodeView.tsx` shows generated code; `PreviewModal.tsx` runs a **sandboxed** preview (iframe with sanitization).
- Env vars: `.env.example` (Firebase keys + admin code). `README.md` documents deploy steps (firebase config, rules deploy).

---

## 8. Legacy Vanilla-JS Editor (reference)

There is a **standalone legacy editor** written in plain JS that the modern React editor supersedes:
- `block-editor/` — index.html + `js/` (state, app, blockDefs, blocks, palette, snap, scriptingArea, interpreter, stage, sprites, variables, events), `css/` (variables/layout/navbar/palette/blocks/scripting/stage).
- `public/block-editor/` — deployed copy (kept in sync).
- The React `blockCatalog.ts` + `useBlockInterpreter.ts` + `BlockStageCanvas.tsx` were **ported from** `blockDefs.js`/`interpreter.js`/`stage.js`. The legacy palette-empty bug (CSS grid sizing) was fixed in both copies; the React system now matches and adds a Blocks counter, snapping, C-mouth nesting.

---

## 9. Gamification & Learning Content

- **`/learn/[lessonId]`**: 20 lessons from `src/lib/courses.ts`, three difficulty levels, quiz questions with answer checking, embedded code examples.
- **XP/levels/badges/streaks/counters**: `src/stores/progress.ts` + tests; shown on `/dashboard`.
- **Missions**: `src/lib/missions.ts`, 5-step chain, +20 XP each.
- **Parental controls & data export**: `/settings`.

---

## 10. Tests (`src/__tests__`, 10 files, all passing)

| File | Guards |
|---|---|
| `codegen.test.ts` | Most comprehensive: slugify, HTML/CSS/JS generation, HUD, actions, sounds, comments, costumes, variables, operators, expressions |
| `scratch-block-css.test.ts` | CSS regression: Scratch hex tokens, dot-grid canvas, C-block pseudo-elements |
| `scratch-workspace.test.ts` | CSS: sticky notes, zoom toolbar |
| `editor-drag-state.test.ts` | Drag state isolation from doc/dirty/history; one undo step per drop |
| `block-palette-smoke.test.ts` | All 9 categories populated in BLOCKDEFS, block instantiation, counter 0→1, new opcodes reachable |
| `block-palette-render.test.tsx` | Mounts the REAL `BlockPalette` in blocks mode; every category tab renders one draggable row per BLOCKDEFS entry, no empty placeholder |
| `progress.test.ts` | Gamification units |
| `missions.test.ts` | Mission chain |
| `defaults.test.ts` | Defaults/serialization |
| `courses.test.ts` | Course/lesson data |

Commands: `npm run typecheck`; `npm test` (`vitest run --no-file-parallelism`); `npm run test:browser` runs `scripts/browser-smoke.mjs` against a running dev server — headless Edge/Chrome asserts all 9 category palettes render real blocks, a drag-drop moves the "Blocks: N" counter 2→3, and the green flag moves the sprite 50px on the stage. jsdom cannot see runtime-only palette failures, so the browser smoke test is the final gate for the empty-palette regression. Build-time: `scripts/check-editor-theme.mjs` enforces design tokens; `check:codegen` compiles codegen and validates generated JS.

---

## 11. How to Run

```bash
npm install
npm run dev        # http://localhost:3000 (works fully offline, no Firebase config needed)
npm run typecheck  # tsc --noEmit
npm test           # vitest (10 files)
npm run test:browser  # real-browser smoke — needs `npm run dev` running first
npm run build      # theme guard + next build
```

---

## 12. Key Conventions & Constraints

- **DO NOT** edit the working shell components (stage, sprite info bar, sprite list, backdrop strip, nav) casually — keep light theme.
- Blocks palette/canvas must follow the `BlockDef2`/`BlockTree` APIs; new blocks need a catalog entry + interpreter case + (optionally) compiler/codegen case.
- All block shapes/colors come from CSS in `src/app/blocks.css` + tokens in `globals.css`; the smoke + CSS tests are the guards — keep them green.
- Functional fixes over redesigns; every change must end with `typecheck` clean and tests passing.
- Never log or commit secrets (Firebase admin code, env vars).