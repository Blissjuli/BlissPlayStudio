// Bliss Coach — kind, rule-based guidance that runs on the device.
// No API key, no model download, no network request.

import { getWebBlock } from "./library";
import { countNodes, findNode, walk, type WebDoc, type WebNode } from "./types";

export interface CoachTip {
  id: string;
  title: string;
  body: string;
  action: "select" | "doctor" | "insert";
  nodeId?: string;
  insertType?: WebNode["type"];
}

function countTypes(doc: WebDoc): Record<string, number> {
  const counts: Record<string, number> = {};
  walk(doc.nodes, (node) => {
    counts[node.type] = (counts[node.type] ?? 0) + 1;
  });
  return counts;
}

/** The next best three things, based on what is actually on the page. */
export function coachTips(doc: WebDoc): CoachTip[] {
  const tips: CoachTip[] = [];
  const counts = countTypes(doc);
  const all: WebNode[] = [];
  walk(doc.nodes, (node) => all.push(node));

  if (countNodes(doc.nodes) === 0) {
    return [
      {
        id: "start-heading",
        title: "Start with one clear headline",
        body: "A heading tells visitors what the page is for. Add an H1, then a short paragraph.",
        action: "insert",
        insertType: "heading",
      },
    ];
  }

  if (!counts.heading) {
    tips.push({
      id: "add-heading",
      title: "Give the page a title",
      body: "Every page needs one H1 so people know where they are. Add a Heading block.",
      action: "insert",
      insertType: "heading",
    });
  }

  const unlabelled = all.find(
    (node) =>
      (node.type === "input" || node.type === "textarea") &&
      !all.some((other) => other.type === "label" && other.htmlFor === node.id)
  );
  if (unlabelled) {
    tips.push({
      id: "label-field",
      title: "Name your form fields",
      body: "A placeholder is only an example. Add a real label so everyone knows what to type.",
      action: "select",
      nodeId: unlabelled.id,
    });
  }

  const missingAlt = all.find((node) => node.type === "image" && !(node.alt ?? "").trim());
  if (missingAlt) {
    tips.push({
      id: "describe-image",
      title: "Describe this picture",
      body: "Alt text is what a screen reader says instead of the image. Add a short, useful description.",
      action: "select",
      nodeId: missingAlt.id,
    });
  }

  if (!counts.button) {
    tips.push({
      id: "add-button",
      title: "Add one clear action",
      body: "A button gives visitors a next step — sign in, send a message or start exploring.",
      action: "insert",
      insertType: "button",
    });
  }

  if (!counts.image) {
    tips.push({
      id: "add-image",
      title: "Show, don’t only tell",
      body: "Add an image with honest alt text to make the page feel real.",
      action: "insert",
      insertType: "image",
    });
  }

  if (!counts.link && !counts.navbar) {
    tips.push({
      id: "add-link",
      title: "Connect to another page",
      body: "A link turns a dead end into a journey. Add a Link or Navbar block.",
      action: "insert",
      insertType: "link",
    });
  }

  if (tips.length === 0) {
    tips.push({
      id: "polish",
      title: "Run Page Doctor for a final check",
      body: "Your page has the essentials. Doctor checks labels, alt text, headings and buttons.",
      action: "doctor",
    });
  }

  return tips.slice(0, 3);
}

export interface NodeExplanation {
  title: string;
  body: string;
  code: string;
  codeName: string;
}

/** Explain the selected block in plain language. */
export function explainNode(node: WebNode): NodeExplanation | null {
  const definition = getWebBlock(node.type);
  if (!definition) return null;

  const extras: string[] = [];
  if (node.type === "heading") extras.push(`This one writes an H${node.level ?? 2}, so it sits at level ${node.level ?? 2} of the page outline.`);
  if (node.type === "image") {
    extras.push(
      node.alt?.trim()
        ? `Its alt text is “${node.alt}”. That is what a screen reader announces.`
        : "It has no alt text yet, so a screen reader cannot describe it."
    );
  }
  if (node.type === "input") {
    extras.push(`It collects ${node.inputType ?? "text"} and uses the name “${node.name || "unnamed"}”.`);
  }
  if (node.type === "button") extras.push(`The visible words are “${node.text || "(none yet)"}”.`);
  if (node.type === "label") extras.push("Its for attribute must match an input id. That link is what makes it a real label.");

  return {
    title: definition.lesson.title,
    body: [definition.lesson.body, ...extras].join(" "),
    code: definition.lesson.snippet,
    codeName: definition.codeName,
  };
}

export function selectedNode(doc: WebDoc, id: string | null): WebNode | null {
  return id ? findNode(doc.nodes, id) : null;
}
