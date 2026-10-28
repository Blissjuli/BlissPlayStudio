"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/stores/auth";
import { useTheme } from "@/lib/theme";

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="" width={size} height={size} className="rounded-lg" />
      <span className="font-extrabold tracking-tight text-[17px]">
        BlissPlay <span className="grad-text">Studio</span>
      </span>
    </span>
  );
}

export default function SiteHeader() {
  const { user, isAdmin, init } = useAuth();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    init();
  }, [init]);

  return (
    <header className="sticky top-0 z-[100] glass">
      <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
        <Link href="/">
          <Logo />
        </Link>
        <nav className="hidden md:flex items-center gap-1 text-sm font-semibold text-fog">
          <Link href="/templates" className="px-3.5 py-2 rounded-lg hover:text-snow hover:bg-white/5 transition">
            Templates
          </Link>
          <Link href="/gallery" className="px-3.5 py-2 rounded-lg hover:text-snow hover:bg-white/5 transition">
            Gallery
          </Link>
          <Link href="/learn" className="px-3.5 py-2 rounded-lg hover:text-snow hover:bg-white/5 transition">
            Learn
          </Link>
          <Link href="/lab" className="px-3.5 py-2 rounded-lg hover:text-snow hover:bg-white/5 transition">
            Code Lab
          </Link>
          <Link href="/dashboard" className="px-3.5 py-2 rounded-lg hover:text-snow hover:bg-white/5 transition">
            Dashboard
          </Link>
          {isAdmin && (
            <Link href="/bliss" className="px-3.5 py-2 rounded-lg hover:text-snow hover:bg-white/5 transition text-accent">
              Admin
            </Link>
          )}
        </nav>
        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link href="/dashboard" className="btn btn-primary btn-sm hidden sm:inline-flex">
                + New Game
              </Link>
              <button
                className="w-9 h-9 rounded-full grad-border grid place-items-center text-sm font-extrabold bg-panel"
                title={`${user.displayName} — sign out`}
                onClick={() => useAuth.getState().signOut()}
              >
                {user.displayName.slice(0, 1).toUpperCase()}
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link href="/signup" className="btn btn-primary btn-sm">
                Start free
              </Link>
            </>
          )}
          <button
            className="btn btn-ghost btn-icon"
            onClick={toggle}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
          <button
            className="btn btn-ghost btn-icon md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
          >
            ☰
          </button>
        </div>
      </div>
      {open && (
        <div className="md:hidden border-t border-line px-5 py-3 flex flex-col gap-1 text-sm font-semibold">
          <Link href="/templates" onClick={() => setOpen(false)}>Templates</Link>
          <Link href="/gallery" onClick={() => setOpen(false)}>Gallery</Link>
          <Link href="/learn" onClick={() => setOpen(false)}>Learn</Link>
          <Link href="/dashboard" onClick={() => setOpen(false)}>Dashboard</Link>
          {isAdmin && (
            <Link href="/bliss" onClick={() => setOpen(false)} className="text-accent">Admin</Link>
          )}
        </div>
      )}
    </header>
  );
}
