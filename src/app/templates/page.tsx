"use client";

import { useRouter } from "next/navigation";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import TemplatePreview from "@/components/dashboard/CinematicPreview";
import { getTemplate, TEMPLATES } from "@/lib/templates";
import { saveLocalProject } from "@/lib/projects";
import type { ProjectDoc } from "@/lib/types";
import { useEffect, useMemo } from "react";
import { useProgress } from "@/stores/progress";

export default function TemplatesPage() {
  const router = useRouter();
  // Build all template docs once for previews.
  const docs = useMemo(() => {
    const map: Record<string, ProjectDoc> = {};
    for (const t of TEMPLATES) map[t.id] = t.build();
    return map;
  }, []);

  useEffect(() => {
    useProgress.getState().hydrate();
  }, []);

  const start = (id: string) => {
    const tpl = getTemplate(id);
    if (!tpl) return;
    const doc: ProjectDoc = tpl.build();
    doc.project.name = tpl.id === "blank" ? "My New Game" : tpl.name;
    saveLocalProject(doc);
    useProgress.getState().record("gamesCreated");
    router.push(`/editor/${doc.project.id}`);
  };

  return (
    <>
      <SiteHeader />
      <main className="max-w-6xl mx-auto px-5 py-12 min-h-[70vh]">
        <h1 className="text-4xl font-black tracking-tight slide-up">Game templates</h1>
        <p className="text-fog mt-2 mb-10 max-w-2xl slide-up" style={{ animationDelay: "60ms" }}>
          Real, playable starting points — open one and it's already running.
          Customize everything, then read how it works in Code View.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {TEMPLATES.map((t) => (
            <div key={t.id} className="card card-hover overflow-hidden flex flex-col">
              <div className="p-4 pb-0">
                <TemplatePreview doc={docs[t.id]} height={140} />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-2xl">{t.emoji}</span>
                  <h2 className="font-bold text-lg">{t.name}</h2>
                </div>
                <p className="text-sm text-fog leading-relaxed flex-1">{t.desc}</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  <span className={`chip ${t.difficulty === "Beginner" ? "!text-mint" : t.difficulty === "Advanced" ? "!text-rose" : "!text-amber"}`}>
                    {t.difficulty}
                  </span>
                  <span className="chip">⏱ ~{t.minutes} min</span>
                  {t.techs.slice(0, 2).map((tech) => (
                    <span key={tech} className="chip">{tech}</span>
                  ))}
                </div>
                <button className="btn btn-primary w-full mt-4" onClick={() => start(t.id)}>
                  Start building →
                </button>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-fog/60 mt-8">
          🛍️ Community marketplace (premium templates & asset packs) is on the roadmap — creators will keep the majority of each sale.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
