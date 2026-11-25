# 90-second demo script

Run against a production build: `npm run build && npx next start --port 3010`,
then open <http://localhost:3010/>. Every step below is exercised by
`scripts/golden-path.mjs`; the optional tail is in `scripts/tier1-check.mjs`.

| Time | Say / do | Visible proof |
| --- | --- | --- |
| 0:00–0:06 | "This is a real website builder. No sign-up, no keys." Click **Try the live demo**. | `/builder/demo-login?demo=1` opens with a seeded login page. |
| 0:06–0:16 | "Blocks on the left, canvas in the middle, inspector on the right." Click a heading on the canvas. | Block selected; matching HTML lines highlight in the Code tab. |
| 0:16–0:26 | "Change the words once." Edit the selected block's text in the inspector. | Canvas updates immediately. |
| 0:26–0:36 | Hover a line of code. | The corresponding canvas block lights up — two-way link. |
| 0:36–0:45 | "One theme, the whole page." Apply a theme preset. | Every colour updates through `--wb-*` variables. |
| 0:45–0:56 | Open **Page Doctor**. "It found two real accessibility issues." Click **Fix it**. | Score **85 → 100**; issues disappear. |
| 0:56–1:06 | Open **Export**. Download the ZIP. | `login-page-live-demo.zip` lands in Downloads; folder and `.blissweb` options are visible. |
| 1:06–1:20 | Open **Share**. Copy the link, show the QR, open the viewer, then **Remix**. | Read-only `/share#p=…` renders the page; remix creates an editable copy. |
| 1:20–1:30 | "Your page, your data." Show Reset demo and the exported file. | Demo can be reset without touching any user project. |

## Optional 30-second judge extension

1. **Challenge** → copy the `/challenge#c=…` link → open the task sheet and QR.
2. **Start challenge** → private copy with a five-point rubric banner.
3. Reach 100 in Page Doctor → **Badges** → Challenge Pro badge and printable
   certificate unlock from the real score.
4. Press `Ctrl+K` → run "Try the live demo" from the palette.
5. Use the accessibility menu to toggle high contrast and dyslexia-friendly
   type; switch the interface to Spanish and back.

## Recovery cues

- If a modal is open, `Esc` closes it in every case.
- If the browser blocks downloads, the ZIP still appears in the export modal's
  file list; the rehearsal script retries for 10 seconds.
- If the tour appears on a fresh profile, click **Skip** once.
- If a judge asks about accounts: local projects need none. Cloud sync is an
  explicit opt-in flag documented in `KNOWN_LIMITATIONS.md`.
