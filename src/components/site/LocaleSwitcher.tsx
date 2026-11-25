"use client";

import { LOCALES, useLocale, type Locale } from "@/lib/i18n";

/** Minimal language control: UI chrome in English or Spanish. */
export default function LocaleSwitcher() {
  const [locale, setLocale] = useLocale();
  return (
    <label className="locale-switch" title="Interface language / Idioma de la interfaz">
      <span className="sr-only">Interface language</span>
      <select
        value={locale}
        className="locale-select"
        onChange={(event) => setLocale(event.target.value as Locale)}
        aria-label="Interface language"
      >
        {LOCALES.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
