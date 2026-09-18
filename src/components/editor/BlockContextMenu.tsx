"use client";

// Right-click context menu on logic blocks — Scratch-style:
// Duplicate, Delete, Add Comment, Help

import { useEffect, useRef } from "react";

export interface ContextMenuItem {
  label: string;
  icon?: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

interface Props {
  items: ContextMenuItem[];
  x: number;
  y: number;
  onClose: () => void;
}

export default function BlockContextMenu({ items, x, y, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="fixed z-[200] min-w-[160px] py-1 rounded-xl border border-[var(--editor-border-strong)] bg-[var(--editor-bg-elevated)] shadow-2xl pop-in"
      style={{ left: x, top: y }}
    >
      {items.map((item, i) => (
        <button
          key={i}
          disabled={item.disabled}
          onClick={() => {
            item.onClick();
            onClose();
          }}
          className={`w-full text-left px-3 py-2 text-[12px] font-medium flex items-center gap-2 transition-colors ${
            item.disabled
              ? "text-[var(--editor-text-secondary)] opacity-40 cursor-not-allowed"
              : item.danger
                ? "text-[var(--editor-danger)] hover:bg-[var(--editor-danger-soft)]"
                : "text-[var(--editor-text-primary)] hover:bg-[var(--editor-bg-subtle)]"
          }`}
        >
          {item.icon && <span className="text-[11px] opacity-70">{item.icon}</span>}
          {item.label}
        </button>
      ))}
    </div>
  );
}
