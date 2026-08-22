"use client";

import { useEffect, useState } from "react";
import { useProgress } from "@/stores/progress";

/** Global toast host — surfaces XP gains & badge unlocks. */
export default function Toasts() {
  const lastEvent = useProgress((s) => s.lastEvent);
  const [visible, setVisible] = useState<typeof lastEvent>(null);

  useEffect(() => {
    if (!lastEvent) return;
    setVisible(lastEvent);
    const t = setTimeout(() => setVisible(null), 2600);
    return () => clearTimeout(t);
  }, [lastEvent]);

  if (!visible) return null;
  return (
    <div className="fixed bottom-6 right-6 z-[200] pop-in">
      <div
        className={`glass rounded-2xl px-5 py-3.5 shadow-2xl flex items-center gap-3 ${
          visible.kind === "badge" ? "border-amber-400/50" : "border-accent/40"
        }`}
      >
        <span className="text-xl">{visible.kind === "badge" ? "🏅" : "✨"}</span>
        <div className="text-sm font-bold text-snow">{visible.label}</div>
      </div>
    </div>
  );
}
