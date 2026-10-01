"use client";

// AI costume generator — the "Generate" flow inside the Costume Studio.
// Prompt + style presets → our image proxy → a compact data URL. When the
// server has no provider configured (or it's offline) the Generate button
// is disabled with a clear message; upload/library still work.

import { useEffect, useState } from "react";
import { GEN_STYLES, imagegenAvailable, generateCostumeImage, imageToCompactDataUrl, type GenStyle } from "@/lib/imagegen";

const PRESETS = [
  "A friendly rocket blasting off",
  "A cartoon owl wearing sneakers",
  "A smiling strawberry with a cape",
  "A round robot waving hello",
];

export default function CostumeGenerator({
  onGenerated,
  onClose,
}: {
  onGenerated: (data: { url: string; prompt: string }) => void;
  onClose: () => void;
}) {
  const [ready, setReady] = useState<boolean | null>(null);
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<GenStyle>("cartoon");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    imagegenAvailable().then(setReady);
  }, []);

  const run = async () => {
    const text = prompt.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    const { ok, url, error } = await generateCostumeImage(text, style);
    if (!ok || !url) {
      setError(error ?? "Generation failed.");
      setBusy(false);
      return;
    }
    try {
      const compact = await imageToCompactDataUrl(url);
      onGenerated({ url: compact, prompt: text });
      onClose();
    } catch {
      setError("Couldn't read the generated image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl bg-[var(--editor-bg-elevated)] border border-[var(--editor-border)] shadow-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-bold uppercase tracking-widest text-[var(--editor-text-primary)]">
            ✨ Generate with AI
          </h3>
          <button className="text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] text-sm" onClick={onClose}>
            ✕
          </button>
        </div>

        <textarea
          className="scratch-input w-full min-h-20 resize-none"
          placeholder="Describe what you want to draw…"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          autoFocus
        />

        <div className="flex flex-wrap gap-1.5 mt-2">
          {PRESETS.map((p) => (
            <button
              key={p}
              className="px-2 py-1 rounded-full text-[11px] bg-[var(--editor-bg-subtle)] border border-[var(--editor-border)] text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)]"
              onClick={() => setPrompt(p)}
            >
              {p.length > 26 ? p.slice(0, 26) + "…" : p}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5 mt-3">
          {GEN_STYLES.map((s) => (
            <button
              key={s.id}
              className={`px-3 py-1 rounded-lg text-[12px] font-semibold transition-colors ${
                style === s.id
                  ? "bg-[var(--editor-accent)] text-white"
                  : "bg-[var(--editor-bg-subtle)] border border-[var(--editor-border)] text-[var(--editor-text-secondary)]"
              }`}
              onClick={() => setStyle(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>

        {error && <p className="mt-2 text-[12px] text-[var(--editor-danger)]">{error}</p>}

        <div className="flex justify-end gap-2 mt-4">
          <button className="px-3 py-1.5 rounded-lg text-[12px] font-semibold text-[var(--editor-text-secondary)] hover:bg-[var(--editor-bg-hover)]" onClick={onClose}>
            Cancel
          </button>
          {ready === false && (
            <span className="self-center text-[11px] text-[var(--editor-warn)]" title="Set IMAGEGEN_ENDPOINT on the server to enable AI art.">
              ⚠ Not set up on this server
            </span>
          )}
          <button
            className="px-4 py-1.5 rounded-lg text-[12px] font-semibold bg-[var(--editor-accent)] text-white disabled:opacity-40 disabled:cursor-not-allowed"
            disabled={!prompt.trim() || busy || ready === false}
            onClick={run}
          >
            {busy ? "Drawing…" : "Generate"}
          </button>
        </div>
      </div>
    </div>
  );
}