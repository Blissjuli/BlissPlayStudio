// ─────────────────────────────────────────────────────────────
// Code Lab reverse parser — real code → blocks.
//
// The parser is deliberately forgiving: known constructs are turned
// back into blocks, anything it does not recognise is skipped with a
// warning instead of throwing. That means a child can paste a whole
// page, edit a few lines by hand, and still get usable blocks back.
// ─────────────────────────────────────────────────────────────

import { uid } from "@/lib/id";
import { LAB_BLOCKS, getLabBlockDef, makeLabBlock } from "./registry";
import {
  computeTargets,
  findBlockLocation,
  sanitizeProject,
} from "./project";
import type {
  LabBlock,
  LabBlockDef,
  LabParseHead,
  LabProject,
  LabTarget,
} from "./types";
import { safeText } from "./safety";

export interface LabParseInput {
  html?: string;
  css?: string;
  js?: string;
  title?: string;
}

export interface LabParseResult {
  project: LabProject;
  warnings: string[];
  /** Number of lines / rules / elements the parser did not recognise. */
  skipped: number;
}

interface ParseState {
  warnings: string[];
  skipped: number;
}

function newState(): ParseState {
  return { warnings: [], skipped: 0 };
}

function makeBlock(def: LabBlockDef, fields: Record<string, string> = {}): LabBlock {
  const block = makeLabBlock(def.type, uid("b"));
  if (!block) {
    return { id: uid("b"), type: def.type, fields: { ...fields }, children: [] };
  }
  block.fields = { ...block.fields, ...fields };
  return block;
}

// ─────────────────────────────────────────────────────────────
// HTML
// ─────────────────────────────────────────────────────────────

const HTML_SKIP_TAGS = new Set([
  "script",
  "style",
  "template",
  "noscript",
  "head",
  "meta",
  "link",
  "title",
]);

function htmlDefFor(el: Element): LabBlockDef | null {
  const tag = el.tagName.toLowerCase();
  for (const def of LAB_BLOCKS) {
    if (def.category !== "html" || !def.parseHtml) continue;
    if (def.tag !== tag) continue;
    if (def.parseHtml(el) !== null) return def;
  }
  return null;
}

function parseHtmlElement(
  el: Element,
  state: ParseState,
  blocks: LabBlock[]
): void {
  const tag = el.tagName.toLowerCase();
  if (HTML_SKIP_TAGS.has(tag)) {
    state.skipped += 1;
    return;
  }

  const def = htmlDefFor(el);
  if (def) {
    const fields = def.parseHtml?.(el) ?? {};
    const block = makeBlock(def, fields);
    if (def.wrapper === "html") {
      for (const child of Array.from(el.children)) {
        parseHtmlElement(child, state, block.children);
      }
    }
    blocks.push(block);
    return;
  }

  // An unrecognised wrapper (or a hand-written <div> that contains real
  // blocks) is flattened so its usable children survive. Scripts and
  // other unsafe nodes stay skipped above.
  state.skipped += 1;
  if (tag === "div" || el.children.length > 0) {
    for (const child of Array.from(el.children)) {
      parseHtmlElement(child, state, blocks);
    }
  }
}

export function parseHtmlToBlocks(
  html: string,
  state: ParseState = newState()
): LabBlock[] {
  const blocks: LabBlock[] = [];
  if (!html.trim()) return blocks;
  if (typeof DOMParser === "undefined") {
    state.warnings.push("HTML parsing needs a browser window.");
    return blocks;
  }
  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(html, "text/html");
  } catch {
    state.warnings.push("That HTML could not be read.");
    return blocks;
  }
  for (const child of Array.from(doc.body.children)) {
    parseHtmlElement(child, state, blocks);
  }
  return blocks;
}

// ─────────────────────────────────────────────────────────────
// CSS
// ─────────────────────────────────────────────────────────────

interface RawRule {
  selector: string;
  body: string;
}

