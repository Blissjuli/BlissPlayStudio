"use client";

// LEFT panel — Professional block palette with vertical category strip.

import { useState } from "react";
import { uid } from "@/lib/id";
import { useEditor } from "@/stores/editor";
import { BLOCKS, CATEGORIES, type BlockCategory, type BlockDef } from "@/lib/catalog";
import { BLOCKDEFS, categoryColor } from "@/lib/blockCatalog";
import { customVarList } from "@/lib/codegen";
import type { LogicRule } from "@/lib/types";

export type { BlockDef } from "@/lib/catalog";

const DATA_COLOR = "var(--scratch-data)";

function DataVariables() {
  const doc = useEditor((s) => s.doc);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState("");

  if (!doc) return null;

  const isWatched = (name: string) =>
    name === "score" ? !!doc.variables.watchScore : name === "health" ? !!doc.variables.watchHealth : (doc.variables.watchCustom ?? []).some((n) => n.toLowerCase() === name.toLowerCase());

  const toggleWatch = (name: string) => {
    useEditor.getState().pushHistory();
    useEditor.getState().mutate(
      (d) => {
        if (name === "score") {
          if (d.variables.watchScore) delete d.variables.watchScore;
          else d.variables.watchScore = true;
        } else if (name === "health") {
          if (d.variables.watchHealth) delete d.variables.watchHealth;
          else d.variables.watchHealth = true;
        } else {
          const list = d.variables.watchCustom ?? [];
          const isOn = list.some((n) => n.toLowerCase() === name.toLowerCase());
          if (isOn) d.variables.watchCustom = list.filter((n) => n.toLowerCase() !== name.toLowerCase());
          else d.variables.watchCustom = [...list, name];
        }
      },
      { history: false }
    );
  };

  const makeVariable = () => {
    const name = draft.trim();
    if (!name || !doc) return;
    const taken = new Set(
      ["score", "health", ...Object.keys(doc.variables.custom ?? {})].map((n) => n.toLowerCase())
    );
    if (taken.has(name.toLowerCase())) {
      setDraft("");
      setCreating(false);
      return;
    }
    useEditor.getState().mutate((d) => {
      d.variables.custom = { ...(d.variables.custom ?? {}), [name]: 0 };
    });
    setDraft("");
    setCreating(false);
  };

  const vars: Array<{ name: string; value: number }> = [
    { name: "score", value: doc.variables.score },
    { name: "health", value: doc.variables.health },
    ...customVarList(doc).map(([name, value]) => ({ name, value })),
  ];

  const submit = () => {
    if (creating || draft.trim()) {
      makeVariable();
    } else {
      setCreating(true);
      setDraft("");
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      {/* "Make a Variable" */}
      {creating ? (
        <div className="flex items-center gap-1.5">
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
              if (e.key === "Escape") {
                setCreating(false);
                setDraft("");
              }
            }}
            placeholder="name"
            className="min-w-0 flex-1 text-[11px] px-2 py-1 rounded-lg bg-[var(--editor-input-bg)] border border-[var(--editor-input-border)] text-[var(--editor-text-primary)] outline-none focus:border-[var(--editor-accent)]"
          />
          <button className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--editor-accent-soft)] text-[var(--editor-accent-text)] hover:bg-[var(--editor-bg-subtle)]" onClick={submit} title="Create variable">
            ✓
          </button>
          <button
            className="px-2 py-1 rounded-lg text-[11px] font-semibold text-[var(--editor-text-secondary)] hover:bg-[var(--editor-bg-subtle)]"
            onClick={() => {
              setCreating(false);
              setDraft("");
            }}
            title="Cancel"
          >
            ✕
          </button>
        </div>
      ) : (
        <button
          onClick={() => setCreating(true)}
          className="flex items-center justify-center gap-1 rounded-lg border border-dashed border-[var(--editor-border)] hover:border-[var(--editor-accent)] text-[12px] font-bold text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] py-1.5 transition-colors"
          title="Create a new variable"
        >
          <span className="text-sm leading-none" style={{ color: DATA_COLOR }}>＋</span> Make a Variable
        </button>
      )}

      {/* each variable: watch checkbox + oval reporter, Scratch-style */}
      {vars.map((v) => (
        <label
          key={v.name}
          className="flex items-center gap-2 cursor-pointer select-none"
          title={isWatched(v.name) ? `${v.name} shows live on the stage` : `Check to show ${v.name} on the stage`}
        >
          <input
            type="checkbox"
            className="accent-[var(--editor-accent)] cursor-pointer"
            checked={isWatched(v.name)}
            onChange={() => toggleWatch(v.name)}
          />
          <span className="scratch-block-report shrink-0" style={{ background: DATA_COLOR }} title={`${v.name} (${v.value})`}>
            {v.name}
          </span>
        </label>
      ))}
    </div>
  );
}

