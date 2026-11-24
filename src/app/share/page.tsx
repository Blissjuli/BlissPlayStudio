"use client";

// /share#p=… — a read-only viewer for a shared page. The page is decoded
// from the link itself; nothing is fetched and nothing is written to a
// database. From here anyone can Remix an editable copy.

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import QrCode from "@/components/ui/QrCode";
import { buildCode } from "@/lib/webbuilder/code";
import { uid } from "@/lib/id";
import { decodeShare, readSharePayload } from "@/lib/webbuilder/share";
import { importWebDoc } from "@/lib/webbuilder/store";
import type { WebDoc } from "@/lib/webbuilder/types";

export default function SharePage() {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [doc, setDoc] = useState<WebDoc | null>(null);
  const [link, setLink] = useState("");

  useEffect(() => {
    setLink(window.location.href);
    const payload = readSharePayload(window.location.hash);
    if (!payload) {
      setState("error");
      setError("This link has no page in it. Ask for the full share link or a .blissweb file.");
      return;
    }
    let alive = true;
    decodeShare(payload)
      .then((decoded) => {
        if (!alive) return;
        setDoc(decoded);
        setState("ready");
      })
      .catch(() => {
        if (!alive) return;
        setState("error");
        setError("This share link is damaged or was cut short. Ask the sender to copy it again.");
      });
    return () => {
      alive = false;
    };
  }, []);

  const code = useMemo(() => (doc ? buildCode(doc) : null), [doc]);

  const remix = () => {
    if (!doc) return;
    const copy: WebDoc = {
      ...doc,
      id: uid("web"),
      name: doc.remixOf ? `${doc.name} (remix)` : `${doc.name} (my copy)`,
      ownerId: "local",
      status: "draft",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      remixOf: doc.remixOf || doc.name,
    };
    // importWebDoc assigns a fresh id when the shared one already exists.
    const { doc: saved } = importWebDoc(copy);
    router.push(`/builder/${saved.id}`);
  };

  return (
    <main className="min-h-screen">
      <SiteHeader />
      <div className="share-wrap">
        {state === "loading" && (
          <div className="wb-loading">
            <span className="wb-spinner" aria-hidden="true" />
            <p>Opening the shared page…</p>
          </div>
        )}

        {state === "error" && (
          <div className="card share-card text-center">
            <div className="text-4xl mb-3" aria-hidden="true">🔗</div>
            <h1 className="text-2xl font-extrabold">That link did not work</h1>
            <p className="text-sm text-fog mt-2">{error}</p>
            <div className="flex flex-wrap justify-center gap-3 mt-6">
              <Link href="/" className="btn btn-primary">Back to BlissPlayStudio</Link>
              <Link href="/dashboard/new" className="btn btn-ghost">Build your own</Link>
            </div>
          </div>
        )}

        {state === "ready" && doc && code && (
          <>
            <div className="share-head">
              <div>
                <p className="label">Shared page · read only</p>
                <h1 className="share-title">{doc.name}</h1>
                <p className="text-sm text-fog">
                  {doc.remixOf
                    ? `Remixed from “${doc.remixOf}”.`
                    : "Shared from BlissPlayStudio. The page lives inside this link — no account, no server."}
                </p>
              </div>
              <div className="share-actions">
                <button type="button" className="btn btn-primary" onClick={remix} data-testid="remix">
                  Remix this page
                </button>
                <Link href="/dashboard/new" className="btn btn-ghost">Start fresh</Link>
              </div>
            </div>

            <div className="share-stage">
              <iframe
                title={`${doc.name} — shared page`}
                srcDoc={code.full}
                sandbox="allow-scripts allow-forms"
                className="share-frame"
              />
            </div>

            <div className="share-foot">
              <div className="card share-qr-card">
                <QrCode value={link} label="QR code for this shared page" size={140} />
                <div>
                  <h2 className="font-bold">Open it on a phone</h2>
                  <p className="text-sm text-fog">
                    No app, no sign-in. This QR code is drawn in your browser, not by a tracking
                    service.
                  </p>
                </div>
              </div>
              <div className="card share-qr-card">
                <div>
                  <h2 className="font-bold">Remix keeps the credit</h2>
                  <p className="text-sm text-fog">
                    A remix becomes your own project in this browser and remembers the original
                    title. Nothing overwrites the page you are looking at.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
      <SiteFooter />
    </main>
  );
}
