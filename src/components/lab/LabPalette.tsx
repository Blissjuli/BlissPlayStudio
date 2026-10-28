"use client";

// The palette is intentionally separate from the project store: adding
// or editing blocks never re-renders this column, and it reads the
// registry directly so one registry entry is all a new block needs.

import { memo, useMemo, useState, type CSSProperties } from "react";
import {
  LAB_BLOCKS,
  LAB_CATEGORY_META,
} from "@/lib/lab/registry";
import type { LabBlockDef, LabCategory, LabTrack } from "@/lib/lab/types";

interface LabPaletteProps {
  onAdd: (type: string) => void;
}

const CATEGORY_ORDER: LabCategory[] = ["html", "css", "js"];

interface Section {
  category: LabCategory;
  title: string;
  track: LabTrack;
  items: LabBlockDef[];
  meta: (typeof LAB_CATEGORY_META)[LabCategory];
}

function PaletteItem({
  def,
  onAdd,
}: {
  def: LabBlockDef;
  onAdd: (type: string) => void;
}) {
  const meta = LAB_CATEGORY_META[def.category];
  return (
    <button
      type="button"
      className="lab-palette-item"
      style={{ "--lab-accent": meta.color } as CSSProperties}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("application/x-lab-new", def.type);
        event.dataTransfer.setData("text/plain", def.type);
        event.dataTransfer.effectAllowed = "copy";
      }}
      onClick={() => onAdd(def.type)}
      title={`${def.description} ${def.lesson.title}`}
      aria-label={`Add ${def.label} block (${def.codeName})`}
    >
      <span className="lab-code-chip" aria-hidden>
        {def.codeName}
      </span>
      <span className="lab-palette-label">{def.label}</span>
    </button>
  );
}

const MemoItem = memo(PaletteItem);

function LabPalette({ onAdd }: LabPaletteProps) {
  const [query, setQuery] = useState("");

  const sections = useMemo<Section[]>(() => {
    const sections: Section[] = [];
    const needle = query.trim().toLowerCase();
    for (const category of CATEGORY_ORDER) {
      const meta = LAB_CATEGORY_META[category];
      if (category !== "js") {
        const items = LAB_BLOCKS.filter(
          (def) =>
            def.category === category &&
            (def.track ?? "core") === "core" &&
            (!needle ||
              def.label.toLowerCase().includes(needle) ||
              def.codeName.toLowerCase().includes(needle))
        );
        sections.push({
          category,
          title: meta.label,
          track: "core",
          items,
          meta,
        });
        continue;
      }
      for (const track of ["core", "oop"] as LabTrack[]) {
        const items = LAB_BLOCKS.filter(
          (def) =>
            def.category === "js" &&
            (def.track ?? "core") === track &&
            (!needle ||
              def.label.toLowerCase().includes(needle) ||
              def.codeName.toLowerCase().includes(needle))
        );
        if (!items.length) continue;
        sections.push({
          category,
          title: track === "oop" ? "Objects" : "JavaScript",
          track,
          items,
          meta,
        });
      }
    }
    return sections;
  }, [query]);

  return (
    <aside className="lab-palette" aria-label="Block palette">
      <div className="lab-panel-head">
        <div>
          <h2 className="lab-panel-title">Blocks</h2>
          <p className="lab-panel-sub">Tap to add, or drag onto the canvas.</p>
        </div>
      </div>

      <label className="lab-search">
        <span className="sr-only">Search blocks</span>
        <span aria-hidden>⌕</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find a block…"
          className="lab-search-input"
        />
      </label>

      <div className="lab-palette-scroll">
        {sections.map((section) => (
          <section
            key={`${section.category}-${section.track}`}
            className={`lab-palette-section lab-palette-section--${section.category}`}
            aria-label={`${section.title} blocks`}
          >
            <div className="lab-palette-heading">
              <span
                className="lab-palette-dot"
                style={{ background: section.meta.color }}
                aria-hidden
              />
              <h3>{section.title}</h3>
              <span className="lab-palette-count">{section.items.length}</span>
            </div>
            <p className="lab-palette-blurb">{section.meta.blurb}</p>
            <div className="lab-palette-items">
              {section.items.map((def) => (
                <MemoItem key={def.type} def={def} onAdd={onAdd} />
              ))}
              {!section.items.length && (
                <p className="lab-palette-none">No blocks match “{query}”.</p>
              )}
            </div>
          </section>
        ))}
        {!sections.length && (
          <p className="lab-palette-none">No blocks match “{query}”.</p>
        )}
      </div>
    </aside>
  );
}

export default memo(LabPalette);
