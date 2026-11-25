// Local badges and printable proof. Nothing is uploaded: certificates are
// derived from the document's real Page Doctor score and stored in this
// browser only.

import type { AuditResult } from "./webbuilder/audit";
import { DEFAULT_THEME, themeFor } from "./webbuilder/theme";
import { countNodes, type WebDoc } from "./webbuilder/types";

export interface Badge {
  id: string;
  name: string;
  icon: string;
  description: string;
  earned: boolean;
}

export function badgesFor(doc: WebDoc, report: AuditResult): Badge[] {
  const theme = themeFor(doc);
  const themed =
    theme.background !== DEFAULT_THEME.background ||
    theme.primary !== DEFAULT_THEME.primary ||
    theme.font !== DEFAULT_THEME.font;
  return [
    {
      id: "builder",
      name: "First Builder",
      icon: "🧱",
      description: "Added at least three blocks to a real page.",
      earned: countNodes(doc.nodes) >= 3,
    },
    {
      id: "doctor",
      name: "Page Doctor 100",
      icon: "🩺",
      description: "Every automatic accessibility check passes.",
      earned: report.score === 100,
    },
    {
      id: "designer",
      name: "Theme Designer",
      icon: "🎨",
      description: "Changed the page-wide theme from the default.",
      earned: themed,
    },
    {
      id: "remixer",
      name: "Remix Maker",
      icon: "♻️",
      description: "Built on someone else's shared page and kept the credit.",
      earned: Boolean(doc.remixOf),
    },
    {
      id: "challenge",
      name: "Challenge Pro",
      icon: "🏆",
      description: "Finished a classroom challenge with a perfect Doctor score.",
      earned: Boolean(doc.challenge) && report.score === 100,
    },
  ];
}

export interface Certificate {
  id: string;
  projectId: string;
  challengeId: string;
  project: string;
  challenge: string;
  learner: string;
  score: number;
  issuedAt: number;
}

const KEY = "blissplay:certificates";

export function listCertificates(): Certificate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Certificate[]) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

/**
 * Issue a certificate once per project + challenge. A perfect score is the
 * only gate, so the proof cannot be claimed for a broken page.
 */
export function issueCertificate(
  doc: WebDoc,
  report: AuditResult,
  learner = "Learner"
): Certificate | null {
  if (report.score !== 100 || typeof window === "undefined") return null;
  const challengeId = doc.challenge?.id ?? "";
  const existing = listCertificates().find(
    (item) => item.projectId === doc.id && item.challengeId === challengeId
  );
  if (existing) return existing;

  const certificate: Certificate = {
    id: `cert_${Date.now().toString(36)}`,
    projectId: doc.id,
    challengeId,
    project: doc.name,
    challenge: doc.challenge?.title ?? "Website builder badge",
    learner: (learner.trim() || "Learner").slice(0, 60),
    score: report.score,
    issuedAt: Date.now(),
  };
  try {
    window.localStorage.setItem(KEY, JSON.stringify([certificate, ...listCertificates()].slice(0, 20)));
  } catch {
    // Printing still works when storage is blocked.
  }
  return certificate;
}

export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
