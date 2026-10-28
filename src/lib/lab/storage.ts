// ─────────────────────────────────────────────────────────────
// Code Lab persistence.
//
// Stars and the current draft are always saved locally first so the
// lab keeps working offline. Signed-in cloud users get a best-effort
// mirror into `users/{uid}.lab.stars` (merge writes keep XP intact).
// ─────────────────────────────────────────────────────────────

import { getFirebase } from "@/lib/firebase";
import type { LabProject } from "./types";
import { sanitizeProject } from "./project";

const STARS_KEY = "bliss.lab.stars.v1";
const DRAFT_KEY = "bliss.lab.draft.v1";

/** challenge / task id → bit mask of earned stars (0–7). */
export type LabStars = Record<string, number>;

export function labUserScope(uid?: string | null): string {
  return uid && uid.trim() ? uid.trim() : "guest";
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function cleanStars(raw: unknown): LabStars {
  if (!raw || typeof raw !== "object") return {};
  const out: LabStars = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^[a-z0-9-]{1,60}$/i.test(id)) continue;
    const mask = typeof value === "number" ? Math.floor(value) : 0;
    if (mask > 0) out[id] = Math.min(7, Math.max(0, mask));
  }
  return out;
}

export function mergeStars(a: LabStars, b: LabStars): LabStars {
  const out: LabStars = { ...a };
  for (const [id, mask] of Object.entries(b)) {
    out[id] = Math.max(out[id] ?? 0, mask);
  }
  return out;
}

// ── local ────────────────────────────────────────────────────

export function readLocalStars(uid?: string | null): LabStars {
  const all = readJson<Record<string, unknown>>(STARS_KEY, {});
  return cleanStars(all[labUserScope(uid)]);
}

export function writeLocalStars(uid: string | null | undefined, stars: LabStars): void {
  if (typeof window === "undefined") return;
  try {
    const all = readJson<Record<string, unknown>>(STARS_KEY, {});
    all[labUserScope(uid)] = cleanStars(stars);
    window.localStorage.setItem(STARS_KEY, JSON.stringify(all));
  } catch {
    /* storage full — the in-memory store still works */
  }
}

export function readLocalDraft(uid?: string | null): LabProject | null {
  const all = readJson<Record<string, unknown>>(DRAFT_KEY, {});
  const raw = all[labUserScope(uid)];
  if (!raw) return null;
  return sanitizeProject(raw);
}

export function writeLocalDraft(
  uid: string | null | undefined,
  project: LabProject
): void {
  if (typeof window === "undefined") return;
  try {
    const all = readJson<Record<string, unknown>>(DRAFT_KEY, {});
    all[labUserScope(uid)] = project;
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(all));
  } catch {
    /* Large picture data URLs can exceed the quota; code still works. */
  }
}

export function clearLocalDraft(uid?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    const all = readJson<Record<string, unknown>>(DRAFT_KEY, {});
    delete all[labUserScope(uid)];
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

// ── cloud (best effort) ─────────────────────────────────────

export async function readCloudStars(uid: string): Promise<LabStars | null> {
  if (!uid) return null;
  try {
    const fb = await getFirebase();
    if (!fb) return null;
    const { doc, getDoc } = await import("firebase/firestore");
    const snap = await getDoc(doc(fb.db, "users", uid));
    if (!snap.exists()) return {};
    const data = snap.data() as { lab?: { stars?: unknown } };
    return cleanStars(data.lab?.stars);
  } catch {
    return null;
  }
}

export async function writeCloudStars(
  uid: string,
  stars: LabStars
): Promise<boolean> {
  if (!uid) return false;
  try {
    const fb = await getFirebase();
    if (!fb) return false;
    const { doc, setDoc } = await import("firebase/firestore");
    // A merge write keeps xp, role and every other field intact, which
    // the Firestore rules require (xp must stay an int and never drop).
    await setDoc(
      doc(fb.db, "users", uid),
      { lab: { stars: cleanStars(stars), updatedAt: Date.now() } },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}

export async function loadBestStars(uid?: string | null): Promise<LabStars> {
  const local = readLocalStars(uid);
  if (!uid) return local;
  // Never let a slow or offline Firestore read hold the challenge panel
  // hostage: fall back to local stars after a few seconds. The stars are
  // merged again on the next hydrate, so a late cloud answer is not lost.
  const cloud = await withTimeout(readCloudStars(uid), CLOUD_READ_TIMEOUT_MS, null);
  const merged = cloud ? mergeStars(local, cloud) : local;
  if (cloud && Object.keys(merged).length !== Object.keys(local).length) {
    writeLocalStars(uid, merged);
  }
  return merged;
}

const CLOUD_READ_TIMEOUT_MS = 5000;

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: T) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => finish(fallback), ms);
    promise.then(finish, () => finish(fallback));
  });
}
