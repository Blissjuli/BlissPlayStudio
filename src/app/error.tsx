"use client";

// Route-level safety net. It says what happened and offers a real retry; it
// never shows a blank screen or a fake "coming soon" message.

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep the detail in the console for debugging; visitors get plain words.
    console.error("BlissPlayStudio route error:", error);
  }, [error]);

  return (
    <main className="wb-loading" role="alert">
      <div className="card p-8 max-w-lg text-center">
        <div className="text-4xl mb-3" aria-hidden="true">🧰</div>
        <h1 className="text-2xl font-extrabold">This page hit a snag</h1>
        <p className="text-sm text-fog mt-2">
          Your saved work is safe in this browser. Try again, or head back to the builder.
        </p>
        <div className="flex flex-wrap justify-center gap-3 mt-6">
          <button type="button" className="btn btn-primary" onClick={reset}>
            Try again
          </button>
          <Link href="/dashboard" className="btn btn-ghost">
            My projects
          </Link>
        </div>
      </div>
    </main>
  );
}
