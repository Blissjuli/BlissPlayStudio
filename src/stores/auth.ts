"use client";

// ─────────────────────────────────────────────────────────────
// Auth store — modular provider pattern.
//
// • FIREBASE MODE: email/password via Firebase Auth (more
//   providers can be added later behind the same interface).
// • OFFLINE MODE: when Firebase is not configured, accounts are
//   kept in this browser only (SHA-256 hashed passwords). This
//   exists so the whole product is testable without any backend.
// ─────────────────────────────────────────────────────────────

import { create } from "zustand";
import { getFirebase, isFirebaseConfigured } from "@/lib/firebase";

export interface BPUser {
  uid: string;
  email: string;
  displayName: string;
  role: "user" | "teacher" | "admin";
  isChild?: boolean;
  guardianEmail?: string;
}

export type AuthMode = "firebase" | "offline";

interface AuthState {
  user: BPUser | null;
  mode: AuthMode;
  ready: boolean;
  init: () => Promise<void>;
  signUp: (
    email: string,
    password: string,
    displayName: string,
    opts?: { isChild?: boolean; guardianEmail?: string }
  ) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

// ── offline helpers ──────────────────────────────────────────

const USERS_KEY = "bliss.localusers";
const SESSION_KEY = "bliss.localsession";

interface LocalRecord {
  uid: string;
  email: string;
  displayName: string;
  salt: string;
  hash: string;
  createdAt: number;
  profile: Omit<BPUser, "uid" | "email" | "displayName">;
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function readUsers(): Record<string, LocalRecord> {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) ?? "{}");
  } catch {
    return {};
  }
}
function writeUsers(u: Record<string, LocalRecord>): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(u));
}

function recordToUser(r: LocalRecord): BPUser {
  return {
    uid: r.uid,
    email: r.email,
    displayName: r.displayName,
    role: r.profile.role ?? "user",
    isChild: r.profile.isChild,
    guardianEmail: r.profile.guardianEmail,
  };
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  mode: isFirebaseConfigured ? "firebase" : "offline",
  ready: false,

  init: async () => {
    if (!isFirebaseConfigured) {
      if (typeof window !== "undefined") {
        const session = localStorage.getItem(SESSION_KEY);
        if (session) {
          const rec = readUsers()[session];
          if (rec) set({ user: recordToUser(rec), ready: true });
          else set({ ready: true });
        } else set({ ready: true });
      } else set({ ready: true });
      return;
    }
    const fb = await getFirebase();
    if (!fb) return set({ ready: true });
    const { getAuth, onAuthStateChanged } = await import("firebase/auth");
    const auth = getAuth(fb.app);
    onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) return set({ user: null, ready: true });
      set({
        user: {
          uid: fbUser.uid,
          email: fbUser.email ?? "",
          displayName: fbUser.displayName ?? fbUser.email?.split("@")[0] ?? "Creator",
          role: "user",
        },
        ready: true,
      });
      // ensure a user profile doc exists (progress, xp)
      try {
        const db = fb.db;
        const { doc: fsDoc, getDoc, setDoc } = await import("firebase/firestore");
        const ref = fsDoc(db, "users", fbUser.uid);
        const snap = await getDoc(ref);
        if (!snap.exists()) await setDoc(ref, { xp: 0, badges: [], lessonsDone: [], createdAt: Date.now() });
      } catch {
        /* offline — progress store falls back to local */
      }
    });
  },

  signUp: async (email, password, displayName, opts) => {
    if (!isFirebaseConfigured) {
      const users = readUsers();
      const key = email.toLowerCase();
      if (users[key]) throw new Error("An account with this email already exists in this browser.");
      if (password.length < 6) throw new Error("Password must be at least 6 characters.");
      const salt = Math.random().toString(36).slice(2);
      const hash = await sha256(salt + password);
      const rec: LocalRecord = {
        uid: `u_${salt}${Date.now().toString(36)}`,
        email: key,
        displayName,
        salt,
        hash,
        createdAt: Date.now(),
        profile: {
          role: "user",
          isChild: opts?.isChild ?? false,
          guardianEmail: opts?.guardianEmail,
        },
      };
      users[key] = rec;
      writeUsers(users);
      localStorage.setItem(SESSION_KEY, key);
      set({ user: recordToUser(rec) });
      return;
    }
    const fb = await getFirebase();
    if (!fb) throw new Error("Backend unavailable");
    const { getAuth, createUserWithEmailAndPassword, updateProfile } = await import("firebase/auth");
    const cred = await createUserWithEmailAndPassword(getAuth(fb.app), email, password);
    await updateProfile(cred.user, { displayName });
    set({
      user: {
        uid: cred.user.uid,
        email,
        displayName,
        role: "user",
        isChild: opts?.isChild,
        guardianEmail: opts?.guardianEmail,
      },
    });
  },

  signIn: async (email, password) => {
    if (!isFirebaseConfigured) {
      const users = readUsers();
      const key = email.toLowerCase();
      const rec = users[key];
      if (!rec) throw new Error("No account found for this email in this browser.");
      const hash = await sha256(rec.salt + password);
      if (hash !== rec.hash) throw new Error("Incorrect password. Try again.");
      localStorage.setItem(SESSION_KEY, key);
      set({ user: recordToUser(rec) });
      return;
    }
    const fb = await getFirebase();
    if (!fb) throw new Error("Backend unavailable");
    const { getAuth, signInWithEmailAndPassword } = await import("firebase/auth");
    const cred = await signInWithEmailAndPassword(getAuth(fb.app), email, password);
    set({
      user: {
        uid: cred.user.uid,
        email,
        displayName: cred.user.displayName ?? email.split("@")[0],
        role: "user",
      },
    });
  },

  signOut: async () => {
    if (!isFirebaseConfigured) {
      localStorage.removeItem(SESSION_KEY);
      set({ user: null });
      return;
    }
    const fb = await getFirebase();
    if (!fb) return;
    const { getAuth, signOut: so } = await import("firebase/auth");
    await so(getAuth(fb.app)).catch(() => {});
    set({ user: null });
  },
}));

/** Password reset — real email flow on Firebase, guided hint offline. */
export async function requestPasswordReset(email: string): Promise<string> {
  if (isFirebaseConfigured) {
    const fb = await getFirebase();
    const { getAuth, sendPasswordResetEmail } = await import("firebase/auth");
    if (fb) {
      await sendPasswordResetEmail(getAuth(fb.app), email);
      return "Reset link sent — check your inbox.";
    }
  }
  return email
    ? "Offline mode: reset emails need cloud setup. Ask an adult to help you clear this browser's BlissPlay data to start fresh."
    : "Enter your email first.";
}
