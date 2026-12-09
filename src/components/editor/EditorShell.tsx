"use client";

// Editor shell — Scratch-style layout:
// Left: Block palette | Center: Code area + dock | Right: Stage + sprite/backdrop selector
// Bottom: Slim sprite thumbnail strip. Styled with the app's dark theme.
// Owns autosave, keyboard shortcuts, preview lifecycle and console messages.

import { useCallback, useEffect, useRef, useState } from "react";
import BlockCanvas from "./BlockCanvas";
import BlockPalette from "./BlockPalette";
import BlockStageCanvas from "./BlockStageCanvas";
import CodeView from "./CodeView";
import ConsolePanel, { type ConsoleMsg } from "./ConsolePanel";
import CostumeStudio from "./CostumeStudio";
import EditorLoading from "./EditorLoading";
import GameStage from "./GameStage";
import InspectorPanel from "./InspectorPanel";
import LogicBuilder from "./LogicBuilder";
import PreviewModal from "./PreviewModal";
import SoundsPanel from "./SoundsPanel";
import SpriteInfoBar from "./SpriteInfoBar";
import SpriteSelector from "./SpriteSelector";
import Toolbar from "./Toolbar";
import TutorialPanel from "./TutorialPanel";
import Toasts from "@/components/ui/Toasts";
import { loadLocalProject, saveLocalProject, syncProjectToCloud } from "@/lib/projects";
import { useAuth } from "@/stores/auth";
import { useEditor } from "@/stores/editor";
import { useBlockInterpreter } from "@/lib/useBlockInterpreter";
import { hydrateTheme } from "@/lib/theme";

type DockTab = "code" | "console" | "inspector" | "tutorial";
type CenterTab = "scripts" | "costumes" | "sounds";

