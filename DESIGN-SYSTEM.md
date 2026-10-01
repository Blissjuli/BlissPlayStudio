# BlissPlay Studio — Design System

Single source of truth for how editorial surfaces, the Scratch-style editor
and marketing pages look and move.

> Editor tokens live in `src/app/globals.css` under the `.editor-scratch`
> boundary. Marketing/site tokens live in the global `@theme` block (same
> file). Block shapes live in `src/app/blocks.css`. The script
> `scripts/check-editor-theme.mjs` enforces that editor components read
> ONLY the `--editor-*` semantic tokens.

---

## 1. Surfaces & background scale

Dark `:root` theme (marketing pages) uses an ink-walk:

| Token | Hex | Use |
|---|---|---|
| `--color-ink` / `ink-2` | `#0c0d14` / `#10111a` | page background / deep wells |
| `--color-panel` / `panel-2` | `#13141f` / `#181926` | cards / elevated panels |
| `--color-line` / `line-2` | `rgba(255,255,255,.06)` / `.1` | hairline borders |
| `--color-fog` | `#8b92a8` | secondary text |
| `--color-snow` | `#e8ecf4` | primary text |

The editor is a light surface (Scratch-flavored) with its own echelon:

| Token | Value | Use |
|---|---|---|
| `--editor-bg` | `#eef1f7` | app chrome behind panels |
| `--editor-bg-elevated` | `#ffffff` | cards, panels, drawers |
| `--editor-bg-sunken` | `#f4f6f6` | scripts / block canvas |
| `--editor-bg-subtle` | `#eceff3` | category strip, hover fills |
| `--editor-bg-inset` | `#e6e9ee` | stage bezel / wells |
| `--editor-bg-hover` / `-active` | `#eaeef5` / `#dde4f0` | hovers / pressed |

## 2. Accent & status

- **One brand accent** — `--editor-accent: #4c97ff` (Scratch blue). Active
  toggles, focus rings, selection, links. One `--editor-accent-hover` shade,
  `--editor-accent-text` for legible on-light copies, `--editor-accent-soft`
  for tinted fills/rings.
- Global marketing accent `--color-accent: #6366f1` (indigo) with
  `--color-accent-2: #818cf8`.
- Status hues: `--editor-accent-ok #0fbd8c` (run), `--editor-warn #b45309`,
  `--editor-danger #e11d48`, `--editor-success #2e9e5b`, `--editor-info #0e7490`.

## 3. Block category palette (8 fixed + My Blocks)

Fixed Scratch-proven hues — never derive from the accent:

| Category | Token | Hex |
|---|---|---|
| Motion | `--scratch-motion` | `#4c97ff` |
| Looks | `--scratch-looks` | `#9966ff` |
| Sound | `--scratch-sound` | `#cf63cf` |
| Events | `--scratch-events` | `#ffbf00` |
| Control | `--scratch-control` | `#ffab19` |
| Sensing | `--scratch-sensing` | `#5cb1d6` |
| Operators | `--scratch-operators` | `#59c059` |
| Data / Variables | `--scratch-data` | `#ff8c1a` |
| My Blocks | `--scratch-myblocks` | `#ff6680` |

Each has a matching `-dark` variant used for block shadow edges. `categoryColor()`
in `src/lib/blockCatalog.ts` returns the exact hex (asserted by
`block-palette-smoke.test.ts`).

## 4. Type scale

Sizes are utility-driven today; tokens document the intent:

| Token | Size | Use |
|---|---|---|
| `--editor-type-xs` | 11px | meta labels, badges, rail hints |
| `--editor-type-sm` | 12px | block labels, table rows |
| `--editor-type-base` | 14px | body copy, inputs |
| `--editor-type-lg` | 18px | panel titles |
| `--editor-type-xl` | 24px | section headers |
| `--editor-type-2xl` | 30px | hero / empty-state headlines |

Marketing uses Tailwind text utilities on the same spirit
(`text-sm` … `text-7xl`). Weights: body 400–500, controls 600, headings 700–900.

## 5. Elevation

| Token | Shadow | Use |
|---|---|---|
| `--editor-shadow-sm` | `0 1px 2px rgba(30,30,46,.06)` | resting cards |
| `--editor-shadow-md` | `0 2px 8px rgba(30,30,46,.10)` | popovers, zoombar |
| `--editor-shadow-lg` | `0 8px 24px rgba(30,30,46,.14)` | drawers, context menus |
| block drop shadow | `0 1px 0 rgba(0,0,0,.28) + 0 1px 3px` | puzzle blocks |

Marketing: `card-hover` lifts `translateY(-2px)` with an accent bloom.

## 6. Spacing scale

| Token | Px | Typical use |
|---|---|---|
| `--editor-space-1` | 4px | icon↔glyph gaps, rail gutters |
| `--editor-space-2` | 8px | control groups, block inner |
| `--editor-space-3` | 12px | list padding, card padding |
| `--editor-space-4` | 16px | panel padding, grid gaps |
| `--editor-space-5` | 24px | section spacing |
| `--editor-space-6` | 32px | page whitespace |

Radii: inputs 8–10px, cards 16px, blocks 7–14px (jigsaw), pills 999px.

## 7. Motion

- `< 200ms` cubic-bezier(0.22,1,0.36,1) for hover/active state changes.
- `pop-in` / `slide-up`: 200–300ms entrance for menus, panels, headlines.
- `floaty`/`anim-float`: ambient hero drift on the landing page only.
- `livePulse`: running / play indicators.
- Block fall (`bpBlockFall`) for the loading screen.
- Keep decorative motion `prefers-reduced-motion`-safe and subtle — no
  fast flashing on primary surfaces.

## 8. Enforcement

`node scripts/check-editor-theme.mjs` (runs in `npm run build`) fails when any
editor component under `src/components/editor` / `src/app/editor` uses a raw
dark-theme utility (`bg-panel`, `text-snow`, `text-accent`, `border-line`, …).
Intentional dark exceptions: `PreviewModal`, `EditorLoading`, and inline
`text-black`/`bg-black` on colored block/sprite surfaces.