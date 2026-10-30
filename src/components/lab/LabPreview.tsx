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
type PreviewTab = "preview" | "console" | CodeTab;
const CONSOLE_SOURCE = "bliss-lab-console";

interface ConsoleEntry {
  id: number;
  level: "log" | "info" | "warn" | "error";
  text: string;
  at: number;
}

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
  { id: "console", label: "Console", hint: "Messages from your code" },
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
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const logId = useRef(0);

  // Only accept messages that come from this exact preview frame.
  // The frame has an opaque origin, so we cannot rely on event.origin.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow) return;
      const data = event.data;
      if (
        !data ||
        typeof data !== "object" ||
        data.source !== CONSOLE_SOURCE ||
        data.kind !== "console" ||
        typeof data.text !== "string" ||
        typeof data.level !== "string" ||
        !["log", "info", "warn", "error"].includes(data.level)
      ) {
        return;
      }
      logId.current += 1;
      setLogs((previous) => [
        ...previous.slice(-199),
        {
          id: logId.current,
          level: data.level,
          text: data.text.slice(0, 2000),
          at: typeof data.at === "number" ? data.at : Date.now(),
        },
      ]);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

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
      setLogs([]);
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
    setLogs([]);
    setFrameKey((key) => key + 1);
    onNotify("Preview stopped. Press Restart to run it again.");
  };

  const restart = () => {
    setRunning(true);
    setSrcDoc(doc);
    setLogs([]);
    setFrameKey((key) => key + 1);
    onNotify("Preview restarted.");
  };

  const code = tab === "css" ? compiled.css : tab === "js" ? compiled.js : compiled.html;
  const highlightLines =
    highlight && highlight.tab === tab
      ? compiled.blockLines[highlight.blockId]?.[tab] ?? []
      : [];

  const visibleTabs = codeMode
    ? TABS.filter((item) => item.id === "preview" || item.id === "console")
    : TABS;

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
            ref={frameRef}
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
      ) : tab === "console" ? (
        <div
          className="lab-console"
          id="lab-panel-console"
          role="tabpanel"
          aria-labelledby="lab-tab-console"
        >
          <div className="lab-console-head">
            <span>
              {logs.length === 0
                ? "Messages from your code will appear here."
                : `${logs.length} message${logs.length === 1 ? "" : "s"}`}
            </span>
            <button
              type="button"
              className="lab-console-clear"
              onClick={() => setLogs([])}
              disabled={logs.length === 0}
            >
              Clear console
            </button>
          </div>
          {logs.length === 0 ? (
            <div className="lab-console-empty">
              <p>Nothing logged yet.</p>
              <span>
                Add a “Log a message” block, or call <code>console.log(&quot;Hello!&quot;)</code>,
                then run the preview.
              </span>
            </div>
          ) : (
            <ol className="lab-console-list" role="log" aria-live="polite" aria-label="Console output">
              {logs.map((entry) => (
                <li key={entry.id} className={`lab-console-line is-${entry.level}`}>
                  <span className="lab-console-time" aria-hidden>
                    {new Date(entry.at).toTimeString().slice(0, 8)}
                  </span>
                  <span className="lab-console-level">{entry.level}</span>
                  <span className="lab-console-text">{entry.text || "(empty message)"}</span>
                </li>
              ))}
            </ol>
          )}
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
