import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";

const AUDIENCE = [
  { emoji: "👦", title: "Kids", text: "Drag-and-drop simple enough for a first grader." },
  { emoji: "🎓", title: "Students", text: "Every block maps to real HTML, CSS & JS you can read." },
  { emoji: "🧑‍💻", title: "Aspiring devs", text: "Export standalone games. Study the generated source." },
  { emoji: "👩‍🏫", title: "Teachers", text: "Missions, XP and progress tracking built in." },
];

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main className="overflow-hidden">
        {/* ── HERO ── */}
        <section className="max-w-6xl mx-auto px-5 pt-20 pb-16 text-center">
          <div className="chip mx-auto mb-6 slide-up">🎮 No setup · Runs in your browser · Free to start</div>
          <h1
            className="text-5xl md:text-7xl font-black leading-[1.04] tracking-tight slide-up"
            style={{ animationDelay: "60ms" }}
          >
            Build games.
            <br />
            <span className="grad-text">Understand the code behind them.</span>
          </h1>
          <p
            className="mt-6 text-lg md:text-xl text-fog max-w-2xl mx-auto leading-relaxed slide-up"
            style={{ animationDelay: "120ms" }}
          >
            BlissPlay Studio is a visual game builder with a twist: every drag,
            color and rule you add generates <strong className="text-snow">real HTML, CSS and JavaScript</strong> you can read, learn from and export.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3 slide-up" style={{ animationDelay: "180ms" }}>
            <Link href="/dashboard" className="btn btn-primary text-base px-7 py-3.5">
              🚀 Start building free
            </Link>
            <Link href="/learn" className="btn btn-ghost text-base px-7 py-3.5">
              📚 Explore lessons
            </Link>
          </div>

          {/* ── VISUAL → CODE SHOWCASE ── */}
          <div
            className="mt-16 card grad-border p-5 md:p-8 text-left slide-up floaty"
            style={{ animationDelay: "240ms", animationDuration: "7s" }}
          >
            <div className="grid md:grid-cols-2 gap-5 items-stretch">
              <div className="rounded-xl border border-line bg-panel p-5">
                <div className="label mb-3">You drag</div>
                <div className="space-y-2.5 text-sm font-semibold">
                  <div className="flex items-center gap-2 rounded-lg bg-white/5 border border-line px-3 py-2.5">
                    <span>🕹️</span> Player → stage
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-white/5 border border-line px-3 py-2.5 pl-8">
                    <span>🎨</span> Color → <span className="inline-block w-4 h-4 rounded-full" style={{ background: "#22d3ee" }} /> cyan
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-white/5 border border-line px-3 py-2.5 pl-8">
                    <span>⌨️</span> When Arrow Right → Move → 220 px/s
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-line bg-[#0a0a14] p-5 codeblock overflow-x-auto">
                <div className="label mb-3">BlissPlay writes</div>
                <pre className="whitespace-pre">
                  <code>
                    <span className="tok-com">// player.vx — real physics, real JS</span>{"\n"}
                    <span className="tok-kw">holdKey</span>(<span className="tok-str">&quot;right&quot;</span>,{" "}
                    <span className="tok-kw">function</span> (dt) {"{"}{"\n"}
                    {"  "}player.<span className="tok-prop">vx</span> = <span className="tok-num">220</span>;{"\n"}
                    {"});"}
                  </code>
                </pre>
                <pre className="whitespace-pre mt-3">
                  <code>
                    <span className="tok-com">/* #player — real CSS */</span>{"\n"}
                    <span className="tok-tag">#player</span> {"{"}{" "}
                    <span className="tok-prop">background</span>: <span className="tok-num">#22d3ee</span>;{" "}
                    <span className="tok-prop">border-radius</span>: <span className="tok-num">14px</span>;{"}"}
                  </code>
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* ── HOW IT WORKS ── */}
        <section className="max-w-6xl mx-auto px-5 py-16">
          <h2 className="text-3xl md:text-4xl font-extrabold text-center tracking-tight">
            Drag → Drop → Customize → Add Logic → <span className="grad-text">See the code</span>
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            {[
              { n: "01", t: "Build visually", d: "Drag players, enemies, platforms and coins onto a professional game stage.", e: "🧱" },
              { n: "02", t: "Add real logic", d: "Connect events to actions: key presses, collisions, score, health, win & lose.", e: "⚡" },
              { n: "03", t: "Preview instantly", d: "Press play. Your game runs in a safe sandbox with friendly error hints.", e: "▶️" },
              { n: "04", t: "Read the source", d: "Open HTML / CSS / JS tabs to see exactly what your blocks created.", e: "💻" },
            ].map((s) => (
              <div key={s.n} className="card card-hover p-6">
                <div className="text-3xl mb-3">{s.e}</div>
                <div className="text-xs font-black text-accent mb-1.5 tracking-widest">{s.n}</div>
                <h3 className="font-bold text-base mb-2">{s.t}</h3>
                <p className="text-sm text-fog leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── DIFFERENCE ── */}
        <section className="max-w-6xl mx-auto px-5 py-10">
          <div className="card grad-border p-8 md:p-12 grid md:grid-cols-2 gap-10 items-center">
            <div>
              <div className="chip mb-4">Not another Scratch clone</div>
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">
                Other tools hide the code.
                <br />
                <span className="grad-text">We hand it to you.</span>
              </h2>
              <p className="text-fog mt-5 leading-relaxed">
                Scratch-style builders stop where programming begins. BlissPlay is the bridge:
                the visual editor is the on-ramp, the Code View is the destination. Learn by building,
                understand by reading, grow by exporting into the real web.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm">
                {[
                  "Every visual action produces genuine HTML / CSS / JavaScript",
                  "Beginner-friendly errors: «Your Player has no movement action connected»",
                  "One-click export to a standalone .html file that runs anywhere",
                ].map((li) => (
                  <li key={li} className="flex gap-2.5 items-start">
                    <span className="text-mint mt-0.5">✓</span>
                    <span className="text-fog">{li}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative h-72 hidden md:block">
              <div className="absolute inset-x-8 top-6 bottom-0 rounded-2xl bg-gradient-to-br from-accent/30 to-cyan/10 border border-line rotate-2" />
              <div className="absolute inset-x-4 top-3 bottom-2 rounded-2xl glass p-6 -rotate-1">
                <div className="label mb-4">The journey</div>
                <div className="space-y-3 text-sm font-bold">
                  {["LEARN", "BUILD", "PLAY", "UNDERSTAND CODE", "CREATE", "PUBLISH"].map((step, i) => (
                    <div key={step} className="flex items-center gap-3">
                      <span
                        className="w-7 h-7 rounded-lg grid place-items-center text-xs font-black"
                        style={{
                          background: `linear-gradient(135deg, rgba(124,92,255,${0.35 + i * 0.11}), rgba(34,211,238,${0.15 + i * 0.13}))`,
                        }}
                      >
                        {i + 1}
                      </span>
                      <span className={i === 3 ? "grad-text text-base" : ""}>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── AUDIENCES ── */}
        <section className="max-w-6xl mx-auto px-5 py-14">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {AUDIENCE.map((a) => (
              <div key={a.title} className="card card-hover p-6 text-center">
                <div className="text-4xl mb-3">{a.emoji}</div>
                <h3 className="font-bold mb-1.5">{a.title}</h3>
                <p className="text-sm text-fog leading-relaxed">{a.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="max-w-4xl mx-auto px-5 pb-8 pt-6 text-center">
          <h2 className="text-4xl md:text-5xl font-black tracking-tight leading-tight">
            Your first game is
            <br />
            <span className="grad-text">ten minutes away.</span>
          </h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="btn btn-primary text-base px-8 py-3.5">
              Create free account
            </Link>
            <Link href="/templates" className="btn btn-ghost text-base px-8 py-3.5">
              Browse templates
            </Link>
          </div>
          <p className="text-xs text-fog/70 mt-4">Free forever tier · Works offline · No credit card</p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
