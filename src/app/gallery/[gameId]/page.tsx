"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import { generateCode } from "@/lib/codegen";
import { listPublishedGames, incrementPlays } from "@/lib/gallery";
import type { PublishedGame } from "@/lib/types";

export default function PlayPage() {
  const params = useParams<{ gameId: string }>();
  const [game, setGame] = useState<PublishedGame | null>(null);
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.gameId) return;
    listPublishedGames().then((all) => {
      const found = all.find((g) => g.id === params.gameId);
      if (found) {
        setGame(found);
        const bundle = generateCode(found.doc);
        setCode(bundle.fullDocument);
        incrementPlays(found.id).catch(() => {});
      }
    });
  }, [params?.gameId]);

  return (
    <>
      <SiteHeader />
      <div className="min-h-[80vh] flex flex-col">
        {!game && (
          <div className="flex-1 flex items-start justify-start px-5 sm:px-8 xl:px-10 py-10">
            <div className="text-left">
              <div className="text-4xl mb-3 animate-pulse">🎮</div>
              <p className="text-fog text-sm">Loading game…</p>
            </div>
          </div>
        )}

        {game && (
          <>
            <div className="glass border-b border-line px-5 sm:px-8 xl:px-10 py-2.5 flex items-center gap-3 shrink-0">
              <Link href="/gallery" className="btn btn-ghost btn-sm">← Gallery</Link>
              <span className="font-extrabold text-sm truncate">{game.title}</span>
              <span className="chip">by {game.authorName}</span>
              <span className="chip">▶ {game.playCount}</span>
            </div>
            <div className="flex-1 flex items-start justify-start px-5 sm:px-8 xl:px-10 py-6 bg-[#050509]">
              {code && (
                <iframe
                  title={game.title}
                  sandbox="allow-scripts"
                  srcDoc={code}
                  className="rounded-xl border border-line shadow-2xl bg-black"
                  style={{
                    width: `${game.doc.stage.width}px`,
                    height: `${game.doc.stage.height}px`,
                    maxWidth: "100%",
                  }}
                />
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
