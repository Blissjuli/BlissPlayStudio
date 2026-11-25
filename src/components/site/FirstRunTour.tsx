"use client";

// A four-step orientation shown once on the home page. It narrates the real
// demo flow and never blocks a route for more than one quick dismissal.

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const KEY = "blissplay:tour-done";
const OPEN_EVENT = "blissplay:tour-open";

const STEPS = [
  {
    title: "Welcome to BlissPlayStudio",
    body: "This is a real website builder. The live demo needs no sign-up and never uploads your work.",
    icon: "👋",
  },
  {
    title: "Blocks, canvas, inspector",
    body: "Drag a block from the left, click it on the canvas, then change its words and colours on the right.",
    icon: "🧱",
  },
  {
    title: "See the real code",
    body: "The Code tab highlights the exact HTML for the block you picked. Hover code to light up the block.",
    icon: "</>",
  },
  {
    title: "Check it, keep it, share it",
    body: "Page Doctor scores accessibility. Export a ZIP, or share a read-only link and QR — all free.",
    icon: "🚀",
  },
];

export default function FirstRunTour() {
  const pathname = usePathname();
  const [step, setStep] = useState(-1);

  useEffect(() => {
    if (pathname !== "/" || typeof window === "undefined") return;
    if (window.localStorage.getItem(KEY) === "1") return;
    // Let the first paint and LCP settle before the tour appears. It is still
    // immediate enough for a visitor, but stays out of the load trace.
    const timer = window.setTimeout(() => setStep(0), 2500);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    const open = () => setStep(0);
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  if (step < 0) return null;

  const finish = () => {
    setStep(-1);
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {
      // The tour simply reappears next time when storage is blocked.
    }
  };

  return (
    <div className="wb-tour-backdrop" role="presentation">
      <div className="wb-tour card" role="dialog" aria-modal="true" aria-label="Welcome tour" data-testid="first-run-tour">
        <div className="wb-tour-head">
          <span className="wb-tour-icon" aria-hidden="true">{STEPS[step].icon}</span>
          <p className="label">
            Step {step + 1} of {STEPS.length}
          </p>
        </div>
        <h2>{STEPS[step].title}</h2>
        <p>{STEPS[step].body}</p>
        <div className="wb-tour-progress" aria-hidden="true">
          {STEPS.map((item, index) => (
            <span key={item.title} className={index === step ? "is-on" : ""} />
          ))}
        </div>
        <div className="wb-tour-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={finish}>
            Skip
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => (step === STEPS.length - 1 ? finish() : setStep(step + 1))}
            data-testid="tour-next"
          >
            {step === STEPS.length - 1 ? "Got it" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Called by the footer "Take the tour" link. */
export function openTour(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(OPEN_EVENT));
}