interface CssDeclaration {
  prop: string;
  value: string;
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function readCssRules(css: string): RawRule[] {
  const rules: RawRule[] = [];
  let i = 0;
  let start = 0;
  while (i < css.length) {
    const ch = css[i];
    if (ch === "{") {
      let depth = 1;
      let j = i + 1;
      while (j < css.length && depth > 0) {
        if (css[j] === "{") depth += 1;
        else if (css[j] === "}") depth -= 1;
        j += 1;
      }
      const selector = css.slice(start, i).trim();
      const body = css.slice(i + 1, Math.max(i + 1, j - 1));
      if (selector) rules.push({ selector, body });
      i = j;
      start = j;
      continue;
    }
    if (ch === "}") {
      i += 1;
      start = i;
      continue;
    }
    i += 1;
  }
  return rules;
}

function splitDeclarations(body: string): CssDeclaration[] {
  const out: CssDeclaration[] = [];
  let buffer = "";
  let depth = 0;
  let quote = "";
  const flush = () => {
    const text = buffer.trim();
    buffer = "";
    if (!text) return;
    const colon = text.indexOf(":");
    if (colon <= 0) return;
    const prop = text.slice(0, colon).trim().toLowerCase();
    const value = text.slice(colon + 1).trim();
    if (prop && value) out.push({ prop, value });
  };
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quote) {
      buffer += ch;
      if (ch === quote && body[i - 1] !== "\\") quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buffer += ch;
      continue;
    }
    if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    if (ch === ";" && depth === 0) {
      flush();
      continue;
    }
    buffer += ch;
  }
  flush();
  return out;
}

function normaliseSelector(selector: string): string {
  return selector.replace(/\s+/g, " ").trim();
}

function targetForSelector(
  targets: LabTarget[],
  selector: string
): LabTarget | undefined {
  const wanted = normaliseSelector(selector);
  return targets.find((target) => normaliseSelector(target.selector) === wanted);
}

const CSS_DECLARATION_DEFS = LAB_BLOCKS.filter(
  (def) => def.category === "css" && !def.wrapper && def.parseCss
);

function declarationBlocks(
  body: string,
  state: ParseState
): LabBlock[] {
  const blocks: LabBlock[] = [];
  for (const { prop, value } of splitDeclarations(body)) {
    if (prop.startsWith("--")) {
      const variable = getLabBlockDef("css_variable");
      if (variable) {
        blocks.push(
          makeBlock(variable, {
            name: prop.slice(2),
            color: value,
          })
        );
      }
      continue;
    }
    let matched = false;
    for (const def of CSS_DECLARATION_DEFS) {
      const fields = def.parseCss?.(prop, value);
      if (fields) {
        blocks.push(makeBlock(def, fields));
        matched = true;
        break;
      }
    }
    if (!matched) state.skipped += 1;
  }
  return blocks;
}

interface PendingAttachment {
  target: LabTarget;
  blocks: LabBlock[];
}

function pushPending(
  pending: PendingAttachment[],
  target: LabTarget,
  blocks: LabBlock[]
): void {
  if (!blocks.length) return;
  let entry = pending.find((item) => item.target.blockId === target.blockId);
  if (!entry) {
    entry = { target, blocks: [] };
    pending.push(entry);
  }
  entry.blocks.push(...blocks);
}

function mediaWidth(selector: string): string | null {
  const match = /^@media\s*\(\s*max-width\s*:\s*(\d+)px\s*\)$/i.exec(
    normaliseSelector(selector)
  );
  return match ? match[1] : null;
}

export function parseCssToBlocks(
  css: string,
  project: LabProject,
  state: ParseState = newState()
): { pending: PendingAttachment[]; globals: LabBlock[] } {
  const pending: PendingAttachment[] = [];
  const globals: LabBlock[] = [];
  if (!css.trim()) return { pending, globals };

  const targets = computeTargets(project).targets;
  const source = stripCssComments(css);

  const visit = (text: string) => {
    for (const rule of readCssRules(text)) {
      const selector = normaliseSelector(rule.selector);

      const width = mediaWidth(selector);
      if (width) {
        for (const inner of readCssRules(rule.body)) {
          const target = targetForSelector(targets, inner.selector);
          if (!target) {
            state.skipped += 1;
            continue;
          }
          const media = getLabBlockDef("css_media");
          if (!media) continue;
          const block = makeBlock(media, { width });
          block.children = declarationBlocks(inner.body, state);
          pushPending(pending, target, [block]);
        }
        continue;
      }

      if (selector.startsWith("@")) {
        state.skipped += 1;
        continue;
      }

      if (selector === ":root") {
        globals.push(...declarationBlocks(rule.body, state));
        continue;
      }

      if (/:hover$/i.test(selector)) {
        const base = selector.replace(/:hover$/i, "");
        const target = targetForSelector(targets, base);
        if (!target) {
          state.skipped += 1;
          continue;
        }
        const hover = getLabBlockDef("css_hover");
        if (!hover) continue;
        const block = makeBlock(hover);
        block.children = declarationBlocks(rule.body, state);
        pushPending(pending, target, [block]);
        continue;
      }

      const target = targetForSelector(targets, selector);
      if (!target) {
        state.skipped += 1;
        continue;
      }
      pushPending(pending, target, declarationBlocks(rule.body, state));
    }
  };

  visit(source);
  return { pending, globals };
}

