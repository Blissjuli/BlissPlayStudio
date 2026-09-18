"use client";

// ─────────────────────────────────────────────────────────────
// Auth store — modular provider pattern.
//
// • FIREBASE MODE: email/password via Firebase Auth.
// • OFFLINE MODE: accounts in browser localStorage.
//
// Admin access: anyone who enters the correct admin code
// (NEXT_PUBLIC_ADMIN_CODE env var) becomes an admin. Admin
// status is stored in the Firestore user doc and in the
// auth store's `isAdmin` flag.
// ─────────────────────────────────────────────────────────────

import { create } from "zustand";
import { getFirebase, isBackendAvailable, backendReachable, resetBackendReachability, firebaseConfig } from "@/lib/firebase";
import { validateAdminCode, promoteToAdmin, hasAdminCode } from "@/lib/admin";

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
  isAdmin: boolean;
  init: () => Promise<void>;
  signUp: (
    email: string,
    password: string,
    displayName: string,
    opts?: { isChild?: boolean; guardianEmail?: string; adminCode?: string }
  ) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  claimAdmin: (code: string) => Promise<boolean>;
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

/**
 * Resolve whether the Firebase backend is available RIGHT NOW.
 * `isBackendAvailable()` is optimistic (true while unknown), which is fine for
 * UI hints but wrong for auth: an optimistic sign-in would hit `getFirebase()`,
 * fail its own probe, and surface "Backend unavailable". Here we always demand a
 * real probe decision, retrying once in case the first probe timed out under
 * load (slow dev machine, busy CPU, flaky first hit) — that single timed-out
 * probe used to silently lock the whole session into offline mode.
 */
