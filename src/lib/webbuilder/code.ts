// Real HTML/CSS/JS generation for the website builder.

import type { NodeStyle, WebDoc, WebNode } from "./types";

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

function declarations(style: NodeStyle): string[] {
  const out: string[] = [];
  const background = safeCssValue(style.background);
  const color = safeCssValue(style.color);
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
  if (style.gap !== undefined && !style.grid) {
    out.push("display:flex", "flex-direction:column");
  }
  if (margin) out.push(`margin:${margin}`);
  if (style.grid) out.push(`display:grid`, `grid-template-columns:repeat(${style.grid}, minmax(0, 1fr))`);
  if (style.border) out.push("border:1px solid #30264f");
  return out;
}

function styleRule(node: WebNode): string {
  const decls = declarations(node.style);
  return decls.length ? `.${cls(node)} { ${decls.join("; ")}; }` : "";
}

function renderNode(node: WebNode, depth: number): string {
  const pad = "  ".repeat(depth);
  const klass = cls(node);
  const text = escapeHtml(node.text ?? "");
  const kids = node.children
    .map((child) => renderNode(child, depth + 1))
    .join("\n");

  const wrap = (tag: string, inner: string, attrs = "") =>
    `${pad}<${tag}${attrs} class="${klass}">${inner}${
      inner.includes("\n") ? `\n${pad}` : ""
    }</${tag}>`;

  switch (node.type) {
    case "heading": {
      const tag = `h${node.level ?? 2}`;
      return `${pad}<${tag} class="${klass}">${text}</${tag}>`;
    }
    case "paragraph":
      return `${pad}<p class="${klass}">${text}</p>`;
    case "button":
      return `${pad}<button type="button" class="${klass}">${text}</button>`;
    case "link":
      return `${pad}<a class="${klass}" href="${escapeHtml(safeUrl(node.href) || "#")}">${text}</a>`;
    case "image":
      return `${pad}<img class="${klass}" src="${escapeHtml(safeUrl(node.src))}" alt="${escapeHtml(
        node.alt ?? ""
      )}" />`;
    case "input":
      return `${pad}<input class="${klass}" type="${node.inputType ?? "text"}" placeholder="${escapeHtml(
        node.placeholder ?? ""
      )}" aria-label="${escapeHtml(node.placeholder ?? "Field")}" required />`;
    case "checkbox":
      return `${pad}<label class="${klass}"><input type="checkbox" /> ${text}</label>`;
    case "divider":
      return `${pad}<hr class="${klass}" />`;
    case "navbar":
      return `${pad}<nav class="${klass}">\n${pad}  <span class="wb-brand">${text}</span>\n${pad}  <div class="wb-links">\n${kids}\n${pad}  </div>\n${pad}</nav>`;
    case "footer":
      return `${pad}<footer class="${klass}">\n${pad}  <p>${text}</p>\n${kids}\n${pad}</footer>`;
    case "form":
      return `${pad}<form class="${klass}">\n${kids}\n${pad}</form>`;
    case "card":
      return wrap("div", `\n${kids}\n${pad}`);
    case "section":
    default:
      return wrap("section", `\n${kids}\n${pad}`);
  }
}

function renderCss(nodes: WebNode[]): string {
  const rules: string[] = [
    "*, *::before, *::after { box-sizing: border-box; }",
    "body { margin: 0; font-family: Inter, ui-sans-serif, system-ui, sans-serif; background: #080710; color: #f7f5ff; line-height: 1.6; }",
    ".wb-page { max-width: 960px; margin: 0 auto; padding: 24px; display: flex; flex-direction: column; gap: 20px; }",
    "h1, h2, h3, p { margin: 0; }",
    "img { max-width: 100%; display: block; }",
    "a { color: #9d7bff; }",
    "input[type='text'], input[type='email'], input[type='password'] { display: block; width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #30264f; background: #19152d; color: #f7f5ff; font: inherit; }",
    "input:focus-visible, button:focus-visible, a:focus-visible { outline: 2px solid #9d7bff; outline-offset: 2px; }",
    "button { cursor: pointer; font: inherit; }",
    ".wb-brand { font-weight: 800; }",
    ".wb-links { display: flex; flex-wrap: wrap; gap: 18px; }",
    ".wb-form-msg { font-size: 13px; color: #34d399; }",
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
      if (!node.style.background) fallback.push("background:#19152d");
      if (!node.style.border) fallback.push("border:1px solid #30264f");
      if (fallback.length > 0) rules.push(`.${cls(node)} { ${fallback.join("; ")}; }`);
    }
    if (node.type === "divider") {
      rules.push(`.${cls(node)} { border: 0; border-top: 1px solid #30264f; width: 100%; }`);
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
  form.appendChild(message);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const empty = [...form.querySelectorAll("input")].some(
      (input) => input.type !== "checkbox" && !input.value.trim()
    );
    message.textContent = empty
      ? "Please fill in every field."
      : "Looks good — this form is ready to connect.";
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
  const body = doc.nodes.map((node) => renderNode(node, 2)).join("\n");
  const html = `<main class="wb-page">\n${body}\n</main>`;
  const css = renderCss(doc.nodes);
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
