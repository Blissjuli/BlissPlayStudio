"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import CinematicPreview from "@/components/dashboard/CinematicPreview";
import { listPublishedGames, incrementPlays, likeGame } from "@/lib/gallery";
import type { PublishedGame } from "@/lib/types";

export default function GalleryPage() {
  const [games, setGames] = useState<PublishedGame[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listPublishedGames().then((g) => { setGames(g); setLoading(false); });
  }, []);

  const play = async (g: PublishedGame) => {
    await incrementPlays(g.id);
    setGames((prev) => prev.map((x) => x.id === g.id ? { ...x, playCount: x.playCount + 1 } : x));
  };

  const like = async (g: PublishedGame) => {
    await likeGame(g.id);
    setGames((prev) => prev.map((x) => x.id === g.id ? { ...x, likes: x.likes + 1 } : x));
  };

  return (
    <>
      <SiteHeader />
      <main className="w-full px-5 sm:px-8 xl:px-10 py-12 min-h-[70vh]">
        <h1 className="text-4xl font-black tracking-tight slide-up">Legacy community games</h1>
        <p className="text-fog mt-2 mb-10 max-w-2xl slide-up" style={{ animationDelay: "60ms" }}>
          An archive of games made with the earlier game lessons. They still run
          as real HTML, CSS and JavaScript. New projects start as websites in the
          Builder or Code Lab.
        </p>

        {loading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1,2,3].map((i) => (
              <div key={i} className="card p-5 animate-pulse">
                <div className="aspect-video rounded-lg bg-white/5 mb-3" />
                <div className="h-4 bg-white/5 rounded w-2/3 mb-2" />
                <div className="h-3 bg-white/5 rounded w-1/2" />
              </div>
            ))}
          </div>
        )}

        {!loading && games.length === 0 && (
          <div className="card p-12 text-left">
            <div className="text-5xl mb-4">🌍</div>
            <h3 className="font-bold text-lg mb-2">No published games yet</h3>
            <p className="text-sm text-fog mb-5">Be the first to share your creation with the world!</p>
            <Link href="/dashboard" className="btn btn-primary">Go build something</Link>
          </div>
        )}

        {!loading && games.length > 0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {games.map((g) => (
              <div key={g.id} className="card card-hover overflow-hidden flex flex-col">
                <Link href={`/gallery/${g.id}`} className="block group">
                  <CinematicPreview doc={g.doc} height={150} />
                </Link>
                <div className="p-4 flex-1 flex flex-col">
                  <Link href={`/gallery/${g.id}`}>
                    <h3 className="font-bold truncate hover:text-accent transition">
                      {g.title}
                      {g.isSystemDemo && (
                        <span className="ml-2 inline-block align-middle text-[10px] uppercase tracking-wide text-accent bg-accent/10 border border-accent/30 rounded-full px-2 py-0.5">
                          Demo
                        </span>
                      )}
                    </h3>
                  </Link>
                  <p className="text-xs text-fog mt-1">by {g.authorName}</p>
                  <p className="text-xs text-fog mt-0.5">{g.description}</p>
                  <div className="flex items-center gap-3 mt-3 pt-3 border-t border-line/60 text-xs text-fog">
                    <button onClick={() => play(g)} className="hover:text-mint transition">
                      ▶ {g.playCount}
                    </button>
                    <button onClick={() => like(g)} className="hover:text-rose transition">
                      ♥ {g.likes}
                    </button>
                    <span className="ml-auto">{new Date(g.publishedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
