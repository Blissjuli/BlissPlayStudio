"use client";

// RIGHT sidebar — the Properties Inspector.
// Edits apply immediately; history commits once per interaction burst.

import { useState } from "react";
import type { AnimationName, GameObject, ObjectType } from "@/lib/types";
import { useEditor } from "@/stores/editor";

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

  const objects = (doc?.objects ?? []).filter((o) => selection.includes(o.id));
  const obj = objects[0];

  if (!obj)
    return (
      <aside className="border-l border-line bg-panel/60 p-4 overflow-y-auto">
        <h2 className="label mb-3">Properties</h2>
        <div className="rounded-xl border border-dashed border-line p-6 text-center">
          <div className="text-3xl mb-2">👆</div>
          <p className="text-xs text-fog leading-relaxed">
            Select an object on the stage to edit its position, style and physics.
          </p>
        </div>
        {doc && (
          <div className="mt-4 rounded-xl border border-line p-3.5 space-y-2.5">
            <span className="label">Stage</span>
            <div className="flex items-center justify-between text-sm">
              <span className="text-fog">Background</span>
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
              <span className="text-fog">Grid</span>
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
    <aside className="border-l border-line bg-panel/60 overflow-y-auto min-h-0 flex flex-col">
      {/* header */}
      <div className="p-4 pb-0 sticky top-0 bg-panel z-10">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: TYPE_COLORS[obj.type] }} />
          <input
            className="bg-transparent font-extrabold text-[15px] outline-none w-full focus:bg-white/6 rounded px-1 -ml-1"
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
                section === s ? "bg-accent/20 text-snow border border-accent/40" : "text-fog hover:text-snow"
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

            <div className="flex items-center justify-between text-sm rounded-xl border border-line px-3.5 py-2.5">
              <span>👁 Visible</span>
              <input type="checkbox" checked={!obj.hidden} onChange={(e) => patch((o) => void (o.hidden = !e.target.checked))} />
            </div>
            <div className="flex items-center justify-between text-sm rounded-xl border border-line px-3.5 py-2.5">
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

            <div className="flex items-center justify-between text-sm rounded-xl border border-line px-3.5 py-2.5">
              <span>🌫 Drop shadow</span>
              <input type="checkbox" checked={obj.style.shadow} onChange={(e) => patch((o) => void (o.style.shadow = e.target.checked))} />
            </div>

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
            <div className="flex items-center justify-between text-sm rounded-xl border border-line px-3.5 py-2.5">
              <span>🌍 Gravity <span className="text-fog text-xs">(fall down)</span></span>
              <input type="checkbox" checked={obj.physics.gravity} onChange={(e) => patch((o) => void (o.physics.gravity = e.target.checked))} />
            </div>
            <div className="flex items-center justify-between text-sm rounded-xl border border-line px-3.5 py-2.5">
              <span>🧱 Solid <span className="text-fog text-xs">(others stand on it)</span></span>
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
            <div className="pt-2 border-t border-line">
              <span className="label block mb-1.5">Events & logic</span>
              <p className="text-xs text-fog leading-relaxed mb-2.5">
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
