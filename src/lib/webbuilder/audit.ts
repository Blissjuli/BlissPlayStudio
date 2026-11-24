// Page Doctor — real, on-device checks over the document tree.
// Each issue can be fixed automatically; the score is a simple weighted
// count so it always goes up when a fix lands.

import { uid } from "@/lib/id";
import {
  countNodes,
  findNode,
  findParent,
  insertIntoTree,
  patchNode,
  type WebDoc,
  type WebNode,
} from "./types";

export type IssueSeverity = "high" | "medium" | "low";

export type IssueKind =
  | "empty-page"
  | "image-alt"
  | "field-label"
  | "no-h1"
  | "multiple-h1"
  | "empty-button"
  | "no-submit"
  | "heading-skip"
  | "untitled";

export interface AuditIssue {
  id: string;
  kind: IssueKind;
  severity: IssueSeverity;
  nodeId?: string;
  title: string;
  detail: string;
  fixLabel: string;
}

export interface AuditResult {
  score: number;
  issues: AuditIssue[];
  passed: number;
  total: number;
}

const WEIGHT: Record<IssueSeverity, number> = { high: 15, medium: 8, low: 4 };

function walk(nodes: WebNode[], fn: (node: WebNode, parent: WebNode | null) => void, parent: WebNode | null = null) {
  for (const node of nodes) {
    fn(node, parent);
    walk(node.children, fn, node);
  }
}

function capitalise(value: string): string {
  const clean = value.replace(/[-_]+/g, " ").trim();
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Field";
}

export function auditDoc(doc: WebDoc): AuditResult {
  const issues: AuditIssue[] = [];
  const all: WebNode[] = [];
  walk(doc.nodes, (node) => all.push(node));

  const add = (issue: Omit<AuditIssue, "id">) => {
    issues.push({ ...issue, id: `${issue.kind}:${issue.nodeId ?? "page"}` });
  };

  if (countNodes(doc.nodes) === 0) {
    add({
      kind: "empty-page",
      severity: "high",
      title: "Your page is empty",
      detail: "Add a heading and a paragraph so visitors have something to read.",
      fixLabel: "Add a starter heading",
    });
  }

  for (const node of all) {
    if (node.type === "image" && !(node.alt ?? "").trim()) {
      add({
        kind: "image-alt",
        nodeId: node.id,
        severity: "high",
        title: "An image has no alt text",
        detail:
          "Screen readers read alt text aloud. Describe what the picture shows, or mark it decorative if it adds no meaning.",
        fixLabel: "Add a description",
      });
    }

    if (node.type === "button" && !(node.text ?? "").trim()) {
      add({
        kind: "empty-button",
        nodeId: node.id,
        severity: "medium",
        title: "A button has no words",
        detail: "A button without a name is announced as just “button”. Give it an action, like “Send”.",
        fixLabel: "Name the button",
      });
    }
  }

  const labelled = new Set(all.filter((node) => node.type === "label" && node.htmlFor).map((node) => node.htmlFor));
  for (const node of all) {
    if ((node.type === "input" || node.type === "textarea") && !labelled.has(node.id)) {
      add({
        kind: "field-label",
        nodeId: node.id,
        severity: "medium",
        title: `A ${node.inputType ?? "form"} field has no visible label`,
        detail:
          "A placeholder disappears when someone types. Add a real <label> connected to this field so everyone knows what to enter.",
        fixLabel: "Add a matching label",
      });
    }
  }

  const headings = all.filter((node) => node.type === "heading");
  const h1s = headings.filter((node) => node.level === 1);
  if (h1s.length === 0) {
    add({
      kind: "no-h1",
      severity: "high",
      title: "The page has no H1 title",
      detail: "One H1 per page tells readers and search engines what the page is about.",
      fixLabel: "Make a title",
    });
  } else if (h1s.length > 1) {
    add({
      kind: "multiple-h1",
      nodeId: h1s[1].id,
      severity: "medium",
      title: `${h1s.length} H1 headings compete for attention`,
      detail: "Keep one H1 for the page title and use H2 for the main sections.",
      fixLabel: "Demote the extras",
    });
  }

  for (const form of all.filter((node) => node.type === "form")) {
    const hasSubmit = form.children.some((child) => child.type === "button");
    if (!hasSubmit) {
      add({
        kind: "no-submit",
        nodeId: form.id,
        severity: "medium",
        title: "A form has no submit button",
        detail: "A form without a button cannot be sent. Add a button that says what happens next.",
        fixLabel: "Add a submit button",
      });
    }
  }

  const levels = headings.map((node) => node.level ?? 2);
  for (let index = 1; index < levels.length; index += 1) {
    if (levels[index] - levels[index - 1] > 1) {
      add({
        kind: "heading-skip",
        nodeId: headings[index].id,
        severity: "low",
        title: "A heading skips a level",
        detail: "Headings work like a table of contents. Go from H2 to H3 without jumping over a level.",
        fixLabel: "Fix the heading level",
      });
      break;
    }
  }

  if (!doc.name.trim() || /^untitled/i.test(doc.name)) {
    add({
      kind: "untitled",
      severity: "low",
      title: "The page has no real name",
      detail: "The page name becomes the browser tab title, so give it a name people will recognise.",
      fixLabel: "Name this page",
    });
  }

  const deduction = issues.reduce((total, issue) => total + WEIGHT[issue.severity], 0);
  const score = Math.max(0, 100 - deduction);
  return {
    score,
    issues: issues.sort((a, b) => WEIGHT[b.severity] - WEIGHT[a.severity]),
    passed: 100 - deduction,
    total: 100,
  };
}

