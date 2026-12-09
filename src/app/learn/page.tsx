"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { LESSONS, LEVEL_META, type LessonLevel } from "@/lib/courses";
import { useProgress } from "@/stores/progress";

const ORDER: LessonLevel[] = ["beginner", "intermediate", "advanced"];

export default function LearnPage() {
  const [, force] = useState(0);
  useEffect(() => {
    useProgress.getState().hydrate();
    const unsub = useProgress.subscribe(() => force((n) => n + 1));
    return unsub;
  }, []);

  return (
    <>
      <SiteHeader />
      <main className="w-full px-5 sm:px-8 xl:px-10 py-12 min-h-[70vh]">
        <h1 className="text-4xl font-black tracking-tight slide-up">Learn to build for the web</h1>
        <p className="text-fog mt-2 mb-8 max-w-2xl slide-up" style={{ animationDelay: "60ms" }}>
          Sixteen short lessons take you from your first heading to a published
          page. Every example uses the same HTML, CSS and JavaScript the Builder
          writes. +30 XP per lesson.
        </p>

        <Link
          href="/lab"
          className="card card-hover p-5 mb-10 flex flex-wrap items-center gap-4 border-accent/25"
        >
          <span className="w-11 h-11 rounded-xl grid place-items-center text-xl bg-accent/15 border border-accent/30">
            🧪
          </span>
          <div className="flex-1 min-w-[220px]">
            <div className="flex items-center gap-2 mb-1">
              <h2 className="font-extrabold">Code Lab</h2>
              <span className="chip !text-accent !border-accent/40">New</span>
            </div>
            <p className="text-sm text-fog leading-relaxed">
              Drag real HTML, CSS and JavaScript blocks, watch the page run, and
              flip any block over to see the code it writes.
            </p>
          </div>
          <span className="btn btn-primary btn-sm">Open Code Lab →</span>
        </Link>

        {ORDER.map((level) => (
          <section key={level} className="mb-12">
            <div className="flex items-center gap-2.5 mb-4">
              <span
                className="w-3 h-3 rounded-full"
                style={{ background: LEVEL_META[level].color }}
              />
              <h2 className="text-xl font-extrabold">{LEVEL_META[level].label}</h2>
              <span className="chip ml-1">
                {LESSONS.filter((l) => l.level === level && useProgress.getState().lessonsDone.includes(l.id)).length}
                /{LESSONS.filter((l) => l.level === level).length} done
              </span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {LESSONS.filter((l) => l.level === level).map((lesson, i) => {
                const done = useProgress.getState().lessonsDone.includes(lesson.id);
                return (
                  <Link
                    key={lesson.id}
                    href={`/learn/${lesson.id}`}
                    className={`card card-hover p-5 block ${done ? "border-mint/30" : ""}`}
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-xs font-black text-fog tracking-widest">
                        {level === "beginner" ? `B${i + 1}` : level === "intermediate" ? `I${i + 1}` : `A${i + 1}`}
                      </span>
                      {done ? (
                        <span className="chip !text-mint !border-mint/40">✓ Done</span>
                      ) : (
                        <span className="text-xs text-fog">{lesson.minutes} min</span>
                      )}
                    </div>
                    <h3 className="font-bold mb-1.5">{lesson.title}</h3>
                    <p className="text-sm text-fog leading-relaxed">{lesson.summary}</p>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
