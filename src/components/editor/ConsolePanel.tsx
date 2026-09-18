"use client";

// BOTTOM dock · Console tab — runtime logs, friendly errors and
// smart pre-flight hints.

import { preflightWarnings } from "@/lib/runtimeMessages";
import { useEditor } from "@/stores/editor";

export interface ConsoleMsg {
  at: number;
  kind: "log" | "error" | "warn" | "info";
  text: string;
  tip?: string;
}

const KIND_STYLE: Record<ConsoleMsg["kind"], string> = {
  log: "text-[var(--editor-text-secondary)]",
  info: "text-[var(--editor-info)]",
  warn: "text-[var(--editor-warn)]",
  error: "text-[var(--editor-danger)]",
};

const KIND_ICON: Record<ConsoleMsg["kind"], string> = {
  log: "›",
  info: "ℹ",
  warn: "⚠️",
  error: "❌",
};

export default function ConsolePanel({ messages }: { messages: ConsoleMsg[] }) {
  const doc = useEditor((s) => s.doc);
  const warnings = doc ? preflightWarnings(doc) : [];

  return (
    <div className="h-full overflow-y-auto p-3.5 space-y-1.5 min-h-0">
      {warnings.map((w, i) => (
        <div
          key={`w${i}`}
          className="rounded-lg border border-[var(--editor-warn)] bg-[var(--editor-warn-soft)] px-3.5 py-2.5 flex gap-2.5 items-start"
        >
          <span className="text-sm">💡</span>
          <div>
            <p className="text-[13px] font-bold text-[var(--editor-warn)] leading-snug">{w.message}</p>
            {w.tip && <p className="text-xs text-[var(--editor-text-secondary)] mt-0.5 leading-relaxed">{w.tip}</p>}
          </div>
        </div>
      ))}

      {messages.length === 0 && warnings.length === 0 && (
        <p className="text-sm text-[var(--editor-text-secondary)] p-6 text-center">
          🖥 Console is quiet. Press ▶ Preview — game messages and friendly
          error hints will appear here.
        </p>
      )}

      {messages.map((m, i) => (
        <div key={i} className={`flex gap-2.5 items-start px-2 py-1 ${KIND_STYLE[m.kind]}`}>
          <span className="shrink-0 text-xs mt-0.5">{KIND_ICON[m.kind]}</span>
          <div>
            <p className="text-[12.5px] font-semibold leading-snug break-all">{m.text}</p>
            {"tip" in m && m.tip && <p className="text-[11px] opacity-80 mt-0.5">{m.tip}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
