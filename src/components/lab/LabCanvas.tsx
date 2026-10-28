"use client";

// ─────────────────────────────────────────────────────────────
// Script canvas: nested block cards, drag & drop, keyboard moves,
// inline field editing and click-to-lesson. The rendering is fully
// driven by the registry, so no block type is special-cased here.
// ─────────────────────────────────────────────────────────────

import {
  Fragment,
  useId,
  useMemo,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import { getLabBlockDef, LAB_CATEGORY_META } from "@/lib/lab/registry";
import {
  countBlocks,
  findBlock,
  findBlockLocation,
  nearestHtmlAbove,
} from "@/lib/lab/project";
import { safeImageSrc } from "@/lib/lab/safety";
import { useLab } from "@/lib/lab/store";
import type {
  LabBlock,
  LabFieldDef,
  LabProject,
  LabTarget,
} from "@/lib/lab/types";

interface LabCanvasProps {
  onSelectBlock: (block: LabBlock) => void;
  onEditCode: () => void;
}

type Branch = "children" | "elseChildren";

const MIME_OK = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);

function FieldEditor({
  block,
  field,
}: {
  block: LabBlock;
  field: LabFieldDef;
}) {
  const updateFields = useLab((state) => state.updateFields);
  const say = useLab((state) => state.say);
  const inputId = useId();
  const value = block.fields[field.id] ?? field.default;
  const set = (next: string) => updateFields(block.id, { [field.id]: next });

  const common = {
    id: inputId,
    className: "input lab-input",
    "aria-label": field.label,
  };

  if (field.kind === "select") {
    return (
      <div className="lab-field">
        <label htmlFor={inputId} className="lab-field-label">
          {field.label}
        </label>
        <select {...common} value={value} onChange={(e) => set(e.target.value)}>
          {(field.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {field.help && <p className="lab-field-help">{field.help}</p>}
      </div>
    );
  }

  if (field.kind === "number") {
    return (
      <div className="lab-field lab-field--number">
        <label htmlFor={inputId} className="lab-field-label">
          {field.label}
        </label>
        <input
          {...common}
          type="number"
          inputMode="numeric"
          min={field.min}
          max={field.max}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
        {field.help && <p className="lab-field-help">{field.help}</p>}
      </div>
    );
  }

  if (field.kind === "longtext") {
    return (
      <div className="lab-field lab-field--wide">
        <label htmlFor={inputId} className="lab-field-label">
          {field.label}
        </label>
        <textarea
          {...common}
          rows={2}
          value={value}
          maxLength={field.maxLength}
          placeholder={field.placeholder}
          onChange={(e) => set(e.target.value)}
        />
        {field.help && <p className="lab-field-help">{field.help}</p>}
      </div>
    );
  }

  if (field.kind === "color") {
    return (
      <div className="lab-field lab-field--number">
        <label htmlFor={inputId} className="lab-field-label">
          {field.label}
        </label>
        <span className="lab-color-row">
          <input
            id={inputId}
            type="color"
            aria-label={field.label}
            value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#4c97ff"}
            onChange={(e) => set(e.target.value)}
          />
          <code>{value}</code>
        </span>
        {field.help && <p className="lab-field-help">{field.help}</p>}
      </div>
    );
  }

  if (field.kind === "file") {
    const picture = safeImageSrc(value);
    const onFile = (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      if (!MIME_OK.has(file.type)) {
        say("Please choose a PNG, JPG, GIF or WebP picture.");
        return;
      }
      if (file.size > 2_100_000) {
        say("That picture is too big. Try one under 2 MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const src = safeImageSrc(String(reader.result ?? ""));
        if (!src) {
          say("That picture could not be read. Try another file.");
          return;
        }
        updateFields(block.id, { src, filename: file.name });
        say("Picture added. It stays on this device.");
      };
      reader.onerror = () => say("That picture could not be read. Try another file.");
      reader.readAsDataURL(file);
    };
    return (
      <div className="lab-field lab-field--wide">
        <label htmlFor={inputId} className="lab-field-label">
          {field.label}
        </label>
        <div className="lab-file-row">
          {picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picture} alt="" className="lab-file-thumb" />
          ) : (
            <span className="lab-file-thumb lab-file-thumb--empty" aria-hidden>
              🖼
            </span>
          )}
          <div className="lab-file-meta">
            <input
              id={inputId}
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              className="lab-file-input"
              onChange={onFile}
            />
            <span className="lab-file-name">
              {block.fields.filename || "No picture chosen"}
            </span>
            <span className="lab-file-note">Never uploaded — stays in the browser.</span>
          </div>
        </div>
        {field.help && <p className="lab-field-help">{field.help}</p>}
      </div>
    );
  }

  return (
    <div className="lab-field">
      <label htmlFor={inputId} className="lab-field-label">
        {field.label}
      </label>
      <input
        {...common}
        type="text"
        value={value}
        maxLength={field.maxLength}
        placeholder={field.placeholder}
        onChange={(e) => set(e.target.value)}
      />
      {field.help && <p className="lab-field-help">{field.help}</p>}
    </div>
  );
}

function DropZone({
  parentId,
  index,
  branch,
  label,
}: {
  parentId: string | null;
  index: number;
  branch: Branch;
  label: string;
}) {
  const [over, setOver] = useState(false);
  const addBlock = useLab((state) => state.addBlock);
  const move = useLab((state) => state.move);

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setOver(false);
    const newType = event.dataTransfer.getData("application/x-lab-new");
    const movingId = event.dataTransfer.getData("application/x-lab-block");
    if (newType) addBlock(newType, parentId, index, branch);
    else if (movingId) move(movingId, parentId, index, branch);
  };

  return (
    <div
      className={`lab-drop ${over ? "is-over" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      data-parent={parentId ?? "root"}
      data-branch={branch}
    >
      <span className="lab-drop-hint">{label}</span>
    </div>
  );
}

function BlockList({
  blocks,
  project,
  parentId,
  branch,
  depth,
  onSelectBlock,
}: {
  blocks: LabBlock[];
  project: LabProject;
  parentId: string | null;
  branch: Branch;
  depth: number;
  onSelectBlock: (block: LabBlock) => void;
}) {
  return (
    <div className={`lab-block-list ${blocks.length ? "" : "is-empty"}`}>
      {blocks.map((block, index) => (
        <Fragment key={block.id}>
          <DropZone
            parentId={parentId}
            index={index}
            branch={branch}
            label={index === 0 ? "Drop here" : "Move here"}
          />
          <BlockCard
            block={block}
            project={project}
            depth={depth}
            onSelectBlock={onSelectBlock}
          />
        </Fragment>
      ))}
      <DropZone
        parentId={parentId}
        index={blocks.length}
        branch={branch}
        label={blocks.length ? "Drop at the end" : "Drop a block here"}
      />
      {!blocks.length && (
        <p className="lab-empty-note">
          {depth === 0
            ? "Pick a block on the left, or drag one here."
            : "Drop a matching block inside this wrapper."}
        </p>
      )}
    </div>
  );
}

function BlockCard({
  block,
  project,
  depth,
  onSelectBlock,
}: {
  block: LabBlock;
  project: LabProject;
  depth: number;
  onSelectBlock: (block: LabBlock) => void;
}) {
  const def = getLabBlockDef(block.type);
  const selectedId = useLab((state) => state.selectedId);
  const select = useLab((state) => state.select);
  const remove = useLab((state) => state.remove);
  const move = useLab((state) => state.move);
  const moveIn = useLab((state) => state.moveIn);
  const say = useLab((state) => state.say);

  const target = useMemo<LabTarget | null>(() => {
    if (!def?.needsTarget) return null;
    try {
      return nearestHtmlAbove(project, block.id);
    } catch {
      return null;
    }
  }, [project, block.id, def?.needsTarget]);

  if (!def) return null;

  const meta = LAB_CATEGORY_META[def.category];
  const selected = selectedId === block.id;
  const location = findBlockLocation(project.blocks, block.id);
  const parent = location?.parent ?? null;
  const parentLocation = parent ? findBlockLocation(project.blocks, parent.id) : null;

  const moveOut = () => {
    if (!parent || !parentLocation) return;
    move(
      block.id,
      parentLocation.parent?.id ?? null,
      parentLocation.index + 1,
      parentLocation.branch
    );
  };

  const moveIntoPrevious = () => {
    if (!location || location.index === 0) {
      say("Put a wrapper block above this one first.");
      return;
    }
    const previous = location.list[location.index - 1];
    const previousDef = getLabBlockDef(previous.type);
    if (previousDef?.wrapper !== def.category) {
      say("The block above is not a matching wrapper.");
      return;
    }
    move(block.id, previous.id, previous.children.length);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onSelectBlock(block);
      return;
    }
    if (event.key === " ") {
      event.preventDefault();
      select(block.id);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveIn(block.id, -1);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveIn(block.id, 1);
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveOut();
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveIntoPrevious();
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      remove(block.id);
    }
  };

  return (
    <article
      className={`lab-block lab-block--${def.category} ${
        selected ? "is-selected" : ""
      }`}
      style={{ "--lab-accent": meta.color } as CSSProperties}
      aria-label={`${def.label} block, ${def.codeName}`}
      data-block-id={block.id}
    >
      <div
        className="lab-block-head"
        role="group"
        tabIndex={0}
        aria-label={`${def.label} block controls`}
        aria-keyshortcuts="Enter ArrowUp ArrowDown ArrowLeft ArrowRight Delete"
        onClick={() => onSelectBlock(block)}
        onKeyDown={onKeyDown}
        title="Click for a lesson. Arrow keys move this block. Enter opens the lesson."
      >
        <span
          className="lab-grip"
          draggable
          aria-hidden
          title="Drag this block"
          onDragStart={(event) => {
            event.stopPropagation();
            event.dataTransfer.setData("application/x-lab-block", block.id);
            event.dataTransfer.setData("text/plain", block.id);
            event.dataTransfer.effectAllowed = "move";
            select(block.id);
          }}
        >
          ⠿
        </span>
        <span className="lab-code-chip">{def.codeName}</span>
        <span className="lab-block-title">{def.label}</span>
        {target && (
          <span className="lab-target-chip" title="This code attaches to that element">
            → {target.label}
          </span>
        )}
        {def.wrapper && <span className="lab-wrapper-chip">wrapper</span>}
        <span className="lab-block-actions">
          <button
            type="button"
            className="lab-icon-btn"
            aria-label={`What is ${def.label}?`}
            onClick={(event) => {
              event.stopPropagation();
              onSelectBlock(block);
            }}
          >
            ?
          </button>
          <button
            type="button"
            className="lab-icon-btn"
            aria-label="Move block up"
            onClick={(event) => {
              event.stopPropagation();
              moveIn(block.id, -1);
            }}
          >
            ↑
          </button>
          <button
            type="button"
            className="lab-icon-btn"
            aria-label="Move block down"
            onClick={(event) => {
              event.stopPropagation();
              moveIn(block.id, 1);
            }}
          >
            ↓
          </button>
          <button
            type="button"
            className="lab-icon-btn lab-icon-btn--danger"
            aria-label={`Delete ${def.label}`}
            onClick={(event) => {
              event.stopPropagation();
              remove(block.id);
            }}
          >
            ✕
          </button>
        </span>
      </div>

      {def.fields.length > 0 && (
        <div className="lab-fields" onClick={(event) => event.stopPropagation()}>
          {def.fields
            .filter((field) => !field.hidden)
            .map((field) => (
              <FieldEditor key={field.id} block={block} field={field} />
            ))}
        </div>
      )}

      {def.wrapper && (
        <div className="lab-wrapper-body">
          <span className="lab-wrapper-label">
            {def.hasElse ? "if this is true" : "inside"}
          </span>
          <BlockList
            blocks={block.children ?? []}
            project={project}
            parentId={block.id}
            branch="children"
            depth={depth + 1}
            onSelectBlock={onSelectBlock}
          />
          {def.hasElse && (
            <>
              <span className="lab-wrapper-label">else</span>
              <BlockList
                blocks={block.elseChildren ?? []}
                project={project}
                parentId={block.id}
                branch="elseChildren"
                depth={depth + 1}
                onSelectBlock={onSelectBlock}
              />
            </>
          )}
        </div>
      )}

      {!def.wrapper && (
        <p className="lab-block-note">{def.description}</p>
      )}
    </article>
  );
}

export default function LabCanvas({ onSelectBlock, onEditCode }: LabCanvasProps) {
  const project = useLab((state) => state.project);
  const setTitle = useLab((state) => state.setTitle);
  const reset = useLab((state) => state.reset);
  const selectedId = useLab((state) => state.selectedId);
  const selected = selectedId ? findBlock(project.blocks, selectedId) : null;
  const count = countBlocks(project.blocks);

  return (
    <section className="lab-canvas" aria-label="Script canvas">
      <div className="lab-panel-head lab-canvas-head">
        <div>
          <h2 className="lab-panel-title">Script canvas</h2>
          <p className="lab-panel-sub">
            {count} block{count === 1 ? "" : "s"} · click a block to see its code
            {selected ? ` · ${getLabBlockDef(selected.type)?.label ?? "block"} selected` : ""}
          </p>
        </div>
        <div className="lab-canvas-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onEditCode}>
            ✎ Edit code
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              if (
                typeof window === "undefined" ||
                window.confirm("Start a fresh page? This clears the canvas.")
              ) {
                reset();
              }
            }}
          >
            New page
          </button>
        </div>
      </div>

      <label className="lab-title-row">
        <span>Page title</span>
        <input
          className="input lab-title-input"
          value={project.title}
          maxLength={80}
          onChange={(event) => setTitle(event.target.value)}
          aria-label="Page title"
        />
      </label>

      <div className="lab-canvas-scroll">
        <BlockList
          blocks={project.blocks}
          project={project}
          parentId={null}
          branch="children"
          depth={0}
          onSelectBlock={onSelectBlock}
        />
      </div>

      <p className="lab-canvas-help">
        Keyboard: focus a block, then ↑ ↓ reorder · ← move out · → move into the
        wrapper above · Enter opens its lesson · Delete removes it.
      </p>
    </section>
  );
}
