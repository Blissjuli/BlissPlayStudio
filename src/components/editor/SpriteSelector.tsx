"use client";

// MIDDLE-RIGHT column — Scratch-style "sprites + backdrop" selector under the stage.
// One consolidated sprite grid (the bottom strip was removed), a single
// backdrop thumbnail button (opens a picker), and the Paint/Upload/Surprise/
// Library add-sprite affordances. Styled with the app's semantic tokens.

import { useEffect, useRef, useState } from "react";
import { useEditor } from "@/stores/editor";
import { scaleOf } from "@/lib/defaults";
import type { ObjectType } from "@/lib/types";

const TYPE_ICONS: Record<ObjectType, string> = {
  player: "🐱",
  enemy: "👻",
  platform: "🧱",
  coin: "🪙",
  text: "💬",
  button: "🔘",
  shape: "⭐",
};

const TYPE_COLORS: Record<ObjectType, string> = {
  player: "#22d3ee",
  enemy: "#fb7185",
  platform: "#8a93b2",
  coin: "#fbbf24",
  text: "#a78bfa",
  button: "#6366f1",
  shape: "#34d399",
};

const ADD_TYPES: ObjectType[] = ["player", "enemy", "platform", "coin", "text", "button", "shape"];

const BACKDROP_PRESETS: { name: string; color: string }[] = [
  { name: "Navy", color: "#101426" },
  { name: "Midnight", color: "#11101c" },
  { name: "Forest", color: "#10301c" },
  { name: "Sky", color: "#7ec8e3" },
  { name: "Sand", color: "#e8d9a0" },
  { name: "Crimson", color: "#3a1010" },
];

