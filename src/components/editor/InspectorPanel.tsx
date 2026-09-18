"use client";

// RIGHT sidebar — the Properties Inspector.
// Edits apply immediately; history commits once per interaction burst.

import { useState, useEffect } from "react";
import type { AnimationName, GameObject, ObjectType } from "@/lib/types";
import { useEditor } from "@/stores/editor";
import { uid } from "@/lib/id";

const TYPE_COLORS: Record<ObjectType, string> = {
  player: "#22d3ee",
  enemy: "#fb7185",
  platform: "#8a93b2",
  coin: "#fbbf24",
  text: "#a78bfa",
  button: "#7c5cff",
  shape: "#34d399",
};

function NumField({
  label,
  value,
  onChange,
  min = -10000,
  max = 10000,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label className="block">
      <span className="label block mb-1">{label}</span>
      <input
        className="input !py-1.5 !px-2.5 text-sm"
        type="number"
        value={Number.isFinite(value) ? Math.round(value * 10) / 10 : 0}
        min={min}
        max={max}
        onFocus={() => useEditor.getState().pushHistory()}
        onChange={(e) => {
          const n = parseFloat(e.target.value);
          if (!Number.isNaN(n)) onChange(n);
        }}
      />
    </label>
  );
}

export default function InspectorPanel() {
  const doc = useEditor((s) => s.doc);
  const selection = useEditor((s) => s.selection);
  const [section, setSection] = useState<"transform" | "appearance" | "physics">("transform");

  // "Paint a sprite" opens the Appearance section so the new sprite can be
  // colored immediately.
  useEffect(() => {
    const focusAppearance = () => setSection("appearance");
    window.addEventListener("bp:focus-inspector-appearance", focusAppearance);
    return () => window.removeEventListener("bp:focus-inspector-appearance", focusAppearance);
  }, []);

  const objects = (doc?.objects ?? []).filter((o) => selection.includes(o.id));
  const obj = objects[0];

  if (!obj)
    return (
      <aside className="border-l border-[var(--editor-border)] bg-[var(--editor-bg-elevated)] p-4 overflow-y-auto">
        <h2 className="label mb-3">Properties</h2>
        <div className="rounded-xl border border-dashed border-[var(--editor-border)] p-6 text-center">
          <div className="text-3xl mb-2">👆</div>
          <p className="text-xs text-[var(--editor-text-secondary)] leading-relaxed">
            Select an object on the stage to edit its position, style and physics.
          </p>
        </div>
        {doc && (
          <div className="mt-4 rounded-xl border border-[var(--editor-border)] p-3.5 space-y-2.5">
            <span className="label">Stage</span>
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--editor-text-secondary)]">Background</span>
              <input
                type="color"
                className="w-8 h-8 cursor-pointer"
                value={doc.stage.background}
                onChange={(e) =>
                  useEditor.getState().mutate((d) => {
                    d.stage.background = e.target.value;
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--editor-text-secondary)]">Grid</span>
              <input
                type="checkbox"
                checked={doc.settings.grid}
                onChange={(e) =>
                  useEditor.getState().mutate((d) => {
                    d.settings.grid = e.target.checked;
                  })
                }
              />
            </div>
          </div>
        )}
      </aside>
    );

  const patch = (fn: (o: GameObject) => void, history = true) =>
    useEditor.getState().updateObjects(selection, fn, history);

  return (
    <aside className="border-l border-[var(--editor-border)] bg-[var(--editor-bg-elevated)] overflow-y-auto min-h-0 flex flex-col">
      {/* header */}
      <div className="p-4 pb-0 sticky top-0 bg-[var(--editor-bg-elevated)] z-10">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: TYPE_COLORS[obj.type] }} />
          <input
            className="bg-transparent font-extrabold text-[15px] outline-none w-full focus:bg-[var(--editor-bg-subtle)] rounded px-1 -ml-1"
            value={obj.name}
            onFocus={() => useEditor.getState().pushHistory()}
            onChange={(e) => patch((o) => void (o.name = e.target.value), false)}
          />
          {selection.length > 1 && <span className="chip shrink-0">{selection.length} selected</span>}
        </div>
        <div className="flex gap-1 mb-3">
          {(["transform", "appearance", "physics"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSection(s)}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold capitalize transition ${
                section === s ? "bg-[var(--editor-accent-soft)] text-[var(--editor-text-primary)] border border-[var(--editor-accent)]" : "text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)]"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 pt-2 space-y-4">
        {/* ── TRANSFORM ── */}
        {section === "transform" && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <NumField label="X" value={obj.x} onChange={(n) => patch((o) => void (o.x = n))} />
              <NumField label="Y" value={obj.y} onChange={(n) => patch((o) => void (o.y = n))} />
              <NumField label="Width" value={obj.width} onChange={(n) => patch((o) => void (o.width = Math.max(8, n)))} min={8} />
              <NumField label="Height" value={obj.height} onChange={(n) => patch((o) => void (o.height = Math.max(8, n)))} min={8} />
            </div>
            <NumField label="Rotation °" value={obj.rotation} onChange={(n) => patch((o) => void (o.rotation = ((n % 360) + 360) % 360))} min={-359} max={359} />

            {/* layers */}
            <div>
              <span className="label block mb-1.5">Layers</span>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    ["front", "⤒ Front"],
                    ["forward", "↑ Fwd"],
                    ["backward", "↓ Back"],
                    ["back", "⤓ Bottom"],
                  ] as const
                ).map(([op, label]) => (
                  <button
                    key={op}
                    className="btn btn-ghost btn-sm !px-1 !text-[10px]"
                    onClick={() => useEditor.getState().reorderLayer(obj.id, op)}
                    disabled={selection.length > 1}
                    title={`Move ${obj.name} to ${op}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-sm rounded-xl border border-[var(--editor-border)] px-3.5 py-2.5">
              <span>👁 Visible</span>
              <input type="checkbox" checked={!obj.hidden} onChange={(e) => patch((o) => void (o.hidden = !e.target.checked))} />
            </div>
            <div className="flex items-center justify-between text-sm rounded-xl border border-[var(--editor-border)] px-3.5 py-2.5">
              <span>🔒 Locked</span>
              <input type="checkbox" checked={!!obj.locked} onChange={(e) => patch((o) => void (o.locked = e.target.checked))} />
            </div>
          </>
        )}

        {/* ── APPEARANCE ── */}
        {section === "appearance" && (
          <>
            {(obj.type === "text" || obj.type === "button") && (
              <>
                <div>
                  <span className="label block mb-1">Text</span>
                  <input
                    className="input"
                    value={obj.style.text}
                    onFocus={() => useEditor.getState().pushHistory()}
                    onChange={(e) => patch((o) => void (o.style.text = e.target.value), false)}
                  />
                </div>
                <div className="flex gap-3">
                  <label className="flex-1">
                    <span className="label block mb-1">Font size</span>
                    <input
                      type="range"
                      className="w-full"
                      min={10}
                      max={96}
                      value={obj.style.fontSize}
                      onPointerDown={() => useEditor.getState().pushHistory()}
                      onChange={(e) => patch((o) => void (o.style.fontSize = +e.target.value), false)}
                    />
                  </label>
                  <label>
                    <span className="label block mb-1">Color</span>
                    <input type="color" className="w-9 h-9 cursor-pointer" value={obj.style.textColor} onChange={(e) => patch((o) => void (o.style.textColor = e.target.value))} />
                  </label>
                </div>
              </>
            )}

            <div className="flex gap-3 items-end">
              <label className="flex-1">
                <span className="label block mb-1">Fill</span>
                <input type="color" className="w-full h-9 cursor-pointer" value={obj.style.fill === "transparent" ? "#000000" : obj.style.fill} onChange={(e) => patch((o) => void (o.style.fill = e.target.value))} />
              </label>
              <button
                className={`btn btn-sm mb-0.5 ${obj.style.fill === "transparent" ? "btn-primary" : "btn-ghost"}`}
                onClick={() => patch((o) => void (o.style.fill = o.style.fill === "transparent" ? "#34d399" : "transparent"))}
                title="Toggle transparent fill"
              >
                None
              </button>
            </div>

            <label className="block">
              <span className="label block mb-1">Corner radius · {obj.style.radius}px</span>
              <input
                type="range"
                className="w-full"
                min={0}
                max={999}
                value={Math.min(obj.style.radius, 999)}
                onPointerDown={() => useEditor.getState().pushHistory()}
                onChange={(e) => patch((o) => void (o.style.radius = Math.min(+e.target.value, Math.floor(Math.max(o.width, o.height) / 2))), false)}
              />
            </label>

            <label className="block">
              <span className="label block mb-1">Opacity · {Math.round(obj.style.opacity * 100)}%</span>
              <input
                type="range"
                className="w-full"
                min={5}
                max={100}
                value={Math.round(obj.style.opacity * 100)}
                onPointerDown={() => useEditor.getState().pushHistory()}
                onChange={(e) => patch((o) => void (o.style.opacity = +e.target.value / 100), false)}
              />
            </label>

            <div className="flex items-end gap-3">
              <label className="flex-1">
                <span className="label block mb-1">Border width</span>
                <input
                  type="range"
                  className="w-full"
                  min={0}
                  max={20}
                  value={obj.style.borderWidth}
                  onPointerDown={() => useEditor.getState().pushHistory()}
                  onChange={(e) => patch((o) => void (o.style.borderWidth = +e.target.value), false)}
                />
              </label>
              <label>
                <span className="label block mb-1">Border color</span>
                <input type="color" className="w-9 h-9 cursor-pointer" value={obj.style.borderColor} onChange={(e) => patch((o) => void (o.style.borderColor = e.target.value))} />
              </label>
            </div>

            <div className="flex items-center justify-between text-sm rounded-xl border border-[var(--editor-border)] px-3.5 py-2.5">
              <span>🌫 Drop shadow</span>
              <input type="checkbox" checked={obj.style.shadow} onChange={(e) => patch((o) => void (o.style.shadow = e.target.checked))} />
            </div>

            {obj.type !== "text" && obj.type !== "button" && (
              <div className="rounded-xl border border-[var(--editor-border)] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="label">Costumes</span>
                  <button
                    className="btn btn-ghost btn-sm !px-2 !py-1 !text-[10px]"
                    onClick={() => {
                      useEditor.getState().pushHistory();
                      patch((o) => {
                        const list = o.costumes ?? (o.costumes = []);
                        list.push({
                          id: uid("c"),
                          name: `Costume ${list.length + 2}`,
                          fill: o.style.fill,
                          radius: o.style.radius,
                          borderWidth: o.style.borderWidth,
                          borderColor: o.style.borderColor,
                        });
                      }, false);
                    }}
                  >
                    + Add costume
                  </button>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-[var(--editor-border)] px-2.5 py-2 bg-[var(--editor-bg-subtle)]">
                  <span
                    className="w-6 h-6 shrink-0 rounded-full border border-[var(--editor-border)]"
                    style={{
                      background: obj.style.fill === "transparent" ? "transparent" : obj.style.fill,
                      borderRadius: Math.min(obj.style.radius, 12),
                      opacity: obj.style.opacity,
                    }}
                  />
                  <span className="text-xs font-bold text-[var(--editor-text-primary)] flex-1 truncate">Costume 1</span>
                  <span className="chip !py-0.5 !px-1.5 !text-[9px]">current</span>
                </div>

                {(obj.costumes ?? []).map((c) => (
                  <div key={c.id} className="flex items-center gap-2 rounded-lg border border-[var(--editor-border)] px-2.5 py-1.5">
                    <button
                      type="button"
                      title={`Switch to ${c.name}`}
                      className="w-6 h-6 shrink-0 rounded-full cursor-pointer border border-[var(--editor-border)]"
                      style={{ background: c.fill, borderRadius: Math.min(c.radius, 12) }}
                      onClick={() => {
                        useEditor.getState().pushHistory();
                        patch((o) => {
                          o.style.fill = c.fill;
                          o.style.radius = c.radius;
                          o.style.borderWidth = c.borderWidth;
                          o.style.borderColor = c.borderColor;
                        }, false);
                      }}
                    />
                    <input
                      className="input !py-0.5 !px-1.5 text-xs flex-1 min-w-0"
                      value={c.name}
                      onFocus={() => useEditor.getState().pushHistory()}
                      onChange={(e) =>
                        patch((o) => {
                          const t = o.costumes?.find((x) => x.id === c.id);
                          if (t) t.name = e.target.value;
                        }, false)
                      }
                    />
                    <input
                      type="color"
                      className="w-5 h-5 shrink-0 cursor-pointer bg-transparent border-0 p-0"
                      value={c.fill}
                      title={`Change ${c.name} color`}
                      onChange={(e) =>
                        patch((o) => {
                          const t = o.costumes?.find((x) => x.id === c.id);
                          if (t) t.fill = e.target.value;
                        })
                      }
                    />
                    <button
                      className="w-6 h-6 shrink-0 flex items-center justify-center rounded-md text-[11px] text-[var(--editor-danger)] hover:bg-[var(--editor-danger-soft)]"
                      title={`Delete ${c.name}`}
                      onClick={() => {
                        patch((o) => {
                          const rest = (o.costumes ?? []).filter((x) => x.id !== c.id);
                          if (rest.length) o.costumes = rest;
                          else delete o.costumes;
                        });
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <p className="text-[11px] text-[var(--editor-text-secondary)] leading-snug">
                  Use the <strong>Next costume</strong> block in your code to cycle through these.
                </p>
              </div>
            )}

            <div>
              <span className="label block mb-1.5">Animation</span>
              <select
                className="input"
                value={obj.style.animation}
                onChange={(e) => patch((o) => void (o.style.animation = e.target.value as AnimationName))}
              >
                <option value="none">None</option>
                <option value="pulse">Pulse</option>
                <option value="spin">Spin</option>
                <option value="float">Float</option>
                <option value="blink">Blink</option>
              </select>
            </div>
          </>
        )}

        {/* ── PHYSICS ── */}
        {section === "physics" && (
          <>
            <div className="flex items-center justify-between text-sm rounded-xl border border-[var(--editor-border)] px-3.5 py-2.5">
              <span>🌍 Gravity <span className="text-[var(--editor-text-secondary)] text-xs">(fall down)</span></span>
              <input type="checkbox" checked={obj.physics.gravity} onChange={(e) => patch((o) => void (o.physics.gravity = e.target.checked))} />
            </div>
            <div className="flex items-center justify-between text-sm rounded-xl border border-[var(--editor-border)] px-3.5 py-2.5">
              <span>🧱 Solid <span className="text-[var(--editor-text-secondary)] text-xs">(others stand on it)</span></span>
              <input type="checkbox" checked={obj.physics.solid} onChange={(e) => patch((o) => void (o.physics.solid = e.target.checked))} />
            </div>
            <label className="block">
              <span className="label block mb-1">Move speed · {obj.physics.speed}px/s</span>
              <input
                type="range"
                className="w-full"
                min={0}
                max={600}
                step={10}
                value={obj.physics.speed}
                onPointerDown={() => useEditor.getState().pushHistory()}
                onChange={(e) => patch((o) => void (o.physics.speed = +e.target.value), false)}
              />
            </label>
            <label className="block">
              <span className="label block mb-1">Jump power · {obj.physics.jumpPower}</span>
              <input
                type="range"
                className="w-full"
                min={0}
                max={1200}
                step={20}
                value={obj.physics.jumpPower}
                onPointerDown={() => useEditor.getState().pushHistory()}
                onChange={(e) => patch((o) => void (o.physics.jumpPower = +e.target.value), false)}
              />
            </label>

            {/* events shortcut */}
            <div className="pt-2 border-t border-[var(--editor-border)]">
              <span className="label block mb-1.5">Events & logic</span>
              <p className="text-xs text-[var(--editor-text-secondary)] leading-relaxed mb-2.5">
                {obj.logic.filter((r) => r.enabled && r.actions.length).length} rule
                {obj.logic.filter((r) => r.enabled && r.actions.length).length === 1 ? "" : "s"} attached — manage in the Logic tab below the stage.
              </p>
              <button
                className="btn btn-ghost btn-sm w-full"
                onClick={() => window.dispatchEvent(new CustomEvent("bp:focus-logic"))}
              >
                ⚡ Open Logic builder
              </button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
