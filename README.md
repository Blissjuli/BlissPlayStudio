# BlissPlay Studio 🎮

**Build. Play. Learn. Create.**

> **Hackathon build:** the zero-setup **website builder** is the main demo.
> Start at `/demo` → edit → Page Doctor → export → share → remix in 90 seconds.
> See [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) and
> [`docs/FINAL_REPORT.md`](docs/FINAL_REPORT.md) for the live evidence.

## 📁 Hackathon docs

- [Round 1 status](docs/ROUND1_STATUS.md)
- [Architecture (Mermaid)](docs/ARCHITECTURE.md)
- [90-second demo script](docs/DEMO_SCRIPT.md)
- [Pitch](docs/PITCH.md)
- [Judging checklist](docs/JUDGING_CHECKLIST.md)
- [Known limitations](docs/KNOWN_LIMITATIONS.md)
- [Final PASS / PARTIAL / FAIL report](docs/FINAL_REPORT.md)

A Scratch-inspired visual game builder that teaches **real HTML, CSS and JavaScript**.
Every drag, color change and logic rule generates genuine web code you can read,
understand and export.

> «I built this game myself — and I understand the HTML, CSS and JavaScript behind it.»

---

## ✨ What's inside (Phase 1 — MVP)

| Area | Features |
| --- | --- |
| **Visual Editor** | Component library (HTML/CSS/JS tabs) · drag & drop stage · move/resize/rotate/marquee · snap-to-grid · zoom & pan · layers · multi-select · undo/redo · keyboard shortcuts |
| **Logic Builder** | `WHEN [event] → DO [actions]` rules: key presses, clicks, collisions, timers, spawn/destroy, score & health, if-conditions, repeat loops |
| **Code Generator** | Live HTML / CSS / JS generated from project state — no external API |
| **Code View** | Syntax highlighting, line numbers, search, copy, one-click **export to standalone .html** |
| **Game Runtime** | ▶ Preview in a sandboxed iframe · play/pause/restart/fullscreen · console with beginner-friendly error hints |
| **Learning** | 11 real lessons (beginner → advanced) with quizzes · in-editor tutorial mission chain (+XP per step) |
| **Gamification** | XP, levels, badges, streaks, progress bars |
| **Templates** | Blank · Platformer · Coin Collector · Space Dodge · Shape Popper · Top-Down Adventure |
| **Accounts** | Email/password auth · offline-first local accounts when Firebase isn't configured |
| **Storage** | Local-first autosave (debounced) · optional Firestore sync · local version snapshots |
| **Safety** | Sandboxed game runtime · kids-mode groundwork · parent/guardian controls · strict security rules |

---

## 🏗 Architecture

```
Developer ──▶ GitHub ──▶ Vercel ──▶ BlissPlay Studio
                            │
                         Firebase (optional)
                         ├─ Authentication
                         ├─ Firestore (projects, profiles, XP)
                         ├─ Storage (assets)
                         └─ Security Rules
```

- **Free-first**: without any Firebase keys the entire platform runs in
  OFFLINE MODE — accounts, projects, progress and previews all work from
  browser storage. Zero cost, zero API keys.
- **Modular cloud**: add your Firebase keys later via env vars; SDKs load
  lazily only for users who need them.
- The editor state lives in one serializable document
  (`src/lib/types.ts`); the generator (`src/lib/codegen.ts`) converts it
  into code deterministically on-device.

---

## 🚀 Deploy (GitHub → Vercel)

1. **Push this repo to GitHub**

   ```bash
   git init
   git add .
   git commit -m "BlissPlay Studio MVP"
   # create an empty repo named e.g. blissplay-studio on github.com, then:
   git remote add origin https://github.com/YOUR_USERNAME/blissplay-studio.git
   git push -u origin main
   ```

