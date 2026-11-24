// Page themes. Every theme is a set of CSS variables; generated pages
// reference the variables instead of hard-coded colours, so changing a
// preset restyles the whole page at once.

import type { WebTheme } from "./types";

export const DEFAULT_THEME: WebTheme = {
  background: "#080710",
  surface: "#100d1e",
  panel: "#19152d",
  text: "#f7f5ff",
  muted: "#a6a0c3",
  primary: "#6246f5",
  accent: "#9d7bff",
  border: "#30264f",
  font: "sans",
  radius: 14,
};

export interface ThemePreset {
  id: string;
  name: string;
  theme: WebTheme;
}

export const THEME_PRESETS: ThemePreset[] = [
  { id: "midnight", name: "Midnight", theme: DEFAULT_THEME },
  {
    id: "paper",
    name: "Paper",
    theme: {
      background: "#f7f4ec",
      surface: "#ffffff",
      panel: "#eee8dc",
      text: "#1c1826",
      muted: "#5c5568",
      primary: "#4b2ed1",
      accent: "#8b1e63",
      border: "#d8d0c1",
      font: "serif",
      radius: 10,
    },
  },
  {
    id: "forest",
    name: "Forest",
    theme: {
      background: "#07130f",
      surface: "#0d2018",
      panel: "#153025",
      text: "#f0fff7",
      muted: "#a6c9b7",
      primary: "#1f9d6b",
      accent: "#7ee2b8",
      border: "#285240",
      font: "sans",
      radius: 16,
    },
  },
  {
    id: "sunset",
    name: "Sunset",
    theme: {
      background: "#1b0c16",
      surface: "#2a1224",
      panel: "#3b1a31",
      text: "#fff4f8",
      muted: "#e0b4c9",
      primary: "#e0447c",
      accent: "#ffac45",
      border: "#5a2a45",
      font: "sans",
      radius: 20,
    },
  },
  {
    id: "ocean",
    name: "Ocean",
    theme: {
      background: "#061322",
      surface: "#0b2038",
      panel: "#123152",
      text: "#f1f9ff",
      muted: "#a9c6df",
      primary: "#2486d8",
      accent: "#65e0d0",
      border: "#1d4568",
      font: "sans",
      radius: 12,
    },
  },
];

export function themeFor(doc: { theme?: WebTheme }): WebTheme {
  return sanitizeTheme({ ...DEFAULT_THEME, ...(doc.theme ?? {}) });
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Keep theme values safe even if a file or console injected something odd. */
export function sanitizeTheme(raw: Partial<WebTheme> | undefined): WebTheme {
  const source = { ...DEFAULT_THEME, ...(raw ?? {}) };
  const colour = (value: unknown, fallback: string) =>
    typeof value === "string" && HEX.test(value.trim()) ? value.trim() : fallback;
  return {
    background: colour(source.background, DEFAULT_THEME.background),
    surface: colour(source.surface, DEFAULT_THEME.surface),
    panel: colour(source.panel, DEFAULT_THEME.panel),
    text: colour(source.text, DEFAULT_THEME.text),
    muted: colour(source.muted, DEFAULT_THEME.muted),
    primary: colour(source.primary, DEFAULT_THEME.primary),
    accent: colour(source.accent, DEFAULT_THEME.accent),
    border: colour(source.border, DEFAULT_THEME.border),
    font: source.font === "serif" || source.font === "mono" ? source.font : "sans",
    radius:
      typeof source.radius === "number" && Number.isFinite(source.radius)
        ? Math.min(40, Math.max(0, Math.round(source.radius)))
        : DEFAULT_THEME.radius,
  };
}

/** The tokens that generated CSS uses. */
export const THEME_TOKEN_BY_COLOUR: Record<string, string> = {
  [DEFAULT_THEME.background]: "--wb-bg",
  [DEFAULT_THEME.surface]: "--wb-surface",
  [DEFAULT_THEME.panel]: "--wb-panel",
  [DEFAULT_THEME.text]: "--wb-text",
  [DEFAULT_THEME.muted]: "--wb-muted",
  [DEFAULT_THEME.primary]: "--wb-primary",
  [DEFAULT_THEME.accent]: "--wb-accent",
  [DEFAULT_THEME.border]: "--wb-border",
};

export const FONT_STACKS: Record<WebTheme["font"], string> = {
  sans: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif",
  serif: "Georgia, Cambria, 'Times New Roman', serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
};

export function themeCss(theme: WebTheme): string {
  return `:root {
  --wb-bg: ${theme.background};
  --wb-surface: ${theme.surface};
  --wb-panel: ${theme.panel};
  --wb-text: ${theme.text};
  --wb-muted: ${theme.muted};
  --wb-primary: ${theme.primary};
  --wb-accent: ${theme.accent};
  --wb-border: ${theme.border};
  --wb-radius: ${theme.radius}px;
  color-scheme: ${isLight(theme.background) ? "light" : "dark"};
}
body { background: var(--wb-bg); color: var(--wb-text); font-family: ${FONT_STACKS[theme.font]}; }
a { color: var(--wb-accent); }
.wb-brand { color: var(--wb-text); }`;
}

export function isLight(hex: string): boolean {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return false;
  const value = parseInt(match[1], 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

/** Map a node colour to the theme variable it represents, when known. */
export function themeColour(value: string | undefined): string {
  if (!value) return "";
  return THEME_TOKEN_BY_COLOUR[value.toLowerCase()] ?? value;
}
