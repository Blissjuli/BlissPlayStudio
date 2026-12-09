"use client";

// Costume Studio — Scratch-style Costumes / Backdrops panel.
// Left thumbnail strip (click = show, drag = reorder, right-click = edit),
// rename / duplicate / delete, and a "+" menu offering AI Generate, image
// Upload, and a built-in Library. Everything is written straight into the
// editor doc so the stage preview + code generator pick it up instantly.

import { useEffect, useMemo, useRef, useState } from "react";
import { useEditor } from "@/stores/editor";
import { uid } from "@/lib/id";
import { migrateObjectCostumes } from "@/lib/migration";
import { ART_LIBRARY, BACKDROP_LIBRARY } from "@/lib/costumes";
import type { Costume, ProjectDoc } from "@/lib/types";
import CostumeGenerator from "./CostumeGenerator";
import { imageToCompactDataUrl } from "@/lib/imagegen";

type Mode = "costumes" | "backdrops";
type Pending = "menu" | "generator" | "library" | "rename" | null;

interface MenuState {
  x: number;
  y: number;
  index: number;
}

export default function CostumeStudio() {
  const doc = useEditor((s) => s.doc);
  const selection = useEditor((s) => s.selection);
  const activeLogicObject = useEditor((s) => s.activeLogicObject);
  const [mode, setMode] = useState<Mode>("costumes");
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const objectId = useMemo(
    () => activeLogicObject ?? selection[0] ?? doc?.objects[0]?.id ?? null,
    [activeLogicObject, selection, doc?.objects],
  );
  const object = doc?.objects.find((o) => o.id === objectId) ?? null;

  useEffect(() => {
    const open = (e: Event) => {
      const detail = (e as CustomEvent<{ mode?: Mode }>).detail;
      if (detail?.mode === "backdrops") setMode("backdrops");
    };
    window.addEventListener("bp:open-costumes", open);
    return () => window.removeEventListener("bp:open-costumes", open);
  }, []);

  if (!doc) return null;

  const list: Costume[] =
    mode === "backdrops"
      ? (doc.decorations?.backdrops ?? [])
      : (object?.costumes ?? []);
  const currentIndex =
    mode === "backdrops"
      ? (doc.decorations?.currentBackdropIndex ?? 0)
      : (object?.currentCostumeIndex ?? 0);
  const current = list[currentIndex] ?? list[0] ?? null;

  if (!object && mode === "costumes") {
    return (
      <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center text-[13px] text-[var(--editor-text-secondary)]">
        Add a sprite to design its costumes. Switch to{" "}
        <button className="underline px-1" onClick={() => setMode("backdrops")}>Backdrops</button> to edit the stage.
      </div>
    );
  }

  const setLook = (i: number) => {
    useEditor.getState().mutate((d) => {
      if (mode === "backdrops") {
        d.decorations = d.decorations ?? { backdrops: [], currentBackdropIndex: 0 };
        d.decorations.currentBackdropIndex = i;
        return;
      }
      const o = d.objects.find((x) => x.id === objectId);
      if (o) {
        migrateObjectCostumes(o);
        o.currentCostumeIndex = Math.min(i, Math.max(0, (o.costumes?.length ?? 1) - 1));
      }
    });
  };

  const ensureList = (d: ProjectDoc): { target: Costume[]; set: (c: Costume[]) => void } => {
    if (mode === "backdrops") {
      if (!d.decorations?.backdrops) {
        d.decorations = {
          backdrops: [
            {
              id: uid("costume"),
              name: "Backdrop 1",
              fill: (doc?.stage.background ?? "#101426") as string,
              radius: 0,
              borderWidth: 0,
              borderColor: "#ffffff",
              source: "builtin",
            },
          ],
          currentBackdropIndex: 0,
        };
      }
      return {
        target: d.decorations.backdrops as Costume[],
        set: (c) => {
          d.decorations = d.decorations ?? {};
          d.decorations.backdrops = c;
          if (typeof d.decorations.currentBackdropIndex !== "number" || d.decorations.currentBackdropIndex >= c.length) {
            d.decorations.currentBackdropIndex = 0;
          }
        },
      };
    }
    const o = d.objects.find((x) => x.id === objectId);
    if (!o) return { target: [], set: () => {} };
    if (!o.costumes) o.costumes = [];
    return {
      target: o.costumes,
      set: (c) => {
        o.costumes = c;
        if (typeof o.currentCostumeIndex !== "number" || o.currentCostumeIndex >= c.length) {
          o.currentCostumeIndex = 0;
        }
      },
    };
  };

  const addCostume = (c: Costume) => {
    useEditor.getState().mutate((d) => {
      const { target, set } = ensureList(d);
      const names = new Set(target.map((x) => x.name.toLowerCase()));
      let name = c.name;
      let i = 2;
      while (names.has(name.toLowerCase())) name = `${c.name} ${i++}`;
      target.push({ ...c, id: uid("costume"), name, createdAt: Date.now() });
      set(target);
    });
  };

  const renameAt = (index: number, name: string) => {
    const text = name.trim();
    if (!text) return;
    useEditor.getState().mutate((d) => {
      const { target, set } = ensureList(d);
      if (target[index]) target[index].name = text;
      set(target);
    });
  };

  const duplicateAt = (index: number) => {
    useEditor.getState().mutate((d) => {
      const { target, set } = ensureList(d);
      const src = target[index];
      if (!src) return;
      const names = new Set(target.map((x) => x.name.toLowerCase()));
      let name = `${src.name} copy`;
      let i = 2;
      while (names.has(name.toLowerCase())) name = `${src.name} copy ${i++}`;
      target.splice(index + 1, 0, { ...src, id: uid("costume"), name });
      set(target);
    });
  };

  const deleteAt = (index: number) => {
    useEditor.getState().mutate((d) => {
      const { target, set } = ensureList(d);
      target.splice(index, 1);
      if (!target.length) {
        if (mode === "backdrops") {
          target.push({
            id: uid("costume"),
            name: "Backdrop 1",
            fill: doc?.stage.background ?? "#101426",
            radius: 0,
            borderWidth: 0,
            borderColor: "#ffffff",
            source: "builtin",
          });
        } else {
          const o = d.objects.find((x) => x.id === objectId);
          if (o) {
            target.push({
              id: uid("costume"),
              name: "Costume 1",
              fill: o.style.fill,
              radius: o.style.radius,
              borderWidth: o.style.borderWidth,
              borderColor: o.style.borderColor,
              source: "builtin",
            });
          }
        }
      }
      set(target);
    });
  };

  const moveAt = (from: number, to: number) => {
    if (from === to) return;
    useEditor.getState().mutate((d) => {
      const { target, set } = ensureList(d);
      const [x] = target.splice(from, 1);
      target.splice(to, 0, x);
      set(target);
    });
  };

  const onUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const src = String(reader.result ?? "");
      const url = await imageToCompactDataUrl(src);
      const safeName = file.name.replace(/\.[^/.]+$/, "").replace(/[^\w -]/g, "").slice(0, 24) || "Uploaded";
      addCostume({
        id: uid("costume"),
        name: safeName,
        fill: "#ffffff",
        radius: 0,
        borderWidth: 0,
        borderColor: "#ffffff",
        url,
        source: "uploaded",
      });
    };
    reader.readAsDataURL(file);
  };

  const preview = current ? (
    <div
      className="w-16 h-16 rounded-lg border border-[var(--editor-border)]"
      style={{
        background: current.url ? `url("${current.url}") center/contain no-repeat` : current.fill,
        backgroundColor: current.url ? "transparent" : undefined,
      }}
    />
  ) : null;

  const onDropAt = (to: number) => {
    if (dragFrom === null || dragFrom === to) return;
    moveAt(dragFrom, to);
    setDragFrom(null);
  };

  return (
    <div data-testid="costume-studio" className="flex-1 min-h-0 flex flex-col p-3 gap-3 overflow-hidden">
      {/* mode toggle */}
      <div className="flex items-center gap-1">
        {(
          [
            ["costumes", "Costumes"],
            ["backdrops", "Backdrops"],
          ] as Array<[Mode, string]>
        ).map(([m, l]) => (
          <button
            key={m}
            className={`px-3 py-1 rounded-md text-[11px] font-semibold transition-colors ${
              mode === m ? "bg-[var(--editor-accent)] text-white" : "text-[var(--editor-text-secondary)] hover:bg-[var(--editor-bg-hover)]"
            }`}
            onClick={() => setMode(m)}
          >
            {l}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          {preview}
          <div className="text-[12px] font-semibold text-[var(--editor-text-primary)] max-w-40 truncate">
            {current?.name ?? "—"}
          </div>
        </div>
      </div>

      {/* thumbnail strip */}
      <div className="flex-1 min-h-0 overflow-y-auto border border-[var(--editor-border)] rounded-xl bg-[var(--editor-bg-subtle)] p-2">
        {list.length === 0 ? (
          <div className="text-[12px] text-[var(--editor-text-secondary)] p-4 text-center">
            No looks yet. Use <span className="text-[var(--editor-text-primary)]">+ Add</span> below.
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {list.map((c, i) => {
              const isCurrent = i === currentIndex;
              return (
                <div
                  key={c.id + i}
                  draggable
                  onDragStart={() => setDragFrom(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => onDropAt(i)}
                  onClick={() => setLook(i)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setMenu({ x: e.clientX, y: e.clientY, index: i });
                  }}
                  data-testid="costume-thumb"
                  className={`relative w-20 rounded-lg border p-1 cursor-pointer select-none ${
                    isCurrent
                      ? "border-[var(--editor-accent)] bg-[var(--editor-accent-soft)]"
                      : "border-[var(--editor-border)] bg-[var(--editor-bg-elevated)] hover:border-[var(--editor-text-secondary)]"
                  } ${dragFrom === i ? "opacity-40" : ""}`}
                  title={`${c.name}${c.source === "generated" && c.prompt ? ` — AI: ${c.prompt}` : ""}`}
                >
                  <div
                    className="w-full h-14 rounded-md border border-black/10"
                    style={{
                      background: c.url ? `url("${c.url}") center/contain no-repeat` : c.fill,
                      backgroundColor: c.url ? "transparent" : undefined,
                    }}
                  />
                  <div className="mt-1 text-[10px] leading-tight truncate text-center text-[var(--editor-text-secondary)]">
                    {c.name}
                  </div>
                  {isCurrent && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[var(--editor-accent)] text-white text-[9px] flex items-center justify-center shadow">
                      ✓
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* add buttons */}
      <div className="flex items-center gap-2">
        <button
          className="px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--editor-accent)] text-white"
          onClick={() => setPending("menu")}
        >
          + Add
        </button>
        <span className="text-[11px] text-[var(--editor-text-secondary)]">
          {list.length} {mode === "backdrops" ? "backdrop" : "costume"}
          {list.length === 1 ? "" : "s"} · click to show · drag to reorder
        </span>
      </div>

      {/* hidden file input */}
      <input
        ref={fileRef}
        type="file"
        aria-label="Upload a costume image"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUpload(f);
          e.target.value = "";
        }}
      />

      {/* add menu popover */}
      {pending === "menu" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={() => setPending(null)}>
          <div
            className="w-64 rounded-2xl bg-[var(--editor-bg-elevated)] border border-[var(--editor-border)] shadow-2xl p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="w-full text-left px-3 py-2 rounded-lg text-[13px] hover:bg-[var(--editor-bg-hover)]"
              onClick={() => { setPending("generator"); }}
            >
              ✨ Generate with AI
            </button>
            <button
              className="w-full text-left px-3 py-2 rounded-lg text-[13px] hover:bg-[var(--editor-bg-hover)]"
              onClick={() => { setPending(null); fileRef.current?.click(); }}
            >
              ⬆ Upload image…
            </button>
            <button
              className="w-full text-left px-3 py-2 rounded-lg text-[13px] hover:bg-[var(--editor-bg-hover)]"
              onClick={() => setPending("library")}
            >
              🎨 Choose from library
            </button>
          </div>
        </div>
      )}

      {/* library picker */}
      {pending === "library" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={() => setPending(null)}>
          <div
            className="w-full max-w-lg rounded-2xl bg-[var(--editor-bg-elevated)] border border-[var(--editor-border)] shadow-2xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[13px] font-bold uppercase tracking-widest">
                {mode === "backdrops" ? "Choose a Backdrop" : "Choose a Costume"}
              </h3>
              <button className="text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)]" onClick={() => setPending(null)}>✕</button>
            </div>
            <div className="grid grid-cols-4 gap-2 max-h-80 overflow-y-auto">
              {(mode === "backdrops" ? BACKDROP_LIBRARY : ART_LIBRARY).map((c) => (
                <button
                  key={c.id + c.name}
                  className="group flex flex-col items-center gap-1 rounded-lg border border-[var(--editor-border)] p-2 hover:border-[var(--editor-accent)]"
                  onClick={() => {
                    addCostume({ ...c });
                    setPending(null);
                  }}
                >
                  <div
                    className="w-full h-14 rounded-md border border-black/10"
                    style={{
                      background: c.url ? `url("${c.url}") center/contain no-repeat` : c.fill,
                      backgroundColor: c.url ? "transparent" : undefined,
                    }}
                  />
                  <span className="text-[10px] text-[var(--editor-text-secondary)] group-hover:text-[var(--editor-text-primary)] text-center leading-tight">
                    {c.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* generator */}
      {pending === "generator" && (
        <CostumeGenerator
          onGenerated={({ url, prompt }) => {
            addCostume({
              id: uid("costume"),
              name: prompt.slice(0, 22) || "AI Look",
              fill: "#ffffff",
              radius: 0,
              borderWidth: 0,
              borderColor: "#ffffff",
              url,
              source: "generated",
              prompt,
            });
          }}
          onClose={() => setPending(null)}
        />
      )}

      {/* rename modal */}
      {pending === "rename" && current && (
        <RenameDialog
          initial={current.name}
          onDone={(name) => {
            const i = currentIndex;
            renameAt(i, name);
            setPending(null);
          }}
          onCancel={() => setPending(null)}
        />
      )}

      {/* right-click edit menu */}
      {menu && (
        <EditMenu
          x={menu.x}
          y={menu.y}
          canMoveUp={menu.index > 0}
          canMoveDown={menu.index < list.length - 1}
          onRename={() => {
            setPending("rename");
            setMenu(null);
          }}
          onDuplicate={() => { duplicateAt(menu.index); setMenu(null); }}
          onDelete={() => { deleteAt(menu.index); setMenu(null); }}
          onUp={() => { moveAt(menu.index, menu.index - 1); setMenu(null); }}
          onDown={() => { moveAt(menu.index, menu.index + 1); setMenu(null); }}
          onClose={() => setMenu(null)}
        />
      )}
    </div>
  );
}

function RenameDialog({
  initial,
  onDone,
  onCancel,
}: {
  initial: string;
  onDone: (name: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onCancel}>
      <div
        className="w-72 rounded-2xl bg-[var(--editor-bg-elevated)] border border-[var(--editor-border)] shadow-2xl p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-[13px] font-bold uppercase tracking-widest mb-3">Rename look</h3>
        <input
          className="scratch-input w-full"
          value={value}
          autoFocus
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") onDone(value); if (e.key === "Escape") onCancel(); }}
        />
        <div className="flex justify-end gap-2 mt-4">
          <button className="px-3 py-1.5 rounded-lg text-[12px] font-semibold text-[var(--editor-text-secondary)]" onClick={onCancel}>
            Cancel
          </button>
          <button className="px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--editor-accent)] text-white" onClick={() => onDone(value)}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

function EditMenu({
  x,
  y,
  canMoveUp,
  canMoveDown,
  onRename,
  onDuplicate,
  onDelete,
  onUp,
  onDown,
  onClose,
}: {
  x: number;
  y: number;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onUp: () => void;
  onDown: () => void;
  onClose: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const left = Math.min(x, window.innerWidth - 180);
  const top = Math.min(y, window.innerHeight - 210);
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} onContextMenu={(e) => { e.preventDefault(); onClose(); }} />
      <div
        ref={menuRef}
        className="fixed z-50 w-44 rounded-xl bg-[var(--editor-bg-elevated)] border border-[var(--editor-border)] shadow-2xl p-1.5"
        style={{ left, top }}
      >
        <button className="w-full text-left px-3 py-1.5 rounded-md text-[12px] hover:bg-[var(--editor-bg-hover)]" onClick={onRename}>✏️ Rename…</button>
        <button className="w-full text-left px-3 py-1.5 rounded-md text-[12px] hover:bg-[var(--editor-bg-hover)]" onClick={onDuplicate}>📄 Duplicate</button>
        <div className="border-t border-[var(--editor-border)] my-1" />
        <button className="w-full text-left px-3 py-1.5 rounded-md text-[12px] hover:bg-[var(--editor-bg-hover)]" disabled={!canMoveUp} onClick={onUp}>⬆ Move earlier</button>
        <button className="w-full text-left px-3 py-1.5 rounded-md text-[12px] hover:bg-[var(--editor-bg-hover)]" disabled={!canMoveDown} onClick={onDown}>⬇ Move later</button>
        <div className="border-t border-[var(--editor-border)] my-1" />
        <button className="w-full text-left px-3 py-1.5 rounded-md text-[12px] text-red-400 hover:bg-red-500/10" onClick={onDelete}>🗑 Delete</button>
      </div>
    </>
  );
}