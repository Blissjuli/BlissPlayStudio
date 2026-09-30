// ─────────────────────────────────────────────────────────────
// BlissPlay Studio — internal project model.
// The editor state is a single serializable document. The code
// generator turns this document into real HTML + CSS + JS with
// no external API involved.
// ─────────────────────────────────────────────────────────────

export const DOC_VERSION = 3;

// ── Scratch-style block tree types ─────────────────────
// These model a jigsaw-script tree like Scratch 3.0. Each
// node has an opcode, a visual shape, typed input slots
// (literals or nested reporter nodes), and optional next /
// children links for sequencing and C-block wrapping.

export type BlockShape =
  | "hat"      // rounded top, bottom notch  (event hat)
  | "stack"    // top notch + bottom notch   (standard command)
  | "c"        // hat + mouth + bottom notch (repeat / forever / if)
  | "reporter" // oval                       (value in a slot)
  | "boolean"  // hexagon                    (condition in a slot)
  | "cap";     // flat bottom, top notch only (stop / terminate)

export type InputSlotValue =
  | { kind: "literal"; value: number | string }
  | { kind: "node"; node: BlockNode }   // nested reporter/boolean
  | { kind: "empty" };                  // unfilled socket

export interface BlockNode {
  id: string;
  opcode: string;
  shape: BlockShape;
  /** Named input slots. Values are literal constants or nested reporter
   *  nodes (ovals / hexagons). Keys match the block definition in catalog.ts. */
  inputs: Record<string, InputSlotValue>;
  /** Named dropdown / field values (e.g. "dir" → "left", "target" → "coin"). */
  fields: Record<string, string>;
  /** Next block in the stack below (null = end of chain). */
  next: BlockNode | null;
  /** For C-blocks: named body branches. Each branch holds an array of
   *  blocks that sit inside the C-block "mouth". A plain `repeat` has
   *  a single "do" branch; `if-else` has "do" and "else" branches. */
  children?: Record<string, BlockNode[]>;
}

export interface BlockStack {
  id: string;
  root: BlockNode;
  /** Canvas position in px (pan-coordinate space). */
  x: number;
  y: number;
}

/** All block scripts belonging to a single game object, keyed by object ID. */
export interface BlockScriptSet {
  stacks: BlockStack[];
}

export type ObjectType =
  | "player"
  | "enemy"
  | "platform"
  | "coin"
  | "text"
  | "button"
  | "shape";

export type AnimationName = "none" | "pulse" | "spin" | "float" | "blink";

export interface ObjStyle {
  fill: string;
  opacity: number; // 0..1
  radius: number; // px corner radius
  borderWidth: number;
  borderColor: string;
  shadow: boolean;
  animation: AnimationName;
  text: string; // for text / button objects
  fontSize: number;
  textColor: string;
}

export type CostumeSource = "generated" | "uploaded" | "builtin";

/** An alternate appearance a sprite can switch to ("next costume").
 *  Legacy projects only set the color fields (`fill`/`radius`/border);
 *  image costumes add `url` and the color fields act as a fallback layer
 *  shown behind transparent image art. */
export interface Costume {
  id: string;
  name: string;
  fill: string;
  radius: number;
  borderWidth: number;
  borderColor: string;
  /** Image art (data URL, or hosted URL). When present the sprite is drawn
   *  from this image instead of the flat color. */
  url?: string;
  /** How this art was made — guides the editor's studio badge + remix text. */
  source?: CostumeSource;
  /** The AI prompt that produced this art (saved so kids can remix it). */
  prompt?: string;
  createdAt?: number;
}

export interface Physics {
  gravity: boolean; // affected by gravity (platformer mode)
  speed: number; // px/s horizontal speed for key movement
  jumpPower: number; // px/s upward impulse
  solid: boolean; // other actors collide & stand on this
}

export type KeyName = "left" | "right" | "up" | "down" | "space";

export type EventDef =
  | { type: "start" }
  | { type: "key"; key: KeyName }
  | { type: "click" }
  | { type: "collisionWith"; target: ObjectType | "any" }
  | { type: "every"; seconds: number };

export type Cond =
  | { kind: "scoreAtLeast"; n: number }
  | { kind: "healthAtMost"; n: number }
  | { kind: "touching"; target: ObjectType | "any" }
  | { kind: "keyDown"; key: KeyName };

/**
 * A numeric reporter expression — the "Operators" palette. A small
 * recursive AST so learners can nest operators like `sqrt(score) * 2`
 * or `pick random 1 to 10`. The code generator turns this into real
 * JavaScript (Math.* calls over live `state` variables).
 */
