// ─────────────────────────────────────────────────────────────
// Website builder model. A document is a tree of elements, each
// with text/content, a small style bag and optional children.
// ─────────────────────────────────────────────────────────────

export type WebNodeType =
  | "section"
  | "card"
  | "form"
  | "navbar"
  | "footer"
  | "heading"
  | "paragraph"
  | "button"
  | "image"
  | "input"
  | "textarea"
  | "label"
  | "checkbox"
  | "link"
  | "divider";

export type Align = "left" | "center" | "right";

export interface NodeStyle {
  color?: string;
  background?: string;
  fontSize?: number;
  fontWeight?: number;
  padding?: number;
  radius?: number;
  align?: Align;
  width?: string;
  border?: boolean;
  gap?: number;
  margin?: string;
  grid?: number;
  direction?: "row" | "column";
}

export interface WebNode {
  id: string;
  type: WebNodeType;
  text?: string;
  href?: string;
  src?: string;
  alt?: string;
  placeholder?: string;
  inputType?: "text" | "email" | "password" | "tel" | "number" | "search";
  name?: string;
  autocomplete?: string;
  required?: boolean;
  htmlFor?: string;
  rows?: number;
  level?: 1 | 2 | 3;
  style: NodeStyle;
  children: WebNode[];
}

export interface WebTheme {
  background: string;
  surface: string;
  panel: string;
  text: string;
  muted: string;
  primary: string;
  accent: string;
  border: string;
  font: "sans" | "serif" | "mono";
  radius: number;
}

export interface WebChallenge {
  /** Short id from the challenge link, used to group proof and badges. */
  id: string;
  title: string;
  goal: string;
  /** Title of the page the challenge was created from. */
  source: string;
}

export interface WebDoc {
  version: 1;
  id: string;
  name: string;
  ownerId: string;
  status: "draft" | "published";
  publishedUrl?: string;
  createdAt: number;
  updatedAt: number;
  nodes: WebNode[];
  /** Page-wide design tokens. Missing on old files; defaults are applied. */
  theme?: WebTheme;
  /** Title of the shared page this project was remixed from. */
  remixOf?: string;
  /** Set when a project was started from a classroom challenge link. */
  challenge?: WebChallenge;
}

export const CONTAINERS: WebNodeType[] = [
  "section",
  "card",
  "form",
  "navbar",
  "footer",
];

export const MAX_NODES = 200;

export function isContainer(node: WebNode): boolean {
  return CONTAINERS.includes(node.type);
}

export function walk(nodes: WebNode[], fn: (node: WebNode) => void): void {
  for (const node of nodes) {
    fn(node);
    walk(node.children, fn);
  }
}

export function findNode(nodes: WebNode[], id: string): WebNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findNode(node.children, id);
    if (found) return found;
  }
  return null;
}

export function findParent(
  nodes: WebNode[],
  id: string,
  parent: WebNode | null = null
): { parent: WebNode | null; list: WebNode[]; index: number } | null {
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index];
    if (node.id === id) return { parent, list: nodes, index };
    const found = findParent(node.children, id, node);
    if (found) return found;
  }
  return null;
}

export function countNodes(nodes: WebNode[]): number {
  return nodes.reduce((total, node) => total + 1 + countNodes(node.children), 0);
}

/** Returns the chain of nodes from the root down to `id`, or []. */
export function pathToNode(nodes: WebNode[], id: string): WebNode[] {
  for (const node of nodes) {
    if (node.id === id) return [node];
    const inside = pathToNode(node.children, id);
    if (inside.length > 0) return [node, ...inside];
  }
  return [];
}export function cloneNodes(nodes: WebNode[]): WebNode[] {
  return nodes.map((node) => ({
    ...node,
    style: { ...node.style },
    children: cloneNodes(node.children),
  }));
}

/** Deep-clones a node, giving every copy a fresh id. */
export function cloneWithNewIds(node: WebNode, newId: () => string): WebNode {
  return {
    ...node,
    id: newId(),
    style: { ...node.style },
    children: node.children.map((child) => cloneWithNewIds(child, newId)),
  };
}

/** Removes a node and returns the new tree. */
export function removeFromTree(nodes: WebNode[], id: string): WebNode[] {
  return nodes
    .filter((node) => node.id !== id)
    .map((node) => ({ ...node, children: removeFromTree(node.children, id) }));
}

/** Inserts a node into a container (or the root when parentId is null). */
export function insertIntoTree(
  nodes: WebNode[],
  node: WebNode,
  parentId: string | null,
  index?: number
): WebNode[] {
  if (!parentId) {
    const copy = [...nodes];
    copy.splice(index ?? copy.length, 0, node);
    return copy;
  }
  return nodes.map((item) => {
    if (item.id === parentId) {
      const children = [...item.children];
      children.splice(index ?? children.length, 0, node);
      return { ...item, children };
    }
    return { ...item, children: insertIntoTree(item.children, node, parentId, index) };
  });
}

/** Updates a node with a shallow patch (children/style are merged). */
export function patchNode(
  nodes: WebNode[],
  id: string,
  patch: Partial<WebNode>
): WebNode[] {
  return nodes.map((node) => {
    if (node.id === id) {
      return {
        ...node,
        ...patch,
        style: patch.style ? { ...node.style, ...patch.style } : node.style,
      };
    }
    return { ...node, children: patchNode(node.children, id, patch) };
  });
}

/** Moves a node up or down among its siblings. */
export function moveInTree(
  nodes: WebNode[],
  id: string,
  direction: -1 | 1
): WebNode[] {
  const location = findParent(nodes, id);
  if (!location) return nodes;
  const target = location.index + direction;
  if (target < 0 || target >= location.list.length) return nodes;

  const reorder = (list: WebNode[]): WebNode[] => {
    const copy = [...list];
    const [moved] = copy.splice(location.index, 1);
    copy.splice(target, 0, moved);
    return copy;
  };

  if (!location.parent) return reorder(nodes);
  return moveNested(nodes, location.parent.id, reorder);
}

function moveNested(
  nodes: WebNode[],
  parentId: string,
  reorder: (list: WebNode[]) => WebNode[]
): WebNode[] {
  return nodes.map((node) => {
    if (node.id === parentId) return { ...node, children: reorder(node.children) };
    return { ...node, children: moveNested(node.children, parentId, reorder) };
  });
}
