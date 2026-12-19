"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Maximize2, Minimize2, Pencil, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Confetti } from "@/components/brand/edu-art";
import { DastarkhanScene, YurtScene } from "@/components/gamification/kiiz-uy-art";
import { ALL_PARTS, DASTARKHAN_PARTS, DEFAULT_TEST_DECK, PART_COUNT, YURT_PARTS, deckToText, optionLetter, parseTests, partsBuilt, type TestDeck } from "@/lib/kiiz-uy";
import { isMuted, playSound, setMuted } from "@/lib/sound";
import { cn } from "@/lib/utils";

/*
 * «Киіз үй тігу және дастарқан жаю»: сынып бірге тест шешеді. Әр дұрыс жауап киіз үйге бір бөлік
 * (кереге, есік, шаңырақ…) қосады, үй тігілген соң дастарқанға тағам қойылады. Қате жауап берілген
 * сұрақ кезектің соңына қайта оралады, сондықтан ойын соңында үй де, дастарқан да толық болады.
 */

const DECK_KEY = "tl-kiiz-uy:deck";
const stateKey = (deck: TestDeck) => `tl-kiiz-uy:state:${deck.title}:${deck.questions.length}`;

interface GameState {
  /** Questions still to ask; queue[0] is on screen. */
  queue: number[];
  solved: number[];
  /** Answered wrong at least once. */
  missed: number[];
}

const newGame = (n: number): GameState => ({ queue: [...Array(n).keys()], solved: [], missed: [] });

function read<T>(key: string): T | null {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* private mode */
  }
}

