"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/stores/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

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
    <div className="min-h-screen grid place-items-center px-4 py-12">
      <div className="w-full max-w-md card grad-border p-8 pop-in">
        <h1 className="text-2xl font-extrabold mb-1">Welcome back 👋</h1>
        <p className="text-sm text-fog mb-6">Log in to keep building.</p>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label block mb-1.5">Email</label>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <label className="label block mb-1.5">Password</label>
            <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          {err && <div className="text-sm text-rose bg-rose/10 border border-rose/30 rounded-lg px-3 py-2">{err}</div>}
          <button className="btn btn-primary w-full py-3" disabled={busy}>
            {busy ? "Signing in…" : "Log in"}
          </button>
        </form>
        <p className="text-sm text-fog mt-5 text-center">
          New here?{" "}
          <Link href="/signup" className="text-accent font-bold hover:underline">
            Create a free account
          </Link>
        </p>
      </div>
    </div>
  );
}
