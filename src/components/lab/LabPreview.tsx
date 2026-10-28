"use client";

// Live, sandboxed preview plus the real generated code tabs.
// The iframe has an opaque origin (no same-origin flag), a strict CSP
// and a 12-second watchdog, so a runaway child script cannot hang the
// studio or reach the app's data.

import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildPreviewDocument,
  buildStoppedDocument,
  buildWebsiteDocument,
} from "@/lib/lab/compile";
import type { LabCompileResult } from "@/lib/lab/types";

export type CodeTab = "html" | "css" | "js";
type PreviewTab = "preview" | CodeTab;

interface LabPreviewProps {
  compiled: LabCompileResult;
  title: string;
  source?: { html: string; css: string; js: string };
  codeMode?: boolean;
  highlight?: { tab: CodeTab; blockId: string } | null;
  onNotify: (message: string) => void;
}

const TABS: Array<{ id: PreviewTab; label: string; hint: string }> = [
  { id: "preview", label: "Preview", hint: "See the page running" },
  { id: "html", label: "HTML", hint: "The page structure" },
  { id: "css", label: "CSS", hint: "The styles" },
  { id: "js", label: "JS", hint: "The behaviour" },
];

function LineCode({
  code,
  tab,
  highlightLines,
}: {
  code: LabCompileResult["html"];
  tab: CodeTab;
  highlightLines: number[];
}) {
  const listRef = useRef<HTMLOListElement | null>(null);

  useEffect(() => {
    if (!highlightLines.length) return;
    const first = highlightLines[0];
    const timer = setTimeout(() => {
      const element = listRef.current?.querySelector(
        `[data-line="${first}"]`
      );
      element?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }, 60);
    return () => clearTimeout(timer);
  }, [highlightLines, tab]);

  return (
    <ol
      ref={listRef}
      className="lab-code-list"
      aria-label={`${tab.toUpperCase()} code`}
    >
      {code.lines.map((line, index) => (
        <li
          key={index}
          data-line={index + 1}
          className={highlightLines.includes(index + 1) ? "is-hit" : ""}
        >
          <span className="lab-line-no" aria-hidden>
            {index + 1}
          </span>
          <code>{line.text || " "}</code>
        </li>
      ))}
      {!code.lines.length && (
        <li className="lab-code-empty">No {tab.toUpperCase()} code yet.</li>
      )}
    </ol>
  );
}

export default function LabPreview({
  compiled,
  title,
  source,
  codeMode = false,
  highlight = null,
  onNotify,
}: LabPreviewProps) {
  const [tab, setTab] = useState<PreviewTab>("preview");
  const [copied, setCopied] = useState(false);
  const [running, setRunning] = useState(true);

  const html = source?.html ?? compiled.html.text;
  const css = source?.css ?? compiled.css.text;
  const js = source?.js ?? compiled.js.text;

  const doc = useMemo(
    () => buildPreviewDocument(html, css, js),
    [html, css, js]
  );
  const [srcDoc, setSrcDoc] = useState(doc);
  const [frameKey, setFrameKey] = useState(0);

  // Debounce the expensive iframe document so typing stays smooth.
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      setSrcDoc(doc);
      setFrameKey((key) => key + 1);
    }, 420);
    return () => clearTimeout(timer);
  }, [doc, running]);

  useEffect(() => {
    if (codeMode) {
      setTab("preview");
      return;
    }
    if (highlight) setTab(highlight.tab);
  }, [highlight, codeMode]);

  const fullDocument = useMemo(
    () => (source ? buildWebsiteDocument(html, css, js, title) : compiled.indexHtml),
    [source, html, css, js, title, compiled.indexHtml]
  );

  const copy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullDocument);
      } else {
        throw new Error("no clipboard");
      }
      setCopied(true);
      onNotify("Full index.html copied. Paste it into any code editor.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify("Copy did not work — select the code tab and copy it by hand.");
    }
  };

  const stop = () => {
    setRunning(false);
    setSrcDoc(buildStoppedDocument());
    setFrameKey((key) => key + 1);
    onNotify("Preview stopped. Press Restart to run it again.");
  };

  const restart = () => {
    setRunning(true);
    setSrcDoc(doc);
    setFrameKey((key) => key + 1);
    onNotify("Preview restarted.");
  };

  const code = tab === "css" ? compiled.css : tab === "js" ? compiled.js : compiled.html;
  const highlightLines =
    highlight && highlight.tab === tab
      ? compiled.blockLines[highlight.blockId]?.[tab] ?? []
      : [];

  const visibleTabs = codeMode ? TABS.slice(0, 1) : TABS;

  return (
    <section className="lab-preview" aria-label="Preview and generated code">
      <div className="lab-panel-head">
        <div>
          <h2 className="lab-panel-title">
            {codeMode ? "Live preview" : "Preview"}
          </h2>
          <p className="lab-panel-sub">
            {running ? "Running safely in a sandbox." : "Stopped by you."}
          </p>
        </div>
        <div className="lab-preview-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={running ? stop : restart}
          >
            {running ? "■ Stop" : "▶ Restart"}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={copy}
          >
            {copied ? "✓ Copied" : "Copy index.html"}
          </button>
        </div>
      </div>

      <div className="lab-tabs" role="tablist" aria-label="Preview and code tabs">
        {visibleTabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`lab-tab-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`lab-panel-${item.id}`}
            className={`lab-tab ${tab === item.id ? "is-active" : ""}`}
            onClick={() => setTab(item.id)}
            title={item.hint}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "preview" ? (
        <div
          className="lab-frame-wrap"
          id="lab-panel-preview"
          role="tabpanel"
          aria-labelledby="lab-tab-preview"
        >
          <iframe
            key={frameKey}
            className="lab-frame"
            title="Your page preview"
            srcDoc={srcDoc}
            sandbox="allow-scripts allow-modals"
            referrerPolicy="no-referrer"
          />
          <div className="lab-frame-foot">
            <span className="lab-live-dot" aria-hidden />
            <span>Sandboxed — it cannot see your account or other tabs.</span>
            {!running && (
              <span className="lab-frame-stopped">Preview stopped</span>
            )}
          </div>
        </div>
      ) : (
        <div
          className="lab-code-wrap"
          id={`lab-panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`lab-tab-${tab}`}
        >
          <LineCode code={code} tab={tab} highlightLines={highlightLines} />
        </div>
      )}

      {compiled.warnings.length > 0 && !codeMode && (
        <ul className="lab-warnings" aria-label="Friendly build warnings">
          {compiled.warnings.slice(0, 3).map((warning, index) => (
            <li key={`${warning.message}-${index}`}>💡 {warning.message}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
