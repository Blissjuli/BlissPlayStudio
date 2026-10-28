"use client";

import { useState } from "react";

export interface CodeDraft {
  html: string;
  css: string;
  js: string;
}

interface LabCodeEditorProps {
  draft: CodeDraft;
  onChange: (tab: keyof CodeDraft, value: string) => void;
  onParse: () => void;
  onBack: () => void;
  note: string | null;
  warnings: string[];
}

const TABS: Array<{ id: keyof CodeDraft; label: string; hint: string }> = [
  { id: "html", label: "HTML", hint: "Structure" },
  { id: "css", label: "CSS", hint: "Style" },
  { id: "js", label: "JS", hint: "Behaviour" },
];

export default function LabCodeEditor({
  draft,
  onChange,
  onParse,
  onBack,
  note,
  warnings,
}: LabCodeEditorProps) {
  const [tab, setTab] = useState<keyof CodeDraft>("html");
  const value = draft[tab];

  return (
    <section className="lab-canvas lab-editor" aria-label="Edit code">
      <div className="lab-panel-head lab-canvas-head">
        <div>
          <h2 className="lab-panel-title">Edit code</h2>
          <p className="lab-panel-sub">
            Real code, live preview. Turn it back into blocks whenever you like.
          </p>
        </div>
        <div className="lab-canvas-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
            ← Blocks
          </button>
        </div>
      </div>

      <div className="lab-tabs" role="tablist" aria-label="Code editors">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`lab-edit-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`lab-edit-panel-${item.id}`}
            className={`lab-tab ${tab === item.id ? "is-active" : ""}`}
            onClick={() => setTab(item.id)}
            title={item.hint}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        className="lab-edit-wrap"
        id={`lab-edit-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`lab-edit-tab-${tab}`}
      >
        <label className="sr-only" htmlFor={`lab-edit-input-${tab}`}>
          {tab.toUpperCase()} code
        </label>
        <textarea
          id={`lab-edit-input-${tab}`}
          className="lab-code-input"
          value={value}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          onChange={(event) => onChange(tab, event.target.value)}
        />
        <div className="lab-edit-foot">
          <span>{value.length} characters</span>
          <span>Unknown code is ignored safely when converting.</span>
        </div>
      </div>

      {note && (
        <p className="lab-parse-note" role="status">
          {note}
        </p>
      )}
      {warnings.length > 0 && (
        <ul className="lab-warnings" aria-label="Conversion notes">
          {warnings.slice(0, 4).map((warning, index) => (
            <li key={index}>💡 {warning}</li>
          ))}
        </ul>
      )}

      <div className="lab-edit-actions">
        <button type="button" className="btn btn-primary" onClick={onParse}>
          Turn code into blocks
        </button>
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Cancel
        </button>
      </div>
      <p className="lab-canvas-help">
        Tip: keep the tags and property names exactly as they are. The converter
        rebuilds matching blocks and skips anything it does not know.
      </p>
    </section>
  );
}
