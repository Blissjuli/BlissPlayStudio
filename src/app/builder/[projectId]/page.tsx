"use client";

// /builder/[projectId] — the website builder workspace.
// Palette → canvas → inspector, with autosave, undo/redo, real code
// generation, responsive preview, Page Doctor, sharing and export.

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import Modal from "@/components/ui/Modal";
import AchievementsModal from "@/components/builder/AchievementsModal";
import ChallengeModal from "@/components/builder/ChallengeModal";
import PageDoctor from "@/components/builder/PageDoctor";
import QrCode from "@/components/ui/QrCode";
import { badgesFor } from "@/lib/achievements";
import { challengeSteps } from "@/lib/webbuilder/challenge";
import { buildCode } from "@/lib/webbuilder/code";
import { auditDoc } from "@/lib/webbuilder/audit";
import { DEMO_ID, resetDemoDoc } from "@/lib/webbuilder/demo";
import {
  downloadHtml,
  downloadProjectFile,
  downloadZip,
  publishingGuide,
  saveToFolder,
} from "@/lib/webbuilder/download";
import {
  MAX_PROJECT_FILE_BYTES,
  ProjectFileError,
  readProjectFile,
  stashProjectNotice,
  takeProjectNotice,
} from "@/lib/webbuilder/projectFile";
import { shareUrl } from "@/lib/webbuilder/share";
import {
  STORAGE_FULL_MESSAGE,
  createWebDoc,
  importWebDoc,
  saveWebDoc,
  useWebBuilder,
} from "@/lib/webbuilder/store";
import { countNodes, walk, type WebNodeType } from "@/lib/webbuilder/types";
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

const MAX_PROJECT_FILE = MAX_PROJECT_FILE_BYTES;

