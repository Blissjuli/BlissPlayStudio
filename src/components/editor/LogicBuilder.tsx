"use client";

// CENTER panel — Professional visual code area.
// Shows WHEN→DO rules as colored, snap-together blocks with clean styling.

import { useEffect, useState, useCallback, useRef } from "react";
import { uid } from "@/lib/id";
import { useEditor } from "@/stores/editor";
import BlockContextMenu from "./BlockContextMenu";
import type { BlockDef } from "./BlockPalette";
import type {
  ActionDef,
  Cond,
  EventDef,
  KeyName,
  LogicRule,
  NumExpr,
  ObjectType,
  SoundName,
} from "@/lib/types";
import { exprToJS } from "@/lib/codegen";
import { backdropNames, costumeNames } from "@/lib/costumes";
import type { OperatorTarget } from "@/stores/editor";

const KEY_OPTIONS: KeyName[] = ["left", "right", "up", "down", "space"];
const OBJ_TYPES: ObjectType[] = ["player", "enemy", "platform", "coin", "text", "button", "shape"];

const EVENT_COLORS: Record<string, string> = {
  start: "var(--scratch-events)",
  key: "var(--scratch-events)",
  click: "var(--scratch-events)",
  collisionWith: "var(--scratch-events)",
  every: "var(--scratch-events)",
};

const ACTION_COLORS: Record<ActionDef["type"], string> = {
  move: "var(--scratch-motion)",
  jump: "var(--scratch-motion)",
  showMessage: "var(--scratch-looks)",
  nextCostume: "var(--scratch-looks)",
  win: "var(--scratch-looks)",
  gameOver: "var(--scratch-looks)",
  playSound: "var(--scratch-sound)",
  changeScore: "var(--scratch-data)",
  changeHealth: "var(--scratch-data)",
  destroySelf: "var(--scratch-data)",
  destroyType: "var(--scratch-data)",
  spawn: "var(--scratch-data)",
  restart: "var(--scratch-control)",
  if: "var(--scratch-control)",
  repeat: "var(--scratch-control)",
  switchCostume: "var(--scratch-looks)",
  nextBackdrop: "var(--scratch-looks)",
  switchBackdrop: "var(--scratch-looks)",
};

const ACTION_LABELS: Record<ActionDef["type"], string> = {
  move: "Move",
  jump: "Jump",
  changeScore: "Change score",
  changeHealth: "Change health",
  destroySelf: "Destroy self",
  destroyType: "Destroy type",
  spawn: "Spawn",
  showMessage: "Show message",
  nextCostume: "Next costume",
  switchCostume: "Switch costume…",
  nextBackdrop: "Next backdrop",
  switchBackdrop: "Switch backdrop…",
  win: "Level complete",
  gameOver: "Game over",
  restart: "Restart game",
  playSound: "Play sound",
  if: "If…",
  repeat: "Repeat…",
};

const SOUNDS: Record<SoundName, { icon: string; label: string }> = {
  beep: { icon: "🔔", label: "Beep" },
  pop: { icon: "🫧", label: "Pop" },
  jump: { icon: "🦘", label: "Jump" },
  collect: { icon: "🪙", label: "Collect" },
  hurt: { icon: "💥", label: "Hurt" },
  win: { icon: "🎉", label: "Win" },
  lose: { icon: "😢", label: "Lose" },
  click: { icon: "👆", label: "Click" },
  sparkle: { icon: "✨", label: "Sparkle" },
  whoosh: { icon: "🌪️", label: "Whoosh" },
};

