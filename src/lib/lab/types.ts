// ─────────────────────────────────────────────────────────────
// Code Lab — shared types.
//
// The whole lab is driven by `registry.ts`: one entry per block
// declares its palette metadata, editable fields, forward code
// generators and reverse parsers. Nothing else hard-codes a block.
// ─────────────────────────────────────────────────────────────

export type LabCategory = "html" | "css" | "js";
export type LabTrack = "core" | "oop";

export type LabFieldKind =
  | "text"
  | "longtext"
  | "number"
  | "color"
  | "select"
  | "file";

export interface LabFieldOption {
  value: string;
  label: string;
}

export interface LabFieldDef {
  id: string;
  label: string;
  kind: LabFieldKind;
  default: string;
  placeholder?: string;
  options?: LabFieldOption[];
  min?: number;
  max?: number;
  maxLength?: number;
  /** Hide a value field from the inline editor (still kept in the model). */
  hidden?: boolean;
  help?: string;
}

/** A block instance. `children` is the body of wrapper blocks. */
export interface LabBlock {
  id: string;
  type: string;
  fields: Record<string, string>;
  children: LabBlock[];
  /** Only used by the `js_if` wrapper. */
  elseChildren?: LabBlock[];
}

export interface LabProject {
  version: 1;
  title: string;
  blocks: LabBlock[];
}

export interface LabTarget {
  blockId: string;
  type: string;
  tag: string;
  selector: string;
  label: string;
  codeName: string;
}

export interface LabLine {
  text: string;
  /** Blocks responsible for this line — used for click-to-highlight. */
  owners: string[];
}

export interface LabCode {
  lines: LabLine[];
  text: string;
}

export interface LabWarning {
  blockId?: string;
  message: string;
}

export interface LabCompileResult {
  html: LabCode;
  css: LabCode;
  js: LabCode;
  indexHtml: string;
  blockLines: Record<
    string,
    { html: number[]; css: number[]; js: number[] }
  >;
  warnings: LabWarning[];
  targets: LabTarget[];
}

export interface LabGenContext {
  block: LabBlock;
  target?: LabTarget;
  /** Sanitized field value (safe for its declared kind). */
  field: (id: string) => string;
  /** Raw-ish field value, still stripped of control characters. */
  text: (id: string) => string;
  number: (id: string, fallback: number, min: number, max: number) => number;
  /** Escape for HTML text / attributes. */
  esc: (value: string) => string;
  /** JSON-encoded JS string literal. */
  js: (value: string) => string;
  /** CSS-safe value (no braces/semicolons/comment escapes). */
  css: (value: string) => string;
}

export interface LabParseHead {
  fields: Record<string, string>;
  targetSelector?: string;
}

export interface LabBlockDef {
  type: string;
  category: LabCategory;
  /** Palette section. `oop` blocks live on the JS colour family. */
  track?: LabTrack;
  label: string;
  /** The real code name shown as a small chip, e.g. `<h1>`, `for`, `setTimeout`. */
  codeName: string;
  description: string;
  lesson: {
    title: string;
    body: string;
    /** Short, ready-to-read code sample. */
    snippet: string;
  };
  fields: LabFieldDef[];

  /** HTML tag used to build robust CSS/JS selectors. */
  tag?: string;

  /** CSS/JS blocks bind to the nearest HTML block above them. */
  needsTarget?: boolean;

  /** Wrapper kind. Wrappers own `children` and render a nested drop zone. */
  wrapper?: "html" | "css" | "js";
  /** JS `if` gets a second body. */
  hasElse?: boolean;
  /** CSS wrapper (e.g. @media) contains a selector rule inside the head. */
  targetRule?: boolean;

  html?: (block: LabBlock, ctx: LabGenContext) => string;
  htmlWrapper?: {
    open: (block: LabBlock, ctx: LabGenContext) => string;
    close: string;
  };
  css?: (block: LabBlock, ctx: LabGenContext) => string[];
  /** A complete standalone CSS rule (custom properties, @font-face, …). */
  cssGlobal?: (block: LabBlock, ctx: LabGenContext) => string[];
  cssWrapper?: {
    head: (block: LabBlock, ctx: LabGenContext) => string;
    tail: string | ((block: LabBlock, ctx: LabGenContext) => string);
  };
  js?: (block: LabBlock, ctx: LabGenContext) => string[];
  jsWrapper?: {
    head: (block: LabBlock, ctx: LabGenContext) => string;
    tail: string | ((block: LabBlock, ctx: LabGenContext) => string);
  };

  parseHtml?: (el: Element) => Record<string, string> | null;
  parseCss?: (prop: string, value: string) => Record<string, string> | null;
  parseJs?: (line: string) => Record<string, string> | null;
  parseJsHead?: (line: string) => LabParseHead | null;
  /** Return extra fields when the line closes this block, otherwise null. */
  parseJsTail?: (line: string) => Record<string, string> | null;
}

export interface LabChallengeStar {
  label: string;
  check: (project: LabProject, compiled: LabCompileResult) => boolean;
}

export interface LabChallenge {
  id: string;
  title: string;
  prompt: string;
  hint: string;
  track?: LabTrack;
  stars: [LabChallengeStar, LabChallengeStar, LabChallengeStar];
}

export interface LabRecreateTask {
  id: string;
  title: string;
  prompt: string;
  /** Inline SVG "picture" the child rebuilds. */
  picture: string;
  hint: string;
  stars: [LabChallengeStar, LabChallengeStar, LabChallengeStar];
}
