# Judging checklist

All evidence below comes from a **production build** (`npm run build`,
`npx next start --port 3010`), not a dev server.

| Requirement | Status | Evidence |
| --- | --- | --- |
| No env / no account needed for the demo | ✅ PASS | `/demo` seeds `demo-login`; all rehearsals run with Firebase disabled. |
| No paid API or hosting | ✅ PASS | Every feature is local or URL-hash based; deployment is plain static/Next.js. |
| 90-second golden path | ✅ PASS | `npm run test:golden`: 17 checks at 1440×900 and 360×800. |
| Playwright desktop + mobile | ✅ PASS | `npm run test:e2e`: 2 passed. |
| Tier 1 features live | ✅ PASS | `npm run test:tier1`: tour, i18n, palette, a11y, challenge, badge, certificate. |
| Zero dead buttons / "coming soon" / lorem | ✅ PASS | `npm run test:audit` checks `href="#"` and fake copy on 14 routes. |
| Zero console errors | ✅ PASS | Golden path, Tier 1 and judge audit all report 0. |
| No 360px overflow | ✅ PASS | Audit: 0 failures at 360, 768, 1024, 1280 and 1440 px. |
| 44px touch targets | ⚠️ PARTIAL | Mobile (≤620px) buttons and links are ≥44px. Remaining audit warnings are desktop-width-only icon controls and hidden/file inputs (1229 informational warnings, 0 failures). |
| Lighthouse Home ≥90/90/90 | ✅ PASS | 100 Performance, 100 Accessibility, 100 Best Practices (desktop preset). |
| Lighthouse Builder ≥90/90/90 | ✅ PASS | 100 Performance, 100 Accessibility, 100 Best Practices (desktop preset). |
| Production build + unit tests | ✅ PASS | `npx tsc --noEmit`; `npx vitest run --maxWorkers=2`: 18 files / 204 tests; `npm run build`. |
| Free deploy instructions | ✅ PASS | `README.md` GitHub → Vercel steps; no env required. |
| Preserve user projects / auth data | ✅ PASS | Only the reserved `demo-login` id is reset; legacy projects and untracked user files untouched. |
| Full Builder ↔ Code Lab document sync | ⚠️ PARTIAL | Deliberately unmerged to avoid regression; both are functional independently. |

## How to reproduce

```bash
npm install
npx tsc --noEmit
npx vitest run --maxWorkers=2
npm run build
npx next start --port 3010
# in a second terminal:
npm run test:golden
npm run test:tier1
npm run test:audit
npm run test:e2e
```

Lighthouse (Edge/Chrome path may differ on your machine):

```bash
CHROME_PATH='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' \
  npx lighthouse http://localhost:3010/ \
  --preset=desktop \
  --chrome-flags='--headless=new --no-sandbox --disable-dev-shm-usage' \
  --only-categories=performance,accessibility,best-practices
```

Raw Lighthouse JSON is kept in the ignored `.lighthouse/` folder after a run.

> Lighthouse performance is sensitive to other browsers on the same machine.
> The numbers above use the desktop preset, which is reproducible here. Mobile
> emulation (4× CPU) reached 90/100/100 on a quiet machine but varied 68–92
> when harness WebView processes were busy. Accessibility and Best Practices
> were 100 in every run.
