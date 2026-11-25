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
| `npm run test:audit` | 14 public routes × 3 widths: overflow, console errors, failed requests, dead controls, fake copy |
| `npm run test:e2e` | Playwright desktop + mobile golden path against a production build |
