import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import CodeShowcase from "@/components/home/CodeShowcase";
import PrivacyNote from "@/components/site/PrivacyNote";

const STEPS = [
  {
    n: "01",
    title: "Learn",
    color: "#ffac45",
    text: "Short lessons explain the HTML, CSS and JavaScript behind each idea — one small step at a time.",
    points: ["Beginner-friendly explanations", "Real examples you can run"],
    href: "/learn",
    cta: "Browse lessons",
  },
  {
    n: "02",
    title: "Build",
    color: "#9d7bff",
    text: "Drag blocks onto the canvas, change the text and colours, then preview your page instantly in the browser.",
    points: ["Drag, drop and reorder", "Edit the code whenever you like"],
    href: "/dashboard/new",
    cta: "Open the builder",
  },
  {
    n: "03",
    title: "Publish",
    color: "#65a5ff",
    text: "Everything you build is yours. Download a standalone HTML file, or save an editable project file you can open later.",
    points: ["Copy the full source", "Host it anywhere, for free"],
    href: "/dashboard",
    cta: "See my projects",
  },
];

const STARTERS = [
  {
    name: "Login page",
    level: "Beginner",
    time: "15 min",
    text: "Email, password and a working check.",
    accent: "#ffac45",
    kind: "form" as const,
    template: "login-page",
  },
  {
    name: "Portfolio",
    level: "Beginner",
    time: "20 min",
    text: "A hero, your work and a contact link.",
    accent: "#9d7bff",
    kind: "portfolio" as const,
    template: "portfolio",
  },
  {
    name: "Landing page",
    level: "Intermediate",
    time: "20 min",
    text: "A headline, features and a call to action.",
    accent: "#65a5ff",
    kind: "landing" as const,
    template: "landing-page",
  },
  {
    name: "Photo gallery",
    level: "Intermediate",
    time: "15 min",
    text: "A responsive grid for your pictures.",
    accent: "#34d399",
    kind: "gallery" as const,
    template: "photo-gallery",
  },
];