// ── block-mode palette: draggable jigsaw blocks ──────────────
function BlockModeRow({ opcode }: { opcode: string }) {
  const def = BLOCKDEFS.find((d) => d.opcode === opcode);
  if (!def) return null;
  const color = categoryColor(def.category);

  const onDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("application/x-bliss-block", JSON.stringify({ opcode: def.opcode, reporter: def.shape === "reporter" || def.shape === "boolean" }));
    e.dataTransfer.effectAllowed = "copy";
  };

  // label with fields mocked for a static preview
  const label = def.label.replace(/\{[^}]+\}/g, " ▢ ");
  return (
    <div
      draggable
      onDragStart={onDragStart}
      className={`blk-palette-row canvas-blk w-full ${
        def.isHat ? "canvas-blk-hat" : def.isC ? "canvas-blk-c" : def.shape === "reporter" ? "canvas-blk-reporter" : def.shape === "boolean" ? "canvas-blk-boolean" : "canvas-blk-stack-top canvas-blk-stack-bottom"
      }`}
      style={{ ["--blk" as string]: color, ["--blk-dark" as string]: color }}
      title={`Drag onto the script canvas: ${def.label}`}
    >
      <div className="canvas-blk-body w-full justify-start" style={{ fontSize: 11 }}>
        {label}
      </div>
    </div>
  );
}

function BlockModePalette() {
  const [activeCat, setActiveCat] = useState<BlockCategory>("motion");
  const cat = CATEGORIES.find((c) => c.id === activeCat)!;
  const blocks = BLOCKDEFS.filter((d) => d.category === activeCat);

  return (
    <aside className="scratch-palette flex h-full min-h-0 w-[224px] md:w-[264px] shrink-0 border-r border-[var(--editor-border)]">
      {/* vertical category strip */}
      <div className="w-[58px] flex flex-col items-center gap-1 py-3 border-r border-[var(--editor-border)] bg-[var(--editor-bg-subtle)] shrink-0">
        {CATEGORIES.map((c) => {
          const on = activeCat === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setActiveCat(c.id)}
              className={`flex flex-col items-center justify-center gap-0.5 w-[48px] py-1.5 rounded-xl transition-all duration-150 ${
                on ? "text-white" : "text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)]"
              }`}
              style={on ? { background: c.color, boxShadow: "0 3px 10px rgba(0,0,0,0.28)" } : undefined}
              title={c.label}
            >
              <span className="text-[16px] leading-none">{c.icon}</span>
              <span className={`text-[8px] font-extrabold uppercase tracking-wide ${on ? "" : "opacity-70"}`}>
                {c.label.slice(0, 3)}
              </span>
            </button>
          );
        })}
      </div>

      {/* blocks panel */}
      <div className="flex flex-col min-h-0 flex-1 bg-[var(--editor-bg-elevated)]">
        {blocks.length === 0 && (
          <div className="px-3 py-2 text-[11px] text-[var(--editor-text-secondary)]">No blocks in this category yet.</div>
        )}
        <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[var(--editor-border)] shrink-0">
          <div className="w-3 h-3 rounded-full shrink-0" style={{ background: cat.color }} />
          <span className="text-[13px] font-bold text-[var(--editor-text-primary)] tracking-wide uppercase">{cat.label}</span>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
          {blocks.map((d) => (
            <BlockModeRow key={d.opcode} opcode={d.opcode} />
          ))}
        </div>
        <div className="border-t border-[var(--editor-border)] px-4 py-2 text-[10px] text-[var(--editor-text-secondary)] tracking-wide uppercase">
          drag onto the canvas
        </div>
      </div>
    </aside>
  );
}

