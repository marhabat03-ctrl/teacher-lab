"use client";

import { useState } from "react";
import { Music2, Play } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { stopMusic } from "@/lib/sound";

/** «Мен қазақпын» — dombyra performance by Ерболат Құдайберген, played from YouTube (not hosted here). */
const VIDEO_ID = "azYCSJdY3GM";

export function SongCard() {
  const [open, setOpen] = useState(false);
  return (
    <Card className="mt-6">
      <CardHeader><CardTitle className="flex items-center gap-2"><Music2 className="h-4 w-4 text-gold" /> Домбырамен тыңдаңыз</CardTitle></CardHeader>
      <CardBody>
        <p className="mb-3 text-[13px] text-ink-muted">«Мен қазақпын» — Ерболат Құдайберген</p>
        <div className="relative aspect-video overflow-hidden rounded-xl bg-forest">
          {open ? (
            <iframe
              className="absolute inset-0 h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&playsinline=1&rel=0`}
              title="Ерболат Құдайберген — Мен қазақпын"
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <button
              type="button"
              // Loads YouTube only on tap; the game's own background tune stops so the two don't overlap.
              onClick={() => { stopMusic(); setOpen(true); }}
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white transition hover:bg-forest/90"
              aria-label="«Мен қазақпын» әнін ойнату"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-forest shadow-lg"><Play className="ml-1 h-7 w-7" /></span>
              <span className="text-[13px] font-semibold">Тыңдау</span>
            </button>
          )}
        </div>
        <a href={`https://youtu.be/${VIDEO_ID}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-[12px] font-semibold text-forest hover:underline">YouTube-та ашу</a>
      </CardBody>
    </Card>
  );
}
