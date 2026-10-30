// Website-development curriculum. Every lesson connects a beginner
// idea to the same HTML, CSS and JavaScript the Builder generates.

export type LessonLevel = "beginner" | "intermediate" | "advanced";

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain?: string;
}

export interface LessonSection {
  heading?: string;
  body?: string; // supports **bold** and `inline code`
  code?: { lang: string; src: string };
  list?: string[];
}

export interface LessonPreview {
  html: string;
  css?: string;
  js?: string;
  note?: string;
}

export interface Lesson {
  id: string;
  level: LessonLevel;
  title: string;
  minutes: number;
  summary: string;
  note: string;
  challenge: string;
  hint?: string;
  preview?: LessonPreview;
  sections: LessonSection[];
  quiz: QuizQuestion[];
}

export const LESSONS: Lesson[] = [
  // ── BEGINNER ─────────────────────────────────────────────────
  {
    id: "html-structure",
    level: "beginner",
    title: "HTML Structure and Semantic Elements",
    minutes: 6,
    summary: "Every page starts with a document skeleton. Learn what belongs in head and body.",
    note: "Remember: `<!doctype html>` tells the browser this is modern HTML. The `<head>` holds information *about* the page (its title, character set and styles). The `<body>` holds everything people actually see. Semantic elements such as `<header>`, `<main>`, `<section>` and `<footer>` describe the job of each area, which helps screen readers and search engines.",
    challenge:
      "Open a blank page in the Builder. Change the H1 to your name, add a paragraph about yourself and a footer line.",
    hint: "Use the Text blocks in the left palette. Select a block on the canvas to edit its words.",
    preview: {
      html: `<header><strong>My Studio</strong></header>
<main>
  <h1>Hello, world!</h1>
  <p>This is a real page with a heading and a paragraph.</p>
</main>
<footer>A small footer lives here.</footer>`,
      css: `header,main,footer{padding:18px}header{border-bottom:1px solid #d8dbea}footer{border-top:1px solid #d8dbea;color:#5b6070}h1{margin:0 0 8px}p{margin:0}`,
      note: "A header, main area and footer — the basic shape of almost every page.",
    },
    sections: [
      {
        body: "HTML is the structure of a page. It tells the browser **what each piece of content is**, not how it looks.",
      },
      {
        code: {
          lang: "html",
          src: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>My first page</title>
  </head>
  <body>
    <header>My Studio</header>
    <main>
      <h1>Hello, world!</h1>
      <p>This is my first paragraph.</p>
    </main>
    <footer>© 2026 Me</footer>
  </body>
</html>`,
        },
      },
      {
        heading: "Why “semantic” matters",
        body: "A `<div>` is a generic box. A `<main>` says “this is the main content”. Using the right element helps screen readers, search engines and the next person reading your code.",
      },
      {
        list: [
          "`<header>` — the top area, often a logo and navigation",
          "`<main>` — the one main part of the page",
          "`<section>` — a themed group of content",
          "`<footer>` — closing information at the bottom",
        ],
      },
    ],
    quiz: [
      {
        q: "Which part of the document holds the content people see?",
        options: ["The <head>", "The <body>", "The <title>"],
        answer: 1,
        explain: "The body holds visible content. The head holds information about the page.",
      },
      {
        q: "Why use <main> instead of a plain <div>?",
        options: [
          "It describes the main content for browsers and assistive technology",
          "It makes the text bigger",
          "It loads faster",
        ],
        answer: 0,
        explain: "Semantic elements explain the purpose of a region, not just its appearance.",
      },
    ],
  },
  {
    id: "headings-paragraphs-links",
    level: "beginner",
    title: "Headings, Paragraphs and Links",
    minutes: 6,
    summary: "Give a page a clear outline and connect it to other pages with real links.",
    note: "Remember: use one `<h1>` per page, then `<h2>` for main sections and `<h3>` inside them. Do not skip levels just to make text smaller — use CSS for size. A link is an `<a>` element and its destination lives in the `href` attribute. Link text should make sense on its own, so “read the guide” is better than “click here”.",
    challenge:
      "Build a page with one H1, two H2 sections, a paragraph under each, and a link to https://developer.mozilla.org.",
    hint: "The heading level dropdown appears in the Style tab when a heading is selected.",
    preview: {
      html: `<h1>Learning the web</h1>
<h2>Start with structure</h2>
<p>Headings create an outline that everyone can follow.</p>
<h2>Then add links</h2>
<p>Read the <a href="https://developer.mozilla.org">MDN web docs</a> to go deeper.</p>`,
      css: `h1{font-size:28px;margin:0 0 12px}h2{font-size:19px;margin:16px 0 6px}p{margin:0 0 8px}a{color:#3b4fd8}`,
      note: "The heading outline is visible even without styles.",
    },
    sections: [
      {
        body: "Headings are the table of contents of your page. Paragraphs hold the reading text. Links move people to another page, file or email address.",
      },
      {
        code: {
          lang: "html",
          src: `<h1>Learning the web</h1>
<h2>Start with structure</h2>
<p>Headings create an outline that everyone can follow.</p>

<h2>Then add links</h2>
<p>Read the <a href="https://developer.mozilla.org">MDN web docs</a>.</p>`,
        },
      },
      {
        list: [
          "`<h1>` — the page title (use one)",
          "`<h2>` and `<h3>` — section and sub-section titles",
          "`<p>` — a paragraph of text",
          "`<a href=\"…\">` — a link to another destination",
        ],
      },
      {
        body: "Good link text describes the destination. Screen-reader users often jump from link to link, so “Read the MDN guide” is much more useful than “Click here”.",
      },
    ],
    quiz: [
      {
        q: "How many <h1> elements should a normal page have?",
        options: ["One", "As many as you like", "None"],
        answer: 0,
        explain: "One H1 names the page. Everything else is a sub-heading.",
      },
      {
        q: "Which attribute holds a link's destination?",
        options: ["src", "href", "alt"],
        answer: 1,
        explain: "`href` is the hyperlink reference. `src` is for images and scripts.",
      },
    ],
  },
  {
    id: "images-alt",
    level: "beginner",
    title: "Images and Alternative Text",
    minutes: 6,
    summary: "Add pictures that load reliably and make sense to everyone.",
    note: "Remember: `<img>` needs `src` (the image address) and `alt` (a short description). Alt text is read aloud by screen readers and shown when an image fails to load. If a picture is purely decorative, use an empty `alt=\"\"` so it is skipped. Never put important words only inside an image.",
    challenge:
      "Add an image block to your page. Write alt text that describes what the picture shows in one short sentence.",
    hint: "The Image block has an Alt text field in the Style tab. Use a full https:// image address.",
    preview: {
      html: `<h1>My cat, Pepper</h1>
<img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMjAiIGhlaWdodD0iMTgwIj48cmVjdCB3aWR0aD0iMzIwIiBoZWlnaHQ9IjE4MCIgZmlsbD0iI2ZmYWM0NSIvPjxjaXJjbGUgY3g9IjE2MCIgY3k9IjkwIiByPSI0MCIgZmlsbD0iIzEwMGQxZSIvPjwvc3ZnPg==" alt="A simple orange drawing of a cat's face" />
<p>Pepper sleeps for roughly eighteen hours a day.</p>`,
      css: `img{display:block;max-width:100%;border-radius:12px;margin:10px 0}p{margin:0}`,
      note: "The alt text describes the picture without needing to see it.",
    },
    sections: [
      {
        body: "An image is not part of the text flow, so the browser needs two pieces of information: where the picture is, and what it means.",
      },
      {
        code: {
          lang: "html",
          src: `<img
  src="https://example.com/pepper.jpg"
  alt="Pepper the cat asleep on a blue cushion"
/>`,
        },
      },
      {
        list: [
          "`src` — the image address (https:// or a local file)",
          "`alt` — a short description of the image",
          "`alt=\"\"` — marks a decorative image that can be skipped",
          "`width` and `height` — optional, but they stop the page jumping while images load",
        ],
      },
      {
        body: "If the internet is slow or the file is missing, the alt text is what people see. It is also what a screen reader announces.",
      },
    ],
    quiz: [
      {
        q: "What is alt text for?",
        options: [
          "Describing an image for people who cannot see it",
          "Making the image load faster",
          "Choosing the image colour",
        ],
        answer: 0,
      },
      {
        q: "A decorative background pattern should have…",
        options: ["A long description", "alt=\"\"", "No src"],
        answer: 1,
        explain: "An empty alt tells assistive technology to skip a purely decorative image.",
      },
    ],
  },
  {
    id: "forms-labels",
    level: "beginner",
    title: "Forms and Real HTML Labels",
    minutes: 7,
    summary: "Connect every input to a visible label so forms work for everyone.",
    note: "Remember: a `<label>` is not decoration. Its `for` attribute must match the input's `id`. Clicking the label then focuses the field, and screen readers announce the label name. Placeholders are examples, not labels — they disappear as soon as someone types.",
    challenge:
      "Open the Login Page template. Select each field and make sure its label is visible above the input, not only inside the placeholder.",
    hint: "The Login Page, Sign-up Form and Contact Form templates already use real labels — study them, then build your own.",
    preview: {
      html: `<form>
  <label for="demo-email">Email address</label>
  <input id="demo-email" name="email" type="email" autocomplete="username" placeholder="you@example.com" required />
  <label for="demo-name">Your name</label>
  <input id="demo-name" name="name" type="text" autocomplete="name" required />
  <button type="submit">Continue</button>
</form>`,
      css: `form{display:flex;flex-direction:column;gap:8px;max-width:340px}label{font-weight:600;font-size:14px}input{padding:9px 11px;border:1px solid #b9bed2;border-radius:8px;font:inherit}button{margin-top:6px;padding:10px;border:0;border-radius:8px;background:#3b4fd8;color:#fff;font:inherit;font-weight:600}`,
      note: "Every field has a label. The placeholder only shows an example.",
    },
    sections: [
      {
        body: "A form collects information. Each field needs a **label** that is always visible — not just a placeholder that vanishes when someone types.",
      },
      {
        code: {
          lang: "html",
          src: `<label for="login-email">Email address</label>
<input
  id="login-email"
  name="email"
  type="email"
  autocomplete="username"
  required
/>

<label for="login-password">Password</label>
<input
  id="login-password"
  name="password"
  type="password"
  autocomplete="current-password"
  required
/>`,
        },
      },
      {
        list: [
          "`for=\"login-email\"` — matches the input's `id`",
          "`name` — the key sent to a server",
          "`type` — email, password, text and more",
          "`autocomplete` — helps password managers fill the right field",
          "`required` — the browser refuses an empty submit",
        ],
      },
      {
        heading: "Be honest about what a form does",
        body: "A form on a static page only checks the input in the browser. It does **not** create an account or send email by itself. A real sign-in needs a backend you control, and you should never store real passwords in browser storage.",
      },
    ],
    quiz: [
      {
        q: "What must a label's `for` attribute match?",
        options: ["The input's id", "The input's placeholder", "The form's name"],
        answer: 0,
        explain: "The for/id pair is what connects a label to its field.",
      },
      {
        q: "Why are placeholders not enough as labels?",
        options: [
          "They disappear once the person starts typing",
          "They are always too long",
          "Browsers cannot display them",
        ],
        answer: 0,
        explain: "A visible label stays put and is announced reliably.",
      },
    ],
  },
  {
    id: "buttons-input-types",
    level: "beginner",
    title: "Buttons and Input Types",
    minutes: 6,
    summary: "Pick the right control and the right input type for the job.",
    note: "Remember: a `<button>` performs an action; an `<a>` goes somewhere. Always set `type=\"button\"` on a button that is not submitting a form, otherwise it may submit by accident. Input types matter: `email` checks the address shape and shows an email keyboard on phones, `password` hides the characters, `number` shows a numeric keypad.",
    challenge:
      "Make a small form with a text field, an email field, a password field and two buttons — one that submits and one that does not.",
    hint: "Use the Button and Input blocks. The Input block's field type dropdown is in the Style tab.",
    preview: {
      html: `<form>
  <label for="t-email">Email</label>
  <input id="t-email" type="email" placeholder="you@example.com" required />
  <div class="row">
    <button type="submit">Send</button>
    <button type="button" class="ghost">Cancel</button>
  </div>
</form>`,
      css: `form{display:flex;flex-direction:column;gap:9px;max-width:340px}label{font-weight:600;font-size:14px}input{padding:9px 11px;border:1px solid #b9bed2;border-radius:8px;font:inherit}.row{display:flex;gap:8px}button{padding:9px 16px;border:0;border-radius:8px;background:#3b4fd8;color:#fff;font:inherit;font-weight:600}.ghost{background:#eef0f8;color:#262b3a}`,
      note: "The email field brings up the right keyboard and checks the address.",
    },
    sections: [
      {
        body: "Buttons and links look similar but do different jobs. A **link** navigates. A **button** acts — submit, save, open a menu.",
      },
      {
        code: {
          lang: "html",
          src: `<button type="submit">Send message</button>
<button type="button">Cancel</button>
<a href="/learn">Read the lessons</a>`,
        },
      },
      {
        heading: "Useful input types",
        list: [
          "`type=\"text\"` — a single line of plain text",
          "`type=\"email\"` — checks the address shape and shows an email keyboard",
          "`type=\"password\"` — hides what is typed",
          "`type=\"number\"` — numeric keypad and number validation",
          "`type=\"checkbox\"` — a yes/no choice",
        ],
      },
      {
        body: "Choosing the right type is free accessibility: phones show a useful keyboard and the browser can catch simple mistakes before anything is sent.",
      },
    ],
    quiz: [
      {
        q: "Which element should navigate to another page?",
        options: ["<button>", "<a href=\"…\">", "<input>"],
        answer: 1,
        explain: "Links navigate. Buttons act on the current page.",
      },
      {
        q: "Which input type shows a numeric keypad on a phone?",
        options: ["type=\"number\"", "type=\"password\"", "type=\"checkbox\""],
        answer: 0,
      },
    ],
  },
  {
    id: "css-colours-fonts-spacing",
    level: "beginner",
    title: "CSS Colours, Fonts and Spacing",
    minutes: 7,
    summary: "Use colour, type and space to make a page comfortable to read.",
    note: "Remember: CSS rules have a selector and a set of declarations. `color` changes text, `background` changes the box behind it, `font-size` sets text size and `padding` adds space **inside** a box while `margin` adds space **outside** it. Check contrast: dark-grey text on white is easy to read, pale grey on white is not.",
    challenge:
      "Choose a text colour and a background for your page. Check that the text is still easy to read, then add 24px of padding to the main section.",
    hint: "The Style tab has colour pickers and a padding control for every selected block.",
    preview: {
      html: `<div class="card">
  <h1>Readable by default</h1>
  <p>Good spacing and strong contrast make a page feel calm.</p>
  <a href="#">A clear link</a>
</div>`,
      css: `body{background:#f4f5fa;color:#222633;font-family:system-ui,sans-serif}.card{max-width:420px;margin:24px auto;padding:28px;background:#fff;border-radius:14px;box-shadow:0 10px 30px rgba(20,24,40,.08)}h1{margin:0 0 10px;font-size:26px}p{margin:0 0 14px;line-height:1.6;color:#4a5063}a{color:#3b4fd8;font-weight:600}`,
      note: "26px heading, 16px body text, generous spacing, strong contrast.",
    },
    sections: [
      {
        body: "CSS controls how a page looks. A rule picks elements with a selector, then changes properties inside curly braces.",
      },
      {
        code: {
          lang: "css",
          src: `.card {
  background: #ffffff;
  color: #222633;
  font-family: system-ui, sans-serif;
  font-size: 16px;
  padding: 28px;
  margin: 24px auto;
  border-radius: 14px;
}`,
        },
      },
      {
        heading: "Spacing has two directions",
        list: [
          "`padding` — space **inside** the box, between the edge and the content",
          "`margin` — space **outside** the box, between it and its neighbours",
          "`gap` — space between items in a flex or grid layout",
        ],
      },
      {
        heading: "Contrast is not optional",
        body: "Aim for body text at 16px or larger and a contrast ratio of at least 4.5:1 against the background. Pale purple on near-black often fails; lighter text or a darker background usually fixes it.",
      },
    ],
    quiz: [
      {
        q: "Which property adds space inside a box?",
        options: ["margin", "padding", "gap"],
        answer: 1,
        explain: "Padding is inside the border. Margin is outside it.",
      },
      {
        q: "Why should body text normally be at least 16px?",
        options: [
          "It is easier to read, especially on phones",
          "Browsers reject smaller text",
          "It makes the page load faster",
        ],
        answer: 0,
      },
    ],
  },
  {
    id: "flexbox",
    level: "beginner",
    title: "Flexbox Layouts",
    minutes: 7,
    summary: "Line things up in a row or a column without fighting margins.",
    note: "Remember: set `display: flex` on the **container**, then choose a direction. `row` lays children left-to-right; `column` stacks them top-to-bottom. `justify-content` spaces items along that direction and `align-items` lines them up across it. `gap` adds even space between children.",
    challenge:
      "Build a navigation bar with a brand on the left and three links on the right. Use gap so the links are evenly spaced.",
    hint: "The Navbar block already uses flexbox. Select it and try changing the gap and padding.",
    preview: {
      html: `<nav class="bar">
  <strong>My Studio</strong>
  <div class="links">
    <a href="#">Work</a>
    <a href="#">About</a>
    <a href="#">Contact</a>
  </div>
</nav>`,
      css: `body{font-family:system-ui,sans-serif}.bar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 20px;background:#100d1e;color:#fff;border-radius:12px}.links{display:flex;gap:18px;flex-wrap:wrap}.links a{color:#cfc9ec;text-decoration:none;font-size:14px}`,
      note: "One flex container pushes the brand left and the links right.",
    },
    sections: [
      {
        body: "Flexbox is for arranging items along one line. It is perfect for navigation bars, button rows and small groups of cards.",
      },
      {
        code: {
          lang: "css",
          src: `.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.links {
  display: flex;
  gap: 18px;
  flex-wrap: wrap;
}`,
        },
      },
      {
        list: [
          "`display: flex` — turns the element into a flex container",
          "`flex-direction: row` — left to right (the default)",
          "`flex-direction: column` — top to bottom",
          "`justify-content` — spacing along the main direction",
          "`align-items` — alignment across the other direction",
          "`flex-wrap: wrap` — move to a new line instead of squeezing",
        ],
      },
    ],
    quiz: [
      {
        q: "Which element gets display: flex?",
        options: ["The container holding the items", "Every child item", "The <body> only"],
        answer: 0,
        explain: "The container becomes the flex context; its direct children become flex items.",
      },
      {
        q: "Which property adds even space between flex items?",
        options: ["gap", "padding", "border"],
        answer: 0,
      },
    ],
  },
  {
    id: "css-grid",
    level: "intermediate",
    title: "CSS Grid",
    minutes: 8,
    summary: "Build tidy rows and columns for galleries, cards and dashboards.",
    note: "Remember: `display: grid` plus `grid-template-columns` creates columns. `repeat(3, minmax(0, 1fr))` means three equal columns that are allowed to shrink. `repeat(auto-fit, minmax(220px, 1fr))` automatically changes the number of columns to fit the screen — a very handy responsive pattern.",
    challenge:
      "Create a section with six image blocks. Use a 3-column grid with a 12px gap, then preview it.",
    hint: "In the Style tab, set the section's Columns value to 3 and its gap to 12.",
    preview: {
      html: `<section class="grid">
  <div class="tile">01</div><div class="tile">02</div><div class="tile">03</div>
  <div class="tile">04</div><div class="tile">05</div><div class="tile">06</div>
</section>`,
      css: `body{font-family:system-ui,sans-serif;background:#f4f5fa}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:16px;max-width:460px;margin:0 auto}.tile{display:grid;place-items:center;height:90px;border-radius:12px;background:#3b4fd8;color:#fff;font-weight:700;font-size:20px}`,
      note: "Three equal columns, even gaps, no floats or clearfixes.",
    },
    sections: [
      {
        body: "Grid is for two-dimensional layouts — rows **and** columns. It is the natural choice for galleries, pricing cards and dashboards.",
      },
      {
        code: {
          lang: "css",
          src: `.gallery {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

/* A responsive version: as many columns as fit. */
.responsive-gallery {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}`,
        },
      },
      {
        list: [
          "`repeat(3, minmax(0, 1fr))` — three equal columns",
          "`gap: 12px` — even space between rows and columns",
          "`auto-fit` — fit as many columns as the width allows",
          "`minmax(220px, 1fr)` — never narrower than 220px",
        ],
      },
    ],
    quiz: [
      {
        q: "What does repeat(3, minmax(0, 1fr)) create?",
        options: ["Three equal columns", "Three rows of text", "Three colours"],
        answer: 0,
      },
      {
        q: "Which pattern adapts the number of columns to the screen?",
        options: [
          "repeat(auto-fit, minmax(220px, 1fr))",
          "repeat(3, 1fr)",
          "display: block",
        ],
        answer: 0,
        explain: "auto-fit lets the browser choose how many columns fit at the current width.",
      },
    ],
  },
  {
    id: "responsive-design",
    level: "intermediate",
    title: "Responsive Web Design",
    minutes: 8,
    summary: "Make one page work on a phone, a tablet and a desktop.",
    note: "Remember: without `<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">` phones pretend to be wide screens and shrink everything. Prefer flexible units (`%`, `rem`, `fr`, `min()`, `max()`) over fixed pixel widths. Media queries such as `@media (max-width: 640px) { … }` let you change layout only on small screens.",
    challenge:
      "Preview your page narrow. If anything overflows sideways, replace fixed widths with min(…, 100%) and let grids wrap.",
    hint: "The Builder preview can be resized by narrowing your browser window.",
    preview: {
      html: `<div class="wrap">
  <h1>Fits every screen</h1>
  <div class="cards">
    <article>Fast</article>
    <article>Flexible</article>
    <article>Friendly</article>
  </div>
</div>`,
      css: `body{margin:0;font-family:system-ui,sans-serif;background:#f4f5fa}.wrap{max-width:640px;margin:0 auto;padding:20px}h1{font-size:clamp(24px,6vw,34px);margin:0 0 14px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}article{padding:16px;border-radius:12px;background:#fff;font-weight:700}@media(max-width:420px){.wrap{padding:14px}}`,
      note: "Resize the preview: the cards re-flow instead of overflowing.",
    },
    sections: [
      {
        body: "Responsive design means the same HTML works on every screen. CSS adapts the layout instead of building a separate mobile site.",
      },
      {
        code: {
          lang: "html",
          src: `<meta name="viewport" content="width=device-width, initial-scale=1" />`,
        },
      },
      {
        code: {
          lang: "css",
          src: `.wrap {
  width: min(640px, 100%);
  margin: 0 auto;
  padding: 20px;
}

@media (max-width: 640px) {
  .wrap { padding: 14px; }
}`,
        },
      },
      {
        list: [
          "Start with the narrow layout, then enhance it",
          "Use `width: min(640px, 100%)` instead of a hard 640px",
          "Let grids use `auto-fit` so columns wrap",
          "Use `clamp()` for headings that grow with the screen",
          "Test by narrowing the window — no horizontal scrolling allowed",
        ],
      },
    ],
    quiz: [
      {
        q: "What does the viewport meta tag do?",
        options: [
          "Tells phones to use the real device width",
          "Loads a mobile stylesheet",
          "Blocks small screens",
        ],
        answer: 0,
      },
      {
        q: "A layout overflows sideways on a phone. What is a likely cause?",
        options: ["A fixed width wider than the screen", "Too much alt text", "Using H2 headings"],
        answer: 0,
      },
    ],
  },

  // ── INTERMEDIATE / ADVANCED ──────────────────────────────────
  {
    id: "javascript-events",
    level: "intermediate",
    title: "JavaScript Events",
    minutes: 8,
    summary: "React to clicks, typing and key presses with addEventListener.",
    note: "Remember: `addEventListener(\"click\", handler)` says “when this element is clicked, run this function”. The handler receives an **event object** with details such as `event.target` (what was clicked). Use `event.preventDefault()` to stop a browser default, like a form reloading the page. Keep JavaScript in one script and select elements by id.",
    challenge:
      "Add a button that changes a paragraph's text when clicked. Test it in Code Lab, then read the generated JavaScript.",
    hint: "Code Lab's “When clicked” block already writes addEventListener for you.",
    preview: {
      html: `<h1 id="title">Hello</h1>
<button id="change" type="button">Change the title</button>`,
      css: `body{font-family:system-ui,sans-serif;padding:20px}h1{margin:0 0 12px}button{padding:10px 16px;border:0;border-radius:9px;background:#3b4fd8;color:#fff;font:inherit;font-weight:600}`,
      js: `document.getElementById("change").addEventListener("click", function () {
  document.getElementById("title").textContent = "You clicked the button!";
});`,
      note: "Click the button. The JavaScript changes the heading text.",
    },
    sections: [
      {
        body: "JavaScript makes a page react. An **event** is something that happens: a click, a key press, a form submit or a page finishing loading.",
      },
      {
        code: {
          lang: "js",
          src: `const button = document.getElementById("change");
const title = document.getElementById("title");

button.addEventListener("click", function () {
  title.textContent = "You clicked the button!";
});`,
        },
      },
      {
        list: [
          "`addEventListener(\"click\", fn)` — run `fn` when clicked",
          "`\"keydown\"` / `\"keyup\"` — physical key presses",
          "`\"submit\"` — a form was submitted",
          "`event.preventDefault()` — stop the browser's default action",
          "`event.target` — the element that received the event",
        ],
      },
    ],
    quiz: [
      {
        q: "Which method listens for a click?",
        options: ["addEventListener(\"click\", fn)", "onClick(fn)", "clickEvent(fn)"],
        answer: 0,
      },
      {
        q: "What does event.preventDefault() do on a form submit?",
        options: [
          "Stops the page from reloading so your code can run",
          "Deletes the form",
          "Disables every input",
        ],
        answer: 0,
      },
    ],
  },
  {
    id: "dom-manipulation",
    level: "intermediate",
    title: "DOM Manipulation",
    minutes: 8,
    summary: "Read and change the page after it has loaded.",
    note: "Remember: the **DOM** is the live tree of elements. `document.getElementById(\"x\")` finds one; `querySelector` finds the first match for a CSS selector. Change text with `textContent` (not `innerHTML` when the text comes from a person) and classes with `classList.add/remove/toggle`. Changes happen instantly without reloading.",
    challenge:
      "Create a light/dark toggle. One click adds a class to the body; the next click removes it.",
    hint: "Use classList.toggle(\"dark\") and define the .dark styles in CSS.",
    preview: {
      html: `<div class="panel">
  <p id="status">The light is on.</p>
  <button id="toggle" type="button">Toggle the light</button>
</div>`,
      css: `body{font-family:system-ui,sans-serif;padding:20px;background:#f4f5fa;transition:background .2s}.panel{padding:20px;border-radius:12px;background:#fff}.panel.dark{background:#171722;color:#f5f3ff}button{margin-top:10px;padding:9px 15px;border:0;border-radius:9px;background:#3b4fd8;color:#fff;font:inherit;font-weight:600}`,
      js: `const panel = document.querySelector(".panel");
const status = document.getElementById("status");
document.getElementById("toggle").addEventListener("click", function () {
  const dark = panel.classList.toggle("dark");
  status.textContent = dark ? "The light is off." : "The light is on.";
});`,
      note: "classList.toggle changes the class and the CSS does the rest.",
    },
    sections: [
      {
        body: "The browser turns your HTML into a tree of nodes called the DOM. JavaScript can find any node and change it while the page is open.",
      },
      {
        code: {
          lang: "js",
          src: `const panel = document.querySelector(".panel");
const status = document.getElementById("status");

document.getElementById("toggle").addEventListener("click", () => {
  const dark = panel.classList.toggle("dark");
  status.textContent = dark ? "The light is off." : "The light is on.";
});`,
        },
      },
      {
        list: [
          "`getElementById(\"id\")` — one element by id",
          "`querySelector(\".panel\")` — the first match for a CSS selector",
          "`textContent` — safe way to change text",
          "`classList.add`, `remove`, `toggle` — change styling hooks",
          "`element.hidden = true` — hide without deleting",
        ],
      },
      {
        body: "Prefer `textContent` over `innerHTML` when the value comes from a person. `innerHTML` can run injected markup; `textContent` always treats it as plain text.",
      },
    ],
    quiz: [
      {
        q: "Which is the safe way to insert user-written text?",
        options: ["innerHTML", "textContent", "document.write"],
        answer: 1,
        explain: "textContent never interprets the value as HTML.",
      },
      {
        q: "What does classList.toggle(\"dark\") do?",
        options: [
          "Adds the class if missing, removes it if present",
          "Deletes the element",
          "Reloads the page",
        ],
        answer: 0,
      },
    ],
  },
  {
    id: "form-validation",
    level: "intermediate",
    title: "Form Validation",
    minutes: 8,
    summary: "Use the browser's built-in checks, then add friendly messages.",
    note: "Remember: `required`, `type=\"email\"`, `minlength` and `pattern` give you validation for free. The form only submits when the checks pass. In JavaScript, call `form.checkValidity()` to ask “is everything valid?” and `event.preventDefault()` to stop a real submission while you show your own message. Always validate again on the server — browser checks can be bypassed.",
    challenge:
      "Make an email field required. Try submitting it empty and with a broken address, then add a helpful message below the field.",
    hint: "The Contact Form template includes a starter validation script you can edit in the Code tab.",
    preview: {
      html: `<form id="demo-form" novalidate>
  <label for="v-email">Email address</label>
  <input id="v-email" name="email" type="email" required placeholder="you@example.com" />
  <p id="msg" role="status"></p>
  <button type="submit">Join the list</button>
</form>`,
      css: `form{font-family:system-ui,sans-serif;display:flex;flex-direction:column;gap:8px;max-width:340px;padding:20px}label{font-weight:600;font-size:14px}input{padding:9px 11px;border:1px solid #b9bed2;border-radius:8px;font:inherit}#msg{min-height:20px;margin:0;font-size:13px;color:#b42318}button{padding:9px 15px;border:0;border-radius:9px;background:#3b4fd8;color:#fff;font:inherit;font-weight:600}`,
      js: `const form = document.getElementById("demo-form");
const email = document.getElementById("v-email");
const msg = document.getElementById("msg");
form.addEventListener("submit", function (event) {
  event.preventDefault();
  if (!email.value.trim()) {
    msg.textContent = "Please enter your email address.";
  } else if (!email.validity.valid) {
    msg.textContent = "That email address does not look right.";
  } else {
    msg.textContent = "Looks good! A real form would send this to a server.";
  }
});`,
      note: "Try an empty value and a broken address — the messages change.",
    },
    sections: [
      {
        body: "Validation stops bad data before it reaches a server. Start with HTML attributes; they work even when JavaScript fails to load.",
      },
      {
        code: {
          lang: "html",
          src: `<form>
  <label for="email">Email address</label>
  <input
    id="email"
    name="email"
    type="email"
    autocomplete="email"
    required
    minlength="5"
  />
  <button type="submit">Join</button>
</form>`,
        },
      },
      {
        code: {
          lang: "js",
          src: `form.addEventListener("submit", (event) => {
  if (!form.checkValidity()) {
    event.preventDefault();
    message.textContent = "Please fix the highlighted fields.";
  }
});`,
        },
      },
      {
        list: [
          "`required` — the field may not be empty",
          "`type=\"email\"` — checks the shape of an address",
          "`minlength` / `maxlength` — text length limits",
          "`pattern` — a regular expression for custom formats",
          "Server-side validation — always required for real data",
        ],
      },
    ],
    quiz: [
      {
        q: "Which attribute makes a field mandatory?",
        options: ["required", "important", "must"],
        answer: 0,
      },
      {
        q: "Why is server-side validation still needed?",
        options: [
          "Browser checks can be bypassed",
          "HTML does not support validation",
          "It makes the page prettier",
        ],
        answer: 0,
      },
    ],
  },
  {
    id: "accessibility",
    level: "advanced",
    title: "Accessibility Fundamentals",
    minutes: 9,
    summary: "Build pages that work with a keyboard, a screen reader or a small screen.",
    note: "Remember the basics: real headings, labels tied to inputs, alt text, strong contrast, visible focus rings and enough time to read. Use buttons for actions and links for navigation. Test with Tab and Shift+Tab only — if you cannot reach or see a control, neither can many other people. `aria-label` is a fallback for controls with no visible text, not a replacement for visible labels.",
    challenge:
      "Tab through your whole page. Every interactive element should show a clear focus ring, and the order should follow the page.",
    hint: "The Builder keeps native focus outlines. Test the preview, not just the editor.",
    preview: {
      html: `<h1>Accessible by design</h1>
<p>Try pressing Tab to move through these controls.</p>
<label for="a-name">Your name</label>
<input id="a-name" type="text" />
<button type="button">Save</button>
<a href="https://developer.mozilla.org">Read the MDN accessibility guide</a>`,
      css: `body{font-family:system-ui,sans-serif;padding:20px;max-width:420px}h1{margin:0 0 8px;font-size:24px}label{display:block;margin-top:12px;font-weight:600;font-size:14px}input,button{font:inherit;margin-top:6px;padding:9px 12px;border-radius:8px;border:1px solid #b9bed2}button{background:#3b4fd8;color:#fff;border:0;font-weight:600}a{display:block;margin-top:12px;color:#3b4fd8}:focus-visible{outline:3px solid #b45309;outline-offset:2px}`,
      note: "Tab through the preview. The focus ring is always visible.",
    },
    sections: [
      {
        body: "Accessibility means more people can use your page: people using keyboards, screen readers, zoom, dark mode, or a phone in bright sunlight.",
      },
      {
        heading: "The high-value checklist",
        list: [
          "One clear H1, then headings in order",
          "A visible label for every input",
          "Alt text for meaningful images",
          "Text contrast of at least 4.5:1",
          "Visible focus rings — never `outline: none` without a replacement",
          "Enough target size — about 44 × 44px for touch",
          "No information conveyed by colour alone",
          "Language set with `<html lang=\"en\">`",
        ],
      },
      {
        heading: "Keyboard first",
        body: "Native `<button>`, `<a>` and `<input>` are keyboard accessible for free. Custom clickable `<div>`s are not. If you must build a custom control, add `tabindex=\"0\"`, handle Enter and Space, and give it a role and a name.",
      },
      {
        code: {
          lang: "css",
          src: `:focus-visible {
  outline: 3px solid #b45309;
  outline-offset: 2px;
}`,
        },
      },
    ],
    quiz: [
      {
        q: "Which element is keyboard accessible without extra work?",
        options: ["<div onclick=\"…\">", "<button>", "<span>"],
        answer: 1,
        explain: "Native controls already support Tab, Enter and Space.",
      },
      {
        q: "What is a good reason to keep focus outlines?",
        options: [
          "They show keyboard users where they are",
          "They make the page load faster",
          "They are required by CSS",
        ],
        answer: 0,
      },
    ],
  },
  {
    id: "dev-tools",
    level: "intermediate",
    title: "Browser Developer Tools",
    minutes: 8,
    summary: "Inspect elements, test CSS and read errors without guessing.",
    note: "Remember: press F12 (or right-click → Inspect) to open DevTools. The **Elements** panel shows the live DOM; the **Styles** panel shows which CSS rules apply. The **Console** shows errors and `console.log` output. The **Network** panel shows what loaded. Code Lab now shows console output in its own Console tab so you can start without DevTools.",
    challenge:
      "Open Code Lab, add a “Log a message” block and watch the message appear in the Console tab. Then change it and run again.",
    hint: "The Console tab sits beside Preview, HTML, CSS and JS in Code Lab.",
    sections: [
      {
        body: "Developer tools are built into every browser. They turn “it doesn't work” into “this exact element has this exact problem”.",
      },
      {
        list: [
          "**Elements** — inspect the live DOM and edit CSS temporarily",
          "**Console** — read errors and `console.log` messages",
          "**Sources** — set breakpoints and step through JavaScript",
          "**Network** — see which files loaded and how long they took",
          "**Application** — inspect local storage and cookies",
        ],
      },
      {
        code: {
          lang: "js",
          src: `console.log("Page loaded");
console.warn("This is a warning");
console.error("This is an error message");`,
        },
      },
      {
        body: "DevTools changes are temporary. When you reload, the page returns to your real files — so copy any CSS you want to keep back into your project.",
      },
    ],
    quiz: [
      {
        q: "Which panel shows console.log output?",
        options: ["Elements", "Console", "Network"],
        answer: 1,
      },
      {
        q: "Are CSS edits in DevTools saved permanently?",
        options: [
          "No — they disappear on reload",
          "Yes — they edit your file",
          "Only on weekdays",
        ],
        answer: 0,
      },
    ],
  },
  {
    id: "exporting-sharing",
    level: "advanced",
    title: "Exporting and Sharing Websites",
    minutes: 8,
    summary: "Turn your project into files that run anywhere.",
    note: "Remember: a website is just files. Exporting produces an `index.html` plus any CSS and JavaScript it needs. Keep the folder structure together, open `index.html` in a browser to test, and zip the folder before sharing. A `.blissweb` project file is for editing later; an exported HTML file is for viewing and hosting. They are not the same thing.",
    challenge:
      "Export your project, unzip it, and open index.html by double-clicking it. Confirm the page looks the same without the Builder.",
    hint: "Use the File menu in the Builder to export the page. Save a .blissweb copy too if you want to keep editing.",
    sections: [
      {
        body: "Your project lives in two forms: an editable project file and an exported website. Keep both.",
      },
      {
        list: [
          "**Export HTML** — one ready-to-open page for sharing or hosting",
          "**Save project file (.blissweb)** — editable backup you can reopen",
          "Keep `index.html`, CSS and JavaScript in the same folder",
          "Test by opening `index.html` directly in a browser",
        ],
      },
      {
        body: "To share, zip the whole folder rather than sending a single HTML file if it references separate assets. Anyone can unzip it and open the page — no account and no special software.",
      },
      {
        heading: "What “done” looks like",
        list: [
          "The page opens without a server",
          "Images load from relative paths or trusted URLs",
          "Links go to real destinations",
          "There are no console errors",
        ],
      },
    ],
    quiz: [
      {
        q: "What is a .blissweb file for?",
        options: [
          "Reopening and editing the project later",
          "Hosting a live website",
          "Storing passwords",
        ],
        answer: 0,
      },
      {
        q: "How should you test an exported site?",
        options: [
          "Open index.html in a browser",
          "Only inside the Builder",
          "Email it to yourself",
        ],
        answer: 0,
      },
    ],
  },
  {
    id: "free-publishing",
    level: "advanced",
    title: "Publishing a Website for Free",
    minutes: 9,
    summary: "Put a real page on the internet without paying for hosting.",
    note: "Remember: static hosting serves HTML, CSS and JavaScript files. Free options include GitHub Pages, Cloudflare Pages and Netlify's free tier — each has limits and may show a subdomain. Publishing means uploading files and choosing the folder that contains `index.html`. Never put secrets, API keys or real passwords in a static site: anyone can read the files.",
    challenge:
      "Create a free GitHub account, make a repository, upload your exported files and turn on GitHub Pages. Open the public link on your phone.",
    hint: "The exact menu names change over time. Search “GitHub Pages quickstart” for the current steps.",
    sections: [
      {
        body: "Publishing puts your files on a computer that stays online. For a static site, free hosting is genuinely enough.",
      },
      {
        heading: "A simple free route: GitHub Pages",
        list: [
          "Create a free GitHub account",
          "Make a repository and upload `index.html` and its assets",
          "Open **Settings → Pages** and choose the branch to publish",
          "Wait for the link, then open it on another device",
        ],
      },
      {
        heading: "Other free static hosts",
        list: [
          "**Cloudflare Pages** — generous free tier, fast global network",
          "**Netlify** — drag-and-drop deploys and a free subdomain",
          "**Vercel** — free hobby projects, good for frameworks too",
        ],
      },
      {
        body: "Free tiers can change. Always read the current limits, and remember that anything in a static site is public. Use a backend or a serverless function for private data and real authentication.",
      },
      {
        heading: "Before you publish",
        list: [
          "Replace demo text and placeholder images",
          "Check the page on a phone",
          "Fix broken links and console errors",
          "Add a real page title and description",
          "Get permission before publishing someone else's photos",
        ],
      },
    ],
    quiz: [
      {
        q: "What does static hosting serve?",
        options: [
          "HTML, CSS and JavaScript files",
          "Only database queries",
          "Private passwords",
        ],
        answer: 0,
      },
      {
        q: "Which file should sit at the root of a published site?",
        options: ["index.html", "project.blissweb", "notes.txt"],
        answer: 0,
      },
    ],
  },
];

export const LEVEL_META: Record<LessonLevel, { label: string; color: string }> = {
  beginner: { label: "Beginner", color: "#34d399" },
  intermediate: { label: "Intermediate", color: "#fbbf24" },
  advanced: { label: "Advanced", color: "#fb7185" },
};

export function getLesson(id: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === id);
}
