"use client";

// /challenge#c=… — a serverless classroom task. The link carries the page to
// fix and the rubric; starting it creates a private local copy for the learner.

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import QrCode from "@/components/ui/QrCode";
import { buildCode } from "@/lib/webbuilder/code";
import {
  challengeSteps,
  readChallengePayload,
  startChallengeDoc,
} from "@/lib/webbuilder/challenge";
import { decodeShare } from "@/lib/webbuilder/share";
import { importWebDoc } from "@/lib/webbuilder/store";
import { auditDoc } from "@/lib/webbuilder/audit";
import type { WebDoc } from "@/lib/webbuilder/types";

export default function ChallengePage() {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [doc, setDoc] = useState<WebDoc | null>(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLink(window.location.href);
    const payload = readChallengePayload(window.location.hash);
    if (!payload) {
      setState("error");
      setError("This link has no challenge in it. Ask your teacher for the full link or QR code.");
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
        setError("This challenge link is damaged. Ask for a fresh copy.");
      });
    return () => {
      alive = false;
    };
  }, []);

  const code = useMemo(() => (doc ? buildCode(doc) : null), [doc]);
  const steps = useMemo(
    () => (doc ? challengeSteps(doc, auditDoc(doc)) : []),
    [doc]
  );

  const begin = () => {
    if (!doc || busy) return;
    setBusy(true);
    const { doc: saved, stored } = importWebDoc(startChallengeDoc(doc));
    if (!stored) {
      setError("This browser is out of space for saved pages. Free some room, then try again.");
      setBusy(false);
      return;
    }
    router.push(`/builder/${saved.id}`);
  };

  return (
    <main className="min-h-screen">
      <SiteHeader />
      <div className="share-wrap">
        {state === "loading" && (
          <div className="wb-loading">
            <span className="wb-spinner" aria-hidden="true" />
            <p>Opening your challenge…</p>
          </div>
        )}

        {state === "error" && (
          <div className="card share-card text-center">
            <div className="text-4xl mb-3" aria-hidden="true">🎯</div>
            <h1 className="text-2xl font-extrabold">That challenge did not open</h1>
            <p className="text-sm text-fog mt-2">{error}</p>
            <Link href="/demo" className="btn btn-primary mt-6">Try the free demo</Link>
          </div>
        )}

        {state === "ready" && doc && code && (
          <>
            <div className="share-head">
              <div>
                <p className="label">Classroom challenge · no sign-in</p>
                <h1 className="share-title" data-testid="challenge-title">
                  {doc.challenge?.title ?? `Fix the ${doc.name} page`}
                </h1>
                <p className="text-sm text-fog">
                  {doc.challenge?.goal} Everything happens in this browser — nothing is uploaded.
                </p>
              </div>
              <div className="share-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={begin}
                  disabled={busy}
                  data-testid="start-challenge"
                >
                  {busy ? "Making your copy…" : "Start building"}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
                  Print task sheet
                </button>
              </div>
            </div>

            <div className="challenge-grid">
              <div className="card challenge-rubric">
                <h2 className="font-bold mb-3">What good looks like</h2>
                <ul data-testid="challenge-rubric">
                  {steps.map((step) => (
                    <li key={step.id} className="challenge-step">
                      <span className="challenge-step-dot" aria-hidden="true" />
                      <span>
                        <strong>{step.label}</strong>
                        <small>{step.hint}</small>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="wb-field-hint mt-3">
                  Your copy opens in the builder with Page Doctor. Reach 100 to unlock a badge and
                  a printable certificate.
                </p>
              </div>
              <div className="share-stage challenge-stage">
                <iframe
                  title={`${doc.name} — challenge starting point`}
                  srcDoc={code.full}
                  sandbox="allow-scripts allow-forms"
                  className="share-frame"
                />
              </div>
            </div>

            <div className="share-foot">
              <div className="card share-qr-card">
                <QrCode value={link} label="QR code for this challenge" size={140} />
                <div>
                  <h2 className="font-bold">Put it on the board</h2>
                  <p className="text-sm text-fog">
                    This code is drawn locally. Point a phone camera at it and the task opens with
                    no app or account.
                  </p>
                </div>
              </div>
              <div className="card share-qr-card">
                <div>
                  <h2 className="font-bold">Proof stays with the learner</h2>
                  <p className="text-sm text-fog">
                    The printed certificate names the task and the real Doctor score. No grades
                    or personal details leave the device.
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
