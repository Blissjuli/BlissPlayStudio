"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import { listLocalProjects, loadLocalProject } from "@/lib/projects";
import { useAuth } from "@/stores/auth";
import { useProgress } from "@/stores/progress";
import { useTheme } from "@/lib/theme";

export default function SettingsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const progress = useProgress();
  const { theme, toggle } = useTheme();
  const [name, setName] = useState("");

  useEffect(() => {
    useProgress.getState().hydrate();
    if (user) setName(user.displayName);
  }, [user]);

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
      <main className="max-w-3xl mx-auto px-5 py-12 min-h-[70vh] space-y-8">
        <h1 className="text-4xl font-black tracking-tight">Settings</h1>

        {/* profile */}
        <section className="card p-6">
          <h2 className="font-extrabold mb-4">Profile</h2>
          <label className="label block mb-1.5">Display name</label>
          <input className="input max-w-sm" value={user ? name : "Playing offline"} disabled={!user} />
          {!user && (
            <p className="text-xs text-fog mt-2">
              You're not signed in — create a free account to sync across devices.
            </p>
          )}
          <div className="mt-3 text-xs text-fog">
            Email: {user?.email ?? "— (offline mode)"}
          </div>
        </section>

        {/* parent / guardian */}
        <section className="card p-6">
          <h2 className="font-extrabold mb-1">👨‍👩‍👧 Parent & guardian controls</h2>
          <p className="text-xs text-fog mb-4">
            Accounts created with an age under 13 get Kids Mode automatically.
          </p>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
              <div>
                <div className="font-bold">Kids Mode</div>
                <div className="text-xs text-fog">{user?.isChild ? "Active — sharing stays private" : "Not active"}</div>
              </div>
              <span className="chip">{user?.isChild ? "ON" : "OFF"}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
              <div>
                <div className="font-bold">Community access</div>
                <div className="text-xs text-fog">Requires guardian permission for under-13s</div>
              </div>
              <span className="chip">{user?.isChild ? "Locked" : "Default"}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
              <div>
                <div className="font-bold">Purchases</div>
                <div className="text-xs text-fog">Always require guardian approval</div>
              </div>
              <span className="chip">Guardian only</span>
            </div>
          </div>
          <p className="text-[11px] text-fog/70 mt-4">
            🛡️ BlissPlay never encourages children to purchase. Full family plans and
            guardian dashboards arrive with Phase 4.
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
            Privacy-first: in offline mode everything lives only in this browser.
            In cloud mode we store your account email, projects and learning
            progress — nothing else. No trackers, no ads, no profiling.
          </p>
        </section>

        {/* coming soon */}
        <section className="card p-6 opacity-80">
          <h2 className="font-extrabold mb-3">Coming soon</h2>
          <ul className="grid sm:grid-cols-2 gap-2 text-sm text-fog">
            <li>💳 BlissPlay Pro subscriptions</li>
            <li>🏫 School & classroom licenses</li>
            <li>🛍️ Creator marketplace payouts</li>
            <li>🌐 Public game publishing</li>
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