function BlockButton({ block, catColor }: { block: BlockDef; catColor: string }) {
  const selection = useEditor((s) => s.selection);  const activeLogicObject = useEditor((s) => s.activeLogicObject);
  const operatorTarget = useEditor((s) => s.operatorTarget);
  const targetId = activeLogicObject ?? selection[0];

  const insertOperator = () => {
    if (!operatorTarget) return;
    useEditor.getState().pushHistory();
    useEditor.getState().mutate(
      (d) => {
        const o = d.objects.find((x) => x.id === operatorTarget.objectId);
        const r = o?.logic.find((x) => x.id === operatorTarget.ruleId);
        if (!r) return;
        let list = r.actions;
        const path = operatorTarget.path;
        for (let i = 0; i < path.length - 1; i++) {
          const a = list[path[i]];
          if (a.type === "if" || a.type === "repeat") list = a.actions;
        }
        const a = list[path[path.length - 1]];
        if (!a) return;
        const e = structuredClone(block.operator);
        if (!e) return;
        if (operatorTarget.kind === "move" && a.type === "move") a.expr = e;
        else if (operatorTarget.kind === "jump" && a.type === "jump") a.expr = e;
        else if (operatorTarget.kind === "changeScore" && a.type === "changeScore") a.expr = e;
        else if (operatorTarget.kind === "changeHealth" && a.type === "changeHealth") a.expr = e;
      },
      { history: false }
    );
  };

  const handleClick = () => {
    if (block.operator) {
      insertOperator();
      return;
    }
    if (!targetId) return;
    useEditor.getState().pushHistory(); // one snapshot per completed click
    useEditor.getState().mutate(
      (d) => {
        const obj = d.objects.find((o) => o.id === targetId);
        if (!obj) return;
        const rule: LogicRule = {
          id: uid("r"),
          enabled: true,
          event: block.event ?? { type: "start" },
          actions: block.action ? [structuredClone(block.action)] : [],
        };
        obj.logic.push(rule);
      },
      { history: false }
    );
  };

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("application/x-bliss-block", JSON.stringify(block));
    e.dataTransfer.effectAllowed = "copy";
    useEditor.getState().setDragBlock({ label: block.label, category: block.category });
  };

  const handleDragEnd = () => {
    useEditor.getState().setDragBlock(null);
  };

  const isEvent = !!block.event;
  const isReporter = !!block.operator;

  return (
    <button
      onClick={handleClick}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className={`scratch-block w-full ${isEvent ? "scratch-block-top" : ""} ${isReporter ? "scratch-block-report !py-2" : ""}`}
      style={{ background: catColor }}
      draggable
      title={
        isReporter
          ? operatorTarget
            ? "Click to drop this operator into the focused expression slot"
            : "Open an expression slot (∑) on an action to use this operator"
          : targetId
            ? `Drag to script area or click to add to ${targetId}`
            : "Select a sprite first"
      }
    >
      {block.label}
    </button>
  );
}

export default function BlockPalette() {
  const scriptMode = useEditor((s) => s.doc?.settings.scriptMode ?? "rules");
  const [activeCat, setActiveCat] = useState<BlockCategory>("motion");
  const selection = useEditor((s) => s.selection);
  const activeLogicObject = useEditor((s) => s.activeLogicObject);
  const targetId = activeLogicObject ?? selection[0];
  const cat = CATEGORIES.find((c) => c.id === activeCat)!;
  const blocks = BLOCKS.filter((b) => b.category === activeCat);

  if (scriptMode === "blocks") return <BlockModePalette />;

  return (
    <aside className="scratch-palette flex h-full min-h-0 w-[224px] md:w-[264px] shrink-0 border-r border-[var(--editor-border)]">
      {/* vertical category strip — light chrome like Scratch */}
      <div className="w-[58px] flex flex-col items-center gap-1 py-3 border-r border-[var(--editor-border)] bg-[var(--editor-bg-subtle)] shrink-0">
        {CATEGORIES.map((c) => {
          const on = activeCat === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setActiveCat(c.id)}
              className={`flex flex-col items-center justify-center gap-0.5 w-[48px] py-1.5 rounded-xl transition-all duration-150 ${
                on ? "text-white" : "text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)]"
              }`}
              style={on ? { background: c.color, boxShadow: "0 3px 10px rgba(0,0,0,0.28)" } : undefined}
              title={c.label}
            >
              <span className="text-[16px] leading-none">{c.icon}</span>
              <span className={`text-[8px] font-extrabold uppercase tracking-wide ${on ? "" : "opacity-70"}`}>
                {c.label.slice(0, 3)}
              </span>
            </button>
          );
        })}
      </div>

      {/* blocks panel — white Scratch palette */}
      <div className="flex flex-col min-h-0 flex-1 bg-[var(--editor-bg-elevated)]">
        {blocks.length === 0 && activeCat !== "variables" && (
          <div className="px-3 py-2 text-[11px] text-[var(--editor-text-secondary)]">No blocks in this category yet.</div>
        )}
        {/* category header */}
        <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[var(--editor-border)] shrink-0">
          <div
            className="w-3 h-3 rounded-full shrink-0"
            style={{ background: cat.color }}
          />
          <span className="text-[13px] font-bold text-[var(--editor-text-primary)] tracking-wide uppercase">{cat.label}</span>
          {!targetId && (
            <span className="text-[10px] text-[var(--editor-text-secondary)] ml-auto hidden lg:inline">select sprite</span>
          )}
        </div>

        {/* blocks list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-0">
          {activeCat === "variables" && <DataVariables />}
          {blocks.map((block, i) => (
            <BlockButton key={`${block.label}-${i}`} block={block} catColor={cat.color} />
          ))}
        </div>

        {/* footer hint */}
        <div className="border-t border-[var(--editor-border)] px-4 py-2 text-[10px] text-[var(--editor-text-secondary)] tracking-wide uppercase">
          click to add · drag to position
        </div>
      </div>
    </aside>
  );
}
