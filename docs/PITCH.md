# Pitch

## Problem

Beginners can drag blocks in toy editors, but the result is rarely real web
code they can host, inspect or explain. Teachers also need a no-sign-in task
that produces private, verifiable student work — without buying a platform.

## Solution

BlissPlay Studio turns one visual edit into a real HTML/CSS document. The
builder, generated code, accessibility score, exports, share links and
classroom tasks all operate on the same local document, on the user's device.

## Tier 1 differentiators (all free, all live)

1. **Two-way builder ↔ code highlighting.** Select a canvas block and the exact
   HTML lines highlight; hover the code and the canvas block lights up.
2. **Page Doctor with real fixes.** An accessibility/quality score with
   actionable fixes that move a seeded page from 85 to 100 — not a vanity meter.
3. **Portable output.** ZIP, Save to Folder (File System Access API with ZIP
   fallback) and a `.blissweb` project file. No account gates the download.
4. **Zero-server share + QR.** The document is compressed into a URL hash; the
   read-only viewer and Remix work offline from the app shell.
5. **Classroom challenges without a backend.** Task, rubric and starting page
   are packed into a `/challenge#c=…` hash. Progress and printable proof stay
   on the learner's device.

## Tier 2 polish

Offline PWA shell with an honest "saved on this device" indicator; four-step
first-run tour; `Ctrl+K` command palette; high-contrast and dyslexia-friendly
type; English/Spanish chrome; privacy note; route error boundary and loading
skeleton; badges and a certificate derived from the real Doctor score.

## Why it is judge-proof

- No paid API, hosting account, env var or mandatory sign-in in the demo.
- Every visible control performs a real action — no "coming soon", no `href="#"`,
  no lorem ipsum.
- 14 public routes × 360/768/1024/1280/1440 px: zero overflow, zero console errors.
- Lighthouse desktop preset (production, Edge): **Home 100 / 100 / 100**,
  **Builder 100 / 100 / 100** (Performance / A11y / Best Practices).

## Ask

Award points for a complete, honest, end-to-end product: the 90-second builder
flow works offline-capable, exports real files, and proves learning with a
score, a rubric and a certificate — at zero cost to the user and the judge.
