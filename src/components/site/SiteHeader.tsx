"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/stores/auth";
import { translate, useLocale } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import A11yMenu from "./A11yMenu";
import LocaleSwitcher from "./LocaleSwitcher";

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="" width={size} height={size} className="rounded-lg" />
      <span className="font-extrabold tracking-tight text-[17px]">
        BlissPlay<span className="grad-text">Studio</span>
      </span>
    </span>
  );
}

const NAV = [
  { href: "/", key: "nav.home" },
  { href: "/learn", key: "nav.learn" },
  { href: "/dashboard/new", key: "nav.builder" },
  { href: "/dashboard", key: "nav.projects" },
  { href: "/lab", key: "nav.lab" },
];

export default function SiteHeader() {
  const { user, isAdmin, init } = useAuth();
  const { theme, toggle } = useTheme();
  const [locale] = useLocale();
  const t = (key: string) => translate(locale, key);
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const closeAll = () => {
    setOpen(false);
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-[100] glass">
      <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
        <Link href="/" onClick={closeAll}>
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden lg:flex items-center gap-1 text-sm font-semibold text-fog">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="px-3.5 py-2 rounded-lg hover:text-snow hover:bg-white/5 transition"
            >
              {t(item.key)}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/bliss" className="px-3.5 py-2 rounded-lg hover:text-snow hover:bg-white/5 transition text-accent">
              Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link href="/dashboard/new" className="btn btn-primary btn-sm hidden sm:inline-flex">
                {t("action.new")}
              </Link>
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  className="w-9 h-9 rounded-full grad-border grid place-items-center text-sm font-extrabold bg-panel focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label="Account menu"
                  onClick={() => setMenuOpen((value) => !value)}
                >
                  {user.displayName.slice(0, 1).toUpperCase()}
                </button>
                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="Account"
                    className="absolute right-0 mt-2 w-56 rounded-xl border border-line bg-panel-2 p-2 shadow-2xl"
                  >
                    <div className="px-2.5 py-2">
                      <p className="truncate text-sm font-bold text-snow">{user.displayName}</p>
                      {user.email && (
                        <p className="truncate text-xs text-fog">{user.email}</p>
                      )}
                    </div>
                    <div className="my-1 h-px bg-line" />
                    {[
                      { href: "/dashboard", label: "My projects" },
                      { href: "/dashboard/new", label: "New project" },
                      { href: "/lab", label: "Code Lab" },
                      { href: "/settings", label: "Settings & safety" },
                    ].map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        onClick={closeAll}
                        className="block rounded-lg px-2.5 py-2 text-sm text-fog hover:bg-white/5 hover:text-snow transition"
                      >
                        {item.label}
                      </Link>
                    ))}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        closeAll();
                        void useAuth.getState().signOut();
                      }}
                      className="mt-1 block w-full rounded-lg px-2.5 py-2 text-left text-sm text-rose hover:bg-rose/10 transition"
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm header-signin">
                {t("nav.signin")}
              </Link>
              <Link href="/dashboard/new" className="btn btn-primary btn-sm hidden sm:inline-flex">
                {t("nav.start")}
              </Link>
            </>
          )}
          <div className="header-tools">
            <LocaleSwitcher />
            <A11yMenu />
          </div>
          <button
            className="btn btn-ghost btn-icon"
            onClick={toggle}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
          <button
            className="btn btn-ghost btn-icon lg:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label="Menu"
            aria-expanded={open}
          >
            ☰
          </button>
        </div>
      </div>

      {open && (
        <nav
          aria-label="Mobile"
          className="lg:hidden border-t border-line px-5 py-3 flex flex-col gap-1 text-sm font-semibold"
        >
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} onClick={closeAll} className="py-1.5">
              {t(item.key)}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/bliss" onClick={closeAll} className="py-1.5 text-accent">
              Admin
            </Link>
          )}
          <div className="mobile-tools">
            <LocaleSwitcher />
            <A11yMenu />
          </div>
        </nav>
      )}
    </header>
  );
}