export default function SpriteSelector() {
  const doc = useEditor((s) => s.doc);
  const selection = useEditor((s) => s.selection);
  const activeLogicObject = useEditor((s) => s.activeLogicObject);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [backdropOpen, setBackdropOpen] = useState(false);
  const [spriteMenu, setSpriteMenu] = useState<{ x: number; y: number; id: string } | null>(null);

  useEffect(() => {
    if (!spriteMenu) return;
    const close = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      if (!el.closest?.(".sprite-ctx-menu")) setSpriteMenu(null);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [spriteMenu]);

  if (!doc) return null;

  const staged = activeLogicObject ?? selection[0] ?? null;

  const addObject = (type: ObjectType) => {
    const cx = doc.stage.width / 2 - 40 + Math.random() * 80;
    const cy = doc.stage.height / 2 - 40 + Math.random() * 80;
    const id = useEditor.getState().addObject(type, Math.round(cx / 10) * 10, Math.round(cy / 10) * 10);
    if (id) {
      useEditor.getState().select([id]);
      useEditor.setState({ activeLogicObject: id });
    }
  };

  // Scratch's four "add a sprite" affordances.
  const PASTELS = ["#f472b6", "#22d3ee", "#a3e635", "#fb7185", "#fbbf24", "#34d399", "#a78bfa", "#f97316"];

  const addSprite = (type: ObjectType, fill?: string) => {
    const cx = doc.stage.width / 2 - 40 + Math.random() * 80;
    const cy = doc.stage.height / 2 - 40 + Math.random() * 80;
    const id = useEditor.getState().addObject(type, Math.round(cx / 10) * 10, Math.round(cy / 10) * 10);
    if (!id) return;
    if (fill) {
      useEditor.getState().mutate((d) => {
        const o = d.objects.find((x) => x.id === id);
        if (o) {
          o.style.fill = fill;
          o.style.radius = 0;
        }
      });
    }
    useEditor.getState().select([id]);
    useEditor.setState({ activeLogicObject: id });
  };

  // Paint new → a fresh shape already focused on the Appearance tab,
  // so the kid's very next action is picking its color.
  const paintNew = () => {
    addSprite("shape");
    window.dispatchEvent(new CustomEvent("bp:focus-inspector-appearance"));
  };

  // Upload → an image dropped from disk becomes the sprite's fill (a
  // data-URL, so it keeps working in the exported game with no server).
  const onUploadFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result ?? "");
      if (url) addSprite("shape", url);
    };
    reader.readAsDataURL(file);
    setLibraryOpen(false);
  };

  // Surprise → random type with a random pastel paint job.
  const surprise = () => {
    const types: ObjectType[] = ["player", "enemy", "coin", "shape", "button"];
    const fill = PASTELS[Math.floor(Math.random() * PASTELS.length)];
    addSprite(types[Math.floor(Math.random() * types.length)], fill);
  };

  const setStageColor = (color: string) =>
    useEditor.getState().mutate((d) => {
      d.stage.background = color;
    });

  const setBackdropIndex = (i: number) =>
    useEditor.getState().mutate((d) => {
      d.decorations = d.decorations ?? { backdrops: [], currentBackdropIndex: 0 };
      d.decorations.currentBackdropIndex = i;
    });

  // Scratch's four "add a sprite" affordances — reusable row (also shown
  // inside the empty-state card so there's always something to click).
  const renderAddRow = () => (
    <div className="grid grid-cols-4 gap-1.5">
      <button
        onClick={paintNew}
        title="Paint a new sprite"
        className="group rounded-lg border border-[var(--editor-border)] bg-[var(--editor-bg-subtle)] hover:border-[var(--editor-accent)] hover:bg-[var(--editor-accent-soft)] transition-all flex flex-col items-center gap-0.5 py-1.5"
      >
        <span className="text-base leading-none">🎨</span>
        <span className="text-[8px] font-semibold uppercase tracking-wide text-[var(--editor-text-secondary)] group-hover:text-[var(--editor-accent-text)]">
          Paint
        </span>
      </button>
      <button
        onClick={() => fileRef.current?.click()}
        title="Upload a picture from your computer"
        className="group rounded-lg border border-[var(--editor-border)] bg-[var(--editor-bg-subtle)] hover:border-[var(--editor-accent)] hover:bg-[var(--editor-accent-soft)] transition-all flex flex-col items-center gap-0.5 py-1.5"
      >
        <span className="text-base leading-none">🖼</span>
        <span className="text-[8px] font-semibold uppercase tracking-wide text-[var(--editor-text-secondary)] group-hover:text-[var(--editor-accent-text)]">
          Upload
        </span>
      </button>
      <button
        onClick={surprise}
        title="Surprise me with a random sprite"
        className="group rounded-lg border border-[var(--editor-border)] bg-[var(--editor-bg-subtle)] hover:border-[var(--editor-accent)] hover:bg-[var(--editor-accent-soft)] transition-all flex flex-col items-center gap-0.5 py-1.5"
      >
        <span className="text-base leading-none">🎲</span>
        <span className="text-[8px] font-semibold uppercase tracking-wide text-[var(--editor-text-secondary)] group-hover:text-[var(--editor-accent-text)]">
          Surprise
        </span>
      </button>
      <button
        onClick={() => setLibraryOpen((o) => !o)}
        title="Choose a sprite from the library"
        className={`group rounded-lg border transition-all flex flex-col items-center gap-0.5 py-1.5 ${
          libraryOpen
            ? "border-[var(--editor-accent)] bg-[var(--editor-accent-soft)]"
            : "border-[var(--editor-border)] bg-[var(--editor-bg-subtle)] hover:border-[var(--editor-accent)] hover:bg-[var(--editor-accent-soft)]"
        }`}
      >
        <span className="text-base leading-none">📚</span>
        <span className="text-[8px] font-semibold uppercase tracking-wide text-[var(--editor-text-secondary)] group-hover:text-[var(--editor-accent-text)]">
          Library
        </span>
      </button>
    </div>
  );

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[var(--editor-bg-elevated)] border-t border-[var(--editor-border)]">
      {/* sprites section */}
      <div className="px-3 py-2 flex flex-col">
        <div className="flex items-center gap-2 mb-2">
          <span className="label">Sprites</span>
        </div>

        {/* thumbnail GRID with selection ring + inline rename */}
        {doc.objects.length > 0 && (
          <div ref={scrollRef} className="grid grid-cols-3 gap-2 pb-1">
            {doc.objects.map((obj) => {
              const isSelected = selection.includes(obj.id);
              const isStaged = staged === obj.id;
              const isRenaming = renamingId === obj.id;
              const sc = scaleOf(obj) / 100;
              return (
                <button
                  key={obj.id}
                  className={`relative flex flex-col items-center gap-1 rounded-lg border-2 px-1.5 pt-1.5 pb-1 cursor-pointer select-none transition-all duration-150 ${
                    isSelected
                      ? "border-[var(--editor-accent)] bg-[var(--editor-accent-soft)] shadow-[0_0_0_3px_var(--editor-accent-soft)]"
                      : "border-[var(--editor-border)] bg-[var(--editor-bg-elevated)] hover:bg-[var(--editor-bg-subtle)]"
                  }`}
                  onClick={() => {
                    useEditor.getState().select([obj.id]);
                    useEditor.setState({ activeLogicObject: obj.id });
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setSpriteMenu({ x: e.clientX, y: e.clientY, id: obj.id });
                  }}
                  onDoubleClick={() => setRenamingId(obj.id)}
                  title={`${obj.name} — double-click to rename`}
                >
                  <div
                    className="w-9 h-9 rounded-md flex items-center justify-center text-base shrink-0"
                    style={{
                      background: obj.style.fill === "transparent" ? "rgba(255,255,255,0.05)" : obj.style.fill,
                      border: obj.style.borderWidth > 0 ? `${Math.min(obj.style.borderWidth, 1.5)}px solid ${obj.style.borderColor}` : undefined,
                      transform: `rotate(${obj.rotation}deg) scale(${sc})`,
                      opacity: obj.hidden ? 0.35 : 1,
                    }}
                  >
                    {obj.type === "text" || obj.type === "button" ? (
                      <span style={{ color: obj.style.textColor, fontSize: "9px", fontWeight: 700 }}>
                        {obj.style.text?.slice(0, 2) || TYPE_ICONS[obj.type]}
                      </span>
                    ) : (
                      TYPE_ICONS[obj.type]
                    )}
                  </div>
                  {isRenaming ? (
                    <input
                      className="w-full text-[10px] text-center bg-transparent border-b border-[var(--editor-accent)] outline-none text-[var(--editor-text-primary)]"
                      defaultValue={obj.name}
                      autoFocus
                      onBlur={(e) => {
                        useEditor.getState().mutate((d) => {
                          const o = d.objects.find((x) => x.id === obj.id);
                          if (o) o.name = e.target.value || obj.name;
                        });
                        setRenamingId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") (e.currentTarget as HTMLInputElement).blur();
                      }}
                    />
                  ) : (
                    <span className="w-full text-[10px] font-semibold text-[var(--editor-text-primary)] truncate">
                      {obj.name}
                    </span>
                  )}
                  {isStaged && (
                    <span
                      className="absolute top-1 right-1 w-2 h-2 rounded-full"
                      style={{ background: TYPE_COLORS[obj.type] }}
                      title="Editing code for this sprite"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {doc.objects.length === 0 && (
          <div className="rounded-lg border border-dashed border-[var(--editor-border)] p-3 text-center">
            <div className="text-2xl mb-1 opacity-50">🐱</div>
            <p className="text-[10px] text-[var(--editor-text-secondary)] opacity-80 mb-2">No sprites yet — add one:</p>
            {renderAddRow()}
          </div>
        )}

        {/* right-click sprite menu — duplicate / delete (Scratch-parity polish) */}
        {spriteMenu && (
          <div
            className="sprite-ctx-menu fixed z-50 w-40 rounded-lg border border-[var(--editor-border)] bg-[var(--editor-bg-elevated)] shadow-xl py-1 pop-in"
            style={{ left: Math.min(spriteMenu.x, window.innerWidth - 168), top: Math.min(spriteMenu.y, window.innerHeight - 88) }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="w-full px-3 py-1.5 text-left text-[12px] hover:bg-[var(--editor-bg-subtle)] text-[var(--editor-text-primary)]"
              onClick={() => {
                useEditor.getState().select([spriteMenu.id]);
                useEditor.getState().duplicateSelection();
                setSpriteMenu(null);
              }}
            >
              🔁 Duplicate sprite
            </button>
            <button
              className="w-full px-3 py-1.5 text-left text-[12px] hover:bg-[var(--editor-bg-subtle)] text-red-400"
              onClick={() => {
                useEditor.getState().select([spriteMenu.id]);
                useEditor.getState().deleteSelection();
                setSpriteMenu(null);
              }}
            >
              🗑 Delete sprite
            </button>
          </div>
        )}

        {/* sprite library — reveals the full type grid */}
        {libraryOpen && (
          <div className="mt-1.5 grid grid-cols-4 gap-1.5 pb-1">
            {ADD_TYPES.map((t) => (
              <button
                key={t}
                onClick={() => {
                  addObject(t);
                  setLibraryOpen(false);
                }}
                title={`Add a ${t} sprite`}
                className="group relative rounded-lg border border-[var(--editor-border)] bg-[var(--editor-bg-subtle)] hover:border-[var(--editor-accent)] hover:bg-[var(--editor-accent-soft)] transition-all flex flex-col items-center gap-0.5 py-1.5"
              >
                <span className="text-base leading-none">{TYPE_ICONS[t]}</span>
                <span className="text-[8px] font-semibold uppercase tracking-wide text-[var(--editor-text-secondary)] group-hover:text-[var(--editor-accent-text)] capitalize">
                  {t}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* ADD-SPRITE affordances — Scratch's Paint / Upload / Surprise / Library (persistent once sprites exist) */}
        {doc.objects.length > 0 && (
          <div className="shrink-0 pt-2">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="label">Add a sprite</span>
              <span className="flex-1 h-px bg-[var(--editor-border)]" />
            </div>
            {renderAddRow()}
          </div>
        )}

        {/* backdrop strip (Scratch-style) + add affordance */}
        <div className="relative shrink-0 mt-1.5 flex items-center gap-1.5">
          <div className="flex gap-1.5 overflow-x-auto flex-1 min-w-0 py-0.5">
            {(doc.decorations?.backdrops ?? []).map((b, i) => {
              const activeIdx = doc.decorations?.currentBackdropIndex ?? 0;
              const isActive = i === activeIdx;
              return (
                <button
                  key={b.id + i}
                  title={b.name}
                  onClick={() => setBackdropIndex(i)}
                  className={`w-10 h-7 shrink-0 rounded-sm border transition-all ${
                    isActive
                      ? "border-[var(--editor-accent)] ring-2 ring-[var(--editor-accent-soft)]"
                      : "border-[var(--editor-border)] hover:border-[var(--editor-accent)]"
                  }`}
                  style={{
                    backgroundImage: b.url ? `url("${b.url}")` : undefined,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    backgroundColor: b.url ? "transparent" : b.fill,
                  }}
                />
              );
            })}
            {!(doc.decorations?.backdrops?.length) && (
              <span className="text-[9px] font-semibold uppercase tracking-wide text-[var(--editor-text-secondary)] self-center">
                Backdrop
              </span>
            )}
          </div>
          <button
            onClick={() => setBackdropOpen((o) => !o)}
            title="Choose / add a backdrop"
            className={`flex items-center gap-1 rounded-md border px-1.5 py-1 transition-all ${
              backdropOpen
                ? "border-[var(--editor-accent)] bg-[var(--editor-accent-soft)]"
                : "border-[var(--editor-border)] bg-[var(--editor-bg-subtle)] hover:border-[var(--editor-accent)]"
            }`}
          >
            <span className="text-[11px] font-bold leading-none text-[var(--editor-text-secondary)]">+</span>
            <span className="text-[9px] font-semibold uppercase tracking-wide text-[var(--editor-text-secondary)]">
              Backdrop
            </span>
          </button>

          {backdropOpen && (
            <div className="absolute bottom-full right-0 mb-1 z-30 w-60 rounded-lg border border-[var(--editor-border)] bg-[var(--editor-bg-elevated)] shadow-xl p-2.5 pop-in">
              <span className="label block mb-1.5">Backdrops</span>
              <div className="grid grid-cols-3 gap-1.5">
                {BACKDROP_PRESETS.map((b) => {
                  const isActive = doc.stage.background.toUpperCase() === b.color.toUpperCase();
                  return (
                    <button
                      key={b.color}
                      onClick={() => {
                        setStageColor(b.color);
                        setBackdropOpen(false);
                      }}
                      title={b.name}
                      className={`h-9 rounded-md border transition-all ${
                        isActive ? "border-[var(--editor-accent)] ring-2 ring-[var(--editor-accent-soft)]" : "border-[var(--editor-border)] hover:border-[var(--editor-border-strong)]"
                      }`}
                      style={{ background: b.color }}
                    />
                  );
                })}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <input
                  type="color"
                  className="w-8 h-7 cursor-pointer rounded"
                  value={doc.stage.background}
                  onChange={(e) => setStageColor(e.target.value)}
                  title="Custom backdrop color"
                />
                <span className="text-[10px] text-[var(--editor-text-secondary)]">custom color</span>
              </div>
              <button
                className="mt-2 w-full rounded-md px-2 py-1.5 text-[11px] font-semibold bg-[var(--editor-bg-subtle)] border border-[var(--editor-border)] text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)]"
                onClick={() => {
                  setBackdropOpen(false);
                  window.dispatchEvent(new CustomEvent("bp:open-costumes", { detail: { mode: "backdrops" } }));
                }}
              >
                ✨ AI / upload / library…
              </button>
            </div>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          aria-label="Upload a sprite image"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            onUploadFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}