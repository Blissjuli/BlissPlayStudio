"use client";

// CENTER — the Game Stage.
// Professional-editor interactions: move / resize / rotate / marquee /
// duplicate / delete / snap / zoom / pan / drop-from-library / undo-redo.

import { useCallback, useEffect, useRef, useState } from "react";
import { useEditor } from "@/stores/editor";
import type { GameObject, ObjectType } from "@/lib/types";

const MIN_SIZE = 8;

type HandleId = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";
const HANDLE_SIGNS: Record<HandleId, [number, number]> = {
  nw: [-1, -1], n: [0, -1], ne: [1, -1], e: [1, 0],
  se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0],
};

interface DragState {
  kind: "move" | "resize" | "rotate" | "pan";
  startSx: number; // stage coords of pointer down
  startSy: number;
  startCx?: number; // client coords (pan)
  startCy?: number;
  panX0?: number;
  panY0?: number;
  orig: Array<{ id: string; x: number; y: number; width: number; height: number; rotation: number }>;
  handle?: HandleId;
}

export default function GameStage() {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc?.stage.width, doc?.stage.height]);

  useEffect(() => {
    const ro = new ResizeObserver(() => fit());
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [fit]);

  // space-to-pan tracking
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
    return <div className="flex-1 grid place-items-center text-fog">Loading…</div>;

  // ── coordinate helpers ────────────────────────────────────
  const toStage = (clientX: number, clientY: number): { x: number; y: number } => {
    const rect = innerRef.current!.getBoundingClientRect();
    return { x: (clientX - rect.left) / zoom, y: (clientY - rect.top) / zoom };
  };

  const snapVal = (v: number): number =>
    doc.settings.snap > 0 ? Math.round(v / doc.settings.snap) * doc.settings.snap : Math.round(v);

  // ── global drag handlers ──────────────────────────────────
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
    // pan: middle mouse or space held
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
    // marquee uses dedicated listeners below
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
              .filter((o) => {
                // rotated bounding box approximated by axis-aligned bounds
                return (
                  o.x < rx + rw && o.x + o.width > rx &&
                  o.y < ry + rh && o.y + o.height > ry
                );
              })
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
      // apply precise values (handles snapping + keeps others intact)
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

  // ── zoom (native wheel listener so preventDefault is allowed) ──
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

  // ── library drop ──────────────────────────────────────────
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

  return (
    <div className="relative flex-1 min-h-0 min-w-0 overflow-hidden bg-[#0a0a14]">
      {/* stage toolbar overlay */}
      <div className="absolute left-3 bottom-3 z-20 glass rounded-xl px-2 py-1.5 flex items-center gap-1 text-sm">
        <button className="btn btn-ghost btn-icon" title="Zoom out" onClick={() => zoomAt(0.85)}>−</button>
        <span className="text-xs font-bold w-11 text-center">{Math.round(zoom * 100)}%</span>
        <button className="btn btn-ghost btn-icon" title="Zoom in" onClick={() => zoomAt(1.18)}>+</button>
        <span className="w-px h-5 bg-white/10 mx-0.5" />
        <button className="btn btn-ghost btn-icon" title="Fit to screen" onClick={fit}>⛶</button>
        <button
          className={`btn btn-ghost btn-icon ${doc.settings.snap > 0 ? "!border-accent/60 !text-snow" : ""}`}
          title="Toggle snap to grid"
          onClick={() =>
            useEditor.getState().mutate((d) => {
              d.settings.snap = d.settings.snap > 0 ? 0 : 10;
            })
          }
        >
          🧲
        </button>
        <button
          className={`btn btn-ghost btn-icon ${doc.settings.grid ? "!border-accent/60 !text-snow" : ""}`}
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
            background: doc.stage.background,
            boxShadow: "0 0 0 1px var(--color-line-2), 0 30px 80px -20px rgba(0,0,0,.7)",
          }}
        >
          {/* grid */}
          {doc.settings.grid && (
            <div
              className="absolute inset-0 pointer-events-none stage-grid"
              style={{ backgroundSize: `${Math.max(doc.settings.snap, 10) * 2}px ${Math.max(doc.settings.snap, 10) * 2}px` }}
            />
          )}

          {/* objects */}
          {doc.objects.map((o) => (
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
                width: o.width,
                height: o.height,
                background: o.style.fill,
                borderRadius: Math.min(o.style.radius, Math.floor(Math.max(o.width, o.height) / 2)),
                border: o.style.borderWidth > 0 ? `${o.style.borderWidth}px solid ${o.style.borderColor}` : undefined,
                boxShadow: o.style.shadow ? "0 8px 24px rgba(0,0,0,.45)" : undefined,
                opacity: o.hidden ? 0.22 : o.style.opacity,
                transform: `rotate(${o.rotation}deg)`,
                display: o.type === "text" || o.type === "button" ? "flex" : undefined,
                alignItems: "center",
                justifyContent: "center",
                color: o.style.textColor,
                fontSize: o.style.fontSize,
                fontWeight: 800,
                whiteSpace: "nowrap",
                cursor: o.locked ? "not-allowed" : "move",
                outline: selectedSet.has(o.id) ? "2px solid #7c5cff" : undefined,
                outlineOffset: 1,
                pointerEvents: o.locked ? "none" : "auto",
              }}
            >
              {(o.type === "text" || o.type === "button") && o.style.text}
            </div>
          ))}

          {/* selection handles (single selection) */}
          {selectedObj && selection.length === 1 && !selectedObj.locked && (
            <>
              {(Object.keys(HANDLE_SIGNS) as HandleId[]).map((h) => {
                const [sx, sy] = HANDLE_SIGNS[h];
                const cursor =
                  sx !== 0 && sy !== 0
                    ? sx === sy
                      ? "nwse-resize"
                      : "nesw-resize"
                    : sx !== 0
                      ? "ew-resize"
                      : "ns-resize";
                const px =
                  sx === 0 ? selectedObj.x + selectedObj.width / 2 : sx === -1 ? selectedObj.x : selectedObj.x + selectedObj.width;
                const py =
                  sy === 0 ? selectedObj.y + selectedObj.height / 2 : sy === -1 ? selectedObj.y : selectedObj.y + selectedObj.height;
                const hs = 9 / zoom;
                return (
                  <div
                    key={h}
                    onPointerDown={(e) => startResize(e, h, selectedObj)}
                    className="absolute bg-white border-2 border-accent rounded-sm shadow"
                    style={{
                      left: px,
                      top: py,
                      width: hs,
                      height: hs,
                      transform: `translate(${-hs / 2}px, ${-hs / 2}px)`,
                      cursor,
                      zIndex: 50,
                    }}
                  />
                );
              })}
              {/* rotate handle */}
              {(() => {
                const rh = 12 / zoom;
                return (
                  <div
                    onPointerDown={(e) => startRotate(e, selectedObj)}
                    title="Rotate (hold Shift to snap 15°)"
                    className="absolute rounded-full border-2 border-mint bg-panel"
                    style={{
                      left: selectedObj.x + selectedObj.width / 2,
                      top: selectedObj.y - 26 / zoom,
                      width: rh,
                      height: rh,
                      transform: `translate(${-rh / 2}px, ${-rh / 2}px)`,
                      cursor: "grab",
                      zIndex: 51,
                    }}
                  />
                );
              })()}
            </>
          )}

          {/* marquee */}
          {marquee && (
            <div
              className="absolute border border-accent bg-accent/10 pointer-events-none"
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

      {/* empty hint */}
      {doc.objects.length === 0 && (
        <div className="absolute inset-0 grid place-items-center pointer-events-none">
          <div className="glass rounded-2xl px-8 py-6 text-center">
            <div className="text-4xl mb-2">🧩</div>
            <p className="font-bold">Drag an object from the left panel</p>
            <p className="text-xs text-fog mt-1">or click one to drop it in the middle</p>
          </div>
        </div>
      )}
    </div>
  );
}