export default function BuilderPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = Array.isArray(params.projectId) ? params.projectId[0] : params.projectId;
  const router = useRouter();

  const doc = useWebBuilder((state) => state.doc);
  const load = useWebBuilder((state) => state.load);
  const select = useWebBuilder((state) => state.select);
  const insert = useWebBuilder((state) => state.insert);
  const device = useWebBuilder((state) => state.device);
  const selectedId = useWebBuilder((state) => state.selectedId);
  const doctorOpen = useWebBuilder((state) => state.doctorOpen);
  const setDoctorOpen = useWebBuilder((state) => state.setDoctorOpen);

  const [status, setStatus] = useState<"loading" | "ready" | "missing">("loading");
  const [previewing, setPreviewing] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>("canvas");
  const [notice, setNotice] = useState("");
  const [fileBusy, setFileBusy] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [shareLink, setShareLink] = useState("");
  const [shareBusy, setShareBusy] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // Toast notices disappear on their own.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3600);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    setIsDemo(
      projectId === DEMO_ID ||
        (typeof window !== "undefined" &&
          new URLSearchParams(window.location.search).get("demo") === "1")
    );
  }, [projectId]);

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
        setExportOpen(false);
        setShareOpen(false);
        setAchievementsOpen(false);
        setChallengeOpen(false);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const code = useMemo(() => (doc ? buildCode(doc) : null), [doc]);
  const report = useMemo(() => (doc ? auditDoc(doc) : null), [doc]);
  const width = DEVICE_WIDTH[device] ?? "100%";
  const readText = useMemo(() => {
    if (!doc) return "";
    const parts = [doc.name];
    walk(doc.nodes, (node) => {
      if (node.text) parts.push(node.text);
      if (node.alt) parts.push(node.alt);
      if (node.placeholder) parts.push(node.placeholder);
    });
    return parts.join(". ").slice(0, 3000);
  }, [doc]);
  const badges = useMemo(
    () => (doc && report ? badgesFor(doc, report) : []),
    [doc, report]
  );
  const challengeChecklist = useMemo(
    () => (doc && report ? challengeSteps(doc, report) : []),
    [doc, report]
  );

  const addBlock = useCallback(
    (type: WebNodeType) => {
      insert(type);
      setNotice("Block added.");
      setMobileTab("canvas");
    },
    [insert]
  );

  const handleDownloadZip = useCallback(() => {
    if (!doc || !code) return;
    downloadZip(doc, code, window.location.origin);
    setNotice("ZIP downloaded: HTML, editable project and a free hosting guide.");
  }, [doc, code]);

  const handleSaveToFolder = useCallback(async () => {
    if (!doc || !code) return;
    const result = await saveToFolder(doc, code, window.location.origin);
    setNotice(result.ok ? "Saved into the folder you picked." : result.message);
  }, [doc, code]);

  const handleSaveProject = useCallback(() => {
    if (!doc) return;
    saveWebDoc(doc);
    downloadProjectFile(doc);
    setNotice("Project file downloaded. Open it later with File → Open project file.");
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

  const openShare = useCallback(async () => {
    if (!doc) return;
    setShareOpen(true);
    setShareBusy(true);
    setShareCopied(false);
    try {
      setShareLink(await shareUrl(doc, window.location.origin));
    } catch {
      setShareLink("");
    } finally {
      setShareBusy(false);
    }
  }, [doc]);

  const copyShare = useCallback(async () => {
    if (!shareLink) return;
    try {
      await navigator.clipboard.writeText(shareLink);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 1800);
    } catch {
      setShareCopied(false);
    }
  }, [shareLink]);

  const resetDemo = useCallback(() => {
    resetDemoDoc();
    load(DEMO_ID);
    setNotice("Demo restored to its starting state.");
  }, [load]);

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
        <div className="card p-8 max-w-lg text-left">
          <div className="text-4xl mb-3">🧭</div>
          <h1 className="text-2xl font-extrabold">This page isn’t in this browser</h1>
          <p className="text-sm text-fog mt-2">
            Pages are saved in the browser you built them in. Pick a template to
            start a new one, or open a <strong>.blissweb</strong> project file
            you saved to this computer.
          </p>
          <div className="flex flex-wrap justify-start gap-3 mt-6">
            <Link href="/dashboard/new" className="btn btn-primary">
              Pick a template
            </Link>
            <label className="btn btn-ghost">
              {fileBusy ? "Opening…" : "Open a project file"}
              <input
                type="file"
                aria-label="Open a .blissweb project file"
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
      <h1 className="sr-only">Website builder</h1>
      {isDemo && (
        <div className="wb-demo-bar" role="region" aria-label="Demo mode">
          <span className="wb-demo-tag">Live demo</span>
          <p>
            This is a real, editable page. Nothing is uploaded, and the demo is
            safe to break.
          </p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetDemo} data-testid="reset-demo">
            Reset demo
          </button>
        </div>
      )}

      {doc.challenge && (
        <div className="wb-challenge-bar" role="region" aria-label="Classroom challenge">
          <span className="wb-challenge-tag" aria-hidden="true">🎯</span>
          <div>
            <strong>{doc.challenge.title}</strong>
            <p>
              {challengeChecklist.filter((step) => step.passed).length} / {challengeChecklist.length} checks passed · reach 100 for your certificate
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setAchievementsOpen(true)}
            data-testid="challenge-proof"
          >
            See proof
          </button>
        </div>
      )}

      <WebToolbar
        previewing={previewing}
        onTogglePreview={() => setPreviewing((value) => !value)}
        onDoctor={() => setDoctorOpen(true)}
        doctorScore={report?.score ?? null}
        onShare={() => void openShare()}
        onExport={() => setExportOpen(true)}
        onSaveProject={handleSaveProject}
        onOpenProject={handleOpenProject}
        fileBusy={fileBusy}
        readText={readText}
        onAchievements={() => setAchievementsOpen(true)}
        onChallenge={() => setChallengeOpen(true)}
        earnedCount={badges.filter((badge) => badge.earned).length}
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

      <PageDoctor open={doctorOpen} onClose={() => setDoctorOpen(false)} />

      <AchievementsModal
        open={achievementsOpen}
        onClose={() => setAchievementsOpen(false)}
        doc={doc}
        report={report!}
        onNotice={setNotice}
      />

      <ChallengeModal
        open={challengeOpen}
        onClose={() => setChallengeOpen(false)}
        doc={doc}
        onNotice={setNotice}
      />

      <Modal open={exportOpen} onClose={() => setExportOpen(false)} title="Take your page with you" wide>
        <div className="wb-export" data-testid="export-modal">
          <div className="card wb-export-summary">
            <div className="flex items-center justify-between gap-3">
              <span className="text-fog">Page</span>
              <strong className="truncate">{doc.name}</strong>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-fog">Blocks</span>
              <strong>{blockCount}</strong>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-fog">Page Doctor</span>
              <strong>{report?.score ?? 0} / 100</strong>
            </div>
          </div>

          <div className="wb-export-grid">
            <button type="button" className="wb-export-card" onClick={handleDownloadZip} data-testid="export-zip">
              <span className="wb-export-icon" aria-hidden="true">⬇</span>
              <strong>Download ZIP</strong>
              <span>HTML, editable project and this guide in one file. Works in every browser.</span>
            </button>
            <button type="button" className="wb-export-card" onClick={() => void handleSaveToFolder()} data-testid="export-folder">
              <span className="wb-export-icon" aria-hidden="true">📁</span>
              <strong>Save to Folder</strong>
              <span>Write the same files straight into a folder you choose. Chrome and Edge.</span>
            </button>
            <button
              type="button"
              className="wb-export-card"
              onClick={() => {
                handleSaveProject();
                setExportOpen(false);
              }}
              data-testid="export-blissweb"
            >
              <span className="wb-export-icon" aria-hidden="true">✎</span>
              <strong>Editable .blissweb</strong>
              <span>Keep editing later, even on another computer. Everything stays on your device.</span>
            </button>
            <button
              type="button"
              className="wb-export-card"
              onClick={() => {
                downloadHtml(doc, code!);
                setNotice("HTML file downloaded.");
                setExportOpen(false);
              }}
            >
              <span className="wb-export-icon" aria-hidden="true">&lt;/&gt;</span>
              <strong>Single HTML file</strong>
              <span>One self-contained page for a quick upload or a school server.</span>
            </button>
          </div>

          <details className="wb-publish-guide" open>
            <summary>Free ways to publish this page</summary>
            <pre>{publishingGuide(doc, typeof window === "undefined" ? "" : window.location.origin)}</pre>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                void navigator.clipboard.writeText(publishingGuide(doc, window.location.origin));
                setNotice("Publishing guide copied.");
              }}
            >
              Copy guide
            </button>
          </details>
        </div>
      </Modal>

      <Modal open={shareOpen} onClose={() => setShareOpen(false)} title="Share a read-only copy">
        <div className="wb-share" data-testid="share-modal">
          <p className="text-fog text-sm">
            The whole page is packed into the link itself. Nothing is uploaded, no account is
            needed, and anyone with the link can view it — but not edit it.
          </p>
          {shareBusy ? (
            <p className="wb-hint">Building your link…</p>
          ) : shareLink ? (
            <>
              <label className="wb-field">
                <span className="wb-field-label">Read-only link</span>
                <input className="input" readOnly value={shareLink} onFocus={(event) => event.target.select()} />
              </label>
              <div className="wb-actions">
                <button type="button" className="btn btn-primary btn-sm" onClick={() => void copyShare()}>
                  {shareCopied ? "Copied" : "Copy link"}
                </button>
                <a className="btn btn-ghost btn-sm" href={shareLink} target="_blank" rel="noreferrer">
                  Open viewer
                </a>
              </div>
              <div className="wb-share-qr">
                <QrCode value={shareLink} label="QR code that opens this shared page" />
                <p className="wb-field-hint">
                  Point a phone camera at the code. The page opens on the phone with no app and no
                  sign-in.
                </p>
              </div>
            </>
          ) : (
            <p className="wb-field-hint">
              This page is too big to fit in a link. Use Download ZIP → .blissweb and send the file
              instead. Nothing was lost.
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
