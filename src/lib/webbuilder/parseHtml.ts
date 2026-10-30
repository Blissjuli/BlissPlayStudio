// Convert a safe, documented subset of pasted HTML into Builder blocks.
//
// This is intentionally conservative: unknown elements and event-handler
// attributes are rejected with a readable message, and the caller keeps the
// original code so nothing is silently destroyed. It is not a perfect
// round-trip of generated HTML; it turns hand-written HTML into editable
// blocks for the common structural, text, media and form elements.

import { uid } from "@/lib/id";
import { safeCssValue, safeUrl } from "./code";
import { MAX_NODES, type NodeStyle, type WebNode, type WebNodeType } from "./types";

const MAX_DEPTH = 24;
const MAX_TEXT = 5000;

const CONTAINER_TAGS: Record<string, WebNodeType> = {
  section: "section",
  article: "section",
  main: "section",
  header: "section",
  aside: "section",
  div: "section",
  form: "form",
  nav: "navbar",
  footer: "footer",
  thead: "section",
  tbody: "section",
  tfoot: "section",
  tr: "section",
  ul: "section",
  ol: "section",
  table: "section",
};

const TEXT_TAGS: Record<string, WebNodeType> = {
  p: "paragraph",
  blockquote: "paragraph",
  pre: "paragraph",
  span: "paragraph",
  li: "paragraph",
  th: "paragraph",
  td: "paragraph",
  figcaption: "paragraph",
  caption: "paragraph",
};

const HEADING_TAGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);
const ALLOWED_INPUT_TYPES = new Set([
  "text",
  "email",
  "password",
  "tel",
  "number",
  "search",
]);

export class HtmlParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HtmlParseError";
  }
}

interface ParseContext {
  count: number;
  usedIds: Set<string>;
  domIdToNode: Map<string, string>;
}

function cleanText(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .slice(0, MAX_TEXT);
}

function uniqueId(preferred: string | null, context: ParseContext): string {
  const safe = (preferred ?? "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (safe && safe.length <= 64 && !context.usedIds.has(safe)) {
    context.usedIds.add(safe);
    return safe;
  }
  const id = uid("n");
  context.usedIds.add(id);
  return id;
}

function styleFrom(element: HTMLElement): NodeStyle {
  const style: NodeStyle = {};
  const inline = element.style;
  const color = safeCssValue(inline.color);
  if (color) style.color = color;
  const background = safeCssValue(inline.backgroundColor);
  if (background) style.background = background;
  const width = safeCssValue(inline.width);
  if (width) style.width = width;
  const margin = safeCssValue(inline.margin);
  if (margin) style.margin = margin;
  if (inline.fontSize.endsWith("px")) {
    const size = Math.round(parseFloat(inline.fontSize));
    if (Number.isFinite(size) && size >= 8 && size <= 200) style.fontSize = size;
  }
  const weight = Number(inline.fontWeight);
  if (Number.isFinite(weight) && weight >= 100 && weight <= 900) {
    style.fontWeight = weight;
  }
  if (inline.padding.endsWith("px")) {
    const padding = Math.round(parseFloat(inline.padding));
    if (Number.isFinite(padding) && padding >= 0 && padding <= 400) style.padding = padding;
  }
  if (inline.borderRadius.endsWith("px")) {
    const radius = Math.round(parseFloat(inline.borderRadius));
    if (Number.isFinite(radius) && radius >= 0 && radius <= 200) style.radius = radius;
  }
  if (inline.textAlign === "left" || inline.textAlign === "center" || inline.textAlign === "right") {
    style.align = inline.textAlign;
  }
  if (inline.gap.endsWith("px")) {
    const gap = Math.round(parseFloat(inline.gap));
    if (Number.isFinite(gap) && gap >= 0 && gap <= 200) style.gap = gap;
  }
  if (inline.display === "flex" || inline.display === "grid") {
    if (inline.flexDirection === "row") style.direction = "row";
    if (inline.flexDirection === "column") style.direction = "column";
  }
  return style;
}

