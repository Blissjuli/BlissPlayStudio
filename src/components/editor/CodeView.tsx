"use client";

// BOTTOM dock · Code tab — HTML | CSS | JS tabs with highlighting,
// line numbers, search, copy & download.

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { generateCode } from "@/lib/codegen";
import { makeCodegenDoc } from "@/lib/blockCompiler";
import { highlightCode, toLines } from "@/lib/highlight";
import { useEditor } from "@/stores/editor";

type Lang = "html" | "css" | "js";

interface CodeLine {
  toks: ReactNode[];
  n: number;
}

export default function CodeView() {
  const doc = useEditor((s) => s.doc);
  const [lang, setLang] = useState<Lang>("js");
  const [search, setSearch] = useState("");

  const code = useMemo(() => (doc ? generateCode(makeCodegenDoc(doc)) : null), [doc]);

  const src = code ? code[lang] : "";
  const [showEngine, setShowEngine] = useState(false);
  const lines: { engine: CodeLine[]; game: CodeLine[] } = useMemo(() => {
    if (lang === "js") {
      // Split off the engine helper block so the user's own game code is
      // the star. Engine lines hide behind a toggle (like Scratch's
      // "show advanced" grey blocks) to keep things beginner-friendly.
      const all = src.split("\n");
      const idx = all.findIndex((l) => l.trimStart().startsWith("/* ═══ 2. YOUR GAME"));
      if (idx > 0) {
        const engineSrc = all.slice(0, idx).join("\n");
        const gameSrc = all.slice(idx).join("\n");
        const engine = toLines(highlightCode(engineSrc, "js"), search);
        const game = toLines(highlightCode(gameSrc, "js"), search);
        const enginePart = showEngine
          ? engine.map((toks, i) => ({ toks, n: i + 1 }))
          : [];
        const gamePart = game.map((toks, i) => ({ toks, n: engine.length + i + 1 }));
        return { engine: enginePart, game: gamePart };
      }
    }
    return {
      engine: [] as CodeLine[],
      game: toLines(highlightCode(src, lang), search).map((toks, i) => ({ toks, n: i + 1 })),
    };
  }, [src, lang, search, showEngine]);
  const matchCount = search.trim()
    ? src.toLowerCase().split(search.toLowerCase()).length - 1
    : 0;

  const download = () => {
    if (!code || !doc) return;
    const blob = new Blob([code.fullDocument], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.project.name.replace(/[^\w-]+/g, "-")}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center gap-1 px-3 pt-2 pb-0 border-b border-[var(--editor-border)] shrink-0">
        {(["html", "css", "js"] as Lang[]).map((l) => (
          <button
            key={l}
            data-dock-tab={`code-${l}`}
            onClick={() => setLang(l)}
            className={`px-4 py-2 rounded-t-lg text-xs font-extrabold tracking-wide transition border-b-2 ${
              lang === l ? "bg-[var(--editor-accent-soft)] text-[var(--editor-accent)] border-[var(--editor-accent)]" : "text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] border-transparent"
            }`}
          >
            {l.toUpperCase()}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-1.5 pb-1">
          {search && (
            <span className="text-[10px] text-[var(--editor-text-secondary)] mr-1">{matchCount} match{matchCount === 1 ? "" : "es"}</span>
          )}
          <input
            className="input !py-1 !px-2 !text-xs !w-40"
            placeholder="Search code…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn btn-ghost btn-sm" title="Copy this file" onClick={() => navigator.clipboard?.writeText(src).catch(() => {})}>
            Copy
          </button>
          <button className="btn btn-primary btn-sm" title="Download standalone .html game" onClick={download}>
            ⬇ .html
          </button>
        </div>
      </div>

      <div className="code-dark flex-1 overflow-auto bg-[var(--code-bg)] min-h-0">
        <div className="flex min-h-full text-[12px] leading-[1.65]">
          {/* line numbers */}
          <div className="select-none text-right py-3 pl-4 pr-2 text-[var(--code-text-muted)] opacity-70 codeblock border-r border-[var(--code-border)] sticky left-0 bg-[var(--code-bg)]">
            {lines.engine.map((l) => (
              <div key={`e${l.n}`}>{l.n}</div>
            ))}
            {lines.game.map((l) => (
              <div key={`g${l.n}`}>{l.n}</div>
            ))}
          </div>
          {/* code */}
          <pre className="codeblock py-3 pl-4 pr-6 flex-1 text-[var(--code-text)]">
            <code>
              {lang === "js" && lines.engine.length === 0 && lines.game.length > 0 && (
                <div className="pb-1">
                  <button
                    onClick={() => setShowEngine((v) => !v)}
                    className="text-[11px] font-bold tracking-wide text-[var(--code-text-muted)] hover:text-[var(--code-text)] uppercase transition-colors"
                    title={showEngine ? "Hide the engine helper code" : "Show the engine helper code"}
                  >
                    {showEngine ? "▾" : "▸"} Show helper engine
                  </button>
                </div>
              )}
              {lines.engine.map((l) => (
                <div key={`e${l.n}`} className="whitespace-pre opacity-60">
                  {l.toks.length ? l.toks : "\u00A0"}
                </div>
              ))}
              {lines.game.map((l) => (
                <div key={`g${l.n}`} className="whitespace-pre">
                  {l.toks.length ? l.toks : "\u00A0"}
                </div>
              ))}
            </code>
          </pre>
        </div>
      </div>

      <div className="border-t border-[var(--editor-border)] px-4 py-1.5 text-[10px] text-[var(--editor-text-secondary)] opacity-70 shrink-0">
        💡 This is YOUR code — generated live from your blocks. Change something on the stage and watch it update.
      </div>
    </div>
  );
}
