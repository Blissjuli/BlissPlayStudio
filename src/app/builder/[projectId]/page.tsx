"use client";

// /builder/[projectId] — the website builder workspace.
// Palette → canvas → inspector, with autosave, undo/redo, real code
// generation, responsive preview, export and an honest publish flow.

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import Modal from "@/components/ui/Modal";
import { buildCode } from "@/lib/webbuilder/code";
import {
  MAX_PROJECT_FILE_BYTES,
  WEBSITE_FILE_EXT,
  ProjectFileError,
  readProjectFile,
  stashProjectNotice,
  takeProjectNotice,
  writeProjectFile,
} from "@/lib/webbuilder/projectFile";
import {
  STORAGE_FULL_MESSAGE,
  createWebDoc,
  importWebDoc,
  saveWebDoc,
  useWebBuilder,
} from "@/lib/webbuilder/store";
import { countNodes, type WebNodeType } from "@/lib/webbuilder/types";
import WebCanvas from "@/components/builder/WebCanvas";
import WebInspector from "@/components/builder/WebInspector";
import WebPalette from "@/components/builder/WebPalette";
import WebPreview from "@/components/builder/WebPreview";
import WebToolbar from "@/components/builder/WebToolbar";
import "./builder.css";

type MobileTab = "blocks" | "canvas" | "settings";

const DEVICE_WIDTH: Record<string, string> = {
  desktop: "100%",
  tablet: "768px",
  phone: "390px",
};

function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "my-page"
  );
}

