import { uid } from "./id";
import { scaleOf } from "./defaults";
import type { Costume, ObjStyle, ProjectDoc, GameObject } from "./types";

/** Build a flat-color costume from editor style fields.
 *  Color costumes are the implicit "Costume 1" of every sprite. */
export function makeColorCostume(
  name: string,
  style: { fill: string; radius: number; borderWidth: number; borderColor: string },
): Costume {
  return {
    id: uid("costume"),
    name,
    fill: style.fill,
    radius: style.radius,
    borderWidth: style.borderWidth,
    borderColor: style.borderColor,
    source: "builtin",
  };
}

/** The costume a sprite is currently showing.
 *  Falls back to a synthetic "Costume 1" derived from `style` so
 *  everything keeps working for projects that never touched costumes. */
export function currentCostume(o: GameObject): Costume {
  const list = o.costumes;
  const idx = o.currentCostumeIndex ?? 0;
  const found = list && list.length ? list[idx] : undefined;
  if (found && typeof found === "object") return found;
  return makeColorCostume("Costume 1", {
    fill: o.style.fill,
    radius: o.style.radius,
    borderWidth: o.style.borderWidth,
    borderColor: o.style.borderColor,
  });
}

/** The backdrop the stage is currently showing (null → plain stage.background). */
export function currentBackdrop(doc: ProjectDoc): Costume | null {
  const b = doc.decorations?.backdrops;
  if (!b || !b.length) return null;
  const idx = doc.decorations?.currentBackdropIndex ?? 0;
  return b[idx] ?? b[0] ?? null;
}

export interface CostumeCss {
  backgroundColor: string;
  backgroundImage?: string;
  backgroundSize?: string;
  backgroundPosition?: string;
  backgroundRepeat?: string;
  borderRadius: string;
  border: string;
}

/** CSS a sprite element should carry so it renders as `costume`. */
export function costumeCss(c: Costume): CostumeCss {
  const image = c.url ? `url("${c.url}")` : undefined;
  return {
    backgroundColor: image ? "transparent" : c.fill,
    backgroundImage: image,
    backgroundSize: image ? "contain" : undefined,
    backgroundPosition: image ? "center" : undefined,
    backgroundRepeat: image ? "no-repeat" : undefined,
    borderRadius: `${image ? 0 : c.radius > 0 ? c.radius : 0}px`,
    border: c.borderWidth > 0 ? `${c.borderWidth}px solid ${c.borderColor}` : "none",
  };
}

// ── builtin art library ───────────────────────────────────────
// Small inline-SVG pictures shipped with the app. No network, no
// storage — they serialize as data URLs inside the project doc so
// published games carry their art. Emoji render as real glyphs in
// the <img> elements the engine uses for image costumes.

const EMOJI = ["🦄", "🐸", "👾", "🚀", "🦖", "🐙", "🌈", "🎃", "🍄", "💎", "🪁", "⚽"];

function svgData(emoji: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="24" fill="${bg}"/><text x="64" y="72" font-size="72" text-anchor="middle">${emoji}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Preset sprite costumes ("Choose a Costume"). */
export const ART_LIBRARY: Costume[] = EMOJI.map((em, i) => {
  const bg = ["#7c5cff", "#34d399", "#fbbf24", "#38bdf8", "#fb7185", "#f97316"][i % 6];
  return {
    id: uid("costume"),
    name: `${em} Costume ${i + 1}`,
    fill: bg,
    radius: 50,
    borderWidth: 0,
    borderColor: "#ffffff",
    url: svgData(em, bg),
    source: "builtin",
    createdAt: Date.now(),
  };
});

/** Preset backdrops ("Choose a Backdrop"). */
export const BACKDROP_LIBRARY: Costume[] = [
  ["#101426", "Night Sky"],
  ["#7dd3fc", "Blue Sky"],
  ["#86efac", "Green Field"],
  ["#fcd34d", "Desert"],
  ["#2dd4bf", "Underwater"],
  ["#f3d9e1", "Clouds"],
  ["#c4b5fd", "Purple Hills"],
  ["#475569", "Moonlit"],
].map(([fill, name]) => ({
  id: uid("costume"),
  name,
  fill: fill as string,
  radius: 0,
  borderWidth: 0,
  borderColor: "#ffffff",
  source: "builtin",
  createdAt: Date.now(),
}));

export function costumeSizes(o: GameObject): { w: number; h: number } {
  const sc = scaleOf(o) / 100;
  return { w: Math.round(o.width * sc), h: Math.round(o.height * sc) };
}

/** Dropdown names for "switch costume" — every sprite always has at least one. */
export function costumeNames(o?: Pick<GameObject, "costumes"> | null): string[] {
  const list = o?.costumes;
  if (list && list.length) {
    const names = list.map((c) => (c && typeof c === "object" ? c.name : undefined)).filter(Boolean);
    if (names.length) return names as string[];
  }
  return ["Costume 1"];
}

/** Dropdown names for "switch backdrop". */
export function backdropNames(doc?: { decorations?: { backdrops?: Costume[] } } | null): string[] {
  const b = doc?.decorations?.backdrops;
  if (b && b.length) {
    const names = b.map((x) => (x && typeof x === "object" ? x.name : undefined)).filter(Boolean);
    if (names.length) return names as string[];
  }
  return ["Backdrop 1"];
}