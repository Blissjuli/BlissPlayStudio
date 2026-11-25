// Project files for the website builder — the equivalent of Scratch's
// "Save to your computer". A .blissweb file is plain JSON containing the
// whole editable document, so it can be opened again on any machine.
//
// Import is defensive: every value is validated and clamped, unknown block
// types are rejected, and CSS/links run through the same sanitizers as
// codegen. A hand-edited or hostile file cannot inject markup.

import { safeCssValue, safeUrl } from "./code";
import { sanitizeTheme } from "./theme";
import {
  CONTAINERS,
  MAX_NODES,
  type Align,
  type NodeStyle,
  type WebDoc,
  type WebNode,
  type WebNodeType,
} from "./types";

export const WEBSITE_FILE_FORMAT = "blissplay.website";
export const WEBSITE_FILE_VERSION = 1;
export const WEBSITE_FILE_EXT = "blissweb";
/** Refuse files that are obviously not a hand-written page project. */
export const MAX_PROJECT_FILE_BYTES = 2_000_000;
/** One-shot message handed to the builder after a file is opened. */
export const PROJECT_NOTICE_KEY = "blissweb:notice";

const MAX_DEPTH = 24;
const MAX_TEXT = 5000;
const MAX_NAME = 80;
const ALLOWED_TYPES: WebNodeType[] = [
  "section",
  "card",
  "form",
  "navbar",
  "footer",
  "heading",
  "paragraph",
  "button",
  "image",
  "input",
  "textarea",
  "label",
  "checkbox",
  "link",
  "divider",
];
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export class ProjectFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectFileError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanText(value: unknown, max = MAX_TEXT): string | undefined {
  if (typeof value !== "string") return undefined;
  // Drop control characters that could break layout or the HTML output.
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .slice(0, max);
}

function optionalText(value: unknown): string | undefined {
  const clean = cleanText(value);
  return clean ? clean : undefined;
}