// ─────────────────────────────────────────────────────────────
// JavaScript
// ─────────────────────────────────────────────────────────────

interface JsEntry {
  block: LabBlock;
  /** Element this top-level block should sit after, if known. */
  selector?: string;
}

const JS_WRAPPER_DEFS = LAB_BLOCKS.filter(
  (def) => def.category === "js" && def.wrapper === "js" && def.parseJsHead
);
const JS_PLAIN_DEFS = LAB_BLOCKS.filter(
  (def) => def.category === "js" && !def.wrapper && def.parseJs
);

function decodeSelector(raw: string): string {
  try {
    return JSON.parse(`"${raw}"`) as string;
  } catch {
    return raw;
  }
}

function selectorInLine(line: string): string | undefined {
  const match = /^document\.querySelector\("((?:[^"\\]|\\.)*)"\)/.exec(line);
  return match ? decodeSelector(match[1]) : undefined;
}

interface JsParseOutcome {
  entries: JsEntry[];
  index: number;
}

function stopMatches(
  stop: (line: string) => boolean,
  line: string
): boolean {
  return stop(line);
}

function parseJsSequence(
  lines: string[],
  start: number,
  stop: (line: string) => boolean,
  state: ParseState,
  inOop: boolean
): JsParseOutcome {
  const entries: JsEntry[] = [];
  let index = start;
  let pendingSelector: string | undefined;

  while (index < lines.length) {
    const raw = lines[index];
    const line = raw.trim();
    index += 1;

    if (!line) continue;

    if (line.startsWith("//")) {
      const on = /^\/\/\s*on\s+(.+)$/.exec(line);
      if (on) pendingSelector = on[1].trim();
      continue;
    }

    if (stopMatches(stop, line)) {
      index -= 1;
      break;
    }

    let handled = false;

    // Wrappers first — some heads (setTimeout) also look like methods.
    for (const def of JS_WRAPPER_DEFS) {
      const head = def.parseJsHead?.(line);
      if (!head) continue;
      handled = true;
      const inheritedSelector = pendingSelector;
      pendingSelector = undefined;
      const block = makeBlock(def, head.fields);

      const isTail = (candidate: string) => {
        const tailFields = def.parseJsTail?.(candidate);
        return tailFields !== null && tailFields !== undefined;
      };
      const bodyStop = (candidate: string) =>
        isTail(candidate) || (Boolean(def.hasElse) && candidate === "} else {");

      const bodyStart = index;
      const body = parseJsSequence(
        lines,
        bodyStart,
        bodyStop,
        state,
        inOop || def.track === "oop"
      );
      index = body.index;
      block.children = body.entries.map((entry) => entry.block);

      if (def.hasElse) {
        const close = (lines[index] ?? "").trim();
        if (close === "} else {") {
          index += 1;
          const elseBody = parseJsSequence(
            lines,
            index,
            isTail,
            state,
            inOop || def.track === "oop"
          );
          index = elseBody.index;
          block.elseChildren = elseBody.entries.map((entry) => entry.block);
        }
      }

      const tailLine = lines[index]?.trim() ?? "";
      const tail = tailLine ? def.parseJsTail?.(tailLine) : null;
      if (tail) {
        block.fields = { ...block.fields, ...tail };
        index += 1;
      } else if (index < lines.length) {
        state.warnings.push(`The end of “${def.label}” was not found.`);
      }

      entries.push({
        block,
        selector: head.targetSelector ?? inheritedSelector,
      });
      break;
    }

    if (handled) continue;

    for (const def of JS_PLAIN_DEFS) {
      const fields = def.parseJs?.(line);
      if (!fields) continue;
      handled = true;
      const block = makeBlock(def, fields);
      const selector = def.needsTarget ? selectorInLine(line) ?? pendingSelector : pendingSelector;
      pendingSelector = undefined;
      entries.push({ block, selector });
      break;
    }

    if (handled) continue;

    state.skipped += 1;
  }

  return { entries, index };
}

