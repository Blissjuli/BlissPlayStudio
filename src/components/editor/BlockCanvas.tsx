"use client";

// Center panel — snap-together block canvas. A pannable / zoomable
// workspace where block stacks live (Scratch-style jigsaw blocks).
// Supports: palette drag-and-drop to create stacks, moving whole
// stacks, snapping a stack onto the bottom of another chain, dragging
// reporter/boolean blocks into sockets, and in-place field editing.

import { useCallback, useMemo, useRef, useState } from "react";
import { useEditor } from "@/stores/editor";
import {
  blockDef,
  categoryColor,
  createBlock,
  type SlotDef,
} from "@/lib/blockCatalog";
import { backdropNames, costumeNames } from "@/lib/costumes";
import {
  addStack,
  attachToTail,
  countBlocksInSet,
  detachSubtree,
  emptySlot,
  findBlock,
  setLiteral,
} from "@/lib/blockTree";
import type { BlockNode, BlockScriptSet } from "@/lib/types";

const SNAP_AT_REPOS = 16; // px (world) within which a stack snaps to a tail
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 1.6;

interface DragState {
  type: "snap" | "shot";
  stackId: string;
  blockId: string;   // block within the stack being dragged (root of dragged subtree)
  grabDX: number;    // world offset from top-left of the dragged block to the pointer
  grabDY: number;
}

