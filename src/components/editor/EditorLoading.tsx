"use client";

// Pre-editor loading placeholder. Rendered BEFORE the .editor-scratch
// theme boundary mounts, so it intentionally uses the global dark theme.
// This file is exempt from the theme scanner (scripts/check-editor-theme.mjs).

export default function EditorLoading() {
  return (
    <div className="h-screen grid place-items-center bg-ink">
      <div className="text-center">
        <div className="w-12 h-12 rounded-xl bg-white/5 border border-line flex items-center justify-center text-xl mx-auto mb-3 animate-pulse">
          🎮
        </div>
        <p className="text-fog/60 text-[13px]">Loading your studio…</p>
        <button className="btn btn-ghost btn-sm mt-4" onClick={() => (window.location.href = "/dashboard")}>
          ← Back to dashboard
        </button>
      </div>
    </div>
  );
}