export function KiizUyGame({ canEdit }: { canEdit: boolean }) {
  const [deck, setDeck] = useState<TestDeck>(DEFAULT_TEST_DECK);
  const [game, setGame] = useState<GameState | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [full, setFull] = useState(false);
  const [muted, setMute] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const custom = read<TestDeck>(DECK_KEY);
    const d = custom && custom.questions?.length ? custom : DEFAULT_TEST_DECK;
    setDeck(d);
    const saved = read<GameState>(stateKey(d));
    const valid = saved && Array.isArray(saved.queue) && saved.queue.every((i) => i >= 0 && i < d.questions.length);
    // A question answered right just before a reload is already in `solved`: don't ask it twice.
    setGame(valid ? { ...saved, solved: [...new Set(saved.solved)], queue: saved.queue.filter((q) => !saved.solved.includes(q)) } : newGame(d.questions.length));
    setMute(isMuted());
  }, []);

  useEffect(() => {
    if (game) write(stateKey(deck), game);
  }, [game, deck]);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const total = deck.questions.length;
  const current = game?.queue[0];
  const question = current !== undefined ? deck.questions[current] : null;
  const finished = !!game && game.queue.length === 0 && total > 0;
  const solved = game?.solved.length ?? 0;
  // The parts already standing; while the answer is being shown, the new part is already counted.
  const built = partsBuilt(solved, total);
  const yurtBuilt = Math.min(built, YURT_PARTS.length);
  const dasBuilt = Math.max(0, built - YURT_PARTS.length);
  // What the last correct answer added (one part for 20 questions; can be 0 or several for other decks).
  const answeredRight = picked !== null && !!question && picked === question.correct;
  const before = answeredRight ? partsBuilt(solved - 1, total) : built;
  const added = ALL_PARTS.slice(before, built);
  const yurtJustDone = before < YURT_PARTS.length && built >= YURT_PARTS.length;
  // Keep the yurt on screen while its last part (the smoke) is being celebrated.
  const phase: "yurt" | "dastarkhan" = built < YURT_PARTS.length || yurtJustDone ? "yurt" : "dastarkhan";

  const pick = useCallback(
    (i: number) => {
      if (!game || !question || picked !== null || i >= question.options.length) return;
      setPicked(i);
      if (i === question.correct) {
        playSound("correct");
        setGame((g) => (g && !g.solved.includes(g.queue[0]) ? { ...g, solved: [...g.solved, g.queue[0]] } : g));
      } else {
        playSound("wrong");
        setGame((g) => (g && !g.missed.includes(g.queue[0]) ? { ...g, missed: [...g.missed, g.queue[0]] } : g));
      }
      setTimeout(() => nextBtn.current?.focus(), 30);
    },
    [game, question, picked],
  );

  const next = useCallback(() => {
    if (!game || picked === null || !question) return;
    const wasRight = picked === question.correct;
    setPicked(null);
    setGame((g) => {
      if (!g) return g;
      const [head, ...rest] = g.queue;
      const queue = wasRight ? rest : [...rest, head];
      if (queue.length === 0) setTimeout(() => playSound("win"), 150);
      return { ...g, queue };
    });
  }, [game, picked, question]);

  // Keyboard: A–D or 1–4 to answer, Enter / → for the next question.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editing || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (picked === null) {
        const k = e.key.toUpperCase();
        const idx = "ABCDEF".indexOf(k) >= 0 ? "ABCDEF".indexOf(k) : "АВСДЕ".indexOf(k) >= 0 ? "АВСДЕ".indexOf(k) : /^[1-6]$/.test(k) ? Number(k) - 1 : -1;
        if (idx >= 0) pick(idx);
      } else if ((e.key === "Enter" && t?.tagName !== "BUTTON") || e.key === "ArrowRight") {
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pick, next, picked, editing]);

  const restart = () => {
    if (solved > 0 && !finished && !confirm("Ойынды басынан бастайсыз ба? Тігілген киіз үй жиналып қалады.")) return;
    setPicked(null);
    setGame(newGame(total));
  };

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void box.current?.requestFullscreen?.().catch(() => undefined);
  };

  const toggleMute = () => {
    setMuted(!muted);
    setMute(!muted);
  };

  const saveDeck = (d: TestDeck | null) => {
    write(DECK_KEY, d);
    const nd = d ?? DEFAULT_TEST_DECK;
    setDeck(nd);
    setGame(newGame(nd.questions.length));
    setPicked(null);
    setEditing(false);
  };

  if (!game) return <div className="h-96 animate-pulse rounded-3xl bg-surface" />;

  return (
    <div ref={box} className={cn("relative", full && "overflow-y-auto bg-ivory p-5 sm:p-8")}>
      {/* toolbar */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="mr-auto min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gold-700">Тест</p>
          <h2 className="truncate text-[20px] font-bold leading-tight sm:text-[22px]">{deck.title}</h2>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-[13.5px] font-semibold shadow-sm" title="Дұрыс жауап берілген сұрақтар">
          <Check className="h-4 w-4 text-brand" />
          <span className="num text-brand">{solved}</span>
          <span className="text-ink-muted">/ {total}</span>
        </div>
        <Button variant="outline" size="icon" onClick={toggleMute} aria-label={muted ? "Дыбысты қосу" : "Дыбысты өшіру"} title={muted ? "Дыбысты қосу" : "Дыбысты өшіру"}>
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </Button>
        <Button variant="outline" size="icon" onClick={toggleFull} aria-label="Толық экран" title="Толық экран (проектор үшін)">
          {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </Button>
        {canEdit && (
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" /> Тестті өзгерту
          </Button>
        )}
        <Button variant="outline" onClick={restart}>
          <RotateCcw className="h-4 w-4" /> Қайта бастау
        </Button>
      </div>

      {finished ? (
        <Finale deck={deck} game={game} onReplay={() => setGame(newGame(total))} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          {/* scene */}
          <section className="overflow-hidden rounded-3xl border border-[#e3d5b8] bg-[#F7F0E1] shadow-card">
            <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gold-700">{phase === "yurt" ? "1-кезең" : "2-кезең"}</p>
                <h3 className="text-[18px] font-bold text-[#1F3A5F]">{phase === "yurt" ? "Киіз үй тігу" : "Дастарқан жаю"}</h3>
              </div>
              <span className="ml-auto" />
              {phase === "dastarkhan" && (
                <span className="w-16 overflow-hidden rounded-lg border-2 border-card shadow-sm sm:w-20" title="Тігілген киіз үй">
                  <YurtScene built={10} idPrefix="ym" className="block h-auto w-full" />
                </span>
              )}
              <span className="num rounded-full bg-card px-3 py-1 text-[13px] font-bold text-ink shadow-sm">
                {phase === "yurt" ? yurtBuilt : dasBuilt} / 10
              </span>
            </div>
            <div className="relative px-3">
              {phase === "yurt" ? (
                <YurtScene built={yurtBuilt} className="h-auto w-full rounded-2xl" />
              ) : (
                <DastarkhanScene built={dasBuilt} className="h-auto w-full rounded-2xl" />
              )}
            </div>
            <ul className="flex flex-wrap gap-1.5 p-4" aria-label="Бөліктер">
              {(phase === "yurt" ? YURT_PARTS : DASTARKHAN_PARTS).map((name, i) => {
                const done = (phase === "yurt" ? yurtBuilt : dasBuilt) > i;
                const isNext = (phase === "yurt" ? yurtBuilt : dasBuilt) === i;
                return (
                  <li
                    key={name}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[12px] font-semibold transition",
                      done ? "bg-forest text-onpri" : isNext ? "border border-dashed border-gold bg-card text-gold-700" : "bg-card/60 text-ink-muted/70",
                    )}
                  >
                    {done && "✓ "}
                    {name}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* question */}
          {question && current !== undefined && (
            <section className="flex flex-col rounded-3xl bg-card p-5 shadow-card sm:p-7 lg:order-first" aria-live="polite">
              <div className="flex flex-wrap items-center gap-2">
                <span className="num rounded-full bg-forest px-3 py-1 text-[12.5px] font-bold text-onpri">{current + 1}-сұрақ</span>
                {game.missed.includes(current) && picked === null && <span className="rounded-full bg-gold-50 px-3 py-1 text-[12px] font-semibold text-gold-700">Қайта оралған сұрақ</span>}
                <span className="ml-auto text-[12.5px] font-semibold text-ink-muted">Қалды: {game.queue.length}</span>
              </div>
              <p className="mt-4 text-[20px] font-bold leading-snug text-ink sm:text-[24px]">{question.q}</p>

              <div className="mt-5 grid gap-2.5">
                {question.options.map((o, i) => {
                  const isRight = picked !== null && i === question.correct;
                  const isWrong = picked === i && i !== question.correct;
                  return (
                    <button
                      key={i}
                      onClick={() => pick(i)}
                      disabled={picked !== null}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left text-[15px] font-medium leading-snug transition sm:text-[16.5px]",
                        picked === null && "border-line bg-card hover:border-gold hover:bg-gold-50/40 hover:shadow-card",
                        isRight && "border-forest bg-forest/10 text-ink",
                        isWrong && "border-danger bg-danger/10 text-ink",
                        picked !== null && !isRight && !isWrong && "border-line-soft opacity-55",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px] font-bold",
                          isRight ? "bg-forest text-onpri" : isWrong ? "bg-danger text-white" : "bg-[#F7F0E1] text-[#1F3A5F]",
                        )}
                      >
                        {isRight ? <Check className="h-5 w-5" /> : isWrong ? <X className="h-5 w-5" /> : optionLetter(i)}
                      </span>
                      <span>{o}</span>
                    </button>
                  );
                })}
              </div>

              {picked !== null && (
                <div className={cn("mt-5 animate-pop rounded-2xl p-4", picked === question.correct ? "bg-forest text-onpri" : "border border-danger/30 bg-danger/5 text-ink")}>
                  {picked === question.correct ? (
                    <>
                      <p className="text-[16px] font-bold">Дұрыс! Жарайсың!</p>
                      {added.length > 0 && (
                        <p className="mt-1 text-[14.5px] text-onpri/85">
                          {added.map((a) => `${ALL_PARTS.indexOf(a) < YURT_PARTS.length ? "Киіз үйге" : "Дастарқанға"} қосылды: ${a}`).join(" · ")}
                        </p>
                      )}
                      {yurtJustDone && <p className="mt-2 font-semibold text-gold-200">Шаңырақ көтерілді! Енді үйдің төріне дастарқан жаямыз.</p>}
                    </>
                  ) : (
                    <>
                      <p className="text-[16px] font-bold text-danger">Қате</p>
                      <p className="mt-1 text-[14.5px] text-ink-muted">
                        Дұрыс жауабы — {optionLetter(question.correct)}. Бұл сұрақ соңында қайта оралады.
                      </p>
                    </>
                  )}
                </div>
              )}

              <div className="mt-auto flex justify-end pt-5">
                <Button ref={nextBtn} size="lg" onClick={next} disabled={picked === null}>
                  {game.queue.length === 1 && picked === question.correct ? "Аяқтау" : "Келесі сұрақ"} <ArrowRight className="h-5 w-5" />
                </Button>
              </div>
            </section>
          )}
        </div>
      )}

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface" aria-hidden>
        <div className="h-full rounded-full bg-gold transition-all duration-700" style={{ width: `${(built / PART_COUNT) * 100}%` }} />
      </div>

      {editing && <DeckEditor deck={deck} onSave={saveDeck} onClose={() => setEditing(false)} isCustom={deck !== DEFAULT_TEST_DECK} />}
    </div>
  );
}

