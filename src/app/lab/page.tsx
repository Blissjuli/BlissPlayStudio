"use client";

// ─────────────────────────────────────────────────────────────
// /lab — the Code Lab. A Scratch-style three-column workspace:
// palette → script canvas → live preview + challenges.
//
// The page is only orchestration: blocks come from the registry,
// code from `compileProject`, and lessons from each block's
// registry entry. Nothing here knows about a specific block type.
// ─────────────────────────────────────────────────────────────

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import LabCanvas from "@/components/lab/LabCanvas";
import LabChallenges from "@/components/lab/LabChallenges";
import LabCodeEditor, { type CodeDraft } from "@/components/lab/LabCodeEditor";
import LabLesson from "@/components/lab/LabLesson";
import LabPalette from "@/components/lab/LabPalette";
import LabPreview, { type CodeTab } from "@/components/lab/LabPreview";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import Toasts from "@/components/ui/Toasts";
import { codeTabForType, compileProject } from "@/lib/lab/compile";
import { parseCodeToProject, summariseParse } from "@/lib/lab/parse";
import { findBlock, findBlockLocation } from "@/lib/lab/project";
import { getLabBlockDef } from "@/lib/lab/registry";
import { useLab } from "@/lib/lab/store";
import type { LabBlock } from "@/lib/lab/types";
import { useAuth } from "@/stores/auth";
import { useProgress } from "@/stores/progress";
import "./lab.css";

type Mode = "blocks" | "code";

const EMPTY_DRAFT: CodeDraft = { html: "", css: "", js: "" };

