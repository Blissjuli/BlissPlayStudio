"use client";

// Homepage "mini builder": tap a block and the real code beside it
// changes. It is a preview, not a saved project — the actual builder
// lives at /dashboard/new.

import { useEffect, useState } from "react";

type Lang = "html" | "css" | "js";

interface Example {
  id: string;
  label: string;
  chip: string;
  color: string;
  code: Record<Lang, string[]>;
}

const EXAMPLES: Example[] = [
  {
    id: "heading",
    label: "Heading",
    chip: "<h1>",
    color: "#ffac45",
    code: {
      html: ["<h1>My first page</h1>"],
      css: ["h1 {", "  font-size: 40px;", "  font-weight: 800;", "}"],
      js: ["// HTML is enough here —", "// no script needed."],
    },
  },
  {
    id: "color",
    label: "Colour",
    chip: "color",
    color: "#7658ff",
    code: {
      html: ['<p class="intro">Hello!</p>'],
      css: [".intro {", "  color: #7658ff;", "}"],
      js: ["// The style lives in CSS,", "// not in the markup."],
    },
  },
  {
    id: "button",
    label: "Button",
    chip: "<button>",
    color: "#65a5ff",
    code: {
      html: ['<button id="cta">Get started</button>'],
      css: ["#cta {", "  background: #6246f5;", "  border-radius: 10px;", "}"],
      js: [
        "document.querySelector('#cta')",
        "  .addEventListener('click', () => {",
        "    alert('You clicked it!');",
        "  });",
      ],
    },
  },
  {
    id: "picture",
    label: "Picture",
    chip: "<img>",
    color: "#34d399",
    code: {
      html: ['<img src="cat.png"', '     alt="My cat" />'],
      css: ["img {", "  width: 220px;", "  border-radius: 14px;", "}"],
      js: ["// The file stays on your", "// device. Nothing uploads."],
    },
  },
];

const LANGS: { id: Lang; label: string; color: string }[] = [
  { id: "html", label: "HTML", color: "#ffac45" },
  { id: "css", label: "CSS", color: "#9d7bff" },
  { id: "js", label: "JavaScript", color: "#65a5ff" },
];

export default function CodeShowcase() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const example = EXAMPLES[active];

  useEffect(() => {
    if (paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(
      () => setActive((current) => (current + 1) % EXAMPLES.length),
      4500
    );
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <div
      className="card grad-border p-4 md:p-6 text-left"
      onMouseEnter={() => setPaused(true)}
      onFocus={() => setPaused(true)}
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,280px)_1fr]">
        {/* What the child drags */}
        <div className="rounded-xl border border-line bg-panel p-4">
          <p className="label mb-3">You drag</p>
          <div
            className="space-y-2"
            role="group"
            aria-label="Example blocks"
          >
            {EXAMPLES.map((item, index) => {
              const on = index === active;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setActive(index);
                    setPaused(true);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm font-semibold transition ${
                    on
                      ? "border-transparent bg-white/[0.07] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]"
                      : "border-line bg-white/[0.02] hover:bg-white/[0.05]"
                  }`}
                  style={on ? { boxShadow: `inset 3px 0 0 ${item.color}` } : undefined}
                >
                  <span
                    aria-hidden
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: item.color }}
                  />
                  <span className="flex-1 text-left">{item.label}</span>
                  <span
                    className="rounded-md border border-line bg-black/25 px-1.5 py-0.5 font-mono text-[10px] text-fog"
                    aria-hidden
                  >
                    {item.chip}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-fog">
            Every block writes real code — not a picture of code.
          </p>
        </div>

        {/* What the browser gets */}
        <div className="overflow-hidden rounded-xl border border-line bg-[#0a0a14]">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <p className="label">BlissPlay writes</p>
            <span className="font-mono text-[10px] text-fog">
              preview of {example.label.toLowerCase()}
            </span>
          </div>
          <div
            className="grid gap-px bg-line sm:grid-cols-3"
            aria-live="polite"
            aria-atomic="true"
          >
            {LANGS.map((lang) => (
              <div key={lang.id} className="bg-[#0a0a14] p-3.5">
                <p
                  className="mb-2 font-mono text-[10px] font-bold tracking-wider"
                  style={{ color: lang.color }}
                >
                  {lang.label}
                </p>
                <pre className="overflow-x-auto whitespace-pre font-mono text-[11.5px] leading-relaxed text-[#b9c2d8]">
                  <code>{example.code[lang.id].join("\n")}</code>
                </pre>
              </div>
            ))}
          </div>
          <div className="border-t border-line px-4 py-2.5 text-[11px] text-fog">
            <span className="text-mint">● Live</span>{" "}
            <span className="ml-1.5">Edit the code later in the builder.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