export function parseJsToEntries(
  js: string,
  state: ParseState = newState()
): JsEntry[] {
  if (!js.trim()) return [];
  const lines = js.split(/\r?\n/);
  return parseJsSequence(lines, 0, () => false, state, false).entries;
}

// ─────────────────────────────────────────────────────────────
// Assembly
// ─────────────────────────────────────────────────────────────

function insertAfter(
  project: LabProject,
  targetId: string,
  blocks: LabBlock[]
): boolean {
  if (!blocks.length) return true;
  const location = findBlockLocation(project.blocks, targetId);
  if (!location) return false;
  location.list.splice(location.index + 1, 0, ...blocks);
  return true;
}

/**
 * Turn edited HTML/CSS/JS back into a block project.
 * Unknown code is ignored safely and reported in `warnings`.
 */
export function parseCodeToProject(input: LabParseInput): LabParseResult {
  const state = newState();

  const htmlBlocks = parseHtmlToBlocks(input.html ?? "", state);
  const project: LabProject = sanitizeProject({
    version: 1,
    title: input.title ?? "My Code Lab page",
    blocks: htmlBlocks,
  });

  // CSS first: the JS pass only depends on HTML targets.
  const css = parseCssToBlocks(input.css ?? "", project, state);
  if (css.globals.length) project.blocks.unshift(...css.globals);
  for (const group of css.pending) {
    if (!insertAfter(project, group.target.blockId, group.blocks)) {
      state.warnings.push(
        `Could not find “${group.target.label}” for a style rule.`
      );
    }
  }

  // JS / OOP.
  const entries = parseJsToEntries(input.js ?? "", state);
  const targets = computeTargets(project).targets;
  const bySelector = new Map(
    targets.map((target) => [normaliseSelector(target.selector), target])
  );
  const afterTarget = new Map<string, LabBlock[]>();
  const loose: LabBlock[] = [];

  for (const entry of entries) {
    const def = getLabBlockDef(entry.block.type);
    const wanted = entry.selector
      ? bySelector.get(normaliseSelector(entry.selector))
      : undefined;
    if (wanted) {
      const list = afterTarget.get(wanted.blockId) ?? [];
      list.push(entry.block);
      afterTarget.set(wanted.blockId, list);
    } else if (entry.selector && entry.block.type === "js_event") {
      // The listener's element was deleted; keep the block so the child
      // can see and fix it rather than silently losing their code.
      loose.push(entry.block);
      state.warnings.push("An event block lost its element and was kept at the end.");
    } else if (entry.selector && def?.needsTarget) {
      loose.push(entry.block);
      state.warnings.push(`“${def.label}” could not find its element.`);
    } else {
      loose.push(entry.block);
    }
  }

  project.blocks.push(...loose);
  for (const [targetId, blocks] of afterTarget) {
    if (!insertAfter(project, targetId, blocks)) {
      project.blocks.push(...blocks);
    }
  }

  const finalProject = sanitizeProject(project);
  if (finalProject.blocks.length < project.blocks.length) {
    state.warnings.push("Some blocks were left out because the page is full.");
  }

  return {
    project: finalProject,
    warnings: state.warnings,
    skipped: state.skipped,
  };
}

/** Small helper used by the editor hint under the "Turn code into blocks" button. */
export function summariseParse(result: LabParseResult): string {
  const count = result.project.blocks.length;
  const bits = [`${count} block${count === 1 ? "" : "s"} rebuilt`];
  if (result.skipped > 0) bits.push(`${result.skipped} unknown line(s) ignored`);
  return safeText(bits.join(" · "), 160);
}

export type { LabParseHead };
