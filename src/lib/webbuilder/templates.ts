// Starter content for the website builder. Every template produces a
// real, editable page — no empty placeholders and no screenshots.

import { uid } from "@/lib/id";
import type { WebDoc, WebNode, WebNodeType, NodeStyle } from "./types";

export interface WebTemplate {
  id: string;
  name: string;
  description: string;
  category: "page" | "part";
  level: "Beginner" | "Intermediate" | "Advanced";
  minutes: number;
  accent: string;
  build: () => WebDoc;
}

function node(
  type: WebNodeType,
  props: Omit<Partial<WebNode>, "type"> = {},
  children: WebNode[] = []
): WebNode {
  return { id: uid("n"), type, style: {}, children, ...props };
}

const text = (
  type: WebNodeType,
  value: string,
  extra: NodeStyle & { level?: 1 | 2 | 3; href?: string } = {}
) => {
  const { level, href, ...style } = extra;
  return node(type, {
    text: value,
    style,
    ...(level ? { level } : {}),
    ...(href ? { href } : {}),
  });
};

/**
 * A real label + field pair. The label points at the input's id, so
 * clicking the words focuses the field and screen readers announce it.
 */
function field(
  labelText: string,
  input: Partial<WebNode> & { inputType?: WebNode["inputType"] },
  style: NodeStyle = {}
): WebNode[] {
  const control = node("input", input);
  const label = text("label", labelText, { fontSize: 14, fontWeight: 600, ...style });
  label.htmlFor = control.id;
  return [label, control];
}

function messageField(
  labelText: string,
  input: Partial<WebNode>,
  style: NodeStyle = {}
): WebNode[] {
  const control = node("textarea", input);
  const label = text("label", labelText, { fontSize: 14, fontWeight: 600, ...style });
  label.htmlFor = control.id;
  return [label, control];
}

