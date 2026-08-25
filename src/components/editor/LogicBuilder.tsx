"use client";

// BOTTOM dock · Logic tab — the visual JavaScript builder.
// WHEN [event] → DO [actions] — with If / Repeat nesting.

import { useEffect, useState } from "react";
import { uid } from "@/lib/id";
import { useEditor } from "@/stores/editor";
import type {
  ActionDef,
  Cond,
  EventDef,
  KeyName,
  LogicRule,
  ObjectType,
  SoundName,
} from "@/lib/types";

const KEY_OPTIONS: KeyName[] = ["left", "right", "up", "down", "space"];
const OBJ_TYPES: ObjectType[] = ["player", "enemy", "platform", "coin", "text", "button", "shape"];

const ACTION_LABELS: Record<ActionDef["type"], string> = {
  move: "Move",
  jump: "Jump",
  changeScore: "Change score",
  changeHealth: "Change health",
  destroySelf: "Destroy self",
  destroyType: "Destroy type",
  spawn: "Spawn",
  showMessage: "Show message",
  win: "Level complete",
  gameOver: "Game over",
  restart: "Restart game",
  playSound: "Play sound",
  if: "If…",
  repeat: "Repeat…",
};

function Select({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Array<{ v: string; l: string }>;
}) {
  return (
    <select className="input !py-1 !px-2 !text-xs max-w-36" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.v} value={o.v}>
          {o.l}
        </option>
      ))}
    </select>
  );
}

function Num({
  value,
  onChange,
  step = 1,
  min = -9999,
  max = 9999,
}: {
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  max?: number;
}) {
  return (
    <input
      className="input !py-1 !px-2 !text-xs !w-20"
      type="number"
      value={value}
      step={step}
      min={min}
      max={max}
      onFocus={() => useEditor.getState().pushHistory()}
      onChange={(e) => {
        const n = parseFloat(e.target.value);
        if (!Number.isNaN(n)) onChange(Math.min(max, Math.max(min, n)));
      }}
    />
  );
}

// ── action editor (recursive for if / repeat) ────────────────

