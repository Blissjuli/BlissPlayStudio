"use client";

// Editor shell — assembles toolbar, library, stage, inspector and
// the bottom dock (Logic / Code / Console / Tutorial), owns autosave,
// keyboard shortcuts, preview lifecycle and console messages.

import { useCallback, useEffect, useRef, useState } from "react";
import CodeView from "./CodeView";
import ConsolePanel, { type ConsoleMsg } from "./ConsolePanel";
import GameStage from "./GameStage";
import InspectorPanel from "./InspectorPanel";
import LibraryPanel from "./LibraryPanel";
import LogicBuilder from "./LogicBuilder";
import PreviewModal from "./PreviewModal";
import Toolbar from "./Toolbar";
import TutorialPanel from "./TutorialPanel";
import Toasts from "@/components/ui/Toasts";
import { loadLocalProject, saveLocalProject, syncProjectToCloud } from "@/lib/projects";
import { useAuth } from "@/stores/auth";
import { useEditor } from "@/stores/editor";
import { hydrateTheme } from "@/lib/theme";

type DockTab = "logic" | "code" | "console" | "tutorial";

export default function EditorShell({ projectId }: { projectId: string }) {
  const doc = useEditor((s) => s.doc);
  const [dockTab, setDockTab] = useState<DockTab>("tutorial");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [messages, setMessages] = useState<ConsoleMsg[]>([]);
  const loadedRef = useRef(false);
  const lastCloudSync = useRef(0);

  // ── console sink ──────────────────────────────────────────
  const pushMessage = useCallback((m: ConsoleMsg) => {
    setMessages((prev) => [...prev.slice(-80), m]);
    setDockTab((t) => (m.kind === "error" ? "console" : t));
  }, []);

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
    // not local — try cloud if configured & signed in
    (async () => {
      try {
        const { isFirebaseConfigured } = await import("@/lib/firebase");
        if (!isFirebaseConfigured) return;
        const db = await (await import("@/lib/firebase")).getDb();
        const user = useAuth.getState().user;
        if (!db || !user) return;
        const { doc: fsDoc, getDoc } = await import("firebase/firestore");
        const snap = await getDoc(fsDoc(db, "projects", projectId));
        if (snap.exists()) useEditor.getState().load(snap.data() as never);
      } catch {
        /* fall through to redirect */
      }
    })();
  }, [projectId]);

  // ── autosave (local instant-ish, cloud debounced) ─────────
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

  if (!doc)
    return (
      <div className="h-screen grid place-items-center">
        <div className="text-center">
          <div className="text-4xl mb-3 animate-pulse">🎮</div>
          <p className="text-fog text-sm">Loading your studio…</p>
          <button className="btn btn-ghost btn-sm mt-4" onClick={() => (window.location.href = "/dashboard")}>
            ← Back to dashboard
          </button>
        </div>
      </div>
    );

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Toolbar
        onPreview={() => {
          setMessages([]);
          setPreviewOpen(true);
        }}
        tutorialOpen={dockTab === "tutorial"}
        onToggleTutorial={() => setDockTab("tutorial")}
      />

      <div className="flex flex-1 min-h-0">
        {/* left */}
        <div className="w-[248px] shrink-0 hidden md:flex flex-col min-h-0">
          <LibraryPanel />
        </div>

        {/* center */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <GameStage />
          {/* bottom dock */}
          <div className="h-[290px] shrink-0 border-t border-line bg-panel/70 flex flex-col min-h-0">
            <div className="flex items-center gap-1 px-3 pt-1.5 shrink-0 border-b border-line/60">
              {(
                [
                  ["logic", "⚡ Logic"],
                  ["code", "💻 Code"],
                  ["console", "🖥 Console"],
                  ["tutorial", "🎓 Tutorial"],
                ] as Array<[DockTab, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  data-dock-tab={id}
                  onClick={() => setDockTab(id)}
                  className={`px-3.5 py-2 rounded-t-lg text-xs font-extrabold transition ${
                    dockTab === id ? "bg-white/8 text-snow" : "text-fog hover:text-snow"
                  }`}
                >
                  {label}
                  {id === "console" && messages.some((m) => m.kind === "error") && (
                    <span className="ml-1.5 inline-block w-2 h-2 rounded-full bg-rose align-middle" />
                  )}
                </button>
              ))}
              <button
                className="ml-auto btn btn-ghost btn-sm"
                title="Collapse dock"
                onClick={(e) => {
                  const dock = (e.currentTarget.closest(".h-\\[290px\\]") as HTMLElement) ?? null;
                  dock?.style.setProperty("height", dock.style.height === "36px" ? "290px" : "36px");
                }}
              >
                ⌄
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              {dockTab === "logic" && <LogicBuilder />}
              {dockTab === "code" && <CodeView />}
              {dockTab === "console" && <ConsolePanel messages={messages} />}
              {dockTab === "tutorial" && <TutorialPanel />}
            </div>
          </div>
        </div>

        {/* right */}
        <div className="w-[280px] shrink-0 hidden lg:flex flex-col min-h-0">
          <InspectorPanel />
        </div>
      </div>

      <PreviewModal open={previewOpen} onClose={() => setPreviewOpen(false)} onMessage={pushMessage} />
      <Toasts />
    </div>
  );
}

function useProgressSafe(): void {
  import("@/stores/progress").then(({ useProgress }) => useProgress.getState().hydrate());
}
