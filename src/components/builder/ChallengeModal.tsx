"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/ui/Modal";
import QrCode from "@/components/ui/QrCode";
import {
  challengeUrl,
  makeChallenge,
  type WebChallenge,
} from "@/lib/webbuilder/challenge";
import type { WebDoc } from "@/lib/webbuilder/types";

interface Props {
  open: boolean;
  onClose: () => void;
  doc: WebDoc;
  onNotice: (message: string) => void;
}

export default function ChallengeModal({ open, onClose, doc, onNotice }: Props) {
  const [challenge, setChallenge] = useState<WebChallenge>(() => makeChallenge(doc));
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) setChallenge(makeChallenge(doc));
    // A fresh task every time the teacher opens the panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setBusy(true);
    setLink("");
    challengeUrl(doc, window.location.origin, challenge)
      .then((url) => {
        if (alive) setLink(url);
      })
      .catch(() => {
        if (alive) setLink("");
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, [open, doc, challenge]);

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      onNotice("Challenge link copied. Share it with your class.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotice("Select the link and copy it with Ctrl or Cmd + C.");
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Classroom challenge" wide>
      <div className="wb-challenge" data-testid="challenge-modal">
        <p className="wb-hint">
          Turn this page into a no-sign-in task. The link carries the starting page and the rubric;
          learners get their own private copy and printable proof.
        </p>

        <label className="wb-field">
          <span className="wb-field-label">Challenge title</span>
          <input
            className="input"
            value={challenge.title}
            maxLength={80}
            onChange={(event) =>
              setChallenge((current) => ({ ...current, title: event.target.value }))
            }
          />
        </label>

        {busy ? (
          <p className="wb-hint">Packing the challenge into a link…</p>
        ) : link ? (
          <>
            <label className="wb-field">
              <span className="wb-field-label">Share this link or QR code</span>
              <input className="input" readOnly value={link} onFocus={(event) => event.target.select()} />
            </label>
            <div className="wb-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void copy()}>
                {copied ? "Copied" : "Copy link"}
              </button>
              <a className="btn btn-ghost btn-sm" href={link} target="_blank" rel="noreferrer">
                Open task sheet
              </a>
            </div>
            <div className="wb-share-qr">
              <QrCode value={link} label="QR code for this classroom challenge" />
              <p className="wb-field-hint">
                Print the task sheet or point a camera at the code. Nothing is stored on a server.
              </p>
            </div>
          </>
        ) : (
          <p className="wb-field-hint">
            This page is too big for a link. Save it as a .blissweb file and share the file instead.
          </p>
        )}
      </div>
    </Modal>
  );
}