function ActionEditor({
  objId,
  ruleId,
  path,
  action,
  onRemove,
  depth = 0,
}: {
  objId: string;
  ruleId: string;
  path: number[];
  action: ActionDef;
  onRemove: () => void;
  depth?: number;
}) {
  const update = (fn: (a: ActionDef) => void, history = true) =>
    useEditor.getState().mutate(
      (d) => {
        const o = d.objects.find((x) => x.id === objId);
        const r = o?.logic.find((x) => x.id === ruleId);
        if (!r) return;
        let list = r.actions;
        for (let i = 0; i < path.length - 1; i++) {
          const a = list[path[i]];
          if (a.type === "if" || a.type === "repeat") list = a.actions;
        }
        const target = list[path[path.length - 1]];
        if (target) fn(target);
      },
      { history }
    );

  return (
    <div
      className="rounded-lg border border-line bg-white/4 px-2.5 py-2 flex flex-wrap items-center gap-2"
      style={{ marginLeft: depth * 18 }}
    >
      <span className="text-[11px] font-black text-cyan shrink-0">DO</span>

      <Select
        value={action.type}
        onChange={(v) =>
          update((a) => {
            const t = v as ActionDef["type"];
            if (t === "move") Object.assign(a, { type: t, dir: "right", px: 100 });
            else if (t === "jump") Object.assign(a, { type: t, power: 520 });
            else if (t === "changeScore") Object.assign(a, { type: t, delta: 1 });
            else if (t === "changeHealth") Object.assign(a, { type: t, delta: -1 });
            else if (t === "destroyType") Object.assign(a, { type: t, target: "coin" });
            else if (t === "spawn") Object.assign(a, { type: t, objectType: "enemy" });
            else if (t === "playSound") Object.assign(a, { type: t, sound: "beep" });
            else if (t === "showMessage") Object.assign(a, { type: t, text: "Nice!" });
            else if (t === "win") Object.assign(a, { type: t, text: "You win! 🏆" });
            else if (t === "gameOver") Object.assign(a, { type: t, text: "Game Over!" });
            else if (t === "if") Object.assign(a, { type: t, condition: { kind: "scoreAtLeast", n: 5 }, actions: [] });
            else if (t === "repeat") Object.assign(a, { type: t, times: 3, actions: [] });
            else Object.assign(a, { type: t });
          })
        }
        options={Object.entries(ACTION_LABELS).map(([v, l]) => ({ v, l }))}
      />

      {action.type === "move" && (
        <>
          <Select
            value={action.dir}
            onChange={(v) => update((a) => {
              if (a.type === "move") a.dir = v as typeof a.dir;
            })}
            options={[
              { v: "left", l: "←" },
              { v: "right", l: "→" },
              { v: "up", l: "↑" },
              { v: "down", l: "↓" },
            ]}
          />
          <Num value={action.px} onChange={(n) => update((a) => { if (a.type === "move") a.px = n; })} min={10} max={2000} />
          <span className="text-[11px] text-fog">px</span>
        </>
      )}
      {action.type === "jump" && (
        <Num value={action.power} onChange={(n) => update((a) => { if (a.type === "jump") a.power = n; })} min={50} max={1500} step={20} />
      )}
      {(action.type === "changeScore" || action.type === "changeHealth") && (
        <Num
          value={action.delta}
          onChange={(n) =>
            update((a) => {
              if (a.type === "changeScore" || a.type === "changeHealth") a.delta = n;
            })
          }
        />
      )}
      {action.type === "destroyType" && (
        <Select
          value={action.target}
          onChange={(v) => update((a) => { if (a.type === "destroyType") a.target = v as ObjectType; })}
          options={OBJ_TYPES.map((t) => ({ v: t, l: t }))}
        />
      )}
      {action.type === "spawn" && (
        <Select
          value={action.objectType}
          onChange={(v) => update((a) => { if (a.type === "spawn") a.objectType = v as ObjectType; })}
          options={OBJ_TYPES.filter((t) => t !== "platform").map((t) => ({ v: t, l: t }))}
        />
      )}
      {action.type === "playSound" && (
        <Select
          value={action.sound}
          onChange={(v) => update((a) => { if (a.type === "playSound") a.sound = v as SoundName; })}
          options={[
            { v: "beep", l: "🔊 Beep" },
            { v: "pop", l: "💨 Pop" },
            { v: "jump", l: "🦘 Jump" },
            { v: "collect", l: "🪙 Collect" },
            { v: "hurt", l: "💔 Hurt" },
            { v: "win", l: "🏆 Win" },
            { v: "lose", l: "😵 Lose" },
            { v: "click", l: "🖱 Click" },
            { v: "sparkle", l: "✨ Sparkle" },
            { v: "whoosh", l: "🌪 Whoosh" },
          ]}
        />
      )}
      {(action.type === "showMessage" || action.type === "win" || action.type === "gameOver") && (
        <input
          className="input !py-1 !px-2 !text-xs flex-1 min-w-32"
          value={action.text}
          onFocus={() => useEditor.getState().pushHistory()}
          onChange={(e) => update((a) => {
            if (a.type === "showMessage" || a.type === "win" || a.type === "gameOver") a.text = e.target.value;
          }, false)}
        />
      )}

      {action.type === "if" && (
        <>
          <Select
            value={action.condition.kind}
            onChange={(v) =>
              update((a) => {
                if (a.type !== "if") return;
                const kind = v as Cond["kind"];
                if (kind === "scoreAtLeast") a.condition = { kind, n: 5 };
                else if (kind === "healthAtMost") a.condition = { kind, n: 0 };
                else if (kind === "touching") a.condition = { kind, target: "any" };
                else a.condition = { kind: "keyDown", key: "space" };
              })
            }
            options={[
              { v: "scoreAtLeast", l: "score ≥" },
              { v: "healthAtMost", l: "health ≤" },
              { v: "touching", l: "touching…" },
              { v: "keyDown", l: "key held…" },
            ]}
          />
          {action.condition.kind === "scoreAtLeast" && (
            <Num value={action.condition.n} onChange={(n) => update((a) => { if (a.type === "if" && a.condition.kind === "scoreAtLeast") a.condition.n = n; })} min={0} />
          )}
          {action.condition.kind === "healthAtMost" && (
            <Num value={action.condition.n} onChange={(n) => update((a) => { if (a.type === "if" && a.condition.kind === "healthAtMost") a.condition.n = n; })} min={0} max={99} />
          )}
          {action.condition.kind === "touching" && (
            <Select
              value={action.condition.target}
              onChange={(v) => update((a) => { if (a.type === "if" && a.condition.kind === "touching") a.condition.target = v as ObjectType | "any"; })}
              options={[{ v: "any", l: "anything" }, ...OBJ_TYPES.map((t) => ({ v: t, l: t }))]}
            />
          )}
          {action.condition.kind === "keyDown" && (
            <Select
              value={action.condition.key}
              onChange={(v) => update((a) => { if (a.type === "if" && a.condition.kind === "keyDown") a.condition.key = v as KeyName; })}
              options={KEY_OPTIONS.map((k) => ({ v: k, l: k }))}
            />
          )}
        </>
      )}

      {action.type === "repeat" && (
        <Num value={action.times} onChange={(n) => update((a) => { if (a.type === "repeat") a.times = Math.max(1, Math.min(50, n)); })} min={1} max={50} />
      )}

      <button onClick={onRemove} className="ml-auto btn btn-danger btn-sm !px-2 !py-1 text-[11px]" title="Remove action">
        ✕
      </button>

      {/* nested actions */}
      {(action.type === "if" || action.type === "repeat") && (
        <div className="w-full space-y-1.5 mt-1">
          {action.actions.map((child, i) => (
            <ActionEditor
              key={i}
              objId={objId}
              ruleId={ruleId}
              path={[...path, i]}
              action={child}
              depth={depth + 1}
              onRemove={() =>
                update((a) => {
                  if ((a.type === "if" || a.type === "repeat")) a.actions.splice(i, 1);
                })
              }
            />
          ))}
          <NestedAddButton
            onAdd={(type) =>
              update((a) => {
                if (a.type !== "if" && a.type !== "repeat") return;
                a.actions.push(newAction(type));
              })
            }
          />
        </div>
      )}
    </div>
  );
}

