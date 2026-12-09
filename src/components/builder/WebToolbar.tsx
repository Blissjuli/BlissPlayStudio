"use client";

// Top toolbar: project name, autosave state, device sizes, history,
// preview, Page Doctor, sharing, export and project files.

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useWebBuilder } from "@/lib/webbuilder/store";
import A11yMenu from "@/components/site/A11yMenu";

interface Props {
  previewing: boolean;
  onTogglePreview: () => void;
  onDoctor: () => void;
  doctorScore: number | null;
  onShare: () => void;
  onExport: () => void;
  onSaveProject: () => void;
  onOpenProject: (file: File) => void;
  fileBusy?: boolean;
  readText: string;
  onAchievements: () => void;
  onChallenge: () => void;
  earnedCount: number;
}

const DEVICES = [
  { id: "desktop", label: "Desktop", width: "100%", hint: "1440 px" },
  { id: "tablet", label: "Tablet", width: "768px", hint: "768 px" },
  { id: "phone", label: "Phone", width: "390px", hint: "390 px" },
] as const;

export default function WebToolbar({
  previewing,
  onTogglePreview,
  onDoctor,
  doctorScore,
  onShare,
  onExport,
  onSaveProject,
  onOpenProject,
  fileBusy,
  readText,
  onAchievements,
  onChallenge,
  earnedCount,
}: Props) {
  const doc = useWebBuilder((state) => state.doc);
  const device = useWebBuilder((state) => state.device);
  const setDevice = useWebBuilder((state) => state.setDevice);
  const saveState = useWebBuilder((state) => state.saveState);
  const rename = useWebBuilder((state) => state.rename);
  const undo = useWebBuilder((state) => state.undo);
  const redo = useWebBuilder((state) => state.redo);
  const canUndo = useWebBuilder((state) => state.past.length > 0);
  const canRedo = useWebBuilder((state) => state.future.length > 0);

  const menuRef = useRef<HTMLDetailsElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const closeMenu = () => {
    if (menuRef.current) menuRef.current.open = false;
  };

  // Close the menu when clicking elsewhere or pressing Escape.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Node && !menuRef.current?.contains(target)) closeMenu();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!doc) return null;

  return (
    <header className="wb-toolbar">
      <div className="wb-toolbar-left">
        <Link href="/dashboard/new" className="btn btn-ghost btn-sm wb-back" aria-label="Back to templates">
          ←
        </Link>
        <div className="wb-title">
          <label className="sr-only" htmlFor="wb-project-name">
            Project name
          </label>
          <input
            id="wb-project-name"
            className="wb-title-input"
            value={doc.name}
            maxLength={80}
            onChange={(event) => rename(event.target.value)}
            onBlur={(event) => {
              if (!event.target.value.trim()) rename("Untitled page");
            }}
          />
          <span className={`wb-save wb-save-${saveState}`} role="status" aria-live="polite">
            <span className="wb-save-dot" />
            <span className="wb-save-label">
              {saveState === "saved" ? "Saved locally" : saveState === "saving" ? "Saving…" : "Save failed"}
            </span>
          </span>
        </div>
      </div>

      <div className="wb-toolbar-mid">
        <div className="wb-devices" role="group" aria-label="Preview width">
          {DEVICES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`wb-device${device === item.id ? " is-active" : ""}`}
              aria-pressed={device === item.id}
              title={`${item.label} · ${item.hint}`}
              onClick={() => setDevice(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="wb-toolbar-right">
        <button
          type="button"
          className="btn btn-ghost btn-sm wb-optional"
          onClick={undo}
          disabled={!canUndo}
          title="Undo (Ctrl/Cmd + Z)"
        >
          Undo
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm wb-optional"
          onClick={redo}
          disabled={!canRedo}
          title="Redo (Ctrl/Cmd + Shift + Z)"
        >
          Redo
        </button>
        <button
          type="button"
          className={`btn btn-ghost btn-sm${previewing ? " is-on" : ""}`}
          aria-pressed={previewing}
          onClick={onTogglePreview}
        >
          {previewing ? "Edit" : "Preview"}
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-sm wb-doctor-btn"
          onClick={onDoctor}
          data-testid="open-doctor"
          title="Check labels, alt text, headings and buttons"
        >
          <span aria-hidden="true">🩺</span> Doctor
          {doctorScore !== null && <span className="wb-doctor-pill">{doctorScore}</span>}
        </button>

        <details className="wb-menu" ref={menuRef}>
          <summary className="btn btn-ghost btn-sm" aria-label="File menu">
            File <span aria-hidden="true">▾</span>
          </summary>
          <div className="wb-menu-panel" role="menu" aria-label="Project file">
            <button
              type="button"
              role="menuitem"
              className="wb-menu-item"
              disabled={fileBusy}
              onClick={() => {
                closeMenu();
                onSaveProject();
              }}
            >
              <span className="wb-menu-title">Save project file</span>
              <span className="wb-menu-hint">.blissweb — open it later to keep editing</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="wb-menu-item"
              disabled={fileBusy}
              onClick={() => {
                closeMenu();
                fileRef.current?.click();
              }}
            >
              <span className="wb-menu-title">{fileBusy ? "Opening…" : "Open project file…"}</span>
              <span className="wb-menu-hint">.blissweb or .json from your computer</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="wb-menu-item"
              onClick={() => {
                closeMenu();
                onAchievements();
              }}
            >
              <span className="wb-menu-title">Badges &amp; certificate</span>
              <span className="wb-menu-hint">See earned badges and print your proof</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="wb-menu-item"
              onClick={() => {
                closeMenu();
                onChallenge();
              }}
            >
              <span className="wb-menu-title">Classroom challenge…</span>
              <span className="wb-menu-hint">Link and QR for a no-sign-in task</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="wb-menu-item"
              onClick={() => {
                closeMenu();
                onExport();
              }}
            >
              <span className="wb-menu-title">Export…</span>
              <span className="wb-menu-hint">ZIP, folder, .blissweb or one HTML file</span>
            </button>
          </div>
        </details>

        <input
          ref={fileRef}
          type="file"
          aria-label="Open a .blissweb project file"
          accept=".blissweb,.json,application/json"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onOpenProject(file);
          }}
        />

        <button
          type="button"
          className="btn btn-ghost btn-sm wb-optional"
          onClick={onAchievements}
          data-testid="open-achievements"
          title="Badges and printable certificate"
        >
          <span aria-hidden="true">🏅</span> Badges
          <span className="wb-doctor-pill">{earnedCount}</span>
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm wb-optional"
          onClick={onChallenge}
          data-testid="open-challenge"
          title="Create a no-sign-in classroom task from this page"
        >
          <span aria-hidden="true">🎯</span> Challenge
        </button>
        <A11yMenu readText={readText} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={onShare} data-testid="open-share">
          Share
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={onExport} data-testid="open-export">
          Export
        </button>
      </div>
    </header>
  );
}
