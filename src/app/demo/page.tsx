"use client";

// /demo — the zero-setup entrance to the golden path. Seeds a reserved
// demo page in this browser, then opens the normal builder.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SiteHeader from "@/components/site/SiteHeader";
import { DEMO_ID, ensureDemoDoc } from "@/lib/webbuilder/demo";

export default function DemoPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      ensureDemoDoc();
      router.replace(`/builder/${DEMO_ID}?demo=1`);
    } catch {
      setError("This browser blocked local storage. Open the builder and pick a template instead.");
    }
  }, [router]);

  return (
    <main className="min-h-screen">
      <SiteHeader />
      <div className="wb-loading">
        <span className="wb-spinner" aria-hidden="true" />
        <p>{error || "Setting up your demo page…"}</p>
        {error && (
          <a className="btn btn-primary btn-sm" href="/dashboard/new">
            Pick a template
          </a>
        )}
      </div>
    </main>
  );
}
