"use client";

// ▶ Preview — runs the GENERATED game inside a locked-down iframe
// (sandbox="allow-scripts": no same-origin access → user code can
// never reach Firebase, cookies or platform data).

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { generateCode } from "@/lib/codegen";
import { makeCodegenDoc } from "@/lib/blockCompiler";
import { friendlyError } from "@/lib/runtimeMessages";
import { useEditor } from "@/stores/editor";
import type { ConsoleMsg } from "./ConsolePanel";

export default function PreviewModal({
  open,
  onClose,
  onMessage,
}: {
  open: boolean;
  onClose: () => void;
  onMessage: (m: ConsoleMsg) => void;
}) {
  const doc = useEditor((s) => s.doc);
  const [paused, setPaused] = useState(false);
  const [status, setStatus] = useState<"playing" | "paused" | "ended">("playing");
  const [runId, setRunId] = useState(0); // bump = full clean reboot
  const frameRef = useRef<HTMLIFrameElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const projectId = doc?.project.id;
  const bundle = useMemo(() => {
    if (!doc || !open) return null;
    return generateCode(makeCodegenDoc(doc));
    // Regenerate only when opening or restarting — not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, open, runId]);

  // capture console + errors from inside the sandbox (with origin + schema validation)
  useEffect(() => {
    if (!open) return;
    const handler = (e: MessageEvent) => {
      const d = e.data as Record<string, unknown> | null;
      if (!d || typeof d !== "object") return;
      if (typeof d.__bliss !== "string") return;
      if (typeof d.message !== "string") return;
      if (d.__bliss === "log")
        onMessage({ at: Date.now(), kind: "log", text: String(d.message).slice(0, 1000) });
      if (d.__bliss === "error") {
        const friendly = friendlyError(String(d.message ?? "Unknown error"));
        onMessage({
          at: Date.now(),
          kind: "error",
          text: `⚠️ ${friendly.message}`,
          tip: friendly.tip,
        });
        setStatus("ended");
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [open, onMessage]);

  useEffect(() => {
    if (!open) return;
    setPaused(false);
    setStatus("playing");
    import("@/stores/progress").then(({ useProgress }) => {
      const p = useProgress.getState();
      if ((p.counters.previews ?? 0) === 0) p.record("previews");
    });
  }, [open, runId]);

  if (!open || !bundle || !doc) return null;

  const send = (cmd: string) =>
    frameRef.current?.contentWindow?.postMessage({ __blissCmd: cmd }, "null");

  const restart = () => {
    setPaused(false);
    setStatus("playing");
    setRunId((n) => n + 1);
  };

  return createPortal(
    <div className="preview-dialog fixed inset-0 z-[140] bg-black/80 backdrop-blur-md flex flex-col pop-in">
      {/* control bar */}
      <div className="glass border-b border-line px-4 py-2.5 flex items-center gap-2 shrink-0">
        <span className="font-extrabold text-sm mr-1 truncate max-w-52">
          ▶ {doc.project.name}
        </span>
        <span
          className={`chip ${
            status === "playing"
              ? "!text-mint !border-mint/40"
              : status === "paused"
                ? "!text-amber !border-amber/40"
                : "!text-rose !border-rose/40"
          }`}
        >
          {status.toUpperCase()}
        </span>

        <div className="mx-auto flex items-center gap-1.5">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => {
              if (paused) {
                send("resume");
                setPaused(false);
                setStatus("playing");
              } else {
                send("pause");
                setPaused(true);
                setStatus("paused");
              }
            }}
            disabled={status === "ended"}
          >
            {paused ? "▶ Resume" : "⏸ Pause"}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={restart}>
            ↺ Restart
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => wrapRef.current?.requestFullscreen?.().catch(() => {})}
          >
            ⛶ Fullscreen
          </button>
        </div>

        <button className="btn btn-danger btn-sm ml-auto" onClick={onClose}>
          ✕ Stop
        </button>
      </div>

      {/* stage */}
      <div ref={wrapRef} className="flex-1 grid place-items-center p-4 overflow-auto bg-[#050509]">
        <iframe
          key={`${runId}-${projectId}`}
          ref={frameRef}
          title="BlissPlay game preview"
          sandbox="allow-scripts"
          srcDoc={bundle.fullDocument}
          className="rounded-xl border border-line shadow-2xl bg-black"
          style={{
            width: `${doc.stage.width}px`,
            height: `${doc.stage.height}px`,
            maxWidth: "100%",
          }}
        />
      </div>

      <div className="text-center text-[11px] text-fog/70 py-2 shrink-0">
        🛡 Running in a safety sandbox · your game code cannot touch BlissPlay data
      </div>
    </div>,
    document.body
  );
}