async function backendAvailable(): Promise<boolean> {
  if (await backendReachable()) return true;
  resetBackendReachability();
  return await backendReachable();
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

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  mode: isBackendAvailable() ? "firebase" : "offline",
  ready: false,
  isAdmin: false,

  init: async () => {
    const reachable = await backendAvailable();
    set({ mode: reachable ? "firebase" : "offline" });
    if (!reachable) {
      if (typeof window !== "undefined") {
        const session = localStorage.getItem(SESSION_KEY);
        if (session) {
          const rec = readUsers()[session];
          if (rec) {
            const u = recordToUser(rec);
            set({ user: u, isAdmin: u.role === "admin", ready: true });
          } else set({ ready: true });
        } else set({ ready: true });
      } else set({ ready: true });
      return;
    }
    const fb = await getFirebase();
    if (!fb) return set({ ready: true });
    const { getAuth, onAuthStateChanged } = await import("firebase/auth");
    const auth = getAuth(fb.app);
    onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) return set({ user: null, isAdmin: false, ready: true });
      const email = fbUser.email ?? "";
      // Read user doc from Firestore to check admin role
      let role: "user" | "teacher" | "admin" = "user";
      try {
        const db = fb.db;
        const { doc: fsDoc, getDoc, setDoc } = await import("firebase/firestore");
        const ref = fsDoc(db, "users", fbUser.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data();
          role = (data.role as string) === "admin" ? "admin" : "user";
        } else {
          await setDoc(ref, { xp: 0, badges: [], lessonsDone: [], role: "user", createdAt: Date.now() });
        }
      } catch {
        /* offline — progress store falls back to local */
      }
      set({
        user: {
          uid: fbUser.uid,
          email,
          displayName: fbUser.displayName ?? fbUser.email?.split("@")[0] ?? "Creator",
          role,
        },
        isAdmin: role === "admin",
        ready: true,
      });
    });
  },

  signUp: async (email, password, displayName, opts) => {
    const wantAdmin = opts?.adminCode ? validateAdminCode(opts.adminCode) : false;

    if (!(await backendAvailable())) {
      set({ mode: "offline" });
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
          role: wantAdmin ? "admin" : "user",
          isChild: opts?.isChild ?? false,
          guardianEmail: opts?.guardianEmail,
        },
      };
      users[key] = rec;
      writeUsers(users);
      localStorage.setItem(SESSION_KEY, key);
      const u = recordToUser(rec);
      set({ user: u, isAdmin: u.role === "admin" });
      return;
    }
    const fb = await getFirebase();
    if (!fb) throw new Error("Backend unavailable");
    const { getAuth, createUserWithEmailAndPassword, updateProfile } = await import("firebase/auth");
    const cred = await createUserWithEmailAndPassword(getAuth(fb.app), email, password);
    await updateProfile(cred.user, { displayName });

    // Create user doc with admin role if code was valid
    try {
      const db = fb.db;
      const { doc: fsDoc, setDoc } = await import("firebase/firestore");
      await setDoc(fsDoc(db, "users", cred.user.uid), {
        xp: 0,
        badges: [],
        lessonsDone: [],
        role: wantAdmin ? "admin" : "user",
        createdAt: Date.now(),
      });
    } catch { /* non-critical */ }

    set({
      user: {
        uid: cred.user.uid,
        email,
        displayName,
        role: wantAdmin ? "admin" : "user",
        isChild: opts?.isChild,
        guardianEmail: opts?.guardianEmail,
      },
      isAdmin: wantAdmin,
      mode: "firebase",
    });
  },

  signIn: async (email, password) => {
    if (!(await backendAvailable())) {
      set({ mode: "offline" });
      const users = readUsers();
      const key = email.toLowerCase();
      const rec = users[key];
      if (rec) {
        const hash = await sha256(rec.salt + password);
        if (hash !== rec.hash) throw new Error("Incorrect password. Try again.");
        localStorage.setItem(SESSION_KEY, key);
        const u = recordToUser(rec);
        set({ user: u, isAdmin: u.role === "admin" });
        return;
      }
      // No local record — this email likely lives in the cloud. The reachability
      // probe only tests Firestore; Auth runs on a separate host and may still
      // respond, so attempt a best-effort REST sign-in before giving up.
      try {
        const r = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${firebaseConfig.apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password, returnSecureToken: true }),
          }
        );
        const j = await r.json();
        if (j.localId) {
          set({
            user: { uid: j.localId, email, displayName: j.displayName || email.split("@")[0], role: "user" },
            isAdmin: false,
            mode: "firebase",
          });
          return;
        }
        if (j.error?.message === "INVALID_PASSWORD") throw new Error("Incorrect password. Try again.");
        if (j.error?.message === "EMAIL_NOT_FOUND") throw new Error("No account found for this email. Create a free account first.");
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "";
        if (msg.includes("Incorrect password") || msg.includes("No account found")) throw e;
      }
      throw new Error(`No account for "${email}" is saved in this browser. BlissPlay could not reach the cloud — try again when online, or create a free account below.`);
    }
    const fb = await getFirebase();
    if (!fb) throw new Error("Backend unavailable");
    const { getAuth, signInWithEmailAndPassword } = await import("firebase/auth");
    const cred = await signInWithEmailAndPassword(getAuth(fb.app), email, password);

    // Read role from Firestore
    let role: "user" | "teacher" | "admin" = "user";
    try {
      const db = fb.db;
      const { doc: fsDoc, getDoc } = await import("firebase/firestore");
      const snap = await getDoc(fsDoc(db, "users", cred.user.uid));
      if (snap.exists()) {
        const data = snap.data();
        role = (data.role as string) === "admin" ? "admin" : "user";
      }
    } catch { /* non-critical */ }

    set({
      user: {
        uid: cred.user.uid,
        email,
        displayName: cred.user.displayName ?? email.split("@")[0],
        role,
      },
      isAdmin: role === "admin",
      mode: "firebase",
    });
  },

  signOut: async () => {
    if (!(await backendAvailable())) {
      localStorage.removeItem(SESSION_KEY);
      set({ user: null, isAdmin: false, mode: "offline" });
      return;
    }
    const fb = await getFirebase();
    if (!fb) return;
    const { getAuth, signOut: so } = await import("firebase/auth");
    await so(getAuth(fb.app)).catch(() => {});
    set({ user: null, isAdmin: false, mode: "firebase" });
  },

  claimAdmin: async (code) => {
    const { user } = get();
    if (!user) throw new Error("You must be signed in first.");
    if (!validateAdminCode(code)) throw new Error("Invalid admin code.");
    if (user.role === "admin") return true;

    // Update Firestore doc
    await promoteToAdmin(user.uid);

    // Update local state
    set({
      user: { ...user, role: "admin" },
      isAdmin: true,
    });

    // Also update offline storage if applicable
    if (!isBackendAvailable()) {
      const users = readUsers();
      const rec = users[user.email.toLowerCase()];
      if (rec) {
        rec.profile.role = "admin";
        writeUsers(users);
      }
    }

    return true;
  },
}));

/** Password reset — real email flow on Firebase, guided hint offline. */
export async function requestPasswordReset(email: string): Promise<string> {
  if (isBackendAvailable()) {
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
