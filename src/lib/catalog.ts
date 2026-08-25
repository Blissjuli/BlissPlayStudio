// Component Library catalogue — every draggable / clickable item in the
// LEFT sidebar of the editor. CSS items apply style presets to the current
// selection; JS items insert logic (event + action templates).

export type CatalogCategory = "html" | "css" | "js";
export type CatalogKind = "element" | "style" | "logic";

export interface CatalogItem {
  id: string;
  category: CatalogCategory;
  kind: CatalogKind;
  name: string;
  desc: string;
  difficulty: 1 | 2 | 3; // beginner → advanced
  icon: string; // emoji glyph, kept dependency-free
  // for elements:
  objectType?: import("./types").ObjectType;
  // for logic items — a rule template factory applied to selection:
  logic?: "start" | "key-move" | "key-jump" | "click" | "collision-score" | "collision-hurt"
    | "every-spawn" | "if-win" | "repeat-jump" | "touch-destroy";
}

export const CATALOG: CatalogItem[] = [
  // ── HTML ELEMENTS ────────────────────────────────────────────
  { id: "el-player", category: "html", kind: "element", objectType: "player", name: "Player", desc: "The character the user controls.", difficulty: 1, icon: "🕹️" },
  { id: "el-enemy", category: "html", kind: "element", objectType: "enemy", name: "Enemy", desc: "An object to avoid or defeat.", difficulty: 1, icon: "👾" },
  { id: "el-platform", category: "html", kind: "element", objectType: "platform", name: "Platform", desc: "A solid surface actors stand on.", difficulty: 1, icon: "🧱" },
  { id: "el-button", category: "html", kind: "element", objectType: "button", name: "Button", desc: "Clickable UI button.", difficulty: 1, icon: "🔘" },
  { id: "el-text", category: "html", kind: "element", objectType: "text", name: "Text", desc: "A text label on the stage.", difficulty: 1, icon: "🔤" },
  { id: "el-shape", category: "html", kind: "element", objectType: "shape", name: "Shape", desc: "Decorative rectangle or circle.", difficulty: 1, icon: "⬛" },
  { id: "el-coin", category: "html", kind: "element", objectType: "coin", name: "Coin", desc: "Collectible pickup worth points.", difficulty: 1, icon: "🪙" },

  // ── CSS STYLE PRESETS ────────────────────────────────────────
  { id: "st-color", category: "css", kind: "style", name: "Color", desc: "Change the fill color.", difficulty: 1, icon: "🎨" },
  { id: "st-size", category: "css", kind: "style", name: "Width & Height", desc: "Resize the selected objects.", difficulty: 1, icon: "📐" },
  { id: "st-radius", category: "css", kind: "style", name: "Border Radius", desc: "Round the corners (50% = circle).", difficulty: 1, icon: "⚪" },
  { id: "st-border", category: "css", kind: "style", name: "Border", desc: "Add an outline around the object.", difficulty: 2, icon: "🖼️" },
  { id: "st-shadow", category: "css", kind: "style", name: "Shadow", desc: "Add a soft drop shadow.", difficulty: 2, icon: "🌫️" },
  { id: "st-opacity", category: "css", kind: "style", name: "Opacity", desc: "Make an object see-through.", difficulty: 2, icon: "👻" },
  { id: "st-animation", category: "css", kind: "style", name: "Animation", desc: "Pulse, spin, float or blink forever.", difficulty: 2, icon: "✨" },
  { id: "st-font", category: "css", kind: "style", name: "Font Size", desc: "Bigger or smaller text.", difficulty: 1, icon: "🔠" },
  { id: "st-bg", category: "css", kind: "style", name: "Background", desc: "Change the stage background color.", difficulty: 1, icon: "🌄" },

  // ── JAVASCRIPT LOGIC ─────────────────────────────────────────
  { id: "lg-start", category: "js", kind: "logic", logic: "start", name: "Game Start", desc: "Runs once when the game starts.", difficulty: 1, icon: "▶️" },
  { id: "lg-key-move", category: "js", kind: "logic", logic: "key-move", name: "Key Pressed → Move", desc: "Arrow keys move this object.", difficulty: 1, icon: "⌨️" },
  { id: "lg-key-jump", category: "js", kind: "logic", logic: "key-jump", name: "Space → Jump", desc: "Press Space to jump with gravity.", difficulty: 2, icon: "🦘" },
  { id: "lg-click", category: "js", kind: "logic", logic: "click", name: "Mouse Click", desc: "Runs when this object is clicked.", difficulty: 1, icon: "🖱️" },
  { id: "lg-collision-score", category: "js", kind: "logic", logic: "collision-score", name: "Collision → Score", desc: "Touching a coin increases score and destroys it.", difficulty: 2, icon: "💥" },
  { id: "lg-collision-hurt", category: "js", kind: "logic", logic: "collision-hurt", name: "Collision → Health", desc: "Touching an enemy decreases health.", difficulty: 2, icon: "❤️" },
  { id: "lg-every-spawn", category: "js", kind: "logic", logic: "every-spawn", name: "Every X sec → Spawn", desc: "Spawn a falling enemy repeatedly.", difficulty: 3, icon: "⏱️" },
  { id: "lg-if-win", category: "js", kind: "logic", logic: "if-win", name: "If Score ≥ N → Win", desc: "Condition + Level Complete screen.", difficulty: 3, icon: "🏆" },
  { id: "lg-repeat-jump", category: "js", kind: "logic", logic: "repeat-jump", name: "Repeat Loop", desc: "Repeat actions a number of times.", difficulty: 3, icon: "🔁" },
  { id: "lg-touch-destroy", category: "js", kind: "logic", logic: "touch-destroy", name: "Touching → Destroy", desc: "Destroy this object on touch.", difficulty: 2, icon: "🗑️" },
  { id: "lg-sound", category: "js", kind: "logic", name: "Play Sound", desc: "Play a synthesized sound effect.", difficulty: 1, icon: "🔊" },
];

export function diffLabel(d: number): string {
  return d === 1 ? "Beginner" : d === 2 ? "Intermediate" : "Advanced";
}

export function diffColor(d: number): string {
  return d === 1 ? "#34d399" : d === 2 ? "#fbbf24" : "#fb7185";
}
