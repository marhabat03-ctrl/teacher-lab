"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Heart, Loader2, Timer, Trophy, X } from "lucide-react";
import { checkPair, checkStep } from "@/lib/actions/assignments";
import type { ClientOption, ClientQuestion } from "@/lib/scoring/grade";
import { AsyqIcon } from "@/components/brand/edu-art";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

const QUESTION_SECONDS = 25;

/* ════════════ Shared: one-question-at-a-time engine with instant server check ════════════ */

function useStepGame(attemptId: string, questions: ClientQuestion[], onFinish: () => void) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<{ correct: boolean; feedback: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(QUESTION_SECONDS);
  const [history, setHistory] = useState<boolean[]>([]);
  const q = questions[index];

  async function answer(choice: number) {
    if (busy || verdict) return;
    setBusy(true);
    setPicked(choice);
    const r = await checkStep(attemptId, q.id, choice);
    setBusy(false);
    if (!r.ok) return setError(r.error ?? "Қате");
    setVerdict({ correct: !!r.correct, feedback: r.correct ? "Дұрыс!" : r.solution ?? "Қате" });
    setHistory((h) => [...h, !!r.correct]);
  }

  useEffect(() => {
    if (verdict || busy) return;
    if (left <= 0) {
      answer(-1);
      return;
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, verdict, busy]);

  function next() {
    if (index + 1 >= questions.length) return onFinish();
    setIndex((i) => i + 1);
    setPicked(null);
    setVerdict(null);
    setLeft(QUESTION_SECONDS);
  }

  return { q, index, picked, verdict, busy, error, left, history, answer, next };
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
            picked !== i && "border-[#e6e0d2] bg-white hover:border-gold",
            picked === i && !verdict && "border-gold bg-gold-50",
          )}
        >
          <span className="mr-2 font-bold text-gold-600">{String.fromCharCode(65 + i)}</span>{o}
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

/* ════════════ «Арқан тартыс» — tug of war ════════════ */

export function ArqanGame({ attemptId, questions, onFinish }: { attemptId: string; questions: ClientQuestion[]; onFinish: () => void }) {
  const g = useStepGame(attemptId, questions, onFinish);
  const step = 100 / Math.max(2, Math.ceil(questions.length / 1.5));
  const position = Math.max(-100, Math.min(100, g.history.reduce((p, ok) => p + (ok ? step : -step), 0)));
  const markerX = 240 - position * 1.6; // left = our team

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-[#e3ddcf] bg-gradient-to-b from-[#EEF3F0] to-[#F5F1E8] p-4">
        <div className="mb-2 flex items-center justify-between text-[13px] font-bold">
          <span className="rounded-full bg-forest px-3 py-1 text-white">Сіздің команда</span>
          <TimerBadge left={g.left} />
          <span className="rounded-full bg-[#9b3b2f] px-3 py-1 text-white">Қарсылас</span>
        </div>
        <svg viewBox="0 0 480 150" className="w-full" role="img" aria-label={`Арқан жағдайы: ${Math.round(position)}`}>
          <rect x="0" y="118" width="480" height="32" fill="#C4D3C8" />
          <path d="M240 108 V150" stroke="#B99A60" strokeWidth="3" strokeDasharray="6 5" />
          <path d="M60 116 V150 M420 116 V150" stroke="#244538" strokeWidth="2" opacity="0.4" />
          {/* our team */}
          {[0, 1, 2].map((i) => (
            <g key={`a${i}`} transform={`translate(${markerX - 200 + i * 42 - 20} 0)`} className="transition-transform duration-700">
              <circle cx="20" cy="62" r="10" fill="#F0E6D2" stroke="#244538" strokeWidth="2" />
              <path d="M12 58 Q20 48 28 58" fill="#244538" />
              <path d="M20 72 L26 98 M26 98 L18 118 M26 98 L34 116 M20 80 L36 84" stroke="#244538" strokeWidth="5" strokeLinecap="round" fill="none" />
            </g>
          ))}
          {/* opponents */}
          {[0, 1, 2].map((i) => (
            <g key={`b${i}`} transform={`translate(${markerX + 120 + i * 42} 0)`} className="transition-transform duration-700">
              <circle cx="20" cy="62" r="10" fill="#F0E6D2" stroke="#9b3b2f" strokeWidth="2" />
              <path d="M12 58 Q20 48 28 58" fill="#9b3b2f" />
              <path d="M20 72 L14 98 M14 98 L22 118 M14 98 L6 116 M20 80 L4 84" stroke="#9b3b2f" strokeWidth="5" strokeLinecap="round" fill="none" />
            </g>
          ))}
          <path d={`M10 84 L470 84`} stroke="#9D8150" strokeWidth="5" strokeLinecap="round" />
          <g transform={`translate(${markerX} 0)`} className="transition-transform duration-700">
            <path d="M0 84 V56" stroke="#244538" strokeWidth="2" />
            <path d="M0 56 L22 62 L0 68 Z" fill="#B99A60" />
            <circle cx="0" cy="84" r="5" fill="#B99A60" />
          </g>
        </svg>
        <div className="mt-1 flex justify-center gap-1">
          {questions.map((_, i) => (
            <span key={i} className={cn("h-2 w-6 rounded-full", i < g.history.length ? (g.history[i] ? "bg-forest" : "bg-[#c9867b]") : i === g.index ? "bg-gold" : "bg-surface")} />
          ))}
        </div>
      </div>
      <QuestionCard g={g} total={questions.length} />
    </div>
  );
}

/* ════════════ «Асық ату» — knock asyqs out of the line ════════════ */

