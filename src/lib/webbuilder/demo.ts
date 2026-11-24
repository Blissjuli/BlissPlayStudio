// The seeded demo project. It is deliberately a real Login template with
// one teachable accessibility issue (an image without alt text) so Page
// Doctor has something honest to find on the first run.

import { getWebTemplate } from "./templates";
import { loadWebDoc, saveWebDoc, deleteWebDoc } from "./store";
import { DEFAULT_THEME } from "./theme";
import type { WebDoc, WebNode } from "./types";

export const DEMO_ID = "demo-login";

function mark(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" rx="28" fill="#6246f5"/><path d="M34 78V42h20a18 18 0 0 1 0 36H34zm12-10h8a8 8 0 0 0 0-16h-8z" fill="#fff"/><circle cx="86" cy="36" r="8" fill="#ffac45"/></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export function buildDemoDoc(): WebDoc {
  const template = getWebTemplate("login-page");
  const doc = template ? template.build() : null;
  if (!doc) throw new Error("The Login template is missing.");

  const logo: WebNode = {
    id: "demo_logo",
    type: "image",
    src: mark(),
    alt: "",
    style: { width: "56px", radius: 14, margin: "0 0 4px" },
    children: [],
  };

  const section = doc.nodes[0];
  if (section) section.children = [logo, ...section.children];

  doc.id = DEMO_ID;
  doc.name = "Login Page — live demo";
  doc.theme = { ...DEFAULT_THEME };
  doc.updatedAt = doc.createdAt = Date.now();
  return doc;
}

/** Load the demo if it exists, otherwise create it. Never overwrites work. */
export function ensureDemoDoc(): WebDoc {
  const existing = loadWebDoc(DEMO_ID);
  if (existing) return existing;
  const doc = buildDemoDoc();
  saveWebDoc(doc);
  return doc;
}

/** Explicit reset from the demo banner. Only the reserved demo id is touched. */
export function resetDemoDoc(): WebDoc {
  deleteWebDoc(DEMO_ID);
  const doc = buildDemoDoc();
  saveWebDoc(doc);
  return doc;
}