export type NumExpr =
  | { e: "num"; n: number }
  | { e: "var"; name: string } // score / health / user variables
  | { e: "pickRandom"; a: NumExpr; b: NumExpr }
  | { e: "add"; a: NumExpr; b: NumExpr }
  | { e: "sub"; a: NumExpr; b: NumExpr }
  | { e: "mul"; a: NumExpr; b: NumExpr }
  | { e: "div"; a: NumExpr; b: NumExpr }
  | { e: "mod"; a: NumExpr; b: NumExpr }
  | { e: "sqrt"; x: NumExpr }
  | { e: "abs"; x: NumExpr }
  | { e: "floor"; x: NumExpr }
  | { e: "ceil"; x: NumExpr }
  | { e: "round"; x: NumExpr }
  | { e: "sin"; x: NumExpr }
  | { e: "cos"; x: NumExpr }
  | { e: "tan"; x: NumExpr }
  | { e: "ln"; x: NumExpr }
  | { e: "log10"; x: NumExpr }
  | { e: "exp"; x: NumExpr }
  | { e: "pow10"; x: NumExpr };

export type SoundName =
  | "beep"
  | "pop"
  | "jump"
  | "collect"
  | "hurt"
  | "win"
  | "lose"
  | "click"
  | "sparkle"
  | "whoosh";

export type ActionDef =
  | { type: "move"; dir: "left" | "right" | "up" | "down"; px: number; expr?: NumExpr }
  | { type: "jump"; power: number; expr?: NumExpr }
  | { type: "changeScore"; delta: number; expr?: NumExpr }
  | { type: "changeHealth"; delta: number; expr?: NumExpr }
  | { type: "destroySelf" }
  | { type: "nextCostume" }
  | { type: "switchCostume"; name: string }
  | { type: "nextBackdrop" }
  | { type: "switchBackdrop"; name: string }
  | { type: "destroyType"; target: ObjectType }
  | { type: "spawn"; objectType: ObjectType }
  | { type: "showMessage"; text: string }
  | { type: "win"; text: string }
  | { type: "gameOver"; text: string }
  | { type: "restart" }
  | { type: "playSound"; sound: SoundName }
  | { type: "if"; condition: Cond; actions: ActionDef[] }
  | { type: "repeat"; times: number; actions: ActionDef[] };

export interface LogicRule {
  id: string;
  enabled: boolean;
  event: EventDef;
  actions: ActionDef[];
  /** Optional sticky-note comment shown on the script + emitted as a JS comment. */
  comment?: string;
}

export interface GameObject {
  id: string;
  name: string;
  type: ObjectType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
  /** Scratch-style size in percent (100% = natural width/height in px). */
  scale?: number;
  style: ObjStyle;
  physics: Physics;
  logic: LogicRule[];
  /** Alternate appearances; the primary look lives in `style`. */
  costumes?: Costume[];
  /** Which costume in `costumes` is currently shown (defaults to the code
   *  generator's implicit "Costume 1" derived from `style` when missing). */
  currentCostumeIndex?: number;
  locked?: boolean;
  hidden?: boolean;
}

export interface ProjectMeta {
  id: string;
  name: string;
  ownerId: string;
  createdAt: number;
  updatedAt: number;
}

export interface ProjectDoc {
  version: number;
  project: ProjectMeta;
  stage: {
    width: number;
    height: number;
    background: string;
  };
  /** Scratch-style backdrops. The active one is `backdrops[currentBackdropIndex]`;
   *  when the list is empty the stage falls back to `stage.background`. */
  decorations?: {
    backdrops?: Costume[];
    currentBackdropIndex?: number;
  };
  objects: GameObject[];
  variables: {
    score: number;
    health: number;
    /** Show a live on-stage watcher for each variable. When a variable is
        changed by logic it is watched automatically; these override that. */
    watchScore?: boolean;
    watchHealth?: boolean;
    /** User-created variables ("Make a Variable" in the Data palette). */
    custom?: Record<string, number>;
    /** Names of custom variables displayed as live on-stage watchers. */
    watchCustom?: string[];
  };
  settings: {
    snap: number; // grid size in px, 0 disables snapping in editor
    grid: boolean;
    /** Which script editor drives codegen for an object:
     *  "rules" = classic WHEN→DO rule rows (objects[].logic);
     *  "blocks" = new scratch-style snap-together canvas (blockScripts). */
    scriptMode?: "rules" | "blocks";
  };
  /** Scratch-style snap-together block scripts. Keyed by object ID.
   *  Optional — v1 projects only have `objects[].logic` and still work. */
  blockScripts?: Record<string, BlockScriptSet>;
}

// ── generated code bundle ────────────────────
export interface CodeBundle {
  html: string;
  css: string;
  js: string;
  fullDocument: string; // standalone .html file combining all three
}

// ── published game (gallery) ────────────────
export interface PublishedGame {
  id: string;
  title: string;
  description: string;
  authorId: string;
  authorName: string;
  templateOrigin: string;
  objectCount: number;
  publishedAt: number;
  playCount: number;
  likes: number;
  doc: ProjectDoc;
  /** Auth uid that owns this entry. Firestore rules require it to match request.auth.uid on create. */
  ownerId?: string;
  /** Public entries are readable by everyone; used by the single-doc read rule. */
  visibility?: "public";
  /** True for official BlissPlay demo games seeded so the gallery is never empty. */
  isSystemDemo?: boolean;
}
