"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { listLocalProjects, loadLocalProject } from "@/lib/projects";
import { useAuth } from "@/stores/auth";
import { useProgress } from "@/stores/progress";
import { useTheme } from "@/lib/theme";
import { hasAdminCode } from "@/lib/admin";

export default function SettingsPage() {
  const router = useRouter();
  const { user, isAdmin, claimAdmin } = useAuth();
  const progress = useProgress();
  const { theme, toggle } = useTheme();
  const [name, setName] = useState("");
  const [adminCode, setAdminCode] = useState("");
  const [adminMsg, setAdminMsg] = useState("");
  const [adminErr, setAdminErr] = useState("");
  const [adminBusy, setAdminBusy] = useState(false);

  useEffect(() => {
    useProgress.getState().hydrate();
    if (user) setName(user.displayName);
  }, [user]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg("");
    setAdminErr("");
    setAdminBusy(true);
    try {
      await claimAdmin(adminCode);
      setAdminMsg("You are now an admin! The admin panel is now unlocked.");
      setAdminCode("");
    } catch (ex) {
      setAdminErr(ex instanceof Error ? ex.message : "Invalid admin code.");
    } finally {
      setAdminBusy(false);
    }
  };

  const exportData = () => {
    const projects = listLocalProjects().map((p) => loadLocalProject(p.id));
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), progress: { ...progress, lastEvent: undefined }, projects }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "blissplay-data.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const wipeLocal = () => {
    if (!confirm("This deletes ALL local projects and progress in this browser. Continue?")) return;
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("bliss.")) localStorage.removeItem(key);
    }
    router.push("/");
  };

  return (
    <>
      <SiteHeader />
      <main className="w-full max-w-3xl px-5 sm:px-8 xl:px-10 py-12 min-h-[70vh] space-y-8">
        <h1 className="text-4xl font-black tracking-tight">Settings</h1>

        {/* profile */}
        <section className="card p-6">
          <h2 className="font-extrabold mb-4">Profile</h2>
          <label className="label block mb-1.5" htmlFor="settings-display-name">Display name</label>
          <input id="settings-display-name" name="displayName" autoComplete="nickname" className="input max-w-sm" value={user ? name : "Browsing offline"} disabled={!user} />
          {!user && (
            <p className="text-xs text-fog mt-2">
              You're not signed in — create a free account to keep your profile
              and learning progress when cloud saves are available.
            </p>
          )}
          <div className="mt-3 text-xs text-fog">
            Email: {user?.email ?? "— (offline mode)"}
          </div>
        </section>

        {/* admin claim */}
        {user && hasAdminCode() && !isAdmin && (
          <section className="card p-6">
            <h2 className="font-extrabold mb-1">🔑 Become an Admin</h2>
            <p className="text-xs text-fog mb-4">
              Have an admin code? Enter it here to unlock the admin panel.
            </p>
            <form onSubmit={handleClaimAdmin} className="flex gap-3 items-end">
              <div className="flex-1">
                <label className="label block mb-1.5" htmlFor="settings-admin-code">Admin code</label>
                <input
                  id="settings-admin-code"
                  name="adminCode"
                  autoComplete="one-time-code"
                  className="input"
                  type="password"
                  value={adminCode}
                  onChange={(e) => setAdminCode(e.target.value)}
                  placeholder="Enter your admin code"
                  required
                />
              </div>
              <button className="btn btn-primary btn-sm whitespace-nowrap" disabled={adminBusy}>
                {adminBusy ? "Verifying…" : "Activate"}
              </button>
            </form>
            {adminMsg && <div className="text-sm text-emerald bg-emerald/10 border border-emerald/30 rounded-lg px-3 py-2 mt-3">{adminMsg}</div>}
            {adminErr && <div className="text-sm text-rose bg-rose/10 border border-rose/30 rounded-lg px-3 py-2 mt-3">{adminErr}</div>}
          </section>
        )}

        {user && isAdmin && (
          <section className="card p-6 border-accent/30">
            <div className="flex items-center gap-3">
              <span className="text-2xl">✅</span>
              <div>
                <h2 className="font-extrabold">You are an Admin</h2>
                <p className="text-xs text-fog">You have full access to the admin panel.</p>
              </div>
              <a href="/bliss" className="btn btn-primary btn-sm ml-auto">Open Admin Panel</a>
            </div>
          </section>
        )}

        {/* parent / guardian */}
        <section className="card p-6">
          <h2 className="font-extrabold mb-1">👨‍👩‍👧 Parent & guardian notes</h2>
          <p className="text-xs text-fog mb-4">
            BlissPlayStudio has no ads, purchases, public profiles or chat in the
            website builder. Projects stay in this browser.
          </p>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
              <div>
                <div className="font-bold">Kids Mode flag</div>
                <div className="text-xs text-fog">
                  Set when an account is created with a guardian email.
                </div>
              </div>
              <span className="chip">{user?.isChild ? "ON" : "OFF"}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
              <div>
                <div className="font-bold">Purchases</div>
                <div className="text-xs text-fog">There is nothing to buy in this studio.</div>
              </div>
              <span className="chip">None</span>
            </div>
          </div>
          <p className="text-[11px] text-fog/70 mt-4">
            🛡️ The Kids Mode flag does not add extra content filtering. Ask a
            guardian before publishing a page on the public web.
          </p>
        </section>

        {/* theme */}
        <section className="card p-6">
          <h2 className="font-extrabold mb-4">Appearance</h2>
          <div className="flex items-center justify-between text-sm rounded-xl border border-line px-3.5 py-2.5">
            <div>
              <div className="font-bold">Theme</div>
              <div className="text-xs text-fog">Switch between dark and light mode</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={toggle}>
              {theme === "dark" ? "🌙 Dark" : "☀️ Light"}
            </button>
          </div>
        </section>

        {/* data */}
        <section className="card p-6">
          <h2 className="font-extrabold mb-4">Your data</h2>
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-ghost btn-sm" onClick={exportData}>
              ⬇ Export all data (JSON)
            </button>
            <button className="btn btn-danger btn-sm" onClick={wipeLocal}>
              Delete all local data
            </button>
          </div>
          <p className="text-xs text-fog mt-3 leading-relaxed">
            Privacy-first: everything you build is stored in this browser. If the
            cloud backend is available, a signed-in account also mirrors its
            email and learning progress — no ads, trackers or profiling.
          </p>
        </section>

        {/* honest scope */}
        <section className="card p-6">
          <h2 className="font-extrabold mb-3">What this studio does today</h2>
          <ul className="grid sm:grid-cols-2 gap-2 text-sm text-fog">
            <li>✅ Visual website builder with real HTML, CSS and JavaScript</li>
            <li>✅ 16 short lessons and an in-page Code Lab</li>
            <li>✅ Export a page as files or save a portable .blissweb project</li>
            <li>✅ Projects stay in your browser — no paid plan required</li>
          </ul>
          <p className="text-xs text-fog mt-3 leading-relaxed">
            There is no subscription, marketplace or classroom tier. If a feature
            is not in this list, it does not exist yet.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
