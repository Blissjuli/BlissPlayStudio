"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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

// Each destination appears once in the primary navigation. Account-specific
// actions live in the avatar menu; the live demo is the single header CTA.
const NAV = [
  { href: "/", key: "nav.home" },
  { href: "/dashboard/new", key: "nav.builder" },
  { href: "/dashboard", key: "nav.projects" },
  { href: "/learn", key: "nav.learn" },
  { href: "/lab", key: "nav.lab" },
];

export default function SiteHeader() {
  const { user, isAdmin, init } = useAuth();
  const { theme, toggle } = useTheme();
  const [locale] = useLocale();
  const pathname = usePathname();
  const t = (key: string) => translate(locale, key);
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Prefer the most specific match so /dashboard/new does not also light up
  // /dashboard in the nav.
  const activeHref = NAV.map((item) => item.href)
    .filter((href) =>
      href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
    )
    .sort((a, b) => b.length - a.length)[0];

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (!open && !menuOpen) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (menuOpen && !menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, menuOpen]);

  const closeAll = () => {
    setOpen(false);
    setMenuOpen(false);
  };

  const navLink = (item: (typeof NAV)[number], mobile = false) => (
    <Link
      key={item.href}
      href={item.href}
      onClick={closeAll}
      className={mobile ? "site-nav-mobile-link" : "site-nav-link"}
      aria-current={activeHref === item.href ? "page" : undefined}
    >
      {t(item.key)}
    </Link>
  );

  return (
    <header className="sticky top-0 z-[100] glass">
      <div className="site-header-inner w-full px-5 sm:px-8 xl:px-10 h-16">
        <Link href="/" onClick={closeAll} className="site-brand">
          <Logo />
        </Link>

        <nav aria-label="Main" className="site-nav hidden xl:flex">
          {NAV.map((item) => navLink(item))}
          {isAdmin && (
            <Link href="/bliss" className="site-nav-link site-nav-admin" onClick={closeAll}>
              Admin
            </Link>
          )}
        </nav>

        <div className="site-header-actions">
          <Link href="/demo" onClick={closeAll} className="btn btn-primary btn-sm site-header-demo">
            {t("hero.demo").split(" — ")[0]}
          </Link>

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                className="site-avatar grad-border"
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
                  className="site-account-menu"
                >
                  <div className="px-2.5 py-2">
                    <p className="truncate text-sm font-bold text-snow">{user.displayName}</p>
                    {user.email && (
                      <p className="truncate text-xs text-fog">{user.email}</p>
                    )}
                  </div>
                  <div className="my-1 h-px bg-line" />
                  <Link
                    href="/settings"
                    role="menuitem"
                    onClick={closeAll}
                    className="site-account-item"
                  >
                    Settings &amp; safety
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeAll();
                      void useAuth.getState().signOut();
                    }}
                    className="site-account-item site-account-signout"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" onClick={closeAll} className="btn btn-ghost btn-sm header-signin">
              {t("nav.signin")}
            </Link>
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
            className="btn btn-ghost btn-icon xl:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label="Menu"
            aria-expanded={open}
            aria-controls="site-mobile-nav"
          >
            ☰
          </button>
        </div>
      </div>

      {open && (
        <nav id="site-mobile-nav" aria-label="Mobile" className="site-nav-mobile xl:hidden">
          <p className="site-nav-label">{t("nav.builder")}</p>
          {NAV.slice(1, 3).map((item) => navLink(item, true))}

          <p className="site-nav-label">{t("nav.learn")}</p>
          {NAV.slice(3).map((item) => navLink(item, true))}

          <div className="site-nav-divider" />
          {navLink(NAV[0], true)}
          <Link href="/demo" onClick={closeAll} className="site-nav-mobile-link site-nav-feature">
            {t("hero.demo").split(" — ")[0]}
          </Link>

          <div className="site-nav-divider" />
          {user ? (
            <>
              <Link href="/settings" onClick={closeAll} className="site-nav-mobile-link">
                Settings &amp; safety
              </Link>
              <button
                type="button"
                onClick={() => {
                  closeAll();
                  void useAuth.getState().signOut();
                }}
                className="site-nav-mobile-link site-account-signout"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link href="/login" onClick={closeAll} className="site-nav-mobile-link">
              {t("nav.signin")}
            </Link>
          )}

          {isAdmin && (
            <Link href="/bliss" onClick={closeAll} className="site-nav-mobile-link site-nav-admin">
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
