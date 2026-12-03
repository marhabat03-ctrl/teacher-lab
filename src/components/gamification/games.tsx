"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Heart, Loader2, Timer, Trophy, X } from "lucide-react";
import { checkPair, checkStep, type StepProgress } from "@/lib/actions/assignments";
import type { ClientOption, ClientQuestion } from "@/lib/scoring/grade";
import { AsyqIcon } from "@/components/brand/edu-art";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { cheer, isMuted, playSound, setMuted } from "@/lib/sound";
import { Volume2, VolumeX } from "lucide-react";

const QUESTION_SECONDS = 25;

/* ════════════ Shared: one-question-at-a-time engine with instant server check ════════════ */

function useStepGame(attemptId: string, questions: ClientQuestion[], progress: StepProgress, onFinish: () => void) {
  // Resume a reloaded attempt: answers already locked on the server are replayed, play continues at the first open question.
  const resumeAt = (() => { const i = questions.findIndex((x) => !(x.id in progress)); return i === -1 ? questions.length : i; })();
  const [index, setIndex] = useState(Math.min(resumeAt, Math.max(0, questions.length - 1)));
  const [picked, setPicked] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<{ correct: boolean; feedback: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(QUESTION_SECONDS);
  const [history, setHistory] = useState<boolean[]>(() => questions.slice(0, resumeAt).map((x) => progress[x.id].correct));
  const q = questions[index];
  const finishedOnLoad = useRef(false);

  useEffect(() => {
    // Every question was answered before the reload — go straight to the result.
    if (questions.length > 0 && resumeAt >= questions.length && !finishedOnLoad.current) {
      finishedOnLoad.current = true;
      onFinish();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function answer(choice: number) {
    if (busy || verdict || !q) return;
    setBusy(true);
    setError(null);
    setPicked(choice);
    const r = await checkStep(attemptId, q.id, choice);
    setBusy(false);
    if (!r.ok) {
      setPicked(null);
      return setError(r.error ?? "Қате");
    }
    // The server already had an answer for this question: show that locked answer, not the new tap.
    if (r.already && typeof r.choice === "number") setPicked(r.choice);
    playSound(r.correct ? "correct" : "wrong");
    setVerdict({ correct: !!r.correct, feedback: r.correct ? "Дұрыс!" : r.solution ?? "Қате" });
    setHistory((h) => (h.length > index ? h : [...h, !!r.correct]));
  }

  useEffect(() => {
    if (verdict || busy || error || resumeAt >= questions.length) return;
    if (left <= 0) {
      answer(-1);
      return;
    }
    if (left <= 5) playSound("tick");
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, verdict, busy, error]);

  function next() {
    if (index + 1 >= questions.length) return onFinish();
    setIndex((i) => i + 1);
    setPicked(null);
    setVerdict(null);
    setError(null);
    setLeft(QUESTION_SECONDS);
  }

  return { q, index, picked, verdict, busy, error, left, history, answer, next, finish: onFinish };
}

function OptionsGrid({ q, picked, verdict, busy, onPick }: { q: ClientQuestion; picked: number | null; verdict: { correct: boolean } | null; busy: boolean; onPick: (i: number) => void }) {
  const options = q.payload.options as string[];
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {options.map((o, i) => (
        <button
          key={i}
          type="button"
          disabled={busy || !!verdict}
          onClick={() => onPick(i)}
          className={cn(
            "rounded-xl border-2 px-4 py-3 text-left text-[14px] font-medium transition active:scale-[0.98]",
            picked === i && verdict?.correct && "animate-pop border-forest bg-forest text-white",
            picked === i && verdict && !verdict.correct && "animate-shake border-[#c9867b] bg-[#fbf0ee]",
            picked !== i && ["border-[#4D96FF]/40 bg-[#EEF5FF] hover:border-[#4D96FF]", "border-[#6BCB77]/40 bg-[#EFFAF1] hover:border-[#6BCB77]", "border-[#FF9F45]/40 bg-[#FFF4E8] hover:border-[#FF9F45]", "border-[#C77DFF]/40 bg-[#F7EEFF] hover:border-[#C77DFF]"][i % 4],
            picked === i && !verdict && "border-gold bg-gold-50",
          )}
        >
          <span className={cn("mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-extrabold text-white", ["bg-[#4D96FF]", "bg-[#6BCB77]", "bg-[#FF9F45]", "bg-[#C77DFF]"][i % 4])}>{String.fromCharCode(65 + i)}</span>{o}
        </button>
      ))}
    </div>
  );
}

function TimerBadge({ left }: { left: number }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[14px] font-bold", left <= 5 ? "bg-[#fbf0ee] text-[#9b3b2f]" : "bg-canvas text-forest")}>
      <Timer className="h-4 w-4" />{left}с
    </span>
  );
}

/* ════════════ Sound toggle ════════════ */

export function SoundToggle() {
  const [muted, setM] = useState(false);
  useEffect(() => setM(isMuted()), []);
  return (
    <button type="button" onClick={() => { setMuted(!muted); setM(!muted); if (muted) playSound("tap"); }}
      className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[12.5px] font-bold text-ink shadow-sm ring-1 ring-black/5" aria-pressed={!muted}>
      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}{muted ? "Дыбыс өшік" : "Дыбыс"}
    </button>
  );
}

/* ════════════ «Арқан тартыс» — cartoon tug of war in the steppe ════════════ */

const SKIN = ["#F4C7A1", "#E8B48A", "#F7D2B3"];

/** Cartoon kid with a tюбетейка (taqiya); faces right (team A) or left (team B). */
function Kid({ x, shirt, hat, dir, cheer }: { x: number; shirt: string; hat: string; dir: 1 | -1; cheer: boolean }) {
  const skin = SKIN[Math.abs(x) % 3];
  return (
    <g transform={`translate(${x} 0) scale(${dir} 1)`}>
      <g className={cheer ? "animate-hop" : ""}>
        <ellipse cx="0" cy="146" rx="18" ry="4" fill="#000" opacity="0.15" />
        <path d="M-6 112 L-14 142 M6 112 L2 142" stroke="#3A3A5C" strokeWidth="7" strokeLinecap="round" />
        <path d="M-15 142 h-6 M2 142 h6" stroke="#5B3A29" strokeWidth="6" strokeLinecap="round" />
        <rect x="-14" y="76" width="26" height="40" rx="11" fill={shirt} stroke="#2B2B40" strokeWidth="2.5" />
        <path d="M-1 82 L22 96" stroke={SKIN[0]} strokeWidth="7" strokeLinecap="round" />
        <path d="M-1 92 L22 98" stroke={skin} strokeWidth="7" strokeLinecap="round" />
        <circle cx="0" cy="58" r="19" fill={skin} stroke="#2B2B40" strokeWidth="2.5" />
        <path d="M-19 54 Q-18 34 0 34 Q18 34 19 54 Q10 46 0 46 Q-10 46 -19 54 Z" fill={hat} stroke="#2B2B40" strokeWidth="2.5" />
        <path d="M-12 44 l4 -4 l4 4 l4 -4 l4 4 l4 -4" stroke="#FFE27A" strokeWidth="2" fill="none" />
        <circle cx="7" cy="58" r="2.6" fill="#2B2B40" />
        <circle cx="-3" cy="58" r="2.6" fill="#2B2B40" />
        <circle cx="12" cy="65" r="3.5" fill="#FF8FA3" opacity="0.7" />
        <path d={cheer ? "M-2 66 Q5 74 11 66" : "M0 68 Q5 70 10 67"} stroke="#2B2B40" strokeWidth="2.4" fill={cheer ? "#fff" : "none"} strokeLinecap="round" />
      </g>
    </g>
  );
}

type StepGameProps = { attemptId: string; questions: ClientQuestion[]; progress?: StepProgress; onFinish: () => void };

export function ArqanGame({ attemptId, questions, progress = {}, onFinish }: StepGameProps) {
  const [shout, setShout] = useState(1);
  const g = useStepGame(attemptId, questions, progress, onFinish);
  const step = 100 / Math.max(2, Math.ceil(questions.length / 1.5));
  const position = Math.max(-100, Math.min(100, g.history.reduce((p, ok) => p + (ok ? step : -step), 0)));
  const shift = -position * 1.4; // negative = towards our team (left)
  const last = g.history[g.history.length - 1];
  const cheerA = !!g.verdict && last === true;
  const cheerB = !!g.verdict && last === false;
  useEffect(() => {
    cheer();
  }, []);
  useEffect(() => {
    if (g.verdict?.correct) {
      setTimeout(() => cheer(), 350);
      setShout((n) => n + 1);
    }
  }, [g.verdict]);

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-3xl border-4 border-white shadow-lift">
        <div className="relative bg-gradient-to-b from-[#7EC8F2] via-[#BFE6FB] to-[#E9F7FF] px-3 pt-3">
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="rounded-full bg-[#2D9CDB] px-3 py-1 text-[12.5px] font-extrabold text-white shadow">🔵 Сіздің команда</span>
            <div className="flex items-center gap-2"><TimerBadge left={g.left} /><SoundToggle /></div>
            <span className="rounded-full bg-[#EB5757] px-3 py-1 text-[12.5px] font-extrabold text-white shadow">Қарсылас 🔴</span>
          </div>
          {shout > 0 && (
            <div key={shout} className="pointer-events-none absolute inset-x-0 top-12 z-20 flex justify-center" aria-live="polite">
              <span className="animate-shout rounded-2xl bg-[#FFD93D] px-5 py-1.5 text-[26px] font-black tracking-wide text-[#C1121F] shadow-lg ring-4 ring-white sm:text-[34px]">АЛҒА! АЛҒА!</span>
            </div>
          )}
          <svg viewBox="0 0 520 190" className="relative -mt-4 w-full" role="img" aria-label="Арқан тартыс">
            <circle cx="460" cy="40" r="22" fill="#FFD93D" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M460 8 V0" transform={`rotate(${a} 460 40)`} stroke="#FFD93D" strokeWidth="4" strokeLinecap="round" />)}
            <g fill="#fff" opacity="0.95"><ellipse cx="90" cy="40" rx="30" ry="12" /><ellipse cx="112" cy="32" rx="20" ry="12" /><ellipse cx="300" cy="28" rx="26" ry="10" /></g>
            <path d="M0 120 Q120 92 260 118 T520 112 V190 H0 Z" fill="#8BD17C" />
            <path d="M0 140 Q140 124 280 142 T520 138 V190 H0 Z" fill="#6CBF5B" />
            <g transform="translate(380 74) scale(0.7)">
              <path d="M8 36 Q32 6 56 36 Z" fill="#FFF7E6" stroke="#8A5A3B" strokeWidth="2.5" /><rect x="8" y="36" width="48" height="20" fill="#fff" stroke="#8A5A3B" strokeWidth="2.5" />
              <path d="M8 42 H56" stroke="#E2574C" strokeWidth="4" /><path d="M26 56 V46 Q32 42 38 46 V56 Z" fill="#E2574C" />
            </g>
            <path d="M260 120 V170" stroke="#fff" strokeWidth="4" strokeDasharray="8 6" />
            <g style={{ transform: `translateX(${shift}px)`, transition: "transform .8s cubic-bezier(.3,1.6,.5,1)" }}>
              <path d="M40 96 Q260 104 480 96" stroke="#A0522D" strokeWidth="7" fill="none" strokeLinecap="round" />
              <path d="M40 96 Q260 104 480 96" stroke="#D99058" strokeWidth="3" fill="none" strokeDasharray="6 6" />
              <g transform="translate(260 100)"><path d="M0 0 V-34" stroke="#5B3A29" strokeWidth="3" /><path d="M0 -34 L26 -26 L0 -18 Z" fill="#FFD93D" stroke="#5B3A29" strokeWidth="2" /></g>
              <Kid x={70} shirt="#2D9CDB" hat="#9B51E0" dir={1} cheer={cheerA} />
              <Kid x={120} shirt="#27AE60" hat="#F2994A" dir={1} cheer={cheerA} />
              <Kid x={170} shirt="#56CCF2" hat="#EB5757" dir={1} cheer={cheerA} />
              <Kid x={350} shirt="#EB5757" hat="#2D9CDB" dir={-1} cheer={cheerB} />
              <Kid x={400} shirt="#F2994A" hat="#27AE60" dir={-1} cheer={cheerB} />
              <Kid x={450} shirt="#BB6BD9" hat="#F2C94C" dir={-1} cheer={cheerB} />
            </g>
          </svg>
        </div>
        <div className="flex justify-center gap-1.5 bg-[#6CBF5B] py-2">
          {questions.map((_, i) => (
            <span key={i} className={cn("h-3 w-3 rounded-full border-2 border-white", i < g.history.length ? (g.history[i] ? "bg-[#2D9CDB]" : "bg-[#EB5757]") : i === g.index ? "animate-pulse bg-[#FFD93D]" : "bg-white/40")} />
          ))}
        </div>
      </div>
      <QuestionCard g={g} total={questions.length} />
    </div>
  );
}

/* ════════════ «Асық ату» — colourful asyqs on the line, a red «сақа» ════════════ */

const DYES = ["#F7E9CC", "#FF6B6B", "#4D96FF", "#6BCB77", "#FFD93D", "#C77DFF", "#FF9F45"];

export function AsyqGame({ attemptId, questions, progress = {}, onFinish }: StepGameProps) {
  const g = useStepGame(attemptId, questions, progress, onFinish);
  const won = g.history.filter(Boolean).length;
  const lives = 3 - g.history.filter((x) => !x).length;
  useEffect(() => {
    if (g.verdict?.correct) playSound("asyq");
  }, [g.verdict]);

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-3xl border-4 border-white bg-gradient-to-b from-[#FFE8B6] via-[#F9D98F] to-[#E9BE6C] p-4 shadow-lift">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-white/85 px-3 py-1 text-[13px] font-extrabold text-[#8A4B1F] shadow-sm">🏆 Ұтылған асық: {won}/{questions.length}</span>
          <div className="flex items-center gap-2"><TimerBadge left={g.left} /><SoundToggle /></div>
          <span className="flex gap-0.5 rounded-full bg-white/85 px-2 py-1 shadow-sm" aria-label={`Өмір: ${Math.max(0, lives)}`}>
            {[0, 1, 2].map((i) => <Heart key={i} className={cn("h-5 w-5", i < lives ? "fill-[#FF4D6D] text-[#FF4D6D]" : "text-[#d9cfc0]")} />)}
          </span>
        </div>
        <div className="relative rounded-2xl bg-[#E8B866]/60 px-2 pb-4 pt-8 ring-2 ring-[#C98B3B]/40">
          <div className="absolute inset-x-6 top-[58%] h-1.5 rounded-full bg-white/80" aria-hidden />
          <div className="relative flex flex-wrap items-end justify-center gap-1.5">
            {questions.map((_, i) => {
              const knocked = i < g.history.length && g.history[i];
              const missed = i < g.history.length && !g.history[i];
              return (
                <svg key={i} viewBox="0 0 64 64" className={cn("h-14 w-14 drop-shadow sm:h-16 sm:w-16", knocked && "animate-fly-away", missed && "opacity-40 grayscale", i === g.index && !g.verdict && "animate-hop")} aria-hidden>
                  <AsyqIcon fill={DYES[i % DYES.length]} r={(i * 23) % 30 - 15} />
                </svg>
              );
            })}
          </div>
          <div className="mt-5 flex items-center justify-center gap-2">
            <svg viewBox="0 0 64 64" className={cn("h-16 w-16 drop-shadow-md", g.verdict?.correct && "animate-pop")} aria-hidden><AsyqIcon fill="#E63946" s={1} /></svg>
            <span className="rounded-full bg-white/85 px-3 py-1 text-[12.5px] font-bold text-[#8A4B1F]">Қызыл сақа — дұрыс жауап асықты сызықтан ұшырады!</span>
          </div>
        </div>
      </div>
      <QuestionCard g={g} total={questions.length} />
    </div>
  );
}

function QuestionCard({ g, total }: { g: ReturnType<typeof useStepGame>; total: number }) {
  if (!g.q) return null;
  return (
    <div className="rounded-2xl border border-[#ebe6da] bg-white p-6 shadow-card">
      <p className="mb-1 text-[12px] font-semibold uppercase tracking-wider text-gold-600">{g.index + 1} / {total}</p>
      <p className="mb-4 text-[16px] font-semibold leading-snug">{g.q.prompt}</p>
      <OptionsGrid q={g.q} picked={g.picked} verdict={g.verdict} busy={g.busy} onPick={g.answer} />
      {g.error && (
        <Notice tone="error" className="mt-4">
          <span className="flex flex-wrap items-center justify-between gap-3">
            <span>{g.error}</span>
            <Button size="sm" variant="outline" onClick={g.finish}>Аяқтау және нәтижені көру</Button>
          </span>
        </Notice>
      )}
      {g.verdict && (
        <div className={cn("mt-4 flex animate-fade-up flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-[13.5px]", g.verdict.correct ? "bg-forest-50 text-forest" : "bg-[#fbf0ee] text-[#8a352a]")}>
          <span className="flex-1"><b>{g.verdict.correct ? "Дұрыс! " : g.picked === -1 ? "Уақыт бітті. " : "Қате. "}</b>{!g.verdict.correct && g.verdict.feedback}</span>
          <Button size="sm" onClick={g.next}>{g.index + 1 >= total ? "Нәтижені көру" : "Келесі"}</Button>
        </div>
      )}
      {g.busy && <p className="mt-3 flex items-center gap-2 text-[12.5px] text-ink-muted"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Тексерілуде...</p>}
    </div>
  );
}

/* ════════════ «Жұп тап» — memory game with ornament card backs ════════════ */

export function MemoryGame({ attemptId, q, onDone, disabled }: { attemptId: string; q: ClientQuestion; onDone: (v: unknown) => void; disabled?: boolean }) {
  const left = q.payload.left as string[];
  const right = q.payload.right as ClientOption[];
  const cards = useMemo(() => {
    const all = [...left.map((t, i) => ({ key: `L${i}`, side: "L" as const, index: i, id: "", text: t })), ...right.map((r) => ({ key: `R${r.id}`, side: "R" as const, index: -1, id: r.id, text: r.text }))];
    // Deterministic interleave so the layout is stable across renders.
    return all.map((c, i) => ({ c, k: (i * 7919) % 97 })).sort((a, b) => a.k - b.k).map((x) => x.c);
  }, [left, right]);
  const [open, setOpen] = useState<string[]>([]);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [mistakes, setMistakes] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const finished = done.size === cards.length;
  const reported = useRef(false);

  useEffect(() => {
    if (finished && !reported.current) {
      reported.current = true;
      playSound("win");
      onDone({ done: true });
    }
  }, [finished, onDone]);

  async function flip(key: string) {
    if (busy || disabled || done.has(key) || open.includes(key) || open.length === 2) return;
    const nextOpen = [...open, key];
    playSound("flip");
    setOpen(nextOpen);
    if (nextOpen.length < 2) return;
    const [a, b] = nextOpen.map((k) => cards.find((c) => c.key === k)!);
    if (a.side === b.side) {
      playSound("wrong");
      setMistakes((m) => m + 1);
      setTimeout(() => setOpen([]), 800);
      return;
    }
    const l = a.side === "L" ? a : b;
    const r = a.side === "R" ? a : b;
    setBusy(true);
    const res = await checkPair(attemptId, q.id, l.index, r.id);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Қате");
      setOpen([]);
      return;
    }
    if (res.correct) {
      playSound("correct");
      setDone((d) => new Set([...d, a.key, b.key]));
      setOpen([]);
    } else {
      playSound("wrong");
      setMistakes((m) => m + 1);
      setTimeout(() => setOpen([]), 900);
    }
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <span className="rounded-full bg-[#6BCB77] px-3 py-1 font-extrabold text-white">🃏 Табылған жұп: {done.size / 2}/{left.length}</span>
        <SoundToggle />
        <span className="rounded-full bg-[#FFE3E3] px-3 py-1 font-bold text-[#C9184A]">Қате: {mistakes}</span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {cards.map((c) => {
          const visible = open.includes(c.key) || done.has(c.key);
          const backs = ["#4D96FF", "#FF6B6B", "#6BCB77", "#C77DFF", "#FF9F45", "#00B4D8"];
          const back = backs[cards.indexOf(c) % backs.length];
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => flip(c.key)}
              disabled={disabled}
              aria-label={visible ? c.text : "Жабық карта"}
              className={cn(
                "flex min-h-[92px] items-center justify-center rounded-xl border-2 p-3 text-center text-[13px] font-semibold leading-snug transition-all duration-300",
                visible ? (done.has(c.key) ? "animate-pop border-[#2E9E4F] bg-[#E3F9E7] text-[#1E6B35]" : c.side === "L" ? "animate-pop border-[#FFB703] bg-[#FFF6DA] text-[#7A4E00]" : "animate-pop border-[#4D96FF] bg-[#EAF2FF] text-[#1B4A9C]") : "card-back-ornament border-white text-transparent shadow-md hover:-translate-y-0.5 hover:brightness-110",
              )}
              style={visible ? undefined : { backgroundColor: back }}
            >
              {visible ? c.text : "?"}
            </button>
          );
        })}
      </div>
      {finished && <Notice tone="success" className="mt-3">Барлық жұп табылды! Енді «Тексеру» батырмасын басыңыз.</Notice>}
      {error && <Notice tone="error" className="mt-3">{error}</Notice>}
    </div>
  );
}

