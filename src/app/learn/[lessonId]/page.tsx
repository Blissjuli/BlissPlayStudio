"use client";

import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import SiteHeader from "@/components/site/SiteHeader";
import { LESSONS, getLesson } from "@/lib/courses";
import { useProgress } from "@/stores/progress";

// ── tiny markdown-lite renderer for lesson bodies ────────────
function renderBody(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**"))
      return <strong key={i} className="text-snow">{p.slice(2, -2)}</strong>;
    if (p.startsWith("`") && p.endsWith("`"))
      return (
        <code key={i} className="codeblock bg-white/8 border border-line rounded px-1.5 py-0.5 text-cyan">
          {p.slice(1, -1)}
        </code>
      );
    return <span key={i}>{p}</span>;
  });
}

function LessonPreview({ preview }: { preview: NonNullable<import("@/lib/courses").Lesson["preview"]> }) {
  const srcDoc = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; background: #ffffff; color: #222633; line-height: 1.55; }
  body { padding: 18px; font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
${preview.css ?? ""}
</style>
</head>
<body>
${preview.html}
${preview.js ? `<script>${preview.js}</script>` : ""}
</body>
</html>`;

  return (
    <figure className="rounded-2xl border border-line overflow-hidden mt-6 bg-white">
      <iframe
        title="Live example for this lesson"
        srcDoc={srcDoc}
        sandbox="allow-scripts"
        className="w-full block"
        style={{ height: 230, border: 0, background: "#fff" }}
      />
      <figcaption className="px-4 py-2.5 text-xs text-fog border-t border-line bg-panel">
        {preview.note ?? "This example runs in a small sandbox. Edit the code in Code Lab to make it yours."}
      </figcaption>
    </figure>
  );
}

function CodeBlock({ lang, src }: { lang: string; src: string }) {
  return (
    <div className="rounded-xl border border-line bg-[#0a0a14] overflow-hidden my-4">
      <div className="px-4 py-2 border-b border-line text-xs font-bold text-fog flex justify-between">
        <span>{lang}</span>
        <button
          className="hover:text-snow"
          onClick={() => navigator.clipboard?.writeText(src).catch(() => {})}
        >
          copy
        </button>
      </div>
      <pre className="codeblock p-4 overflow-x-auto text-[12px]">
        <code>{src}</code>
      </pre>
    </div>
  );
}

export default function LessonPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const router = useRouter();
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    params.then((p) => setLessonId(p.lessonId));
  }, [params]);

  const lesson = lessonId ? getLesson(lessonId) : undefined;
  const idx = useMemo(
    () => (lesson ? LESSONS.findIndex((l) => l.id === lesson.id) : -1),
    [lesson]
  );

  useEffect(() => {
    useProgress.getState().hydrate();
  }, []);

  if (!lessonId) return <div className="min-h-screen" />;
  // Next.js dynamic param that doesn't match a lesson → 404
  if (!lesson) notFound();

  const allCorrect =
    checked &&
    lesson.quiz.every((q, qi) => answers[qi] === q.answer);

  const submitQuiz = () => {
    setChecked(true);
    if (lesson.quiz.every((q, qi) => answers[qi] === q.answer)) {
      useProgress.getState().completeLesson(lesson.id);
    }
  };

  const nextLesson = idx >= 0 ? LESSONS[idx + 1] : undefined;

  return (
    <>
      <SiteHeader />
      <main className="w-full max-w-3xl px-5 sm:px-8 xl:px-10 py-10 min-h-[70vh]">
        <Link href="/learn" className="text-sm text-fog hover:text-snow">← All lessons</Link>
        <h1 className="text-4xl font-black tracking-tight mt-3">{lesson.title}</h1>
        <p className="text-fog mt-2 mb-8">{lesson.summary} · {lesson.minutes} min read</p>

        <Link
          href="/lab"
          className="card card-hover p-4 mb-8 flex flex-wrap items-center gap-3 border-accent/25"
        >
          <span className="text-xl" aria-hidden>🧪</span>
          <div className="flex-1 min-w-[200px]">
            <p className="font-bold text-sm">Try it in Code Lab</p>
            <p className="text-xs text-fog mt-0.5">
              Build this lesson with drag-and-drop blocks and read the real code.
            </p>
          </div>
          <span className="btn btn-ghost btn-sm">Open Code Lab →</span>
        </Link>

        {/* sections */}
        <div className="space-y-5">
          {lesson.sections.map((sec, i) => (
            <div key={i}>
              {sec.heading && <h2 className="text-xl font-bold mb-2">{sec.heading}</h2>}
              {sec.body && (
                <p className="leading-relaxed text-[15px] text-fog">
                  {renderBody(sec.body)}
                </p>
              )}
              {sec.code && <CodeBlock lang={sec.code.lang} src={sec.code.src} />}
              {sec.list && (
                <ul className="space-y-2 mt-2">
                  {sec.list.map((li, j) => (
                    <li key={j} className="flex gap-2.5 text-[15px] text-fog">
                      <span className="text-accent mt-1">▸</span>
                      <span>{renderBody(li)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>

        {lesson.preview && (
          <section className="mt-8" aria-labelledby="lesson-preview-heading">
            <h2 id="lesson-preview-heading" className="text-xl font-bold mb-1">
              See it running
            </h2>
            <p className="text-sm text-fog">
              A real page, not an animation. This is the kind of output your blocks produce.
            </p>
            <LessonPreview preview={lesson.preview} />
          </section>
        )}

        <section className="card p-5 mt-8 border-amber/30" aria-labelledby="lesson-challenge-heading">
          <p className="label text-amber mb-2">Try it yourself</p>
          <h2 id="lesson-challenge-heading" className="font-extrabold mb-2">
            Your challenge
          </h2>
          <p className="text-[15px] leading-relaxed text-fog">{renderBody(lesson.challenge)}</p>
          {lesson.hint && (
            <p className="text-sm leading-relaxed text-fog mt-3 rounded-xl border border-line bg-white/4 px-4 py-3">
              💡 {renderBody(lesson.hint)}
            </p>
          )}
          <div className="flex flex-wrap gap-2 mt-4">
            <Link href="/dashboard/new" className="btn btn-primary btn-sm">
              Build this page
            </Link>
            <Link href="/lab" className="btn btn-ghost btn-sm">
              Try it in Code Lab
            </Link>
          </div>
        </section>

        {/* quiz */}
        <div className="card grad-border p-6 mt-8">
          {lesson.note && (
            <div className="rounded-xl border border-accent/30 bg-accent/10 p-4 mb-6">
              <p className="text-[11px] font-extrabold tracking-widest uppercase text-accent mb-1.5">
                📖 Before you answer
              </p>
              <p className="text-sm text-fog leading-relaxed">{renderBody(lesson.note)}</p>
            </div>
          )}
          <h2 className="font-extrabold text-lg mb-4">🧠 Quick check</h2>
          <div className="space-y-6">
            {lesson.quiz.map((q, qi) => (
              <div key={qi}>
                <p className="font-bold mb-2.5 text-sm">
                  <span className="text-accent mr-1.5">{qi + 1}.</span>
                  {q.q}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt, oi) => {
                    const picked = answers[qi] === oi;
                    const correct = checked && oi === q.answer;
                    const wrong = checked && picked && oi !== q.answer;
                    return (
                      <button
                        key={oi}
                        onClick={() => !checked && setAnswers((a) => ({ ...a, [qi]: oi }))}
                        className={`w-full text-left text-sm px-4 py-2.5 rounded-xl border transition ${
                          correct
                            ? "border-mint/60 bg-mint/15 text-mint"
                            : wrong
                              ? "border-rose/50 bg-rose/10 text-rose"
                              : picked
                                ? "border-accent/60 bg-accent/15"
                                : "border-line bg-white/4 hover:border-line-2"
                        }`}
                      >
                        {opt}
                        {correct && " ✓"}
                        {wrong && " ✗"}
                      </button>
                    );
                  })}
                </div>
                {checked && q.explain && (
                  <p className="text-xs mt-2 bg-white/4 border border-line rounded-lg px-3 py-2 text-fog">
                    💡 {q.explain}
                  </p>
                )}
              </div>
            ))}
          </div>

          {!checked ? (
            <button className="btn btn-primary w-full mt-6" onClick={submitQuiz}>
              Check my answers (+30 XP)
            </button>
          ) : allCorrect ? (
            <div className="mt-6 rounded-xl border border-mint/40 bg-mint/10 p-4 text-left">
              <p className="font-bold text-mint">✓ Correct! Lesson complete — +30 XP</p>
              <div className="flex flex-wrap gap-2 justify-start mt-4">
                <Link href="/learn" className="btn btn-ghost btn-sm">Back to lessons</Link>
                {nextLesson && (
                  <button className="btn btn-primary btn-sm" onClick={() => { setAnswers({}); setChecked(false); router.push(`/learn/${nextLesson.id}`); }}>
                    Next lesson: {nextLesson.title} →
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-amber/40 bg-amber/10 p-4 text-left">
              <p className="font-bold text-amber text-sm">Almost! Review the highlighted answers and try again.</p>
              <button
                className="btn btn-ghost btn-sm mt-3"
                onClick={() => {
                  setAnswers({});
                  setChecked(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                Try again
              </button>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