function assertSafeAttributes(element: Element): void {
  for (const attribute of Array.from(element.attributes)) {
    const name = attribute.name.toLowerCase();
    if (name.startsWith("on")) {
      throw new HtmlParseError(
        `The ${element.tagName.toLowerCase()} element uses the “${name}” event attribute. Move that JavaScript into the Code tab instead.`
      );
    }
    if (name === "style") continue;
    if (name === "href" || name === "src" || name === "action" || name === "formaction") {
      const value = attribute.value.trim();
      if (value && value !== "#" && !safeUrl(value)) {
        throw new HtmlParseError(
          `“${value.slice(0, 60)}” is not a safe address. Use https://, mailto:, a #fragment, or a data: image.`
        );
      }
    }
  }
}

function convertElement(element: Element, depth: number, context: ParseContext): WebNode[] {
  if (depth > MAX_DEPTH) {
    throw new HtmlParseError("That HTML is nested too deeply to convert safely.");
  }
  context.count += 1;
  if (context.count > MAX_NODES) {
    throw new HtmlParseError(`This page would have more than ${MAX_NODES} blocks, which is the limit.`);
  }

  const tag = element.tagName.toLowerCase();
  if (["script", "style", "noscript", "iframe", "object", "embed", "svg", "video", "audio", "canvas"].includes(tag)) {
    throw new HtmlParseError(
      `<${tag}> cannot be converted into blocks. Remove it, or keep using it inside Code Lab.`
    );
  }

  assertSafeAttributes(element);
  const style = styleFrom(element as HTMLElement);
  const base = { id: uniqueId(element.getAttribute("id"), context), style, children: [] as WebNode[] };

  if (HEADING_TAGS.has(tag)) {
    const level = Math.min(3, Math.max(1, Number(tag.slice(1)) || 2)) as 1 | 2 | 3;
    return [{ ...base, type: "heading", text: cleanText(element.textContent), level }];
  }

  if (tag === "a") {
    return [
      {
        ...base,
        type: "link",
        text: cleanText(element.textContent) || element.getAttribute("href") || "Link",
        href: safeUrl(element.getAttribute("href") ?? "") || "#",
      },
    ];
  }

  if (tag === "img") {
    return [
      {
        ...base,
        type: "image",
        src: safeUrl(element.getAttribute("src") ?? ""),
        alt: cleanText(element.getAttribute("alt")),
      },
    ];
  }

  if (tag === "button") {
    return [
      {
        ...base,
        type: "button",
        text: cleanText(element.textContent) || "Button",
        style: { background: "#6246f5", color: "#f7f5ff", padding: 12, radius: 10, fontWeight: 700, ...style },
      },
    ];
  }

  if (tag === "label") {
    const node: WebNode = {
      ...base,
      type: "label",
      text: cleanText(element.textContent) || "Field label",
      htmlFor: element.getAttribute("for") ?? undefined,
    };
    return [node];
  }

  if (tag === "input") {
    const rawType = (element.getAttribute("type") ?? "text").toLowerCase();
    if (rawType === "checkbox") {
      return [
        {
          ...base,
          type: "checkbox",
          text: cleanText(element.getAttribute("aria-label")) || "I agree",
          required: element.hasAttribute("required"),
        },
      ];
    }
    if (!ALLOWED_INPUT_TYPES.has(rawType)) {
      throw new HtmlParseError(
        `Input type “${rawType}” is not supported yet. Use text, email, password, tel, number or search.`
      );
    }
    const node: WebNode = {
      ...base,
      type: "input",
      inputType: rawType as WebNode["inputType"],
      placeholder: cleanText(element.getAttribute("placeholder")) || undefined,
      name: cleanText(element.getAttribute("name")) || undefined,
      autocomplete: (element.getAttribute("autocomplete") ?? "").replace(/[^a-zA-Z-]/g, "") || undefined,
      required: element.hasAttribute("required"),
    };
    const rawId = element.getAttribute("id");
    if (rawId) context.domIdToNode.set(rawId, node.id);
    return [node];
  }

  if (tag === "textarea") {
    const node: WebNode = {
      ...base,
      type: "textarea",
      placeholder: cleanText(element.getAttribute("placeholder")) || undefined,
      name: cleanText(element.getAttribute("name")) || undefined,
      rows: Math.max(2, Math.min(12, Number(element.getAttribute("rows")) || 4)),
      required: element.hasAttribute("required"),
    };
    const rawId = element.getAttribute("id");
    if (rawId) context.domIdToNode.set(rawId, node.id);
    return [node];
  }

  if (tag === "br" || tag === "hr") {
    return tag === "hr" ? [{ ...base, type: "divider" }] : [];
  }

  const type = CONTAINER_TAGS[tag] ?? TEXT_TAGS[tag];
  if (!type) {
    throw new HtmlParseError(
      `<${tag}> is not supported yet. Remove it, or rebuild that part with Builder blocks.`
    );
  }

  const node: WebNode = { ...base, type };

  if (type === "navbar") {
    node.text = cleanText(element.querySelector("strong, b, .brand")?.textContent) || "My site";
  } else if (type === "footer") {
    node.text = cleanText(element.textContent) || "© 2026 My site";
    return [node];
  } else if (type === "paragraph") {
    node.text = cleanText(element.textContent);
  }

  if (type !== "paragraph") {
    for (const child of Array.from(element.children)) {
      node.children.push(...convertElement(child, depth + 1, context));
    }
  }

  // A list item or table cell that contains text but no child elements.
  if (type === "paragraph" && !node.text) {
    node.text = cleanText(element.textContent) || "";
  }

  return [node];
}

