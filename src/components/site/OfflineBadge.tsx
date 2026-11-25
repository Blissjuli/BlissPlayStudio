"use client";

import { useEffect, useState } from "react";

/** Honest, always-visible offline state — no fake syncing indicators. */
export default function OfflineBadge() {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (online) return null;
  return (
    <div className="wb-offline" role="status" aria-live="polite">
      <span aria-hidden="true">📴</span> Offline — your work is still saved on this device.
    </div>
  );
}
