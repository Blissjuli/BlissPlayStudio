import Link from "next/link";
import { Logo } from "./SiteHeader";
import TourButton from "./TourButton";

export default function SiteFooter() {
  return (
    <footer className="border-t border-line mt-24">
      <div className="max-w-6xl mx-auto px-5 py-12 grid gap-10 md:grid-cols-4 text-sm">
        <div className="space-y-3">
          <Logo />
          <p className="text-fog leading-relaxed">
            Learn. Build. Code. Create.
            <br />
            The free visual website builder that teaches real code.
          </p>
        </div>
        <div>
          <h3 className="label mb-3">Build</h3>
          <ul className="space-y-2 text-fog">
            <li><Link href="/dashboard/new" className="hover:text-snow">New page</Link></li>
            <li><Link href="/dashboard" className="hover:text-snow">My projects</Link></li>
            <li><Link href="/lab" className="hover:text-snow">Code Lab</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="label mb-3">Learn</h3>
          <ul className="space-y-2 text-fog">
            <li><Link href="/learn" className="hover:text-snow">All lessons</Link></li>
            <li><Link href="/learn/html-structure" className="hover:text-snow">Start with HTML</Link></li>
            <li><TourButton /></li>
          </ul>
        </div>
        <div>
          <h3 className="label mb-3">Platform</h3>
          <ul className="space-y-2 text-fog">
            <li><Link href="/settings" className="hover:text-snow">Settings &amp; safety</Link></li>
            <li><span>Saved in your browser</span></li>
            <li><span>Export any page as HTML</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-fog">
        © {new Date().getFullYear()} BlissPlayStudio — made for future developers.
      </div>
    </footer>
  );
}
