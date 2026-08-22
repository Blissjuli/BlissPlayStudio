// ─────────────────────────────────────────────────────────────
// Project storage — local-first with optional cloud sync.
//
// • Every save writes to localStorage instantly (offline-safe,
//   zero cost). Cloud sync happens only when the user is signed
//   in AND Firebase is configured. Editor movements are never
//   written directly to Firestore — autosave debounces them.
// ─────────────────────────────────────────────────────────────

import { getDb, isFirebaseConfigured } from "./firebase";
import type { ProjectDoc } from "./types";

export interface ProjectIndexEntry {
  id: string;
  name: string;
  updatedAt: number;
  createdAt: number;
  objectCount: number;
}

const IDX_KEY = "bliss.projects.index";
const projKey = (id: string) => `bliss.project.${id}`;

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function listLocalProjects(): ProjectIndexEntry[] {
  if (typeof window === "undefined") return [];
  return safeParse<ProjectIndexEntry[]>(localStorage.getItem(IDX_KEY), []).sort(
    (a, b) => b.updatedAt - a.updatedAt
  );
}

export function loadLocalProject(id: string): ProjectDoc | null {
  if (typeof window === "undefined") return null;
  return safeParse<ProjectDoc | null>(localStorage.getItem(projKey(id)), null);
}

export function saveLocalProject(doc: ProjectDoc): void {
  if (typeof window === "undefined") return;
  const entry: ProjectIndexEntry = {
    id: doc.project.id,
    name: doc.project.name,
    updatedAt: Date.now(),
    createdAt: doc.project.createdAt,
    objectCount: doc.objects.length,
  };
  localStorage.setItem(projKey(doc.project.id), JSON.stringify(doc));
  const idx = listLocalProjects().filter((p) => p.id !== doc.project.id);
  idx.unshift(entry);
  // keep index bounded (last 60 projects)
  localStorage.setItem(IDX_KEY, JSON.stringify(idx.slice(0, 60)));
}

export function deleteLocalProject(id: string): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(projKey(id));
  localStorage.setItem(
    IDX_KEY,
    JSON.stringify(listLocalProjects().filter((p) => p.id !== id))
  );
  deleteRemoteProject(id).catch(() => {});
}

// ── version history (local ring buffer per project) ──────────

export interface VersionSnapshot {
  at: number;
  label: string;
  doc: ProjectDoc;
}

const versionsKey = (id: string) => `bliss.versions.${id}`;

export function listVersions(id: string): VersionSnapshot[] {
  if (typeof window === "undefined") return [];
  return safeParse<VersionSnapshot[]>(localStorage.getItem(versionsKey(id)), []);
}

export function pushVersion(id: string, label: string, doc: ProjectDoc): void {
  if (typeof window === "undefined") return;
  const all = listVersions(id);
  all.unshift({ at: Date.now(), label, doc: JSON.parse(JSON.stringify(doc)) });
  localStorage.setItem(versionsKey(id), JSON.stringify(all.slice(0, 20)));
}

// ── cloud sync (only when signed in + firebase configured) ───

export async function syncProjectToCloud(doc: ProjectDoc, ownerId: string): Promise<void> {
  if (!isFirebaseConfigured) return;
  const db = await getDb();
  if (!db) return;
  const { doc: fsDoc, setDoc } = await import("firebase/firestore");
  const clean: ProjectDoc = { ...doc, project: { ...doc.project, ownerId } };
  await setDoc(fsDoc(db, "projects", doc.project.id), clean);
}

export async function deleteRemoteProject(id: string): Promise<void> {
  if (!isFirebaseConfigured) return;
  const db = await getDb();
  if (!db) return;
  const { doc: fsDoc, deleteDoc } = await import("firebase/firestore");
  await deleteDoc(fsDoc(db, "projects", id)).catch(() => {});
}
