// ─────────────────────────────────────────────────────────────
// Code Lab project model helpers: sanitising, tree walking,
// target/selector calculation and immutable edits.
// ─────────────────────────────────────────────────────────────

import { uid } from "@/lib/id";
import { getLabBlockDef, makeLabBlock } from "./registry";
import type { LabBlock, LabBlockDef, LabProject, LabTarget } from "./types";
import {
  MAX_BLOCKS,
  MAX_DEPTH,
  MAX_TEXT,
  MAX_LONG_TEXT,
  safeCssColor,
  safeImageSrc,
  safeNumber,
  safeText,
  stripControl,
} from "./safety";

export function emptyProject(): LabProject {
  return { version: 1, title: "My Code Lab page", blocks: [] };
}

export function starterProject(): LabProject {
  // Fixed ids keep the server-rendered starter page identical to the
  // client's first render, so React does not report a hydration mismatch.
  const heading = makeLabBlock("html_heading", "b_starter_heading");
  const paragraph = makeLabBlock("html_paragraph", "b_starter_paragraph");
  const color = makeLabBlock("css_color", "b_starter_color");
  const log = makeLabBlock("js_console", "b_starter_console");
  if (!heading || !paragraph || !color || !log) return emptyProject();
  heading.fields.text = "My first page";
  paragraph.fields.text = "I built this with real HTML, CSS and JavaScript.";
  color.fields.color = "#4c97ff";
  log.fields.text = "Hello from my page!";
  return {
    version: 1,
    title: "My first page",
    blocks: [heading, paragraph, color, log],
  };
}

export function cleanId(id: unknown): string {
  const raw = typeof id === "string" ? id : "";
  return /^[A-Za-z0-9_-]{1,80}$/.test(raw) ? raw : uid("b");
}

function cleanFieldValue(def: LabBlockDef, fieldId: string, value: unknown): string {
  const field = def.fields.find((f) => f.id === fieldId);
  if (!field) return "";
  const raw = stripControl(typeof value === "string" ? value : "");
  switch (field.kind) {
    case "number": {
      const fallback = safeNumber(field.default, 0, field.min ?? -999999, field.max ?? 999999);
      return String(safeNumber(raw, fallback, field.min ?? -999999, field.max ?? 999999));
    }
    case "color":
      return safeCssColor(raw || field.default);
    case "select":
      return field.options?.some((option) => option.value === raw)
        ? raw
        : field.default;
    case "file":
      return safeImageSrc(raw);
    case "longtext":
      return safeText(raw, Math.min(field.maxLength ?? MAX_LONG_TEXT, MAX_LONG_TEXT));
    default:
      return safeText(raw, Math.min(field.maxLength ?? MAX_TEXT, MAX_TEXT));
  }
}

interface SanitizeState {
  count: number;
  ids: Set<string>;
}

function sanitizeBlock(
  raw: unknown,
  state: SanitizeState,
  depth: number
): LabBlock | null {
  if (!raw || typeof raw !== "object" || depth > MAX_DEPTH) return null;
  if (state.count >= MAX_BLOCKS) return null;
  const candidate = raw as Partial<LabBlock>;
  if (typeof candidate.type !== "string") return null;
  const def = getLabBlockDef(candidate.type);
  if (!def) return null;

  state.count += 1;
  let id = cleanId(candidate.id);
  while (state.ids.has(id)) id = uid("b");
  state.ids.add(id);

  const rawFields =
    candidate.fields && typeof candidate.fields === "object"
      ? (candidate.fields as Record<string, unknown>)
      : {};
  const fields: Record<string, string> = {};
  for (const field of def.fields) {
    fields[field.id] = cleanFieldValue(def, field.id, rawFields[field.id]);
  }

  const rawChildren = Array.isArray(candidate.children) ? candidate.children : [];
  let children: LabBlock[] = [];
  if (def.wrapper) {
    for (const child of rawChildren) {
      const clean = sanitizeBlock(child, state, depth + 1);
      if (clean) children.push(clean);
    }
  }

  let elseChildren: LabBlock[] | undefined;
  if (def.hasElse) {
    elseChildren = [];
    const rawElse = Array.isArray(candidate.elseChildren)
      ? candidate.elseChildren
      : [];
    for (const child of rawElse) {
      const clean = sanitizeBlock(child, state, depth + 1);
      if (clean) elseChildren.push(clean);
    }
  }

  return {
    id,
    type: def.type,
    fields,
    children,
    ...(def.hasElse ? { elseChildren } : {}),
  };
}

