"use client";

import { translate, useLocale } from "@/lib/i18n";

/** Honest, visible privacy summary in both supported interface languages. */
export default function PrivacyNote() {
  const [locale] = useLocale();
  return (
    <section id="privacy" className="privacy-note card w-full px-5 sm:px-8 xl:px-10 py-5 text-left scroll-mt-24" aria-label="Privacy">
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