export default function EditorShell({ projectId }: { projectId: string }) {
  const doc = useEditor((s) => s.doc);
  const scriptMode = useEditor((s) => s.doc?.settings.scriptMode ?? "rules");
  const activeLogicObject = useEditor((s) => s.activeLogicObject);
  const selection = useEditor((s) => s.selection);
  const scriptObjectId = activeLogicObject ?? selection[0] ?? doc?.objects[0]?.id ?? null;
  const [dockTab, setDockTab] = useState<DockTab>("code");
  const [codeOpen, setCodeOpen] = useState(false);
  const [stageOpen, setStageOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [messages, setMessages] = useState<ConsoleMsg[]>([]);
  const [blockRunning, setBlockRunning] = useState(false);
  const [centerTab, setCenterTab] = useState<CenterTab>("scripts");
  const loadedRef = useRef(false);
  const lastCloudSync = useRef(0);
  const firstRunRef = useRef(false);

  useEffect(() => {
    const openCostumes = () => setCenterTab("costumes");
    window.addEventListener("bp:open-costumes", openCostumes);
    return () => window.removeEventListener("bp:open-costumes", openCostumes);
  }, []);

  const interpreter = useBlockInterpreter();

  // ── console sink ──────────────────────────────────────────
  const pushMessage = useCallback((m: ConsoleMsg) => {
    setMessages((prev) => [...prev.slice(-80), m]);
    if (m.kind === "error") setDockTab("console");
  }, []);

  // ── block-mode green flag / stop ──────────────────────────
  const handleBlockGreenFlag = useCallback(() => {
    setMessages([]);
    interpreter.greenFlag();
    setBlockRunning(true);
  }, [interpreter]);

  const handleBlockStop = useCallback(() => {
    interpreter.stopAll();
    setBlockRunning(false);
  }, [interpreter]);

  // ── initial doc load ──────────────────────────────────────
  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    hydrateTheme();
    useProgressSafe();
    const local = typeof window !== "undefined" ? loadLocalProject(projectId) : null;
    if (local) {
      useEditor.getState().load(local);
      return;
    }
    (async () => {
      try {
        const { isBackendAvailable, backendReachable } = await import("@/lib/firebase");
        if (!(isBackendAvailable() ? true : await backendReachable())) return;
        const db = await (await import("@/lib/firebase")).getDb();
        const user = useAuth.getState().user;
        if (!db || !user) return;
        const { doc: fsDoc, getDoc } = await import("firebase/firestore");
        const snap = await getDoc(fsDoc(db, "projects", projectId));
        if (snap.exists()) useEditor.getState().load(snap.data() as never);
      } catch {
        /* fall through */
      }
    })();

    // First-run: open the guided mission so brand-new creators see
    // how the Scratch-style editor works before building anything.
    import("@/stores/progress").then(({ useProgress }) => {
      const p = useProgress.getState();
      const brandNew =
        (p.xp ?? 0) === 0 &&
        !p.missionDone?.length &&
        (p.badges?.length ?? 0) === 0 &&
        !(p.counters?.gamesCreated);
      if (brandNew) {
        firstRunRef.current = true;
        setDockTab("tutorial");
        setCodeOpen(true);
      }
    });
  }, [projectId]);

  // ── autosave ──────────────────────────────────────────────
  useEffect(() => {
    if (!doc || !loadedRef.current) return;
    const t = setTimeout(() => {
      saveLocalProject(doc);
      useEditor.getState().markSaved();
    }, 900);
    return () => clearTimeout(t);
  }, [doc]);

  useEffect(() => {
    if (!doc) return;
    const user = useAuth.getState().user;
    const now = Date.now();
    if (!user || now - lastCloudSync.current < 10000) return;
    lastCloudSync.current = now;
    syncProjectToCloud(doc, user.uid).catch(() => {});
  }, [doc]);

  // ── green flag / stop from stage ──────────────────────────
  useEffect(() => {
    const onGreenFlag = () => {
      if (scriptMode === "blocks") {
        handleBlockGreenFlag();
      } else {
        setMessages([]);
        setPreviewOpen(true);
      }
    };
    const onStopGame = () => {
      if (scriptMode === "blocks") {
        handleBlockStop();
      } else {
        setPreviewOpen(false);
      }
    };
    const onFocusLogic = () => {
      setCodeOpen(false);
    };
    window.addEventListener("bp:green-flag", onGreenFlag);
    window.addEventListener("bp:stop-game", onStopGame);
    window.addEventListener("bp:focus-logic", onFocusLogic);
    return () => {
      window.removeEventListener("bp:green-flag", onGreenFlag);
      window.removeEventListener("bp:stop-game", onStopGame);
      window.removeEventListener("bp:focus-logic", onFocusLogic);
    };
  }, [scriptMode, handleBlockGreenFlag, handleBlockStop]);

  // ── keyboard shortcuts ────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement ||
        el?.isContentEditable;
      if (typing || previewOpen) return;

      const ed = useEditor.getState();
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? ed.redo() : ed.undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        ed.redo();
      } else if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        ed.duplicateSelection();
      } else if (mod && e.key.toLowerCase() === "a") {
        e.preventDefault();
        ed.select(ed.doc?.objects.filter((o) => !o.locked).map((o) => o.id) ?? []);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (ed.selection.length) {
          e.preventDefault();
          ed.deleteSelection();
        }
      } else if (e.key === "Escape") {
        ed.select([]);
      } else if (e.key.startsWith("Arrow") && ed.selection.length) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        ed.nudge(dx, dy);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previewOpen]);

  if (!doc) return <EditorLoading />;

  const isBlockMode = scriptMode === "blocks";

  return (
    <div className="editor-scratch relative h-dvh flex flex-col overflow-hidden">
      <h1 className="sr-only">Game editor</h1>
      <Toolbar
          onPreview={() => {
            if (isBlockMode) {
              handleBlockGreenFlag();
            } else {
              setMessages([]);
              setPreviewOpen(true);
            }
          }}
        codeOpen={codeOpen}
        onToggleCode={() => {
          if (!codeOpen) setDockTab("code");
          setCodeOpen(!codeOpen);
        }}
        stageOpen={stageOpen}
        onToggleStage={() => setStageOpen((s) => !s)}
          tutorialOpen={dockTab === "tutorial" && codeOpen}
          onToggleTutorial={() => {
            if (dockTab !== "tutorial" || !codeOpen) {
              setDockTab("tutorial");
              setCodeOpen(true);
            } else {
              setCodeOpen(false);
            }
          }}
        />

      {/* Scratch-style grid: palette | open scripts canvas | stage + sprite/backdrop/direction */}
      <div className="flex flex-1 min-h-0">
        {/* LEFT — Block palette */}
        <div className="hidden md:flex flex-col min-h-0">
          <BlockPalette />
        </div>

        {/* CENTER — open scripts canvas / costume studio (full height, Scratch-faithful) */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="flex items-center gap-1 px-3 py-1.5 border-b border-[var(--editor-border)] bg-[var(--editor-bg-subtle)] shrink-0">
            {(
              [
                ["scripts", "Code"],
                ["costumes", "Costumes"],
                ["sounds", "Sounds"],
              ] as Array<[CenterTab, string]>
            ).map(([t, l]) => (
              <button
                key={t}
                className={`px-3 py-1 rounded-md text-[11px] font-bold uppercase tracking-widest transition-colors ${
                  centerTab === t
                    ? "bg-[var(--editor-accent)] text-white"
                    : "text-[var(--editor-text-secondary)] hover:bg-[var(--editor-bg-hover)]"
                }`}
                onClick={() => {
                  if (t === "scripts" && centerTab !== "scripts") handleBlockStop();
                  setCenterTab(t);
                }}
              >
                {l}
              </button>
            ))}
            {centerTab === "scripts" && (
              <>
                <span className="mx-1 h-4 w-px bg-[var(--editor-border)]" />
                <button
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    scriptMode === "rules"
                      ? "bg-[var(--editor-accent)] text-white"
                      : "text-[var(--editor-text-secondary)] hover:bg-[var(--editor-bg-hover)]"
                  }`}
                  onClick={() => {
                    handleBlockStop();
                    useEditor.getState().setScriptMode("rules");
                  }}
                  title="Classic WHEN→DO rule rows"
                >
                  Rules
                </button>
                <button
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    scriptMode === "blocks"
                      ? "bg-[var(--editor-accent)] text-white"
                      : "text-[var(--editor-text-secondary)] hover:bg-[var(--editor-bg-hover)]"
                  }`}
                  onClick={() => useEditor.getState().setScriptMode("blocks")}
                  title="Scratch-style snap-together block canvas"
                >
                  Blocks
                </button>
              </>
            )}
          </div>
          <div className="flex-1 min-h-0 overflow-hidden border-r border-[var(--editor-border)]">
            {centerTab === "costumes" ? (
              <CostumeStudio />
            ) : centerTab === "sounds" ? (
              <SoundsPanel />
            ) : isBlockMode && scriptObjectId ? (
              <BlockCanvas key={scriptObjectId} objectId={scriptObjectId} />
            ) : (
              <LogicBuilder />
            )}
          </div>
        </div>

        {/* RIGHT — sprite info bar + bounded stage + scrollable sprite/backdrop selector */}
        <div
          className="flex flex-col min-h-0 w-[280px] lg:w-[340px] xl:w-[360px] shrink-0 hidden md:flex border-l border-[var(--editor-border)]"
        >
          <SpriteInfoBar />
          <div className="shrink-0">
            {isBlockMode ? (
              <BlockStageCanvas
                onGreenFlag={handleBlockGreenFlag}
                onStop={handleBlockStop}
                running={blockRunning}
              />
            ) : (
              <div className="p-2 pb-1.5">
                <GameStage onMessage={pushMessage} />
              </div>
            )}
          </div>
          <SpriteSelector />
        </div>
      </div>

      {/* mobile stage overlay (below md) */}
      {stageOpen && (
        <div className="fixed inset-0 z-30 md:hidden flex flex-col bg-[var(--editor-bg-subtle)] text-[var(--editor-text-primary)]">
          <div className="flex items-center px-3 py-2 border-b border-[var(--editor-border)]">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--editor-text-secondary)]">Stage</span>
            <button
              className="ml-auto px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--editor-accent-soft)] hover:bg-[var(--editor-bg-subtle)] text-[var(--editor-text-primary)]"
              onClick={() => setStageOpen(false)}
            >
              ✕ Close
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto">
            <div className="p-3 pb-0">
              {isBlockMode ? (
                <BlockStageCanvas
                  onGreenFlag={handleBlockGreenFlag}
                  onStop={handleBlockStop}
                  running={blockRunning}
                />
              ) : (
                <GameStage onMessage={pushMessage} />
              )}
            </div>
          </div>
          <div className="h-[220px] shrink-0 overflow-y-auto">
            <div className="h-full">
              <SpriteSelector />
            </div>
          </div>
        </div>
      )}

      {/* sliding code/console/inspector/tutorial drawer (Scratch has no dock; hidden until needed) */}
      {codeOpen && (
        <div className="absolute inset-y-0 right-0 z-40 flex flex-col w-full sm:w-[420px] lg:w-[480px] shadow-2xl bg-[var(--editor-bg-elevated)] border-l border-[var(--editor-border)]">
          <div className="flex items-center px-2 pt-1 shrink-0 bg-[var(--editor-bg-elevated)] border-b border-[var(--editor-border)]">
            {(
              [
                ["code", "💻 Code"],
                ["console", "🖥 Console"],
                ["inspector", "🎛 Inspector"],
                ["tutorial", "🎓 Tutorial"],
              ] as Array<[DockTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                data-dock-tab={id}
                onClick={() => setDockTab(id)}
                className={`px-3 py-2 rounded-t-md text-[12px] font-semibold transition-colors ${
                  dockTab === id ? "bg-[var(--editor-bg-elevated)] text-[var(--editor-text-primary)]" : "text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)]"
                }`}
              >
                {label}
                {id === "console" && messages.some((m) => m.kind === "error") && (
                  <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-[var(--editor-danger)] align-middle" />
                )}
              </button>
            ))}
            <button
              className="ml-auto px-2 py-1 text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)]"
              onClick={() => setCodeOpen(false)}
              title="Close"
            >
              ✕
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            {dockTab === "code" && <CodeView />}
            {dockTab === "console" && <ConsolePanel messages={messages} />}
            {dockTab === "inspector" && <InspectorPanel />}
            {dockTab === "tutorial" && <TutorialPanel />}
          </div>
        </div>
      )}

      <PreviewModal open={previewOpen} onClose={() => setPreviewOpen(false)} onMessage={pushMessage} />
      <Toasts />
    </div>
  );
}

function useProgressSafe(): void {
  import("@/stores/progress").then(({ useProgress }) => useProgress.getState().hydrate());
}
