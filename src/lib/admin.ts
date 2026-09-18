"use client";

// ─────────────────────────────────────────────────────────────
// Admin utilities.
//
// Anyone who enters the correct admin code (NEXT_PUBLIC_ADMIN_CODE)
// during signup or later in Settings becomes an admin.
// Admin status is stored in the Firestore user doc and in the
// auth store. The admin panel at /bliss checks this.
//
// Local-first: like the rest of the app, the panel reads Firestore
// when reachable and falls back to the browser's local mirror
// (bliss.localusers / bliss.gallery) when offline — so the panel
// is usable with exactly the same data the client app would have.
// ─────────────────────────────────────────────────────────────

import { isFirebaseConfigured, getDb } from "./firebase";
import { ensureDemoGames } from "./gallery";
import type { PublishedGame } from "./types";

const ADMIN_CODE = process.env.NEXT_PUBLIC_ADMIN_CODE ?? "";

const LOCAL_USERS_KEY = "bliss.localusers";
const LOCAL_GALLERY_KEY = "bliss.gallery";
const ADMIN_LOG_KEY = "bliss.admin.log";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

/** Check if a code matches the configured admin code. */
export function validateAdminCode(code: string): boolean {
  if (!ADMIN_CODE) return false;
  return code.trim() === ADMIN_CODE;
}

/** Check if admin code is configured at all. */
export function hasAdminCode(): boolean {
  return ADMIN_CODE.length > 0;
}

/** Promote a user to admin in Firestore. */
export async function promoteToAdmin(uid: string): Promise<void> {
  if (!isFirebaseConfigured) return;
  const db = await getDb();
  if (!db) return;
  const { doc: fsDoc, updateDoc } = await import("firebase/firestore");
  await updateDoc(fsDoc(db, "users", uid), { role: "admin" });
}

export interface AdminUserInfo {
  uid: string;
  email: string;
  displayName: string;
  xp: number;
  role: string;
  createdAt: number;
  /** Number of lessons the user completed (from their user doc). */
  lessonsDone: number;
}

interface LocalUserRecord {
  uid: string;
  email: string;
  displayName: string;
  salt: string;
  hash: string;
  createdAt: number;
  profile: { role?: string; isChild?: boolean; guardianEmail?: string };
}

function localUsers(): AdminUserInfo[] {
  if (typeof window === "undefined") return [];
  const all = safeParse<Record<string, LocalUserRecord>>(localStorage.getItem(LOCAL_USERS_KEY), {});
  return Object.values(all).map((r) => ({
    uid: r.uid,
    email: r.email ?? "",
    displayName: r.displayName ?? "",
    xp: 0,
    role: r.profile?.role ?? "user",
    createdAt: r.createdAt ?? 0,
    lessonsDone: 0,
  }));
}

export async function listAllUsers(): Promise<AdminUserInfo[]> {
  if (!isFirebaseConfigured) return localUsers();
  try {
    const db = await getDb();
    if (!db) return localUsers();
    const { collection, getDocs, query, limit: fbLimit } = await import("firebase/firestore");
    const snap = await getDocs(query(collection(db, "users"), fbLimit(200)));
    if (snap.empty) return localUsers();
    return snap.docs.map((d) => {
      const data: Record<string, unknown> = d.data() as Record<string, unknown>;
      return {
        uid: d.id,
        email: (data.email as string) ?? "",
        displayName: (data.displayName as string) ?? "",
        xp: (data.xp as number) ?? 0,
        role: (data.role as string) ?? "user",
        createdAt: (data.createdAt as number) ?? 0,
        lessonsDone: Array.isArray(data.lessonsDone) ? (data.lessonsDone as unknown[]).length : 0,
      };
    });
  } catch {
    return localUsers();
  }
}

export async function listAllGames(): Promise<PublishedGame[]> {
  // Seeding is idempotent — the admin games view always shows the 5 demos
  // (unless an admin purged them) on top of real user publishes.
  await ensureDemoGames();
  if (!isFirebaseConfigured) return listLocalGames();
  try {
    const db = await getDb();
    if (!db) return listLocalGames();
    const { collection, getDocs, query, orderBy, limit: fbLimit } = await import("firebase/firestore");
    const snap = await getDocs(query(collection(db, "gallery"), orderBy("publishedAt", "desc"), fbLimit(200)));
    // Merge shared cloud games with this browser's mirror (demos / offline
    // publishes) so the admin view reflects both. Cloud wins on id clashes.
    const byId = new Map<string, PublishedGame>();
    for (const g of listLocalGames()) byId.set(g.id, g);
    for (const d of snap.docs) byId.set(d.id, d.data() as PublishedGame);
    return [...byId.values()].sort((a, b) => b.publishedAt - a.publishedAt).slice(0, 200);
  } catch {
    return listLocalGames();
  }
}

function listLocalGames(): PublishedGame[] {
  if (typeof window === "undefined") return [];
  return safeParse<PublishedGame[]>(localStorage.getItem(LOCAL_GALLERY_KEY), []).slice(0, 100);
}

/** Delete a published game (local mirror + best-effort cloud). Manual moderation. */
export async function deletePublishedGame(gameId: string): Promise<void> {
  if (typeof window !== "undefined") {
    const local = safeParse<PublishedGame[]>(localStorage.getItem(LOCAL_GALLERY_KEY), []);
    localStorage.setItem(LOCAL_GALLERY_KEY, JSON.stringify(local.filter((g) => g.id !== gameId)));
  }
  if (!isFirebaseConfigured) return;
  const db = await getDb();
  if (!db) return;
  const { doc: fsDoc, deleteDoc } = await import("firebase/firestore");
  await deleteDoc(fsDoc(db, "gallery", gameId));
}

/**
 * Change a user's role (user ↔ teacher ↔ admin) from the admin panel.
 * Works for the signed-in user's own doc under the existing Firestore rules
 * and for any user once the admin-doc rule is deployed. Offline/local accounts
 * are updated in the browser store only. Throws if the write is rejected.
 */
export async function updateUserRole(uid: string, role: string): Promise<void> {
  if (isFirebaseConfigured) {
    const db = await getDb();
    if (db) {
      const { doc: fsDoc, updateDoc } = await import("firebase/firestore");
      await updateDoc(fsDoc(db, "users", uid), { role });
    }
  }
  // keep local mirror in sync (offline accounts + offline replica of cloud users)
  if (typeof window !== "undefined") {
    const all = safeParse<Record<string, LocalUserRecord>>(localStorage.getItem(LOCAL_USERS_KEY), {});
    const rec = Object.values(all).find((u) => u.uid === uid);
    if (rec) {
      rec.profile = { ...rec.profile, role };
      localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(all));
    }
  }
}

// ── admin action log (read-only provenance for moderation) ────
// Stored in the browser (the /admin Firestore collection is client-denied);
// surfaces who removed/updated what and when in the panel.
export interface AdminLogEntry {
  id: string;
  actorEmail: string;
  action: string;
  detail: string;
  at: number;
}

export function logAdminAction(actorEmail: string, action: string, detail: string): void {
  if (typeof window === "undefined") return;
  const log = safeParse<AdminLogEntry[]>(localStorage.getItem(ADMIN_LOG_KEY), []);
  log.unshift({ id: `log_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, actorEmail, action, detail, at: Date.now() });
  localStorage.setItem(ADMIN_LOG_KEY, JSON.stringify(log.slice(0, 50)));
}

export function listAdminLog(): AdminLogEntry[] {
  if (typeof window === "undefined") return [];
  return safeParse<AdminLogEntry[]>(localStorage.getItem(ADMIN_LOG_KEY), []);
}