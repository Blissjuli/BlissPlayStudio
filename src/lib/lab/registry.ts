// ─────────────────────────────────────────────────────────────
// Code Lab block registry — the single source of truth.
//
// Adding a block = adding one entry below:
//   metadata (category / label / real-code chip)
//   editable fields
//   forward generator (html / css / js)
//   reverse parser (parseHtml / parseCss / parseJs / parseJsHead)
//   a short "What is this?" lesson
//
// The palette, canvas, compiler, parser, code lookup and tests all
// read this registry. No block is hard-coded anywhere else.
// ─────────────────────────────────────────────────────────────

import type {
  LabBlock,
  LabBlockDef,
  LabCategory,
  LabFieldDef,
  LabGenContext,
  LabTrack,
} from "./types";
import {
  safeClassName,
  safeCssColor,
  safeCssName,
  safeCssValue,
  safeIdent,
  safeImageSrc,
  safeNumber,
  safeText,
  safeUrl,
  safeLongText,
} from "./safety";

export interface LabCategoryMeta {
  id: LabCategory;
  label: string;
  color: string;
  dark: string;
  ink: string;
  icon: string;
  blurb: string;
}

export const LAB_CATEGORY_META: Record<LabCategory, LabCategoryMeta> = {
  html: {
    id: "html",
    label: "HTML",
    color: "#ff8c1a",
    dark: "#c25e00",
    ink: "#1b1206",
    icon: "</>",
    blurb: "Structure — what is on the page.",
  },
  css: {
    id: "css",
    label: "CSS",
    color: "#9966ff",
    dark: "#6c3bd1",
    ink: "#120b22",
    icon: "{ }",
    blurb: "Style — how it looks.",
  },
  js: {
    id: "js",
    label: "JavaScript",
    color: "#4c97ff",
    dark: "#2d6bc4",
    ink: "#071426",
    icon: "JS",
    blurb: "Behaviour — what it does.",
  },
};

export const LAB_TRACK_META: Record<LabTrack, { label: string; blurb: string }> = {
  core: { label: "Core", blurb: "HTML, CSS and JavaScript essentials." },
  oop: { label: "Objects", blurb: "Classes, constructors, methods and inheritance." },
};

function f(
  id: string,
  label: string,
  kind: LabFieldDef["kind"],
  def: string,
  extra: Partial<LabFieldDef> = {}
): LabFieldDef {
  return { id, label, kind, default: def, ...extra };
}

function lines(value: string, max = 8): string[] {
  return String(value)
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max);
}

function px(value: string): string {
  return parseFloat(value) ? String(parseFloat(value)) : "0";
}

