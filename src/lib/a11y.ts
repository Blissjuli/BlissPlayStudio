"use client";

// Small accessibility preference layer: dyslexia-friendly type, high
// contrast, and read-aloud through the browser's own speech engine.

export interface A11yPrefs {
  dyslexic: boolean;
  contrast: boolean;
}

const KEY = "blissplay.a11y";
export const A11Y_EVENT = "blissplay:a11y";
export const OPEN_A11Y_EVENT = "blissplay:open-a11y";

export const DEFAULT_A11Y: A11yPrefs = { dyslexic: false, contrast: false };

export function readA11y(): A11yPrefs {
  if (typeof window === "undefined") return DEFAULT_A11Y;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_A11Y;
    const parsed = JSON.parse(raw) as Partial<A11yPrefs>;
    return { dyslexic: parsed.dyslexic === true, contrast: parsed.contrast === true };
  } catch {
    return DEFAULT_A11Y;
  }
}

export function applyA11y(prefs: A11yPrefs): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.dyslexic = prefs.dyslexic ? "on" : "off";
  document.documentElement.dataset.contrast = prefs.contrast ? "high" : "normal";
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Preferences are optional when storage is blocked.
  }
}

export function updateA11y(patch: Partial<A11yPrefs>): A11yPrefs {
  const next = { ...readA11y(), ...patch };
  applyA11y(next);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(A11Y_EVENT));
  return next;
}

/** Read text aloud. Returns false when the browser has no speech engine. */
export function speak(text: string): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(clean.slice(0, 3000));
  utterance.lang = "en-US";
  utterance.rate = 0.95;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function speechAvailable(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}
