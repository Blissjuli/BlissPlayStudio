# Round 1 status

| Round | Commit | Scope | Result |
| --- | --- | --- | --- |
| 0 — Baseline | `541d4ac` | Verify existing app before changes: `tsc`, 204 tests, build | ✅ PASS |
| 1 — Golden path | `1db2784` | Theme, codeMap, Doctor, `/demo`, share/QR, ZIP/folder/export, two-way highlighting, Firebase opt-in, fonts/favicon | ✅ PASS |
| 2 — Tier 1/2 | `b61f8c6` | `/challenge`, PWA/offline, badges/certificate, a11y menu, `Ctrl+K`, tour, i18n, privacy note, error/loading UI | ✅ PASS |
| 3 — Judge hardening | `eb910f7` | Responsive header, no overflow at 360/768, 44px mobile targets, contrast/heading fixes, deferred chrome, judge audit script, Lighthouse 90+ | ✅ PASS |
| 4 — Navigation polish | `6a23a39` | Three-zone header, active nav state, one CTA, deduped account/footer/home links, 5-width audit (360→1440), timer-free code showcase | ✅ PASS |
| 5 — Spread navbar | current `HEAD` | Full-width flex nav with `space-between`, no centred cluster, zero overflow at all 5 widths | ✅ PASS |

## Evidence collected after round 3

- `npx tsc --noEmit` — PASS
- `npx vitest run --maxWorkers=2` — PASS, 18 files / 204 tests
- `npm run build` — PASS
- `PORT=3010 node scripts/golden-path.mjs` — PASS at 1440×900 and 360×800
- `PORT=3010 node scripts/tier1-check.mjs` — PASS, 16 checks including zero console errors
- `npm run test:e2e` — PASS, 2/2 Playwright tests
- `PORT=3010 node scripts/judge-audit.mjs` — PASS, 0 failures across 14 routes × 5 widths (360/768/1024/1280/1440)
- Lighthouse desktop preset: Home **100 / 100 / 100**, Builder **100 / 100 / 100**
- Lighthouse mobile emulation: reached 90 / 100 / 100 on a quiet machine;
  varies with shared-CPU load (see `FINAL_REPORT.md`).

## What changed in the product

The demo now goes from a zero-setup seeded page to a real exported website in
under 90 seconds. Page Doctor, two-way code highlighting, theme presets, ZIP
and folder export, read-only share links with QR, and serverless classroom
challenges are all live. Accessibility tooling, a first-run tour, a command
palette, Spanish/English chrome, offline shell caching and locally derived
badges/certificate are layered on without breaking the golden path.

See `FINAL_REPORT.md` for the complete PASS/PARTIAL/FAIL breakdown and
`KNOWN_LIMITATIONS.md` for what was intentionally left out.
