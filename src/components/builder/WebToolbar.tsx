"use client";

// Top toolbar: project name, autosave state, device sizes, history,
// preview, export and publish.

import Link from "next/link";
import { useWebBuilder } from "@/lib/webbuilder/store";

interface Props {
  previewing: boolean;
  onTogglePreview: () => void;
  onPublish: () => void;
  onExport: () => void;
}

const DEVICES = [
  { id: "desktop", label: "Desktop", width: "100%", hint: "1440 px" },
  { id: "tablet", label: "Tablet", width: "768px", hint: "768 px" },
  { id: "phone", label: "Phone", width: "390px", hint: "390 px" },
] as const;

export default function WebToolbar({ previewing, onTogglePreview, onPublish, onExport }: Props) {
  const doc = useWebBuilder((state) => state.doc);
  const device = useWebBuilder((state) => state.device);
  const setDevice = useWebBuilder((state) => state.setDevice);
  const saveState = useWebBuilder((state) => state.saveState);
  const rename = useWebBuilder((state) => state.rename);
  const undo = useWebBuilder((state) => state.undo);
  const redo = useWebBuilder((state) => state.redo);
  const canUndo = useWebBuilder((state) => state.past.length > 0);
  const canRedo = useWebBuilder((state) => state.future.length > 0);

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
        <button type="button" className="btn btn-ghost btn-sm wb-optional" onClick={onExport}>
          Export HTML
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={onPublish}>
          Publish
        </button>
      </div>
    </header>
  );
}
