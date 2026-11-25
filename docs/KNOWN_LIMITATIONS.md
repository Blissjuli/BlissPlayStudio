# Known limitations

Honest boundaries of the hackathon build. None of these block the 90-second
demo, but judges should hear them rather than discover them.

1. **Builder and Code Lab do not share a document tree.** Both work and export
   real code, but a page built in the website builder is not automatically
   editable in the game/Code Lab editor. Merging them was intentionally left
   out to protect the golden path.
2. **Offline means app shell, not infinite data.** The production service
   worker caches the UI and route assets. Projects, badges and challenge
   progress live in `localStorage` on the same device and browser profile.
   Clearing site data removes them.
3. **Cloud sync is opt-in and not part of the demo.** Set
   `NEXT_PUBLIC_CLOUD_ENABLED=1` plus Firebase keys to enable it. Without the
   flag the Firebase SDK is not initialised, which is why the demo emits no
   Firestore console noise.
4. **Share/challenge links have a size ceiling.** Both compress the document
   into a URL hash. Very large pages fall back to a `.blissweb` file with an
   on-screen explanation; no silent failure.
5. **Badges and certificates are local proof.** They are derived from the real
   Page Doctor score and print from the browser. There is no verification
   server, so a certificate proves the score in that browser, not identity.
6. **i18n covers the interface chrome, not authored page content.** English and
   Spanish translations apply to navigation and system text; user-written
   blocks stay in the language the user typed.
7. **Touch targets are mobile-complete, desktop-compact.** At ≤620px buttons
   and links are at least 44px. The audit still prints informational warnings
   for small desktop icon controls and hidden inputs; they are not failures.
8. **Legacy game editor is preserved, not promoted.** Older projects and the
   Scratch-style editor still open. The home page and demo focus on the website
   builder.
9. **No paid integrations.** Payments, hosted databases, third-party QR
   services and external export services were deliberately not added.
10. **Untracked work was left untouched.** Pre-existing untracked user files in
    the repository (curriculum/asset experiments) were neither modified nor
    committed.

## Deferred, not broken

- Teacher dashboards / rosters (would need a backend).
- Cross-device sync of challenge progress.
- Builder ↔ Code Lab document conversion.
- Public galleries of shared pages (share links remain private-by-URL).
