// Palette metadata + "what is this?" lessons for the website builder.

import type { WebNodeType } from "./types";

export type WebCategory = "layout" | "text" | "media" | "forms" | "nav";

export interface WebBlockDef {
  type: WebNodeType;
  label: string;
  codeName: string;
  category: WebCategory;
  description: string;
  lesson: { title: string; body: string; snippet: string };
}

export const WEB_CATEGORY_META: Record<WebCategory, { label: string; color: string }> = {
  layout: { label: "Layout", color: "#9d7bff" },
  text: { label: "Text", color: "#ffac45" },
  media: { label: "Images", color: "#34d399" },
  forms: { label: "Forms", color: "#65a5ff" },
  nav: { label: "Navigation", color: "#22d3ee" },
};

export const WEB_BLOCKS: WebBlockDef[] = [
  {
    type: "section",
    label: "Section",
    codeName: "<section>",
    category: "layout",
    description: "A full-width band that holds other elements.",
    lesson: {
      title: "What is a section?",
      body: "A section groups related content on a page. It becomes a real <section> element and can hold any other block.",
      snippet: '<section class="hero">...</section>',
    },
  },
  {
    type: "card",
    label: "Card",
    codeName: "<div>",
    category: "layout",
    description: "A rounded box for a small piece of content.",
    lesson: {
      title: "What is a card?",
      body: "A card is a <div> with a background, border and rounded corners. It keeps small groups of content tidy.",
      snippet: '<div class="card">...</div>',
    },
  },
  {
    type: "form",
    label: "Form",
    codeName: "<form>",
    category: "forms",
    description: "Collects input and runs a real submit check.",
    lesson: {
      title: "What is a form?",
      body: "A <form> groups inputs and a button. The starter JavaScript listens for submit, stops the page reloading and checks that every field has a value.",
      snippet: '<form>\n  <input type="email" />\n  <button>Send</button>\n</form>',
    },
  },
  {
    type: "navbar",
    label: "Navbar",
    codeName: "<nav>",
    category: "nav",
    description: "A brand and a row of links at the top of the page.",
    lesson: {
      title: "What is a navbar?",
      body: "A <nav> element holds the main links for a page. Screen readers announce it as navigation, which helps people jump straight to it.",
      snippet: '<nav>\n  <span class="brand">My site</span>\n  <a href="#">Work</a>\n</nav>',
    },
  },
  {
    type: "footer",
    label: "Footer",
    codeName: "<footer>",
    category: "nav",
    description: "A closing line at the bottom of the page.",
    lesson: {
      title: "What is a footer?",
      body: "The <footer> sits at the end of a page and usually holds a copyright line, contact details or small links.",
      snippet: "<footer>© 2026 My Studio</footer>",
    },
  },
  {
    type: "heading",
    label: "Heading",
    codeName: "<h1>–<h3>",
    category: "text",
    description: "A title or sub-title. Pick its level in the inspector.",
    lesson: {
      title: "What is a heading?",
      body: "Headings give a page structure. There should be one <h1> per page, then <h2> for main sections and <h3> inside them. Search engines and screen readers use them like a table of contents.",
      snippet: "<h1>My first page</h1>",
    },
  },
  {
    type: "paragraph",
    label: "Paragraph",
    codeName: "<p>",
    category: "text",
    description: "A block of ordinary text.",
    lesson: {
      title: "What is a paragraph?",
      body: "A <p> element holds a run of text. Keep paragraphs short on the web so they are easy to read on a phone.",
      snippet: "<p>Hello from my page!</p>",
    },
  },
  {
    type: "link",
    label: "Link",
    codeName: "<a>",
    category: "text",
    description: "Sends the visitor to another page or email address.",
    lesson: {
      title: "What is a link?",
      body: "An <a> element needs an href — the destination. Use https:// for websites or mailto: for email.",
      snippet: '<a href="https://example.com">Visit</a>',
    },
  },
  {
    type: "button",
    label: "Button",
    codeName: "<button>",
    category: "forms",
    description: "A real button. Style it in the inspector.",
    lesson: {
      title: "What is a button?",
      body: "A <button> is for an action on the page, while a link goes somewhere. Use a button for submit, save or play.",
      snippet: '<button type="button">Get started</button>',
    },
  },
  {
    type: "label",
    label: "Label",
    codeName: "<label>",
    category: "forms",
    description: "A visible name for the field below it.",
    lesson: {
      title: "What is a label?",
      body: "A <label> names a form control. Its for attribute must match the input's id, so clicking the label focuses the field and screen readers announce the right name. Placeholders are examples, not labels.",
      snippet: '<label for="email">Email address</label>\n<input id="email" type="email" />',
    },
  },
  {
    type: "input",
    label: "Input",
    codeName: "<input>",
    category: "forms",
    description: "A text, email or password field.",
    lesson: {
      title: "What is an input?",
      body: "An <input> collects one piece of information. type='email' brings up the right keyboard on a phone and lets the browser check the address.",
      snippet: '<input type="email" placeholder="Email" />',
    },
  },
  {
    type: "textarea",
    label: "Message box",
    codeName: "<textarea>",
    category: "forms",
    description: "A larger multi-line text field.",
    lesson: {
      title: "What is a textarea?",
      body: "A <textarea> is for longer answers, such as a message. Give it a visible label and a name, just like an input.",
      snippet: '<label for="message">Message</label>\n<textarea id="message" rows="4"></textarea>',
    },
  },
  {
    type: "checkbox",
    label: "Checkbox",
    codeName: "<input type=checkbox>",
    category: "forms",
    description: "A yes/no choice with a label.",
    lesson: {
      title: "What is a checkbox?",
      body: "A checkbox is an input with type='checkbox'. It needs a label so people know what they are agreeing to.",
      snippet: '<label><input type="checkbox" /> I agree</label>',
    },
  },
  {
    type: "image",
    label: "Image",
    codeName: "<img>",
    category: "media",
    description: "A picture from a URL. Always keeps its alt text.",
    lesson: {
      title: "What is an image?",
      body: "The <img> tag needs src (where the picture lives) and alt (a short description for anyone who cannot see it).",
      snippet: '<img src="photo.png" alt="My cat" />',
    },
  },
  {
    type: "divider",
    label: "Divider",
    codeName: "<hr>",
    category: "media",
    description: "A thin line between two parts of the page.",
    lesson: {
      title: "What is a divider?",
      body: "An <hr> marks a thematic break. With CSS it becomes a simple line without adding extra markup.",
      snippet: "<hr />",
    },
  },
];

export function getWebBlock(type: WebNodeType): WebBlockDef | undefined {
  return WEB_BLOCKS.find((block) => block.type === type);
}