function newAction(type: ActionDef["type"]): ActionDef {
  switch (type) {
    case "move": return { type, dir: "right", px: 100 };
    case "jump": return { type, power: 520 };
    case "changeScore": return { type, delta: 1 };
    case "changeHealth": return { type, delta: -1 };
    case "destroyType": return { type, target: "coin" };
    case "spawn": return { type, objectType: "enemy" };
    case "playSound": return { type, sound: "beep" };
    case "showMessage": return { type, text: "Nice!" };
    case "win": return { type, text: "You win! 🏆" };
    case "gameOver": return { type, text: "Game Over!" };
    case "if": return { type, condition: { kind: "scoreAtLeast", n: 5 }, actions: [] };
    case "repeat": return { type, times: 3, actions: [] };
    default: return { type };
  }
}

function NestedAddButton({ onAdd }: { onAdd: (t: ActionDef["type"]) => void }) {
  return (
    <Select
      value=""
      onChange={(v) => v && onAdd(v as ActionDef["type"])}
      options={[
        { v: "", l: "+ add nested action" },
        ...Object.entries(ACTION_LABELS)
          .filter(([v]) => v !== "if")
          .map(([v, l]) => ({ v, l })),
      ]}
    />
  );
}

function EventEditor({ objId, rule }: { objId: string; rule: LogicRule }) {
  const update = (fn: (e: EventDef) => void) =>
    useEditor.getState().mutate((d) => {
      const r = d.objects.find((x) => x.id === objId)?.logic.find((l) => l.id === rule.id);
      if (r) fn(r.event);
    });

  return (
    <>
      <span className="text-[11px] font-black text-accent shrink-0">WHEN</span>
      <Select
        value={rule.event.type}
        onChange={(v) =>
          update((e) => {
            const t = v as EventDef["type"];
            if (t === "key") Object.assign(e, { type: t, key: "right" });
            else if (t === "collisionWith") Object.assign(e, { type: t, target: "any" });
            else if (t === "every") Object.assign(e, { type: t, seconds: 2 });
            else Object.assign(e, { type: t });
          })
        }
        options={[
          { v: "start", l: "game starts" },
          { v: "key", l: "key pressed" },
          { v: "click", l: "clicked" },
          { v: "collisionWith", l: "touches…" },
          { v: "every", l: "every X sec" },
        ]}
      />
      {rule.event.type === "key" && (
        <Select
          value={rule.event.key}
          onChange={(v) => update((e) => { if (e.type === "key") e.key = v as KeyName; })}
          options={[
            { v: "left", l: "← Arrow Left" },
            { v: "right", l: "→ Arrow Right" },
            { v: "up", l: "↑ Arrow Up" },
            { v: "down", l: "↓ Arrow Down" },
            { v: "space", l: "Space" },
          ]}
        />
      )}
      {rule.event.type === "collisionWith" && (
        <Select
          value={rule.event.target}
          onChange={(v) => update((e) => { if (e.type === "collisionWith") e.target = v as ObjectType | "any"; })}
          options={[{ v: "any", l: "anything" }, ...OBJ_TYPES.map((t) => ({ v: t, l: `a ${t}` }))]}
        />
      )}
      {rule.event.type === "every" && (
        <>
          <Num
            value={rule.event.seconds}
            onChange={(n) => update((e) => { if (e.type === "every") e.seconds = Math.max(0.1, n); })}
            step={0.5}
            min={0.1}
            max={120}
          />
          <span className="text-[11px] text-fog">seconds</span>
        </>
      )}
    </>
  );
}

