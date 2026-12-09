"use client";

// RIGHT column — Scratch-style sprite info bar, always above the stage.
// [thumbnail] [name] | x: y: | show/hide | size % | direction dial.
// Persistent: when nothing is selected the controls render empty/disabled,
// exactly like Scratch's bar.

import { useEditor } from "@/stores/editor";
import { scaleOf } from "@/lib/defaults";
import type { GameObject, ObjectType } from "@/lib/types";

const TYPE_ICONS: Record<ObjectType, string> = {
  player: "🐱",
  enemy: "👻",
  platform: "🧱",
  coin: "🪙",
  text: "💬",
  button: "🔘",
  shape: "⭐",
};

const DIRECTION_LABELS: Record<number, string> = {
  0: "right",
  90: "up",
  180: "left",
  270: "down",
};

/** Real eye (sprite visible) / eye-slash (hidden) icons — inline SVG, no emoji. */
function EyeIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="w-[15px] h-[15px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {hidden ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
          <path d="M9.9 5.2A10.6 10.6 0 0 1 12 5c3.5 0 6.6 2.6 8.2 5.6.4.8.4 1.8 0 2.6a13.7 13.7 0 0 1-2 2.9" />
          <path d="M6.1 7.5A10.6 10.6 0 0 0 3.8 10.6c-.4.8-.4 1.8 0 2.6C5.4 16.4 8.5 19 12 19c1.2 0 2.3-.3 3.4-.8" />
        </>
      ) : (
        <>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );
}

/** Direction dial arrow — points the way the sprite faces. */
function DirectionArrow({ deg }: { deg: number }) {
  return (
    <span className="absolute inset-0" style={{ transform: `rotate(${deg}deg)` }}>
      <svg viewBox="0 0 24 24" className="absolute left-1/2 top-1 -translate-x-1/2 w-2.5 h-2.5" fill="currentColor" aria-hidden="true">
        <path d="M12 3l3 6h-2v6h-2V9H9z" />
      </svg>
    </span>
  );
}

function NumField({
  value,
  onFocus,
  onChange,
  min,
  max,
  step,
  suffix,
  title,
  disabled,
}: {
  value: number;
  onFocus: () => void;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  title?: string;
  disabled?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] text-[var(--editor-text-secondary)]">
      {title ? <span className="font-bold uppercase">{title}</span> : null}
      <input
        type="number"
        aria-label={title}
        className="w-11 text-[11px] text-center bg-[var(--editor-input-bg)] border border-[var(--editor-input-border)] rounded-md py-0.5 text-[var(--editor-text-primary)] outline-none focus:border-[var(--editor-accent)] disabled:opacity-40"
        value={value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onFocus={onFocus}
        onChange={(e) => {
          const n = parseFloat(e.target.value);
          if (!Number.isNaN(n)) onChange(n);
        }}
      />
      {suffix && <span>{suffix}</span>}
    </span>
  );
}

