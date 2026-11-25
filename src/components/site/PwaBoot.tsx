"use client";

import { useEffect } from "react";

/** Registers the local-first offline cache in production builds only. */
export default function PwaBoot() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js").catch(() => {
      // Offline caching is an enhancement; local saves keep working without it.
    });
  }, []);
  return null;
}