export default function LogicBuilder() {
  const doc = useEditor((s) => s.doc);
  const selection = useEditor((s) => s.selection);
  const activeLogicObject = useEditor((s) => s.activeLogicObject);

  // follow selection unless user picked another object in the dropdown
  useEffect(() => {
    if (!selection.length) return;
    if (!activeLogicObject || !selection.includes(activeLogicObject))
      useEditor.setState({ activeLogicObject: selection[0] });
  }, [selection, activeLogicObject]);

  useEffect(() => {
    const focus = () => document.querySelector<HTMLButtonElement>("[data-dock-tab='logic']")?.click();
    window.addEventListener("bp:focus-logic", focus);
    return () => window.removeEventListener("bp:focus-logic", focus);
  }, []);

  const objectsWithRules = (doc?.objects ?? []).filter((o) => o.logic.length > 0 || selection.includes(o.id));
  const active = doc?.objects.find((o) => o.id === activeLogicObject);

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* object selector */}
      <div className="flex items-center gap-2 px-4 pt-2.5 pb-2 border-b border-line/60 shrink-0">
        <span className="label">Logic for</span>
        <select
          className="input !py-1 !px-2 !text-xs max-w-48"
          value={activeLogicObject ?? ""}
          onChange={(e) => useEditor.setState({ activeLogicObject: e.target.value })}
        >
          {!active && <option value="">— select an object —</option>}
          {objectsWithRules.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        {active && (
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              useEditor.getState().addRule(active.id, {
                id: uid("r"),
                enabled: true,
                event: { type: "start" },
                actions: [],
              });
            }}
          >
            + When… Do…
          </button>
        )}
      </div>

      {/* rules */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 min-h-0">
        {!active && (
          <p className="text-sm text-fog p-6 text-center leading-relaxed">
            ⚡ Select an object, then click <strong className="text-snow">+ When… Do…</strong> to connect an
            event to actions — exactly like writing JavaScript, but visual.
          </p>
        )}
        {active?.logic.map((rule) => (
          <div
            key={rule.id}
            className={`rounded-xl border p-3 space-y-2 ${
              rule.enabled ? "border-line bg-white/3" : "border-line bg-white/1 opacity-55"
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <EventEditor objId={active.id} rule={rule} />
              <div className="ml-auto flex items-center gap-1.5">
                <button
                  title={rule.enabled ? "Disable rule" : "Enable rule"}
                  onClick={() =>
                    useEditor.getState().mutate((d) => {
                      const r = d.objects.find((x) => x.id === active.id)?.logic.find((l) => l.id === rule.id);
                      if (r) r.enabled = !r.enabled;
                    })
                  }
                  className="btn btn-ghost btn-sm !px-2 !py-1 text-[11px]"
                >
                  {rule.enabled ? "⏸" : "▶"}
                </button>
                <button
                  title="Delete rule"
                  onClick={() => useEditor.getState().deleteRule(active.id, rule.id)}
                  className="btn btn-danger btn-sm !px-2 !py-1 text-[11px]"
                >
                  🗑
                </button>
              </div>
            </div>

            {rule.actions.length === 0 && (
              <p className="text-[11px] text-fog pl-1">Add at least one action below ↓</p>
            )}

            {rule.actions.map((a, i) => (
              <ActionEditor
                key={i}
                objId={active.id}
                ruleId={rule.id}
                path={[i]}
                action={a}
                onRemove={() =>
                  useEditor.getState().mutate((d) => {
                    const r = d.objects.find((x) => x.id === active.id)?.logic.find((l) => l.id === rule.id);
                    r?.actions.splice(i, 1);
                  })
                }
              />
            ))}

            <ActionAddRow
              onAdd={(type) => {
                useEditor.getState().pushHistory();
                useEditor.getState().mutate(
                  (d) => {
                    const r = d.objects.find((x) => x.id === active.id)?.logic.find((l) => l.id === rule.id);
                    r?.actions.push(newAction(type));
                  },
                  { history: false }
                );
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function ActionAddRow({ onAdd }: { onAdd: (t: ActionDef["type"]) => void }) {
  return (
    <Select
      value=""
      onChange={(v) => v && onAdd(v as ActionDef["type"])}
      options={[
        { v: "", l: "+ Add action" },
        ...Object.entries(ACTION_LABELS)
          .filter(([v]) => v !== "if" && v !== "repeat")
          .map(([v, l]) => ({ v, l })),
      ]}
    />
  );
}
