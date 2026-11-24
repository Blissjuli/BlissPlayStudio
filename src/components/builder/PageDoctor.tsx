"use client";

import { useMemo, useState } from "react";
import Modal from "@/components/ui/Modal";
import ReadAloudButton from "@/components/ui/ReadAloudButton";
import { auditDoc, fixIssue, type AuditIssue } from "@/lib/webbuilder/audit";
import { useWebBuilder } from "@/lib/webbuilder/store";

interface Props {
  open: boolean;
  onClose: () => void;
}

const SEVERITY_LABEL = { high: "Important", medium: "Should fix", low: "Polish" } as const;

export default function PageDoctor({ open, onClose }: Props) {
  const doc = useWebBuilder((state) => state.doc);
  const replaceNodes = useWebBuilder((state) => state.replaceNodes);
  const rename = useWebBuilder((state) => state.rename);
  const select = useWebBuilder((state) => state.select);

  const report = useMemo(() => (doc ? auditDoc(doc) : null), [doc]);
  const [before, setBefore] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  if (!doc || !report) return null;

  const fix = (issue: AuditIssue) => {
    const result = fixIssue(doc, issue);
    if (!result) return;
    setBefore(report.score);
    if (result.name) rename(result.name);
    if (result.nodes !== doc.nodes) replaceNodes(result.nodes);
    if (result.selectId) select(result.selectId);
    setMessage(result.message);
  };

  const allClear = report.issues.length === 0;

  return (
    <Modal open={open} onClose={onClose} title="Page Doctor" wide>
      <div className="wb-doctor" data-testid="page-doctor">
        <div className="wb-doctor-score">
          <div className="wb-doctor-score-top">
            <div>
              <p className="label">Page health</p>
              <p className="wb-doctor-number" aria-live="polite" data-testid="doctor-score">
                {report.score}
                <span>/100</span>
              </p>
            </div>
            <span className={`wb-doctor-rating${allClear ? " is-clear" : ""}`}>
              {allClear ? "All clear" : report.score >= 90 ? "Almost there" : report.score >= 70 ? "Getting there" : "Needs a check"}
            </span>
          </div>
          <div
            className="wb-doctor-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={report.score}
            aria-label="Page health score"
          >
            <span className="wb-doctor-fill" style={{ width: `${report.score}%` }} />
          </div>
          {before !== null && before !== report.score && (
            <p className="wb-doctor-jump" role="status">
              Score {before} → {report.score}. {message}
            </p>
          )}
        </div>

        {allClear ? (
          <div className="wb-doctor-clear">
            <span aria-hidden="true">✓</span>
            <div>
              <h4>Everything checks out</h4>
              <p>Your page has a title, described images, named fields and clear buttons.</p>
            </div>
          </div>
        ) : (
          <ul className="wb-doctor-list">
            {report.issues.map((issue) => (
              <li key={issue.id} className={`wb-doctor-issue is-${issue.severity}`} data-testid="doctor-issue">
                <div className="wb-doctor-issue-head">
                  <span className={`wb-doctor-dot is-${issue.severity}`} aria-hidden="true" />
                  <div>
                    <h4>{issue.title}</h4>
                    <p>{issue.detail}</p>
                  </div>
                  <span className="wb-doctor-severity">{SEVERITY_LABEL[issue.severity]}</span>
                </div>
                <div className="wb-doctor-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => fix(issue)}
                    data-testid="doctor-fix"
                  >
                    Fix it
                  </button>
                  <ReadAloudButton text={`${issue.title}. ${issue.detail}`} />
                  {issue.nodeId && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        select(issue.nodeId ?? null);
                        onClose();
                      }}
                    >
                      Show me
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        <p className="wb-field-hint">
          Page Doctor runs entirely in your browser. Fixes are normal edits — undo them with
          Ctrl/Cmd + Z.
        </p>
      </div>
    </Modal>
  );
}
