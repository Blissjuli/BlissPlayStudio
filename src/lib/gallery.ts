"use client";

import { isFirebaseConfigured, getDb } from "./firebase";
import type { PublishedGame, ProjectDoc } from "./types";

const LOCAL_KEY = "bliss.gallery";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

export async function publishGame(doc: ProjectDoc, authorName: string): Promise<string> {
  const game: PublishedGame = {
    id: `pub_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    title: doc.project.name,
    description: `${doc.objects.length} objects · built with BlissPlay Studio`,
    authorId: doc.project.ownerId,
    authorName,
    templateOrigin: "",
    objectCount: doc.objects.length,
    publishedAt: Date.now(),
    playCount: 0,
    likes: 0,
    doc: JSON.parse(JSON.stringify(doc)),
  };

  // local mirror
  const local = safeParse<PublishedGame[]>(localStorage.getItem(LOCAL_KEY), []);
  local.unshift(game);
  localStorage.setItem(LOCAL_KEY, JSON.stringify(local.slice(0, 100)));

  // cloud (best-effort)
  if (isFirebaseConfigured) {
    try {
      const db = await getDb();
      if (db) {
        const { doc: fsDoc, setDoc } = await import("firebase/firestore");
        await setDoc(fsDoc(db, "gallery", game.id), game);
      }
    } catch {}
  }

  return game.id;
}

export async function listPublishedGames(): Promise<PublishedGame[]> {
  if (isFirebaseConfigured) {
    try {
      const db = await getDb();
      if (db) {
        const { collection, getDocs, orderBy, query, limit } = await import("firebase/firestore");
        const snap = await getDocs(query(collection(db, "gallery"), orderBy("publishedAt", "desc"), limit(50)));
        if (!snap.empty) return snap.docs.map((d) => d.data() as PublishedGame);
      }
    } catch {}
  }
  // fallback to local
  return safeParse<PublishedGame[]>(localStorage.getItem(LOCAL_KEY), []).slice(0, 50);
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