function Finale({ deck, game, onReplay }: { deck: TestDeck; game: GameState; onReplay: () => void }) {
  const total = deck.questions.length;
  const firstTry = total - game.missed.length;
  const missed = [...game.missed].sort((a, b) => a - b);
  return (
    <div className="relative overflow-hidden rounded-3xl bg-forest p-5 text-onpri shadow-lift sm:p-8">
      <Confetti />
      <div className="relative grid gap-4 sm:grid-cols-2">
        <YurtScene built={10} idPrefix="fy" className="h-auto w-full rounded-2xl" />
        <DastarkhanScene built={10} idPrefix="fd" className="h-auto w-full rounded-2xl" />
      </div>
      <div className="relative mt-6 text-center">
        <h3 className="text-[24px] font-bold text-onpri sm:text-[30px]">Шаңырағымыз биік, дастарқанымыз мол болсын!</h3>
        <p className="mt-2 text-onpri/80">Киіз үй тігілді, дастарқан жайылды — {total} сұрақтың барлығы шешілді.</p>
        <div className="mx-auto mt-5 flex w-fit flex-wrap justify-center gap-3">
          <div className="rounded-2xl bg-white/10 px-5 py-3">
            <p className="num text-[28px] font-bold text-gold-200">
              {firstTry} / {total}
            </p>
            <p className="text-[12.5px] text-onpri/75">бірінші реттен дұрыс</p>
          </div>
          <div className="rounded-2xl bg-white/10 px-5 py-3">
            <p className="num text-[28px] font-bold text-gold-200">{Math.round((firstTry / total) * 100)}%</p>
            <p className="text-[12.5px] text-onpri/75">нәтиже</p>
          </div>
        </div>
        {missed.length > 0 && (
          <p className="mx-auto mt-4 max-w-xl text-[13.5px] text-onpri/80">
            Қайталауға керек сұрақтар: {missed.map((i) => `№${i + 1}`).join(", ")}
          </p>
        )}
        <Button variant="gold" size="lg" className="mt-6" onClick={onReplay}>
          <RotateCcw className="h-4 w-4" /> Қайта ойнау
        </Button>
      </div>
    </div>
  );
}