export default function CodeLabPage() {
  const project = useLab((state) => state.project);
  const selectedId = useLab((state) => state.selectedId);
  const announce = useLab((state) => state.announce);
  const announceAt = useLab((state) => state.announceAt);
  const starsReady = useLab((state) => state.starsReady);
  const select = useLab((state) => state.select);
  const addBlock = useLab((state) => state.addBlock);
  const replaceProject = useLab((state) => state.replaceProject);
  const say = useLab((state) => state.say);

  const authReady = useAuth((state) => state.ready);
  const uid = useAuth((state) => state.user?.uid ?? null);
  const initAuth = useAuth((state) => state.init);

  const [mode, setMode] = useState<Mode>("blocks");
  const [draft, setDraft] = useState<CodeDraft>(EMPTY_DRAFT);
  const [lessonOpen, setLessonOpen] = useState(false);
  const [parseNote, setParseNote] = useState<string | null>(null);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);

  useEffect(() => {
    void initAuth();
    useProgress.getState().hydrate();
  }, [initAuth]);

  // Wait for auth to settle so a signed-in child gets their own draft
  // and stars rather than the guest copy.
  useEffect(() => {
    if (!authReady) return;
    void useLab.getState().hydrate(uid);
  }, [authReady, uid]);

  const compiled = useMemo(() => compileProject(project), [project]);

  const selected = useMemo(
    () => (selectedId ? findBlock(project.blocks, selectedId) : null),
    [project.blocks, selectedId]
  );
  const selectedDef = selected ? getLabBlockDef(selected.type) : undefined;

  const highlight = useMemo<{ tab: CodeTab; blockId: string } | null>(() => {
    if (!selectedId || !selectedDef) return null;
    return { tab: codeTabForType(selectedDef.type), blockId: selectedId };
  }, [selectedId, selectedDef]);

  useEffect(() => {
    if (!selected) setLessonOpen(false);
  }, [selected]);

  /** Palette additions land where the child is looking. */
  const addFromPalette = useCallback(
    (type: string) => {
      const def = getLabBlockDef(type);
      if (!def) return;
      const state = useLab.getState();
      const location = state.selectedId
        ? findBlockLocation(state.project.blocks, state.selectedId)
        : null;

      if (!location) {
        state.addBlock(type);
        return;
      }

      const selectedBlockDef = getLabBlockDef(location.block.type);

      // Matching wrapper selected: put the new block inside it.
      if (selectedBlockDef?.wrapper === def.category) {
        state.addBlock(type, location.block.id, location.block.children.length);
        return;
      }

      const parentDef = location.parent
        ? getLabBlockDef(location.parent.type)
        : undefined;

      // Can't live beside the selection (for example an HTML block
      // selected inside a CSS @media). Add at the root instead.
      if (parentDef?.wrapper && parentDef.wrapper !== def.category) {
        state.addBlock(type);
        return;
      }

      state.addBlock(
        type,
        location.parent?.id ?? null,
        location.index + 1,
        location.branch
      );
    },
    []
  );

  const openLesson = useCallback(
    (block: LabBlock) => {
      select(block.id);
      setLessonOpen(true);
    },
    [select]
  );

  const startCodeMode = useCallback(() => {
    setDraft({
      html: compiled.html.text,
      css: compiled.css.text,
      js: compiled.js.text,
    });
    setParseNote(null);
    setParseWarnings([]);
    setMode("code");
    setLessonOpen(false);
  }, [compiled]);

  const backToBlocks = useCallback(() => {
    setMode("blocks");
    setParseNote(null);
    setParseWarnings([]);
  }, []);

  const updateDraft = useCallback((tab: keyof CodeDraft, value: string) => {
    setDraft((current) => ({ ...current, [tab]: value }));
  }, []);

  const convertCode = useCallback(() => {
    const result = parseCodeToProject({
      html: draft.html,
      css: draft.css,
      js: draft.js,
      title: project.title,
    });
    const summary = summariseParse(result);
    replaceProject(
      result.project,
      `${summary}. Check the canvas — unknown code is ignored safely.`
    );
    setParseWarnings(result.warnings);
    setParseNote(
      result.warnings.length
        ? `${summary}. ${result.warnings.length} note${
            result.warnings.length === 1 ? "" : "s"
          } to check below.`
        : `${summary}. Every line was recognised.`
    );
    setMode("blocks");
  }, [draft, project.title, replaceProject]);

  return (
    <>
      <SiteHeader />
      <Toasts />
      <main className="lab-page">
        <header className="lab-hero">
          <div>
            <p className="lab-eyebrow">Code Lab</p>
            <h1 className="lab-title">
              Build a real page, one block at a time
            </h1>
            <p className="lab-sub">
              Drag blocks to make HTML, CSS and JavaScript — then read the real
              code they write, or edit the code and turn it back into blocks.
            </p>
          </div>
          <div className="lab-hero-side">
            <div className="lab-legend" aria-label="Block colours">
              <span className="lab-legend-item lab-legend-item--html">HTML</span>
              <span className="lab-legend-item lab-legend-item--css">CSS</span>
              <span className="lab-legend-item lab-legend-item--js">JS</span>
            </div>
            <Link href="/learn" className="btn btn-ghost btn-sm">
              Learn the code →
            </Link>
          </div>
        </header>

        <div className="lab-layout">
          <div className="lab-col lab-col--palette">
            <LabPalette onAdd={addFromPalette} />
          </div>

          <div className="lab-col lab-col--canvas">
            {mode === "blocks" ? (
              <LabCanvas onSelectBlock={openLesson} onEditCode={startCodeMode} />
            ) : (
              <LabCodeEditor
                draft={draft}
                onChange={updateDraft}
                onParse={convertCode}
                onBack={backToBlocks}
                note={parseNote}
                warnings={parseWarnings}
              />
            )}

            {mode === "blocks" && parseNote && (
              <p className="lab-parse-note" role="status">
                {parseNote}
              </p>
            )}
            {mode === "blocks" && parseWarnings.length > 0 && (
              <ul className="lab-warnings" aria-label="Conversion notes">
                {parseWarnings.slice(0, 4).map((warning, index) => (
                  <li key={index}>💡 {warning}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="lab-col lab-col--right">
            <LabPreview
              compiled={compiled}
              title={project.title}
              source={mode === "code" ? draft : undefined}
              codeMode={mode === "code"}
              highlight={highlight}
              onNotify={say}
            />
            {starsReady ? (
              <LabChallenges compiled={compiled} />
            ) : (
              <section
                className="lab-challenges lab-challenges--loading"
                aria-busy="true"
                aria-label="Loading star progress"
              >
                <div className="lab-panel-head">
                  <div>
                    <h2 className="lab-panel-title">Challenges</h2>
                    <p className="lab-panel-sub">Finding your stars…</p>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>

        {lessonOpen && selectedDef && (
          <LabLesson def={selectedDef} onClose={() => setLessonOpen(false)} />
        )}

        <p className="sr-only" aria-live="polite" aria-atomic="true">
          <span key={announceAt}>{announce}</span>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
