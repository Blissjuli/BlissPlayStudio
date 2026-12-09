"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/stores/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const mode = useAuth((s) => s.mode);
  const init = useAuth((s) => s.init);

  useEffect(() => {
    init();
  }, [init]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await useAuth.getState().signIn(email, password);
      router.push("/dashboard");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-start px-5 sm:px-8 xl:px-10 py-12">
      <div className="w-full max-w-md card grad-border p-8 pop-in">
        <h1 className="text-2xl font-extrabold mb-1">Welcome back 👋</h1>
        <p className="text-sm text-fog mb-2">Log in to keep building.</p>
        {mode === "offline" && (
          <div className="text-xs text-amber-600 bg-amber-100/10 border border-amber-300/30 rounded-lg px-3 py-2 mb-4">
            ⚡ You're offline — accounts are stored in this browser only.
          </div>
        )}
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label block mb-1.5" htmlFor="login-email">Email</label>
            <input id="login-email" name="email" autoComplete="username" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <label className="label block mb-1.5" htmlFor="login-password">Password</label>
            <input id="login-password" name="password" autoComplete="current-password" className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          {err && (
            <div className="text-sm text-rose bg-rose/10 border border-rose/30 rounded-lg px-3 py-2">
              {err}
              {mode === "offline" && email && (
                <Link href={`/signup?email=${encodeURIComponent(email)}`} className="block mt-2 text-accent font-bold hover:underline">
                  Create a free account with this email →
                </Link>
              )}
            </div>
          )}
          <button className="btn btn-primary w-full py-3" disabled={busy}>
            {busy ? "Signing in…" : "Log in"}
          </button>
        </form>
        <p className="text-sm text-fog mt-5 text-left">
          New here?{" "}
          <Link href="/signup" className="text-accent font-bold hover:underline">
            Create a free account
          </Link>
        </p>
      </div>
    </div>
  );
}