/** The teacher pastes a test from Word: «1. …», «A) …», and «Жауабы: B» or an answer key at the end. */
function DeckEditor({ deck, onSave, onClose, isCustom }: { deck: TestDeck; onSave: (d: TestDeck | null) => void; onClose: () => void; isCustom: boolean }) {
  const [title, setTitle] = useState(deck.title);
  const [text, setText] = useState(() => deckToText(deck));
  const parsed = useMemo(() => parseTests(text), [text]);
  const noAnswer = parsed.map((p, i) => (p.correct < 0 ? i + 1 : 0)).filter(Boolean);
  const ok = parsed.length > 0 && parsed.length <= 60 && noAnswer.length === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-forest-900/60 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Тестті өзгерту">
      <div className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-card shadow-lift sm:rounded-3xl">
        <div className="border-b border-line p-5 sm:p-6">
          <h3 className="text-[19px] font-bold">Тестті өзгерту</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
            Тестті Word-тан көшіріп қойыңыз. Әр сұрақ нөмірмен басталады, нұсқалар A) B) C) D) деп жазылады. Дұрыс жауапты «Жауабы: B» деп,
            нұсқаның алдына * белгісін қойып немесе соңына «Дұрыс жауаптар кілті: 1 B 2 D …» деп көрсетуге болады. Тест осы құрылғыда сақталады.
          </p>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          <label className="block">
            <span className="text-[13px] font-semibold">Тақырып</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="mt-1.5 w-full rounded-xl border border-line-strong bg-card px-3.5 py-2.5 text-[14px] outline-none focus:border-forest/50 focus:ring-4 focus:ring-forest/10" />
          </label>
          <label className="block">
            <span className="text-[13px] font-semibold">Тест сұрақтары</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={14}
              placeholder={"1. Сұрақ?\nA) …\nB) …\nC) …\nD) …\nЖауабы: B"}
              className="mt-1.5 w-full resize-y rounded-xl border border-line-strong bg-card px-3.5 py-3 font-mono text-[13px] leading-relaxed outline-none focus:border-forest/50 focus:ring-4 focus:ring-forest/10"
            />
          </label>
          <p className={cn("text-[13px] font-semibold", ok ? "text-brand" : "text-danger")}>
            Табылды: {parsed.length} сұрақ
            {noAnswer.length > 0 && ` · дұрыс жауабы көрсетілмеген: №${noAnswer.slice(0, 12).join(", №")}${noAnswer.length > 12 ? "…" : ""}`}
            {parsed.length > 60 && " · ең көбі 60 сұрақ"}
          </p>
          {parsed.length > 0 && (
            <ol className="max-h-40 list-decimal space-y-1 overflow-y-auto rounded-xl bg-surface/60 py-3 pl-9 pr-3 text-[12.5px] text-ink-muted">
              {parsed.slice(0, 60).map((p, i) => (
                <li key={i} className="truncate">
                  {p.q} <span className={cn("font-bold", p.correct < 0 ? "text-danger" : "text-brand")}>{p.correct < 0 ? "— жауап жоқ" : `— ${optionLetter(p.correct)}`}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-line p-4 sm:flex-row sm:items-center sm:p-5">
          {isCustom && (
            <Button variant="ghost" className="sm:mr-auto" onClick={() => confirm("Бастапқы тестке («Кәсіпкерлікті мемлекеттік қолдау») қайтасыз ба?") && onSave(null)}>
              Бастапқы тестке қайту
            </Button>
          )}
          <Button variant="outline" onClick={onClose} className={cn(!isCustom && "sm:ml-auto")}>Болдырмау</Button>
          <Button disabled={!ok} onClick={() => onSave({ title: title.trim() || "Киіз үй тігу", questions: parsed.slice(0, 60) })}>
            <Check className="h-4 w-4" /> Сақтау және жаңа ойын
          </Button>
        </div>
      </div>
    </div>
  );
}
