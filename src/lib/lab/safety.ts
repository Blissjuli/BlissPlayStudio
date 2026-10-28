// ─────────────────────────────────────────────────────────────
// Code Lab safety helpers.
//
// Everything a child types is treated as untrusted. HTML text is
// escaped, CSS values cannot close a rule, JS strings are encoded
// with JSON.stringify, images must be local data URLs, and every
// collection has a hard cap so a project can never freeze the tab.
// ─────────────────────────────────────────────────────────────

export const MAX_BLOCKS = 150;
export const MAX_DEPTH = 10;
export const MAX_LOOP = 50;
export const MAX_WAIT_MS = 10_000;
export const MAX_TEXT = 600;
export const MAX_LONG_TEXT = 1_400;
export const MAX_IMAGE_CHARS = 3_000_000; // ≈2.25 MB binary, local-only

const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

export function stripControl(value: string): string {
  return String(value ?? "").replace(CONTROL, "");
}

export function escapeHtml(value: string): string {
  return stripControl(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Alias kept explicit at call sites that build attributes. */
export const escapeAttr = escapeHtml;

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function safeNumber(value: string | number, fallback: number, min: number, max: number): number {
  const n = typeof value === "number" ? value : Number.parseFloat(value);
  if (!Number.isFinite(n)) return fallback;
  return clamp(n, min, max);
}

export function safeUrl(value: string): string {
  const raw = stripControl(value).trim();
  if (!raw) return "#";
  if (/^(https?:\/\/|mailto:|#)/i.test(raw) && !/[\s"<>]/.test(raw)) return raw;
  return "#";
}

export function safeImageSrc(value: string): string {
  const raw = stripControl(value).trim();
  if (!raw) return "";
  if (!/^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(raw)) return "";
  if (raw.length > MAX_IMAGE_CHARS) return "";
  return raw;
}

export function safeFilename(value: string): string {
  return stripControl(value)
    .replace(/[^a-zA-Z0-9._ -]/g, "_")
    .replace(/_{2,}/g, "_")
    .trim()
    .slice(0, 80) || "picture";
}

const NAMED_COLORS = new Set([
  "black", "white", "red", "blue", "green", "orange", "purple", "pink",
  "yellow", "teal", "navy", "gray", "grey", "transparent", "currentcolor",
]);

/** Accepts the colour formats the colour picker and parsers can emit. */
export function safeCssColor(value: string): string {
  const raw = stripControl(value).trim().toLowerCase();
  if (/^#[0-9a-f]{3,8}$/.test(raw)) return raw;
  if (/^rgba?\(\s*[\d.]+%?\s*,\s*[\d.]+%?\s*,\s*[\d.]+%?\s*(,\s*[\d.]+%?\s*)?\)$/.test(raw)) return raw;
  if (/^hsla?\(\s*[\d.]+(deg)?\s*,\s*[\d.]+%\s*,\s*[\d.]+%\s*(,\s*[\d.]+%?\s*)?\)$/.test(raw)) return raw;
  if (NAMED_COLORS.has(raw)) return raw;
  return "#ff8c1a";
}

/** Remove characters that could break out of a CSS declaration. */
export function safeCssValue(value: string, max = 120): string {
  return stripControl(value)
    .replace(/[{};]/g, "")
    .replace(/\/\*|\*\//g, "")
    .replace(/<\/style/gi, "<\\/style")
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, max);
}

export function safeCssName(value: string): string {
  const raw = stripControl(value).trim().toLowerCase().replace(/\s+/g, "-");
  if (/^--[a-z0-9-]+$/.test(raw)) return raw;
  return "--" + (raw.replace(/^--/, "").replace(/[^a-z0-9-]/g, "") || "color");
}

export function safeIdent(value: string, fallback = "myVariable"): string {
  const raw = stripControl(value).trim();
  if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(raw)) return raw;
  const cleaned = raw.replace(/[^A-Za-z0-9_$]/g, "");
  if (!cleaned) return fallback;
  return /^[A-Za-z_$]/.test(cleaned) ? cleaned : "_" + cleaned;
}

export function safeClassName(value: string, fallback = "active"): string {
  const raw = stripControl(value).trim();
  const cleaned = raw.replace(/[^A-Za-z0-9_-]/g, "");
  return cleaned || fallback;
}

/** JSON.stringify is the only JS string encoder used by generators. */
export function jsString(value: string): string {
  return JSON.stringify(stripControl(value));
}

export function safeText(value: string, max = MAX_TEXT): string {
  return stripControl(value).slice(0, max);
}

export function safeLongText(value: string, max = MAX_LONG_TEXT): string {
  return stripControl(value).slice(0, max);
}

/** Prevent a user string from closing the inline <script>/<style> early. */
export function protectInline(code: string, tag: "script" | "style"): string {
  const re = new RegExp(`</${tag}`, "gi");
  return code.replace(re, `<\\/${tag}`);
}
