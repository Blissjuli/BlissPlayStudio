// Real HTML/CSS/JS generation for the website builder.

import type { NodeStyle, WebDoc, WebNode } from "./types";
import { themeColour, themeCss, themeFor } from "./theme";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function safeUrl(value: string | undefined): string {
  const raw = (value ?? "").trim();
  if (!raw) return "";
  if (raw.startsWith("#") || raw.startsWith("/")) return raw;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^mailto:/i.test(raw)) return raw;
  if (/^data:image\/(png|jpeg|gif|webp|svg\+xml);base64,[a-z0-9+/=\s]+$/i.test(raw)) {
    return raw;
  }
  return "";
}

/**
 * Accepts a single CSS value. Rejects anything that could close the
 * declaration or the <style> element, or load a remote resource.
 */
export function safeCssValue(value: string | undefined): string {
  const raw = (value ?? "").trim();
  if (!raw || raw.length > 160) return "";
  if (/[<>{};]/.test(raw)) return "";
  if (/url\s*\(/i.test(raw)) return "";
  if (/expression|javascript:|@import|behavior:/i.test(raw)) return "";
  return raw;
}

function cls(node: WebNode): string {
  return `wb-${node.id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

/** Stable DOM id so a <label for> can point at its input. */
function fieldId(nodeOrId: WebNode | string): string {
  const id = typeof nodeOrId === "string" ? nodeOrId : nodeOrId.id;
  return `wb-field-${id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

function declarations(style: NodeStyle): string[] {
  const out: string[] = [];
  const background = themeColour(safeCssValue(style.background));
  const color = themeColour(safeCssValue(style.color));
  const width = safeCssValue(style.width);
  const margin = safeCssValue(style.margin);
  if (background) out.push(`background:${background}`);
  if (color) out.push(`color:${color}`);
  if (style.fontSize) out.push(`font-size:${style.fontSize}px`);
  if (style.fontWeight) out.push(`font-weight:${style.fontWeight}`);
  if (style.padding !== undefined) out.push(`padding:${style.padding}px`);
  if (style.radius !== undefined) out.push(`border-radius:${style.radius}px`);
  if (style.align) out.push(`text-align:${style.align}`);
  if (width) out.push(`width:${width}`);
  if (style.gap !== undefined) out.push(`gap:${style.gap}px`);
  if (!style.grid && (style.gap !== undefined || style.direction)) {
    out.push("display:flex", `flex-direction:${style.direction ?? "column"}`);
  }
  if (margin) out.push(`margin:${margin}`);
  if (style.grid) out.push(`display:grid`, `grid-template-columns:repeat(${style.grid}, minmax(0, 1fr))`);
  if (style.border) out.push("border:1px solid var(--wb-border)");
  return out;
}

function styleRule(node: WebNode): string {
  const decls = declarations(node.style);
  return decls.length ? `.${cls(node)} { ${decls.join("; ")}; }` : "";
}

function renderNode(node: WebNode, depth: number, labelled: Set<string>): string {
  const pad = "  ".repeat(depth);
  const klass = cls(node);
  const text = escapeHtml(node.text ?? "");
  const kids = node.children
    .map((child) => renderNode(child, depth + 1, labelled))
    .join("\n");

  const wrap = (tag: string, inner: string, attrs = "") =>
    `${pad}<${tag}${attrs} class="${klass}" data-wb-id="${node.id}">${inner}${
      inner.includes("\n") ? `\n${pad}` : ""
    }</${tag}>`;

  switch (node.type) {
    case "heading": {
      const tag = `h${node.level ?? 2}`;
      return `${pad}<${tag} class="${klass}" data-wb-id="${node.id}">${text}</${tag}>`;
    }
    case "paragraph":
      return `${pad}<p class="${klass}" data-wb-id="${node.id}">${text}</p>`;
    case "button":
      return `${pad}<button type="button" class="${klass}" data-wb-id="${node.id}">${text}</button>`;
    case "link":
      return `${pad}<a class="${klass}" data-wb-id="${node.id}" href="${escapeHtml(safeUrl(node.href) || "#")}">${text}</a>`;
    case "image":
      return `${pad}<img class="${klass}" data-wb-id="${node.id}" src="${escapeHtml(safeUrl(node.src))}" alt="${escapeHtml(
        node.alt ?? ""
      )}" />`;
    case "label":
      return `${pad}<label class="${klass}" data-wb-id="${node.id}" for="${
        node.htmlFor ? fieldId(node.htmlFor) : ""
      }">${text}</label>`;
    case "input": {
      const required = node.required !== false ? " required" : "";
      const name = node.name ? ` name="${escapeHtml(node.name)}"` : "";
      const autocomplete = node.autocomplete
        ? ` autocomplete="${escapeHtml(node.autocomplete.replace(/[^a-zA-Z-]/g, ""))}"`
        : "";
      const aria = labelled.has(node.id)
        ? ""
        : ` aria-label="${escapeHtml(node.name || node.placeholder || "Form field")}"`;
      return `${pad}<input class="${klass}" data-wb-id="${node.id}" id="${fieldId(node)}" type="${
        node.inputType ?? "text"
      }"${name}${autocomplete} placeholder="${escapeHtml(
        node.placeholder ?? ""
      )}"${required}${aria} />`;
    }
    case "textarea": {
      const required = node.required !== false ? " required" : "";
      const name = node.name ? ` name="${escapeHtml(node.name)}"` : "";
      const aria = labelled.has(node.id)
        ? ""
        : ` aria-label="${escapeHtml(node.name || node.placeholder || "Message")}"`;
      return `${pad}<textarea class="${klass}" data-wb-id="${node.id}" id="${fieldId(node)}"${
        node.placeholder ? ` placeholder="${escapeHtml(node.placeholder)}"` : ""
      } rows="${Math.max(2, Math.min(12, node.rows ?? 4))}"${name}${required}${aria}></textarea>`;
    }
    case "checkbox":
      return `${pad}<label class="${klass}" data-wb-id="${node.id}"><input type="checkbox"${
        node.required ? " required" : ""
      } /> ${text}</label>`;
    case "divider":
      return `${pad}<hr class="${klass}" data-wb-id="${node.id}" />`;
    case "navbar":
      return `${pad}<nav class="${klass}" data-wb-id="${node.id}">\n${pad}  <span class="wb-brand">${text}</span>\n${pad}  <div class="wb-links">\n${kids}\n${pad}  </div>\n${pad}</nav>`;
    case "footer":
      return `${pad}<footer class="${klass}" data-wb-id="${node.id}">\n${pad}  <p>${text}</p>\n${kids}\n${pad}</footer>`;
    case "form":
      return `${pad}<form class="${klass}" data-wb-id="${node.id}">\n${kids}\n${pad}</form>`;
    case "card":
      return wrap("div", `\n${kids}\n${pad}`);
    case "section":
    default:
      return wrap("section", `\n${kids}\n${pad}`);
  }
}

function renderCss(nodes: WebNode[], doc: WebDoc): string {
  const theme = themeFor(doc);
  const rules: string[] = [
    themeCss(theme),
    "*, *::before, *::after { box-sizing: border-box; }",
    "body { margin: 0; line-height: 1.6; }",
    ".wb-page { max-width: 960px; margin: 0 auto; padding: 24px; display: flex; flex-direction: column; gap: 20px; }",
    "h1, h2, h3, p { margin: 0; }",
    "img { max-width: 100%; display: block; }",
    "input[type='text'], input[type='email'], input[type='password'], input[type='tel'], input[type='number'], input[type='search'], textarea { display: block; width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid var(--wb-border); background: var(--wb-panel); color: var(--wb-text); font: inherit; }",
    "textarea { min-height: 96px; resize: vertical; }",
    "label { display: block; font-size: 14px; font-weight: 600; color: var(--wb-text); }",
    "input:focus-visible, textarea:focus-visible, button:focus-visible, a:focus-visible { outline: 2px solid var(--wb-accent); outline-offset: 2px; }",
    "button { cursor: pointer; font: inherit; }",
    ".wb-brand { font-weight: 800; }",
    ".wb-links { display: flex; flex-wrap: wrap; gap: 18px; }",
    ".wb-form-msg { font-size: 13px; color: var(--wb-accent); }",
  ];

  const add = (node: WebNode) => {
    const rule = styleRule(node);
    if (rule) rules.push(rule);
    if (node.type === "navbar") {
      rules.push(
        `.${cls(node)} { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px; }`
      );
      rules.push(`.${cls(node)} .wb-links a { text-decoration: none; }`);
    }
    if (node.type === "form") {
      rules.push(`.${cls(node)} { display: flex; flex-direction: column; gap: 12px; }`);
      rules.push(`.${cls(node)} button { width: 100%; }`);
    }
    if (node.type === "checkbox") {
      rules.push(`.${cls(node)} { display: flex; align-items: center; gap: 8px; font-size: 14px; }`);
    }
    if (node.type === "card") {
      const fallback: string[] = [];
      if (!node.style.background) fallback.push("background:var(--wb-surface)");
      if (!node.style.border) fallback.push("border:1px solid var(--wb-border)");
      if (fallback.length > 0) rules.push(`.${cls(node)} { ${fallback.join("; ")}; }`);
    }
    if (node.type === "divider") {
      rules.push(`.${cls(node)} { border: 0; border-top: 1px solid var(--wb-border); width: 100%; }`);
    }
    if (node.type === "button") {
      rules.push(
        `.${cls(node)}:hover { filter: brightness(1.08); }`
      );
    }
    node.children.forEach(add);
  };

  nodes.forEach(add);
  return rules.join("\n");
}

function renderJs(nodes: WebNode[]): string {
  let hasForm = false;
  const scan = (list: WebNode[]) => {
    for (const node of list) {
      if (node.type === "form") hasForm = true;
      scan(node.children);
    }
  };
  scan(nodes);
  if (!hasForm) return "// This page does not need JavaScript yet.";

  return `// Friendly check for the practice forms on this page.
document.querySelectorAll("form").forEach((form) => {
  const message = document.createElement("p");
  message.className = "wb-form-msg";
  message.setAttribute("role", "status");
  message.setAttribute("aria-live", "polite");
  form.appendChild(message);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const fields = [...form.querySelectorAll("input, textarea")];
    const empty = fields.some((field) =>
      field.type === "checkbox" ? field.required && !field.checked : !field.value.trim()
    );
    message.textContent = empty
      ? "Please fill in every required field."
      : "Looks good — this demo form is ready to connect to a server.";
  });
});`;
}

export interface BuiltCode {
  html: string;
  css: string;
  js: string;
  full: string;
}

export function buildCode(doc: WebDoc): BuiltCode {
  const labelled = new Set<string>();
  const collect = (list: WebNode[]) => {
    for (const item of list) {
      if (item.type === "label" && item.htmlFor) labelled.add(item.htmlFor);
      collect(item.children);
    }
  };
  collect(doc.nodes);
  const body = doc.nodes.map((node) => renderNode(node, 2, labelled)).join("\n");
  const html = `<main class="wb-page">\n${body}\n</main>`;
  const css = renderCss(doc.nodes, doc);
  const js = renderJs(doc.nodes);

  const full = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(doc.name)}</title>
  <style>
${css
  .split("\n")
  .map((line) => `    ${line}`)
  .join("\n")}
  </style>
</head>
<body>
${html
  .split("\n")
  .map((line) => `  ${line}`)
  .join("\n")}
  <script>
${js
  .split("\n")
  .map((line) => `    ${line}`)
  .join("\n")}
  </script>
</body>
</html>`;

  return { html, css, js, full };
}