function argList(raw: string): string {
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 4)
    .map((part) => {
      if (/^-?\d+(\.\d+)?$/.test(part)) return part;
      if (/^(true|false|null)$/.test(part)) return part;
      if (/^[A-Za-z_$][\w$]*$/.test(part)) return part;
      return JSON.stringify(part.replace(/["\\]/g, "").slice(0, 80));
    })
    .join(", ");
}

function jsParams(raw: string): string {
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 4)
    .map((part) => safeIdent(part, "value"))
    .join(", ");
}

function jsValue(raw: string, kind: string): string {
  if (kind === "number") return String(safeNumber(raw, 0, -999999, 999999));
  if (kind === "boolean") return raw === "true" ? "true" : "false";
  return JSON.stringify(safeText(raw));
}

function cssPx(value: string, min = 0, max = 400): string {
  return `${safeNumber(value, 0, min, max)}px`;
}

function shadowPreset(value: string): string {
  if (value === "none") return "none";
  if (value === "glow") return "0 0 24px rgba(76, 151, 255, 0.65)";
  return "0 8px 24px rgba(0, 0, 0, 0.18)";
}

function borderPreset(value: string): string {
  if (value === "none") return "none";
  if (value === "dashed") return "2px dashed #9966ff";
  return "2px solid #1e1e2e";
}

function transitionPreset(value: string): string {
  if (value === "slow") return "all 0.8s ease";
  if (value === "bounce") return "all 0.3s cubic-bezier(0.22, 1, 0.36, 1)";
  return "all 0.25s ease";
}

function transformPreset(value: string): string {
  if (value === "scale") return "scale(1.08)";
  if (value === "rotate") return "rotate(3deg)";
  if (value === "up") return "translateY(-4px)";
  return "none";
}

const SHADOW_VALUES = ["none", "soft", "glow"] as const;
const BORDER_VALUES = ["solid", "dashed", "none"] as const;
const TRANSITION_VALUES = ["fast", "slow", "bounce"] as const;
const TRANSFORM_VALUES = ["up", "scale", "rotate", "none"] as const;

export const LAB_BLOCKS: LabBlockDef[] = [
  // ═══════════════════════════════════════════════════════════
  // HTML — structure
  // ═══════════════════════════════════════════════════════════
  {
    type: "html_heading",
    category: "html",
    track: "core",
    label: "Big heading",
    codeName: "<h1>",
    tag: "h1",
    description: "The biggest title on the page.",
    fields: [f("text", "Text", "text", "Hello, world!", { maxLength: 120 })],
    lesson: {
      title: "What is an <h1>?",
      body: "An <h1> is the biggest heading on a page. Use one main idea per page so readers know what it is about. Every heading you add writes a real tag.",
      snippet: "<h1>Hello, world!</h1>",
    },
    html: (b, c) => `<h1>${c.esc(c.field("text"))}</h1>`,
    parseHtml: (el) =>
      el.tagName === "H1" ? { text: el.textContent ?? "" } : null,
  },
  {
    type: "html_subheading",
    category: "html",
    track: "core",
    label: "Small heading",
    codeName: "<h2>",
    tag: "h2",
    description: "A section title, one size down.",
    fields: [f("text", "Text", "text", "A smaller title", { maxLength: 120 })],
    lesson: {
      title: "What is an <h2>?",
      body: "<h2> starts a new section under the main heading. Headings also help screen readers jump around the page.",
      snippet: "<h2>A smaller title</h2>",
    },
    html: (b, c) => `<h2>${c.esc(c.field("text"))}</h2>`,
    parseHtml: (el) =>
      el.tagName === "H2" ? { text: el.textContent ?? "" } : null,
  },
  {
    type: "html_paragraph",
    category: "html",
    track: "core",
    label: "Paragraph",
    codeName: "<p>",
    tag: "p",
    description: "A block of ordinary writing.",
    fields: [
      f("text", "Text", "longtext", "Write something brilliant here.", {
        maxLength: 400,
      }),
    ],
    lesson: {
      title: "What is a <p>?",
      body: "A <p> is a paragraph. It groups sentences together and gives the browser permission to wrap the text nicely.",
      snippet: "<p>Write something brilliant here.</p>",
    },
    html: (b, c) => `<p>${c.esc(c.field("text"))}</p>`,
    parseHtml: (el) =>
      el.tagName === "P" ? { text: el.textContent ?? "" } : null,
  },
  {
    type: "html_div",
    category: "html",
    track: "core",
    label: "Box",
    codeName: "<div>",
    tag: "div",
    description: "An invisible box used to group things.",
    fields: [f("text", "Text inside", "text", "A box of ideas", { maxLength: 160 })],
    lesson: {
      title: "What is a <div>?",
      body: "A <div> is a grouping box. On its own it has no look, but CSS can give it a background, padding and rounded corners.",
      snippet: '<div class="card">A box of ideas</div>',
    },
    html: (b, c) =>
      `<div class="lab-box">${c.esc(c.field("text"))}</div>`,
    parseHtml: (el) =>
      el.tagName === "DIV"
        ? { text: el.textContent ?? "" }
        : null,
  },
  {
    type: "html_span",
    category: "html",
    track: "core",
    label: "Word highlight",
    codeName: "<span>",
    tag: "span",
    description: "A tiny inline wrapper around words.",
    fields: [f("text", "Text", "text", "sparkle", { maxLength: 80 })],
    lesson: {
      title: "What is a <span>?",
      body: "A <span> wraps a few words without starting a new line. It is useful when one word needs a different colour.",
      snippet: '<span class="highlight">sparkle</span>',
    },
    html: (b, c) => `<span class="lab-highlight">${c.esc(c.field("text"))}</span>`,
    parseHtml: (el) =>
      el.tagName === "SPAN" ? { text: el.textContent ?? "" } : null,
  },
  {
    type: "html_button",
    category: "html",
    track: "core",
    label: "Button",
    codeName: "<button>",
    tag: "button",
    description: "Something a visitor can click.",
    fields: [f("text", "Button text", "text", "Click me", { maxLength: 60 })],
    lesson: {
      title: "What is a <button>?",
      body: "A <button> is clickable. JavaScript can listen for a click and do something — like changing the page or showing a message.",
      snippet: '<button type="button">Click me</button>',
    },
    html: (b, c) =>
      `<button type="button">${c.esc(c.field("text"))}</button>`,
    parseHtml: (el) =>
      el.tagName === "BUTTON" ? { text: el.textContent ?? "" } : null,
  },
  {
    type: "html_image",
    category: "html",
    track: "core",
    label: "Picture",
    codeName: "<img>",
    tag: "img",
    description: "A photo that stays on this device (data URL, never uploaded).",
    fields: [
      f("src", "Choose a picture", "file", "", {
        help: "PNG, JPG, GIF or WebP. Stays in your browser — no upload.",
      }),
      f("alt", "Alt text", "text", "A picture I chose", { maxLength: 160 }),
      f("filename", "File name", "text", "picture.png", {
        maxLength: 80,
        hidden: true,
      }),
    ],
    lesson: {
      title: "What is an <img>?",
      body: "An <img> shows a picture. `src` points at the image and `alt` describes it for people who cannot see it. The picture becomes a data URL inside the page, so it is never uploaded.",
      snippet: '<img src="data:image/png;base64,…" alt="My cat" title="cat.png">',
    },
    html: (b, c) => {
      const src = safeImageSrc(b.fields.src ?? "");
      const alt = c.esc(c.field("alt"));
      const name = c.esc(safeText(b.fields.filename ?? "", 80) || "picture");
      return src
        ? `<img src="${src}" alt="${alt}" title="${name}">`
        : `<img alt="${alt}" title="${name}" class="lab-missing-photo">`;
    },
    parseHtml: (el) => {
      if (el.tagName !== "IMG") return null;
      return {
        src: el.getAttribute("src") ?? "",
        alt: el.getAttribute("alt") ?? "",
        filename: el.getAttribute("title") ?? "picture",
      };
    },
  },
  {
    type: "html_link",
    category: "html",
    track: "core",
    label: "Link",
    codeName: "<a>",
    tag: "a",
    description: "A doorway to another page.",
    fields: [
      f("href", "Where to", "text", "https://example.com", { maxLength: 300 }),
      f("text", "Link text", "text", "Visit a website", { maxLength: 80 }),
    ],
    lesson: {
      title: "What is an <a>?",
      body: "An <a> is a link. `href` is the destination. We add `rel=\"noopener\"` when opening a new tab so the new page cannot meddle with ours.",
      snippet: '<a href="https://example.com">Visit a website</a>',
    },
    html: (b, c) =>
      `<a href="${c.esc(safeUrl(c.field("href")))}" target="_blank" rel="noopener">${c.esc(c.field("text"))}</a>`,
    parseHtml: (el) =>
      el.tagName === "A"
        ? {
            href: el.getAttribute("href") ?? "https://example.com",
            text: el.textContent ?? "",
          }
        : null,
  },
  {
    type: "html_list",
    category: "html",
    track: "core",
    label: "List",
    codeName: "<ul>",
    tag: "ul",
    description: "A bulleted list of ideas.",
    fields: [
      f("items", "One item per line", "longtext", "First idea\nSecond idea", {
        maxLength: 400,
      }),
    ],
    lesson: {
      title: "What is a <ul>?",
      body: "A <ul> is an unordered list. Each <li> inside it becomes one bullet. Lists are great for steps, rules and favourite things.",
      snippet: "<ul>\n  <li>First idea</li>\n  <li>Second idea</li>\n</ul>",
    },
    html: (b, c) => {
      const items = lines(c.field("items"), 8)
        .map((item) => `  <li>${c.esc(item)}</li>`)
        .join("\n");
      return `<ul>\n${items}\n</ul>`;
    },
    parseHtml: (el) => {
      if (el.tagName !== "UL") return null;
      const items = Array.from(el.querySelectorAll(":scope > li"))
        .map((li) => li.textContent ?? "")
        .slice(0, 8)
        .join("\n");
      return { items };
    },
  },
  {
    type: "html_input",
    category: "html",
    track: "core",
    label: "Input box",
    codeName: "<input>",
    tag: "input",
    description: "A box where a visitor can type.",
    fields: [
      f("type", "Type", "select", "text", {
        options: [
          { value: "text", label: "Text" },
          { value: "email", label: "Email" },
          { value: "password", label: "Password" },
          { value: "number", label: "Number" },
        ],
      }),
      f("placeholder", "Hint text", "text", "Type here…", { maxLength: 80 }),
    ],
    lesson: {
      title: "What is an <input>?",
      body: "An <input> collects information. `type` changes the keyboard and validation — try email or password. `placeholder` is a hint that disappears when typing starts.",
      snippet: '<input type="email" placeholder="you@example.com">',
    },
    html: (b, c) => {
      const type = ["text", "email", "password", "number"].includes(
        b.fields.type
      )
        ? b.fields.type
        : "text";
      return `<input type="${type}" placeholder="${c.esc(c.field("placeholder"))}" aria-label="${c.esc(c.field("placeholder"))}">`;
    },
    parseHtml: (el) =>
      el.tagName === "INPUT"
        ? {
            type: el.getAttribute("type") ?? "text",
            placeholder: el.getAttribute("placeholder") ?? "",
          }
        : null,
  },
  {
    type: "html_label",
    category: "html",
    track: "core",
    label: "Field label",
    codeName: "<label>",
    tag: "label",
    description: "A name for an input box.",
    fields: [f("text", "Label", "text", "Your name", { maxLength: 80 })],
    lesson: {
      title: "What is a <label>?",
      body: "A <label> tells visitors what an input is for. Labels make forms easier to use because clicking the label focuses the field.",
      snippet: "<label>Your name</label>",
    },
    html: (b, c) => `<label>${c.esc(c.field("text"))}</label>`,
    parseHtml: (el) =>
      el.tagName === "LABEL" ? { text: el.textContent ?? "" } : null,
  },
  {
    type: "html_form",
    category: "html",
    track: "core",
    label: "Form (drop zone)",
    codeName: "<form>",
    tag: "form",
    wrapper: "html",
    description: "A container for inputs and a button.",
    fields: [],
    lesson: {
      title: "What is a <form>?",
      body: "A <form> groups inputs together so they can be submitted. Drop labels, inputs and a button inside this wrapper.",
      snippet: '<form class="lab-form">\n  …\n</form>',
    },
    htmlWrapper: {
      open: () => '<form class="lab-form">',
      close: "</form>",
    },
    parseHtml: (el) => (el.tagName === "FORM" ? {} : null),
  },
  {
    type: "html_select",
    category: "html",
    track: "core",
    label: "Dropdown",
    codeName: "<select>",
    tag: "select",
    description: "A menu of choices.",
    fields: [
      f("items", "Choices (one per line)", "longtext", "Pizza\nTacos\nSalad", {
        maxLength: 300,
      }),
    ],
    lesson: {
      title: "What is a <select>?",
      body: "A <select> shows a dropdown. Each <option> is one choice. JavaScript can read the choice a visitor picked.",
      snippet: "<select>\n  <option>Pizza</option>\n  <option>Tacos</option>\n</select>",
    },
    html: (b, c) => {
      const options = lines(c.field("items"), 8)
        .map((item) => `  <option>${c.esc(item)}</option>`)
        .join("\n");
      return `<select>\n${options}\n</select>`;
    },
    parseHtml: (el) => {
      if (el.tagName !== "SELECT") return null;
      return {
        items: Array.from(el.querySelectorAll(":scope > option"))
          .map((o) => o.textContent ?? "")
          .slice(0, 8)
          .join("\n"),
      };
    },
  },
  {
    type: "html_textarea",
    category: "html",
    track: "core",
    label: "Message box",
    codeName: "<textarea>",
    tag: "textarea",
    description: "A larger box for longer writing.",
    fields: [
      f("placeholder", "Hint text", "text", "Write a message…", {
        maxLength: 100,
      }),
    ],
    lesson: {
      title: "What is a <textarea>?",
      body: "A <textarea> is a multi-line input. It is useful for messages, comments and stories.",
      snippet: '<textarea rows="3" placeholder="Write a message…"></textarea>',
    },
    html: (b, c) =>
      `<textarea rows="3" placeholder="${c.esc(c.field("placeholder"))}" aria-label="${c.esc(c.field("placeholder"))}"></textarea>`,
    parseHtml: (el) =>
      el.tagName === "TEXTAREA"
        ? { placeholder: el.getAttribute("placeholder") ?? "" }
        : null,
  },
  {
    type: "html_nav",
    category: "html",
    track: "core",
    label: "Navigation",
    codeName: "<nav>",
    tag: "nav",
    wrapper: "html",
    description: "A landmark for page links.",
    fields: [],
    lesson: {
      title: "What is a <nav>?",
      body: "<nav> tells browsers and screen readers that this area contains navigation links. Put link blocks inside it.",
      snippet: "<nav>\n  …\n</nav>",
    },
    htmlWrapper: { open: () => "<nav>", close: "</nav>" },
    parseHtml: (el) => (el.tagName === "NAV" ? {} : null),
  },
  {
    type: "html_header",
    category: "html",
    track: "core",
    label: "Page header",
    codeName: "<header>",
    tag: "header",
    wrapper: "html",
    description: "The top area of a page or section.",
    fields: [],
    lesson: {
      title: "What is a <header>?",
      body: "<header> is a semantic landmark for the intro area of a page — usually the logo, title and navigation.",
      snippet: "<header>\n  …\n</header>",
    },
    htmlWrapper: { open: () => "<header>", close: "</header>" },
    parseHtml: (el) => (el.tagName === "HEADER" ? {} : null),
  },
  {
    type: "html_main",
    category: "html",
    track: "core",
    label: "Main area",
    codeName: "<main>",
    tag: "main",
    wrapper: "html",
    description: "The main content of the page.",
    fields: [],
    lesson: {
      title: "What is a <main>?",
      body: "<main> marks the most important content on the page. There should be only one main area per page.",
      snippet: "<main>\n  …\n</main>",
    },
    htmlWrapper: { open: () => "<main>", close: "</main>" },
    parseHtml: (el) => (el.tagName === "MAIN" ? {} : null),
  },
  {
    type: "html_section",
    category: "html",
    track: "core",
    label: "Section",
    codeName: "<section>",
    tag: "section",
    wrapper: "html",
    description: "A themed group of content.",
    fields: [],
    lesson: {
      title: "What is a <section>?",
      body: "<section> groups related content, like a gallery or an about area. Give it a heading so everyone knows what it is about.",
      snippet: "<section>\n  …\n</section>",
    },
    htmlWrapper: { open: () => "<section>", close: "</section>" },
    parseHtml: (el) => (el.tagName === "SECTION" ? {} : null),
  },
  {
    type: "html_article",
    category: "html",
    track: "core",
    label: "Article",
    codeName: "<article>",
    tag: "article",
    wrapper: "html",
    description: "A self-contained story or post.",
    fields: [],
    lesson: {
      title: "What is an <article>?",
      body: "<article> is a complete piece of content that would make sense on its own, like a blog post or a news story.",
      snippet: "<article>\n  …\n</article>",
    },
    htmlWrapper: { open: () => "<article>", close: "</article>" },
    parseHtml: (el) => (el.tagName === "ARTICLE" ? {} : null),
  },
  {
    type: "html_footer",
    category: "html",
    track: "core",
    label: "Footer",
    codeName: "<footer>",
    tag: "footer",
    wrapper: "html",
    description: "The bottom area of a page.",
    fields: [],
    lesson: {
      title: "What is a <footer>?",
      body: "<footer> holds closing information such as copyright, contact details or small links.",
      snippet: "<footer>\n  …\n</footer>",
    },
    htmlWrapper: { open: () => "<footer>", close: "</footer>" },
    parseHtml: (el) => (el.tagName === "FOOTER" ? {} : null),
  },
  {
    type: "html_hr",
    category: "html",
    track: "core",
    label: "Divider",
    codeName: "<hr>",
    tag: "hr",
    description: "A horizontal line between ideas.",
    fields: [],
    lesson: {
      title: "What is an <hr>?",
      body: "An <hr> is a thematic break — a line that says “new topic starts here”.",
      snippet: "<hr>",
    },
    html: () => "<hr>",
    parseHtml: (el) => (el.tagName === "HR" ? {} : null),
  },

  // ═══════════════════════════════════════════════════════════
  // CSS — style
  // ═══════════════════════════════════════════════════════════
  {
    type: "css_color",
    category: "css",
    track: "core",
    label: "Text colour",
    codeName: "color",
    description: "Change the colour of the text.",
    fields: [f("color", "Colour", "color", "#e8ecf4")],
    lesson: {
      title: "What is `color`?",
      body: "The CSS `color` property changes text colour. It attaches to the HTML block above it, so a heading can get its own colour.",
      snippet: "h1 {\n  color: #e8ecf4;\n}",
    },
    css: (b, c) => [`color: ${safeCssColor(c.field("color"))};`],
    parseCss: (prop, value) =>
      prop === "color" ? { color: value.trim() } : null,
  },
  {
    type: "css_background",
    category: "css",
    track: "core",
    label: "Background",
    codeName: "background",
    description: "Fill the element behind the text.",
    fields: [f("color", "Colour", "color", "#4c97ff")],
    lesson: {
      title: "What is `background`?",
      body: "`background` paints the area behind an element. Try a soft colour on a box or the whole form.",
      snippet: ".card {\n  background: #4c97ff;\n}",
    },
    css: (b, c) => [`background: ${safeCssColor(c.field("color"))};`],
    parseCss: (prop, value) =>
      prop === "background" || prop === "background-color"
        ? { color: value.trim() }
        : null,
  },
  {
    type: "css_font_size",
    category: "css",
    track: "core",
    label: "Text size",
    codeName: "font-size",
    description: "Make text bigger or smaller.",
    fields: [f("size", "Size (px)", "number", "24", { min: 8, max: 96 })],
    lesson: {
      title: "What is `font-size`?",
      body: "`font-size` sets how tall text is. `px` means pixels — the tiny dots that make up the screen.",
      snippet: "h1 {\n  font-size: 40px;\n}",
    },
    css: (b, c) => [`font-size: ${cssPx(c.field("size"), 8, 96)};`],
    parseCss: (prop, value) =>
      prop === "font-size" ? { size: px(value) } : null,
  },
  {
    type: "css_radius",
    category: "css",
    track: "core",
    label: "Rounded corners",
    codeName: "border-radius",
    description: "Soften the corners of a box.",
    fields: [f("radius", "Radius (px)", "number", "16", { min: 0, max: 200 })],
    lesson: {
      title: "What is `border-radius`?",
      body: "`border-radius` rounds the corners. Push it high enough and a square becomes a circle.",
      snippet: ".card {\n  border-radius: 16px;\n}",
    },
    css: (b, c) => [`border-radius: ${cssPx(c.field("radius"), 0, 200)};`],
    parseCss: (prop, value) =>
      prop === "border-radius" ? { radius: px(value) } : null,
  },
  {
    type: "css_padding",
    category: "css",
    track: "core",
    label: "Inner space",
    codeName: "padding",
    description: "Breathing room inside an element.",
    fields: [f("size", "Padding (px)", "number", "16", { min: 0, max: 120 })],
    lesson: {
      title: "What is `padding`?",
      body: "`padding` is space inside the box, between the content and its edge. It makes text feel less squashed.",
      snippet: ".card {\n  padding: 16px;\n}",
    },
    css: (b, c) => [`padding: ${cssPx(c.field("size"), 0, 120)};`],
    parseCss: (prop, value) =>
      prop === "padding" ? { size: px(value) } : null,
  },
  {
    type: "css_margin",
    category: "css",
    track: "core",
    label: "Outer space",
    codeName: "margin",
    description: "Space around an element.",
    fields: [f("size", "Margin (px)", "number", "12", { min: 0, max: 120 })],
    lesson: {
      title: "What is `margin`?",
      body: "`margin` is the space outside an element, pushing other things away. Padding is inside; margin is outside.",
      snippet: ".card {\n  margin: 12px;\n}",
    },
    css: (b, c) => [`margin: ${cssPx(c.field("size"), 0, 120)};`],
    parseCss: (prop, value) =>
      prop === "margin" ? { size: px(value) } : null,
  },
  {
    type: "css_width",
    category: "css",
    track: "core",
    label: "Width",
    codeName: "width",
    description: "Set how wide an element is.",
    fields: [f("size", "Width (px)", "number", "320", { min: 40, max: 900 })],
    lesson: {
      title: "What is `width`?",
      body: "`width` sets an element's size across the page. Numbers are pixels unless you choose a percentage.",
      snippet: ".card {\n  width: 320px;\n}",
    },
    css: (b, c) => [`width: ${cssPx(c.field("size"), 40, 900)};`],
    parseCss: (prop, value) =>
      prop === "width" ? { size: px(value) } : null,
  },
  {
    type: "css_align",
    category: "css",
    track: "core",
    label: "Text align",
    codeName: "text-align",
    description: "Left, centre or right.",
    fields: [
      f("align", "Align", "select", "center", {
        options: [
          { value: "left", label: "Left" },
          { value: "center", label: "Centre" },
          { value: "right", label: "Right" },
        ],
      }),
    ],
    lesson: {
      title: "What is `text-align`?",
      body: "`text-align` moves text inside its box: left, centre or right.",
      snippet: "h1 {\n  text-align: center;\n}",
    },
    css: (b, c) => {
      const align = ["left", "center", "right"].includes(b.fields.align)
        ? b.fields.align
        : "center";
      return [`text-align: ${align};`];
    },
    parseCss: (prop, value) =>
      prop === "text-align" && ["left", "center", "right"].includes(value.trim())
        ? { align: value.trim() }
        : null,
  },
  {
    type: "css_shadow",
    category: "css",
    track: "core",
    label: "Shadow",
    codeName: "box-shadow",
    description: "Lift a box off the page.",
    fields: [
      f("shadow", "Shadow", "select", "soft", {
        options: [
          { value: "soft", label: "Soft" },
          { value: "glow", label: "Glow" },
          { value: "none", label: "None" },
        ],
      }),
    ],
    lesson: {
      title: "What is `box-shadow`?",
      body: "`box-shadow` draws a shadow around a box. It makes cards look like they are floating above the page.",
      snippet: ".card {\n  box-shadow: 0 8px 24px rgba(0,0,0,.18);\n}",
    },
    css: (b, c) => [`box-shadow: ${shadowPreset(c.field("shadow"))};`],
    parseCss: (prop, value) => {
      if (prop !== "box-shadow") return null;
      const v = value.trim();
      const match = SHADOW_VALUES.find((preset) => shadowPreset(preset) === v);
      return match ? { shadow: match } : null;
    },
  },
  {
    type: "css_border",
    category: "css",
    track: "core",
    label: "Border",
    codeName: "border",
    description: "Draw an outline around a box.",
    fields: [
      f("border", "Style", "select", "solid", {
        options: [
          { value: "solid", label: "Solid" },
          { value: "dashed", label: "Dashed" },
          { value: "none", label: "None" },
        ],
      }),
    ],
    lesson: {
      title: "What is `border`?",
      body: "`border` draws a line around an element. It needs a width and a style, like `2px solid`.",
      snippet: ".card {\n  border: 2px solid #1e1e2e;\n}",
    },
    css: (b, c) => [`border: ${borderPreset(c.field("border"))};`],
    parseCss: (prop, value) => {
      if (prop !== "border") return null;
      const v = value.trim();
      const match = BORDER_VALUES.find((preset) => borderPreset(preset) === v);
      return match ? { border: match } : null;
    },
  },
  {
    type: "css_display",
    category: "css",
    track: "core",
    label: "Layout mode",
    codeName: "display",
    description: "Turn a box into a flex or grid layout.",
    fields: [
      f("display", "Display", "select", "flex", {
        options: [
          { value: "block", label: "Block" },
          { value: "flex", label: "Flexbox" },
          { value: "grid", label: "Grid" },
        ],
      }),
    ],
    lesson: {
      title: "What is `display: flex`?",
      body: "Flexbox lines children up in a row or column. It is the easiest way to centre things or spread them out.",
      snippet: ".row {\n  display: flex;\n  gap: 12px;\n}",
    },
    css: (b, c) => {
      const value = ["block", "flex", "grid"].includes(b.fields.display)
        ? b.fields.display
        : "flex";
      return [`display: ${value};`];
    },
    parseCss: (prop, value) =>
      prop === "display" && ["block", "flex", "grid"].includes(value.trim())
        ? { display: value.trim() }
        : null,
  },
  {
    type: "css_flex_direction",
    category: "css",
    track: "core",
    label: "Flex direction",
    codeName: "flex-direction",
    description: "Row or column for flex children.",
    fields: [
      f("direction", "Direction", "select", "row", {
        options: [
          { value: "row", label: "Row" },
          { value: "column", label: "Column" },
        ],
      }),
    ],
    lesson: {
      title: "What is `flex-direction`?",
      body: "`flex-direction: row` lays children side by side. `column` stacks them top to bottom.",
      snippet: ".stack {\n  display: flex;\n  flex-direction: column;\n}",
    },
    css: (b, c) => {
      const value = b.fields.direction === "column" ? "column" : "row";
      return [`flex-direction: ${value};`];
    },
    parseCss: (prop, value) =>
      prop === "flex-direction" && ["row", "column"].includes(value.trim())
        ? { direction: value.trim() }
        : null,
  },
  {
    type: "css_justify",
    category: "css",
    track: "core",
    label: "Spread across",
    codeName: "justify-content",
    description: "Place flex children across the main line.",
    fields: [
      f("justify", "Justify", "select", "center", {
        options: [
          { value: "flex-start", label: "Start" },
          { value: "center", label: "Centre" },
          { value: "space-between", label: "Space between" },
          { value: "flex-end", label: "End" },
        ],
      }),
    ],
    lesson: {
      title: "What is `justify-content`?",
      body: "`justify-content` spreads flex children along their row or column: start, centre, space-between or end.",
      snippet: ".nav {\n  display: flex;\n  justify-content: space-between;\n}",
    },
    css: (b, c) => {
      const value = ["flex-start", "center", "space-between", "flex-end"].includes(
        b.fields.justify
      )
        ? b.fields.justify
        : "center";
      return [`justify-content: ${value};`];
    },
    parseCss: (prop, value) =>
      prop === "justify-content" &&
      ["flex-start", "center", "space-between", "flex-end"].includes(
        value.trim()
      )
        ? { justify: value.trim() }
        : null,
  },
  {
    type: "css_align_items",
    category: "css",
    track: "core",
    label: "Line up",
    codeName: "align-items",
    description: "Place flex children across the other line.",
    fields: [
      f("align", "Align", "select", "center", {
        options: [
          { value: "flex-start", label: "Start" },
          { value: "center", label: "Centre" },
          { value: "flex-end", label: "End" },
        ],
      }),
    ],
    lesson: {
      title: "What is `align-items`?",
      body: "`align-items` lines flex children up across the other direction. Together with `justify-content` it can centre anything.",
      snippet: ".hero {\n  display: flex;\n  align-items: center;\n}",
    },
    css: (b, c) => {
      const value = ["flex-start", "center", "flex-end"].includes(b.fields.align)
        ? b.fields.align
        : "center";
      return [`align-items: ${value};`];
    },
    parseCss: (prop, value) =>
      prop === "align-items" &&
      ["flex-start", "center", "flex-end"].includes(value.trim())
        ? { align: value.trim() }
        : null,
  },
  {
    type: "css_gap",
    category: "css",
    track: "core",
    label: "Gap",
    codeName: "gap",
    description: "Space between flex or grid children.",
    fields: [f("size", "Gap (px)", "number", "12", { min: 0, max: 120 })],
    lesson: {
      title: "What is `gap`?",
      body: "`gap` puts space between children of a flex or grid layout. No margins needed.",
      snippet: ".row {\n  display: flex;\n  gap: 12px;\n}",
    },
    css: (b, c) => [`gap: ${cssPx(c.field("size"), 0, 120)};`],
    parseCss: (prop, value) =>
      prop === "gap" ? { size: px(value) } : null,
  },
  {
    type: "css_grid",
    category: "css",
    track: "core",
    label: "Grid columns",
    codeName: "grid-template-columns",
    description: "Split space into equal columns.",
    fields: [f("columns", "Columns", "number", "3", { min: 1, max: 6 })],
    lesson: {
      title: "What is `grid-template-columns`?",
      body: "Grid lays children out in rows and columns. `repeat(3, 1fr)` makes three equal columns.",
      snippet: ".gallery {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}",
    },
    css: (b, c) => [
      `grid-template-columns: repeat(${safeNumber(c.field("columns"), 3, 1, 6)}, 1fr);`,
    ],
    parseCss: (prop, value) => {
      if (prop !== "grid-template-columns") return null;
      const match = /^repeat\((\d+),\s*1fr\)$/.exec(value.trim());
      return match ? { columns: match[1] } : null;
    },
  },
  {
    type: "css_transition",
    category: "css",
    track: "core",
    label: "Smooth change",
    codeName: "transition",
    description: "Animate hover changes.",
    fields: [
      f("speed", "Speed", "select", "fast", {
        options: [
          { value: "fast", label: "Fast" },
          { value: "slow", label: "Slow" },
          { value: "bounce", label: "Bouncy" },
        ],
      }),
    ],
    lesson: {
      title: "What is `transition`?",
      body: "`transition` makes CSS changes glide instead of jumping. Add it to a button, then pair it with a `:hover` wrapper.",
      snippet: "button {\n  transition: all 0.25s ease;\n}",
    },
    css: (b, c) => [`transition: ${transitionPreset(c.field("speed"))};`],
    parseCss: (prop, value) => {
      if (prop !== "transition") return null;
      const v = value.trim();
      const match = TRANSITION_VALUES.find(
        (preset) => transitionPreset(preset) === v
      );
      return match ? { speed: match } : null;
    },
  },
  {
    type: "css_transform",
    category: "css",
    track: "core",
    label: "Move / scale",
    codeName: "transform",
    description: "Nudge, grow or tilt an element.",
    fields: [
      f("effect", "Effect", "select", "up", {
        options: [
          { value: "up", label: "Lift up" },
          { value: "scale", label: "Grow" },
          { value: "rotate", label: "Tilt" },
          { value: "none", label: "None" },
        ],
      }),
    ],
    lesson: {
      title: "What is `transform`?",
      body: "`transform` moves, grows or rotates an element. It is perfect for a bouncy hover effect.",
      snippet: "button:hover {\n  transform: translateY(-4px);\n}",
    },
    css: (b, c) => [`transform: ${transformPreset(c.field("effect"))};`],
    parseCss: (prop, value) => {
      if (prop !== "transform") return null;
      const v = value.trim();
      const match = TRANSFORM_VALUES.find(
        (preset) => transformPreset(preset) === v
      );
      return match ? { effect: match } : null;
    },
  },
  {
    type: "css_variable",
    category: "css",
    track: "core",
    label: "Colour variable",
    codeName: "--variable",
    description: "Name a colour once, reuse it anywhere.",
    fields: [
      f("name", "Name", "text", "brand-color", { maxLength: 40 }),
      f("color", "Colour", "color", "#ff8c1a"),
    ],
    lesson: {
      title: "What is a CSS variable?",
      body: "A variable stores a value under a name. `:root` makes it available everywhere, and `var(--brand-color)` uses it later.",
      snippet: ":root {\n  --brand-color: #ff8c1a;\n}",
    },
    cssGlobal: (b, c) => [
      ":root {",
      `  ${safeCssName(b.fields.name ?? "--color")}: ${safeCssColor(c.field("color"))};`,
      "}",
    ],
    parseCss: (prop) =>
      prop.startsWith("--") ? { name: prop.slice(2), color: "" } : null,
  },
  {
    type: "css_media",
    category: "css",
    track: "core",
    label: "Small screen",
    codeName: "@media",
    wrapper: "css",
    targetRule: true,
    needsTarget: true,
    description: "Apply styles only on small screens.",
    fields: [f("width", "Max width (px)", "number", "600", { min: 320, max: 1200 })],
    lesson: {
      title: "What is `@media`?",
      body: "A media query lets CSS respond to the screen size. Inside it, the same selector can get different styles on a phone.",
      snippet: "@media (max-width: 600px) {\n  h1 {\n    font-size: 24px;\n  }\n}",
    },
    cssWrapper: {
      head: (b, c) => `@media (max-width: ${cssPx(c.field("width"), 320, 1200)}) {`,
      tail: "}",
    },
  },
  {
    type: "css_hover",
    category: "css",
    track: "core",
    label: "On hover",
    codeName: ":hover",
    wrapper: "css",
    targetRule: false,
    needsTarget: true,
    description: "Change a style while the mouse is over it.",
    fields: [],
    lesson: {
      title: "What is `:hover`?",
      body: "`:hover` is a state selector. The styles inside run only while the pointer rests on the element — great for buttons.",
      snippet: "button:hover {\n  transform: translateY(-4px);\n}",
    },
    cssWrapper: {
      head: (_b, c) => `${c.target?.selector ?? "body"}:hover {`,
      tail: "}",
    },
  },

  // ═══════════════════════════════════════════════════════════
  // JavaScript — behaviour
  // ═══════════════════════════════════════════════════════════
  {
    type: "js_console",
    category: "js",
    track: "core",
    label: "Log a message",
    codeName: "console.log",
    description: "Write a note to the developer console.",
    fields: [f("text", "Message", "text", "Hello from JavaScript!", { maxLength: 200 })],
    lesson: {
      title: "What is `console.log`?",
      body: "`console.log` prints a message to the browser's console. Developers use it to check what their code is doing without changing the page.",
      snippet: 'console.log("Hello from JavaScript!");',
    },
    js: (b, c) => [`console.log(${c.js(c.field("text"))});`],
    parseJs: (line) => {
      const m = /^console\.log\("((?:[^"\\]|\\.)*)"\);$/.exec(line.trim());
      if (!m) return null;
      try {
        return { text: JSON.parse(`"${m[1]}"`) };
      } catch {
        return null;
      }
    },
  },
  {
    type: "js_alert",
    category: "js",
    track: "core",
    label: "Pop-up message",
    codeName: "alert",
    description: "Show a message in a pop-up.",
    fields: [f("text", "Message", "text", "You clicked me!", { maxLength: 200 })],
    lesson: {
      title: "What is `alert`?",
      body: "`alert` shows a blocking pop-up. It is simple, but browsers ask visitors to allow pop-ups — use it sparingly.",
      snippet: 'alert("You clicked me!");',
    },
    js: (b, c) => [`alert(${c.js(c.field("text"))});`],
    parseJs: (line) => {
      const m = /^alert\("((?:[^"\\]|\\.)*)"\);$/.exec(line.trim());
      if (!m) return null;
      try {
        return { text: JSON.parse(`"${m[1]}"`) };
      } catch {
        return null;
      }
    },
  },
  {
    type: "js_let",
    category: "js",
    track: "core",
    label: "Make a variable",
    codeName: "let",
    description: "Store a value under a name.",
    fields: [
      f("name", "Name", "text", "score", { maxLength: 40 }),
      f("kind", "Value type", "select", "number", {
        options: [
          { value: "number", label: "Number" },
          { value: "text", label: "Text" },
        ],
      }),
      f("value", "Value", "text", "0", { maxLength: 80 }),
    ],
    lesson: {
      title: "What is `let`?",
      body: "`let` creates a variable — a named box that holds a value. You can change the value later, which is why it is called a variable.",
      snippet: "let score = 0;\nscore = score + 1;",
    },
    js: (b, c) => [
      `let ${safeIdent(c.field("name"), "myVariable")} = ${jsValue(c.field("value"), b.fields.kind)};`,
    ],
    parseJs: (line) => {
      const m = /^let\s+([A-Za-z_$][\w$]*)\s*=\s*(.+);$/.exec(line.trim());
      if (!m) return null;
      const raw = m[2].trim();
      const isNumber = /^-?\d+(\.\d+)?$/.test(raw);
      let value = raw;
      if (!isNumber && raw.startsWith('"') && raw.endsWith('"')) {
        try {
          value = JSON.parse(raw);
        } catch {
          value = raw.slice(1, -1);
        }
      }
      return { name: m[1], kind: isNumber ? "number" : "text", value };
    },
  },
  {
    type: "js_change",
    category: "js",
    track: "core",
    label: "Change a variable",
    codeName: "+=",
    description: "Add to a variable's number.",
    fields: [
      f("name", "Variable", "text", "score", { maxLength: 40 }),
      f("delta", "Add", "number", "1", { min: -999, max: 999 }),
    ],
    lesson: {
      title: "What does `+` do to a variable?",
      body: "This line reads the old value, adds a number, and stores the result back in the same variable. It is how scores grow.",
      snippet: "score = score + 1;",
    },
    js: (b, c) => {
      const name = safeIdent(c.field("name"), "score");
      const delta = safeNumber(c.field("delta"), 1, -999, 999);
      return [
        delta < 0
          ? `${name} = ${name} - ${Math.abs(delta)};`
          : `${name} = ${name} + ${delta};`,
      ];
    },
    parseJs: (line) => {
      const m = /^([A-Za-z_$][\w$]*)\s*=\s*\1\s*([+-])\s*(\d+(?:\.\d+)?);$/.exec(
        line.trim()
      );
      if (!m) return null;
      return {
        name: m[1],
        delta: m[2] === "-" ? `-${m[3]}` : m[3],
      };
    },
  },
  {
    type: "js_text",
    category: "js",
    track: "core",
    label: "Change text",
    codeName: "textContent",
    needsTarget: true,
    description: "Replace the words inside an element.",
    fields: [f("text", "New text", "text", "Changed!", { maxLength: 200 })],
    lesson: {
      title: "What is `textContent`?",
      body: "`textContent` replaces the words inside an element. First we find the element with `querySelector`, then give it new text.",
      snippet:
        'document.querySelector("h1").textContent = "Changed!";',
    },
    js: (b, c) =>
      c.target
        ? [
            `document.querySelector(${c.js(c.target.selector)}).textContent = ${c.js(c.field("text"))};`,
          ]
        : [],
    parseJs: (line) => {
      const m =
        /^document\.querySelector\("((?:[^"\\]|\\.)*)"\)\.textContent\s*=\s*"((?:[^"\\]|\\.)*)";$/.exec(
          line.trim()
        );
      if (!m) return null;
      try {
        return { text: JSON.parse(`"${m[2]}"`) };
      } catch {
        return null;
      }
    },
  },
  {
    type: "js_class_toggle",
    category: "js",
    track: "core",
    label: "Toggle a class",
    codeName: "classList.toggle",
    needsTarget: true,
    description: "Add or remove a CSS class.",
    fields: [f("className", "Class name", "text", "active", { maxLength: 40 })],
    lesson: {
      title: "What is `classList.toggle`?",
      body: "`classList.toggle` adds a class if it is missing, and removes it if it is there. Pair it with CSS to make a button change colour on click.",
      snippet:
        'document.querySelector("button").classList.toggle("active");',
    },
    js: (b, c) =>
      c.target
        ? [
            `document.querySelector(${c.js(c.target.selector)}).classList.toggle(${c.js(safeClassName(c.field("className")))});`,
          ]
        : [],
    parseJs: (line) => {
      const m =
        /^document\.querySelector\("((?:[^"\\]|\\.)*)"\)\.classList\.toggle\("((?:[^"\\]|\\.)*)"\);$/.exec(
          line.trim()
        );
      if (!m) return null;
      try {
        return { className: JSON.parse(`"${m[2]}"`) };
      } catch {
        return null;
      }
    },
  },
  {
    type: "js_array",
    category: "js",
    track: "core",
    label: "Make an array",
    codeName: "[ ]",
    description: "Store a list of values.",
    fields: [
      f("name", "Name", "text", "colors", { maxLength: 40 }),
      f("items", "Items (comma separated)", "text", "red, blue, green", {
        maxLength: 240,
      }),
    ],
    lesson: {
      title: "What is an array?",
      body: "An array is a list inside square brackets. Each item has an index, starting at 0: `colors[0]` is the first colour.",
      snippet: 'const colors = ["red", "blue", "green"];',
    },
    js: (b, c) => {
      const items = lines(c.field("items"), 8).map((item) => c.js(item));
      return [`const ${safeIdent(c.field("name"), "items")} = [${items.join(", ")}];`];
    },
    parseJs: (line) => {
      const m = /^const\s+([A-Za-z_$][\w$]*)\s*=\s*\[(.*)\];$/.exec(
        line.trim()
      );
      if (!m) return null;
      const items = Array.from(m[2].matchAll(/"((?:[^"\\]|\\.)*)"/g))
        .map((part) => {
          try {
            return JSON.parse(`"${part[1]}"`);
          } catch {
            return part[1];
          }
        })
        .join(", ");
      return { name: m[1], items };
    },
  },
  {
    type: "js_call",
    category: "js",
    track: "core",
    label: "Call a function",
    codeName: "call()",
    description: "Run a function you made.",
    fields: [f("name", "Function name", "text", "sayHello", { maxLength: 40 })],
    lesson: {
      title: "What is a function call?",
      body: "Writing a function name with `()` runs it. That is called calling or invoking the function.",
      snippet: "sayHello();",
    },
    js: (b, c) => [`${safeIdent(c.field("name"), "sayHello")}();`],
    parseJs: (line) => {
      const m = /^([A-Za-z_$][\w$]*)\(\);$/.exec(line.trim());
      if (!m) return null;
      return { name: m[1] };
    },
  },
  {
    type: "js_return",
    category: "js",
    track: "core",
    label: "Return a value",
    codeName: "return",
    description: "Send a value back out of a function.",
    fields: [
      f("kind", "Value type", "select", "text", {
        options: [
          { value: "text", label: "Text" },
          { value: "number", label: "Number" },
        ],
      }),
      f("value", "Value", "text", "done", { maxLength: 100 }),
    ],
    lesson: {
      title: "What is `return`?",
      body: "`return` finishes a function and hands a value back to whoever called it.",
      snippet: 'function status() {\n  return "done";\n}',
    },
    js: (b, c) => [`return ${jsValue(c.field("value"), b.fields.kind)};`],
    parseJs: (line) => {
      const m = /^return\s+(.+);$/.exec(line.trim());
      if (!m) return null;
      const raw = m[1].trim();
      const isNumber = /^-?\d+(\.\d+)?$/.test(raw);
      let value = raw;
      if (!isNumber && raw.startsWith('"') && raw.endsWith('"')) {
        try {
          value = JSON.parse(raw);
        } catch {
          value = raw.slice(1, -1);
        }
      }
      return { kind: isNumber ? "number" : "text", value };
    },
  },
  {
    type: "js_event",
    category: "js",
    track: "core",
    label: "When clicked",
    codeName: "addEventListener",
    wrapper: "js",
    needsTarget: true,
    description: "Run blocks when an element is clicked.",
    fields: [
      f("event", "When", "select", "click", {
        options: [
          { value: "click", label: "Clicked" },
          { value: "dblclick", label: "Double-clicked" },
          { value: "input", label: "Typed in" },
          { value: "submit", label: "Submitted" },
          { value: "mouseover", label: "Hovered" },
        ],
      }),
    ],
    lesson: {
      title: "What is `addEventListener`?",
      body: "`addEventListener` waits for something to happen — a click, a key, a submit — and then runs the function inside it. This is how pages become interactive.",
      snippet:
        'document.querySelector("button")\n  .addEventListener("click", function () {\n    alert("Hi!");\n  });',
    },
    jsWrapper: {
      head: (_b, c) =>
        `document.querySelector(${c.js(c.target?.selector ?? "body")}).addEventListener(${c.js(["click", "dblclick", "input", "submit", "mouseover"].includes(c.field("event")) ? c.field("event") : "click")}, function () {`,
      tail: "});",
    },
    parseJsHead: (line) => {
      const m =
        /^document\.querySelector\("((?:[^"\\]|\\.)*)"\)\.addEventListener\("(click|dblclick|input|submit|mouseover)", function \(\) \{$/.exec(
          line.trim()
        );
      if (!m) return null;
      return { fields: { event: m[2] }, targetSelector: m[1] };
    },
    parseJsTail: (line) => (line.trim() === "});" ? {} : null),
  },
  {
    type: "js_repeat",
    category: "js",
    track: "core",
    label: "Repeat",
    codeName: "for",
    wrapper: "js",
    description: "Run the block below several times.",
    fields: [f("times", "Times", "number", "3", { min: 1, max: 50 })],
    lesson: {
      title: "What is a `for` loop?",
      body: "A `for` loop repeats the blocks inside it. `i` counts from 0 up to the limit. We cap repeats at 50 so the page stays fast.",
      snippet: "for (let i = 0; i < 3; i++) {\n  console.log(i);\n}",
    },
    jsWrapper: {
      head: (_b, c) =>
        `for (let i = 0; i < ${safeNumber(c.field("times"), 3, 1, 50)}; i++) {`,
      tail: "}",
    },
    parseJsHead: (line) => {
      const m = /^for \(let i = 0; i < (\d+); i\+\+\) \{$/.exec(line.trim());
      return m ? { fields: { times: m[1] } } : null;
    },
    parseJsTail: (line) => (line.trim() === "}" ? {} : null),
  },
  {
    type: "js_wait",
    category: "js",
    track: "core",
    label: "Wait",
    codeName: "setTimeout",
    wrapper: "js",
    description: "Run the block below after a delay.",
    fields: [
      f("ms", "Milliseconds", "number", "1000", {
        min: 0,
        max: 10000,
        help: "1000 ms = 1 second",
      }),
    ],
    lesson: {
      title: "What is `setTimeout`?",
      body: "`setTimeout` runs a function once, after a delay measured in milliseconds. 1000 ms is one second.",
      snippet: "setTimeout(function () {\n  alert(\"Time's up!\");\n}, 1000);",
    },
    jsWrapper: {
      head: () => "setTimeout(function () {",
      tail: (_b, c) => `}, ${safeNumber(c.field("ms"), 1000, 0, 10000)});`,
    },
    parseJsHead: (line) =>
      line.trim() === "setTimeout(function () {" ? { fields: {} } : null,
    parseJsTail: (line) => {
      const m = /^\},\s*(\d+)\);$/.exec(line.trim());
      return m ? { ms: m[1] } : null;
    },
  },
  {
    type: "js_if",
    category: "js",
    track: "core",
    label: "If / else",
    codeName: "if",
    wrapper: "js",
    hasElse: true,
    description: "Run blocks only when something is true.",
    fields: [
      f("name", "Variable", "text", "score", { maxLength: 40 }),
      f("operator", "Is", "select", ">", {
        options: [
          { value: ">", label: "greater than" },
          { value: "<", label: "less than" },
          { value: ">=", label: "at least" },
          { value: "<=", label: "at most" },
          { value: "===", label: "equal to" },
          { value: "!==", label: "not equal to" },
        ],
      }),
      f("value", "Value", "number", "10", { min: -999999, max: 999999 }),
    ],
    lesson: {
      title: "What is `if`?",
      body: "`if` runs a block only when its condition is true. The optional `else` runs when the condition is false.",
      snippet: "if (score > 10) {\n  alert(\"You win!\");\n} else {\n  alert(\"Keep going!\");\n}",
    },
    jsWrapper: {
      head: (_b, c) => {
        const op = [">", "<", ">=", "<=", "===", "!=="].includes(c.field("operator"))
          ? c.field("operator")
          : ">";
        return `if (${safeIdent(c.field("name"), "score")} ${op} ${safeNumber(c.field("value"), 0, -999999, 999999)}) {`;
      },
      tail: "}",
    },
    parseJsHead: (line) => {
      const m =
        /^if \(([A-Za-z_$][\w$]*) (>=|<=|===|!==|>|<) (-?\d+(?:\.\d+)?)\) \{$/.exec(
          line.trim()
        );
      return m ? { fields: { name: m[1], operator: m[2], value: m[3] } } : null;
    },
    parseJsTail: (line) => (line.trim() === "}" ? {} : null),
  },
  {
    type: "js_function",
    category: "js",
    track: "core",
    label: "Make a function",
    codeName: "function",
    wrapper: "js",
    description: "Group blocks into a reusable action.",
    fields: [f("name", "Function name", "text", "sayHello", { maxLength: 40 })],
    lesson: {
      title: "What is a function?",
      body: "A function is a named set of instructions. Write it once, then call it whenever you need it.",
      snippet: "function sayHello() {\n  alert(\"Hello!\");\n}",
    },
    jsWrapper: {
      head: (_b, c) => `function ${safeIdent(c.field("name"), "sayHello")}() {`,
      tail: "}",
    },
    parseJsHead: (line) => {
      const m = /^function ([A-Za-z_$][\w$]*)\(\) \{$/.exec(line.trim());
      return m ? { fields: { name: m[1] } } : null;
    },
    parseJsTail: (line) => (line.trim() === "}" ? {} : null),
  },

  // ═══════════════════════════════════════════════════════════
  // OOP — class cards (still the JavaScript colour family)
  // ═══════════════════════════════════════════════════════════
  {
    type: "oop_class",
    category: "js",
    track: "oop",
    label: "Class card",
    codeName: "class",
    wrapper: "js",
    description: "A blueprint for making objects.",
    fields: [
      f("name", "Class name", "text", "Hero", { maxLength: 40 }),
      f("extends", "Extends (optional)", "text", "", { maxLength: 40 }),
    ],
    lesson: {
      title: "What is a `class`?",
      body: "A class is a blueprint. It describes the data (properties) and actions (methods) every object made from it will have. `extends` inherits another class's powers.",
      snippet: "class Hero extends Person {\n  …\n}",
    },
    jsWrapper: {
      head: (_b, c) => {
        const name = safeIdent(c.field("name"), "Hero");
        const parent = c.field("extends").trim();
        return parent
          ? `class ${name} extends ${safeIdent(parent, "Object")} {`
          : `class ${name} {`;
      },
      tail: "}",
    },
    parseJsHead: (line) => {
      const m =
        /^class ([A-Za-z_$][\w$]*)(?: extends ([A-Za-z_$][\w$]*))? \{$/.exec(
          line.trim()
        );
      return m ? { fields: { name: m[1], extends: m[2] ?? "" } } : null;
    },
    parseJsTail: (line) => (line.trim() === "}" ? {} : null),
  },
  {
    type: "oop_constructor",
    category: "js",
    track: "oop",
    label: "Constructor",
    codeName: "constructor",
    wrapper: "js",
    description: "Sets up a new object's data.",
    fields: [f("params", "Parameters", "text", "name", { maxLength: 80 })],
    lesson: {
      title: "What is a constructor?",
      body: "The constructor runs once when a new object is created. It is the perfect place to store starting values with `this`.",
      snippet: 'constructor(name) {\n  this.name = name;\n}',
    },
    jsWrapper: {
      head: (_b, c) => {
        const params = jsParams(c.field("params"));
        return `constructor(${params}) {`;
      },
      tail: "}",
    },
    parseJsHead: (line) => {
      const m = /^constructor\(([^)]*)\) \{$/.exec(line.trim());
      return m ? { fields: { params: m[1] } } : null;
    },
    parseJsTail: (line) => (line.trim() === "}" ? {} : null),
  },
  {
    type: "oop_method",
    category: "js",
    track: "oop",
    label: "Method",
    codeName: "method()",
    wrapper: "js",
    description: "An action every object of a class can do.",
    fields: [
      f("name", "Method name", "text", "introduce", { maxLength: 40 }),
      f("params", "Parameters (optional)", "text", "", { maxLength: 80 }),
    ],
    lesson: {
      title: "What is a method?",
      body: "A method is a function that lives inside a class. Call it on an object with `object.methodName()`.",
      snippet: 'introduce() {\n  console.log("Hi!");\n}',
    },
    jsWrapper: {
      head: (_b, c) => {
        const params = jsParams(c.field("params"));
        return `${safeIdent(c.field("name"), "greet")}(${params}) {`;
      },
      tail: "}",
    },
    parseJsHead: (line) => {
      const m = /^([A-Za-z_$][\w$]*)\(([^)]*)\) \{$/.exec(line.trim());
      if (!m || m[1] === "constructor") return null;
      return { fields: { name: m[1], params: m[2] } };
    },
    parseJsTail: (line) => (line.trim() === "}" ? {} : null),
  },
  {
    type: "oop_this_set",
    category: "js",
    track: "oop",
    label: "Store on this",
    codeName: "this.prop",
    description: "Save a value on the object.",
    fields: [
      f("prop", "Property", "text", "name", { maxLength: 40 }),
      f("kind", "Value type", "select", "text", {
        options: [
          { value: "text", label: "Text" },
          { value: "number", label: "Number" },
          { value: "param", label: "Same-name parameter" },
        ],
      }),
      f("value", "Value", "text", "Ada", { maxLength: 100 }),
    ],
    lesson: {
      title: "What is `this`?",
      body: "`this` means “the object being built”. `this.name = name` stores the incoming name on the object so methods can use it later.",
      snippet: "this.name = name;",
    },
    js: (b, c) => {
      const prop = safeIdent(c.field("prop"), "name");
      const kind = b.fields.kind;
      if (kind === "param") return [`this.${prop} = ${prop};`];
      return [`this.${prop} = ${jsValue(c.field("value"), kind)};`];
    },
    parseJs: (line) => {
      const m = /^this\.([A-Za-z_$][\w$]*)\s*=\s*(.+);$/.exec(line.trim());
      if (!m) return null;
      const raw = m[2].trim();
      if (raw === m[1]) return { prop: m[1], kind: "param", value: m[1] };
      const isNumber = /^-?\d+(\.\d+)?$/.test(raw);
      if (!isNumber && raw.startsWith('"') && raw.endsWith('"')) {
        try {
          return { prop: m[1], kind: "text", value: JSON.parse(raw) };
        } catch {
          return { prop: m[1], kind: "text", value: raw.slice(1, -1) };
        }
      }
      return { prop: m[1], kind: isNumber ? "number" : "text", value: raw };
    },
  },
  {
    type: "oop_super",
    category: "js",
    track: "oop",
    label: "Call parent",
    codeName: "super()",
    description: "Run the parent class's constructor.",
    fields: [
      f("args", "Arguments", "text", "name", { maxLength: 100 }),
    ],
    lesson: {
      title: "What is `super()`?",
      body: "`super()` calls the constructor of the class you extended. It must run before you use `this` in a child constructor.",
      snippet: "super(name);",
    },
    js: (b, c) => [`super(${argList(c.field("args"))});`],
    parseJs: (line) => {
      const m = /^super\((.*)\);$/.exec(line.trim());
      return m ? { args: m[1] } : null;
    },
  },
  {
    type: "oop_this_call",
    category: "js",
    track: "oop",
    label: "Call a method",
    codeName: "this.method()",
    description: "Ask the object to do something.",
    fields: [f("method", "Method", "text", "introduce", { maxLength: 40 })],
    lesson: {
      title: "What is `this.method()`?",
      body: "`this.method()` runs one of the object's own methods. It keeps related behaviour packaged with the data.",
      snippet: "this.introduce();",
    },
    js: (b, c) => [`this.${safeIdent(c.field("method"), "introduce")}();`],
    parseJs: (line) => {
      const m = /^this\.([A-Za-z_$][\w$]*)\(\);$/.exec(line.trim());
      return m ? { method: m[1] } : null;
    },
  },
  {
    type: "oop_new",
    category: "js",
    track: "oop",
    label: "Make an object",
    codeName: "new",
    description: "Create one object from a class.",
    fields: [
      f("varName", "Variable", "text", "hero", { maxLength: 40 }),
      f("className", "Class", "text", "Hero", { maxLength: 40 }),
      f("args", "Arguments", "text", "Ada", { maxLength: 100 }),
    ],
    lesson: {
      title: "What is `new`?",
      body: "`new ClassName()` builds a fresh object from a class blueprint. Each object gets its own copy of the properties.",
      snippet: 'const hero = new Hero("Ada");',
    },
    js: (b, c) => [
      `const ${safeIdent(c.field("varName"), "hero")} = new ${safeIdent(c.field("className"), "Hero")}(${argList(c.field("args"))});`,
    ],
    parseJs: (line) => {
      const m =
        /^const ([A-Za-z_$][\w$]*) = new ([A-Za-z_$][\w$]*)\((.*)\);$/.exec(
          line.trim()
        );
      return m ? { varName: m[1], className: m[2], args: m[3] } : null;
    },
  },
];

export const LAB_BLOCK_MAP: Record<string, LabBlockDef> = Object.fromEntries(
  LAB_BLOCKS.map((def) => [def.type, def])
);

export function getLabBlockDef(type: string): LabBlockDef | undefined {
  return LAB_BLOCK_MAP[type];
}

export function labBlocksFor(category: LabCategory, track: LabTrack = "core") {
  return LAB_BLOCKS.filter(
    (def) => def.category === category && (def.track ?? "core") === track
  );
}

export function defaultFields(def: LabBlockDef): Record<string, string> {
  return Object.fromEntries(def.fields.map((field) => [field.id, field.default]));
}

export function makeLabBlock(type: string, id: string): LabBlock | null {
  const def = getLabBlockDef(type);
  if (!def) return null;
  return {
    id,
    type,
    fields: defaultFields(def),
    children: [],
    ...(def.hasElse ? { elseChildren: [] } : {}),
  };
}

/** Blocks that should be treated as code attached to an HTML element. */
export function isAttachedCode(def: LabBlockDef): boolean {
  return def.category === "css" || def.category === "js";
}

export function isWrapper(def: LabBlockDef): boolean {
  return def.wrapper === "html" || def.wrapper === "css" || def.wrapper === "js";
}