/* ════════════ «Топтарға сұрыпта» — tap-to-sort into baskets ════════════ */

export function CategoriesQuestion({ q, value, onChange, disabled }: { q: ClientQuestion; value: string[] | undefined; onChange: (v: string[]) => void; disabled?: boolean }) {
  const items = q.payload.left as string[];
  const right = q.payload.right as ClientOption[];
  const categories = q.payload.categories as string[];
  // Local state with functional updates, so rapid taps never work on a stale copy.
  const [current, setCurrent] = useState<string[]>(() => value ?? items.map(() => ""));
  const [selected, setSelected] = useState<number | null>(null);
  const catOf = (id: string) => right.find((r) => r.id === id)?.text;
  useEffect(() => {
    onChange(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  function place(cat: string) {
    if (selected === null || disabled) return;
    const item = selected;
    setCurrent((prev) => {
      const used = new Set(prev.filter((_, i) => i !== item));
      const free = right.find((r) => r.text === cat && !used.has(r.id));
      if (free) playSound("tap");
      return free ? prev.map((v, i) => (i === item ? free.id : v)) : prev;
    });
    setSelected(null);
  }

  const unplaced = items.map((t, i) => ({ t, i })).filter((x) => !current[x.i]);
  return (
    <div className="space-y-4">
      <p className="text-[12.5px] text-ink-muted">Карточканы таңдап, содан кейін тиісті себетті басыңыз. Қате қойсаңыз, себеттегі карточканы басып қайтарыңыз.</p>
      <div className="flex min-h-[52px] flex-wrap gap-2 rounded-xl border-2 border-dashed border-[#e2dccd] bg-white/60 p-3">
        {unplaced.length === 0 && <span className="text-[13px] text-forest">Барлық карточка орналастырылды ✓</span>}
        {unplaced.map(({ t, i }) => (
          <button key={i} type="button" disabled={disabled} onClick={() => setSelected(selected === i ? null : i)}
            className={cn("rounded-xl border-2 px-3 py-2 text-[13px] font-semibold shadow-sm transition", selected === i ? "-translate-y-1 rotate-[-2deg] border-[#FFB703] bg-[#FFF6DA] shadow-lg" : "border-[#C77DFF]/40 bg-white hover:border-[#C77DFF]")}>
            {t}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {categories.map((cat, ci) => (
          <button key={cat} type="button" onClick={() => place(cat)} disabled={disabled}
            className={cn("min-h-[130px] rounded-3xl border-4 p-3 text-left transition", ci % 2 ? "border-[#FF9F45] bg-[#FFF4E8]" : "border-[#4D96FF] bg-[#EEF5FF]", selected !== null && "scale-[1.01] shadow-lg ring-4 ring-[#FFD93D]/60")}>
            <p className="mb-2 flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-forest">🧺 {cat}</p>
            <div className="flex flex-wrap gap-1.5">
              {items.map((t, i) => catOf(current[i]) === cat && (
                <span key={i} role="button" tabIndex={0} onClick={(e) => {
                    // While a card is selected, a tap anywhere in the basket places it; otherwise the tap removes this chip.
                    if (selected !== null || disabled) return;
                    e.stopPropagation();
                    setCurrent((prev) => prev.map((v, j) => (j === i ? "" : v)));
                  }}
                  className={cn("animate-pop cursor-pointer rounded-lg px-2 py-1 text-[12px] font-semibold text-white shadow", ci % 2 ? "bg-[#F77F00]" : "bg-[#3A86FF]")}>
                  {t} <X className="inline h-3 w-3" />
                </span>
              ))}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ════════════ «Сөз құрастыр» — build the word from letter tiles ════════════ */

export function WordQuestion({ q, value, onChange, disabled }: { q: ClientQuestion; value: string[] | undefined; onChange: (v: string[]) => void; disabled?: boolean }) {
  const letters = q.payload.letters as { id: string; ch: string }[];
  const length = Number(q.payload.length);
  const [picked, setPicked] = useState<string[]>([]);
  const word = picked.map((id) => letters.find((l) => l.id === id)?.ch ?? "").join("");
  useEffect(() => {
    if ((value?.[0] ?? "") !== word) onChange([word]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word]);

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-canvas px-4 py-3 text-[14px]"><b className="text-forest">Анықтама: </b>{String(q.payload.clue)}</p>
      <div className="flex flex-wrap justify-center gap-1.5">
        {Array.from({ length }).map((_, i) => (
          <span key={i} className={cn("flex h-12 w-11 items-center justify-center rounded-xl border-b-4 text-[21px] font-extrabold", picked[i] ? ["animate-pop border-[#3A86FF] bg-[#EAF2FF] text-[#1B4A9C]", "animate-pop border-[#2E9E4F] bg-[#E3F9E7] text-[#1E6B35]", "animate-pop border-[#F77F00] bg-[#FFF4E8] text-[#8A4B00]"][i % 3] : "border-[#d9cfc0] bg-white")}>
            {picked[i] ? letters.find((l) => l.id === picked[i])?.ch : ""}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {letters.map((l) => {
          const used = picked.includes(l.id);
          return (
            <button key={l.id} type="button" disabled={disabled || used || picked.length >= length} onClick={() => { playSound("asyq"); setPicked((p) => [...p, l.id]); }}
              className={cn("relative h-14 w-16 text-[19px] font-extrabold text-[#3B2414] transition active:scale-95", used ? "opacity-25" : "hover:-translate-y-1")}>
              <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full drop-shadow" aria-hidden><AsyqIcon fill={DYES[letters.indexOf(l) % DYES.length]} /></svg>
              <span className="relative">{l.ch}</span>
            </button>
          );
        })}
      </div>
      <div className="flex justify-center gap-2">
        <Button type="button" size="sm" variant="outline" disabled={disabled || !picked.length} onClick={() => setPicked((p) => p.slice(0, -1))}>← Өшіру</Button>
        <Button type="button" size="sm" variant="ghost" disabled={disabled || !picked.length} onClick={() => setPicked([])}>Тазалау</Button>
      </div>
    </div>
  );
}

/* ════════════ Result decorations ════════════ */

export function StarRating({ score, passed }: { score: number; passed: boolean }) {
  const stars = !passed ? 0 : score >= 90 ? 3 : score >= 70 ? 2 : 1;
  return (
    <div className="flex items-center gap-1" aria-label={`${stars} жұлдыз`}>
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className={cn("h-8 w-8", i < stars && "animate-pop")} style={{ animationDelay: `${i * 0.15}s` }} aria-hidden>
          <path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z" fill={i < stars ? "#B99A60" : "#E8E4D9"} stroke="#244538" strokeWidth="1" />
        </svg>
      ))}
    </div>
  );
}

export function GameResultBanner({ kind, wins, total }: { kind: "arqan" | "asyq"; wins: number; total: number }) {
  const ok = wins > total / 2;
  return (
    <div className={cn("flex items-center gap-3 rounded-xl px-4 py-3 text-[14px] font-semibold", ok ? "bg-forest-50 text-forest" : "bg-gold-50 text-gold-700")}>
      <Trophy className="h-5 w-5" />
      {kind === "arqan" ? (ok ? "Сіздің команда арқанды тартып алды! Жеңіс!" : "Бұл жолы қарсылас күшті болды. Қайта байқап көріңіз!") : `Сіз ${wins} асық ұтып алдыңыз (${total} асықтан).`}
    </div>
  );
}
