// ─────────────────────────────────────────────────────────────
// Firebase bootstrap.
//
// BlissPlay is free-first: if no Firebase env vars are present,
// everything runs in OFFLINE MODE backed by browser storage.
// When env vars exist, the SDKs are loaded lazily (dynamic
// import) so offline users never download Firebase code.
//
// BACKEND SEQUENCING (refer to this when touching cloud features):
//   1. Local-first — every write lands in localStorage instantly and
//      works offline (projects.ts, gallery.ts).
//   2. Firestore is FREE on the Spark plan and is the cloud tier we
//      use for cloud sync + the shared gallery. It requires nothing
//      beyond env config. It is safe to add Firestore-backed features.
//   3. Firebase STORAGE requires the paid Blaze plan — we must NEVER
//      depend on Storage for project assets. Thumbnails/previews are
//      generated client-side as SVG (dashboard/CinematicPreview) or
//      from the embedded ProjectDoc (PublishedGame.doc), never uploads.
//   4. getStorage() below is exposed for symmetry but has ZERO call
//      sites — keep it that way unless the billing constraint changes.
//
// Security note: only PUBLIC client config lives here. Real
// protection comes from Firestore/Storage security rules.
// ─────────────────────────────────────────────────────────────

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

// Cloud sync is opt-in. The hackathon demo and every local-first route must
// work with zero setup and zero console noise, so merely having public
// Firebase keys in the build does not turn cloud features on. Existing
// projects, gallery items and local accounts are untouched by this flag.
export const CLOUD_ENABLED = process.env.NEXT_PUBLIC_CLOUD_ENABLED === "1";

export const isFirebaseConfigured =
  CLOUD_ENABLED &&
  Boolean(
    firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
  );

// ─── backend reachability ─────────────────────────────────────────────
// Offline-first: when Firestore can't actually be reached (no network, or
// blocked/unreachable backend) we stay in pure offline mode instead of
// loading the Firebase SDK — loading it would block on a 10s backend
// timeout and spam the console with "could not reach Cloud Firestore
// backend" errors. Reachability is probed against the Firestore REST
// health endpoint with a short timeout and cached for the session.

let reachCache: boolean | null = null;
let reachProbe: Promise<boolean> | null = null;

function probeReachability(): Promise<boolean> {
  if (!isFirebaseConfigured || !firebaseConfig.projectId) return Promise.resolve(false);
  const controller = new AbortController();
  // 5s gives slow/dev-loaded machines enough headroom (measured ~1.5s here);
  // 2.5s was too tight and caused spurious "offline" fallbacks under load.
  const timer = setTimeout(() => controller.abort(), 5000);
  // `mode: "no-cors"` matters: Google's Firestore REST endpoint answers HEAD
  // with an opaque response for browser origins (no CORS headers), which is
  // exactly what we want to detect reachability WITHOUT tripping on CORS and
  // falsely reporting the backend as offline. The SDK itself talks over a
  // CORS-enabled transport, so once this light probe resolves we can load it.
  return fetch(`https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`, {
    method: "HEAD",
    mode: "no-cors",
    cache: "no-store",
    signal: controller.signal,
  })
    .then(() => true)
    .catch(() => false)
    .finally(() => clearTimeout(timer));
}

/**
 * Resolve whether the Firebase backend is reachable right now. Cached so
 * the network probe runs at most once per session.
 */
export function backendReachable(): Promise<boolean> {
  if (!isFirebaseConfigured) return Promise.resolve(false);
  if (reachCache !== null) return Promise.resolve(reachCache);
  if (!reachProbe) {
    reachProbe = probeReachability().then((ok) => {
      reachCache = ok;
      return ok;
    });
  }
  return reachProbe;
}

/** Sync best-guess: true when configured and (so far) known reachable. */
export function isBackendAvailable(): boolean {
  return isFirebaseConfigured && reachCache !== false;
}

/** Re-evaluate reachability now (e.g. on an `online` event after recovery). */
export function resetBackendReachability(): void {
  reachCache = null;
  reachProbe = null;
}

if (typeof window !== "undefined") {
  window.addEventListener("online", resetBackendReachability);
  window.addEventListener("offline", resetBackendReachability);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
let appPromise: Promise<any> | null = null;
let db: any = null;
let storage: any = null;

export async function getFirebase(): Promise<{ app: any; db: any; storage: any } | null> {
  const ok = await backendReachable();
  if (!ok) return null;
  if (!appPromise) {
    appPromise = (async () => {
      const { initializeApp, getApps, getApp } = await import("firebase/app");
      const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
      const { getFirestore } = await import("firebase/firestore");
      const { getStorage } = await import("firebase/storage");
      db = getFirestore(app);
      storage = getStorage(app);
      return { app, db, storage };
    })();
  }
  return appPromise;
}

export async function getDb(): Promise<any | null> {
  await getFirebase();
  return db;
}
