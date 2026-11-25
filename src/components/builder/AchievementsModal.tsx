"use client";

import { useEffect, useMemo, useState } from "react";
import Modal from "@/components/ui/Modal";
import {
  badgesFor,
  formatDate,
  issueCertificate,
  listCertificates,
  type Certificate,
} from "@/lib/achievements";
import type { AuditResult } from "@/lib/webbuilder/audit";
import type { WebDoc } from "@/lib/webbuilder/types";

interface Props {
  open: boolean;
  onClose: () => void;
  doc: WebDoc;
  report: AuditResult;
  onNotice: (message: string) => void;
}

export default function AchievementsModal({ open, onClose, doc, report, onNotice }: Props) {
  const badges = useMemo(() => badgesFor(doc, report), [doc, report]);
  const [learner, setLearner] = useState("");
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const earned = badges.filter((badge) => badge.earned).length;

  useEffect(() => {
    if (!open) return;
    const existing = listCertificates().find(
      (item) => item.projectId === doc.id && item.challengeId === (doc.challenge?.id ?? "")
    );
    setCertificate(existing ?? null);
  }, [open, doc.id, doc.challenge?.id]);

  const printProof = () => {
    const issued = certificate ?? issueCertificate(doc, report, learner);
    if (!issued) {
      onNotice("Reach a Page Doctor score of 100 to unlock proof.");
      return;
    }
    setCertificate(issued);
    onNotice(`Certificate saved for ${issued.learner}. Opening the print dialog.`);
    window.setTimeout(() => window.print(), 120);
  };

  return (
    <Modal open={open} onClose={onClose} title="Badges & certificate" wide>
      <div className="wb-achievements" data-testid="achievements-modal">
        <div className="wb-achievement-top">
          <span className="wb-achievement-count" aria-live="polite">
            {earned} / {badges.length} earned
          </span>
          <p className="wb-field-hint">
            Badges are worked out from what is actually in your page. They stay on this device.
          </p>
        </div>

        <div className="wb-badges">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`wb-badge${badge.earned ? " is-earned" : ""}`}
              data-testid={`badge-${badge.id}`}
            >
              <span className="wb-badge-icon" aria-hidden="true">{badge.icon}</span>
              <strong>{badge.name}</strong>
              <small>{badge.description}</small>
              <span className="wb-badge-state">{badge.earned ? "Earned" : "Locked"}</span>
            </div>
          ))}
        </div>

        {report.score === 100 ? (
          <div className="wb-certificate-area">
            <h3>Your certificate is ready</h3>
            {certificate && (
              <div className="wb-certificate" id="printable-certificate">
                <p className="wb-certificate-kicker">BlissPlayStudio · Certificate of Achievement</p>
                <h4>{certificate.challenge}</h4>
                <p className="wb-certificate-awarded">Awarded to</p>
                <p className="wb-certificate-name">{certificate.learner}</p>
                <p className="wb-certificate-body">
                  For completing every Page Doctor check on <strong>{certificate.project}</strong>{" "}
                  with a score of <strong>{certificate.score}/100</strong>.
                </p>
                <p className="wb-certificate-date">{formatDate(certificate.issuedAt)}</p>
              </div>
            )}
            <div className="wb-certificate-actions no-print">
              {!certificate && (
                <label className="wb-field">
                  <span className="wb-field-label">Name to print</span>
                  <input
                    className="input"
                    value={learner}
                    maxLength={60}
                    placeholder="Your name"
                    onChange={(event) => setLearner(event.target.value)}
                  />
                </label>
              )}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={printProof}
                data-testid="print-certificate"
              >
                {certificate ? "Print proof again" : "Save & print proof"}
              </button>
            </div>
          </div>
        ) : (
          <div className="wb-certificate-locked">
            <span aria-hidden="true">🔒</span>
            <div>
              <h3>Certificate locked</h3>
              <p>
                Your Page Doctor score is {report.score}/100. Fix every issue to unlock a printable
                certificate that proves the page is accessible.
              </p>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
