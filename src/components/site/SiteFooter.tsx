import Link from "next/link";
import { Logo } from "./SiteHeader";
import TourButton from "./TourButton";

// The footer points to destinations that are intentionally NOT in the header:
// tools, deep lessons and policies. Nothing here repeats a primary nav link.
export default function SiteFooter() {
  return (
    <footer className="site-footer border-t border-line mt-24">
      <div className="site-footer-grid w-full px-5 sm:px-8 xl:px-10 py-12 text-sm">
        <div className="site-footer-brand">
          <Logo />
          <p className="text-fog leading-relaxed">
            Learn. Build. Code. Create.
            <br />
            The free visual website builder that teaches real code.
          </p>
        </div>

        <div>
          <h3 className="label mb-3">Tools</h3>
          <ul className="space-y-2 text-fog">
            <li><Link href="/share" className="hover:text-snow">Share a page</Link></li>
            <li><Link href="/challenge" className="hover:text-snow">Classroom challenge</Link></li>
            <li><Link href="/settings" className="hover:text-snow">Settings &amp; safety</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="label mb-3">Deep dives</h3>
          <ul className="space-y-2 text-fog">
            <li><Link href="/learn/html-structure" className="hover:text-snow">Start with HTML</Link></li>
            <li><Link href="/learn/accessibility" className="hover:text-snow">Accessible pages</Link></li>
            <li><Link href="/learn/exporting-sharing" className="hover:text-snow">Export &amp; share</Link></li>
            <li><TourButton /></li>
          </ul>
        </div>

        <div>
          <h3 className="label mb-3">Your data</h3>
          <ul className="space-y-2 text-fog">
            <li><Link href="/#privacy" className="hover:text-snow">Privacy note</Link></li>
            <li><span>Saved in your browser</span></li>
            <li><span>Nothing uploaded by default</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line px-5 sm:px-8 xl:px-10 py-5 text-left text-xs text-fog">
        © {new Date().getFullYear()} BlissPlayStudio — made for future developers.
      </div>
    </footer>
  );
}