/** Downloads text as a file without needing a server round-trip. */
function download(content: string, filename: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

const MAX_PROJECT_FILE = MAX_PROJECT_FILE_BYTES;

export default function BuilderPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = Array.isArray(params.projectId) ? params.projectId[0] : params.projectId;
  const router = useRouter();

  const doc = useWebBuilder((state) => state.doc);
  const load = useWebBuilder((state) => state.load);
  const select = useWebBuilder((state) => state.select);
  const remove = useWebBuilder((state) => state.remove);
  const move = useWebBuilder((state) => state.move);
  const insert = useWebBuilder((state) => state.insert);
  const undo = useWebBuilder((state) => state.undo);
  const redo = useWebBuilder((state) => state.redo);
  const device = useWebBuilder((state) => state.device);
  const selectedId = useWebBuilder((state) => state.selectedId);

  const [status, setStatus] = useState<"loading" | "ready" | "missing">("loading");
  const [previewing, setPreviewing] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>("canvas");
  const [notice, setNotice] = useState("");
  const [fileBusy, setFileBusy] = useState(false);

  // Toast notices disappear on their own.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3600);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!projectId) {
      setStatus("missing");
      return;
    }
    const ok = load(projectId);
    setStatus(ok ? "ready" : "missing");
    if (ok) {
      // A project file opened elsewhere hands us a confirmation message.
      const pending = takeProjectNotice(projectId);
      if (pending) setNotice(pending);
    }
  }, [projectId, load]);

  // Flush the latest edits if the tab closes or the route changes quickly.
  useEffect(() => {
    const flush = () => {
      const current = useWebBuilder.getState().doc;
      if (current) saveWebDoc(current);
    };
    window.addEventListener("beforeunload", flush);
    return () => {
      window.removeEventListener("beforeunload", flush);
      flush();
    };
  }, []);

  // Keyboard shortcuts. Text fields keep their native behaviour.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }

      const state = useWebBuilder.getState();
      const selected = state.selectedId;
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();

      if (mod && key === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          state.redo();
          setNotice("Redo");
        } else {
          state.undo();
          setNotice("Undo");
        }
        return;
      }
      if (mod && key === "y") {
        event.preventDefault();
        state.redo();
        setNotice("Redo");
        return;
      }
      if ((event.key === "Delete" || event.key === "Backspace") && selected) {
        event.preventDefault();
        state.remove(selected);
        setNotice("Block deleted. Undo with Ctrl or Cmd + Z.");
        return;
      }
      if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown") && selected) {
        event.preventDefault();
        state.move(selected, event.key === "ArrowUp" ? -1 : 1);
        setNotice(event.key === "ArrowUp" ? "Moved up" : "Moved down");
        return;
      }
      if (event.key === "Escape") {
        state.select(null);
        setPublishOpen(false);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const code = useMemo(() => (doc ? buildCode(doc) : null), [doc]);
  const width = DEVICE_WIDTH[device] ?? "100%";

  const addBlock = useCallback(
    (type: WebNodeType) => {
      insert(type);
      setNotice("Block added.");
      setMobileTab("canvas");
    },
    [insert]
  );

  const handleExport = useCallback(() => {
    if (!doc || !code) return;
    download(code.full, `${slug(doc.name)}.html`, "text/html;charset=utf-8");
    setNotice("HTML file downloaded.");
  }, [doc, code]);

  const handleSaveProject = useCallback(() => {
    if (!doc) return;
    saveWebDoc(doc);
    download(
      writeProjectFile(doc),
      `${slug(doc.name)}.${WEBSITE_FILE_EXT}`,
      "application/json;charset=utf-8"
    );
    setNotice("Project file saved to your computer. Open it later with File → Open project file.");
  }, [doc]);

  const handleOpenProject = useCallback(
    async (file: File) => {
      setFileBusy(true);
      try {
        if (file.size > MAX_PROJECT_FILE) {
          throw new ProjectFileError("That file is too large to be a page project.");
        }
        const text = await file.text();
        const imported = readProjectFile(text);
        const { doc: saved, stored } = importWebDoc(imported);
        if (!stored) throw new ProjectFileError(STORAGE_FULL_MESSAGE);
        const message =
          saved.name === imported.name
            ? `Opened “${saved.name}”.`
            : `Opened “${saved.name}” — kept your existing page too.`;

        if (saved.id === projectId) {
          // Re-opening the page that is already on screen: replace it in place.
          load(saved.id);
          router.replace(`/builder/${saved.id}`);
          setNotice(message);
        } else {
          stashProjectNotice(saved.id, message);
          router.push(`/builder/${saved.id}`);
        }
      } catch (error) {
        setNotice(
          error instanceof ProjectFileError
            ? error.message
            : "That file could not be opened. Choose a .blissweb project file."
        );
      } finally {
        setFileBusy(false);
      }
    },
    [load, projectId, router]
  );

  const startBlank = () => {
    const created = createWebDoc();
    router.replace(`/builder/${created.id}`);
  };

  if (status === "loading") {
    return (
      <div className="wb-loading">
        <span className="wb-spinner" aria-hidden="true" />
        <p>Opening your page…</p>
      </div>
    );
  }

  if (status === "missing" || !doc) {
    return (
      <main className="wb-missing">
        <div className="card p-8 max-w-lg text-center">
          <div className="text-4xl mb-3">🧭</div>
          <h1 className="text-2xl font-extrabold">This page isn’t in this browser</h1>
          <p className="text-sm text-fog mt-2">
            Pages are saved in the browser you built them in. Pick a template to
            start a new one, or open a <strong>.blissweb</strong> project file
            you saved to this computer.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <Link href="/dashboard/new" className="btn btn-primary">
              Pick a template
            </Link>
            <label className="btn btn-ghost">
              {fileBusy ? "Opening…" : "Open a project file"}
              <input
                type="file"
                accept=".blissweb,.json,application/json"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void handleOpenProject(file);
                }}
              />
            </label>
            <button type="button" className="btn btn-ghost" onClick={startBlank}>
              Start a blank page
            </button>
          </div>
        </div>
      </main>
    );
  }

  const blockCount = countNodes(doc.nodes);

  return (
    <div className="wb-shell">
      <WebToolbar
        previewing={previewing}
        onTogglePreview={() => setPreviewing((value) => !value)}
        onPublish={() => setPublishOpen(true)}
        onExport={handleExport}
        onSaveProject={handleSaveProject}
        onOpenProject={handleOpenProject}
        fileBusy={fileBusy}
      />

      <div className={`wb-work wb-tab-${mobileTab}`}>
        <aside className="wb-side wb-side-left">
          <WebPalette onAdd={addBlock} />
        </aside>

        <main className={`wb-stage${previewing ? " is-previewing" : ""}`}>
          <div className="wb-stage-inner">
            <div className="wb-frame" style={{ width, maxWidth: "100%" }}>
              {previewing && code ? (
                <WebPreview srcDoc={code.full} width="100%" />
              ) : (
                <WebCanvas
                  nodes={doc.nodes}
                  selectedId={selectedId}
                  onSelect={select}
                  onInsert={insert}
                />
              )}
            </div>
            <p className="wb-stage-hint">
              {previewing
                ? "Preview uses the exact HTML and CSS you will export."
                : "Click any element to edit it. Drag blocks from the left, or drop them inside a section or card."}
            </p>
          </div>
        </main>

        <aside className="wb-side wb-side-right">
          <WebInspector />
        </aside>
      </div>

      <div className="wb-mobile-tabs" role="tablist" aria-label="Builder panels">
        {(
          [
            ["blocks", "Blocks"],
            ["canvas", "Canvas"],
            ["settings", "Settings"],
          ] as [MobileTab, string][]
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mobileTab === value}
            className={`wb-mobile-tab${mobileTab === value ? " is-active" : ""}`}
            onClick={() => setMobileTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={`wb-toast${notice ? " is-on" : ""}`} role="status" aria-live="polite">
        {notice}
      </div>

      <Modal open={publishOpen} onClose={() => setPublishOpen(false)} title="Publish this page">
        <div className="space-y-4 text-sm">
          <p className="text-fog">
            Hosting is not connected in this build, so there is no public link
            yet. Nothing is uploaded anywhere.
          </p>
          <div className="card p-4 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-fog">Page</span>
              <strong className="truncate">{doc.name}</strong>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-fog">Blocks</span>
              <strong>{blockCount}</strong>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-fog">File size</span>
              <strong>{Math.max(1, Math.round((code?.full.length ?? 0) / 1024))} KB</strong>
            </div>
          </div>
          <p className="text-fog">
            Your page is saved in this browser. Download the complete HTML file
            and upload it to any host — Netlify Drop, GitHub Pages or your
            school server.
          </p>
          <p className="text-fog">
            To keep editing later — even on another computer — use{" "}
            <strong>File → Save project file</strong> to download the editable{" "}
            <code>.blissweb</code> file.
          </p>
          <div className="flex flex-wrap gap-2 justify-end">
            <button type="button" className="btn btn-ghost" onClick={() => setPublishOpen(false)}>
              Keep editing
            </button>
            <button type="button" className="btn btn-primary" onClick={handleExport}>
              Export HTML
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