/** Validate + cap a project. Unknown blocks and unknown fields are dropped. */
export function sanitizeProject(raw: unknown): LabProject {
  const source =
    raw && typeof raw === "object" ? (raw as Partial<LabProject>) : {};
  const state: SanitizeState = { count: 0, ids: new Set() };
  const blocks: LabBlock[] = [];
  if (Array.isArray(source.blocks)) {
    for (const block of source.blocks) {
      const clean = sanitizeBlock(block, state, 0);
      if (clean) blocks.push(clean);
    }
  }
  return {
    version: 1,
    title: safeText(source.title ?? "My Code Lab page", 80) || "My Code Lab page",
    blocks,
  };
}

export function countBlocks(blocks: LabBlock[]): number {
  let total = 0;
  for (const block of blocks) {
    total += 1;
    total += countBlocks(block.children ?? []);
    total += countBlocks(block.elseChildren ?? []);
    if (total > MAX_BLOCKS * 2) return total;
  }
  return total;
}

export interface BlockLocation {
  block: LabBlock;
  list: LabBlock[];
  index: number;
  parent?: LabBlock;
  branch: "children" | "elseChildren";
}

export function findBlockLocation(
  blocks: LabBlock[],
  id: string,
  parent?: LabBlock,
  branch: "children" | "elseChildren" = "children"
): BlockLocation | null {
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.id === id) return { block, list: blocks, index: i, parent, branch };
    const inChildren = findBlockLocation(block.children ?? [], id, block, "children");
    if (inChildren) return inChildren;
    if (block.elseChildren) {
      const inElse = findBlockLocation(block.elseChildren, id, block, "elseChildren");
      if (inElse) return inElse;
    }
  }
  return null;
}

export function findBlock(blocks: LabBlock[], id: string): LabBlock | null {
  return findBlockLocation(blocks, id)?.block ?? null;
}

export function walkBlocks(
  blocks: LabBlock[],
  visit: (block: LabBlock, depth: number, parent?: LabBlock) => void,
  depth = 0,
  parent?: LabBlock
): void {
  for (const block of blocks) {
    visit(block, depth, parent);
    walkBlocks(block.children ?? [], visit, depth + 1, block);
    if (block.elseChildren) {
      walkBlocks(block.elseChildren, visit, depth + 1, block);
    }
  }
}

/** Every block in document order (depth first). */
export function flattenBlocks(blocks: LabBlock[]): LabBlock[] {
  const out: LabBlock[] = [];
  walkBlocks(blocks, (block) => out.push(block));
  return out;
}

export function cloneProject(project: LabProject): LabProject {
  return typeof structuredClone === "function"
    ? structuredClone(project)
    : JSON.parse(JSON.stringify(project));
}

export function removeBlock(project: LabProject, id: string): LabProject {
  const next = cloneProject(project);
  const location = findBlockLocation(next.blocks, id);
  if (!location) return next;
  location.list.splice(location.index, 1);
  return next;
}

export function updateBlockFields(
  project: LabProject,
  id: string,
  fields: Record<string, string>
): LabProject {
  const next = cloneProject(project);
  const location = findBlockLocation(next.blocks, id);
  if (!location) return next;
  const def = getLabBlockDef(location.block.type);
  if (!def) return next;
  const cleaned = sanitizeProject({
    ...next,
    blocks: [
      {
        ...location.block,
        fields: { ...location.block.fields, ...fields },
      },
    ],
  }).blocks[0];
  if (cleaned) location.block.fields = cleaned.fields;
  return next;
}

export function moveInList(
  project: LabProject,
  id: string,
  direction: -1 | 1
): LabProject {
  const next = cloneProject(project);
  const location = findBlockLocation(next.blocks, id);
  if (!location) return next;
  const target = location.index + direction;
  if (target < 0 || target >= location.list.length) return next;
  const [block] = location.list.splice(location.index, 1);
  location.list.splice(target, 0, block);
  return next;
}

export function moveAcrossParent(
  project: LabProject,
  id: string,
  direction: -1 | 1
): LabProject {
  const next = cloneProject(project);
  const location = findBlockLocation(next.blocks, id);
  if (!location || !location.parent) return next;
  const parent = location.parent;
  const parentLocation = findBlockLocation(next.blocks, parent.id);
  if (!parentLocation) return next;
  const siblings = parentLocation.list;
  location.list.splice(location.index, 1);
  const insertAt = Math.max(
    0,
    Math.min(siblings.length, parentLocation.index + (direction === -1 ? 0 : 1))
  );
  siblings.splice(insertAt, 0, location.block);
  return next;
}

