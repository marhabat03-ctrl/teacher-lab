"use client";

import { useState } from "react";
import { Music, X } from "lucide-react";

/**
 * Background music for games, played from YouTube itself (the official embedded player, kept
 * visible as YouTube requires). Nothing is copied to this site. It is mounted only after the
 * student taps «Бастау», so browsers allow it to start; on iPhone a tap on ▶ may still be needed.
 * The video can be changed with NEXT_PUBLIC_GAME_MUSIC_YOUTUBE_ID.
 */
const VIDEO_ID = process.env.NEXT_PUBLIC_GAME_MUSIC_YOUTUBE_ID || "azYCSJdY3GM";

export function GameMusic() {
  const [open, setOpen] = useState(true);
  if (!VIDEO_ID) return null;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-[13px] font-bold text-white shadow-lift">
        <Music className="h-4 w-4" /> Әуенді қосу
      </button>
    );
  }
  const src = `https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&loop=1&playlist=${VIDEO_ID}&playsinline=1&rel=0&modestbranding=1`;
  return (
    <div className="fixed bottom-4 right-4 z-40 w-[240px] overflow-hidden rounded-2xl border-4 border-white bg-black shadow-lift">
      <div className="flex items-center justify-between bg-forest px-3 py-1.5 text-[12px] font-bold text-white">
        <span className="inline-flex items-center gap-1.5"><Music className="h-3.5 w-3.5" /> Ойын әуені</span>
        <button type="button" onClick={() => setOpen(false)} aria-label="Әуенді өшіру" className="rounded p-0.5 hover:bg-white/15"><X className="h-4 w-4" /></button>
      </div>
      <iframe
        src={src}
        title="Ойын әуені (YouTube)"
        className="aspect-video w-full"
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
      />
      <p className="bg-white px-3 py-1 text-[10.5px] leading-snug text-ink-muted">Дыбыс шықпаса, ▶ батырмасын басыңыз.</p>
    </div>
  );
}