export interface ParsedBlocks {
  nodes: WebNode[];
  warnings: string[];
}

/**
 * Parse a fragment of HTML into Builder blocks.
 * Throws HtmlParseError when the markup contains unsupported or unsafe HTML.
 */
export function htmlToBlocks(html: string): ParsedBlocks {
  if (!html.trim()) {
    throw new HtmlParseError("Paste some HTML first.");
  }
  if (typeof DOMParser === "undefined") {
    throw new HtmlParseError("This browser cannot parse HTML right now.");
  }

  const parsed = new DOMParser().parseFromString(html, "text/html");
  const body = parsed.body;
  if (!body || body.querySelector("parsererror")) {
    throw new HtmlParseError("That HTML could not be parsed. Check for an unclosed tag.");
  }

  const context: ParseContext = { count: 0, usedIds: new Set(), domIdToNode: new Map() };
  const nodes: WebNode[] = [];

  for (const child of Array.from(body.children)) {
    nodes.push(...convertElement(child, 0, context));
  }

  // Labels can appear before their input, so resolve for/id links last.
  const resolve = (list: WebNode[]) => {
    for (const node of list) {
      if (node.type === "label" && node.htmlFor) {
        const target = context.domIdToNode.get(node.htmlFor);
        node.htmlFor = target;
        if (!target) delete node.htmlFor;
      }
      resolve(node.children);
    }
  };
  resolve(nodes);

  if (nodes.length === 0) {
    throw new HtmlParseError("That HTML did not contain any supported elements.");
  }

  const warnings: string[] = [];
  if (body.textContent && body.textContent.trim().length > 0) {
    const hasText = nodes.some((node) => node.type !== "image");
    if (!hasText) warnings.push("Only images were found — text outside elements was ignored.");
  }
  const labelless = nodes.some((node) => node.type === "input" && !node.name);
  if (labelless) {
    warnings.push("Some fields have no name. Add one so a real form knows what was sent.");
  }

  return { nodes, warnings };
}