export function moveIntoPreviousWrapper(
  project: LabProject,
  id: string
): LabProject {
  const next = cloneProject(project);
  const location = findBlockLocation(next.blocks, id);
  if (!location || location.index === 0) return next;
  const previous = location.list[location.index - 1];
  const previousDef = getLabBlockDef(previous.type);
  if (!previousDef?.wrapper || previousDef.wrapper === "html") return next;
  location.list.splice(location.index, 1);
  previous.children.push(location.block);
  return next;
}

/** Remove a block and return both the new project and the removed block. */
export function detachBlock(
  project: LabProject,
  id: string
): { project: LabProject; block: LabBlock | null } {
  const next = cloneProject(project);
  const location = findBlockLocation(next.blocks, id);
  if (!location) return { project: next, block: null };
  const [block] = location.list.splice(location.index, 1);
  return { project: next, block };
}

/** Insert a block into a list by id of the list owner / root. */
export function insertBlock(
  project: LabProject,
  block: LabBlock,
  parentId: string | null,
  index?: number,
  branch: "children" | "elseChildren" = "children"
): LabProject {
  const next = cloneProject(project);
  const targetList = parentId
    ? (() => {
        const parent = findBlock(next.blocks, parentId);
        if (!parent) return next.blocks;
        if (branch === "elseChildren") {
          parent.elseChildren = parent.elseChildren ?? [];
          return parent.elseChildren;
        }
        return parent.children;
      })()
    : next.blocks;
  const at =
    index === undefined ? targetList.length : Math.max(0, Math.min(targetList.length, index));
  targetList.splice(at, 0, block);
  return next;
}

// ── HTML selectors for attached CSS / JS ─────────────────────

interface HtmlNode {
  block: LabBlock;
  def: LabBlockDef;
  tag: string;
  path: string[];
  siblings: HtmlNode[];
}

function collectHtml(
  blocks: LabBlock[],
  parentPath: string[] = [],
  parent?: HtmlNode
): HtmlNode[] {
  const nodes: HtmlNode[] = [];
  const counts = new Map<string, number>();
  for (const block of blocks) {
    const def = getLabBlockDef(block.type);
    if (!def || def.category !== "html") continue;
    const tag = def.tag ?? "div";
    const n = (counts.get(tag) ?? 0) + 1;
    counts.set(tag, n);
    const node: HtmlNode = {
      block,
      def,
      tag,
      path: [...parentPath, `${tag}:nth-of-type(${n})`],
      siblings: [],
    };
    node.siblings = collectHtml(block.children ?? [], node.path, node);
    if (parent) parent.siblings.push(node);
    nodes.push(node);
  }
  return nodes;
}

function flattenHtml(nodes: HtmlNode[]): HtmlNode[] {
  const out: HtmlNode[] = [];
  const walk = (list: HtmlNode[]) => {
    for (const node of list) {
      out.push(node);
      walk(node.siblings);
    }
  };
  walk(nodes);
  return out;
}

/**
 * Calculate a readable but unambiguous selector for every HTML block.
 * A globally unique tag gets `h1`; duplicates get a full
 * `section:nth-of-type(1) > h2:nth-of-type(2)` path.
 */
export function computeTargets(project: LabProject): {
  targets: LabTarget[];
  byId: Record<string, LabTarget>;
} {
  const roots = collectHtml(project.blocks);
  const all = flattenHtml(roots);
  const tagCounts = new Map<string, number>();
  for (const node of all) {
    tagCounts.set(node.tag, (tagCounts.get(node.tag) ?? 0) + 1);
  }
  const targets = all.map((node) => {
    const unique = (tagCounts.get(node.tag) ?? 0) === 1;
    const selector = unique ? node.tag : node.path.join(" > ");
    return {
      blockId: node.block.id,
      type: node.block.type,
      tag: node.tag,
      selector,
      label: node.def.label,
      codeName: node.def.codeName,
    } satisfies LabTarget;
  });
  const byId = Object.fromEntries(targets.map((target) => [target.blockId, target]));
  return { targets, byId };
}

/** Nearest HTML block above `id` in script order (siblings before descendants). */
export function nearestHtmlAbove(
  project: LabProject,
  id: string
): LabTarget | null {
  const location = findBlockLocation(project.blocks, id);
  if (!location) return null;
  const byId = computeTargets(project).byId;

  let current: BlockLocation | null = location;
  while (current) {
    for (let i = current.index - 1; i >= 0; i -= 1) {
      const candidate = current.list[i];
      const def = getLabBlockDef(candidate.type);
      if (def?.category === "html") {
        return byId[candidate.id] ?? null;
      }
    }
    if (!current.parent) return null;
    const parentDef = getLabBlockDef(current.parent.type);
    if (parentDef?.category === "html") {
      return byId[current.parent.id] ?? null;
    }
    current = findBlockLocation(project.blocks, current.parent.id);
  }
  return null;
}