function MockPage({ kind, accent }: { kind: (typeof STARTERS)[number]["kind"]; accent: string }) {
  return (
    <div className="rounded-lg border border-line bg-[#0b0a14] p-3" aria-hidden>
      <div className="mb-2 flex gap-1">
        <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
      </div>
      {kind === "form" ? (
        <div className="mx-auto w-3/4 space-y-1.5 py-1">
          <div className="h-2 w-1/2 rounded-sm bg-white/30" />
          <div className="h-3 rounded-sm border border-line bg-white/5" />
          <div className="h-3 rounded-sm border border-line bg-white/5" />
          <div className="h-3 w-2/3 rounded-sm" style={{ background: accent }} />
        </div>
      ) : kind === "portfolio" ? (
        <div className="space-y-2 py-1">
          <div className="h-2 w-2/3 rounded-sm bg-white/30" />
          <div className="grid grid-cols-3 gap-1">
            <div className="h-8 rounded-sm border border-line bg-white/5" />
            <div className="h-8 rounded-sm border border-line bg-white/5" />
            <div className="h-8 rounded-sm border border-line bg-white/5" />
          </div>
          <div className="h-1.5 w-1/3 rounded-sm" style={{ background: accent }} />
        </div>
      ) : kind === "landing" ? (
        <div className="space-y-2 py-1">
          <div className="h-2 w-4/5 rounded-sm bg-white/30" />
          <div className="h-1.5 w-2/3 rounded-sm bg-white/15" />
          <div className="mt-2 flex gap-1">
            <div className="h-3 w-12 rounded-sm" style={{ background: accent }} />
            <div className="h-3 w-10 rounded-sm border border-line" />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1 py-1">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-7 rounded-sm border border-line"
              style={{ background: n % 2 ? "rgba(255,255,255,0.06)" : `${accent}33` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main className="overflow-hidden">
        {/* ── HERO ── */}
        <section className="relative">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
            style={{
              background:
                "radial-gradient(60% 70% at 50% 0%, rgba(98,70,245,0.22) 0%, rgba(8,7,16,0) 70%)",
            }}
          />
          <div className="relative max-w-6xl mx-auto px-5 pt-16 md:pt-24 pb-14 text-center">
            <div className="chip mx-auto mb-6 slide-up">
              Learn → Build → Publish · free to start
            </div>
            <h1
              className="text-5xl md:text-7xl font-black leading-[1.03] tracking-tight slide-up"
              style={{ animationDelay: "60ms" }}
            >
              Drag blocks.
              <br />
              Read real code.
              <br />
              <span className="grad-text">Build real things.</span>
            </h1>
            <p
              className="mt-6 text-lg md:text-xl text-fog max-w-2xl mx-auto leading-relaxed slide-up"
              style={{ animationDelay: "120ms" }}
            >
              Build real websites like login pages, portfolios and landing pages,
              with your own images. Every block writes genuine HTML, CSS and
              JavaScript.
            </p>
            <div
              className="mt-9 flex flex-wrap items-center justify-center gap-3 slide-up"
              style={{ animationDelay: "180ms" }}
            >
              <Link href="/demo" className="btn btn-primary text-base px-7 py-3.5" data-testid="try-demo">
                Try it now — no sign-up
              </Link>
              <Link href="/dashboard/new" className="btn btn-ghost text-base px-7 py-3.5">
                Start Building
              </Link>
              <Link href="#how-it-works" className="btn btn-ghost text-base px-7 py-3.5">
                See How It Works
              </Link>
            </div>
            <p
              className="mt-4 text-xs text-fog/80 slide-up"
              style={{ animationDelay: "220ms" }}
            >
              Free to use · No credit card · Runs in your browser
            </p>

            <div
              className="mt-14 max-w-5xl mx-auto slide-up"
              style={{ animationDelay: "260ms" }}
            >
              <CodeShowcase />
            </div>
          </div>
        </section>

        {/* ── THREE STEPS ── */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-5 py-16 scroll-mt-24">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              Three steps, one real website
            </h2>
            <p className="text-fog mt-3 max-w-2xl mx-auto">
              Learn a concept, build it visually, then publish the result. Each
              stage hands the next one real code.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map((step) => (
              <article key={step.n} className="card card-hover p-6 flex flex-col">
                <div className="flex items-center justify-between">
                  <span
                    className="grid h-10 w-10 place-items-center rounded-xl font-black"
                    style={{
                      color: step.color,
                      background: `${step.color}1f`,
                      border: `1px solid ${step.color}55`,
                    }}
                  >
                    {step.n}
                  </span>
                  <span
                    aria-hidden
                    className="h-1 w-10 rounded-full"
                    style={{ background: step.color }}
                  />
                </div>
                <h3 className="mt-4 text-xl font-extrabold">{step.title}</h3>
                <p className="mt-2 text-sm text-fog leading-relaxed flex-1">{step.text}</p>
                <ul className="mt-4 space-y-1.5 text-sm">
                  {step.points.map((point) => (
                    <li key={point} className="flex gap-2 items-start text-fog">
                      <span className="text-mint mt-0.5" aria-hidden>✓</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={step.href}
                  className="mt-5 text-sm font-bold hover:underline"
                  style={{ color: step.color }}
                >
                  {step.cta} →
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* ── STARTERS ── */}
        <section className="max-w-6xl mx-auto px-5 py-10">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                Start from something real
              </h2>
              <p className="text-fog mt-2">
                Every starter opens a working page you can change and make your own.
              </p>
            </div>
            <Link href="/dashboard/new" className="btn btn-ghost btn-sm">
              See all starters →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STARTERS.map((starter) => (
              <Link
                key={starter.name}
                href={`/dashboard/new?template=${starter.template}`}
                className="card card-hover p-4 flex flex-col focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-2"
              >
                <MockPage kind={starter.kind} accent={starter.accent} />
                <h3 className="mt-3 font-bold">{starter.name}</h3>
                <p className="mt-1 text-xs text-fog leading-relaxed flex-1">{starter.text}</p>
                <p className="mt-3 flex items-center gap-2 text-[11px] text-fog">
                  <span
                    className="rounded-md border px-1.5 py-0.5"
                    style={{ color: starter.accent, borderColor: `${starter.accent}55` }}
                  >
                    {starter.level}
                  </span>
                  <span>≈ {starter.time}</span>
                </p>
              </Link>
            ))}
          </div>
        </section>

        <div className="px-5">
          <PrivacyNote />
        </div>

        {/* ── CTA ── */}
        <section className="max-w-4xl mx-auto px-5 pb-10 pt-14 text-center">
          <h2 className="text-4xl md:text-5xl font-black tracking-tight leading-tight">
            Your first website is
            <br />
            <span className="grad-text">ten minutes away.</span>
          </h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard/new" className="btn btn-primary text-base px-8 py-3.5">
              Start Building
            </Link>
            <Link href="/learn" className="btn btn-ghost text-base px-8 py-3.5">
              Browse lessons
            </Link>
          </div>
          <p className="text-xs text-fog/70 mt-4">
            Build in the browser · Your images stay on your device
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
