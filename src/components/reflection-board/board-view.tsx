"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Lock, LockOpen, Maximize2, Minimize2, Trash2, X } from "lucide-react";
import { ConfirmSubmit } from "@/components/ui/client";
import { cn } from "@/lib/utils";
import { deleteBoard, deleteNote, setBoardOpen } from "@/lib/actions/reflection-boards";
import { OrnamentBadge, ornamentById } from "./ornaments";

export interface BoardNote { id: string; ornament: number; author_name: string; text: string; created_at: string }
interface BoardInfo { id: string; code: string; title: string; prompt: string; isOpen: boolean }

const POLL_MS = 4000;
/** Stable small tilt per note so the board looks hand-placed. */
const tilt = (id: string) => {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 17) - 8) * 1.2;
};
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("kk-KZ", { hour: "2-digit", minute: "2-digit" });

export function BoardView({ board, url, qrSvg, initialNotes }: { board: BoardInfo; url: string; qrSvg: string; initialNotes: BoardNote[] }) {
  const [notes, setNotes] = useState(initialNotes);
  const [isOpen, setIsOpen] = useState(board.isOpen);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<number | null>(null);
  const [full, setFull] = useState(false);
  const [copied, setCopied] = useState(false);
  const known = useRef(new Set(initialNotes.map((n) => n.id)));
  const root = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/reflection-board/${board.id}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { isOpen: boolean; notes: BoardNote[] };
      const added = data.notes.filter((n) => !known.current.has(n.id)).map((n) => n.id);
      known.current = new Set(data.notes.map((n) => n.id));
      if (added.length) setFresh(new Set(added));
      setNotes(data.notes);
      setIsOpen(data.isOpen);
    } catch {
      /* offline for a moment — the next poll retries */
    }
  }, [board.id]);

  useEffect(() => {
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, POLL_MS);
    return () => window.clearInterval(t);
  }, [refresh]);

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  useEffect(() => {
    if (selected === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
      if (e.key === "ArrowRight") setSelected((s) => (s === null ? s : (s + 1) % notes.length));
      if (e.key === "ArrowLeft") setSelected((s) => (s === null ? s : (s - 1 + notes.length) % notes.length));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [selected, notes.length]);

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root.current?.requestFullscreen?.();
  };
  const note = selected !== null ? notes[selected] : null;

  return (
    <div ref={root} className={cn("rounded-3xl border border-line bg-[#FBF7EE] p-4 text-[#1F3A5F] shadow-card sm:p-6", full && "flex h-screen flex-col overflow-auto rounded-none border-0 p-6")}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#C8643B]">Рефлексия тақтасы · {notes.length} пікір</p>
          <h1 className={cn("mt-1 font-bold leading-tight", full ? "text-[34px]" : "text-[24px]")}>{board.title}</h1>
          {board.prompt && <p className={cn("mt-1 max-w-3xl text-[#1F3A5F]/80", full ? "text-[20px]" : "text-[15px]")}>{board.prompt}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form action={async (fd) => { await setBoardOpen(fd); await refresh(); }}>
            <input type="hidden" name="id" value={board.id} />
            <input type="hidden" name="open" value={isOpen ? "0" : "1"} />
            <button type="submit" className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[13px] font-semibold transition", isOpen ? "border-[#2A9D8F] bg-[#2A9D8F]/10 text-[#1d7268]" : "border-[#C8643B] bg-[#C8643B]/10 text-[#9c4a29]")}>
              {isOpen ? <LockOpen className="h-4 w-4" /> : <Lock className="h-4 w-4" />} {isOpen ? "Қабылдап тұр" : "Жабық"}
            </button>
          </form>
          <button type="button" onClick={toggleFull} className="inline-flex items-center gap-1.5 rounded-full border border-[#1F3A5F]/25 bg-white px-3 py-2 text-[13px] font-semibold transition hover:border-[#1F3A5F]">
            {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />} {full ? "Шығу" : "Толық экран"}
          </button>
        </div>
      </header>

      <div className={cn("grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]", full && "flex-1")}>
        <section
          aria-label="Пікірлер"
          className={cn("relative min-h-[380px] rounded-2xl border-2 border-dashed border-[#EAD9B8] bg-white p-4 sm:p-6", full && "min-h-0")}
        >
          {notes.length === 0 ? (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 text-center text-[#1F3A5F]/70">
              <div className="flex -space-x-3">{[0, 7, 17].map((i) => <OrnamentBadge key={i} id={i} size={54} className="opacity-60" />)}</div>
              <p className="max-w-sm text-[15px]">QR кодты телефонмен сканерлеп, оюды таңдап, пікір қалдырыңыз. Пікірлер осы жерге ою болып түседі.</p>
            </div>
          ) : (
            <ul className="flex flex-wrap content-start gap-3 sm:gap-4">
              {notes.map((n, i) => (
                <li key={n.id} className={cn(fresh.has(n.id) && "animate-pop")}>
                  <button
                    type="button"
                    onClick={() => setSelected(i)}
                    title={ornamentById(n.ornament).name}
                    aria-label={`${ornamentById(n.ornament).name}${n.author_name ? ` · ${n.author_name}` : ""} — пікірді ашу`}
                    className="block rounded-full transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2A9D8F]"
                    style={{ transform: `rotate(${tilt(n.id)}deg)` }}
                  >
                    <OrnamentBadge id={n.ornament} size={full ? 120 : 88} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="flex flex-col items-center gap-3 rounded-2xl border border-[#EAD9B8] bg-white p-4 text-center lg:self-start">
          <p className="text-[13px] font-semibold">Сканерлеп, пікір қалдырыңыз</p>
          <div className="w-full max-w-[220px] [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          <p className="text-[12px] text-[#1F3A5F]/70">немесе сайтқа кіріп, кодты теріңіз</p>
          <p className="font-mono text-[28px] font-bold tracking-[0.2em]">{board.code}</p>
          <button
            type="button"
            onClick={() => { void navigator.clipboard?.writeText(url).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1600); }); }}
            className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#1F3A5F]/20 px-3 py-1.5 text-[12px] font-semibold hover:border-[#1F3A5F]"
          >
            <Copy className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{copied ? "Сілтеме көшірілді" : "Сілтемені көшіру"}</span>
          </button>
          {!full && (
            <form action={deleteBoard} className="mt-2">
              <input type="hidden" name="id" value={board.id} />
              <ConfirmSubmit label="Тақтаны жою" confirmLabel="Иә, жою" variant="ghost" size="sm" />
            </form>
          )}
        </aside>
      </div>

      {note && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F3A5F]/55 p-4" role="dialog" aria-modal="true" aria-label="Пікір" onClick={() => setSelected(null)}>
          <div className="relative w-full max-w-lg animate-pop rounded-3xl bg-white p-6 text-center text-[#1F3A5F] shadow-lift" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setSelected(null)} aria-label="Жабу" className="absolute right-3 top-3 rounded-full p-2 hover:bg-[#F7F0E1]"><X className="h-5 w-5" /></button>
            <OrnamentBadge id={note.ornament} size={112} className="mx-auto" />
            <p className="mt-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[#C8643B]">{ornamentById(note.ornament).name}</p>
            <p className="mt-1 text-[14px] font-semibold">{note.author_name || "Аты көрсетілмеген"} · {timeOf(note.created_at)}</p>
            <p className={cn("mt-4 whitespace-pre-wrap break-words text-left leading-relaxed", full ? "text-[22px]" : "text-[17px]")}>{note.text}</p>
            <div className="mt-6 flex items-center justify-between gap-2">
              <button type="button" aria-label="Алдыңғы пікір" onClick={() => setSelected((selected! - 1 + notes.length) % notes.length)} className="rounded-full border border-[#EAD9B8] p-2 hover:bg-[#F7F0E1]"><ChevronLeft className="h-5 w-5" /></button>
              <form action={async (fd) => { await deleteNote(fd); setSelected(null); await refresh(); }}>
                <input type="hidden" name="id" value={note.id} />
                <button type="submit" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold text-[#9c4a29] hover:bg-[#C8643B]/10"><Trash2 className="h-4 w-4" /> Пікірді жою</button>
              </form>
              <button type="button" aria-label="Келесі пікір" onClick={() => setSelected((selected! + 1) % notes.length)} className="rounded-full border border-[#EAD9B8] p-2 hover:bg-[#F7F0E1]"><ChevronRight className="h-5 w-5" /></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
