"use client";

import { translate, useLocale } from "@/lib/i18n";

/** Honest, visible privacy summary in both supported interface languages. */
export default function PrivacyNote() {
  const [locale] = useLocale();
  return (
    <section id="privacy" className="privacy-note card max-w-4xl mx-auto px-6 py-5 text-center scroll-mt-24" aria-label="Privacy">
      <p className="label mb-1">
        <span aria-hidden="true">🔒</span> {translate(locale, "privacy.title")}
      </p>
      <p className="text-sm text-fog">
        {translate(locale, "privacy.body")} Share links and classroom tasks are packed into the URL
        itself; badges and certificates are printed locally.
      </p>
    </section>
  );
}
