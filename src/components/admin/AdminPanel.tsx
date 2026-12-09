"use client";

// Admin panel — overview, users, published games, moderation.
// Access gated by admin code (NEXT_PUBLIC_ADMIN_CODE env var).

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/stores/auth";
import CinematicPreview from "@/components/dashboard/CinematicPreview";
import {
  listAllUsers,
  listAllGames,
  deletePublishedGame,
  updateUserRole,
  logAdminAction,
  listAdminLog,
  type AdminLogEntry,
  type AdminUserInfo,
} from "@/lib/admin";
import { removeAllDemoGames, markDemoGamesPurged } from "@/lib/gallery";
import type { PublishedGame } from "@/lib/types";

type Tab = "overview" | "users" | "games" | "config";

const ROLES = ["user", "teacher", "admin"] as const;

export default function AdminPanel() {
  const user = useAuth((s) => s.user);
  const isAdmin = useAuth((s) => s.isAdmin);
  const [tab, setTab] = useState<Tab>("overview");
  const [users, setUsers] = useState<AdminUserInfo[]>([]);
  const [games, setGames] = useState<PublishedGame[]>([]);
  const [log, setLog] = useState<AdminLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [busyRole, setBusyRole] = useState("");

  const isAllowed = isAdmin;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [u, g] = await Promise.all([listAllUsers(), listAllGames()]);
      setUsers(u);
      setGames(g);
      setLog(listAdminLog());
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAllowed) load();
  }, [isAllowed, load]);

  // Rehydrate the session (offline localStorage or Firebase) when landing
  // directly on /bliss — mirrors SiteHeader so hard refreshes keep working.
  useEffect(() => {
    useAuth.getState().init();
  }, []);

  // ── aggregated, read-only overview numbers ─────────────────
  const stats = useMemo(() => {
    const roleCounts = { admin: 0, teacher: 0, user: 0 };
    for (const u of users) {
      const r = u.role === "admin" || u.role === "teacher" ? u.role : "user";
      roleCounts[r] += 1;
    }
    const realGames = games.filter((g) => !g.isSystemDemo).length;
    const demoGames = games.filter((g) => g.isSystemDemo).length;
    return {
      ...roleCounts,
      realGames,
      demoGames,
      totalUsers: users.length,
      totalGames: games.length,
      totalXp: users.reduce((acc, u) => acc + (u.xp ?? 0), 0),
      lessonsDone: users.reduce((acc, u) => acc + (u.lessonsDone ?? 0), 0),
    };
  }, [users, games]);

  const recentGames = useMemo(() => [...games].sort((a, b) => b.publishedAt - a.publishedAt).slice(0, 5), [games]);
  const recentSignups = useMemo(() => [...users].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5), [users]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      u.displayName.toLowerCase().includes(q) || (u.email ?? "").toLowerCase().includes(q)
    );
  }, [users, query]);

  if (!user)
    return (
      <div className="min-h-screen flex items-start px-5 sm:px-8 xl:px-10 py-12">
        <div className="card p-8 text-left">
          <p className="text-fog mb-4">Sign in to access admin panel</p>
          <a href="/login" className="btn btn-primary">Log in</a>
        </div>
      </div>
    );

  if (!isAllowed)
    return (
      <div className="min-h-screen flex items-start px-5 sm:px-8 xl:px-10 py-12">
        <div className="card p-8 text-left">
          <div className="text-4xl mb-3">🔒</div>
          <h1 className="text-xl font-extrabold mb-1">Access Denied</h1>
          <p className="text-fog text-sm mb-4">
            Your email ({user.email}) is not in the admin list.
          </p>
          <p className="text-fog/50 text-xs mb-4">
            Go to Settings and enter the admin code to gain access.
          </p>
          <a href="/dashboard" className="btn btn-ghost">← Back to Dashboard</a>
        </div>
      </div>
    );

  const fmtDate = (ts: number) => (ts ? new Date(ts).toLocaleDateString() : "—");
  const fmtDateTime = (ts: number) => (ts ? new Date(ts).toLocaleString() : "—");

  const handleDeleteGame = async (g: PublishedGame) => {
    if (!confirm(`Delete "${g.title}" from the gallery? This cannot be undone.`)) return;
    try {
      await deletePublishedGame(g.id);
      // Delisting a demo is a deliberate removal — keep it gone permanently
      // (same tombstone the bulk "remove all demo games" action sets).
      if (g.isSystemDemo) markDemoGamesPurged();
      logAdminAction(user.email, "delist_game", JSON.stringify({ id: g.id, title: g.title, demo: !!g.isSystemDemo }));
      await load();
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "Failed to delete game");
    }
  };

  const handleRemoveAllDemos = async () => {
    const demoCount = games.filter((g) => g.isSystemDemo).length;
    if (demoCount === 0) return;
    if (!confirm(`Remove all ${demoCount} official demo games from the gallery? They will not auto-return.`)) return;
    try {
      const removed = await removeAllDemoGames();
      logAdminAction(user.email, "remove_all_demos", `Removed ${removed} demo games`);
      await load();
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "Failed to remove demo games");
    }
  };

  const handleRoleChange = async (u: AdminUserInfo, role: string) => {
    if (!confirm(`Change "${u.displayName || u.email}"'s role to "${role}"?`)) return;
    setBusyRole(u.uid);
    setError("");
    try {
      await updateUserRole(u.uid, role);
      logAdminAction(user.email, "set_role", JSON.stringify({ id: u.uid, email: u.email, role }));
      await load();
    } catch (ex) {
      setError(
        ex instanceof Error
          ? `Role change rejected: ${ex.message}`
          : "Role change rejected — your Firestore security rules must allow admin role updates."
      );
    } finally {
      setBusyRole("");
    }
  };

  const tabs: Array<{ id: Tab; label: string; icon: string; count?: number }> = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "users", label: "Users", icon: "👥", count: users.length },
    { id: "games", label: "Published Games", icon: "🎮", count: games.length },
    { id: "config", label: "Config", icon: "⚙️" },
  ];

  const statCard = (label: string, value: string | number, sub?: string, accent = "") => (
    <div className="card p-4">
      <p className="label !mb-0.5">{label}</p>
      <p className={`text-2xl font-black ${accent}`}>{value}</p>
      {sub && <p className="text-xs text-fog/60 mt-0.5">{sub}</p>}
    </div>
  );

  return (
    <div className="min-h-screen bg-ink">
      {/* header */}
      <div className="glass border-b border-line px-6 py-3 flex items-center gap-4">
        <a href="/dashboard" className="text-fog hover:text-snow text-sm transition-colors">← Dashboard</a>
        <h1 className="font-extrabold text-lg">Admin Panel</h1>
        <span className="chip">🔑 {user.email}</span>
        <button className="btn btn-ghost btn-sm ml-auto" onClick={load} disabled={loading}>
          ↻ Refresh
        </button>
      </div>

      {/* tabs */}
      <div className="border-b border-line px-6 flex gap-1 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors border-b-2 ${
              tab === t.id
                ? "border-accent text-snow"
                : "border-transparent text-fog hover:text-snow"
            }`}
          >
            {t.icon} {t.label}
            {t.count !== undefined && (
              <span className="ml-1.5 text-[11px] text-fog/60">({t.count})</span>
            )}
          </button>
        ))}
      </div>

      {/* content */}
      <div className="p-6 sm:p-8 xl:p-10 max-w-6xl">
        {error && (
          <div className="text-sm text-rose bg-rose/10 border border-rose/30 rounded-lg px-4 py-2 mb-4">
            {error}
          </div>
        )}

        {loading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="card p-4 animate-pulse">
                <div className="h-3 bg-white/5 rounded w-1/2 mb-2" />
                <div className="h-7 bg-white/5 rounded w-1/3" />
              </div>
            ))}
          </div>
        )}

        {/* ── OVERVIEW TAB ── */}
        {!loading && tab === "overview" && (
          <div className="space-y-6">
            <div>
              <h2 className="font-bold text-snow mb-3">Summary</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {statCard("Total users", stats.totalUsers, "accounts across all roles")}
                {statCard("Users by role", `${stats.admin} admin · ${stats.teacher} teacher · ${stats.user} user`)}
                {statCard("Published games", stats.totalGames, "in the community gallery")}
                {statCard("Demo games", stats.demoGames, stats.realGames > 0 ? `${stats.realGames} real, community-published` : "no real user games yet")}
                {statCard("Total XP", stats.totalXp, "summed across users")}
                {statCard("Lessons completed", stats.lessonsDone, "across all users")}
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <h3 className="font-bold text-snow text-sm mb-3">Recent published games</h3>
                {recentGames.length === 0 ? (
                  <p className="text-fog/50 text-sm">No published games.</p>
                ) : (
                  <div className="space-y-2">
                    {recentGames.map((g) => (
                      <div key={g.id} className="card px-3 py-2 flex items-center gap-3">
                        <div className="w-14 h-9 rounded overflow-hidden shrink-0 bg-white/5">
                          <CinematicPreview doc={g.doc} height={36} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-snow truncate">
                            {g.title}
                            {g.isSystemDemo && <span className="ml-1.5 text-[10px] text-accent">Demo</span>}
                          </p>
                          <p className="text-[11px] text-fog truncate">by {g.authorName} · {fmtDate(g.publishedAt)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-bold text-snow text-sm mb-3">Recent signups</h3>
                {recentSignups.length === 0 ? (
                  <p className="text-fog/50 text-sm">No users yet.</p>
                ) : (
                  <div className="space-y-2">
                    {recentSignups.map((u) => (
                      <div key={u.uid} className="card px-3 py-2 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full grad-border grid place-items-center text-xs font-extrabold bg-panel">
                          {(u.displayName || u.email || "?").slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-snow truncate">{u.displayName || u.email || "—"}</p>
                          <p className="text-[11px] text-fog truncate">{u.email} · {fmtDate(u.createdAt)}</p>
                        </div>
                        {u.role !== "user" && <span className="chip ml-auto">{u.role}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-bold text-snow text-sm mb-3">Recent admin actions</h3>
                {log.length === 0 ? (
                  <p className="text-fog/50 text-sm">No admin actions recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {log.slice(0, 5).map((e) => (
                      <div key={e.id} className="card px-3 py-2">
                        <p className="text-sm text-snow"><span className="font-semibold">{e.actorEmail}</span> · {e.action.replaceAll("_", " ")}</p>
                        <p className="text-[11px] text-fog truncate">{e.detail} · {fmtDateTime(e.at)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="card p-5 flex items-center gap-4 flex-wrap">
              <div className="flex-1 min-w-[260px]">
                <h3 className="font-bold text-snow">Official demo games</h3>
                <p className="text-sm text-fog mt-1">
                  5 playable demos are auto-seeded so the gallery is never empty. They are marked
                  <span className="text-accent"> Demo</span> and can be purged in one click.
                </p>
              </div>
              <button className="btn btn-danger btn-sm" onClick={handleRemoveAllDemos} disabled={stats.demoGames === 0}>
                Remove all demo games ({stats.demoGames})
              </button>
            </div>
          </div>
        )}

        {/* ── USERS TAB ── */}
        {!loading && tab === "users" && (
          <div>
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <h2 className="font-bold text-snow">All Users ({filteredUsers.length})</h2>
              <input
                className="input input-sm w-64 ml-auto"
                placeholder="Search name or email…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            {users.length === 0 ? (
              <p className="text-fog/50 text-sm">No users found.</p>
            ) : filteredUsers.length === 0 ? (
              <p className="text-fog/50 text-sm">No users match “{query}”.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-fog/60 text-xs uppercase tracking-wider">
                      <th className="pb-2 pr-4">User</th>
                      <th className="pb-2 pr-4">Email</th>
                      <th className="pb-2 pr-4">Role</th>
                      <th className="pb-2 pr-4 text-right">XP</th>
                      <th className="pb-2 pr-4 text-right">Lessons</th>
                      <th className="pb-2 pr-4">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u.uid} className="border-b border-line/50 hover:bg-white/[0.02]">
                        <td className="py-2.5 pr-4">
                          <span className="font-semibold text-snow">{u.displayName || "—"}</span>
                        </td>
                        <td className="py-2.5 pr-4 text-fog">{u.email || "—"}</td>
                        <td className="py-2.5 pr-4">
                          <select
                            className="input input-sm !py-1 !text-xs font-semibold"
                            value={ROLES.includes(u.role as (typeof ROLES)[number]) ? u.role : "user"}
                            disabled={busyRole === u.uid}
                            onChange={(e) => handleRoleChange(u, e.target.value)}
                            title={`Change role of ${u.displayName || u.email}`}
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 pr-4 text-right font-mono text-mint">{u.xp}</td>
                        <td className="py-2.5 pr-4 text-right font-mono text-fog">{u.lessonsDone}</td>
                        <td className="py-2.5 pr-4 text-fog/60 text-xs">{fmtDate(u.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── GAMES TAB ── */}
        {!loading && tab === "games" && (
          <div>
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <h2 className="font-bold text-snow">Published Games ({games.length})</h2>
              <span className="chip">{games.filter((g) => g.isSystemDemo).length} demo · {games.filter((g) => !g.isSystemDemo).length} real</span>
              <button
                className="btn btn-danger btn-sm ml-auto"
                onClick={handleRemoveAllDemos}
                disabled={!games.some((g) => g.isSystemDemo)}
              >
                Remove all demo games
              </button>
            </div>
            {games.length === 0 ? (
              <p className="text-fog/50 text-sm">No published games yet.</p>
            ) : (
              <div className="grid gap-3">
                {games.map((g) => (
                  <div
                    key={g.id}
                    className="card p-4 flex items-center gap-4 hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="w-24 h-16 rounded-lg overflow-hidden shrink-0 bg-white/5">
                      <CinematicPreview doc={g.doc} height={64} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-snow truncate">
                        {g.title}
                        {g.isSystemDemo && (
                          <span className="ml-2 inline-block align-middle text-[10px] uppercase tracking-wide text-accent bg-accent/10 border border-accent/30 rounded-full px-2 py-0.5">
                            Demo
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-fog">
                        by {g.authorName || "Unknown"} ·{" "}
                        {g.publishedAt ? new Date(g.publishedAt).toLocaleDateString() : "—"}
                      </p>
                    </div>
                    <div className="text-right shrink-0 text-xs text-fog">
                      <div>▶ {g.playCount} plays</div>
                      <div>♥ {g.likes} likes</div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <a
                        href={`/gallery/${g.id}`}
                        target="_blank"
                        className="btn btn-ghost btn-sm !text-[11px]"
                        title="Open the real, sandboxed preview"
                      >
                        ▶ Preview
                      </a>
                      <button
                        className="btn btn-danger btn-sm !text-[11px]"
                        onClick={() => handleDeleteGame(g)}
                      >
                        Delist
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── CONFIG TAB ── */}
        {!loading && tab === "config" && (
          <div className="space-y-6">
            <div className="card p-5 space-y-3">
              <h2 className="font-bold text-snow">Environment</h2>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="label">Firebase Project</span>
                  <p className="text-fog font-mono text-xs mt-1">blissplay-studio</p>
                </div>
                <div>
                  <span className="label">Admin Code</span>
                  <p className="text-fog font-mono text-xs mt-1">
                    {process.env.NEXT_PUBLIC_ADMIN_CODE ? "Configured" : "(not set)"}
                  </p>
                </div>
                <div>
                  <span className="label">Auth Mode</span>
                  <p className="text-fog font-mono text-xs mt-1">Firebase (online)</p>
                </div>
                <div>
                  <span className="label">Firestore Rules</span>
                  <p className="text-fog font-mono text-xs mt-1">deny-by-default</p>
                </div>
              </div>
            </div>
            <div className="card p-5 space-y-3">
              <h2 className="font-bold text-snow">Quick Actions</h2>
              <div className="flex gap-2 flex-wrap">
                <a href="https://console.firebase.google.com/project/blissplay-studio/firestore" target="_blank" className="btn btn-ghost btn-sm">
                  Open Firestore Console
                </a>
                <a href="https://console.firebase.google.com/project/blissplay-studio/authentication" target="_blank" className="btn btn-ghost btn-sm">
                  Open Auth Console
                </a>
                <a href="https://console.firebase.google.com/project/blissplay-studio/storage" target="_blank" className="btn btn-ghost btn-sm">
                  Open Storage Console
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}