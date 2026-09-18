"use client";

import { isFirebaseConfigured, getDb, getFirebase } from "./firebase";
import { validatePublishedGame, sanitizeText } from "./security";
import { TEMPLATES } from "./templates";
import { generateCode } from "./codegen";
import type { PublishedGame, ProjectDoc } from "./types";

const LOCAL_KEY = "bliss.gallery";
const DEMO_TOMBSTONE_KEY = "bliss.demoGames.removed";

/** Demo games shipped so the gallery never looks empty to first-time visitors. */
export const DEMO_AUTHOR = "BlissPlay Team";
const DEMO_TEMPLATE_IDS = ["platformer", "collector", "falling-stars", "popper", "dungeon"];

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

export interface PublishOptions {
  /** Marks the entry as an official BlissPlay demo game. */
  isSystemDemo?: boolean;
  /** Which template this game originated from (TemplateMeta.id). */
  templateOrigin?: string;
  /** Override the published title (defaults to the project name). */
  title?: string;
  /** Override the one-line description. */
  description?: string;
  /** Skip the cloud write entirely (used for per-browser demo seeding). */
  localOnly?: boolean;
}

export interface PublishResult {
  id: string;
  /** True when the game reached the shared Firestore gallery (visible to everyone). */
  shared: boolean;
  /** Why a cloud share did not happen, when `shared` is false. */
  reason?: "not-signed-in" | "offline" | "cloud-error";
  cloudError?: string;
}

/**
 * Resolve the signed-in account uid, or null when not in a cloud session.
 * Reads the auth STORE (the single source of truth set by init/signIn/signUp),
 * not the raw Firebase SDK — a fresh getAuth() can resolve to a different module
 * instance than the one that signed in (dev/HMR bundles), reading currentUser as
 * null. Dynamically imported so there is no static import cycle (auth → admin → gallery).
 */
async function currentUid(): Promise<string | null> {
  if (!isFirebaseConfigured) return null;
  const { useAuth } = await import("@/stores/auth");
  const { user, mode } = useAuth.getState();
  if (mode !== "firebase" || !user) return null;
  return user.uid;
}

