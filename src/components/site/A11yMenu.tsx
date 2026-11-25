"use client";

// One small, honest accessibility panel shared by the site and the builder.
// Everything runs in the browser: bundled font, CSS contrast palette and the
// device's own speech engine. No account, download or API call.

import { useEffect, useRef, useState } from "react";
import ReadAloudButton from "@/components/ui/ReadAloudButton";
import {
  A11Y_EVENT,
  OPEN_A11Y_EVENT,
  DEFAULT_A11Y,
  readA11y,
  speechAvailable,
  updateA11y,
  type A11yPrefs,
} from "@/lib/a11y";

interface Props {
  /** Text to read aloud. Defaults to the current page's visible text. */
  readText?: string;
}

export default function A11yMenu({ readText }: Props) {
  const [prefs, setPrefs] = useState<A11yPrefs>(DEFAULT_A11Y);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(readText ?? "");
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sync = () => setPrefs(readA11y());
    sync();
    window.addEventListener(A11Y_EVENT, sync);
    return () => window.removeEventListener(A11Y_EVENT, sync);
  }, []);

  useEffect(() => {
    if (readText !== undefined) {
      setText(readText);
      return;
    }
    if (!open) return;
    setText(document.body.innerText.replace(/\s+/g, " ").slice(0, 3000));
  }, [readText, open]);

  useEffect(() => {
    const openPanel = () => {
      setOpen(true);
      if (typeof document !== "undefined") {
        window.setTimeout(() => rootRef.current?.querySelector("button")?.focus(), 0);
      }
    };
    window.addEventListener(OPEN_A11Y_EVENT, openPanel);
    return () => window.removeEventListener(OPEN_A11Y_EVENT, openPanel);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = (key: keyof A11yPrefs) => updateA11y({ [key]: !prefs[key] });

  return (
    <div className="a11y-menu" ref={rootRef} data-testid="a11y-menu">
      <button
        type="button"
        className="btn btn-ghost btn-sm a11y-trigger"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Accessibility options"
        onClick={() => setOpen((value) => !value)}
        data-testid="a11y-toggle"
      >
        <span aria-hidden="true">♿</span>
        <span className="a11y-label">Accessibility</span>
      </button>

      {open && (
        <div className="a11y-panel card" role="dialog" aria-label="Accessibility options">
          <p className="label mb-2">Make it comfortable</p>
          <label className="a11y-option">
            <input type="checkbox" checked={prefs.dyslexic} onChange={() => toggle("dyslexic")} />
            <span>
              <strong>Dyslexia-friendly type</strong>
              <small>Bundled Atkinson Hyperlegible font. No download.</small>
            </span>
          </label>
          <label className="a11y-option">
            <input type="checkbox" checked={prefs.contrast} onChange={() => toggle("contrast")} />
            <span>
              <strong>High contrast</strong>
              <small>Black, white and yellow. Checked to WCAG AA.</small>
            </span>
          </label>
          {speechAvailable() && (
            <div className="a11y-read">
              <ReadAloudButton text={text} label="Read this page aloud" />
            </div>
          )}
          <p className="a11y-note">
            Your choices stay in this browser. Nothing is sent anywhere.
          </p>
        </div>
      )}
    </div>
  );
}