2. **Import on Vercel** — go to [vercel.com/new](https://vercel.com/new),
   import the repo and set:

   - **Project Name:** `blissplatform` *(lowercase — gives you*
     `https://blissplatform.vercel.app`*)* — if that subdomain is taken,
     Vercel will offer alternatives like `blissplatform-xyz.vercel.app`.
   - Framework preset: **Next.js** (auto-detected)
   - Build command / output: leave defaults

3. Every push to `main` now deploys automatically. Pull requests get
   preview URLs.
4. **No environment variables are needed.** The website-builder demo, local
   projects, exports, share links, challenges, badges and offline shell all work
   on a free Vercel deployment with an empty env. Firebase is strictly optional.

### Optional: connect Firebase

Copy `.env.example` → `.env.local`, fill in your Firebase web-app keys
(Firebase Console → Project settings → Your apps → SDK setup), then add
the same variables in Vercel → Settings → Environment Variables.

```
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

Then publish the security rules:

- Firebase Console → **Firestore Database → Rules** → paste contents of [`firestore.rules`](./firestore.rules) → Publish
- Firebase Console → **Storage → Rules** → paste contents of [`storage.rules`](./storage.rules) → Publish
- Enable **Email/Password** sign-in under Authentication → Sign-in method

Without these env vars the app simply stays in Offline Mode — nothing breaks.

---

## 🧑‍💻 Develop locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # strict TypeScript check
npm test           # Vitest unit + jsdom render tests
npm run build      # production build (what Vercel runs)
```

For a public demo or dev tunnel, prefer the production server so HMR chunk URLs
cannot go stale:

```bash
npm run build
npm run start -- --port 3000   # http://localhost:3000
```

If you see `Runtime ChunkLoadError` / `...turbopack-hmr_js.js failed` in a
tunnelled browser, an old `next dev` process is still attached to the tunnel.
Stop it, clear the build cache, then restart on the same port:

```bash
# Stop the process listening on port 3000 first.
rm -rf .next
npm run build
npm run start -- --port 3000
```

Then hard-refresh the browser once. The small "Next.js 15.5.23 (outdated)"
dev badge is informational; the chunk error is the stale-server symptom.

Real-browser smoke test (needs the dev server running on port 3000):

```bash
npm run dev
npm run test:browser   # scripts/browser-smoke.mjs — headless Edge/Chrome:
                       # 9 category palettes render, drag-drop, green flag runs
# Full-route error audit (visits every page incl. admin panel, offline mode):
node scripts/route-audit.mjs
```

Requires Node 18.18+ (built with Node 24).

---

## 🗂 Project structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── page.tsx            # Landing page
│   ├── login/ signup/      # Auth
│   ├── dashboard/          # Projects, XP, badges, challenges
│   ├── templates/          # Starter template gallery
│   ├── learn/[lessonId]/   # Courses + quizzes
│   ├── settings/           # Profile, parent controls, data export
│   └── editor/[projectId]/ # THE EDITOR
├── components/
│   ├── editor/             # Toolbar, Library, Stage, Inspector,
│   │                       # LogicBuilder, CodeView, Console, Preview
│   ├── dashboard/ site/ ui/
├── lib/
│   ├── types.ts            # Internal project model
│   ├── codegen.ts          # State → HTML/CSS/JS (pure functions)
│   ├── templates.ts        # Playable starter games
│   ├── courses.ts missions.ts catalog.ts
│   ├── projects.ts         # Local-first storage + cloud sync
│   ├── runtimeMessages.ts  # Friendly error translation
│   └── firebase.ts         # Lazy, optional cloud bootstrap
└── stores/                 # Zustand stores (editor/auth/progress)
firestore.rules             # Paste into Firebase Console
storage.rules               # Paste into Firebase Console
```

---

## 🔐 Security model

- User-generated games run inside `<iframe sandbox="allow-scripts">` —
  they cannot access Firebase credentials, cookies, other users' data or
  any platform functionality.
- Firestore/Storage rules deny everything by default; users can only
  touch their own profile, projects and asset folder; XP can never decrease.
- No personal data collection beyond account email; analytics are local
  product counters only (privacy-conscious by design).

## 🗺 Roadmap

| Phase | Scope |
| --- | --- |
| ✅ **1 — MVP** | This repository |
| **2 — Education** | Full course tracks, weekly challenges, teacher dashboards |
| **3 — Publishing** | Public game pages, profiles, safe discovery, classrooms |
| **4 — Monetization** | BlissPlay Pro, family/school plans (real payments only when ready) |
| **5 — Community** | Marketplace, creators, moderation tooling |
| **6 — Mobile** | PWA-first mobile experience (web remains primary) |

---

Made with 💜 for future developers.
