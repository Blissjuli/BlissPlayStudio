"use client";

// CENTER-RIGHT — the Game Stage with clean, professional controls.
// Move / resize / rotate / marquee / duplicate / delete / snap / zoom / pan / drop / undo-redo.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useEditor } from "@/stores/editor";
import { scaleOf } from "@/lib/defaults";
import { costumeCss, currentBackdrop, currentCostume } from "@/lib/costumes";
import { generateCode } from "@/lib/codegen";
import { makeCodegenDoc } from "@/lib/blockCompiler";
import { friendlyError } from "@/lib/runtimeMessages";
import type { ConsoleMsg } from "./ConsolePanel";
import type { GameObject, ObjectType } from "@/lib/types";

const MIN_SIZE = 8;

type HandleId = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";
const HANDLE_SIGNS: Record<HandleId, [number, number]> = {
  nw: [-1, -1], n: [0, -1], ne: [1, -1], e: [1, 0],
  se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0],
};

interface DragState {
  kind: "move" | "resize" | "rotate" | "pan";
  startSx: number;
  startSy: number;
  startCx?: number;
  startCy?: number;
  panX0?: number;
  panY0?: number;
  orig: Array<{ id: string; x: number; y: number; width: number; height: number; rotation: number }>;
  handle?: HandleId;
}

