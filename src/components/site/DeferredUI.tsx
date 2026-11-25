"use client";

// The tour and the keyboard palette are useful, but neither is needed for the
// first paint. Loading them during idle time keeps the builder's initial main
// thread short enough to stay fast on throttled phones.

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const CommandPalette = dynamic(() => import("./CommandPalette"), { ssr: false });
const FirstRunTour = dynamic(() => import("./FirstRunTour"), { ssr: false });

export default function DeferredUI() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const load = () => setReady(true);
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number;
    };
    if (typeof w.requestIdleCallback === "function") {
      w.requestIdleCallback(load, { timeout: 1500 });
    } else {
      window.setTimeout(load, 900);
    }
  }, []);

  if (!ready) return null;
  return (
    <>
      <CommandPalette />
      <FirstRunTour />
    </>
  );
}
