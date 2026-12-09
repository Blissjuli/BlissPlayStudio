"use client";

// TOP toolbar — project identity, history, view toggles, save state,
// export & the big ▶ Preview button.

import Link from "next/link";
import { useState } from "react";
import { generateCode } from "@/lib/codegen";
import { makeCodegenDoc } from "@/lib/blockCompiler";
import { publishGame } from "@/lib/gallery";
import { pushVersion } from "@/lib/projects";
import { useEditor } from "@/stores/editor";
import { useAuth } from "@/stores/auth";

function timeAgo(ts: number | null): string {
  if (!ts) return "not saved yet";
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 5) return "saved just now";
  if (s < 60) return `saved ${s}s ago`;
  return `saved ${Math.round(s / 60)}m ago`;
}

export default function Toolbar({
  onPreview,
  codeOpen,
  onToggleCode,
  stageOpen,
  onToggleStage,
  tutorialOpen,
  onToggleTutorial,
}: {
  onPreview: () => void;
  codeOpen: boolean;
  onToggleCode: () => void;
  stageOpen: boolean;
  onToggleStage: () => void;
  tutorialOpen: boolean;
  onToggleTutorial: () => void;
}) {
  const doc = useEditor((s) => s.doc);
  const dirty = useEditor((s) => s.dirty);
  const lastSavedAt = useEditor((s) => s.lastSavedAt);
  const past = useEditor((s) => s.past);
  const future = useEditor((s) => s.future);
  const user = useAuth((s) => s.user);
  const authReady = useAuth((s) => s.ready);
  const [publishing, setPublishing] = useState(false);

  if (!doc) return null;

  const exportHtml = () => {
    const bundle = generateCode(makeCodegenDoc(doc));
    const blob = new Blob([bundle.fullDocument], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.project.name.replace(/[^\w-]+/g, "-") || "game"}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runGame = () => window.dispatchEvent(new CustomEvent("bp:green-flag"));
  const stopGame = () => window.dispatchEvent(new CustomEvent("bp:stop-game"));

  return (
    <div className="bg-[var(--editor-bg-elevated)] border-b border-[var(--editor-border)] px-2 sm:px-3 py-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 shrink-0 z-30">
      {/* Scratch run controls — literal green flag pennant + red stop */}
      <div className="flex items-center gap-1.5 pr-1 border-r border-[var(--editor-border)] mr-1">
        <button className="scratch-flag scratch-flag-green" title="Run game" onClick={runGame}>
          <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden>
            <g fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5.5 2.5v19" />
              <path d="M5.5 4l13 4.6-13 4.6z" fill="#fff" stroke="none" />
              <path d="M5.5 4l13 4.6-13 4.6z" fill="rgba(0,0,0,0.12)" stroke="none" transform="translate(1.4 1.6)" opacity="0.35" />
            </g>
          </svg>
        </button>
        <button className="scratch-flag scratch-flag-stop" title="Stop game" onClick={stopGame}>
          <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden>
            <rect x="8" y="8" width="8" height="8" rx="2.2" fill="#fff" />
          </svg>
        </button>
      </div>

      <Link href="/dashboard" className="btn btn-ghost btn-icon" title="Back to dashboard">
        ←
      </Link>

      {/* project name */}
      <input
        aria-label="Project name"
        className="bg-transparent font-extrabold text-sm px-2 py-1 rounded-lg outline-none w-28 sm:w-44 border border-transparent hover:border-[var(--editor-border)] focus:border-[var(--editor-border-strong)] text-[var(--editor-text-primary)]"
        value={doc.project.name}
        onFocus={() => useEditor.getState().pushHistory()}
        onChange={(e) =>
          useEditor.getState().mutate((d) => void (d.project.name = e.target.value), { history: false })
        }
      />

      <span className={`chip ${dirty ? "!text-[var(--editor-warn)]" : "!text-[var(--editor-accent-ok)]"} hidden md:inline-flex`}>
        {dirty ? "● unsaved" : timeAgo(lastSavedAt)}
      </span>

      <div className="hidden sm:block w-px h-6 bg-[var(--editor-border)] mx-1" />

      <button className="btn btn-ghost btn-icon" title="Undo (Ctrl+Z)" disabled={!past.length} onClick={() => useEditor.getState().undo()}>
        ↶
      </button>
      <button className="btn btn-ghost btn-icon" title="Redo (Ctrl+Y)" disabled={!future.length} onClick={() => useEditor.getState().redo()}>
        ↷
      </button>
      <button
        className="btn btn-ghost btn-icon hidden sm:inline-flex"
        title="Save a version snapshot"
        onClick={() => pushVersion(doc.project.id, "manual save", doc)}
      >
        🕘
      </button>

      <div className="ml-auto flex flex-wrap items-center gap-x-1.5 gap-y-1.5 justify-end">
          <button
            className="btn btn-ghost btn-sm hidden lg:inline-flex"
            disabled={publishing || !authReady}
            title={authReady ? "Publish to community gallery" : "Signing you in…"}
            onClick={async () => {
              if (!doc) return;
              setPublishing(true);
              try {
                const res = await publishGame(doc, user?.displayName || "Builder");
                if (res.shared) {
                  alert("Published! Your game is now live on the community gallery for everyone.");
                } else if (res.reason === "cloud-error") {
                  alert(`Saved on this device, but sharing failed:\n${res.cloudError ?? "unknown error"}`);
                } else if (res.reason === "not-signed-in") {
                  alert("Saved on this device. Sign in to share your game with everyone.");
                } else {
                  alert("Saved on this device. You're offline, so it isn't shared yet.");
                }
              } catch { alert("Publish failed — try again."); }
              setPublishing(false);
            }}
          >
            🌍 Publish
          </button>
        <button
          className={`btn btn-sm md:hidden ${stageOpen ? "btn-ghost !text-[var(--editor-accent-text)] border-[var(--editor-accent)] bg-[var(--editor-accent-soft)]" : "btn-ghost"}`}
          onClick={onToggleStage}
          title="Toggle stage view"
        >
          🎬
        </button>
        <button
          className={`btn btn-sm ${codeOpen ? "btn-ghost !text-[var(--editor-accent-text)] border-[var(--editor-accent)] bg-[var(--editor-accent-soft)]" : "btn-ghost"}`}
          onClick={onToggleCode}
          title="View the generated HTML / CSS / JS"
        >
          {"</>"} Code
        </button>
        <button
          className={`btn btn-sm ${tutorialOpen ? "btn-ghost !text-[var(--editor-accent-text)] border-[var(--editor-accent)] bg-[var(--editor-accent-soft)]" : "btn-ghost"} hidden sm:inline-flex`}
          onClick={onToggleTutorial}
          title="Beginner tutorial missions"
        >
          🎓 Tutorial
        </button>
        <button className="btn btn-ghost btn-sm hidden sm:inline-flex" onClick={exportHtml} title="Download as standalone .html">
          ⬇ Export
        </button>
        <button className="btn btn-run btn-sm !px-4" onClick={onPreview} title="Play your game">
          ▶ Preview
        </button>
      </div>
    </div>
  );
}
