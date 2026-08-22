"use client";

// Renders a tiny scaled-down preview of a project/template doc
// using the real object data — no screenshots needed.

import { useMemo } from "react";
import type { ProjectDoc } from "@/lib/types";

export default function TemplatePreview({ doc, height = 150 }: { doc: ProjectDoc; height?: number }) {
  const scale = useMemo(() => height / doc.stage.height, [doc, height]);
  return (
    <div
      className="relative rounded-xl overflow-hidden border border-line w-full"
      style={{ height, background: doc.stage.background }}
    >
      {doc.objects
        .filter((o) => !o.hidden && o.type !== "text")
        .map((o) => (
          <div
            key={o.id}
            style={{
              position: "absolute",
              left: o.x * scale,
              top: o.y * scale,
              width: Math.max(2, o.width * scale),
              height: Math.max(2, o.height * scale),
              background: o.style.fill,
              borderRadius: Math.min(o.style.radius * scale, 999),
            }}
          />
        ))}
      {doc.objects
        .filter((o) => o.type === "text" && !o.hidden)
        .slice(0, 1)
        .map((o) => (
          <div
            key={o.id}
            className="absolute font-black text-white/90"
            style={{ left: o.x * scale, top: o.y * scale, fontSize: Math.max(8, o.style.fontSize * scale * 0.9) }}
          >
            {o.style.text}
          </div>
        ))}
    </div>
  );
}