// Sound library picker — a small grid popover with every synthesized
// sound, so kids choose by name + icon instead of a bare dropdown.
function SoundPicker({
  value,
  onChange,
  compact = false,
}: {
  value: SoundName;
  onChange: (s: SoundName) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || popRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const r = triggerRef.current?.getBoundingClientRect();
    if (r) setPos({ x: r.left, y: r.bottom + 4 });
    setOpen(true);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        title="Choose a sound"
        className={`scratch-input ${compact ? "!py-1 !px-2 !text-[13px] !rounded-md" : ""} inline-flex items-center gap-1.5`}
        onClick={toggle}
      >
        <span aria-hidden>{SOUNDS[value].icon}</span>
        <span>{SOUNDS[value].label}</span>
        <span className="text-[9px] opacity-60" aria-hidden>▼</span>
      </button>
      {open && pos && (
        <div
          ref={popRef}
          className="fixed z-[210] p-2 rounded-xl border border-[var(--editor-border-strong)] bg-[var(--editor-bg-elevated)] shadow-2xl pop-in"
          style={{ left: pos.x, top: pos.y, width: 260 }}
        >
          <div className="grid grid-cols-2 gap-1">
            {Object.entries(SOUNDS).map(([k, s]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  onChange(k as SoundName);
                  setOpen(false);
                }}
                className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                  value === k
                    ? "bg-[var(--editor-accent-soft)] text-[var(--editor-text-primary)]"
                    : "text-[var(--editor-text-secondary)] hover:bg-[var(--editor-bg-subtle)]"
                }`}
              >
                <span className="text-sm" aria-hidden>{s.icon}</span>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function ScratchSelect({
  value,
  onChange,
  options,
  compact = false,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Array<{ v: string; l: string }>;
  compact?: boolean;
}) {
  return (
    <select
      className={`scratch-input ${compact ? "!py-1 !px-2 !text-[13px] !rounded-md" : ""}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((o) => (
        <option key={o.v} value={o.v}>
          {o.l}
        </option>
      ))}
    </select>
  );
}

function ScratchNum({
  value,
  onChange,
  step = 1,
  min = -9999,
  max = 9999,
  compact = false,
}: {
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  max?: number;
  compact?: boolean;
}) {
  return (
    <input
      className={`scratch-input ${compact ? "!py-1 !px-2 !text-[13px] !rounded-full !w-24 !text-center" : "!w-24 !rounded-full !text-center"}`}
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

// ── Operators: numeric reporter expressions ──────────────────
// Compose Scratch-style operator reporters (nested) into the numeric
// slots of actions (change score by…, jump by…, move by…). Each operator
// is a real expression the code generator turns into genuine JS.

interface OpInfo {
  symbol: string;
  arity: 1 | 2;
  hint: string;
}
const OP_META: Record<string, OpInfo> = {
  add: { symbol: "＋", arity: 2, hint: "a + b" },
  sub: { symbol: "−", arity: 2, hint: "a − b" },
  mul: { symbol: "×", arity: 2, hint: "a × b" },
  div: { symbol: "÷", arity: 2, hint: "a ÷ b" },
  mod: { symbol: "mod", arity: 2, hint: "a mod b" },
  pickRandom: { symbol: "🎲 pick random", arity: 2, hint: "random between a and b" },
  sqrt: { symbol: "√", arity: 1, hint: "square root" },
  abs: { symbol: "abs", arity: 1, hint: "absolute value" },
  floor: { symbol: "floor", arity: 1, hint: "round down" },
  ceil: { symbol: "ceil", arity: 1, hint: "round up" },
  round: { symbol: "round", arity: 1, hint: "nearest whole" },
  sin: { symbol: "sin", arity: 1, hint: "sine" },
  cos: { symbol: "cos", arity: 1, hint: "cosine" },
  tan: { symbol: "tan", arity: 1, hint: "tangent" },
  ln: { symbol: "ln", arity: 1, hint: "natural log" },
  log10: { symbol: "log₁₀", arity: 1, hint: "base-10 log" },
  exp: { symbol: "e^", arity: 1, hint: "e to the power" },
  pow10: { symbol: "10^", arity: 1, hint: "10 to the power" },
};

const OP_TAGS = Object.keys(OP_META);

/** Default (empty-operand) shape for a given operator tag. */
function defaultOpExpr(tag: string): NumExpr {
  const one: NumExpr = { e: "num", n: 0 };
  switch (tag) {
    case "add": case "sub": case "mul":
      return { e: tag, a: one, b: { e: "num", n: 0 } } as NumExpr;
    case "div": case "mod":
      return { e: tag, a: { e: "num", n: 0 }, b: { e: "num", n: 1 } } as NumExpr;
    case "pickRandom":
      return { e: "pickRandom", a: { e: "num", n: 1 }, b: { e: "num", n: 10 } };
    case "ln": case "log10":
      return { e: tag, x: { e: "num", n: 1 } } as NumExpr;
    default:
      return { e: tag, x: one } as NumExpr;
  }
}

function operandsOf(e: NumExpr): NumExpr[] {
  switch (e.e) {
    case "pickRandom": case "add": case "sub": case "mul": case "div": case "mod":
      return [e.a, e.b];
    case "sqrt": case "abs": case "floor": case "ceil": case "round":
    case "sin": case "cos": case "tan": case "ln": case "log10":
    case "exp": case "pow10":
      return [e.x];
    default:
      return [];
  }
}

function withOperand(e: NumExpr, i: number, child: NumExpr): NumExpr {
  switch (e.e) {
    case "pickRandom": case "add": case "sub": case "mul": case "div": case "mod": {
      const a = i === 0 ? child : e.a;
      const b = i === 1 ? child : e.b;
      return { ...e, a, b };
    }
    case "sqrt": case "abs": case "floor": case "ceil": case "round":
    case "sin": case "cos": case "tan": case "ln": case "log10":
    case "exp": case "pow10":
      return { ...e, x: child };
    default:
      return e;
  }
}

function FREE_VARS(doc: { variables: { custom?: Record<string, number> } } | null): string[] {
  return ["score", "health", ...Object.keys(doc?.variables.custom ?? {})];
}

/** Small select to convert a leaf operand into a number, a variable, or a nested operator. */
function LeafKindSelect({
  current,
  doc,
  onPick,
}: {
  current: NumExpr;
  doc: { variables: { custom?: Record<string, number> } } | null;
  onPick: (e: NumExpr) => void;
}) {
  const isOp = current.e !== "num" && current.e !== "var";
  const isVar = current.e === "var";
  return (
    <select
      className="scratch-input !py-0.5 !px-1 !text-[10px] !rounded-md opacity-80 hover:opacity-100"
      title="What goes in this slot"
      value={isOp ? current.e : isVar ? `var:${current.name}` : "num"}
      onChange={(ev) => {
        const v = ev.target.value;
        if (v === "num") onPick({ e: "num", n: current.e === "num" ? current.n : 0 });
        else if (v.startsWith("var:")) onPick({ e: "var", name: v.slice(4) });
        else onPick(defaultOpExpr(v));
      }}
    >
      <option value="num">number</option>
      {FREE_VARS(doc).map((n) => (
        <option key={`var:${n}`} value={`var:${n}`}>
          {n} var
        </option>
      ))}
      <optgroup label="operators">
        {OP_TAGS.map((tag) => (
          <option key={tag} value={tag}>
            {OP_META[tag].hint}
          </option>
        ))}
      </optgroup>
    </select>
  );
}

/** Renders one expression (a reporter) as editable scratch chips. */
function OperandExpr({
  value,
  onChange,
  doc,
}: {
  value: NumExpr;
  onChange: (e: NumExpr) => void;
  doc: { variables: { custom?: Record<string, number> } } | null;
}) {
  if (value.e === "num") {
    return (
      <span className="inline-flex items-center gap-1 align-middle">
        <input
          className="scratch-input !w-20 !rounded-full !text-center !py-0.5 !px-2 !text-[13px]"
          type="number"
          value={value.n}
          onFocus={() => useEditor.getState().pushHistory()}
          onChange={(e) => {
            const n = parseFloat(e.target.value);
            if (!Number.isNaN(n)) onChange({ e: "num", n });
          }}
        />
        <LeafKindSelect current={value} doc={doc} onPick={onChange} />
      </span>
    );
  }
  if (value.e === "var") {
    return (
      <span className="inline-flex items-center gap-1 align-middle">
        <span
          className="scratch-block-report inline-flex items-center px-2 py-0.5 text-[12px] font-semibold"
          style={{ background: "var(--scratch-operators)" }}
        >
          {value.name}
        </span>
        <LeafKindSelect current={value} doc={doc} onPick={onChange} />
      </span>
    );
  }
  const meta = OP_META[value.e];
  const ops = operandsOf(value);
  return (
    <span className="inline-flex items-center gap-1 align-middle">
      <span
        className="inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[13px] font-semibold text-white"
        style={{ background: "var(--scratch-operators)" }}
        title={meta.hint}
      >
        <span>{meta.symbol}</span>
        {meta.arity === 2 && (
          <span className="flex items-center gap-1.5">
            <OperandExpr value={ops[0]} onChange={(c) => onChange(withOperand(value, 0, c))} doc={doc} />
            <span className="opacity-70">·</span>
            <OperandExpr value={ops[1]} onChange={(c) => onChange(withOperand(value, 1, c))} doc={doc} />
          </span>
        )}
        {meta.arity === 1 && (
          <OperandExpr value={ops[0]} onChange={(c) => onChange(withOperand(value, 0, c))} doc={doc} />
        )}
      </span>
      <LeafKindSelect current={value} doc={doc} onPick={onChange} />
    </span>
  );
}

function ExpressionBuilder({
  value,
  onChange,
  doc,
  preview,
}: {
  value: NumExpr;
  onChange: (e: NumExpr) => void;
  doc: { variables: { custom?: Record<string, number> } } | null;
  preview: string;
}) {
  return (
    <div className="flex flex-col items-start gap-1.5 w-full min-w-0">
      <OperandExpr value={value} onChange={onChange} doc={doc} />
      <code className="text-[10px] font-mono text-[var(--editor-text-secondary)] bg-[var(--editor-bg-subtle)] px-2 py-0.5 rounded-md break-all">
        → {preview}
      </code>
    </div>
  );
}

/** Register the focused expression slot so the Operators palette can insert into it. */
function useOperatorTarget(active: boolean, target: OperatorTarget | null) {
  useEffect(() => {
    if (!active || !target) return;
    useEditor.setState({ operatorTarget: target });
    return () => {
      const cur = useEditor.getState().operatorTarget;
      if (cur && cur.objectId === target.objectId && cur.ruleId === target.ruleId) {
        useEditor.setState({ operatorTarget: null });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, target?.objectId, target?.ruleId, target && JSON.stringify(target.path)]);
}

/**
 * A numeric action slot with an "expression mode": either a plain number
 * (default, unchanged behavior) or a nested operator reporter. Lives in its
 * own component so it can own hooks regardless of which action type renders.
 */
function ExprSlot({
  value,
  expr,
  onNumber,
  onExpr,
  onClearExpr,
  target,
  doc,
  compact = false,
  step = 1,
  min = -9999,
  max = 9999,
}: {
  value: number;
  expr: NumExpr | undefined;
  onNumber: (n: number) => void;
  onExpr: (e: NumExpr) => void;
  onClearExpr: () => void;
  target: OperatorTarget | null;
  doc: { variables: { custom?: Record<string, number> } } | null;
  compact?: boolean;
  step?: number;
  min?: number;
  max?: number;
}) {
  const [exprOn, setExprOn] = useState<boolean>(!!expr);
  useEffect(() => {
    setExprOn((prev) => prev || !!expr);
  }, [expr]);

  useOperatorTarget(exprOn, target);

  if (!exprOn) {
    return (
      <span className="inline-flex items-center gap-1 align-middle">
        <ScratchNum compact={compact} value={value} onChange={onNumber} step={step} min={min} max={max} />
        <button
          type="button"
          className="w-6 h-6 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center text-[11px] leading-none transition-colors"
          title="Add an operator expression"
          onClick={() => {
            if (!expr) onExpr(defaultOpExpr("add"));
            setExprOn(true);
            useEditor.getState().pushHistory();
          }}
        >
          ∑
        </button>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 align-middle py-1">
      <ExpressionBuilder value={expr ?? defaultOpExpr("add")} onChange={onExpr} doc={doc} preview={exprToJS(expr ?? defaultOpExpr("add"))} />
      <button
        type="button"
        className="w-6 h-6 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center text-[11px] leading-none transition-colors shrink-0"
        title="Use a plain number instead"
        onClick={() => {
          onClearExpr();
          setExprOn(false);
          useEditor.getState().pushHistory();
        }}
      >
        ✕
      </button>
    </span>
  );
}

// ── action block (recursive for if / repeat) ────────────────

function ActionBlock({
  objId,
  ruleId,
  path,
  action,
  onRemove,
  onAddComment,
  depth = 0,
}: {
  objId: string;
  ruleId: string;
  path: number[];
  action: ActionDef;
  onRemove: () => void;
  onAddComment: () => void;
  depth?: number;
}) {
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);
  const color = ACTION_COLORS[action.type] ?? "#FF8C1A";
  const doc = useEditor((s) => s.doc);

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

  const isNest = action.type === "if" || action.type === "repeat";

  return (
    <div style={{ marginLeft: depth * 20 }} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); setCtxMenu({ x: e.clientX, y: e.clientY }); }}>
      <div
        className={`scratch-block flex flex-wrap items-center gap-3 px-4 py-3 text-[15px] font-semibold text-white ${
          isNest ? "scratch-block-c-shape" : ""
        }`}
        style={{ background: color }}
      >
        <span className="text-[11px] opacity-70 uppercase tracking-wider shrink-0 mr-1">do</span>

        <ScratchSelect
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
              else if (t === "win") Object.assign(a, { type: t, text: "You win!" });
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
            <ScratchSelect
              value={action.dir}
              compact
              onChange={(v) => update((a) => {
                if (a.type === "move") a.dir = v as typeof a.dir;
              })}
              options={[
                { v: "left", l: "← Left" },
                { v: "right", l: "→ Right" },
                { v: "up", l: "↑ Up" },
                { v: "down", l: "↓ Down" },
              ]}
            />
            <ExprSlot
              compact
              value={action.px}
              expr={action.expr}
              onNumber={(n) => update((a) => { if (a.type === "move") a.px = n; })}
              onExpr={(e) => update((a) => { if (a.type === "move") a.expr = e; })}
              onClearExpr={() => update((a) => { if (a.type === "move") delete a.expr; })}
              target={{ objectId: objId, ruleId, path, kind: "move", param: "px" }}
              doc={doc ?? null}
              min={10}
              max={2000}
            />
            <span className="text-[11px] opacity-50">px</span>
          </>
        )}
        {action.type === "jump" && (
          <ExprSlot
            compact
            value={action.power}
            expr={action.expr}
            onNumber={(n) => update((a) => { if (a.type === "jump") a.power = n; })}
            onExpr={(e) => update((a) => { if (a.type === "jump") a.expr = e; })}
            onClearExpr={() => update((a) => { if (a.type === "jump") delete a.expr; })}
            target={{ objectId: objId, ruleId, path, kind: "jump", param: "power" }}
            doc={doc ?? null}
            min={50}
            max={1500}
            step={20}
          />
        )}
        {(action.type === "changeScore" || action.type === "changeHealth") && (
          <ExprSlot
            compact
            value={action.delta}
            expr={action.expr}
            onNumber={(n) =>
              update((a) => {
                if (a.type === "changeScore" || a.type === "changeHealth") a.delta = n;
              })
            }
            onExpr={(e) =>
              update((a) => {
                if (a.type === "changeScore" || a.type === "changeHealth") a.expr = e;
              })
            }
            onClearExpr={() =>
              update((a) => {
                if (a.type === "changeScore" || a.type === "changeHealth") delete a.expr;
              })
            }
            target={{ objectId: objId, ruleId, path, kind: action.type, param: "delta" }}
            doc={doc ?? null}
          />
        )}
        {action.type === "destroyType" && (
          <ScratchSelect
            compact
            value={action.target}
            onChange={(v) => update((a) => { if (a.type === "destroyType") a.target = v as ObjectType; })}
            options={OBJ_TYPES.map((t) => ({ v: t, l: t }))}
          />
        )}
        {action.type === "spawn" && (
          <ScratchSelect
            compact
            value={action.objectType}
            onChange={(v) => update((a) => { if (a.type === "spawn") a.objectType = v as ObjectType; })}
            options={OBJ_TYPES.filter((t) => t !== "platform").map((t) => ({ v: t, l: t }))}
          />
        )}
        {action.type === "playSound" && (
          <SoundPicker
            compact
            value={action.sound}
            onChange={(v) => update((a) => { if (a.type === "playSound") a.sound = v; })}
          />
        )}
        {(action.type === "switchCostume" || action.type === "switchBackdrop") && (
          <ScratchSelect
            compact
            value={action.name}
            onChange={(v) =>
              update((a) => {
                if (a.type === "switchCostume" || a.type === "switchBackdrop") a.name = v;
              })
            }
            options={
              (action.type === "switchCostume"
                ? costumeNames(doc?.objects.find((o) => o.id === objId))
                : backdropNames(doc)
              ).map((n) => ({ v: n, l: n }))
            }
          />
        )}
        {(action.type === "showMessage" || action.type === "win" || action.type === "gameOver") && (
          <input
            className="scratch-input flex-1 min-w-28"
            value={action.text}
            onFocus={() => useEditor.getState().pushHistory()}
            onChange={(e) => update((a) => {
              if (a.type === "showMessage" || a.type === "win" || a.type === "gameOver") a.text = e.target.value;
            }, false)}
          />
        )}

        {action.type === "if" && (
          <>
            <ScratchSelect
              compact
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
              <ScratchNum compact value={action.condition.n} onChange={(n) => update((a) => { if (a.type === "if" && a.condition.kind === "scoreAtLeast") a.condition.n = n; })} min={0} />
            )}
            {action.condition.kind === "healthAtMost" && (
              <ScratchNum compact value={action.condition.n} onChange={(n) => update((a) => { if (a.type === "if" && a.condition.kind === "healthAtMost") a.condition.n = n; })} min={0} max={99} />
            )}
            {action.condition.kind === "touching" && (
              <ScratchSelect
                compact
                value={action.condition.target}
                onChange={(v) => update((a) => { if (a.type === "if" && a.condition.kind === "touching") a.condition.target = v as ObjectType | "any"; })}
                options={[{ v: "any", l: "anything" }, ...OBJ_TYPES.map((t) => ({ v: t, l: t }))]}
              />
            )}
            {action.condition.kind === "keyDown" && (
              <ScratchSelect
                compact
                value={action.condition.key}
                onChange={(v) => update((a) => { if (a.type === "if" && a.condition.kind === "keyDown") a.condition.key = v as KeyName; })}
                options={KEY_OPTIONS.map((k) => ({ v: k, l: k }))}
              />
            )}
          </>
        )}

        {action.type === "repeat" && (
          <ScratchNum compact value={action.times} onChange={(n) => update((a) => { if (a.type === "repeat") a.times = Math.max(1, Math.min(50, n)); })} min={1} max={50} />
        )}

        <button onClick={onRemove} className="ml-auto shrink-0 w-7 h-7 rounded-full bg-black/25 hover:bg-black/45 flex items-center justify-center text-[11px] leading-none transition-colors" title="Remove">
          ✕
        </button>
      </div>

      {/* nested actions for if / repeat — visible C-block indent well */}
      {isNest && (
        <div
          className="ml-5 pl-3 mt-2 space-y-1.5 rounded-r-lg pb-1.5"
          style={{
            borderLeft: `4px solid ${color}`,
            borderBottom: `2px solid color-mix(in srgb, ${color} 30%, transparent)`,
            backgroundColor: "color-mix(in srgb, var(--editor-bg-elevated) 60%, transparent)",
          }}
        >
          {action.actions.map((child, i) => (
            <ActionBlock
              key={i}
              objId={objId}
              ruleId={ruleId}
              path={[...path, i]}
              action={child}
              depth={0}
              onAddComment={onAddComment}
              onRemove={() =>
                update((a) => {
                  if (a.type === "if" || a.type === "repeat") a.actions.splice(i, 1);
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
      {ctxMenu && (
        <BlockContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          onClose={() => setCtxMenu(null)}
          items={[
            {
              label: "Duplicate block",
              icon: "⧉",
              onClick: () => {
                useEditor.getState().pushHistory();
                useEditor.getState().mutate((d) => {
                  const o = d.objects.find((x) => x.id === objId);
                  const r = o?.logic.find((x) => x.id === ruleId);
                  if (!r) return;
                  let list = r.actions;
                  for (let i = 0; i < path.length - 1; i++) {
                    const a = list[path[i]];
                    if (a.type === "if" || a.type === "repeat") list = a.actions;
                  }
                  const idx = path[path.length - 1];
                  const orig = list[idx];
                  if (orig) list.splice(idx + 1, 0, structuredClone(orig));
                }, { history: false });
              },
            },
            {
              label: "Add comment",
              icon: "💬",
              onClick: onAddComment,
            },
            {
              label: "Delete block",
              icon: "🗑",
              danger: true,
              onClick: onRemove,
            },
            {
              label: "Help",
              icon: "❓",
              onClick: () => {
                window.dispatchEvent(new CustomEvent("bp:focus-logic"));
              },
            },
          ]}
        />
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
    case "nextCostume": return { type };
    case "switchCostume": return { type, name: "Costume 1" };
    case "nextBackdrop": return { type };
    case "switchBackdrop": return { type, name: "Backdrop 1" };
    case "showMessage": return { type, text: "Nice!" };
    case "win": return { type, text: "You win!" };
    case "gameOver": return { type, text: "Game Over!" };
    case "if": return { type, condition: { kind: "scoreAtLeast", n: 5 }, actions: [] };
    case "repeat": return { type, times: 3, actions: [] };
    default: return { type };
  }
}

function NestedAddButton({ onAdd }: { onAdd: (t: ActionDef["type"]) => void }) {
  return (
    <select
      className="scratch-input !py-1.5 !px-3 !text-[13px] !rounded-lg min-w-36"
      value=""
      onChange={(e) => e.target.value && onAdd(e.target.value as ActionDef["type"])}
    >
      <option value="">+ add action</option>
      {Object.entries(ACTION_LABELS)
        .filter(([v]) => v !== "if")
        .map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
    </select>
  );
}

// ── event block (top of rule) ──────────────────────────────

function EventBlock({
  objId,
  rule,
  onAddComment,
}: {
  objId: string;
  rule: LogicRule;
  onAddComment: () => void;
}) {
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);
  const update = (fn: (e: EventDef) => void) =>
    useEditor.getState().mutate((d) => {
      const r = d.objects.find((x) => x.id === objId)?.logic.find((l) => l.id === rule.id);
      if (r) fn(r.event);
    });

  return (
    <div
      className="scratch-block scratch-block-top flex flex-wrap items-center gap-3 px-4 py-3 text-[15px] font-semibold text-white"
      style={{ background: "var(--scratch-events)" }}
      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); setCtxMenu({ x: e.clientX, y: e.clientY }); }}
    >
      <span className="text-[11px] opacity-70 uppercase tracking-wider shrink-0 mr-1">when</span>
      <ScratchSelect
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
        <ScratchSelect
          compact
          value={rule.event.key}
          onChange={(v) => update((e) => { if (e.type === "key") e.key = v as KeyName; })}
          options={[
            { v: "left", l: "← Left" },
            { v: "right", l: "→ Right" },
            { v: "up", l: "↑ Up" },
            { v: "down", l: "↓ Down" },
            { v: "space", l: "Space" },
          ]}
        />
      )}
      {rule.event.type === "collisionWith" && (
        <ScratchSelect
          compact
          value={rule.event.target}
          onChange={(v) => update((e) => { if (e.type === "collisionWith") e.target = v as ObjectType | "any"; })}
          options={[{ v: "any", l: "anything" }, ...OBJ_TYPES.map((t) => ({ v: t, l: `a ${t}` }))]}
        />
      )}
      {rule.event.type === "every" && (
        <>
          <ScratchNum
            compact
            value={rule.event.seconds}
            onChange={(n) => update((e) => { if (e.type === "every") e.seconds = Math.max(0.1, n); })}
            step={0.5}
            min={0.1}
            max={120}
          />
          <span className="text-[11px] opacity-50">sec</span>
        </>
      )}
      {ctxMenu && (
        <BlockContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          onClose={() => setCtxMenu(null)}
          items={[
            {
              label: "Duplicate rule",
              icon: "⧉",
              onClick: () => {
                useEditor.getState().pushHistory();
                useEditor.getState().mutate((d) => {
                  const o = d.objects.find((x) => x.id === objId);
                  const idx = o?.logic.findIndex((l) => l.id === rule.id) ?? -1;
                  if (o && idx >= 0) {
                    const copy = structuredClone(o.logic[idx]);
                    copy.id = uid("r");
                    o.logic.splice(idx + 1, 0, copy);
                  }
                }, { history: false });
              },
            },
            {
              label: "Add comment",
              icon: "💬",
              onClick: onAddComment,
            },
            {
              label: "Delete rule",
              icon: "🗑",
              danger: true,
              onClick: () => useEditor.getState().deleteRule(objId, rule.id),
            },
            {
              label: "Help",
              icon: "❓",
              onClick: () => {
                window.dispatchEvent(new CustomEvent("bp:focus-logic"));
              },
            },
          ]}
        />
      )}
    </div>
  );
}

// ── block comment — Scratch-style yellow sticky note ────────

function BlockComment({
  objId,
  rule,
  initialFocus,
}: {
  objId: string;
  rule: LogicRule;
  initialFocus?: boolean;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!initialFocus) return;
    setCollapsed(false);
    const t = setTimeout(() => {
      const ta = taRef.current;
      if (ta) {
        ta.focus();
        const end = ta.value.length;
        ta.setSelectionRange(end, end);
      }
    }, 30);
    return () => clearTimeout(t);
  }, [initialFocus]);

  if (collapsed && (rule.comment ?? "").trim()) {
    return (
      <button
        className="bp-note-min"
        title="Open comment"
        aria-label="Open comment"
        onClick={() => setCollapsed(false)}
      />
    );
  }

  const hasText = (rule.comment ?? "").trim() !== "";

  return (
    <div className="bp-note">
      <textarea
        ref={taRef}
        rows={hasText ? 2 : 1}
        placeholder="Add a note to remember what this script does…"
        value={rule.comment ?? ""}
        onFocus={() => useEditor.getState().pushHistory()}
        onChange={(e) => {
          const v = e.target.value;
          const { mutate } = useEditor.getState();
          mutate(
            (d) => {
              const r = d.objects.find((o) => o.id === objId)?.logic.find((l) => l.id === rule.id);
              if (!r) return;
              if (v) r.comment = v;
              else delete r.comment;
            },
            { history: false }
          );
        }}
      />
      {hasText ? (
        <button
          className="bp-note-btn"
          title="Collapse comment"
          aria-label="Collapse comment"
          onClick={() => setCollapsed(true)}
        >
          ⤢
        </button>
      ) : (
        <button
          className="bp-note-btn"
          title="Remove note"
          aria-label="Remove note"
          onClick={() => {
            const { mutate, pushHistory } = useEditor.getState();
            pushHistory();
            mutate(
              (d) => {
                const r = d.objects.find((o) => o.id === objId)?.logic.find((l) => l.id === rule.id);
                if (r) delete r.comment;
              },
              { history: false }
            );
          }}
        >
          ✕
        </button>
      )}
    </div>
  );
}

// ── main code area ──────────────────────────────────────────

export default function LogicBuilder() {
  const doc = useEditor((s) => s.doc);
  const selection = useEditor((s) => s.selection);
  const activeLogicObject = useEditor((s) => s.activeLogicObject);
  const dragBlock = useEditor((s) => s.dragBlock);
  // Which rule stack the pointer is hovering during a drag (= snap target).
  const [dropRuleId, setDropRuleId] = useState<string | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);
  // Scripts-canvas zoom (Scratch-style, bottom-left) + tidy layout.
  const [zoom, setZoom] = useState(1);
  const [tidy, setTidy] = useState(false);
  // Rule whose just-added comment note should autofocus.
  const [commentFocusId, setCommentFocusId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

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

  // Clear transient drag/snap state if a drag ends outside the canvas
  // (drop on another panel, or cancel) so ghost/rings never linger.
  useEffect(() => {
    const onGlobalDragEnd = () => {
      setDropRuleId(null);
      useEditor.getState().setDragBlock(null);
    };
    window.addEventListener("dragend", onGlobalDragEnd);
    window.addEventListener("drop", onGlobalDragEnd);
    return () => {
      window.removeEventListener("dragend", onGlobalDragEnd);
      window.removeEventListener("drop", onGlobalDragEnd);
    };
  }, []);

  // Fit the scaled content into the same scroll box: reset to natural
  // layout, measure, then size the wrapper to natural/zoom so scrollbars
  // still reach everything after scaling.
  const resizeForZoom = useCallback((z: number) => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;
    wrapper.style.transform = "none";
    wrapper.style.width = "auto";
    wrapper.style.height = "auto";
    const w = Math.max(canvas.clientWidth, canvas.scrollWidth);
    const h = Math.max(canvas.clientHeight, canvas.scrollHeight);
    wrapper.style.width = `${(w / z).toFixed(1)}px`;
    wrapper.style.height = `${(h / z).toFixed(1)}px`;
    wrapper.style.transform = `scale(${z})`;
  }, []);

  // Re-measure whenever the doc grows/shrinks so the zoomed wrapper tracks.
  useEffect(() => {
    if (zoom === 1) return;
    resizeForZoom(zoom);
  }, [doc, zoom, resizeForZoom]);

  const setZoomPct = (z: number) => {
    const next = Math.max(0.5, Math.min(1.5, Math.round(z * 20) / 20));
    if (next === 1) {
      const wrapper = wrapperRef.current;
      if (wrapper) {
        wrapper.style.transform = "none";
        wrapper.style.width = "auto";
        wrapper.style.height = "auto";
      }
    } else {
      resizeForZoom(next);
    }
    setZoom(next);
  };

  const cleanupBlocks = () => {
    setTidy(true);
    requestAnimationFrame(() => canvasRef.current?.scrollTo({ top: 0, behavior: "smooth" }));
  };

  const addCommentToRule = (ruleId: string) => {
    const { mutate, pushHistory } = useEditor.getState();
    pushHistory();
    mutate(
      (d) => {
        const r = d.objects
          .find((o) => o.id === activeLogicObject)
          ?.logic.find((l) => l.id === ruleId);
        if (r && r.comment === undefined) r.comment = "";
      },
      { history: false }
    );
    setCommentFocusId(ruleId);
  };

  const active = doc?.objects.find((o) => o.id === activeLogicObject);

  return (
    <div className="flex flex-col h-full min-h-0 bg-inherit">
      {/* object selector bar */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-3 border-b border-[var(--editor-border)] shrink-0 bg-inherit/50 backdrop-blur-sm">
        <span className="label">Code for</span>
        <select
          className="scratch-input !py-1.5 !px-3 !text-[13px] max-w-44 sm:max-w-56"
          value={activeLogicObject ?? ""}
          onChange={(e) => useEditor.setState({ activeLogicObject: e.target.value })}
        >
          {!active && <option value="">— select a sprite —</option>}
          {(doc?.objects ?? []).map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        {active && (
          <button
            className="btn btn-primary btn-sm !py-1.5 !px-3 sm:!px-4 !text-[12px] sm:!text-[13px]"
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

      {/* rules — freeform Scratch-style open canvas */}
      <div className="relative flex-1 min-h-0">
      <div
        ref={canvasRef}
        className="scripts-canvas absolute inset-0 overflow-auto p-8"
        onContextMenu={(e) => {
          e.preventDefault();
          setCtxMenu({ x: e.clientX, y: e.clientY });
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
          if (dropRuleId !== null) setDropRuleId(null); // over empty canvas → new rule
        }}
        onDrop={(e) => {
          e.preventDefault();
          const raw = e.dataTransfer.getData("application/x-bliss-block");
          useEditor.getState().setDragBlock(null);
          if (!raw || !active) return;
          try {
            const block = JSON.parse(raw) as BlockDef;
            useEditor.getState().pushHistory(); // one snapshot per completed drop
            useEditor.getState().mutate(
              (d) => {
                const obj = d.objects.find((o) => o.id === active.id);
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
          } catch { /* ignore malformed drag data */ }
        }}
      >
        <div ref={wrapperRef} style={{ transformOrigin: "top left" }}>
        {!active && (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="text-5xl mb-4 opacity-30">🧩</div>
            <p className="text-[15px] text-[var(--editor-text-secondary)] leading-relaxed max-w-xs">
              Select a sprite, then click <strong className="text-[var(--editor-text-primary)]">+ When… Do…</strong> or use the palette on the left.
            </p>
          </div>
        )}
        {active?.logic.map((rule, ri) => (
          <div
            key={rule.id}
            className={`script-stack relative transition-all duration-200 ${
              rule.enabled ? "" : "opacity-40"
            } ${dropRuleId === rule.id ? "drag-snap" : ""}`}
            style={{
              // Scattered freeform positioning like Scratch — until the user
              // hits "Clean up", which arranges stacks in a neat column.
              marginLeft: `${tidy ? 0 : (ri * 40) % 120}px`,
              marginTop: `${tidy ? 0 : (ri * 28) % 80}px`,
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.dataTransfer.dropEffect = "copy";
              if (dropRuleId !== rule.id) setDropRuleId(rule.id);
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const raw = e.dataTransfer.getData("application/x-bliss-block");
              useEditor.getState().setDragBlock(null);
              setDropRuleId(null);
              if (!raw) return;
              try {
                const block = JSON.parse(raw) as BlockDef;
                useEditor.getState().pushHistory(); // one snapshot per completed drop
                useEditor.getState().mutate(
                  (d) => {
                    const obj = d.objects.find((o) => o.id === active.id);
                    if (!obj) return;
                    if (block.event) {
                      obj.logic.push({ id: uid("r"), enabled: true, event: block.event, actions: [] });
                    }
                    if (block.action) {
                      const r = obj.logic.find((l) => l.id === rule.id);
                      r?.actions.push(structuredClone(block.action));
                    }
                  },
                  { history: false }
                );
              } catch { /* ignore malformed drag data */ }
            }}
          >
            <div className="flex items-start gap-3">
              <div className="flex-1 space-y-2 min-w-0">
                {rule.comment !== undefined && (
                  <BlockComment
                    objId={active.id}
                    rule={rule}
                    initialFocus={commentFocusId === rule.id}
                  />
                )}
                <EventBlock
                  objId={active.id}
                  rule={rule}
                  onAddComment={() => addCommentToRule(rule.id)}
                />

                {rule.actions.length === 0 && (
            <p className="text-[13px] text-[var(--editor-text-secondary)] opacity-50 pl-1 italic">
              Add actions from the palette →
            </p>
                )}

                {rule.actions.map((a, i) => (
                  <ActionBlock
                    key={i}
                    objId={active.id}
                    ruleId={rule.id}
                    path={[i]}
                    action={a}
                    onAddComment={() => addCommentToRule(rule.id)}
                    onRemove={() =>
                      useEditor.getState().mutate((d) => {
                        const r = d.objects.find((x) => x.id === active.id)?.logic.find((l) => l.id === rule.id);
                        r?.actions.splice(i, 1);
                      })
                    }
                  />
                ))}
              </div>

              <div className="flex flex-col gap-1.5 shrink-0 rule-controls">
                <button
                  title={rule.enabled ? "Disable rule" : "Enable rule"}
                  onClick={() =>
                    useEditor.getState().mutate((d) => {
                      const r = d.objects.find((x) => x.id === active.id)?.logic.find((l) => l.id === rule.id);
                      if (r) r.enabled = !r.enabled;
                    })
                  }
                  className="w-8 h-8 rounded-lg bg-[var(--editor-bg-subtle)] border border-[var(--editor-border)] hover:bg-[var(--editor-border-strong)] flex items-center justify-center text-[12px] transition-colors"
                >
                  {rule.enabled ? "⏸" : "▶"}
                </button>
                <button
                  title="Delete rule"
                  onClick={() => useEditor.getState().deleteRule(active.id, rule.id)}
                  className="w-8 h-8 rounded-lg bg-[var(--editor-bg-subtle)] border border-[var(--editor-border)] text-[var(--editor-danger)] hover:bg-[var(--editor-danger-soft)] flex items-center justify-center text-[12px] transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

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

        {/* drag ghost — visible only while a palette block is in flight,
            snaps in as a new script stack under the cursor line */}
        {dragBlock && active && dropRuleId === null && (
          <div className="script-stack pointer-events-none" aria-hidden>
            <div
              className={`scratch-block min-h-0 !py-2 opacity-55 ${dragBlock.category === "events" ? "scratch-block-top" : ""}`}
              style={{ background: `var(--scratch-${dragBlock.category})` }}
            >
              {dragBlock.label}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--editor-text-secondary)] text-center mt-2">
              drop to add a new script
            </div>
          </div>
        )}
      </div>

      {/* scripts-canvas toolbar — zoom (Scratch-style, bottom-left) + tidy */}
      <div className="absolute bottom-3 left-3 z-20 bp-zoombar">
        <button onClick={() => setZoomPct(zoom - 0.25)} title="Zoom out" aria-label="Zoom out">−</button>
        <button
          className="bp-zoom-pct"
          onClick={() => setZoomPct(1)}
          title="Reset zoom to 100%"
          aria-label="Zoom 100 percent"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button onClick={() => setZoomPct(zoom + 0.25)} title="Zoom in" aria-label="Zoom in">+</button>
        <span className="bp-zoom-sep" aria-hidden />
        <button className="bp-tidy" onClick={cleanupBlocks} title="Arrange scripts in a neat column">
          🧹 Clean up
        </button>
      </div>

      {ctxMenu && (
        <BlockContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          onClose={() => setCtxMenu(null)}
          items={[
            {
              label: "Clean up blocks",
              icon: "🧹",
              onClick: cleanupBlocks,
            },
            {
              label: "Help",
              icon: "❓",
              onClick: () => {
                window.dispatchEvent(new CustomEvent("bp:focus-logic"));
              },
            },
          ]}
        />
      )}
      </div>
    </div>
    </div>
  );
}

function ActionAddRow({ onAdd }: { onAdd: (t: ActionDef["type"]) => void }) {
  return (
    <select
      className="scratch-input !py-1.5 !px-3 !text-[13px] !rounded-lg min-w-36"
      value=""
      onChange={(e) => e.target.value && onAdd(e.target.value as ActionDef["type"])}
    >
      <option value="">+ Add action</option>
      {Object.entries(ACTION_LABELS)
        .filter(([v]) => v !== "if" && v !== "repeat")
        .map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
    </select>
  );
}
