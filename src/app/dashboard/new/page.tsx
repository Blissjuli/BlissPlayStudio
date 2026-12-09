"use client";

// Template picker for the website builder. Every card shows a live
// render of the template's real HTML — no screenshots, no placeholders.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { buildCode } from "@/lib/webbuilder/code";
import { createWebDoc, listWebDocs } from "@/lib/webbuilder/store";
import { WEB_TEMPLATES, type WebTemplate } from "@/lib/webbuilder/templates";
import "./picker.css";

type Mode = "all" | "page" | "part";

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "all", label: "Everything", hint: "Pages and parts" },
  { id: "page", label: "Whole pages", hint: "Complete sites to edit" },
  { id: "part", label: "Parts", hint: "Small pieces to reuse" },
];

export default function NewProjectPicker() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("all");
  const [creating, setCreating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previews, setPreviews] = useState<{ template: WebTemplate; code: string }[]>([]);
  const [saved, setSaved] = useState<{ id: string }[]>([]);
  const [picked, setPicked] = useState<string | null>(null);

  // Build each template once, after mount, so server and client markup match.
  useEffect(() => {
    const built = WEB_TEMPLATES.map((template: WebTemplate) => {
      const code = buildCode(template.build());
      // Thumbnails are static: show the real markup and CSS but leave out
      // the form script, so the sandboxed frame has nothing to block.
      const preview = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${code.css}</style>
</head>
<body>${code.html}</body>
</html>`;
      return { template, code: preview };
    });
    setPreviews(built);
    setSaved(listWebDocs());

    // Deep link from the home page: /dashboard/new?template=portfolio
    const requested = new URLSearchParams(window.location.search).get("template");
    if (requested && built.some(({ template }) => template.id === requested)) {
      setPicked(requested);
      setMode("all");
      window.setTimeout(() => {
        const card = document.querySelector<HTMLElement>(
          `[data-template="${requested}"]`
        );
        card?.scrollIntoView({ block: "center", behavior: "smooth" });
        card?.querySelector<HTMLButtonElement>("button.btn-primary")?.focus();
      }, 250);
    }
  }, []);

  const visible = previews.filter(
    ({ template }) => mode === "all" || template.category === mode
  );

  const open = (templateId?: string) => {
    setError(null);
    setCreating(templateId ?? "blank");
    try {
      const doc = createWebDoc(templateId);
      router.push(`/builder/${doc.id}`);
    } catch {
      setCreating(null);
      setError("Your browser blocked local storage, so the project could not be saved.");
    }
  };

  return (
    <>
      <SiteHeader />
      <main className="w-full px-5 sm:px-8 xl:px-10 py-10 min-h-[70vh]">
        <div className="flex flex-wrap items-end justify-between gap-5 mb-7">
          <div className="max-w-2xl">
            <p className="label mb-2">New project</p>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
              Start with a real page
            </h1>
            <p className="text-fog mt-2 leading-relaxed">
              Pick a template and every word, colour and block is yours to edit.
              Each one is real HTML, CSS and JavaScript — never a screenshot.
            </p>
          </div>
          {saved.length > 0 && (
            <Link href="/dashboard" className="btn btn-ghost">
              My projects ({saved.length})
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="picker-modes" role="tablist" aria-label="Template type">
            {MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={mode === item.id}
                className={`picker-mode${mode === item.id ? " is-active" : ""}`}
                onClick={() => setMode(item.id)}
              >
                <strong>{item.label}</strong>
                <span>{item.hint}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => open()}
            disabled={creating !== null}
          >
            {creating === "blank" ? "Creating…" : "+ Blank page"}
          </button>
        </div>

        {error && (
          <p className="card p-3 mb-4 text-sm" style={{ color: "#fda4af", borderColor: "rgba(251,113,133,.35)" }}>
            {error}
          </p>
        )}

        {picked && (
          <p className="picker-picked mb-4" role="status">
            <span className="picker-picked-dot" />
            <strong>{previews.find(({ template }) => template.id === picked)?.template.name}</strong>
            {" "}is ready below — choose “Use template” to start editing it.
          </p>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {previews.length === 0 &&
            Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="card overflow-hidden animate-pulse">
                <div className="picker-thumb" style={{ background: "#0d0b18" }} />
                <div className="p-4 space-y-2">
                  <div className="h-4 w-1/2 rounded bg-white/5" />
                  <div className="h-3 w-4/5 rounded bg-white/5" />
                </div>
              </div>
            ))}
          {visible.map(({ template, code }) => (
            <article
              key={template.id}
              data-template={template.id}
              className={`card card-hover picker-card overflow-hidden flex flex-col${
                picked === template.id ? " is-picked" : ""
              }`}
            >
              <div className="picker-thumb" aria-hidden="true">
                <iframe
                  title={`${template.name} preview`}
                  srcDoc={code}
                  sandbox=""
                  scrolling="no"
                  tabIndex={-1}
                  loading="lazy"
                />
                <span
                  className="picker-accent"
                  style={{ background: template.accent }}
                />
              </div>
              <div className="p-4 flex flex-col flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-bold text-base leading-tight">{template.name}</h2>
                  <span className="chip shrink-0">{template.level}</span>
                </div>
                <p className="text-sm text-fog mt-1.5 leading-relaxed flex-1">
                  {template.description}
                </p>
                <div className="flex items-center justify-between gap-3 mt-4">
                  <span className="text-xs text-fog">~{template.minutes} min</span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => open(template.id)}
                    disabled={creating !== null}
                  >
                    {creating === template.id ? "Creating…" : "Use template"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {previews.length > 0 && visible.length === 0 && (
          <div className="card p-10 text-left text-fog">
            No templates in this group yet. Try “Everything”, or start with a
            blank page.
          </div>
        )}

        <div className="card p-5 mt-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-bold">Ready to build something for the web?</h2>
            <p className="text-sm text-fog mt-1">
              Start with a template above, begin from a blank page, or open a
              project file you saved earlier.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => open()}>
              Start from scratch
            </button>
            <Link href="/dashboard" className="btn btn-ghost btn-sm">
              Open an existing project
            </Link>
          </div>
        </div>

        <p className="text-xs text-fog mt-5">
          Projects save in this browser as you work. Use the File menu in the
          builder to save a portable <code>.blissweb</code> copy you can open on
          another computer.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
