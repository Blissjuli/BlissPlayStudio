"use client";

// BOTTOM dock · Code tab — HTML | CSS | JS tabs with highlighting,
// line numbers, search, copy & download.

import { useMemo, useState } from "react";
import { generateCode } from "@/lib/codegen";
import { highlightCode, toLines } from "@/lib/highlight";
import { useEditor } from "@/stores/editor";

type Lang = "html" | "css" | "js";

export default function CodeView() {
  const doc = useEditor((s) => s.doc);
  const [lang, setLang] = useState<Lang>("js");
  const [search, setSearch] = useState("");

  const code = useMemo(() => (doc ? generateCode(doc) : null), [doc]);

  const src = code ? code[lang] : "";
  const lines = useMemo(() => toLines(highlightCode(src, lang), search), [src, lang, search]);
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
      <div className="flex items-center gap-1 px-3 pt-2 pb-0 border-b border-line/60 shrink-0">
        {(["html", "css", "js"] as Lang[]).map((l) => (
          <button
            key={l}
            data-dock-tab={`code-${l}`}
            onClick={() => setLang(l)}
            className={`px-4 py-2 rounded-t-lg text-xs font-extrabold tracking-wide transition ${
              lang === l ? "bg-white/8 text-snow" : "text-fog hover:text-snow"
            }`}
          >
            {l.toUpperCase()}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-1.5 pb-1">
          {search && (
            <span className="text-[10px] text-fog mr-1">{matchCount} match{matchCount === 1 ? "" : "es"}</span>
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

      <div className="flex-1 overflow-auto bg-[#0a0a14] min-h-0">
        <div className="flex min-h-full text-[12px] leading-[1.65]">
          {/* line numbers */}
          <div className="select-none text-right py-3 pl-4 pr-2 text-fog/50 codeblock border-r border-line/60 sticky left-0 bg-[#0a0a14]">
            {lines.map((_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          {/* code */}
          <pre className="codeblock py-3 pl-4 pr-6 flex-1 text-snow/90">
            <code>
              {lines.map((lineTokens, i) => (
                <div key={i} className="whitespace-pre">
                  {lineTokens.length ? lineTokens : "\u00A0"}
                </div>
              ))}
            </code>
          </pre>
        </div>
      </div>

      <div className="border-t border-line/60 px-4 py-1.5 text-[10px] text-fog/70 shrink-0">
        💡 This is YOUR code — generated live from your blocks. Change something on the stage and watch it update.
      </div>
    </div>
  );
}
