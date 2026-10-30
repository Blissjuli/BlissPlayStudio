"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import Modal from "@/components/ui/Modal";
import CinematicPreview from "@/components/dashboard/CinematicPreview";
import Toasts from "@/components/ui/Toasts";
import { LESSONS } from "@/lib/courses";
import {
  deleteLocalProject,
  listLocalProjects,
  loadLocalProject,
  saveLocalProject,
  type ProjectIndexEntry,
} from "@/lib/projects";
import { getTemplate, TEMPLATES } from "@/lib/templates";
import { createProjectDoc } from "@/lib/defaults";
import type { ProjectDoc } from "@/lib/types";
import { buildCode } from "@/lib/webbuilder/code";
import {
  MAX_PROJECT_FILE_BYTES,
  ProjectFileError,
  readProjectFile,
  stashProjectNotice,
} from "@/lib/webbuilder/projectFile";
import {
  STORAGE_FULL_MESSAGE,
  deleteWebDoc,
  importWebDoc,
  listWebDocs,
  loadWebDoc,
  type ProjectSummary,
} from "@/lib/webbuilder/store";
import { useAuth } from "@/stores/auth";
import { BADGES, currentStreak, levelFor, levelFloor, useProgress } from "@/stores/progress";

function nextLevelProgress(xp: number): { level: number; pct: number; needed: number } {
  const level = levelFor(xp);
  const cur = levelFloor(level);
  const next = levelFloor(level + 1);
  return { level, pct: Math.min(100, Math.round(((xp - cur) / (next - cur)) * 100)), needed: next - xp };
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAdmin, init } = useAuth();
  const progress = useProgress();
  const [projects, setProjects] = useState<ProjectIndexEntry[]>([]);
  const [webProjects, setWebProjects] = useState<ProjectSummary[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [renaming, setRenaming] = useState<ProjectIndexEntry | null>(null);
  const [renameVal, setRenameVal] = useState("");
  const [fileBusy, setFileBusy] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    init();
    useProgress.getState().hydrate();
    setProjects(listLocalProjects());
    setWebProjects(listWebDocs());
  }, [init]);

  const doOpenProjectFile = async (file: File) => {
    setFileBusy(true);
    setFileError(null);
    try {
      if (file.size > MAX_PROJECT_FILE_BYTES) {
        throw new ProjectFileError("That file is too large to be a page project.");
      }
      const text = await file.text();
      const imported = readProjectFile(text);
      const { doc: saved, stored } = importWebDoc(imported);
      if (!stored) throw new ProjectFileError(STORAGE_FULL_MESSAGE);
      setWebProjects(listWebDocs());
      stashProjectNotice(
        saved.id,
        saved.name === imported.name
          ? `Opened “${saved.name}”.`
          : `Opened “${saved.name}” — kept your existing page too.`
      );
      router.push(`/builder/${saved.id}`);
    } catch (error) {
      setFileError(
        error instanceof ProjectFileError
          ? error.message
          : "That file could not be opened. Choose a .blissweb project file."
      );
    } finally {
      setFileBusy(false);
    }
  };

  const doDeleteWeb = (entry: ProjectSummary) => {
    if (!confirm(`Delete "${entry.name}"? The page cannot be recovered.`)) return;
    deleteWebDoc(entry.id);
    setWebProjects(listWebDocs());
  };

  const lp = nextLevelProgress(progress.xp);
  const streak = useMemo(() => currentStreak(progress.activityDates), [progress.activityDates]);
  const nextLesson = useMemo(
    () => LESSONS.find((l) => !useProgress.getState().lessonsDone.includes(l.id)),
    [progress.lessonsDone]
  );

  const createFromTemplate = (templateId: string) => {
    const tpl = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0];
    const doc: ProjectDoc = tpl.build();
    doc.project.name = tpl.id === "blank" ? "My New Game" : tpl.name;
    saveLocalProject(doc);
    useProgress.getState().record("gamesCreated");
    router.push(`/editor/${doc.project.id}`);
  };

  const doDuplicate = (entry: ProjectIndexEntry) => {
    const src = loadLocalProject(entry.id);
    if (!src) return;
    const copy: ProjectDoc = JSON.parse(JSON.stringify(src));
    copy.project.id = `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    copy.project.createdAt = Date.now();
    copy.project.updatedAt = Date.now();
    copy.project.name = `${src.project.name} copy`;
    saveLocalProject(copy);
    useProgress.getState().record("gamesCreated");
    setProjects(listLocalProjects());
  };

  const doRename = () => {
    if (!renaming) return;
    const src = loadLocalProject(renaming.id);
    if (src && renameVal.trim()) {
      src.project.name = renameVal.trim();
      saveLocalProject(src);
    }
    setRenaming(null);
    setProjects(listLocalProjects());
  };

  const doDelete = (entry: ProjectIndexEntry) => {
    if (!confirm(`Delete "${entry.name}"? This cannot be undone.`)) return;
    deleteLocalProject(entry.id);
    setProjects(listLocalProjects());
  };

  return (
    <>
      <SiteHeader />
      <Toasts />
      <main className="max-w-6xl mx-auto px-5 py-10 min-h-[70vh]">
        {/* welcome */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8 slide-up">
          <div>
            <h1 className="text-3xl font-black tracking-tight">
              Welcome to BlissPlay Studio {user ? `👋` : "👋"}
            </h1>
            <p className="text-fog mt-1.5">
              {user ? `Good to see you, ${user.displayName}. ` : ""}
              Build a real page, then read the code behind it.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/dashboard/new" className="btn btn-primary px-6 py-3 text-base">
              + New page
            </Link>
            <button className="btn btn-ghost px-4 py-3 text-base" onClick={() => setPickerOpen(true)}>
              + New game
            </button>
            <button
              className="btn btn-ghost px-4 py-3 text-base"
              onClick={() => fileRef.current?.click()}
              disabled={fileBusy}
              title="Open a .blissweb project file saved on this computer"
            >
              {fileBusy ? "Opening…" : "Open file"}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".blissweb,.json,application/json"
              className="sr-only"
              tabIndex={-1}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void doOpenProjectFile(file);
              }}
            />
            {isAdmin && (
              <a href="/bliss" className="btn btn-ghost px-4 py-3 text-base">
                🔑 Admin Panel
              </a>
            )}
          </div>
        </div>

        {fileError && (
          <p
            className="card p-3 mb-4 text-sm"
            role="alert"
            style={{ color: "#fda4af", borderColor: "rgba(251,113,133,.35)" }}
          >
            {fileError}
          </p>
        )}

        <div className="grid lg:grid-cols-3 gap-5">
          {/* projects */}
          <section className="lg:col-span-2 space-y-4">
            <h2 className="label">My websites</h2>

            {webProjects.length === 0 ? (
              <div className="card p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold">Build your first real page</h3>
                  <p className="text-sm text-fog mt-1">
                    Start from a page template, then read and edit the code it writes.
                  </p>
                </div>
                <Link href="/dashboard/new" className="btn btn-primary btn-sm">
                  Browse templates
                </Link>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {webProjects.map((p) => (
                  <div key={p.id} className="card card-hover p-4">
                    <Link href={`/builder/${p.id}`} className="block">
                      <WebProjectPreview id={p.id} />
                      <h3 className="font-bold truncate mt-3">{p.name}</h3>
                      <p className="text-xs text-fog mt-0.5">
                        Website · edited {new Date(p.updatedAt).toLocaleDateString()}
                      </p>
                    </Link>
                    <div className="flex gap-1.5 mt-3">
                      <Link href={`/builder/${p.id}`} className="btn btn-ghost btn-sm flex-1">
                        Open
                      </Link>
                      <button
                        className="btn btn-danger btn-sm"
                        title="Delete"
                        onClick={() => doDeleteWeb(p)}
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <h2 className="label pt-3">My games</h2>
            {projects.length === 0 ? (
              <div className="card p-10 text-center">
                <div className="text-5xl mb-4">🕹️</div>
                <h3 className="font-bold text-lg mb-2">No games yet — let's fix that!</h3>
                <p className="text-sm text-fog mb-5">Pick a template or start from a blank stage.</p>
                <button className="btn btn-primary" onClick={() => setPickerOpen(true)}>
                  Create your first game
                </button>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {projects.map((p) => (
                  <div key={p.id} className="card card-hover p-4">
                    <Link href={`/editor/${p.id}`} className="block">
                      <ProjectPreview id={p.id} name={p.name} />
                      <h3 className="font-bold truncate mt-3">{p.name}</h3>
                      <p className="text-xs text-fog mt-0.5">
                        {p.objectCount} objects · edited{" "}
                        {new Date(p.updatedAt).toLocaleDateString()}
                      </p>
                    </Link>
                    <div className="flex gap-1.5 mt-3">
                      <Link href={`/editor/${p.id}`} className="btn btn-ghost btn-sm flex-1">
                        Open
                      </Link>
                      <button className="btn btn-ghost btn-sm" title="Rename" onClick={() => { setRenaming(p); setRenameVal(p.name); }}>
                        ✏️
                      </button>
                      <button className="btn btn-ghost btn-sm" title="Duplicate" onClick={() => doDuplicate(p)}>
                        ⧉
                      </button>
                      <button className="btn btn-danger btn-sm" title="Delete" onClick={() => doDelete(p)}>
                        🗑
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* right rail */}
          <aside className="space-y-5">
            {/* XP */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold">Level {lp.level}</h3>
                <span className="chip">{progress.xp} XP</span>
              </div>
              <div className="h-2.5 rounded-full bg-white/8 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${lp.pct}%`, background: "linear-gradient(90deg,#7c5cff,#22d3ee)" }}
                />
              </div>
              <p className="text-xs text-fog mt-2">{lp.needed} XP to level {lp.level + 1}</p>
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-line text-sm">
                <span className="text-fog">🔥 Streak</span>
                <span className="font-bold">{streak} day{streak === 1 ? "" : "s"}</span>
              </div>
            </div>

            {/* continue learning */}
            <div className="card p-5">
              <h3 className="font-bold mb-3">Continue learning</h3>
              {nextLesson ? (
                <>
                  <p className="text-sm text-fog mb-3">{nextLesson.summary}</p>
                  <Link href={`/learn/${nextLesson.id}`} className="btn btn-ghost btn-sm w-full">
                    {nextLesson.title} →
                  </Link>
                </>
              ) : (
                <p className="text-sm text-mint">🎉 All lessons complete! You're a BlissPlay graduate.</p>
              )}
            </div>

            {/* weekly challenge teaser */}
            <div className="card grad-border p-5">
              <span className="chip chip-pro mb-3">Weekly challenge</span>
              <h3 className="font-bold">🚀 Space Shooter Challenge</h3>
              <p className="text-sm text-fog mt-1.5 mb-3">
                Build a game with a player, falling enemies, collision and score.
              </p>
              <div className="flex items-center justify-between text-xs text-fog mb-3">
                <span>Reward</span>
                <span className="font-bold text-amber">+500 XP</span>
              </div>
              <button className="btn btn-primary btn-sm w-full" onClick={() => createFromTemplate("falling-stars")}>
                Accept challenge
              </button>
            </div>

            {/* badges */}
            <div className="card p-5">
              <h3 className="font-bold mb-3">
                Achievements <span className="text-fog text-sm">({progress.badges.length}/{BADGES.length})</span>
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {BADGES.map((b) => {
                  const owned = progress.badges.includes(b.id);
                  return (
                    <div
                      key={b.id}
                      title={`${b.name} — ${b.desc}`}
                      className={`aspect-square rounded-xl grid place-items-center text-xl border ${
                        owned ? "border-accent/50 bg-accent/15" : "border-line bg-white/3 opacity-35 grayscale"
                      }`}
                    >
                      {b.emoji}
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* template picker */}
      <Modal open={pickerOpen} onClose={() => setPickerOpen(false)} title="Choose a starting point" wide>
        <div className="grid sm:grid-cols-2 gap-4">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              className="card card-hover p-4 text-left"
              onClick={() => {
                setPickerOpen(false);
                createFromTemplate(t.id);
              }}
            >
              <TemplatePreviewWrapper id={t.id} />
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xl">{t.emoji}</span>
                <h4 className="font-bold">{t.name}</h4>
              </div>              <p className="text-xs text-fog mt-1 leading-relaxed">{t.desc}</p>
              <div className="flex gap-1.5 mt-2.5 flex-wrap">
                <span className="chip">{t.difficulty}</span>
                <span className="chip">~{t.minutes} min</span>
              </div>
            </button>
          ))}
        </div>
      </Modal>

      {/* rename modal */}
      <Modal open={!!renaming} onClose={() => setRenaming(null)} title="Rename project">
        <input
          className="input"
          value={renameVal}
          autoFocus
          onChange={(e) => setRenameVal(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && doRename()}
        />
        <div className="flex gap-2 justify-end mt-4">
          <button className="btn btn-ghost" onClick={() => setRenaming(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={doRename}>Save name</button>
        </div>
      </Modal>

      <SiteFooter />
    </>
  );
}

/** Lazily builds the template doc for its preview thumbnail. */
function TemplatePreviewWrapper({ id }: { id: string }) {
  const doc = useMemo(() => getTemplate(id)?.build(), [id]);
  return doc ? <CinematicPreview doc={doc} height={120} /> : null;
}

/** Renders a live preview for one of the user's saved projects. */
function ProjectPreview({ id, name }: { id: string; name: string }) {
  const doc = useMemo(() => {
    try {
      const d = loadLocalProject(id);
      return d ?? createProjectDoc(name);
    } catch {
      return createProjectDoc(name);
    }
  }, [id, name]);
  return <CinematicPreview doc={doc} height={132} />;
}

/** Renders the real generated HTML of a saved website in a small frame. */
function WebProjectPreview({ id }: { id: string }) {
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    const doc = loadWebDoc(id);
    setCode(doc ? buildCode(doc).full : null);
  }, [id]);

  if (!code) {
    return (
      <div
        className="grid place-items-center text-xs text-fog"
        style={{
          height: 120,
          borderRadius: 10,
          border: "1px solid var(--color-line)",
          background: "#080710",
        }}
      >
        Page unavailable
      </div>
    );
  }

  return (
    <div
      style={{
        height: 120,
        overflow: "hidden",
        borderRadius: 10,
        border: "1px solid var(--color-line)",
        background: "#080710",
        position: "relative",
      }}
    >
      <iframe
        title=""
        srcDoc={code}
        sandbox="allow-scripts"
        tabIndex={-1}
        loading="lazy"
        style={{
          width: "200%",
          height: 240,
          border: 0,
          transform: "scale(0.5)",
          transformOrigin: "top left",
          pointerEvents: "none",
          background: "#080710",
        }}
      />
    </div>
  );
}
