"use client";

// Cinematic-minimal preview art for templates & projects.
//
// Pure lightweight SVG + CSS — no raster images, so it stays crisp,
// tiny and theme-aware. It reads the real doc and draws:
//   1. a cinematic gradient sky filtered from the stage background,
//   2. a soft lens glow + vignette for a "film" depth-of-field look,
//   3. gentle drifting particles (bokeh / dust) with motion,
//   4. the actual sprites floating, so every card feels alive.
//
// "alive" = the same looping motion a real running game would show,
// which is why these read as working JS rather than static HTML/CSS.

import { useMemo } from "react";
import type { ProjectDoc } from "@/lib/types";

interface Props {
  doc: ProjectDoc;
  height?: number;
  animate?: boolean;
}

// pick a brighter/darker variant of a hex colour (for skies & glows)
function tint(hex: string, f: number): string {
  const m = hex.match(/^#?([0-9a-f]{6})$/i);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

// deterministic pseudo-random from a string seed
function seeded(seed: string, i: number) {
  let h = 0;
  for (let c = 0; c < seed.length; c++) h = (h * 31 + seed.charCodeAt(c)) >>> 0;
  h = (h + i * 2654435761) >>> 0;
  const x = (h & 0xffff) / 0xffff;
  h = (h * 1103515245 + 12345) >>> 0;
  const y = (h & 0xffff) / 0xffff;
  h = (h * 1103515245 + 12345) >>> 0;
  const r = (h & 0xffff) / 0xffff;
  return { x, y, r, seed: h };
}

export default function CinematicPreview({ doc, height = 140, animate = true }: Props) {
  const W = doc.stage.width;
  const H = doc.stage.height;
  const scale = height / H;

  const scene = useMemo(() => {
    const bg = doc.stage.background || "#101426";
    const objects = doc.objects.filter((o) => !o.hidden);
    const isBlank = objects.length === 0;
    const particles = Array.from({ length: 24 }, (_, i) => ({
      ...seeded(bg + (objects[0]?.name ?? "scene") + i, i),
      size: 1 + seeded(bg + "s" + i, i).r * 2.2,
    }));
    // avoid per-card id collisions by using a doc-independent id seed
    const uid = "cv" + (bg.length % 7) + (W % 11);
    return { bg, objects, isBlank, particles, uid };
  }, [doc, W, H]);

  return (
    <div
      className="relative rounded-xl overflow-hidden border border-line w-full"
      style={{ height, background: scene.bg }}
      aria-hidden
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`${scene.uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={tint(scene.bg, 1.4)} />
            <stop offset="1" stopColor={scene.bg} />
          </linearGradient>
          <radialGradient id={`${scene.uid}-glow`} cx="0.5" cy="0.4" r="0.7">
            <stop offset="0" stopColor={tint(scene.bg, 2.1)} stopOpacity="0.7" />
            <stop offset="1" stopColor={scene.bg} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${scene.uid}-bokeh`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>

      {/* sky + lens glow + bokeh + vignette in one pass */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: [
            `linear-gradient(180deg, ${tint(scene.bg, 1.4)} 0%, ${scene.bg} 100%)`,
            `radial-gradient(70% 60% at 50% 38%, ${tint(scene.bg, 2.1)}AA 0%, transparent 60%)`,
            "radial-gradient(130% 130% at 50% 38%, transparent 45%, rgba(0,0,0,0.55) 100%)",
          ].join(","),
        }}
      />

      {/* bokeh / dust particles */}
      {scene.particles.map((p, i) => (
        <div
          key={i}
          className={`bokeh ${animate ? "anim-bokeh" : ""}`}
          style={{
            left: `${p.x * 100}%`,
            top: `${p.y * 100}%`,
            width: p.size * 3,
            height: p.size * 3,
            opacity: 0.35 + p.r * 0.4,
            animationDelay: `${(i % 6) * 0.8}s`,
          }}
        />
      ))}

      {/* the actual sprites */}
      {scene.objects.map((o) => {
        let animClass = "";
        if (animate) {
          if (o.style.animation === "float") animClass = "anim-float";
          else if (o.style.animation === "pulse") animClass = "anim-pulse";
          else if (o.style.animation === "spin") animClass = "anim-spin";
          else if (o.style.animation === "blink") animClass = "anim-blink";
        }
        return (
          <div
            key={o.id}
            className={`absolute bp-preview-obj ${animClass}`}
            style={{
              left: o.x * scale,
              top: o.y * scale,
              width: Math.max(2, o.width * scale),
              height: Math.max(2, o.height * scale),
              background: o.style.fill,
              borderRadius: Math.min(o.style.radius * scale, 999),
              boxShadow: o.style.shadow ? `0 ${Math.round(8 * scale)}px ${Math.round(22 * scale)}px rgba(0,0,0,0.5)` : undefined,
              opacity: o.style.opacity,
            }}
          />
        );
      })}

      {/* text label */}
      {scene.objects.filter((o) => o.type === "text").slice(0, 1).map((o) => (
        <div
          key={o.id}
          className="absolute font-black text-white/90 anim-float"
          style={{ left: o.x * scale, top: o.y * scale, fontSize: Math.max(8, o.style.fontSize * scale * 0.9) }}
        >
          {o.style.text}
        </div>
      ))}

      {/* live badge so the card reads as "running JS" */}
      {!scene.isBlank && (
        <div className="absolute top-2 right-2 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/40 backdrop-blur-sm border border-white/15">
          <span className="w-1.5 h-1.5 rounded-full live-dot" />
          <span className="text-[9px] font-bold tracking-wider text-white/80 uppercase">Live</span>
        </div>
      )}

      {/* blank stage hint */}
      {scene.isBlank && (
        <div className="absolute inset-0 grid place-items-center">
          <div className="text-center opacity-85">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 grid place-items-center text-2xl mx-auto mb-2">🧩</div>
            <p className="text-[11px] font-semibold text-white/80">Empty stage — add sprites</p>
          </div>
        </div>
      )}
    </div>
  );
}
