// Classroom challenges without a server. The task, rubric and starting page
// are packed into the URL hash; progress and proof stay in the learner's
// browser. Teachers can share a link or QR code and collect a printed proof.

import { uid } from "@/lib/id";
import type { AuditResult } from "./audit";
import { encodeShare, readSharePayload } from "./share";
import type { WebChallenge, WebDoc } from "./types";

export type { WebChallenge } from "./types";

export const CHALLENGE_PREFIX = "c=";

export function makeChallenge(doc: WebDoc, title?: string): WebChallenge {
  return {
    id: `${doc.id}-${Date.now().toString(36)}`,
    title: (title || `Fix the ${doc.name} page`).slice(0, 80),
    goal: "Make the page pass every Page Doctor check, then print your proof.",
    source: doc.name,
  };
}

/** A share-style URL that carries the challenge and its starting document. */
export async function challengeUrl(
  doc: WebDoc,
  origin?: string,
  challenge = makeChallenge(doc)
): Promise<string> {
  const base = origin ?? (typeof window === "undefined" ? "" : window.location.origin);
  const payload = await encodeShare({ ...doc, challenge });
  return `${base}/challenge#${CHALLENGE_PREFIX}${payload}`;
}

export function readChallengePayload(hash: string): string {
  const raw = readSharePayload(hash);
  return raw.startsWith(CHALLENGE_PREFIX) ? raw.slice(CHALLENGE_PREFIX.length) : raw;
}

/** Turn a decoded challenge page into a fresh, editable local project. */
export function startChallengeDoc(source: WebDoc): WebDoc {
  const challenge = source.challenge ?? {
    id: uid("task"),
    title: `Fix the ${source.name} page`,
    goal: "Make the page pass every Page Doctor check, then print your proof.",
    source: source.name,
  };
  return {
    ...source,
    id: uid("web"),
    name: `${challenge.title} — my work`,
    ownerId: "local",
    status: "draft",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    challenge,
    remixOf: source.remixOf || source.name,
  };
}

export interface ChallengeStep {
  id: string;
  label: string;
  hint: string;
  passed: boolean;
}

/** Rubric checks are computed from the real document and Doctor report. */
export function challengeSteps(doc: WebDoc, report: AuditResult): ChallengeStep[] {
  const has = (kind: string) => report.issues.some((issue) => issue.kind === kind);
  const h1s: number = doc.nodes.reduce(
    (total, node) => total + (node.type === "heading" && node.level === 1 ? 1 : 0),
    0
  );
  return [
    {
      id: "h1",
      label: "One clear H1 title",
      hint: "Page Doctor checks this for you.",
      passed: h1s === 1 && !has("no-h1") && !has("multiple-h1"),
    },
    {
      id: "alt",
      label: "Every picture has alt text",
      hint: "Describe the picture, or say it is decorative.",
      passed: !has("image-alt"),
    },
    {
      id: "labels",
      label: "Every field has a real label",
      hint: "Placeholders are not labels.",
      passed: !has("field-label"),
    },
    {
      id: "buttons",
      label: "Every button has a name",
      hint: "Say what the button does.",
      passed: !has("empty-button"),
    },
    {
      id: "doctor",
      label: "Page Doctor score is 100",
      hint: "Fix every issue in the Doctor panel.",
      passed: report.score === 100,
    },
  ];
}
