"use client";

import { useState } from "react";
import { speak, speechAvailable, stopSpeaking } from "@/lib/a11y";

interface Props {
  text: string;
  label?: string;
  className?: string;
}

/** A small read-aloud control powered by the Web Speech API. */
export default function ReadAloudButton({ text, label = "Read aloud", className = "btn btn-ghost btn-sm" }: Props) {
  const [speaking, setSpeaking] = useState(false);

  if (!speechAvailable()) return null;

  return (
    <button
      type="button"
      className={className}
      aria-label={speaking ? "Stop reading aloud" : label}
      onClick={() => {
        if (speaking) {
          stopSpeaking();
          setSpeaking(false);
          return;
        }
        const started = speak(text);
        setSpeaking(started);
        if (started) {
          window.setTimeout(() => setSpeaking(false), Math.min(60000, Math.max(4000, text.length * 65)));
        }
      }}
    >
      <span aria-hidden="true">{speaking ? "◼" : "🔊"}</span> {speaking ? "Stop" : "Read aloud"}
    </button>
  );
}
