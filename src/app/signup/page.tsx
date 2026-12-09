"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/stores/auth";
import { hasAdminCode } from "@/lib/admin";

export default function SignupPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [adminCode, setAdminCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const mode = useAuth((s) => s.mode);
  const init = useAuth((s) => s.init);

  useEffect(() => {
    init();
  }, [init]);

  const isChild = useMemo(() => {
    const y = parseInt(birthYear, 10);
    if (!y || Number.isNaN(y)) return false;
    const age = new Date().getFullYear() - y;
    return age > 0 && age < 13;
  }, [birthYear]);

  const showAdminField = hasAdminCode();

  // pre-fill email from ?email= query param (sent from login page)
  useEffect(() => {
    const emailParam = new URLSearchParams(window.location.search).get("email");
    if (emailParam) setEmail(emailParam);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    if (isChild && !guardianEmail.includes("@")) {
      setErr("Because you're under 13, we need a parent or guardian's email to keep you safe.");
      return;
    }
    setBusy(true);
    try {
      await useAuth.getState().signUp(email, password, displayName || email.split("@")[0], {
        isChild,
        guardianEmail: isChild ? guardianEmail : undefined,
        adminCode: adminCode || undefined,
      });
      router.push("/dashboard");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Could not create the account.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-start px-5 sm:px-8 xl:px-10 py-12">
      <div className="w-full max-w-md card grad-border p-8 pop-in">
        <h1 className="text-2xl font-extrabold mb-1">Create your studio 🎨</h1>
        <p className="text-sm text-fog mb-6">Free forever. Build your first page today.</p>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label block mb-1.5" htmlFor="signup-name">Display name</label>
            <input id="signup-name" name="displayName" autoComplete="nickname" className="input" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="PixelWizard" />
          </div>
          <div>
            <label className="label block mb-1.5" htmlFor="signup-email">Email</label>
            <input id="signup-email" name="email" autoComplete="username" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <label className="label block mb-1.5" htmlFor="signup-password">Password</label>
            <input id="signup-password" name="new-password" autoComplete="new-password" className="input" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
          </div>
          <div>
            <label className="label block mb-1.5" htmlFor="signup-birth-year">Birth year (for safety settings)</label>
            <input
              id="signup-birth-year"
              name="birthYear"
              autoComplete="bday-year"
              className="input"
              inputMode="numeric"
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="2012"
            />
            {isChild && (
              <>
                <div className="mt-3">
                  <label className="label block mb-1.5" htmlFor="signup-guardian-email">Parent / guardian email</label>
                  <input id="signup-guardian-email" name="guardianEmail" autoComplete="email" className="input" type="email" value={guardianEmail} onChange={(e) => setGuardianEmail(e.target.value)} placeholder="parent@example.com" />
                </div>
                <p className="text-xs text-fog mt-2">
                  🛡️ Kids mode marks this account as under 13. Projects stay in
                  this browser and there is nothing to buy.
                </p>
              </>
            )}
          </div>

          {/* Admin code — only shown if NEXT_PUBLIC_ADMIN_CODE is configured */}
          {showAdminField && (
            <div className="rounded-xl border border-accent/20 bg-accent/5 p-4">
              <label className="label block mb-1.5 text-accent" htmlFor="signup-admin-code">🔑 Admin Code (optional)</label>
              <input
                id="signup-admin-code"
                name="adminCode"
                autoComplete="one-time-code"
                className="input"
                type="password"
                value={adminCode}
                onChange={(e) => setAdminCode(e.target.value)}
                placeholder="Enter admin code to get admin access"
              />
              <p className="text-[11px] text-fog/60 mt-1.5">
                Have an admin code? Enter it here to unlock the admin panel.
                Leave blank for a regular account.
              </p>
            </div>
          )}

          {err && <div className="text-sm text-rose bg-rose/10 border border-rose/30 rounded-lg px-3 py-2">{err}</div>}
          <button className="btn btn-primary w-full py-3" disabled={busy}>
            {busy ? "Creating…" : "Start building — it's free"}
          </button>
        </form>
        <p className="text-sm text-fog mt-5 text-left">
          Already have an account?{" "}
          <Link href="/login" className="text-accent font-bold hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