export default function BlockCanvas({ objectId }: { objectId: string }) {
  const doc = useEditor((s) => s.doc);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 40, y: 40 });
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number; node: BlockNode } | null>(null);
  const [snapTarget, setSnapTarget] = useState<string | null>(null);
  const [hoverHeader, setHoverHeader] = useState<string | null>(null);

  const scripts: BlockScriptSet | undefined = doc?.blockScripts?.[objectId];
  const stacks = scripts?.stacks ?? [];
  const blockCount = countBlocksInSet(scripts);

  // drop a stack in place (no snap) at pointer world coords
  const commitDrop = (dragData: DragState, wx: number, wy: number) => {
    if (!doc || !scripts) return;
    useEditor.getState().mutate((d) => {
      const set = d.blockScripts?.[objectId];
      if (!set) return;
      const target = snapTarget ? findBlock(set, snapTarget) : null;
      if (target) {
        const detached = detachSubtree(set, dragData.blockId);
        if (detached) {
          attachToTail(set, target.node.id, detached);
          // stack stays wherever it was (now merged); drop handled
        }
      } else {
        moveStackInner(set, dragData.stackId, wx - dragData.grabDX, wy - dragData.grabDY);
      }
    });
    setSnapTarget(null);
  };

  const moveStackInner = (set: BlockScriptSet, stackId: string, x: number, y: number) => {
    const s = set.stacks.find((st) => st.id === stackId);
    if (s) {
      s.x = Math.round(x);
      s.y = Math.round(y);
    }
  };

  // ── palette drop (HTML5) ──────────────────────────────────
  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes("application/x-bliss-block")) e.dataTransfer.dropEffect = "copy";
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData("application/x-bliss-block");
    if (!raw || !doc) return;
    let payload: { opcode?: string; reporter?: boolean } = {};
    try {
      payload = JSON.parse(raw);
    } catch {
      return;
    }
    const created = createBlock(payload.opcode ?? "");
    if (!created) return;
    const node = created.node;
    node.id = makeId();
    const { wx, wy } = screenToWorld(e.clientX, e.clientY);

    // if the pointer is over an existing empty socket, nest there
    const host = hitTestSocket(e.clientX, e.clientY);
    if (host && isReporterLike(node)) {
      useEditor.getState().mutate((d) => {
        const set = d.blockScripts?.[objectId];
        if (!set) return;
        const detached = detachSubtree(set, host.hostId);
        emptySlot(set, host.hostId, host.slotName);
        if (detached) setLiteralToSlot(set, host.hostId, host.slotName, detached);
        setSlotInner(set, host.hostId, host.slotName, node);
      });
      return;
    }

    // if the pointer is over a C-block's mouth, nest the dropped stack inside
    const cHost = hitTestCMouth(e.clientX, e.clientY);
    if (cHost && !isReporterLike(node)) {
      dropIntoCMouth(cHost, node);
      return;
    }

    // otherwise, try to snap onto the tail of an existing stack
    const snapId = findSnapTarget(wx, wy, {
      type: "snap",
      stackId: "",
      blockId: node.id,
      grabDX: 0,
      grabDY: 0,
    });

    useEditor.getState().mutate((d) => {
      d.blockScripts = d.blockScripts ?? {};
      const set = d.blockScripts[objectId] ?? { stacks: [] };
      const snapTo = snapId && !isReporterLike(node) ? findBlock(set, snapId) : null;
      if (snapTo) {
        addStack(set, node, wx - 20, wy - 24);
        const detached = detachSubtree(set, node.id);
        if (detached) attachToTail(set, snapTo.node.id, detached);
      } else {
        addStack(set, node, wx - 20, wy - 24);
      }
      d.blockScripts[objectId] = set;
    });
  };

  const dropIntoCMouth = (hostId: string, node: BlockNode) => {
    useEditor.getState().mutate((d) => {
      const set = d.blockScripts?.[objectId];
      if (!set) return;
      const host = findBlock(set, hostId);
      if (!host) return;
      host.node.children = host.node.children ?? {};
      host.node.children.do = host.node.children.do ?? [];
      host.node.children.do.push(node);
    });
  };

  const hitTestCMouth = (clientX: number, clientY: number): string | null => {
    const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
    const mouth = el?.closest?.("[data-c-host]") as HTMLElement | null;
    return mouth?.getAttribute("data-c-host") || null;
  };

  const setSlotInner = (set: BlockScriptSet, hostId: string, slotName: string, node: BlockNode) => {
    const host = findBlock(set, hostId);
    if (host) host.node.inputs[slotName] = { kind: "node", node };
  };
  const setLiteralToSlot = (set: BlockScriptSet, hostId: string, slotName: string, node: BlockNode) => {
    setSlotInner(set, hostId, slotName, node);
  };

  const isReporterLike = (n: BlockNode) => n.shape === "reporter" || n.shape === "boolean";

  // ── coordinate transforms ─────────────────────────────────
  const screenToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const el = workspaceRef.current;
      const r = el?.getBoundingClientRect();
      const rx = r ? r.left : 0;
      const ry = r ? r.top : 0;
      return { wx: (clientX - rx - pan.x) / zoom, wy: (clientY - ry - pan.y) / zoom };
    },
    [pan, zoom]
  );

  const worldToScreen = useCallback(
    (wx: number, wy: number) => ({ x: wx * zoom + pan.x, y: wy * zoom + pan.y }),
    [pan, zoom]
  );

  // ── hit test: is pointer over an empty socket? returns host block + slot ──
  const hitTestSocket = (clientX: number, clientY: number): { hostId: string; slotName: string } | null => {
    const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
    const socket = el?.closest?.("[data-slot-role]") as HTMLElement | null;
    if (socket) {
      const hostId = socket.getAttribute("data-host") ?? "";
      const slotName = socket.getAttribute("data-slot") ?? "";
      if (hostId && slotName) return { hostId, slotName };
    }
    return null;
  };

  // ── pointer drag for repositioning stacks ────────────────
  const onPointerDown = (e: React.PointerEvent, blockId: string, stackId: string) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("input,select")) return;
    e.preventDefault();
    startDrag(e, blockId, stackId);
  };

  const startDrag = (e: { clientX: number; clientY: number; target: EventTarget }, blockId: string, stackId: string) => {
    const { wx, wy } = screenToWorld(e.clientX, e.clientY);
    const bb = (e.target as HTMLElement).closest("[data-block]")?.getBoundingClientRect();
    const topLeft = bb ? screenToWorld(bb.left, bb.top) : { wx, wy };
    const ref = doc?.blockScripts?.[objectId]
      ? findBlock(doc.blockScripts[objectId], blockId)
      : null;
    setDrag({ type: "snap", stackId, blockId, grabDX: wx - topLeft.wx, grabDY: wy - topLeft.wy });
    if (ref) setGhost({ x: topLeft.wx, y: topLeft.wy, node: ref.node });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (isPanning || !drag) return;
    const { wx, wy } = screenToWorld(e.clientX, e.clientY);
    // compute snap target (nearest stack tail)
    const target = findSnapTarget(wx, wy, drag);
    setSnapTarget(target);
    setGhost({ x: wx - drag.grabDX, y: wy - drag.grabDY, node: ghost?.node ?? ({} as BlockNode) });
  };

  const findSnapTarget = (wx: number, wy: number, d: DragState): string | null => {
    if (!doc) return null;
    const set = doc.blockScripts?.[objectId];
    if (!set) return null;
    let best: string | null = null;
    let bestDist = SNAP_AT_REPOS;
    for (const s of set.stacks) {
      // candidate: the tail of every chain in the stack
      const candidates = collectCandidates(set, s.id);
      for (const c of candidates) {
        if (c.id === d.blockId) continue; // don't snap to self's subtree
        // Tail blocks use stack layout position; approximate via DOM
        const el = document.getElementById(`blk-${c.id}`);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const { wx: tWx, wy: tWy } = screenToWorld(r.left, r.bottom);
        const dist = Math.abs(wy - tWy) + Math.abs(wx - tWx);
        if (dist < bestDist) {
          bestDist = dist;
          best = c.id;
        }
      }
    }
    return best;
  };

  const collectCandidates = (set: BlockScriptSet, stackId: string): BlockNode[] => {
    const out: BlockNode[] = [];
    const s = set.stacks.find((st) => st.id === stackId);
    if (!s) return out;
    const walk = (n: BlockNode | null) => {
      if (!n) return;
      out.push(n);
      walk(n.next);
      if (n.children) for (const b of Object.values(n.children)) for (const c of b) walk(c);
    };
    walk(s.root);
    return out;
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!drag) return;
    const { wx, wy } = screenToWorld(e.clientX, e.clientY);
    commitDrop(drag, wx, wy);
    setDrag(null);
    setGhost(null);
    setSnapTarget(null);
  };

  // ── wheel zoom + pan via middle/space drag ───────────────
  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z * factor)));
  };
  const onPanStart = (e: React.PointerEvent) => {
    if (e.button === 1 || e.button === 2) {
      e.preventDefault();
      setIsPanning(true);
    }
  };
  const onPanMove = (e: React.PointerEvent) => {
    if (isPanning) {
      setPan((p) => ({ x: p.x + e.movementX, y: p.y + e.movementY }));
    }
  };
  const onPanEnd = () => setIsPanning(false);

  // ── lifecycle: nothing to sync on drag (node captured at drag start) ──

  if (!doc) return null;

  return (
    <div
      ref={workspaceRef}
      className={`blk-workspace ${isPanning ? "is-panning" : ""}`}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onWheel={onWheel}
      onPointerDown={onPanStart}
      onPointerMove={onPanMove}
      onPointerUp={onPanEnd}
      onPointerLeave={onPanEnd}
      onContextMenu={(e) => e.preventDefault()}
    >
      {stacks.map((s) => (
        <div
          key={s.id}
          className="blk-stack"
          style={{
            left: s.x * zoom + pan.x,
            top: s.y * zoom + pan.y,
            transform: `scale(${zoom})`,
            transformOrigin: "0 0",
          }}
        >
          <ChainView
            node={s.root}
            objectId={objectId}
            onFieldChange={(id, slot, val) => changeField(objectId, id, slot, val)}
            onDelete={(id) => deleteBlock(objectId, id)}
            onPointerDown={onPointerDown}
            stackId={s.id}
            zoom={zoom}
          />
        </div>
      ))}

      {/* ghost preview while dragging (fixed, in screen px) */}
      {ghost && drag && (
        <div
          className="canvas-blk-drag-ghost"
          style={{
            left: ghost.x * zoom + pan.x,
            top: ghost.y * zoom + pan.y,
            transform: `scale(${zoom})`,
          }}
        >
          <InlineNode node={ghost.node} noAudio />
        </div>
      )}

      {/* onboarding empty-state — pointer-transparent so drops still land on the canvas */}
      {stacks.length === 0 && (
        <div className="blk-onboard">
          <div className="blk-onboard-card">
            <div className="blk-onboard-dots">
              <i style={{ background: "var(--scratch-motion)" }} />
              <i style={{ background: "var(--scratch-events)" }} />
              <i style={{ background: "var(--scratch-operators)" }} />
            </div>
            <p className="mt-3 text-[13px] font-bold text-[var(--editor-text-primary)]">
              Snap your first blocks here
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--editor-text-secondary)]">
              Pick a category on the left, then drag blocks onto this canvas.
              Drop one onto a block’s notch to chain a script together.
            </p>
            <p className="mt-3 text-[10px] font-bold uppercase tracking-wide text-[var(--editor-accent-text)]">
              ← grab a block from the palette
            </p>
          </div>
        </div>
      )}

      <div className="absolute top-2 left-3 z-10 flex items-center gap-1 rounded-full bg-[var(--editor-bg)] border border-[var(--editor-border)] px-2.5 py-1 text-[11px] font-bold text-[var(--editor-text-primary)] select-none">
        <span className="w-2 h-2 rounded-full" style={{ background: "var(--editor-accent)" }} />
        Blocks: {blockCount}
      </div>

      <div className="absolute bottom-2 right-3 flex items-center gap-1 text-[10px] text-[var(--editor-text-muted)] pointer-events-none select-none">
        scroll to zoom · drag canvas to pan · drop onto a block tail to snap
      </div>
    </div>
  );

  function changeField(objId: string, id: string, slot: string, val: string | number) {
    useEditor.getState().mutate((d) => {
      const set = (d.blockScripts ?? {})[objId];
      if (!set) return;
      setLiteral(set, id, slot, val);
    });
  }

  function deleteBlock(objId: string, id: string) {
    useEditor.getState().mutate((d) => {
      const set = (d.blockScripts ?? {})[objId];
      if (!set) return;
      detachSubtree(set, id);
    });
  }
}