export default function GameStage({ onMessage }: { onMessage?: (m: ConsoleMsg) => void }) {
  const doc = useEditor((s) => s.doc);
  const selection = useEditor((s) => s.selection);
  const containerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const spaceRef = useRef(false);
  const lastTapRef = useRef(0);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 40, y: 40 });
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [panning, setPanning] = useState(false);

  // ── inline stage presentation (play the game right on the stage, no modal) ──
  const [playInline, setPlayInline] = useState(false);
  const [playScale, setPlayScale] = useState(1);
  const [playPaused, setPlayPaused] = useState(false);
  const [playStatus, setPlayStatus] = useState<"playing" | "paused" | "ended">("playing");
  const [runId, setRunId] = useState(0);
  const playFrameRef = useRef<HTMLIFrameElement>(null);

  // ── stage presentation size: small / normal / fullscreen (Scratch chrome) ──
  const [stageSize, setStageSize] = useState<"small" | "normal" | "full">("normal");

  useEffect(() => {
    if (stageSize !== "full") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setStageSize("normal");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stageSize]);

  const bundle = useMemo(() => {
    if (!doc || !playInline) return null;
    return generateCode(makeCodegenDoc(doc));
    // Regenerate only when opening or restarting — not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc?.project.id, playInline, runId]);

  useEffect(() => {
    if (!playInline) return;
    setPlayPaused(false);
    setPlayStatus("playing");
    import("@/stores/progress").then(({ useProgress }) => {
      const p = useProgress.getState();
      if ((p.counters.previews ?? 0) === 0) p.record("previews");
    });
  }, [playInline, runId]);

  useEffect(() => {
    if (!playInline) return;
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const cw = el.clientWidth - 24;
      const ch = el.clientHeight - 58;
      setPlayScale(Math.min(1, cw / doc!.stage.width, ch / doc!.stage.height));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [playInline, doc]);

  useEffect(() => {
    if (!playInline) return;
    const handler = (e: MessageEvent) => {
      const d = e.data as Record<string, unknown> | null;
      if (!d || typeof d !== "object") return;
      if (typeof d.__bliss !== "string") return;
      if (typeof d.message !== "string") return;
      if (d.__bliss === "log")
        onMessage?.({ at: Date.now(), kind: "log", text: String(d.message).slice(0, 1000) });
      if (d.__bliss === "error") {
        const friendly = friendlyError(String(d.message ?? "Unknown error"));
        onMessage?.({
          at: Date.now(),
          kind: "error",
          text: `⚠️ ${friendly.message}`,
          tip: friendly.tip,
        });
        setPlayStatus("ended");
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [playInline, onMessage]);

  const sendPlay = (cmd: string) =>
    playFrameRef.current?.contentWindow?.postMessage({ __blissCmd: cmd }, "null");

  const fit = useCallback(() => {
    if (!doc || !containerRef.current) return;
    const cw = containerRef.current.clientWidth;
    const ch = containerRef.current.clientHeight;
    const z = Math.min(2, Math.max(0.15, Math.min((cw - 70) / doc.stage.width, (ch - 70) / doc.stage.height)));
    setZoom(z);
    setPan({ x: (cw - doc.stage.width * z) / 2, y: (ch - doc.stage.height * z) / 2 });
  }, [doc]);

  useEffect(() => {
    fit();
  }, [doc?.stage.width, doc?.stage.height]);

  useEffect(() => {
    const ro = new ResizeObserver(() => fit());
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [fit]);

  useEffect(() => {
    const dn = (e: KeyboardEvent) => {
      if (e.code === "Space" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement) && !(e.target instanceof HTMLSelectElement)) {
        spaceRef.current = true;
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") spaceRef.current = false;
    };
    window.addEventListener("keydown", dn);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", dn);
      window.removeEventListener("keyup", up);
    };
  }, []);

  if (!doc)
    return <div className="flex-1 grid place-items-center text-[var(--editor-text-secondary)]">Loading…</div>;

  const toStage = (clientX: number, clientY: number): { x: number; y: number } => {
    const rect = innerRef.current!.getBoundingClientRect();
    return { x: (clientX - rect.left) / zoom, y: (clientY - rect.top) / zoom };
  };

  const snapVal = (v: number): number =>
    doc.settings.snap > 0 ? Math.round(v / doc.settings.snap) * doc.settings.snap : Math.round(v);

  const beginGlobalListeners = () => {
    const move = (e: PointerEvent) => onDragMove(e);
    const up = () => {
      dragRef.current = null;
      setMarquee(null);
      setPanning(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const startMove = (e: React.PointerEvent, obj: GameObject) => {
    if (obj.locked) return;
    e.stopPropagation();
    const st = toStage(e.clientX, e.clientY);
    let ids = selection.includes(obj.id) ? [...selection] : [obj.id];
    if (e.shiftKey && !selection.includes(obj.id)) {
      ids = [...selection, obj.id];
      useEditor.getState().select(ids);
    } else if (!selection.includes(obj.id)) {
      useEditor.getState().select([obj.id]);
    }
    useEditor.getState().pushHistory();
    const all = doc.objects.filter((o) => ids.includes(o.id));
    dragRef.current = {
      kind: "move",
      startSx: st.x,
      startSy: st.y,
      orig: all.map((o) => ({ id: o.id, x: o.x, y: o.y, width: o.width, height: o.height, rotation: o.rotation })),
    };
    beginGlobalListeners();
  };

  const startResize = (e: React.PointerEvent, handle: HandleId, obj: GameObject) => {
    e.stopPropagation();
    useEditor.getState().pushHistory();
    const st = toStage(e.clientX, e.clientY);
    dragRef.current = {
      kind: "resize",
      handle,
      startSx: st.x,
      startSy: st.y,
      orig: [{ id: obj.id, x: obj.x, y: obj.y, width: obj.width, height: obj.height, rotation: obj.rotation }],
    };
    beginGlobalListeners();
  };

  const startRotate = (e: React.PointerEvent, obj: GameObject) => {
    e.stopPropagation();
    useEditor.getState().pushHistory();
    dragRef.current = {
      kind: "rotate",
      startSx: 0,
      startSy: 0,
      orig: [{ id: obj.id, x: obj.x, y: obj.y, width: obj.width, height: obj.height, rotation: obj.rotation }],
    };
    beginGlobalListeners();
  };

  const startMarqueeOrPan = (e: React.PointerEvent) => {
    if (!innerRef.current) return;
    if (e.button === 1 || spaceRef.current) {
      setPanning(true);
      dragRef.current = {
        kind: "pan",
        startSx: 0,
        startSy: 0,
        startCx: e.clientX,
        startCy: e.clientY,
        panX0: pan.x,
        panY0: pan.y,
        orig: [],
      };
      beginGlobalListeners();
      return;
    }
    if (e.button !== 0) return;
    const st = toStage(e.clientX, e.clientY);
    if (!e.shiftKey) useEditor.getState().select([]);
    setMarquee({ x0: st.x, y0: st.y, x1: st.x, y1: st.y });
    const move = (ev: PointerEvent) => {
      const p = toStage(ev.clientX, ev.clientY);
      setMarquee((m) => (m ? { ...m, x1: p.x, y1: p.y } : m));
      dragRef.current!.startSx = p.x;
      dragRef.current!.startSy = p.y;
    };
    const up = () => {
      setMarquee((m) => {
        if (m) {
          const rx = Math.min(m.x0, m.x1);
          const ry = Math.min(m.y0, m.y1);
          const rw = Math.abs(m.x1 - m.x0);
          const rh = Math.abs(m.y1 - m.y0);
          if (rw > 6 && rh > 6) {
            const hitsIds = doc.objects
              .filter((o) => !o.hidden && !o.locked)
              .filter((o) => o.x < rx + rw && o.x + o.width > rx && o.y < ry + rh && o.y + o.height > ry)
              .map((o) => o.id);
            useEditor.getState().select(hitsIds);
          }
        }
        return null;
      });
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const onDragMove = (e: PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;

    if (d.kind === "pan" && d.startCx !== undefined) {
      setPan({ x: d.panX0! + (e.clientX - d.startCx), y: d.panY0! + (e.clientY - (d.startCy ?? 0)) });
      return;
    }

    if (d.kind === "move") {
      const p = toStage(e.clientX, e.clientY);
      const rawDx = p.x - d.startSx;
      const rawDy = p.y - d.startSy;
      const lead = d.orig[0];
      const snappedDx = snapVal(lead.x + rawDx) - lead.x;
      const snappedDy = snapVal(lead.y + rawDy) - lead.y;
      useEditor.setState((s) => {
        if (!s.doc) return s;
        const nextDoc = JSON.parse(JSON.stringify(s.doc));
        for (const o of nextDoc.objects as GameObject[]) {
          const orig = d.orig.find((x) => x.id === o.id);
          if (orig) {
            o.x = Math.round(orig.x + snappedDx);
            o.y = Math.round(orig.y + snappedDy);
          }
        }
        return { ...s, doc: nextDoc, dirty: true };
      });
      return;
    }

    if (d.kind === "resize" && d.handle) {
      const p = toStage(e.clientX, e.clientY);
      const o = d.orig[0];
      const [sx, sy] = HANDLE_SIGNS[d.handle];
      const rad = (o.rotation * Math.PI) / 180;
      const ux = { x: Math.cos(rad), y: Math.sin(rad) };
      const uy = { x: -Math.sin(rad), y: Math.cos(rad) };
      const dx = p.x - d.startSx;
      const dy = p.y - d.startSy;
      const dl = { x: dx * ux.x + dy * ux.y, y: dx * uy.x + dy * uy.y };

      const dw = sx !== 0 ? dl.x * sx : 0;
      const dh = sy !== 0 ? dl.y * sy : 0;
      const nw = Math.max(MIN_SIZE, o.width + dw);
      const nh = Math.max(MIN_SIZE, o.height + dh);

      const cx = o.x + o.width / 2;
      const cy = o.y + o.height / 2;
      const ax = cx - ux.x * ((sx * o.width) / 2) - uy.x * ((sy * o.height) / 2);
      const ay = cy - ux.y * ((sx * o.width) / 2) - uy.y * ((sy * o.height) / 2);
      const ncx = ax + ux.x * ((sx * nw) / 2) + uy.x * ((sy * nh) / 2);
      const ncy = ay + ux.y * ((sx * nw) / 2) + uy.y * ((sy * nh) / 2);

      const nx = ncx - nw / 2;
      const ny = ncy - nh / 2;
      const sn = doc.settings.snap > 0 ? doc.settings.snap : 1;
      useEditor.getState().updateObjects(
        [o.id],
        (g) => {
          g.width = Math.round(nw / sn) * sn;
          g.height = Math.round(nh / sn) * sn;
          if (o.rotation === 0) {
            g.x = Math.round(nx / sn) * sn;
            g.y = Math.round(ny / sn) * sn;
          } else {
            g.x = Math.round(nx);
            g.y = Math.round(ny);
          }
        },
        false
      );
      return;
    }

    if (d.kind === "rotate") {
      const o = d.orig[0];
      const inner = innerRef.current!;
      const rect = inner.getBoundingClientRect();
      const cx = rect.left + ((o.x + o.width / 2) * zoom);
      const cy = rect.top + ((o.y + o.height / 2) * zoom);
      let deg = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90;
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      else deg = Math.round(deg);
      useEditor.getState().updateObjects([o.id], (g) => void (g.rotation = ((deg % 360) + 360) % 360), false);
    }
  };

  const zoomAt = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      const cont = containerRef.current;
      if (!cont) return;
      const crect = cont.getBoundingClientRect();
      const px = clientX !== undefined ? clientX - crect.left : crect.width / 2;
      const py = clientY !== undefined ? clientY - crect.top : crect.height / 2;
      setZoom((z0) => {
        const nz = Math.min(2.5, Math.max(0.12, z0 * factor));
        if (nz === z0) return z0;
        setPan((p0) => ({
          x: px - ((px - p0.x) * nz) / z0,
          y: py - ((py - p0.y) * nz) / z0,
        }));
        return nz;
      });
    },
    []
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const h = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) zoomAt(e.deltaY < 0 ? 1.12 : 0.89, e.clientX, e.clientY);
      else setPan((p) => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
    };
    el.addEventListener("wheel", h, { passive: false });
    return () => el.removeEventListener("wheel", h);
  }, [zoomAt]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const type = e.dataTransfer.getData("bliss/objectType") as ObjectType | "";
    if (!type) return;
    const p = toStage(e.clientX, e.clientY);
    const id = useEditor.getState().addObject(type, snapVal(p.x), snapVal(p.y));
    import("@/stores/progress").then(({ useProgress }) => useProgress.getState().touchActivity());
    if (id) useEditor.getState().select([id]);
  };

  const selectedSet = new Set(selection);
  const selectedObj = doc.objects.find((o) => o.id === selection[0]);

  // Empty-backdrop affordance: when no backdrop image exists and the stage
  // color is still the untouched default, show a photo-editor checkerboard
  // so the stage reads as "nothing here yet — add a backdrop".
  const backdropUrl = currentBackdrop(doc)?.url;
  const checker = !backdropUrl && doc.stage.background.trim().toUpperCase() === "#101426";
  const checkerPattern =
    "repeating-conic-gradient(var(--editor-checker-a) 0% 25%, var(--editor-checker-b) 0% 50%)";

  return (
    <>
      {/* dark backing layer when the stage is presented fullscreen */}
      {stageSize === "full" && (
        <div className="fixed inset-0 z-[119] bg-black/85" onClick={() => setStageSize("normal")} />
      )}
      <div
        className={`scratch-stage-bezel relative shrink-0 w-full aspect-[4/3] max-h-[52vh] max-w-[min(32rem,calc(52vh*1.3333))] mx-auto min-w-0 overflow-hidden rounded-lg border border-[var(--editor-border)] transition-all duration-200 ${
          stageSize === "full" ? "!fixed inset-0 z-[120] m-auto !rounded-xl" : ""
        }`}
        style={
          stageSize === "small"
            ? { width: "62%" }
            : stageSize === "full"
              ? { width: "min(96vw, calc((100vh - 112px) * 1.3333))", maxWidth: "none", maxHeight: "none", border: "none", boxShadow: "0 0 80px rgba(0,0,0,0.55)" }
              : undefined
        }
      >
      {/* stage presentation-size toggles — small / normal / fullscreen (top-right, Scratch chrome) */}
      {stageSize !== "full" && (
        <div className="absolute top-2 right-2 z-20 flex items-center gap-0.5 bg-[var(--editor-input-bg)] backdrop-blur-sm rounded-lg border border-[var(--editor-border)] p-0.5">
          <button
            className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] hover:bg-[var(--editor-bg-subtle)] transition-colors"
            title="Switch to small stage"
            onClick={() => setStageSize("small")}
          >
            <svg viewBox="0 0 16 16" className="w-[15px] h-[15px]">
              <rect x="1.5" y="1.5" width="8.5" height="8.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <rect x="6.5" y="6.5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </button>
          <button
            className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
              stageSize === "normal" ? "text-[var(--editor-accent)] bg-[var(--editor-accent-soft)]" : "text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] hover:bg-[var(--editor-bg-subtle)]"
            }`}
            title="Switch to normal stage"
            onClick={() => setStageSize("normal")}
          >
            <svg viewBox="0 0 16 16" className="w-[15px] h-[15px]">
              <rect x="1.5" y="1.5" width="13" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </button>
          <button
            className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] hover:bg-[var(--editor-bg-subtle)] transition-colors"
            title="Present the stage fullscreen (Esc to exit)"
            onClick={() => setStageSize("full")}
          >
            <svg viewBox="0 0 16 16" className="w-[15px] h-[15px]" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3" />
            </svg>
          </button>
        </div>
      )}
      {stageSize === "full" && (
        <button
          className="absolute top-3 right-3 z-30 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-[var(--editor-bg-elevated)] border border-[var(--editor-border)] text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] transition-colors"
          onClick={() => setStageSize("normal")}
          title="Exit fullscreen stage (Esc)"
        >
          ✕ Exit stage
        </button>
      )}
      {/* stage toolbar */}
      <div className="absolute left-3 bottom-3 z-20 flex items-center gap-0.5 bg-[var(--editor-input-bg)] backdrop-blur-sm rounded-lg border border-[var(--editor-border)] p-0.5">
        <button
          className="w-7 h-7 rounded-md flex items-center justify-center transition-colors text-[13px] text-[var(--editor-accent-ok)] hover:bg-[var(--editor-bg-subtle)]"
          title="Play inline on the stage"
          onClick={() => setPlayInline(true)}
        >
          ▶
        </button>
        <div className="w-px h-4 bg-[var(--editor-border)] mx-0.5" />
        <button className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] hover:bg-[var(--editor-bg-subtle)] transition-colors text-sm" title="Zoom out" onClick={() => zoomAt(0.85)}>
          −
        </button>
        <span className="text-[10px] font-semibold text-[var(--editor-text-secondary)] w-10 text-center">{Math.round(zoom * 100)}%</span>
        <button className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] hover:bg-[var(--editor-bg-subtle)] transition-colors text-sm" title="Zoom in" onClick={() => zoomAt(1.18)}>
          +
        </button>
        <div className="w-px h-4 bg-[var(--editor-border)] mx-0.5" />
        <button className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] hover:bg-[var(--editor-bg-subtle)] transition-colors text-xs" title="Fit to screen" onClick={fit}>
          ⛶
        </button>
        <button
          className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors text-xs ${
            doc.settings.snap > 0 ? "text-[var(--editor-accent)] bg-[var(--editor-accent-soft)]" : "text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] hover:bg-[var(--editor-bg-subtle)]"
          }`}
          title="Toggle snap"
          onClick={() =>
            useEditor.getState().mutate((d) => {
              d.settings.snap = d.settings.snap > 0 ? 0 : 10;
            })
          }
        >
          🧲
        </button>
        <button
          className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors text-xs ${
            doc.settings.grid ? "text-[var(--editor-accent)] bg-[var(--editor-accent-soft)]" : "text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] hover:bg-[var(--editor-bg-subtle)]"
          }`}
          title="Toggle grid"
          onClick={() =>
            useEditor.getState().mutate((d) => {
              d.settings.grid = !d.settings.grid;
            })
          }
        >
          ▦
        </button>
      </div>

      {/* inline stage presentation — play the generated game right here */}
      {playInline && bundle && (
        <div className="absolute inset-0 z-30 flex flex-col items-center bg-[#0b0b12]">
          <div className="w-full shrink-0 flex items-center gap-2 px-3 py-1.5 border-b border-[var(--editor-border)] bg-[var(--editor-bg-elevated)]">
            <span className="text-[11px] font-bold">
              <span className={playStatus === "playing" ? "text-[var(--editor-accent-ok)]" : playStatus === "paused" ? "text-[var(--editor-warn)]" : "text-[var(--editor-danger)]"}>
                ▶ {playStatus.toUpperCase()}
              </span>
              <span className="text-[var(--editor-text-secondary)] ml-2">playing test</span>
            </span>
            <div className="flex-1" />
            <button
              className="px-2.5 py-1 rounded-md text-[11px] font-semibold text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] hover:bg-[var(--editor-bg-subtle)] transition-colors"
              onClick={() => {
                if (playPaused) {
                  sendPlay("resume");
                  setPlayPaused(false);
                  setPlayStatus("playing");
                } else {
                  sendPlay("pause");
                  setPlayPaused(true);
                  setPlayStatus("paused");
                }
              }}
              disabled={playStatus === "ended"}
            >
              {playPaused ? "▶ Resume" : "⏸ Pause"}
            </button>
            <button
              className="px-2.5 py-1 rounded-md text-[11px] font-semibold text-[var(--editor-text-secondary)] hover:text-[var(--editor-text-primary)] hover:bg-[var(--editor-bg-subtle)] transition-colors"
              onClick={() => {
                setPlayPaused(false);
                setPlayStatus("playing");
                setRunId((n) => n + 1);
              }}
            >
              ↺ Restart
            </button>
            <button
              className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[var(--editor-danger)] text-white hover:opacity-90 transition-opacity"
              onClick={() => setPlayInline(false)}
            >
              ✕ Stop
            </button>
          </div>
          <div className="flex-1 grid place-items-center w-full min-h-0 p-3">
            <iframe
              key={`${runId}-${doc?.project.id}`}
              ref={playFrameRef}
              title="BlissPlay inline preview"
              sandbox="allow-scripts"
              srcDoc={bundle.fullDocument}
              className="rounded-lg shadow-2xl bg-black"
              style={{ width: Math.max(1, doc!.stage.width * playScale), height: Math.max(1, doc!.stage.height * playScale) }}
            />
          </div>
        </div>
      )}

      {/* pannable viewport */}
      <div
        ref={containerRef}
        className="absolute inset-0 touch-none"
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }}
        onDrop={onDrop}
        onPointerDown={startMarqueeOrPan}
        onTouchEnd={(e) => {
          const now = Date.now();
          if (now - lastTapRef.current < 300) {
            zoomAt(1.5);
            lastTapRef.current = 0;
          } else {
            lastTapRef.current = now;
          }
        }}
      >
        <div
          ref={innerRef}
          className="absolute origin-top-left"
          style={{
            width: doc.stage.width,
            height: doc.stage.height,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            background: checker ? "transparent" : doc.stage.background,
            backgroundImage: backdropUrl
              ? `url("${backdropUrl}")`
              : checker
                ? checkerPattern
                : undefined,
            backgroundSize: checker ? "14px 14px" : backdropUrl ? "cover" : undefined,
            backgroundPosition: "center",
            backgroundRepeat: "repeat",
            boxShadow: "0 0 0 1px rgba(0,0,0,0.08), 0 18px 50px -20px rgba(0,0,0,.45)",
            borderRadius: 2,
          }}
        >
          {doc.settings.grid && (
            <div
              className="absolute inset-0 pointer-events-none stage-grid"
              style={{ backgroundSize: `${Math.max(doc.settings.snap, 10) * 2}px ${Math.max(doc.settings.snap, 10) * 2}px` }}
            />
          )}

          {doc.objects.map((o) => {
            const look = costumeCss(currentCostume(o));
            return (
              <div
                key={o.id}
                onPointerDown={(e) => {
                  if (spaceRef.current) return;
                  startMove(e, o);
                }}
                onDoubleClick={() => {
                  useEditor.setState({ activeLogicObject: o.id });
                  window.dispatchEvent(new CustomEvent("bp:focus-logic"));
                }}
                className="absolute select-none"
                style={{
                  left: o.x,
                  top: o.y,
                  width: o.width * (scaleOf(o) / 100),
                  height: o.height * (scaleOf(o) / 100),
                  background: look.backgroundImage ? undefined : look.backgroundColor,
                  backgroundImage: look.backgroundImage,
                  backgroundSize: look.backgroundImage ? "contain" : undefined,
                  backgroundPosition: "center",
                  backgroundRepeat: look.backgroundImage ? "no-repeat" : undefined,
                  borderRadius: look.backgroundImage
                    ? undefined
                    : Math.min(o.style.radius, Math.floor(Math.max(o.width, o.height) / 2)),
                  border: o.style.borderWidth > 0 ? `${o.style.borderWidth}px solid ${o.style.borderColor}` : undefined,
                  boxShadow: o.style.shadow ? "0 6px 20px rgba(0,0,0,.35)" : undefined,
                  opacity: o.hidden ? 0.2 : o.style.opacity,
                  transform: `rotate(${o.rotation}deg)`,
                  display: o.type === "text" || o.type === "button" ? "flex" : undefined,
                  alignItems: "center",
                  justifyContent: "center",
                  color: o.style.textColor,
                  fontSize: o.style.fontSize,
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  cursor: o.locked ? "not-allowed" : "move",
                  outline: selectedSet.has(o.id) ? "2px solid #6366f1" : undefined,
                  outlineOffset: 2,
                  pointerEvents: o.locked ? "none" : "auto",
                  transition: "outline-color 0.1s ease",
                }}
              >
                {(o.type === "text" || o.type === "button") && o.style.text}
              </div>
            );
          })}

          {selectedObj && selection.length === 1 && !selectedObj.locked && (
            <>
              {(Object.keys(HANDLE_SIGNS) as HandleId[]).map((h) => {
                const [sx, sy] = HANDLE_SIGNS[h];
                const sw = selectedObj.width * (scaleOf(selectedObj) / 100);
                const sh = selectedObj.height * (scaleOf(selectedObj) / 100);
                const cursor =
                  sx !== 0 && sy !== 0
                    ? sx === sy ? "nwse-resize" : "nesw-resize"
                    : sx !== 0 ? "ew-resize" : "ns-resize";
                const px =
                  sx === 0 ? selectedObj.x + sw / 2 : sx === -1 ? selectedObj.x : selectedObj.x + sw;
                const py =
                  sy === 0 ? selectedObj.y + sh / 2 : sy === -1 ? selectedObj.y : selectedObj.y + sh;
                const hs = 8 / zoom;
                return (
                  <div
                    key={h}
                    onPointerDown={(e) => startResize(e, h, selectedObj)}
                    className="absolute bg-[var(--editor-input-bg)] rounded-sm"
                    style={{
                      left: px,
                      top: py,
                      width: hs,
                      height: hs,
                      transform: `translate(${-hs / 2}px, ${-hs / 2}px)`,
                      cursor,
                      zIndex: 50,
                      border: `1.5px solid #6366f1`,
                      boxShadow: "0 1px 3px rgba(0,0,0,.3)",
                    }}
                  />
                );
              })}
              {(() => {
                const rh = 10 / zoom;
                return (
                  <div
                    onPointerDown={(e) => startRotate(e, selectedObj)}
                    title="Rotate (hold Shift to snap 15°)"
                    className="absolute rounded-full border-2 border-[var(--editor-accent)] bg-[var(--editor-bg-elevated)]"
                    style={{
                      left: selectedObj.x + (selectedObj.width * (scaleOf(selectedObj) / 100)) / 2,
                      top: selectedObj.y - 24 / zoom,
                      width: rh,
                      height: rh,
                      transform: `translate(-50%, -50%)`,
                      cursor: "grab",
                      zIndex: 51,
                      boxShadow: "0 1px 4px rgba(0,0,0,.4)",
                    }}
                  />
                );
              })()}
            </>
          )}

          {marquee && (
            <div
              className="absolute border-[var(--editor-accent)] bg-[var(--editor-accent-soft)] pointer-events-none"
              style={{
                left: Math.min(marquee.x0, marquee.x1),
                top: Math.min(marquee.y0, marquee.y1),
                width: Math.abs(marquee.x1 - marquee.x0),
                height: Math.abs(marquee.y1 - marquee.y0),
              }}
            />
          )}
        </div>
      </div>

      {doc.objects.length === 0 && (
        <div className="absolute inset-0 stage-grid pointer-events-none" style={{ backgroundSize: "24px 24px" }} />
      )}
    </div>
    </>
  );
}
