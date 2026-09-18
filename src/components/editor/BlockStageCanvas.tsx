"use client";

// Block-mode stage — 480×360 canvas that renders sprites as colored
// circles with eyes/smile/direction arrow, like the vanilla block-editor.
// Contains green-flag / stop controls and variable overlay.
// Reads from the editor store; continuously redraws via rAF.

import { useCallback, useEffect, useRef } from "react";
import { useEditor } from "@/stores/editor";
import type { GameObject } from "@/lib/types";

const STAGE_W = 480;
const STAGE_H = 360;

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

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx || !doc) return;

    ctx.clearRect(0, 0, STAGE_W, STAGE_H);

    // backdrop
    ctx.fillStyle = doc.stage.background;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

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
      </div>
      {/* canvas */}
      <div className="relative bg-sky-100 border-b border-[var(--editor-border)]">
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