const makeId = () =>
  "b_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ── vertical chain renderer ─────────────────────────────────
function ChainView({
  node,
  objectId,
  onFieldChange,
  onDelete,
  onPointerDown,
  stackId,
  zoom,
}: {
  node: BlockNode;
  objectId: string;
  onFieldChange: (id: string, slot: string, val: string | number) => void;
  onDelete: (id: string) => void;
  onPointerDown: (e: React.PointerEvent, blockId: string, stackId: string) => void;
  stackId: string;
  zoom: number;
}) {
  return (
    <div className="flex flex-col items-start gap-0">
      <BlockView
        node={node}
        objectId={objectId}
        onFieldChange={onFieldChange}
        onDelete={onDelete}
        onPointerDown={onPointerDown}
        stackId={stackId}
        zoom={zoom}
      />
      {node.next && (
        <ChainView
          node={node.next}
          objectId={objectId}
          onFieldChange={onFieldChange}
          onDelete={onDelete}
          onPointerDown={onPointerDown}
          stackId={stackId}
          zoom={zoom}
        />
      )}
    </div>
  );
}

// ── block renderer ──────────────────────────────────────────
function BlockView({
  node,
  objectId,
  onFieldChange,
  onDelete,
  onPointerDown,
  stackId,
  zoom,
}: {
  node: BlockNode;
  objectId: string;
  onFieldChange: (id: string, slot: string, val: string | number) => void;
  onDelete: (id: string) => void;
  onPointerDown: (e: React.PointerEvent, blockId: string, stackId: string) => void;
  stackId: string;
  zoom: number;
}) {
  const def = blockDef(node.opcode);
  if (!def) return null;
  const color = categoryColor(def.category);

  const body = renderSlotRow(node, def.slots, objectId, onFieldChange, onDelete);

  const isC = def.isC;
  const isCap = def.isCap;

  return (
    <div
      id={`blk-${node.id}`}
      data-block={node.id}
      className={`canvas-blk ${isC ? "canvas-blk-c" : ""} ${
        node.shape === "hat" ? "canvas-blk-hat" : ""
      } ${isCap ? "canvas-blk-cap" : ""} ${
        node.shape === "stack" ? "canvas-blk-stack-top canvas-blk-stack-bottom" : ""
      }`}
      style={{ ["--blk" as string]: color, ["--blk-dark" as string]: shade(color) }}
      onPointerDown={(e) => onPointerDown(e, node.id, stackId)}
    >
      <div className="canvas-blk-body" style={{ fontSize: `${Math.max(9, 12 * zoom)}px` }}>
        {body}
        {!isC && (
          <>
            <button
              className="ml-1 opacity-40 hover:opacity-100 text-[11px] leading-none"
              style={{ color: "#fff" }}
              title="Delete block"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(node.id);
              }}
            >
              ✕
            </button>
          </>
        )}
      </div>

      {isC && (
        <div className="canvas-blk-c-mouth" data-c-host={node.id}>
          <div className="canvas-blk-c-body">
            {(node.children?.do ?? []).map((child) => (
              <ChainView
                key={child.id}
                node={child}
                objectId={objectId}
                onFieldChange={onFieldChange}
                onDelete={onDelete}
                onPointerDown={onPointerDown}
                stackId={stackId}
                zoom={zoom}
              />
            ))}
          </div>
          <div className="canvas-blk-c-closer">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── label + slot row ────────────────────────────────────────
function renderSlotRow(
  node: BlockNode,
  slots: Record<string, SlotDef>,
  objectId: string,
  onFieldChange: (id: string, slot: string, val: string | number) => void,
  onDelete: (id: string) => void
) {
  const def = blockDef(node.opcode)!;
  // tokenize label by {slot} placeholders
  const parts = def.label.split(/(\{[^}]+\})/g).filter(Boolean);
  return (
    <span className="inline-flex items-center gap-1 flex-wrap">
      {parts.map((part, i) => {
        if (!part.startsWith("{")) return <span key={i}>{part}</span>;
        const name = part.slice(1, -1);
        const slot = slots[name];
        if (!slot) return <span key={i}>{name}</span>;
        const value = node.inputs[name];
        if (value?.kind === "node") {
          return (
            <span key={i} className="inline-flex items-center">
              <InlineNode node={value.node} noAudio />
            </span>
          );
        }
        return (
          <SlotView
            key={i}
            nodeId={node.id}
            objectId={objectId}
            name={name}
            slot={slot}
            value={value}
            onFieldChange={onFieldChange}
          />
        );
      })}
    </span>
  );
}

// ── a single field / input / socket ─────────────────────────
function SlotView({
  nodeId,
  objectId,
  name,
  slot,
  value,
  onFieldChange,
}: {
  nodeId: string;
  objectId: string;
  name: string;
  slot: SlotDef;
  value: { kind: string; value?: string | number } | undefined;
  onFieldChange: (id: string, slot: string, val: string | number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const doc = useEditor((s) => s.doc);

  const nameOptions = useMemo(() => {
    if (nodeId === "switch_costume")
      return costumeNames(doc?.objects.find((o) => o.id === objectId) ?? null);
    if (nodeId === "switch_backdrop") return backdropNames(doc);
    return slot.options ?? [];
  }, [nodeId, objectId, doc, slot.options]);

  const color = categoryColor(blockDef(nodeId)?.category ?? "events");
  if (slot.kind === "name") {
    const allOptions = Array.from(
      new Set([...(slot.options ?? []), ...nameOptions, String(value?.value ?? "").trim()].filter(Boolean)),
    );
    return (
      <span
        className="canvas-blk-field"
        style={{ border: `2px solid ${color}` }}
      >
        <select
          value={typeof value?.value === "string" ? value.value : String(value?.value ?? "")}
          onChange={(e) => onFieldChange(nodeId, name, e.target.value)}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          {allOptions.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </span>
    );
  }
  if (slot.kind === "report" || slot.kind === "bool") {
    const isEmpty = !value || value.kind !== "node";
    return (
      <span
        data-slot-role="socket"
        data-host={nodeId}
        data-slot={name}
        className={`canvas-blk-socket ${
          slot.kind === "bool" ? "canvas-blk-socket--bool" : "canvas-blk-socket--report"
        }`}
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        {isEmpty ? "\u00a0" : ""}
      </span>
    );
  }
  // num / txt literal
  const isNum = slot.kind === "num";
  if (editing) {
    return (
      <input
        autoFocus
        type={isNum ? "number" : "text"}
        defaultValue={typeof value?.value === "number" ? String(value.value) : String(value?.value ?? "")}
        className="canvas-blk-field"
        style={{ border: `2px solid ${color}` }}
        onPointerDown={(e) => e.stopPropagation()}
        onBlur={(e) => {
          onFieldChange(nodeId, name, isNum ? Number(e.target.value) || 0 : e.target.value);
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        onMouseUp={(e) => e.stopPropagation()}
      />
    );
  }
  return (
    <span
      className="canvas-blk-field"
      style={{ border: `2px solid ${color}` }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
    >
      {typeof value?.value === "number" ? value.value : String(value?.value ?? "")}
    </span>
  );
}

// ── inline reporter / boolean (inside a socket or ghost) ───
function InlineNode({ node, noAudio }: { node: BlockNode; noAudio?: boolean }) {
  const def = blockDef(node.opcode);
  if (!def) return null;
  const color = categoryColor(def.category);
  const body = renderInlineSlots(node, def.slots);
  return (
    <div
      className={`canvas-blk canvas-blk-nested ${
        node.shape === "reporter" ? "canvas-blk-reporter" : "canvas-blk-boolean"
      }`}
      style={{ ["--blk" as string]: color, ["--blk-dark" as string]: shade(color) }}
    >
      <div className="canvas-blk-body">{body}</div>
    </div>
  );
}

function renderInlineSlots(node: BlockNode, slots: Record<string, SlotDef>) {
  const def = blockDef(node.opcode)!;
  const parts = def.label.split(/(\{[^}]+\})/g).filter(Boolean);
  return (
    <span className="inline-flex items-center gap-1 flex-wrap">
      {parts.map((part, i) => {
        if (!part.startsWith("{")) return <span key={i}>{part}</span>;
        const name = part.slice(1, -1);
        const slot = slots[name];
        if (!slot) return <span key={i}>{name}</span>;
        const value = node.inputs[name];
        if (value?.kind === "node") {
          return (
            <span key={i}>
              <InlineNode node={value.node} />
            </span>
          );
        }
        const raw =
          value?.kind === "literal" ? value.value : slot.default;
        const lit = typeof raw === "number" ? raw : String(raw ?? "");
        return (
          <span key={i} className="canvas-blk-field">
            {lit}
          </span>
        );
      })}
    </span>
  );
}

// ── helpers ─────────────────────────────────────────────────
function shade(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, ((n >> 16) & 0xff) - 40);
  const g = Math.max(0, ((n >> 8) & 0xff) - 40);
  const b = Math.max(0, (n & 0xff) - 40);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