function swatch(from: string, to: string, label: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="600" height="400" fill="url(#g)"/><text x="40" y="360" fill="#ffffff" font-family="sans-serif" font-size="42" font-weight="700">${label}</text></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

function doc(name: string, nodes: WebNode[]): WebDoc {
  const now = Date.now();
  return {
    version: 1,
    id: uid("web"),
    name,
    ownerId: "local",
    status: "draft",
    createdAt: now,
    updatedAt: now,
    nodes,
  };
}

const nav = (brand: string, links: string[]) =>
  node(
    "navbar",
    { text: brand, style: { padding: 18, background: "#100d1e" } },
    links.map((label) =>
      text("link", label, { href: "#", color: "#a6a0c3", fontSize: 14 })
    )
  );

const footer = (copy: string) =>
  node(
    "footer",
    {
      text: copy,
      style: { padding: 24, color: "#a6a0c3", fontSize: 13, align: "center" },
    },
    []
  );

export const WEB_TEMPLATES: WebTemplate[] = [
  {
    id: "login-page",
    name: "Login Page",
    description: "A centred sign-in card with real labels, correct input types and browser validation.",
    category: "page",
    level: "Beginner",
    minutes: 15,
    accent: "#ffac45",
    build: () =>
      doc("Login Page", [
        node(
          "section",
          {
            style: {
              width: "min(420px, 100%)",
              margin: "40px auto",
              padding: 32,
              background: "#100d1e",
              radius: 18,
              border: true,
            },
          },
          [
            text("heading", "Welcome back", { level: 1, fontSize: 32, fontWeight: 800 }),
            text("paragraph", "Sign in to keep building.", { color: "#a6a0c3" }),
            node("form", { style: { gap: 10, margin: "8px 0 0" } }, [
              ...field("Email address", {
                placeholder: "you@example.com",
                inputType: "email",
                name: "email",
                autocomplete: "username",
                required: true,
              }),
              ...field("Password", {
                placeholder: "Your password",
                inputType: "password",
                name: "password",
                autocomplete: "current-password",
                required: true,
              }),
              text("button", "Sign in", {
                background: "#6246f5",
                color: "#f7f5ff",
                padding: 12,
                radius: 10,
                fontWeight: 700,
              }),
            ]),
            text(
              "paragraph",
              "Demo only: this page checks the fields in your browser. Real sign-in needs a server you control — never store real passwords in the browser.",
              { color: "#8f89ad", fontSize: 12, margin: "8px 0 0" }
            ),
            text("paragraph", "No account yet? Create one →", {
              color: "#a6a0c3",
              fontSize: 13,
            }),
          ]
        ),
      ]),
  },
  {
    id: "portfolio",
    name: "Portfolio",
    description: "A personal page with a hero, a project card and your contact details.",
    category: "page",
    level: "Beginner",
    minutes: 20,
    accent: "#9d7bff",
    build: () =>
      doc("Portfolio", [
        nav("Alex Chen", ["Work", "About", "Contact"]),
        node("section", { style: { padding: 32 } }, [
          text("heading", "Hi, I'm Alex.", { level: 1, fontSize: 44, fontWeight: 800 }),
          text("paragraph", "I build small, useful websites and I am learning something new every week.", {
            color: "#a6a0c3",
            fontSize: 18,
          }),
          text("button", "See my work", {
            background: "#6246f5",
            color: "#f7f5ff",
            padding: 12,
            radius: 10,
            fontWeight: 700,
            width: "180px",
          }),
        ]),
        node("section", { style: { padding: 32, background: "#100d1e", radius: 18 } }, [
          text("heading", "Selected work", { level: 2, fontSize: 26, fontWeight: 800 }),
          node("card", { style: { padding: 20, radius: 14, margin: "8px 0 0" } }, [
            text("heading", "Weather widget", { level: 3, fontSize: 18, fontWeight: 700 }),
            text("paragraph", "A tiny dashboard that shows today's forecast for your town.", {
              color: "#a6a0c3",
            }),
          ]),
        ]),
        footer("© 2026 Alex Chen · Built with BlissPlayStudio"),
      ]),
  },
  {
    id: "landing-page",
    name: "Landing Page",
    description: "A headline, three feature cards and a clear call to action.",
    category: "page",
    level: "Intermediate",
    minutes: 20,
    accent: "#65a5ff",
    build: () =>
      doc("Landing Page", [
        nav("Northwind", ["Features", "Pricing", "Contact"]),
        node("section", { style: { padding: 40, align: "center" } }, [
          text("heading", "Ship your idea this week.", {
            level: 1,
            fontSize: 46,
            fontWeight: 800,
            align: "center",
          }),
          text(
            "paragraph",
            "A simple page, real code and a live preview. Start from a template and make it yours.",
            { color: "#a6a0c3", fontSize: 18, align: "center" }
          ),
          text("button", "Start free", {
            background: "#6246f5",
            color: "#f7f5ff",
            padding: 12,
            radius: 10,
            fontWeight: 700,
            width: "160px",
            margin: "10px auto 0",
          }),
        ]),
        node("section", { style: { padding: 24, gap: 16, grid: 3 } }, [
          node("card", { style: { padding: 20, radius: 14 } }, [
            text("heading", "Fast", { level: 3, fontSize: 18, fontWeight: 700 }),
            text("paragraph", "Everything runs in the browser, so the preview updates instantly.", {
              color: "#a6a0c3",
              fontSize: 14,
            }),
          ]),
          node("card", { style: { padding: 20, radius: 14 } }, [
            text("heading", "Readable", { level: 3, fontSize: 18, fontWeight: 700 }),
            text("paragraph", "Every element writes clean HTML and CSS you can study and change.", {
              color: "#a6a0c3",
              fontSize: 14,
            }),
          ]),
          node("card", { style: { padding: 20, radius: 14 } }, [
            text("heading", "Yours", { level: 3, fontSize: 18, fontWeight: 700 }),
            text("paragraph", "Export the full page or publish it when you are happy with it.", {
              color: "#a6a0c3",
              fontSize: 14,
            }),
          ]),
        ]),
        footer("© 2026 Northwind"),
      ]),
  },
  {
    id: "signup-form",
    name: "Sign-up Form",
    description: "Name, email, password and a consent checkbox — all with real labels and validation.",
    category: "page",
    level: "Intermediate",
    minutes: 15,
    accent: "#34d399",
    build: () =>
      doc("Sign-up Form", [
        node(
          "section",
          {
            style: {
              width: "min(460px, 100%)",
              margin: "40px auto",
              padding: 32,
              background: "#100d1e",
              radius: 18,
              border: true,
            },
          },
          [
            text("heading", "Create your account", { level: 1, fontSize: 30, fontWeight: 800 }),
            text("paragraph", "It takes about a minute.", { color: "#a6a0c3" }),
            node("form", { style: { gap: 10, margin: "8px 0 0" } }, [
              ...field("Your name", {
                placeholder: "Alex Chen",
                inputType: "text",
                name: "name",
                autocomplete: "name",
                required: true,
              }),
              ...field("Email address", {
                placeholder: "you@example.com",
                inputType: "email",
                name: "email",
                autocomplete: "email",
                required: true,
              }),
              ...field("Choose a password", {
                placeholder: "At least 8 characters",
                inputType: "password",
                name: "new-password",
                autocomplete: "new-password",
                required: true,
              }),
              node("checkbox", {
                text: "I agree to be kind and safe online.",
                required: true,
              }),
              text("button", "Create account", {
                background: "#34d399",
                color: "#080710",
                padding: 12,
                radius: 10,
                fontWeight: 800,
              }),
            ]),
            text(
              "paragraph",
              "Demo only: this form does not create a real account. A real sign-up needs a secure backend and server-side validation.",
              { color: "#8f89ad", fontSize: 12, margin: "8px 0 0" }
            ),
          ]
        ),
      ]),
  },
  {
    id: "photo-gallery",
    name: "Photo Gallery",
    description: "A responsive image grid that you can point at your own pictures.",
    category: "page",
    level: "Intermediate",
    minutes: 15,
    accent: "#ffac45",
    build: () =>
      doc("Photo Gallery", [
        node("section", { style: { padding: 28 } }, [
          text("heading", "Photo wall", { level: 1, fontSize: 40, fontWeight: 800 }),
          text("paragraph", "Six pictures, one tidy grid. Swap the sources for your own photos.", {
            color: "#a6a0c3",
          }),
        ]),
        node("section", { style: { padding: 8, gap: 12, grid: 3 } }, [
          node("image", { src: swatch("#ffac45", "#6246f5", "01"), alt: "Sunset study", style: { radius: 12 } }),
          node("image", { src: swatch("#65a5ff", "#34d399", "02"), alt: "Blue hills", style: { radius: 12 } }),
          node("image", { src: swatch("#9d7bff", "#ffac45", "03"), alt: "Purple garden", style: { radius: 12 } }),
          node("image", { src: swatch("#34d399", "#65a5ff", "04"), alt: "Green coast", style: { radius: 12 } }),
          node("image", { src: swatch("#6246f5", "#9d7bff", "05"), alt: "Night city", style: { radius: 12 } }),
          node("image", { src: swatch("#f7f5ff", "#65a5ff", "06"), alt: "Winter light", style: { radius: 12 } }),
        ]),
        footer("Made in BlissPlayStudio"),
      ]),
  },
  {
    id: "resume-page",
    name: "Resume Page",
    description: "A clean one-page CV with experience, skills and a contact link.",
    category: "page",
    level: "Intermediate",
    minutes: 20,
    accent: "#9d7bff",
    build: () =>
      doc("Resume Page", [
        node("section", { style: { padding: 32 } }, [
          text("heading", "Jordan Lee", { level: 1, fontSize: 40, fontWeight: 800 }),
          text("paragraph", "Front-end developer · HTML, CSS and JavaScript", {
            color: "#a6a0c3",
            fontSize: 16,
          }),
          node("link", {
            text: "jordan@example.com",
            href: "mailto:jordan@example.com",
            style: { fontSize: 14 },
          }),
        ]),
        node("divider"),
        node("section", { style: { padding: 16 } }, [
          text("heading", "Experience", { level: 2, fontSize: 22, fontWeight: 800 }),
          text("paragraph", "2025 — now · Junior developer at a small studio. I build and test marketing pages.", {
            color: "#a6a0c3",
          }),
          text("paragraph", "2024 · Built a photo gallery and a login page while learning with BlissPlayStudio.", {
            color: "#a6a0c3",
          }),
        ]),
        node("section", { style: { padding: 16 } }, [
          text("heading", "Skills", { level: 2, fontSize: 22, fontWeight: 800 }),
          text("paragraph", "Semantic HTML · Responsive CSS · JavaScript events · Accessibility basics", {
            color: "#a6a0c3",
          }),
        ]),
        footer("References available on request."),
      ]),
  },
  {
    id: "part-navbar",
    name: "Navigation Bar",
    description: "A brand and three links, ready to sit at the top of any page.",
    category: "part",
    level: "Beginner",
    minutes: 5,
    accent: "#65a5ff",
    build: () => doc("Navigation Bar", [nav("Your Studio", ["Home", "Work", "Contact"])]),
  },
  {
    id: "part-pricing",
    name: "Pricing Cards",
    description: "Three feature cards you can rename and reuse.",
    category: "part",
    level: "Intermediate",
    minutes: 10,
    accent: "#9d7bff",
    build: () =>
      doc("Pricing Cards", [
        node("section", { style: { padding: 16, gap: 14, grid: 3 } }, [
          node("card", { style: { padding: 20, radius: 14 } }, [
            text("heading", "Starter", { level: 3, fontSize: 18, fontWeight: 800 }),
            text("paragraph", "Free · one page", { color: "#a6a0c3", fontSize: 14 }),
            text("button", "Choose", { background: "#6246f5", color: "#f7f5ff", padding: 10, radius: 8 }),
          ]),
          node("card", { style: { padding: 20, radius: 14 } }, [
            text("heading", "Studio", { level: 3, fontSize: 18, fontWeight: 800 }),
            text("paragraph", "$6 · ten pages", { color: "#a6a0c3", fontSize: 14 }),
            text("button", "Choose", { background: "#6246f5", color: "#f7f5ff", padding: 10, radius: 8 }),
          ]),
          node("card", { style: { padding: 20, radius: 14 } }, [
            text("heading", "Class", { level: 3, fontSize: 18, fontWeight: 800 }),
            text("paragraph", "$19 · for teachers", { color: "#a6a0c3", fontSize: 14 }),
            text("button", "Choose", { background: "#6246f5", color: "#f7f5ff", padding: 10, radius: 8 }),
          ]),
        ]),
      ]),
  },
  {
    id: "part-form",
    name: "Contact Form",
    description: "Name, email and a message box with the starter validation script.",
    category: "part",
    level: "Beginner",
    minutes: 8,
    accent: "#34d399",
    build: () =>
      doc("Contact Form", [
        node(
          "section",
          {
            style: {
              width: "min(460px, 100%)",
              margin: "24px auto",
              padding: 28,
              background: "#100d1e",
              radius: 18,
              border: true,
            },
          },
          [
            text("heading", "Say hello", { level: 2, fontSize: 24, fontWeight: 800 }),
            node("form", { style: { gap: 10, margin: "8px 0 0" } }, [
              ...field("Your name", {
                placeholder: "Alex Chen",
                inputType: "text",
                name: "name",
                autocomplete: "name",
                required: true,
              }),
              ...field("Email address", {
                placeholder: "you@example.com",
                inputType: "email",
                name: "email",
                autocomplete: "email",
                required: true,
              }),
              ...messageField("Message", {
                placeholder: "How can I help?",
                name: "message",
                rows: 5,
                required: true,
              }),
              text("button", "Send message", {
                background: "#6246f5",
                color: "#f7f5ff",
                padding: 12,
                radius: 10,
                fontWeight: 700,
              }),
            ]),
            text(
              "paragraph",
              "This is a front-end demo. To receive messages, connect the form to your own server or form service.",
              { color: "#8f89ad", fontSize: 12, margin: "8px 0 0" }
            ),
          ]
        ),
      ]),
  },
  {
    id: "part-buttons",
    name: "Button Row",
    description: "Primary and ghost buttons side by side.",
    category: "part",
    level: "Beginner",
    minutes: 4,
    accent: "#ffac45",
    build: () =>
      doc("Button Row", [
        node("section", { style: { padding: 24, gap: 12, direction: "row", align: "center", width: "100%" } }, [
          text("button", "Get started", {
            background: "#6246f5",
            color: "#f7f5ff",
            padding: 12,
            radius: 10,
            fontWeight: 700,
            width: "160px",
          }),
          text("button", "Learn more", {
            background: "transparent",
            color: "#f7f5ff",
            padding: 12,
            radius: 10,
            fontWeight: 700,
            width: "160px",
            border: true,
          }),
        ]),
      ]),
  },
];

export function getWebTemplate(id: string): WebTemplate | undefined {
  return WEB_TEMPLATES.find((template) => template.id === id);
}

export function emptyWebDoc(name = "Untitled page"): WebDoc {
  return doc(name, [
    node("section", { style: { padding: 32 } }, [
      text("heading", "Untitled page", { level: 1, fontSize: 40, fontWeight: 800 }),
      text("paragraph", "Select an element to edit it, or add a block from the left.", {
        color: "#a6a0c3",
      }),
    ]),
  ]);
}
