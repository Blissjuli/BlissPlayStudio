"use client";

// TOP toolbar — project identity, history, view toggles, save state,
// export & the big ▶ Preview button.

import Link from "next/link";
import { useState } from "react";
import { generateCode } from "@/lib/codegen";
import { publishGame } from "@/lib/gallery";
import { pushVersion } from "@/lib/projects";
import { useEditor } from "@/stores/editor";

function timeAgo(ts: number | null): string {
  if (!ts) return "not saved yet";
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 5) return "saved just now";
  if (s < 60) return `saved ${s}s ago`;
  return `saved ${Math.round(s / 60)}m ago`;
}

export default function Toolbar({
  onPreview,
  tutorialOpen,
  onToggleTutorial,
}: {
  onPreview: () => void;
  tutorialOpen: boolean;
  onToggleTutorial: () => void;
}) {
  const doc = useEditor((s) => s.doc);
  const dirty = useEditor((s) => s.dirty);
  const lastSavedAt = useEditor((s) => s.lastSavedAt);
  const past = useEditor((s) => s.past);
  const future = useEditor((s) => s.future);
  const [publishing, setPublishing] = useState(false);

  if (!doc) return null;

  const exportHtml = () => {
    const bundle = generateCode(doc);
    const blob = new Blob([bundle.fullDocument], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.project.name.replace(/[^\w-]+/g, "-") || "game"}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="glass border-b border-line px-3 py-2 flex items-center gap-2 shrink-0 z-30">
      <Link href="/dashboard" className="btn btn-ghost btn-sm" title="Back to dashboard">
        ←
      </Link>

      {/* project name */}
      <input
        className="bg-transparent font-extrabold text-sm px-2 py-1 rounded-lg outline-none w-44 hover:bg-white/6 focus:bg-white/8"
        value={doc.project.name}
        onFocus={() => useEditor.getState().pushHistory()}
        onChange={(e) =>
          useEditor.getState().mutate((d) => void (d.project.name = e.target.value), { history: false })
        }
      />

      <span className={`chip ${dirty ? "!text-amber" : "!text-mint"}`}>
        {dirty ? "● unsaved" : timeAgo(lastSavedAt)}
      </span>

      <div className="w-px h-6 bg-white/10 mx-1" />

      <button className="btn btn-ghost btn-icon" title="Undo (Ctrl+Z)" disabled={!past.length} onClick={() => useEditor.getState().undo()}>
        ↶
      </button>
      <button className="btn btn-ghost btn-icon" title="Redo (Ctrl+Y)" disabled={!future.length} onClick={() => useEditor.getState().redo()}>
        ↷
      </button>
      <button
        className="btn btn-ghost btn-icon"
        title="Save a version snapshot"
        onClick={() => pushVersion(doc.project.id, "manual save", doc)}
      >
        🕘
      </button>

      <div className="ml-auto flex items-center gap-2">
          <button
            className="btn btn-ghost btn-sm"
            disabled={publishing}
            onClick={async () => {
              if (!doc) return;
              setPublishing(true);
              try {
                await publishGame(doc, "Builder");
                alert("Published! Your game is now on the gallery.");
              } catch { alert("Publish failed — try again."); }
              setPublishing(false);
            }}
            title="Publish to community gallery"
          >
            🌍 Publish
          </button>
        <button
          className={`btn btn-sm ${tutorialOpen ? "btn-primary" : "btn-ghost"}`}
          onClick={onToggleTutorial}
          title="Beginner tutorial missions"
        >
          🎓 Tutorial
        </button>
        <button className="btn btn-ghost btn-sm" onClick={exportHtml} title="Download as standalone .html">
          ⬇ Export
        </button>
        <button className="btn btn-primary btn-sm !px-5" onClick={onPreview} title="Play your game">
          ▶ Preview
        </button>
      </div>
    </div>
  );
}
