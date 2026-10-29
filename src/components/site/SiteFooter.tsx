import Link from "next/link";
import { Logo } from "./SiteHeader";

export default function SiteFooter() {
  return (
    <footer className="border-t border-line mt-24">
      <div className="max-w-6xl mx-auto px-5 py-12 grid gap-10 md:grid-cols-4 text-sm">
        <div className="space-y-3">
          <Logo />
          <p className="text-fog leading-relaxed">
            Build. Play. Learn. Create.
            <br />
            The visual website builder that teaches real code.
          </p>
        </div>
        <div>
          <h4 className="label mb-3">Create</h4>
          <ul className="space-y-2 text-fog">
            <li><Link href="/dashboard/new" className="hover:text-snow">New project</Link></li>
            <li><Link href="/lab" className="hover:text-snow">Code Lab</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="label mb-3">Learn</h4>
          <ul className="space-y-2 text-fog">
            <li><Link href="/learn" className="hover:text-snow">All lessons</Link></li>
            <li><Link href="/learn/what-is-html" className="hover:text-snow">Start with HTML</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="label mb-3">Platform</h4>
          <ul className="space-y-2 text-fog">
            <li><Link href="/settings" className="hover:text-snow">Settings & safety</Link></li>
            <li><span className="text-fog/60">BlissPlay Pro — soon</span></li>
            <li><span className="text-fog/60">Schools — soon</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-fog/70">
        © {new Date().getFullYear()} BlissPlay Studio — made for future developers.
      </div>
    </footer>
  );
}
