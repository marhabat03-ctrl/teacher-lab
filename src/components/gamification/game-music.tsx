"use client";

import { useState } from "react";
import { Music, X } from "lucide-react";

/**
 * Background music for games, played from YouTube itself (the official embedded player, kept
 * visible as YouTube requires). Nothing is copied to this site. Rendered by the games-section
 * layout, so it keeps playing across the list and the games. Browsers may block autoplay with
 * sound until the visitor interacts with the page; on iPhone a tap on ▶ may be needed.
 * The video can be changed with NEXT_PUBLIC_GAME_MUSIC_YOUTUBE_ID.
 */
const VIDEO_ID = process.env.NEXT_PUBLIC_GAME_MUSIC_YOUTUBE_ID || "azYCSJdY3GM";

export function GameMusic() {
  const [open, setOpen] = useState(true);
  if (!VIDEO_ID) return null;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="fixed bottom-20 right-3 z-40 inline-flex items-center gap-1.5 rounded-full bg-forest px-3 py-1.5 text-[12px] font-bold text-white shadow-lift sm:bottom-4">
        <Music className="h-4 w-4" /> Әуенді қосу
      </button>
    );
  }
  const src = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&loop=1&playlist=${VIDEO_ID}&playsinline=1&rel=0&modestbranding=1&controls=1`;
  // Compact player: small enough not to cover the answers, still visible as YouTube requires.
  return (
    <div className="fixed bottom-20 right-3 z-40 w-[150px] overflow-hidden rounded-xl border-2 border-white bg-black shadow-lift sm:bottom-4">
      <iframe
        src={src}
        title="Ойын әуені (YouTube)"
        className="block aspect-video w-full"
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
      />
      <button type="button" onClick={() => setOpen(false)} aria-label="Әуенді өшіру" className="absolute right-1 top-1 rounded-full bg-black/60 p-0.5 text-white hover:bg-black/80">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
