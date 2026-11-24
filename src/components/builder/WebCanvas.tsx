"use client";

// The visual canvas. Renders the same tree that codegen turns into
// HTML, with selection, hover and drag-and-drop target outlines.

import { useMemo, useState, type CSSProperties, type DragEvent, type MouseEvent } from "react";
import type { WebNode, WebNodeType } from "@/lib/webbuilder/types";
import { isContainer } from "@/lib/webbuilder/types";
import { useWebBuilder } from "@/lib/webbuilder/store";
import { FONT_STACKS, themeFor } from "@/lib/webbuilder/theme";
import { nodeLabel, styleToCss } from "./styles";

export const BLOCK_MIME = "application/x-bliss-block";

function fieldDomId(nodeOrId: WebNode | string): string {
  const id = typeof nodeOrId === "string" ? nodeOrId : nodeOrId.id;
  return `wb-field-${id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

interface CanvasProps {
  nodes: WebNode[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onInsert: (type: WebNodeType, parentId: string | null) => void;
}

interface ViewProps {
  node: WebNode;
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  onInsert: (type: WebNodeType, parentId: string | null) => void;
}

function readType(event: DragEvent): WebNodeType | null {
  const raw =
    event.dataTransfer.getData(BLOCK_MIME) ||
    event.dataTransfer.getData("text/plain");
  if (!raw) return null;
  const type = raw.replace(/^web-block:/, "") as WebNodeType;
  return type || null;
}

function WebNodeView({
  node,
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  onInsert,
}: ViewProps) {
  const [dropActive, setDropActive] = useState(false);
  const style = useMemo(() => styleToCss(node.style), [node.style]);
  const container = isContainer(node);
  const selected = selectedId === node.id;
  const classes = [
    "wb-node",
    `wb-node-${node.type}`,
    selected ? "wb-selected" : "",
    hoveredId === node.id ? "wb-hovered" : "",
    dropActive ? "wb-drop" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const select = (event: MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
    onSelect(node.id);
  };

  const enter = (event: MouseEvent) => {
    event.stopPropagation();
    onHover(node.id);
  };

  const dragOver = (event: DragEvent) => {
    if (!container) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "copy";
    if (!dropActive) setDropActive(true);
  };

  const drop = (event: DragEvent) => {
    if (!container) return;
    event.preventDefault();
    event.stopPropagation();
    setDropActive(false);
    const type = readType(event);
    if (type) onInsert(type, node.id);
  };

  const children = node.children.map((child) => (
    <WebNodeView
      key={child.id}
      node={child}
      selectedId={selectedId}
      hoveredId={hoveredId}
      onSelect={onSelect}
      onHover={onHover}
      onInsert={onInsert}
    />
  ));

  const emptyHint =
    container && node.children.length === 0 ? (
      <span className="wb-empty" aria-hidden="true">
        Drop a block here
      </span>
    ) : null;

  const shared = {
    className: classes,
    style,
    onClick: select,
    onMouseOver: enter,
    onMouseMove: enter,
    "data-node-id": node.id,
    "data-label": nodeLabel(node.type),
    ...(container ? { onDragOver: dragOver, onDragLeave: () => setDropActive(false), onDrop: drop } : {}),
  };

  switch (node.type) {
    case "heading": {
      const Tag = (`h${node.level ?? 2}` as "h1" | "h2" | "h3");
      return <Tag {...shared}>{node.text}</Tag>;
    }
    case "paragraph":
      return <p {...shared}>{node.text}</p>;
    case "button":
      return (
        <button {...shared} type="button">
          {node.text}
        </button>
      );
    case "link":
      return (
        <a {...shared} href={node.href || "#"}>
          {node.text}
        </a>
      );
    case "image":
      return (
        <img
          {...shared}
          src={node.src ?? ""}
          alt={node.alt ?? ""}
          draggable={false}
        />
      );
    case "label":
      return (
        <label {...shared} htmlFor={node.htmlFor ? fieldDomId(node.htmlFor) : undefined}>
          {node.text}
        </label>
      );
    case "input":
      return (
        <input
          {...shared}
          id={fieldDomId(node)}
          name={node.name}
          type={node.inputType ?? "text"}
          autoComplete={node.autocomplete}
          placeholder={node.placeholder ?? ""}
          aria-label={
            node.name || node.placeholder || "Form field"
          }
          required={node.required !== false}
          readOnly
        />
      );
    case "textarea":
      return (
        <textarea
          {...shared}
          id={fieldDomId(node)}
          name={node.name}
          placeholder={node.placeholder ?? ""}
          aria-label={node.name || node.placeholder || "Message"}
          rows={Math.max(2, Math.min(12, node.rows ?? 4))}
          required={node.required !== false}
          readOnly
        />
      );
    case "checkbox":
      return (
        <label {...shared}>
          <input
            type="checkbox"
            required={node.required}
            onClick={(event) => {
              event.preventDefault();
              select(event);
            }}
          />{" "}
          {node.text}
        </label>
      );
    case "divider":
      return <hr {...shared} />;
    case "navbar":
      return (
        <nav {...shared}>
          <span className="wb-brand">{node.text}</span>
          <div className="wb-links">{children}</div>
          {emptyHint}
        </nav>
      );
    case "footer":
      return (
        <footer {...shared}>
          <p>{node.text}</p>
          {children}
          {emptyHint}
        </footer>
      );
    case "form":
      return (
        <form
          {...shared}
          onSubmit={(event) => event.preventDefault()}
        >
          {children}
          {emptyHint}
        </form>
      );
    case "card":
      return (
        <div {...shared}>
          {children}
          {emptyHint}
        </div>
      );
    case "section":
    default:
      return (
        <section {...shared}>
          {children}
          {emptyHint}
        </section>
      );
  }
}

export default function WebCanvas({ nodes, selectedId, onSelect, onInsert }: CanvasProps) {
  const hoveredId = useWebBuilder((state) => state.hoveredId);
  const hover = useWebBuilder((state) => state.hover);
  const doc = useWebBuilder((state) => state.doc);
  const theme = useMemo(() => themeFor(doc ?? {}), [doc]);

  const pageStyle = {
    background: theme.background,
    color: theme.text,
    fontFamily: FONT_STACKS[theme.font],
    "--wb-bg": theme.background,
    "--wb-surface": theme.surface,
    "--wb-panel": theme.panel,
    "--wb-text": theme.text,
    "--wb-muted": theme.muted,
    "--wb-primary": theme.primary,
    "--wb-accent": theme.accent,
    "--wb-border": theme.border,
    "--wb-radius": `${theme.radius}px`,
  } as CSSProperties & Record<`--wb-${string}`, string>;

  const handleSelect = (id: string) => {
    hover(null);
    onSelect(id);
  };

  const rootDrop = (event: DragEvent) => {
    event.preventDefault();
    const type = readType(event);
    if (type) onInsert(type, null);
  };

  return (
    <div
      className="wb-canvas-page"
      style={pageStyle}
      onClick={() => onSelect(null)}
      onMouseLeave={() => hover(null)}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDrop={rootDrop}
    >
      {nodes.length === 0 ? (
        <div className="wb-empty-root">
          <p>Your page is empty.</p>
          <span>Add a block from the library, or drop one here.</span>
        </div>
      ) : (
        nodes.map((node) => (
          <WebNodeView
            key={node.id}
            node={node}
            selectedId={selectedId}
            hoveredId={hoveredId}
            onSelect={handleSelect}
            onHover={hover}
            onInsert={onInsert}
          />
        ))
      )}
    </div>
  );
}
