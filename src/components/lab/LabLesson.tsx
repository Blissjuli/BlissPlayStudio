"use client";

// "What is this?" lesson card. It opens when a child taps a block,
// stays out of the way of the canvas, and can be dismissed with
// Escape, the close button, or by opening another block.

import { useEffect, type CSSProperties } from "react";
import { LAB_CATEGORY_META } from "@/lib/lab/registry";
import type { LabBlockDef } from "@/lib/lab/types";

interface LabLessonProps {
  def: LabBlockDef;
  onClose: () => void;
}

export default function LabLesson({ def, onClose }: LabLessonProps) {
  const meta = LAB_CATEGORY_META[def.category];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <aside
      className="lab-lesson"
      role="region"
      aria-labelledby="lab-lesson-title"
      aria-describedby="lab-lesson-body"
      aria-live="polite"
      style={{ "--lab-accent": meta.color } as CSSProperties}
    >
      <div className="lab-lesson-head">
        <span className="lab-code-chip">{def.codeName}</span>
        <span className="lab-lesson-topic">What is this?</span>
        <button
          type="button"
          className="lab-icon-btn lab-icon-btn--danger"
          onClick={onClose}
          aria-label="Close lesson"
          title="Close lesson (Escape)"
        >
          ✕
        </button>
      </div>

      <h3 id="lab-lesson-title" className="lab-lesson-title">
        {def.lesson.title}
      </h3>
      <p id="lab-lesson-body" className="lab-lesson-body">
        {def.lesson.body}
      </p>

      <figure className="lab-lesson-code">
        <figcaption>
          Real {meta.label} code
          <span className="lab-lesson-cat">{meta.label}</span>
        </figcaption>
        <pre>
          <code>{def.lesson.snippet}</code>
        </pre>
      </figure>

      <p className="lab-lesson-foot">
        The matching lines are highlighted in the code tabs on the right.
      </p>
    </aside>
  );
}
