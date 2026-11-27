# Architecture

BlissPlay Studio is a local-first Next.js app. The website builder is the
hackathon golden path; the legacy game editor and Code Lab remain available but
are no longer promoted as the main demo.

```mermaid
flowchart LR
  H["Home /"] --> D["/demo seed route"]
  D --> B["/builder/demo-login?demo=1"]
  B --> LS[("localStorage<br/>WebDoc + theme")]
  B --> C["Canvas + inspector<br/>blocks → live page"]
  B --> CM["codeMap.ts<br/>data-wb-id"]
  CM --> CODE["Code tab<br/>two-way highlighting"]
  B --> DOC["Page Doctor<br/>score + fixes"]
  B --> TH["Theme presets<br/>--wb-* CSS vars"]
  B --> EX["ZIP / Save to Folder / .blissweb"]
  B --> SH["Share<br/>compressed #p= hash"]
  SH --> VIEW["/share read-only viewer"]
  VIEW --> REMIX["Remix → editable copy"]
  B --> CH["Classroom challenge<br/>compressed #c= hash"]
  CH --> CHV["/challenge task sheet + rubric"]
  CHV --> CP["Private builder copy"]
  CP --> BADGE["Badges + printable certificate"]
  B --> SW["Production service worker<br/>app-shell offline cache"]
  SW --> OFF["Offline badge"]
  B -. opt in .-> FB["Firebase Auth + Firestore<br/>NEXT_PUBLIC_CLOUD_ENABLED=1"]
```

## Navigation map

The header is a flex row — brand on the left, one spread primary nav filling the
space between the brand and the right-hand actions (`justify-content:
space-between`). It runs edge-to-edge with a ~1 inch (40px) inset at desktop
widths instead of being trapped in a centred max-width container. It appears
only at ≥1280px; below that the grouped mobile menu is used. Every destination
appears once:

- **Primary nav:** Home · Builder · My Projects · Learn · Code Lab
  (active route gets `aria-current="page"` and a visible underline).
- **Single header CTA:** Live demo → `/demo` (desktop only; in the mobile menu
  below 1280px).
- **Account menu:** Settings · Sign out only — no duplicate project links.
- **Mobile menu:** grouped "Workspace" and "Learn" sections, then Home, the
  demo, and account actions, then language/accessibility controls.
- **Footer:** only destinations *not* in the header — Tools (share, challenge,
  settings), Deep dives (lessons, tour) and Your data (privacy note).

Home CTAs are likewise unique: the hero offers the demo or an in-page jump,
the three steps link to Learn/Builder/Projects, and the closing section has one
action (open the builder).

## Design rules

- **Zero setup:** `/demo` seeds a deterministic `demo-login` project and
  redirects to the builder. No account, no API key and no network request is
  needed for any judged feature.
- **One document:** `WebDoc` (`src/lib/webbuilder/types.ts`) is the source of
  truth. The canvas, inspector, generated code, Doctor, share link, challenge
  and exports all read the same object.
- **Pure transforms:** `code`, `doctor`, `theme`, `share`, `projectFile` and
  `challenge` are deterministic on-device functions. Nothing is uploaded.
- **Deferred chrome:** the first-run tour and `Ctrl+K` palette load during idle
  time (`DeferredUI`) so initial hydration stays short.
- **Cloud is opt-in:** without `NEXT_PUBLIC_CLOUD_ENABLED=1` the Firebase SDK is
  not initialised, so no failed Firestore requests appear in the console.
- **Offline is honest:** the service worker caches the app shell only. Projects
  remain in `localStorage`; the UI says so instead of implying cloud sync.

## Verification hooks

| Script | What it proves |
| --- | --- |
| `npm run build` | Production compilation of every route |
| `npm run test:golden` | Seeded demo → edit → theme → Doctor → export → share → remix at 1440×900 and 360×800 |
| `npm run test:tier1` | Tour, i18n, palette, offline, a11y, challenge, badges, certificate |
| `npm run test:audit` | 14 public routes × 5 widths (360/768/1024/1280/1440): overflow, console errors, failed requests, dead controls, fake copy |
| `npm run test:e2e` | Playwright desktop + mobile golden path against a production build |