function boundedNumber(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function safeUrlOrUndefined(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  return safeUrl(value) || undefined;
}

function sanitizeStyle(raw: unknown): NodeStyle {
  if (!isRecord(raw)) return {};
  const style: NodeStyle = {};

  const color = safeCssValue(typeof raw.color === "string" ? raw.color : "");
  if (color) style.color = color;
  const background = safeCssValue(typeof raw.background === "string" ? raw.background : "");
  if (background) style.background = background;
  const width = safeCssValue(typeof raw.width === "string" ? raw.width : "");
  if (width) style.width = width;
  const margin = safeCssValue(typeof raw.margin === "string" ? raw.margin : "");
  if (margin) style.margin = margin;

  const fontSize = boundedNumber(raw.fontSize, 8, 200);
  if (fontSize !== undefined) style.fontSize = fontSize;
  const fontWeight = boundedNumber(raw.fontWeight, 100, 900);
  if (fontWeight !== undefined && fontWeight % 100 === 0) style.fontWeight = fontWeight;
  const padding = boundedNumber(raw.padding, 0, 400);
  if (padding !== undefined) style.padding = padding;
  const radius = boundedNumber(raw.radius, 0, 200);
  if (radius !== undefined) style.radius = radius;
  const gap = boundedNumber(raw.gap, 0, 200);
  if (gap !== undefined) style.gap = gap;

  if (raw.align === "left" || raw.align === "center" || raw.align === "right") {
    style.align = raw.align as Align;
  }

  const grid = boundedNumber(raw.grid, 2, 4);
  if (grid !== undefined) style.grid = grid;
  if (raw.direction === "row" || raw.direction === "column") {
    style.direction = raw.direction;
  }
  if (raw.border === true) style.border = true;

  return style;
}

interface ImportContext {
  count: number;
  usedIds: Set<string>;
  freshId: (prefix: string) => string;
}

function importNode(raw: unknown, depth: number, context: ImportContext): WebNode {
  if (!isRecord(raw)) {
    throw new ProjectFileError("This file contains a block that is missing its contents.");
  }

  const type = raw.type;
  if (typeof type !== "string" || !ALLOWED_TYPES.includes(type as WebNodeType)) {
    throw new ProjectFileError(
      `This file uses a block type this builder does not have (“${String(type).slice(0, 24)}”).`
    );
  }

  context.count += 1;
  if (context.count > MAX_NODES) {
    throw new ProjectFileError(`This page has more than ${MAX_NODES} blocks, which is the limit.`);
  }
  if (depth > MAX_DEPTH) {
    throw new ProjectFileError("This page is nested too deeply to open safely.");
  }

  const nodeType = type as WebNodeType;
  const rawId = typeof raw.id === "string" ? raw.id : "";
  const id =
    ID_PATTERN.test(rawId) && !context.usedIds.has(rawId) ? rawId : context.freshId("n");
  context.usedIds.add(id);

  const node: WebNode = {
    id,
    type: nodeType,
    style: sanitizeStyle(raw.style),
    children: [],
  };

  const text = cleanText(raw.text);
  if (text !== undefined) node.text = text;
  const href = safeUrlOrUndefined(raw.href);
  if (href) node.href = href;
  const src = safeUrlOrUndefined(raw.src);
  if (src) node.src = src;
  const alt = optionalText(raw.alt);
  if (alt) node.alt = alt;
  const placeholder = optionalText(raw.placeholder);
  if (placeholder) node.placeholder = placeholder;
  const name = optionalText(raw.name);
  if (name) node.name = name.slice(0, 64);
  if (typeof raw.autocomplete === "string") {
    const autocomplete = raw.autocomplete.replace(/[^a-zA-Z-]/g, "").slice(0, 48);
    if (autocomplete) node.autocomplete = autocomplete;
  }
  if (typeof raw.required === "boolean") node.required = raw.required;
  if (typeof raw.htmlFor === "string" && ID_PATTERN.test(raw.htmlFor)) {
    node.htmlFor = raw.htmlFor;
  }
  const rows = boundedNumber(raw.rows, 2, 12);
  if (rows !== undefined) node.rows = rows;

  if (
    raw.inputType === "text" ||
    raw.inputType === "email" ||
    raw.inputType === "password" ||
    raw.inputType === "tel" ||
    raw.inputType === "number" ||
    raw.inputType === "search"
  ) {
    node.inputType = raw.inputType;
  }
  if (raw.level === 1 || raw.level === 2 || raw.level === 3) {
    node.level = raw.level;
  }

  // Only containers keep children; a leaf with children would be ignored by
  // codegen, so drop them instead of pretending they will appear.
  if (CONTAINERS.includes(nodeType) && Array.isArray(raw.children)) {
    node.children = raw.children.map((child) => importNode(child, depth + 1, context));
  }

  return node;
}

/**
 * Parse a `.blissweb` file (or a bare exported document). Throws a
 * ProjectFileError with a message that can be shown to the user.
 */
export function readProjectFile(text: string, now = Date.now()): WebDoc {
  if (typeof text !== "string" || !text.trim()) {
    throw new ProjectFileError("That file is empty.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ProjectFileError("That file isn’t valid JSON, so it isn’t a page project.");
  }

  if (!isRecord(parsed)) {
    throw new ProjectFileError("That file doesn’t contain a page project.");
  }

  const wrapped = parsed.format === WEBSITE_FILE_FORMAT;
  const payload = wrapped && isRecord(parsed.doc) ? parsed.doc : parsed;

  if (wrapped && parsed.version !== WEBSITE_FILE_VERSION) {
    throw new ProjectFileError(
      "This project file was made by a newer version of BlissPlayStudio."
    );
  }

  if (payload.version !== 1) {
    throw new ProjectFileError("This project file is not a version 1 page.");
  }
  if (!Array.isArray(payload.nodes)) {
    throw new ProjectFileError("This project file has no page blocks.");
  }

  const context: ImportContext = {
    count: 0,
    usedIds: new Set<string>(),
    freshId: (prefix) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`,
  };
  const nodes = payload.nodes.map((node) => importNode(node, 0, context));

  const rawId = typeof payload.id === "string" ? payload.id : "";
  const createdAt =
    typeof payload.createdAt === "number" && Number.isFinite(payload.createdAt) && payload.createdAt > 0
      ? payload.createdAt
      : now;
  const updatedAt =
    typeof payload.updatedAt === "number" && Number.isFinite(payload.updatedAt) && payload.updatedAt > 0
      ? payload.updatedAt
      : now;

  return {
    version: 1,
    id: ID_PATTERN.test(rawId) ? rawId : context.freshId("web"),
    name: cleanText(payload.name, MAX_NAME)?.trim() || "Imported page",
    ownerId: "local",
    status: "draft",
    createdAt,
    updatedAt,
    nodes,
    ...(isRecord(payload.theme) ? { theme: sanitizeTheme(payload.theme) } : {}),
    ...(typeof payload.remixOf === "string" && payload.remixOf.trim()
      ? { remixOf: cleanText(payload.remixOf, MAX_NAME)?.trim() }
      : {}),
    ...(isRecord(payload.challenge)
      ? (() => {
          const challenge = payload.challenge as Record<string, unknown>;
          const id = cleanText(challenge.id, 64)?.replace(/[^A-Za-z0-9_-]/g, "");
          const title = cleanText(challenge.title, MAX_NAME)?.trim();
          const goal = cleanText(challenge.goal, 300)?.trim();
          const source = cleanText(challenge.source, MAX_NAME)?.trim();
          return id && title && goal && source ? { challenge: { id, title, goal, source } } : {};
        })()
      : {}),
  };
}

/**
 * Remember a message for the builder to show after a navigation. Opening a
 * file sends you to a new URL, so a normal state update would be lost. The
 * page id is stored too, so a stale message can never show on another page.
 */
export function stashProjectNotice(projectId: string, message: string): void {
  try {
    sessionStorage.setItem(
      PROJECT_NOTICE_KEY,
      JSON.stringify({ id: projectId, message: message.slice(0, 300) })
    );
  } catch {
    // Storage can be blocked in private windows; the notice is optional.
  }
}

/** Read the pending message for this page and clear it so it only shows once. */
export function takeProjectNotice(projectId?: string): string | null {
  try {
    const raw = sessionStorage.getItem(PROJECT_NOTICE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PROJECT_NOTICE_KEY);

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || typeof parsed.message !== "string") return null;
    if (projectId !== undefined && parsed.id !== projectId) return null;
    return parsed.message || null;
  } catch {
    return null;
  }
}

/** Build the contents of a `.blissweb` file. */
export function writeProjectFile(doc: WebDoc, exportedAt = new Date()): string {
  return JSON.stringify(
    {
      format: WEBSITE_FILE_FORMAT,
      version: WEBSITE_FILE_VERSION,
      app: "BlissPlayStudio",
      exportedAt: exportedAt.toISOString(),
      doc,
    },
    null,
    2
  );
}
