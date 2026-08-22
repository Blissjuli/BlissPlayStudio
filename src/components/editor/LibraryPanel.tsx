"use client";

// LEFT sidebar — the Component Library (HTML / CSS / JS tabs).

import { useState } from "react";
import { CATALOG, diffColor, diffLabel, type CatalogCategory } from "@/lib/catalog";
import { uid } from "@/lib/id";
import { useEditor } from "@/stores/editor";
import type { ActionDef, EventDef, LogicRule } from "@/lib/types";

const TABS: { id: CatalogCategory; label: string; hint: string }[] = [
  { id: "html", label: "HTML", hint: "Drag onto the stage" },
  { id: "css", label: "CSS", hint: "Click to style selection" },
  { id: "js", label: "JS", hint: "Click to add logic" },
];

const PALETTE = ["#22d3ee", "#7c5cff", "#fb7185", "#fbbf24", "#34d399", "#f472b6", "#4ade80", "#60a5fa"];

export default function LibraryPanel() {
  const [tab, setTab] = useState<CatalogCategory>("html");
  const doc = useEditor((s) => s.doc);
  const selection = useEditor((s) => s.selection);

  const selectedObjects = (doc?.objects ?? []).filter((o) => selection.includes(o.id));
  const hasSelection = selectedObjects.length > 0;

  const cycleFill = () => {
    if (!hasSelection) return;
    const cur = selectedObjects[0].style.fill.toLowerCase();
    const i = PALETTE.findIndex((c) => c === cur);
    const next = PALETTE[(i + 1 + PALETTE.length) % PALETTE.length];
    useEditor.getState().updateObjects(selection, (o) => {
      o.style.fill = next;
    });
  };

  const applyCssPreset = (id: string) => {
    if (!hasSelection) return;
    switch (id) {
      case "st-color":
        cycleFill();
        break;
      case "st-radius":
        useEditor.getState().updateObjects(selection, (o) => {
          o.style.radius = o.style.radius > 40 ? 8 : 50;
        });
        break;
      case "st-border":
        useEditor.getState().updateObjects(selection, (o) => {
          const on = o.style.borderWidth > 0;
          o.style.borderWidth = on ? 0 : 4;
          o.style.borderColor = on ? "#ffffff" : "#0a0a14";
        });
        break;
      case "st-shadow":
        useEditor.getState().updateObjects(selection, (o) => {
          o.style.shadow = !o.style.shadow;
        });
        break;
      case "st-opacity":
        useEditor.getState().updateObjects(selection, (o) => {
          o.style.opacity = o.style.opacity >= 1 ? 0.55 : 1;
        });
        break;
      case "st-animation": {
        const order = ["none", "pulse", "spin", "float", "blink"] as const;
        useEditor.getState().updateObjects(selection, (o) => {
          const i = order.indexOf(o.style.animation);
          o.style.animation = order[(i + 1) % order.length];
        });
        break;
      }
      case "st-font":
        useEditor.getState().updateObjects(
          selection.filter((id) => {
            const t = doc?.objects.find((x) => x.id === id)?.type;
            return t === "text" || t === "button";
          }),
          (o) => {
            o.style.fontSize = Math.min(96, o.style.fontSize + 4);
          }
        );
        break;
      case "st-bg":
        useEditor.getState().mutate((d) => {
          const colors = ["#101426", "#0b1026", "#141830", "#1a1030", "#0d1f1a"];
          const i = colors.indexOf(d.stage.background);
          d.stage.background = colors[(i + 1) % colors.length];
        });
        break;
      default:
        // st-size → focus handled by inspector; nudge width as feedback
        useEditor.getState().updateObjects(selection, (o) => {
          o.width += 10;
          o.height += 10;
        });
    }
    useProgressPing();
  };

  const addLogicPreset = (logic: string) => {
    if (!hasSelection) return;
    const mk = (event: EventDef, ...actions: ActionDef[]): LogicRule => ({
      id: uid("r"),
      enabled: true,
      event,
      actions,
    });
    const targetId = selection[0];
    const obj = doc?.objects.find((o) => o.id === targetId);
    if (!obj) return;

    switch (logic) {
      case "start":
        useEditor.getState().addRule(targetId, mk({ type: "start" }, { type: "showMessage", text: "Game started! 🎉" }));
        break;
      case "key-move":
        useEditor.getState().addRule(targetId, mk({ type: "key", key: "left" }, { type: "move", dir: "left", px: obj.physics.speed || 220 }));
        useEditor.getState().addRule(targetId, mk({ type: "key", key: "right" }, { type: "move", dir: "right", px: obj.physics.speed || 220 }));
        if (!obj.physics.gravity) {
          useEditor.getState().addRule(targetId, mk({ type: "key", key: "up" }, { type: "move", dir: "up", px: obj.physics.speed || 220 }));
          useEditor.getState().addRule(targetId, mk({ type: "key", key: "down" }, { type: "move", dir: "down", px: obj.physics.speed || 220 }));
        }
        break;
      case "key-jump":
        useEditor.getState().addRule(targetId, mk({ type: "key", key: "space" }, { type: "jump", power: obj.physics.jumpPower || 520 }));
        break;
      case "click":
        useEditor.getState().addRule(targetId, mk({ type: "click" }, { type: "showMessage", text: "Clicked!" }));
        break;
      case "collision-score":
        useEditor
          .getState()
          .addRule(
            targetId,
            mk({ type: "collisionWith", target: "coin" }, { type: "changeScore", delta: 1 }, { type: "destroyType", target: "coin" })
          );
        break;
      case "collision-hurt":
        useEditor.getState().addRule(
          targetId,
          mk(
            { type: "collisionWith", target: "enemy" },
            { type: "changeHealth", delta: -1 },
            { type: "if", condition: { kind: "healthAtMost", n: 0 }, actions: [{ type: "gameOver", text: "Game Over!" }] }
          )
        );
        break;
      case "every-spawn":
        useEditor.getState().addRule(targetId, mk({ type: "every", seconds: 2 }, { type: "spawn", objectType: "enemy" }));
        break;
      case "if-win":
        useEditor
          .getState()
          .addRule(
            targetId,
            mk(
              { type: "collisionWith", target: "any" },
              { type: "if", condition: { kind: "scoreAtLeast", n: 5 }, actions: [{ type: "win", text: "You win! 🏆" }] }
            )
          );
        break;
      case "repeat-jump":
        useEditor
          .getState()
          .addRule(
            targetId,
            mk({ type: "start" }, { type: "repeat", times: 5, actions: [{ type: "spawn", objectType: "coin" }] })
          );
        break;
      case "touch-destroy":
        useEditor.getState().addRule(targetId, mk({ type: "collisionWith", target: "any" }, { type: "destroySelf" }));
        break;
    }
    useProgressPing();
  };

  return (
    <aside className="flex flex-col border-r border-line bg-panel/60 min-h-0">
      {/* tabs */}
      <div className="flex border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            title={t.hint}
            className={`flex-1 px-2 py-2.5 text-xs font-extrabold tracking-wide transition ${
              tab === t.id ? "text-snow bg-white/6 border-b-2 border-accent" : "text-fog hover:text-snow"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {(tab === "css" || tab === "js") && !hasSelection && (
        <div className="mx-3 mt-3 rounded-lg border border-amber/40 bg-amber/10 px-3 py-2 text-[11px] leading-snug text-amber">
          Select an object on the stage first.
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
        {CATALOG.filter((c) => c.category === tab).map((item) => (
          <div
            key={item.id}
            draggable={tab === "html"}
            onDragStart={(e) => {
              e.dataTransfer.setData("bliss/objectType", item.objectType ?? "shape");
              e.dataTransfer.effectAllowed = "copy";
            }}
            onClick={() => {
              if (tab === "js") addLogicPreset(item.logic!);
              else if (tab === "css") applyCssPreset(item.id);
              else {
                // click-to-add at stage center
                const d = doc;
                if (d) {
                  const cx = d.stage.width / 2 - 40 + Math.random() * 80;
                  const cy = d.stage.height / 2 - 40 + Math.random() * 80;
                  useEditor.getState().addObject(item.objectType!, Math.round(cx / 10) * 10, Math.round(cy / 10) * 10);
                  useProgressPing();
                }
              }
            }}
            className="group rounded-xl border border-line bg-white/4 hover:bg-white/8 hover:border-accent/50 transition cursor-grab active:cursor-grabbing px-3 py-2.5 select-none"
            title={`${item.name} — ${item.desc}`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-lg leading-none">{item.icon}</span>
              <span className="text-sm font-bold flex-1">{item.name}</span>
              <span
                title={diffLabel(item.difficulty)}
                className="w-2 h-2 rounded-full shrink-0"
                style={{ background: diffColor(item.difficulty) }}
              />
            </div>
            <p className="text-[11px] text-fog mt-1 leading-snug hidden group-hover:block">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="border-t border-line px-3 py-2 text-[10px] text-fog/70">
        {TABS.find((t) => t.id === tab)?.hint}
      </div>
    </aside>
  );
}

function useProgressPing(): void {
  import("@/stores/progress").then(({ useProgress }) => {
    useProgress.getState().touchActivity();
  });
}
