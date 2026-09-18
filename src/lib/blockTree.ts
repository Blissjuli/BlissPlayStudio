// Pure tree helpers for the BlockScript snap-together model.
// Operations work on BlockScriptSet (the per-object script area) and
// return new sets / nodes immutably so the editor can diff cleanly.

import type { BlockNode, BlockScriptSet, BlockStack, InputSlotValue } from "./types";
import { uid } from "./id";

export interface BlockRef {
  stackId: string;
  node: BlockNode;
}

/** Depth-first search for a block by id across all stacks. */
export function findBlock(set: BlockScriptSet, id: string): BlockRef | null {
  for (const stack of set.stacks) {
    const found = findInChain(stack.root, id);
    if (found) return { stackId: stack.id, node: found };
  }
  return null;
}

function findInChain(n: BlockNode | null, id: string): BlockNode | null {
  if (!n) return null;
  if (n.id === id) return n;
  // C-block branches
  if (n.children) {
    for (const branch of Object.values(n.children)) {
      for (const child of branch) {
        const f = findInChain(child, id);
        if (f) return f;
      }
    }
  }
  return findInChain(n.next, id);
}

/** Detach the subtree rooted at `id` (block + its `next` chain) from the
 *  set. Returns the removed root node (with its chain intact) or null. */
export function detachSubtree(set: BlockScriptSet, id: string): BlockNode | null {
  for (let i = 0; i < set.stacks.length; i++) {
    const s = set.stacks[i];
    if (s.root.id === id) {
      const root = s.root;
      root.next = null;
      set.stacks.splice(i, 1);
      return root;
    }
    const inBranch = detachFromParent(s.root, id);
    if (inBranch) return inBranch;
  }
  return null;
}

/** Try to detach `id` from within a chain (handling `next`, and C-branch
 *  children). Returns the detached subtree root when found. */
function detachFromParent(n: BlockNode | null, id: string): BlockNode | null {
  if (!n) return null;
  if (n.children) {
    for (const key of Object.keys(n.children)) {
      const branch = n.children[key];
      for (let i = 0; i < branch.length; i++) {
        if (branch[i].id === id) {
          const detached = branch[i];
          detached.next = null;
          branch.splice(i, 1);
          return detached;
        }
        const inner = detachFromParent(branch[i], id);
        if (inner) return inner;
      }
    }
  }
  if (n.next && n.next.id === id) {
    const detached = n.next;
    n.next = detached.next ? { ...detached.next } : null;
    detached.next = null;
    return detached;
  }
  return detachFromParent(n.next, id);
}

/** Find the tail (last `next`-less block) of a chain rooted at `n`. */
export function chainTail(n: BlockNode): BlockNode {
  let cur = n;
  while (cur.next) cur = cur.next;
  return cur;
}

/** Attach a subtree to the tail of the chain ending at `hostId`. Returns
 *  the host's stackId, or null if `hostId` not found. */
export function attachToTail(set: BlockScriptSet, hostId: string, subtree: BlockNode): string | null {
  const host = findBlock(set, hostId);
  if (!host) return null;
  chainTail(host.node).next = subtree;
  return host.stackId;
}

/** Update the stack positions: re-home `stackId` to a new x/y. */
export function moveStack(set: BlockScriptSet, stackId: string, x: number, y: number): void {
  const s = set.stacks.find((st) => st.id === stackId);
  if (s) {
    s.x = Math.round(x);
    s.y = Math.round(y);
  }
}

/** Add a brand-new stack, optional snapping any other stack's tail. */
export function addStack(set: BlockScriptSet, root: BlockNode, x: number, y: number): BlockStack {
  const stack: BlockStack = { id: uid("bs"), root, x: Math.round(x), y: Math.round(y) };
  set.stacks.push(stack);
  return stack;
}

/** Place a (possibly detached) subtree into a slot on `hostId`. */
export function setSlotValue(
  set: BlockScriptSet,
  hostId: string,
  slotName: string,
  value: InputSlotValue
): void {
  const host = findBlock(set, hostId);
  if (!host) return;
  host.node.inputs[slotName] = value;
}

/** Remove whatever is currently in a host's slot (replace with empty). */
export function emptySlot(set: BlockScriptSet, hostId: string, slotName: string): void {
  setSlotValue(set, hostId, slotName, { kind: "empty" });
}

/** Set a literal value in a host's slot. */
export function setLiteral(set: BlockScriptSet, hostId: string, slotName: string, value: number | string): void {
  setSlotValue(set, hostId, slotName, { kind: "literal", value });
}

/** Set a dropdown field value on a block. */
export function setField(set: BlockScriptSet, id: string, field: string, value: string): void {
  const ref = findBlock(set, id);
  if (!ref) return;
  ref.node.fields[field] = value;
  // mirror into inputs.literal so compiler reads consistently
  if (ref.node.inputs[field] && ref.node.inputs[field].kind === "literal") {
    ref.node.inputs[field] = { kind: "literal", value };
  }
}

/** Remove an entire stack by id (returns removed stack or null). */
export function removeStackSafe(set: BlockScriptSet, stackId: string): BlockStack | null {
  const i = set.stacks.findIndex((s) => s.id === stackId);
  if (i < 0) return null;
  const [removed] = set.stacks.splice(i, 1);
  return removed;
}

/** Count every block node in a set (hat + chain + C-children + nested reporters). */
export function countBlocksInSet(set: BlockScriptSet | undefined): number {
  if (!set) return 0;
  let n = 0;
  const walk = (node: BlockNode | null) => {
    if (!node) return;
    n++;
    walk(node.next);
    if (node.children) for (const b of Object.values(node.children)) for (const c of b) walk(c);
    for (const slot of Object.values(node.inputs)) {
      if (slot.kind === "node") walk(slot.node);
    }
  };
  for (const s of set.stacks) walk(s.root);
  return n;
}