export async function publishGame(doc: ProjectDoc, authorName: string, opts: PublishOptions = {}): Promise<PublishResult> {
  const uid = opts.localOnly ? null : await currentUid();

  // Deep-clone so the stored doc can't alias live editor state, and so we can
  // rewrite ownership for the cloud copy without touching the caller's doc.
  const project: ProjectDoc = JSON.parse(JSON.stringify(doc));
  const ownerId = uid ?? doc.project.ownerId;
  if (uid) project.project.ownerId = uid;

  const game: PublishedGame = {
    id: `pub_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    title: sanitizeText(opts.title ?? doc.project.name, 120),
    description: sanitizeText(opts.description ?? `${doc.objects.length} objects · built with BlissPlay Studio`, 200),
    authorId: ownerId,
    ownerId,
    authorName: sanitizeText(authorName, 80),
    templateOrigin: opts.templateOrigin ?? "",
    objectCount: Math.min(doc.objects.length, 200),
    publishedAt: Date.now(),
    playCount: 0,
    likes: 0,
    doc: project,
    visibility: "public",
    isSystemDemo: opts.isSystemDemo ?? false,
  };

  // Validate before persisting
  const validationError = validatePublishedGame(game as unknown as Record<string, unknown>);
  if (validationError) throw new Error(`Publish failed: ${validationError}`);

  // Local mirror always lands first so publishing works offline.
  const local = safeParse<PublishedGame[]>(localStorage.getItem(LOCAL_KEY), []);
  local.unshift(game);
  localStorage.setItem(LOCAL_KEY, JSON.stringify(local.slice(0, 100)));

  // Cloud share: only when Firestore is actually reachable. The gallery create
  // rule requires `ownerId == request.auth.uid`, so an unauthenticated write is
  // impossible — report it instead of failing silently like before.
  if (opts.localOnly || !isFirebaseConfigured) {
    return { id: game.id, shared: false, reason: "offline" };
  }
  const db = await getDb();
  if (!db) return { id: game.id, shared: false, reason: "offline" };
  if (!uid) return { id: game.id, shared: false, reason: "not-signed-in" };
  try {
    const { doc: fsDoc, setDoc } = await import("firebase/firestore");
    await setDoc(fsDoc(db, "gallery", game.id), game);
    return { id: game.id, shared: true };
  } catch (e) {
    return { id: game.id, shared: false, reason: "cloud-error", cloudError: e instanceof Error ? e.message : String(e) };
  }
}

// ── official demo games ──────────────────────────────────────
// The gallery is seeded with 5 real demo games (one per milestone template,
// except Blank Canvas) so first-time visitors see playable content. Each demo
// is built through the template's real build() path, verified with codegen,
// and published through publishGame() — the same pipeline user games use.
// Idempotent: existing demo entries are detected before publishing, and the
// whole set can be purged (and locked out) by admins via removeAllDemoGames().

/** Existing demo titles across local + cloud stores (for idempotency). */
async function existingDemoTitles(): Promise<Record<string, true>> {
  const titles: Record<string, true> = {};
  for (const g of safeParse<PublishedGame[]>(localStorage.getItem(LOCAL_KEY), [])) {
    if (g.isSystemDemo) titles[g.title] = true;
  }
  if (isFirebaseConfigured) {
    try {
      const db = await getDb();
      if (db) {
        const { collection, getDocs, query, limit } = await import("firebase/firestore");
        const snap = await getDocs(query(collection(db, "gallery"), limit(50)));
        snap.docs.forEach((d) => {
          const g = d.data() as PublishedGame;
          if (g.isSystemDemo) titles[g.title] = true;
        });
      }
    } catch {}
  }
  return titles;
}

/**
 * Publish the 5 official demo games if they are missing. Safe to call on every
 * gallery read — it no-ops once the demos exist or after an admin purge.
 * Returns the ids of freshly seeded games.
 */
export async function ensureDemoGames(): Promise<string[]> {
  const fresh: string[] = [];
  if (typeof window === "undefined") return fresh;
  if (localStorage.getItem(DEMO_TOMBSTONE_KEY) === "1") return fresh; // admin purged them
  const existing = await existingDemoTitles();
  for (const t of TEMPLATES) {
    if (!DEMO_TEMPLATE_IDS.includes(t.id)) continue; // no Blank Canvas demo
    if (existing[t.name]) continue;
    const doc: ProjectDoc = t.build();
    doc.project.name = t.name;
    const bundle = generateCode(doc); // throw if a template can't compile → never publish a broken demo
    if (!bundle.html || !bundle.css || !bundle.js) throw new Error(`Demo "${t.name}" failed code generation`);
    const { id } = await publishGame(doc, DEMO_AUTHOR, {
      isSystemDemo: true,
      templateOrigin: t.id,
      title: t.name,
      description: t.desc,
      localOnly: true, // demos ship per-browser; never spam the shared gallery
    });
    fresh.push(id);
    existing[t.name] = true;
  }
  return fresh;
}

/**
 * One-click admin purge of every demo game (local + cloud), then marks the
 * set as removed so it never auto-seeds again. Returns how many were removed.
 */
export async function removeAllDemoGames(): Promise<number> {
  const local = safeParse<PublishedGame[]>(localStorage.getItem(LOCAL_KEY), []);
  const demos = local.filter((g) => g.isSystemDemo);
  const kept = local.filter((g) => !g.isSystemDemo);
  localStorage.setItem(LOCAL_KEY, JSON.stringify(kept));
  localStorage.setItem(DEMO_TOMBSTONE_KEY, "1");
  if (isFirebaseConfigured) {
    for (const g of demos) {
      try {
        const db = await getDb();
        if (db) {
          const { doc: fsDoc, deleteDoc } = await import("firebase/firestore");
          await deleteDoc(fsDoc(db, "gallery", g.id)).catch(() => {});
        }
      } catch {}
    }
  }
  return demos.length;
}

/** Permanently stop auto-seeding demo games in this browser (admin purge). */
export function markDemoGamesPurged(): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(DEMO_TOMBSTONE_KEY, "1");
}

export async function listPublishedGames(): Promise<PublishedGame[]> {
  await ensureDemoGames();
  const local = safeParse<PublishedGame[]>(localStorage.getItem(LOCAL_KEY), []).slice(0, 50);
  if (isFirebaseConfigured) {
    try {
      const db = await getDb();
      if (db) {
        const { collection, getDocs, orderBy, query, limit } = await import("firebase/firestore");
        const snap = await getDocs(query(collection(db, "gallery"), orderBy("publishedAt", "desc"), limit(50)));
        // Merge: cloud games (shared across browsers) + local mirror (this
        // browser's demos and any publishes made offline). Cloud wins on id.
        const byId = new Map<string, PublishedGame>();
        for (const g of local) byId.set(g.id, g);
        for (const d of snap.docs) byId.set(d.id, d.data() as PublishedGame);
        return [...byId.values()].sort((a, b) => b.publishedAt - a.publishedAt).slice(0, 50);
      }
    } catch {}
  }
  // offline / unconfigured → local mirror only
  return local;
}

export async function incrementPlays(gameId: string): Promise<void> {
  if (isFirebaseConfigured) {
    try {
      const db = await getDb();
      if (db) {
        const { doc: fsDoc, updateDoc, increment } = await import("firebase/firestore");
        await updateDoc(fsDoc(db, "gallery", gameId), { playCount: increment(1) });
      }
    } catch {}
  }
}

export async function likeGame(gameId: string): Promise<void> {
  if (isFirebaseConfigured) {
    try {
      const db = await getDb();
      if (db) {
        const { doc: fsDoc, updateDoc, increment } = await import("firebase/firestore");
        await updateDoc(fsDoc(db, "gallery", gameId), { likes: increment(1) });
      }
    } catch {}
  }
}