export interface AuditFix {
  nodes: WebNode[];
  selectId?: string;
  name?: string;
  message: string;
}

function labelFor(node: WebNode): string {
  const raw = node.name || node.placeholder || (node.type === "textarea" ? "Message" : "Field");
  return capitalise(raw);
}

export function fixIssue(doc: WebDoc, issue: AuditIssue): AuditFix | null {
  const target = issue.nodeId ? findNode(doc.nodes, issue.nodeId) : null;

  switch (issue.kind) {
    case "image-alt": {
      if (!target) return null;
      const contains = /(logo|icon|avatar)/i.test(doc.name);
      return {
        nodes: patchNode(doc.nodes, target.id, {
          alt: contains ? `${doc.name} logo` : `Picture on the ${doc.name} page`,
        }),
        selectId: target.id,
        message: "Added alt text. Edit it in the inspector to describe the real picture.",
      };
    }

    case "empty-button": {
      if (!target) return null;
      return {
        nodes: patchNode(doc.nodes, target.id, { text: "Continue" }),
        selectId: target.id,
        message: "Named the button “Continue”.",
      };
    }

    case "field-label": {
      if (!target) return null;
      const location = findParent(doc.nodes, target.id);
      if (!location) return null;
      const label: WebNode = {
        id: uid("n"),
        type: "label",
        text: labelFor(target),
        htmlFor: target.id,
        style: { fontSize: 14, fontWeight: 600 },
        children: [],
      };
      return {
        nodes: insertIntoTree(doc.nodes, label, location.parent?.id ?? null, location.index),
        selectId: label.id,
        message: "Added a real label and connected it to the field.",
      };
    }

    case "no-h1": {
      const heading = doc.nodes.find((node) => node.type === "heading");
      if (heading) {
        return {
          nodes: patchNode(doc.nodes, heading.id, { level: 1 }),
          selectId: heading.id,
          message: "Promoted the first heading to H1.",
        };
      }
      const created: WebNode = {
        id: uid("n"),
        type: "heading",
        text: doc.name || "Welcome",
        level: 1,
        style: { fontSize: 40, fontWeight: 800 },
        children: [],
      };
      return {
        nodes: [created, ...doc.nodes],
        selectId: created.id,
        message: "Added an H1 page title.",
      };
    }

    case "multiple-h1": {
      let nodes = doc.nodes;
      for (const heading of doc.nodes.filter((node) => node.type === "heading" && node.level === 1).slice(1)) {
        nodes = patchNode(nodes, heading.id, { level: 2 });
      }
      return { nodes, message: "Kept the first H1 and made the others H2." };
    }

    case "no-submit": {
      if (!target) return null;
      const button: WebNode = {
        id: uid("n"),
        type: "button",
        text: "Send",
        style: {
          background: "#6246f5",
          color: "#f7f5ff",
          padding: 12,
          radius: 10,
          fontWeight: 700,
        },
        children: [],
      };
      return {
        nodes: insertIntoTree(doc.nodes, button, target.id),
        selectId: button.id,
        message: "Added a submit button to the form.",
      };
    }

    case "heading-skip": {
      if (!target) return null;
      return {
        nodes: patchNode(doc.nodes, target.id, { level: Math.max(2, (target.level ?? 3) - 1) as 1 | 2 | 3 }),
        selectId: target.id,
        message: "Brought the heading back into order.",
      };
    }

    case "untitled":
      return { nodes: doc.nodes, name: "My page", message: "Named the page “My page”." };

    case "empty-page": {
      const created: WebNode = {
        id: uid("n"),
        type: "heading",
        text: "Welcome",
        level: 1,
        style: { fontSize: 40, fontWeight: 800 },
        children: [],
      };
      return { nodes: [created], selectId: created.id, message: "Added a starting heading." };
    }

    default:
      return null;
  }
}
