// Tiny i18n scaffold. English and Spanish cover the navigation and the
// learner-facing controls; page content stays in the language the learner
// writes. Adding a language means adding one dictionary and one locale entry.

"use client";

import { useEffect, useState } from "react";

export type Locale = "en" | "es";

export const LOCALES: { id: Locale; label: string }[] = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
];

const KEY = "blissplay.locale";
export const LOCALE_EVENT = "blissplay:locale";

const DICTIONARY: Record<Locale, Record<string, string>> = {
  en: {
    "nav.home": "Home",
    "nav.learn": "Learn",
    "nav.builder": "Builder",
    "nav.projects": "My Projects",
    "nav.lab": "Code Lab",
    "nav.signin": "Sign In",
    "nav.start": "Start Building",
    "action.new": "+ New Project",
    "action.accessibility": "Accessibility",
    "hero.demo": "Try it now — no sign-up",
    "hero.free": "Free to use · No credit card · Runs in your browser",
    "privacy.title": "Privacy first",
    "privacy.body": "Your projects stay in this browser unless you export or share them yourself.",
  },
  es: {
    "nav.home": "Inicio",
    "nav.learn": "Aprender",
    "nav.builder": "Editor",
    "nav.projects": "Mis proyectos",
    "nav.lab": "Laboratorio de código",
    "nav.signin": "Iniciar sesión",
    "nav.start": "Empezar a crear",
    "action.new": "+ Nuevo proyecto",
    "action.accessibility": "Accesibilidad",
    "hero.demo": "Pruébalo ya — sin registro",
    "hero.free": "Gratis · Sin tarjeta · Funciona en tu navegador",
    "privacy.title": "Privacidad primero",
    "privacy.body": "Tus proyectos se quedan en este navegador a menos que tú los exportes o compartas.",
  },
};

export function readLocale(): Locale {
  if (typeof window === "undefined") return "en";
  return window.localStorage.getItem(KEY) === "es" ? "es" : "en";
}

export function translate(locale: Locale, key: string): string {
  return DICTIONARY[locale]?.[key] ?? DICTIONARY.en[key] ?? key;
}

export function setLocale(locale: Locale): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, locale);
  window.dispatchEvent(new Event(LOCALE_EVENT));
}

/** Reactive locale for the small client chrome that supports two languages. */
export function useLocale(): [Locale, (locale: Locale) => void] {
  const [locale, setCurrent] = useState<Locale>("en");

  useEffect(() => {
    const sync = () => {
      const next = readLocale();
      setCurrent(next);
      document.documentElement.lang = next;
    };
    sync();
    window.addEventListener(LOCALE_EVENT, sync);
    return () => window.removeEventListener(LOCALE_EVENT, sync);
  }, []);

  return [locale, setLocale];
}