export function AsyqGame({ attemptId, questions, onFinish }: { attemptId: string; questions: ClientQuestion[]; onFinish: () => void }) {
  const g = useStepGame(attemptId, questions, onFinish);
  const won = g.history.filter(Boolean).length;
  const lives = 3 - g.history.filter((x) => !x).length;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#e3ddcf] bg-gradient-to-b from-[#F8F3EA] to-[#EFE7D6] p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[13px] font-bold text-forest">Ұтылған асық: {won}/{questions.length}</span>
          <TimerBadge left={g.left} />
          <span className="flex gap-0.5" aria-label={`Өмір: ${Math.max(0, lives)}`}>
            {[0, 1, 2].map((i) => <Heart key={i} className={cn("h-5 w-5", i < lives ? "fill-[#c0574a] text-[#c0574a]" : "text-[#d9cfc0]")} />)}
          </span>
        </div>
        <div className="relative flex min-h-[96px] items-end justify-center gap-1 rounded-xl border-2 border-dashed border-gold-200 bg-white/50 px-2 pb-3 pt-6">
          {questions.map((_, i) => {
            const knocked = i < g.history.length && g.history[i];
            const missed = i < g.history.length && !g.history[i];
            return (
              <svg key={i} viewBox="0 0 64 64" className={cn("h-11 w-11 sm:h-12 sm:w-12", knocked && "animate-fly-away", missed && "opacity-50")} aria-hidden>
                <AsyqIcon fill={i === g.index ? "#E2CFA8" : "#F0E6D2"} r={(i * 23) % 40 - 20} />
              </svg>
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-center gap-2 text-[12px] text-ink-muted">
          <svg viewBox="0 0 64 64" className="h-7 w-7" aria-hidden><AsyqIcon fill="#B99A60" /></svg>
          Сақа — дұрыс жауап асықты сызықтан ұшырады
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
      {g.error && <Notice tone="error" className="mt-4">{g.error}</Notice>}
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
      onDone({ done: true });
    }
  }, [finished, onDone]);

  async function flip(key: string) {
    if (busy || disabled || done.has(key) || open.includes(key) || open.length === 2) return;
    const nextOpen = [...open, key];
    setOpen(nextOpen);
    if (nextOpen.length < 2) return;
    const [a, b] = nextOpen.map((k) => cards.find((c) => c.key === k)!);
    if (a.side === b.side) {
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
      setDone((d) => new Set([...d, a.key, b.key]));
      setOpen([]);
    } else {
      setMistakes((m) => m + 1);
      setTimeout(() => setOpen([]), 900);
    }
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-[13px]">
        <span className="font-semibold text-forest">Табылған жұп: {done.size / 2}/{left.length}</span>
        <span className="text-ink-muted">Қате аудару: {mistakes}</span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {cards.map((c) => {
          const visible = open.includes(c.key) || done.has(c.key);
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => flip(c.key)}
              disabled={disabled}
              aria-label={visible ? c.text : "Жабық карта"}
              className={cn(
                "flex min-h-[92px] items-center justify-center rounded-xl border-2 p-3 text-center text-[13px] font-semibold leading-snug transition-all duration-300",
                visible ? (done.has(c.key) ? "animate-pop border-forest bg-forest-50 text-forest" : c.side === "L" ? "border-gold bg-white" : "border-sage bg-white") : "card-back-ornament border-forest text-transparent hover:brightness-110",
              )}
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
            className={cn("rounded-lg border-2 px-3 py-2 text-[13px] font-medium transition", selected === i ? "-translate-y-0.5 border-gold bg-gold-50 shadow-md" : "border-[#e6e0d2] bg-white hover:border-gold")}>
            {t}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {categories.map((cat, ci) => (
          <button key={cat} type="button" onClick={() => place(cat)} disabled={disabled}
            className={cn("min-h-[120px] rounded-2xl border-2 p-3 text-left transition", selected !== null ? "border-gold bg-gold-50/60 hover:bg-gold-50" : "border-[#e6e0d2] bg-white", ci % 2 ? "" : "")}>
            <p className="mb-2 flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-forest">🧺 {cat}</p>
            <div className="flex flex-wrap gap-1.5">
              {items.map((t, i) => catOf(current[i]) === cat && (
                <span key={i} role="button" tabIndex={0} onClick={(e) => {
                    // While a card is selected, a tap anywhere in the basket places it; otherwise the tap removes this chip.
                    if (selected !== null || disabled) return;
                    e.stopPropagation();
                    setCurrent((prev) => prev.map((v, j) => (j === i ? "" : v)));
                  }}
                  className="animate-pop cursor-pointer rounded-md bg-forest px-2 py-1 text-[12px] text-white">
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
          <span key={i} className={cn("flex h-11 w-10 items-center justify-center rounded-lg border-b-4 text-[20px] font-extrabold", picked[i] ? "animate-pop border-forest bg-forest-50 text-forest" : "border-[#d9cfc0] bg-white")}>
            {picked[i] ? letters.find((l) => l.id === picked[i])?.ch : ""}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {letters.map((l) => {
          const used = picked.includes(l.id);
          return (
            <button key={l.id} type="button" disabled={disabled || used || picked.length >= length} onClick={() => setPicked((p) => [...p, l.id])}
              className={cn("relative h-12 w-12 rounded-full text-[18px] font-extrabold transition active:scale-95", used ? "opacity-25" : "bg-gold-50 text-forest shadow-sm ring-2 ring-gold-200 hover:-translate-y-0.5")}>
              <svg viewBox="0 0 64 64" className="absolute inset-0 h-full w-full opacity-40" aria-hidden><AsyqIcon /></svg>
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
