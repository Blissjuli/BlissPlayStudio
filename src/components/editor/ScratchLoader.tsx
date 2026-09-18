// Scratch-style loading screen for the editor route.
// Server-safe presentational markup (no hooks) — shown by the App
// Router's loading.tsx while the fully client-rendered editor hydrates,
// so the palette / stage / canvas never flash unstyled.

import type { CSSProperties } from "react";

const LOADER_BLOCKS = [
  { label: "when game starts",    color: "#ffbf00" },
  { label: "move right 10 px",    color: "#4c97ff" },
  { label: "if score ≥ 5",         color: "#ffab19" },
  { label: "say Hello!",          color: "#9966ff" },
  { label: "play pop",             color: "#cf63cf" },
  { label: "change score +1",      color: "#ff8c1a" },
];

export default function ScratchLoader() {
  return (
    <div
      className="h-dvh grid place-items-center bg-[var(--editor-bg-subtle)] text-[var(--editor-text-primary)]"
      style={
        {
          // Self-contained light theme — the exact tokens the .editor-scratch
          // boundary will define once the editor hydrates.
          "--editor-bg-subtle": "#eceff3",
          "--editor-bg-elevated": "#ffffff",
          "--editor-bg-sunken": "#f4f6f6",
          "--editor-border": "#d8dce6",
          "--editor-text-primary": "#1e1e2e",
          "--editor-text-secondary": "#55576b",
        } as CSSProperties
      }
    >
      {/* faux editor frame: palette rail · scripts · stage */}
      <div className="w-full max-w-3xl px-6 flex flex-col items-center">
        <div className="flex items-center gap-3 mb-8 w-full justify-center">
          <span className="scratch-run-logo">🕹️</span>
          <span className="text-xl font-black tracking-tight">BlissPlay Studio</span>
        </div>

        {/* skeleton editor panels */}
        <div className="w-full rounded-2xl border border-[var(--editor-border)] bg-[var(--editor-bg-elevated)] overflow-hidden shadow-2xl">
          <div className="h-10 flex items-center gap-2 px-4 border-b border-[var(--editor-border)] bg-[var(--editor-bg-subtle)]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56] animate-pulse" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e] animate-pulse" style={{ animationDelay: "150ms" }} />
            <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f] animate-pulse" style={{ animationDelay: "300ms" }} />
            <span className="ml-3 text-[11px] font-bold tracking-wider text-[var(--editor-text-secondary)]">
              loading project…
            </span>
          </div>

          <div className="flex">
            {/* palette rail skeleton */}
            <div className="hidden sm:flex flex-col items-center gap-2 px-3 py-4 border-r border-[var(--editor-border)] bg-[var(--editor-bg-subtle)]">
              {["#ffbf00", "#4c97ff", "#9966ff", "#cf63cf", "#ffab19", "#ff8c1a"].map((c, i) => (
                <span
                  key={c}
                  className="w-9 h-9 rounded-full animate-pulse"
                  style={{ background: c, animationDelay: `${i * 120}ms`, opacity: 0.85 }}
                />
              ))}
            </div>

            {/* scripts canvas + falling blocks */}
            <div className="flex-1 p-5 sm:p-6 bg-[var(--editor-bg-sunken,var(--editor-bg-elevated))]">
              <div className="space-y-3 max-w-sm">
                {LOADER_BLOCKS.map((b, i) => (
                  <div
                    key={b.label}
                    className="scratch-block scratch-block-top h-9 flex items-center px-3 text-[13px] font-semibold text-white"
                    style={{
                      background: b.color,
                      animation: "bpBlockFall 0.6s cubic-bezier(0.22, 1, 0.36, 1) both",
                      animationDelay: `${i * 140}ms`,
                      boxShadow: "0 3px 6px rgba(0,0,0,0.25)",
                    }}
                  >
                    {b.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <p className="mt-6 text-[12px] font-bold tracking-widest uppercase text-[var(--editor-text-secondary)] animate-pulse">
          building your blocks…
        </p>
      </div>
    </div>
  );
}

export const loaderBlockFall = `
@keyframes bpBlockFall {
  from { opacity: 0; transform: translateY(-14px) scale(0.98); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}
`;