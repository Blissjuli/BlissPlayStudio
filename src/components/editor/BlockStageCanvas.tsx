"use client";

// Block-mode stage — 480×360 canvas that renders sprites as colored
// circles with eyes/smile/direction arrow, like the vanilla block-editor.
// Contains green-flag / stop controls and variable overlay.
// Reads from the editor store; continuously redraws via rAF.

import { useCallback, useEffect, useRef, useState } from "react";
import { useEditor } from "@/stores/editor";
import { currentBackdrop, currentCostume } from "@/lib/costumes";
import type { GameObject } from "@/lib/types";

const STAGE_W = 480;
const STAGE_H = 360;

const imgCache = new Map<string, HTMLImageElement>();

/** Draw an image scaled to cover the given rect, centered (canvas edition). */
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  let img = imgCache.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    imgCache.set(url, img);
  }
  if (!img.complete || img.naturalWidth === 0) return; // re-tried next frame
  const ir = img.naturalWidth / img.naturalHeight;
  const r = w / h;
  let dw = w;
  let dh = h;
  if (ir > r) dh = w / ir;
  else dw = h * ir;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSprite(ctx: CanvasRenderingContext2D, o: GameObject) {
  const cx = o.x + o.width / 2;
  const cy = o.y + o.height / 2;
  const size = Math.min(o.width, o.height) / 2;
  const opacity = o.hidden ? 0.35 : (o.style.opacity ?? 1);

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(cx, cy);
  ctx.rotate((o.rotation * Math.PI) / 180);

  const look = currentCostume(o);
  if (look.url) {
    drawImageCover(ctx, look.url, -o.width / 2, -o.height / 2, o.width, o.height);
    ctx.restore();
    return;
  }

  // body
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(6, size), 0, Math.PI * 2);
  ctx.fillStyle = o.style.fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.stroke();

  if (size > 12) {
    // eyes
    const eyeR = size * 0.28;
    const pupilR = size * 0.13;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(-size * 0.32, -size * 0.2, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size * 0.32, -size * 0.2, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1f2430";
    ctx.beginPath();
    ctx.arc(-size * 0.32, -size * 0.2, pupilR, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size * 0.32, -size * 0.2, pupilR, 0, Math.PI * 2);
    ctx.fill();
    // smile
    ctx.strokeStyle = "#1f2430";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, size * 0.08, size * 0.3, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // direction arrow
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.moveTo(size * 0.5, 0);
    ctx.lineTo(size * 0.15, -size * 0.2);
    ctx.lineTo(size * 0.15, size * 0.2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // text label for text/button objects
  if ((o.type === "text" || o.type === "button") && o.style.text) {
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = o.style.textColor;
    ctx.font = `${o.style.fontSize || 14}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(o.style.text, cx, cy);
    ctx.restore();
  }
}

export default function BlockStageCanvas({
  onGreenFlag,
  onStop,
  running,
}: {
  onGreenFlag: () => void;
  onStop: () => void;
  running: boolean;
}) {
  const doc = useEditor((s) => s.doc);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const [small, setSmall] = useState(false);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx || !doc) return;

    ctx.clearRect(0, 0, STAGE_W, STAGE_H);

    // backdrop — photo-editor checkerboard when the backdrop is empty
    const backdrop = currentBackdrop(doc);
    const checker =
      !backdrop?.url && doc.stage.background.trim().toUpperCase() === "#101426";
    if (checker) {
      const cells = { a: "#c9cfd9", b: "#e9edf2", size: 14 };
      for (let y = 0; y < STAGE_H; y += cells.size) {
        for (let x = 0; x < STAGE_W; x += cells.size) {
          ctx.fillStyle = ((x / cells.size + y / cells.size) % 2 === 0) ? cells.a : cells.b;
          ctx.fillRect(x, y, cells.size, cells.size);
        }
      }
    } else {
      ctx.fillStyle = doc.stage.background;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    }
    if (backdrop?.url) drawImageCover(ctx, backdrop.url, 0, 0, STAGE_W, STAGE_H);

    // subtle ground line
    ctx.strokeStyle = "rgba(0,0,0,0.06)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, STAGE_H - 60);
    ctx.lineTo(STAGE_W, STAGE_H - 60);
    ctx.stroke();

    // draw sprites
    for (const o of doc.objects) {
      drawSprite(ctx, o);
    }

    // variable watchers
    let vy = 8;
    const vars: Array<{ name: string; value: number; watch: boolean }> = [
      { name: "score", value: doc.variables.score, watch: !!doc.variables.watchScore },
      { name: "health", value: doc.variables.health, watch: !!doc.variables.watchHealth },
      ...(doc.variables.custom
        ? Object.entries(doc.variables.custom).map(([name, value]) => ({
            name,
            value,
            watch: (doc.variables.watchCustom ?? []).some(
              (n) => n.toLowerCase() === name.toLowerCase(),
            ),
          }))
        : []),
    ];
    for (const v of vars) {
      if (!v.watch) continue;
      const text = `${v.name}: ${v.value}`;
      ctx.font = "12px sans-serif";
      const tw = Math.min(140, ctx.measureText(text).width + 16);
      const th = 22;
      const rx = 6;
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.strokeStyle = "rgba(0,0,0,0.12)";
      ctx.lineWidth = 1;
      roundRect(ctx, rx, vy, tw, th, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#1f2430";
      ctx.fillText(text, rx + 8, vy + 15);
      vy += th + 4;
    }
  }, [doc]);

  useEffect(() => {
    let active = true;
    const loop = () => {
      if (!active) return;
      render();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      active = false;
      cancelAnimationFrame(rafRef.current);
    };
  }, [render]);

  return (
    <div className="flex flex-col">
      {/* green flag / stop controls */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-[var(--editor-border)]">
        <button
          onClick={onGreenFlag}
          title="Green Flag — run block scripts"
          className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-sm transition-transform hover:scale-105 active:scale-95 ${
            running ? "bg-green-500 animate-pulse" : "bg-green-500"
          }`}
        >
          ▶
        </button>
        <button
          onClick={onStop}
          title="Stop all scripts"
          className="w-8 h-8 rounded-full flex items-center justify-center bg-red-500 text-white text-sm font-bold shadow-sm transition-transform hover:scale-105 active:scale-95"
        >
          ⏹
        </button>
        {running && (
          <span className="text-[10px] font-bold text-green-500 uppercase tracking-wider ml-1">
            Running
          </span>
        )}
        {/* stage presentation-size toggle (Scratch chrome parity with GameStage) */}
        <div className="ml-auto flex items-center gap-0.5 bg-[var(--editor-input-bg)] rounded-lg border border-[var(--editor-border)] p-0.5">
          <button
            className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
              small ? "text-[var(--editor-accent)] bg-[var(--editor-accent-soft)]" : "text-[var(--editor-text-secondary)] hover:bg-[var(--editor-bg-subtle)]"
            }`}
            title="Switch to small stage"
            onClick={() => setSmall(true)}
          >
            <svg viewBox="0 0 16 16" className="w-[13px] h-[13px]">
              <rect x="1.5" y="1.5" width="8.5" height="8.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <rect x="6.5" y="6.5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </button>
          <button
            className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
              !small ? "text-[var(--editor-accent)] bg-[var(--editor-accent-soft)]" : "text-[var(--editor-text-secondary)] hover:bg-[var(--editor-bg-subtle)]"
            }`}
            title="Switch to normal stage"
            onClick={() => setSmall(false)}
          >
            <svg viewBox="0 0 16 16" className="w-[13px] h-[13px]">
              <rect x="1.5" y="1.5" width="13" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </button>
        </div>
      </div>
      {/* canvas */}
      <div className="relative bg-sky-100 border-b border-[var(--editor-border)] transition-all duration-200" style={small ? { width: "62%" } : undefined}>
        <canvas
          ref={canvasRef}
          width={STAGE_W}
          height={STAGE_H}
          className="block w-full h-auto"
          style={{ imageRendering: "auto" }}
        />
      </div>
    </div>
  );
}
