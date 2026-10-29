"use client";

// Block library. Click a block to add it, or drag it onto a container
// in the canvas. Search filters by name, code tag and description.

import { useMemo, useState } from "react";
import { WEB_BLOCKS, WEB_CATEGORY_META, type WebCategory } from "@/lib/webbuilder/library";
import type { WebNodeType } from "@/lib/webbuilder/types";
import { BLOCK_MIME } from "./WebCanvas";

interface Props {
  onAdd: (type: WebNodeType) => void;
  disabled?: boolean;
}

const ORDER: WebCategory[] = ["layout", "text", "media", "forms", "nav"];

export default function WebPalette({ onAdd, disabled }: Props) {
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const term = query.trim().toLowerCase();
    const matches = WEB_BLOCKS.filter((block) =>
      !term
        ? true
        : `${block.label} ${block.codeName} ${block.description} ${block.category}`
            .toLowerCase()
            .includes(term)
    );
    return ORDER.map((category) => ({
      category,
      blocks: matches.filter((block) => block.category === category),
    })).filter((group) => group.blocks.length > 0);
  }, [query]);

  return (
    <div className="wb-panel wb-palette">
      <div className="wb-panel-head">
        <h2 className="label">Blocks</h2>
        <span className="wb-count">{WEB_BLOCKS.length}</span>
      </div>

      <label className="wb-search">
        <span className="sr-only">Search blocks</span>
        <input
          className="input"
          type="search"
          placeholder="Search blocks…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      <div className="wb-palette-scroll">
        {groups.length === 0 && (
          <p className="wb-hint">No blocks match “{query}”.</p>
        )}
        {groups.map((group) => {
          const meta = WEB_CATEGORY_META[group.category];
          return (
            <section key={group.category} className="wb-group">
              <h3 className="wb-group-title">
                <span className="wb-dot" style={{ background: meta.color }} />
                {meta.label}
              </h3>
              <div className="wb-block-grid">
                {group.blocks.map((block) => (
                  <button
                    key={block.type}
                    type="button"
                    className="wb-block"
                    style={{ ["--wb-accent" as string]: meta.color }}
                    onClick={() => onAdd(block.type)}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData(BLOCK_MIME, block.type);
                      event.dataTransfer.setData("text/plain", `web-block:${block.type}`);
                      event.dataTransfer.effectAllowed = "copy";
                    }}
                    title={`${block.description} Drag onto the page, or click to add.`}
                    aria-label={`Add ${block.label} block`}
                    disabled={disabled}
                  >
                    <span className="wb-block-name">{block.label}</span>
                    <code className="wb-block-code">{block.codeName}</code>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <p className="wb-panel-foot">
        Tip: select a section or card, then click a block to put it inside.
      </p>
    </div>
  );
}
