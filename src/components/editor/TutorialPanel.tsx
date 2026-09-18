"use client";

// Tutorial dock tab — the beginner mission chain. Steps check the
// LIVE project state and award XP automatically as they complete.

import { useEffect, useState } from "react";
import { MISSION_STEPS, missionProgress } from "@/lib/missions";
import { useProgress } from "@/stores/progress";
import { useEditor } from "@/stores/editor";

export default function TutorialPanel() {
  const doc = useEditor((s) => s.doc);
  const missionDone = useProgress((s) => s.missionDone);

  // Watch live state → auto-award newly completed steps.
  useEffect(() => {
    if (!doc) return;
    const checks = missionProgress(doc);
    MISSION_STEPS.forEach((step, i) => {
      if (checks[i] && !missionDone.includes(step.id)) {
        useProgress.getState().completeMissionStep(step.id, step.xp);
        if (step.id === "m3-move") {
          import("@/stores/progress").then(({ useProgress }) => {
            const p = useProgress.getState();
            p.record("logicRules");
          });
        }
      }
    });
    // counters for badges
    const ruleCount = doc.objects.reduce((n, o) => n + o.logic.filter((r) => r.enabled && r.actions.length).length, 0);
    const hasCollision = doc.objects.some((o) => o.logic.some((r) => r.event.type === "collisionWith"));
    const p = useProgress.getState();
    if (ruleCount > (p.counters.logicRules ?? 0)) {
      useProgress.setState({ counters: { ...p.counters, logicRules: ruleCount } });
      p.record("__eval__");
    }
    if (hasCollision && !(p.counters.collisionRules ?? 0)) {
      useProgress.setState({ counters: { ...useProgress.getState().counters, collisionRules: 1 } });
      useProgress.getState().record("__eval__");
    }
  }, [doc, missionDone]);

  const checks = doc ? missionProgress(doc) : MISSION_STEPS.map(() => false);
  const doneCount = MISSION_STEPS.filter((s, i) => checks[i]).length;
  const allDone = doneCount === MISSION_STEPS.length;

  return (
    <div className="h-full overflow-y-auto p-4 min-h-0">
      <div className="max-w-xl mx-auto">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-extrabold">🎓 Mission 1 — Create Your First Game</h2>
          <span className="chip">{doneCount}/{MISSION_STEPS.length}</span>
        </div>
        <div className="h-2 rounded-full bg-[var(--editor-bg-subtle)] overflow-hidden mb-5">
          <div
            className="h-full transition-all duration-500"
            style={{
              width: `${(doneCount / MISSION_STEPS.length) * 100}%`,
              background: "linear-gradient(90deg,#7c5cff,#22d3ee)",
            }}
          />
        </div>

        <ol className="space-y-2">
          {MISSION_STEPS.map((step, i) => {
            const done = checks[i];
            const current = !done && checks.slice(0, i).every(Boolean);
            return (
              <li
                key={step.id}
                className={`rounded-xl border px-4 py-3 flex gap-3 items-start transition ${
                  done
                    ? "border-[var(--editor-accent-ok)] bg-[var(--editor-ok-soft)]"
                    : current
                      ? "border-[var(--editor-accent)] bg-[var(--editor-accent-soft)] pop-in"
                      : "border-[var(--editor-border)] bg-[var(--editor-bg-subtle)] opacity-70"
                }`}
              >
                <span
                  className={`mt-0.5 w-6 h-6 shrink-0 rounded-full grid place-items-center text-xs font-black ${
                    done ? "bg-[var(--editor-accent-ok)] text-white" : current ? "bg-[var(--editor-accent)] text-white" : "bg-[var(--editor-bg-subtle)] text-[var(--editor-text-secondary)]"
                  }`}
                >
                  {done ? "✓" : i + 1}
                </span>
                <div>
                  <p className="text-sm font-bold">{step.title}</p>
                  {!done && <p className="text-xs text-[var(--editor-text-secondary)] mt-0.5 leading-relaxed">{step.hint}</p>}
                  {current && <p className="text-[11px] text-[var(--editor-accent)] font-bold mt-1">→ You're up!</p>}
                  {done && (
                    <p className="text-[11px] text-[var(--editor-accent-ok)] mt-0.5">Completed · +{step.xp} XP</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        {allDone && (
          <div className="mt-5 card grad-border p-6 text-center pop-in">
            <div className="text-4xl mb-2">🏆</div>
            <h3 className="font-extrabold text-lg grad-text">Mission Complete!</h3>
            <p className="text-sm text-[var(--editor-text-secondary)] mt-1.5 leading-relaxed">
              You just used HTML (objects), CSS (styles) and JavaScript (events,
              collisions, variables). Open the Code tab below to see it for yourself.
            </p>
            <p className="chip mx-auto mt-3 !text-[var(--editor-warn)] !border-[var(--editor-warn)]">+120 XP earned</p>
          </div>
        )}

        <p className="text-[11px] text-[var(--editor-text-secondary)] opacity-70 mt-6 text-center">
          More missions, courses & weekly challenges are coming in Phase 2.
        </p>
      </div>
    </div>
  );
}
