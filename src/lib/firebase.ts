// ─────────────────────────────────────────────────────────────
// Firebase bootstrap.
//
// BlissPlay is free-first: if no Firebase env vars are present,
// everything runs in OFFLINE MODE backed by browser storage.
// When env vars exist, the SDKs are loaded lazily (dynamic
// import) so offline users never download Firebase code.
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

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

/* eslint-disable @typescript-eslint/no-explicit-any */
let appPromise: Promise<any> | null = null;
let db: any = null;
let storage: any = null;

export async function getFirebase(): Promise<{ app: any; db: any; storage: any } | null> {
  if (!isFirebaseConfigured) return null;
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