export default function SpriteInfoBar() {
  const doc = useEditor((s) => s.doc);
  const selection = useEditor((s) => s.selection);
  if (!doc) return null;

  const obj: GameObject | null = doc.objects.find((o) => o.id === selection[0]) ?? null;

  const patch = (fn: (o: GameObject) => void) => {
    if (!obj) return;
    useEditor.getState().updateObjects([obj.id], fn, false);
  };
  const startEdit = () => {
    if (!obj) return;
    useEditor.getState().pushHistory();
  };

  const size = obj ? scaleOf(obj) : 100;
  const dirDeg = obj ? ((obj.rotation % 360) + 360) % 360 : 0;
  const sc = obj ? scaleOf(obj) / 100 : 1;

  return (
    <div className="flex items-center gap-2 flex-wrap px-3 py-1.5 min-h-[42px] bg-[var(--editor-bg-elevated)] border-b border-[var(--editor-border)]">
      {/* thumbnail */}
      <div
        className="w-8 h-8 shrink-0 rounded-md flex items-center justify-center text-sm border border-[var(--editor-border)] overflow-hidden bg-[var(--editor-bg-subtle)]"
        style={{
          opacity: obj?.hidden ? 0.35 : 1,
        }}
        title={obj ? obj.name : "No sprite selected"}
      >
        {obj ? (
          <span
            className="w-6 h-6 rounded-md flex items-center justify-center"
            style={{
              background: obj.style.fill !== "transparent" ? obj.style.fill : "var(--editor-bg-sunken)",
            }}
          >
            <span className="leading-none" style={{ transform: `rotate(${obj.rotation}deg) scale(${sc})`, display: "inline-block" }}>
              {obj.type === "text" || obj.type === "button" ? obj.style.text?.slice(0, 1) || TYPE_ICONS[obj.type] : TYPE_ICONS[obj.type]}
            </span>
          </span>
        ) : (
          <svg viewBox="0 0 24 24" className="w-4 h-4 text-[var(--editor-text-muted)]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 20a7 7 0 0 1 14 0" strokeLinecap="round" />
          </svg>
        )}
      </div>

      {/* name */}
      <input
        aria-label="Sprite name"
        className="w-[76px] text-[11px] font-semibold bg-[var(--editor-input-bg)] border border-[var(--editor-input-border)] rounded-md px-1.5 py-0.5 text-[var(--editor-text-primary)] outline-none focus:border-[var(--editor-accent)] disabled:opacity-40"
        value={obj?.name ?? ""}
        disabled={!obj}
        placeholder="Sprite"
        onFocus={startEdit}
        onChange={(e) => patch((o) => void (o.name = e.target.value))}
        title="Sprite name"
      />

      <div className="w-px h-5 bg-[var(--editor-border)] shrink-0" />

      {/* x / y */}
      <NumField title="x" value={Math.round(obj?.x ?? 0)} disabled={!obj} onFocus={startEdit} onChange={(n) => patch((o) => void (o.x = Math.round(n)))} />
      <NumField title="y" value={Math.round(obj?.y ?? 0)} disabled={!obj} onFocus={startEdit} onChange={(n) => patch((o) => void (o.y = Math.round(n)))} />

      <div className="w-px h-5 bg-[var(--editor-border)] shrink-0" />

      {/* show / hide */}
      <button
        key={obj?.id ?? "none"}
        disabled={!obj}
        onClick={() => {
          if (!obj) return;
          useEditor.getState().pushHistory();
          patch((o) => {
            o.hidden = !o.hidden;
          });
        }}
        title={obj ? (obj.hidden ? "Show sprite" : "Hide sprite") : "No sprite selected"}
        className="w-7 h-7 rounded-md flex items-center justify-center border border-[var(--editor-input-border)] bg-[var(--editor-input-bg)] text-[var(--editor-text-secondary)] hover:bg-[var(--editor-bg-subtle)] hover:text-[var(--editor-text-primary)] transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
      >
        {obj?.hidden ? <EyeIcon hidden /> : <EyeIcon hidden={false} />}
      </button>

      {/* size % */}
      <NumField title="size" value={Math.round(size)} suffix="%" disabled={!obj} onFocus={startEdit} onChange={(n) => patch((o) => void (o.scale = Math.max(10, Math.min(400, Math.round(n)))))} min={10} max={400} step={10} />

      <div className="w-px h-5 bg-[var(--editor-border)] shrink-0" />

      {/* direction — dial + degrees */}
      {obj ? (
        <span className="inline-flex items-center gap-1.5" title="Direction (0 = right, 90 = up)">
          <span className="relative block w-6 h-6 rounded-full border border-[var(--editor-input-border)] bg-[var(--editor-input-bg)] text-[var(--editor-accent)] shrink-0">
            <span className="absolute inset-1 rounded-full border border-[var(--editor-border)]" />
            <DirectionArrow deg={dirDeg} />
          </span>
          <input
            type="number"
            aria-label="Direction in degrees"
            className="w-11 text-[11px] text-center bg-[var(--editor-input-bg)] border border-[var(--editor-input-border)] rounded-md py-0.5 text-[var(--editor-text-primary)] outline-none focus:border-[var(--editor-accent)]"
            value={dirDeg}
            min={0}
            max={360}
            step={15}
            onFocus={startEdit}
            onChange={(e) => {
              const n = parseFloat(e.target.value);
              if (!Number.isNaN(n)) patch((o) => void (o.rotation = ((n % 360) + 360) % 360));
            }}
          />
          <span className="text-[10px] text-[var(--editor-text-secondary)] hidden xl:inline">
            {DIRECTION_LABELS[dirDeg] ?? `${dirDeg}°`}
          </span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 opacity-40" title="No sprite selected">
          <span className="relative block w-6 h-6 rounded-full border border-[var(--editor-input-border)] bg-[var(--editor-input-bg)] text-[var(--editor-accent)] shrink-0">
            <span className="absolute inset-1 rounded-full border border-[var(--editor-border)]" />
            <DirectionArrow deg={0} />
          </span>
          <span className="text-[10px] text-[var(--editor-text-secondary)]">0°</span>
        </span>
      )}
    </div>
  );
}