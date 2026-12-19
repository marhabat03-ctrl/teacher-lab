"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Eye, EyeOff, Maximize2, Minimize2, Pencil, RotateCcw, Undo2, Volume2, VolumeX } from "lucide-react";
import { ORNAMENTS, OrnamentBadge, ornamentById } from "@/components/reflection-board/ornaments";
import { Button } from "@/components/ui/button";
import { Confetti } from "@/components/brand/edu-art";
import { DEFAULT_DECK, deckToText, parseQuestions, type OyuDeck } from "@/lib/oyu-cards";
import { isMuted, playSound, setMuted } from "@/lib/sound";
import { cn } from "@/lib/utils";

/*
 * «Ою-өрнек карточкалары»: карточкалар бетін төмен қаратып жатыр, әрқайсысында ою мен оның атауы.
 * Оқушы біреуін таңдайды → карточка аударылып, сұрақ шығады → оқытушы «Қабылданды» басады →
 * карточка жоғалады да, келесі оқушының кезегі келеді. Прогресс осы құрылғыда сақталады.
 */

const DECK_KEY = "tl-oyu-cards:deck";
const stateKey = (deck: OyuDeck) => `tl-oyu-cards:state:${deck.title}:${deck.questions.length}`;

interface GameState {
  /** order[card] = question index — shuffled at every new game so cards can't be memorised. */
  order: number[];
  /** Each card gets a different ornament; ornaments[card] = ornament id. */
  ornaments: number[];
  done: number[];
}

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function newGame(n: number): GameState {
  const ids = shuffle(ORNAMENTS.map((o) => o.id));
  return { order: shuffle([...Array(n).keys()]), ornaments: [...Array(n).keys()].map((i) => ids[i % ids.length]), done: [] };
}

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

/** When more cards than ornaments, repeated names get a number: «Күн II». */
function cardName(ornament: number, card: number, total: number) {
  const name = ornamentById(ornament).name;
  const round = Math.floor(card / ORNAMENTS.length);
  return total > ORNAMENTS.length && round > 0 ? `${name} ${["", "II", "III", "IV", "V"][round] ?? round + 1}` : name;
}

export function OyuCardsGame({ canEdit }: { canEdit: boolean }) {
  const [deck, setDeck] = useState<OyuDeck>(DEFAULT_DECK);
  const [game, setGame] = useState<GameState | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [full, setFull] = useState(false);
  const [muted, setMute] = useState(false);
  const [turnFlash, setTurnFlash] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Load the teacher's own deck and the game in progress (after mount: localStorage is browser-only).
  useEffect(() => {
    const custom = read<OyuDeck>(DECK_KEY);
    const d = custom && custom.questions?.length ? custom : DEFAULT_DECK;
    setDeck(d);
    const saved = read<GameState>(stateKey(d));
    setGame(saved && saved.order?.length === d.questions.length ? saved : newGame(d.questions.length));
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
  const doneCount = game?.done.length ?? 0;
  const finished = !!game && doneCount === total && total > 0;

  const choose = (card: number) => {
    if (!game || game.done.includes(card) || leaving !== null) return;
    playSound("flip");
    setOpen(card);
  };

  const accept = useCallback(() => {
    if (open === null) return;
    const card = open;
    playSound("correct");
    setOpen(null);
    setLeaving(card);
    setTimeout(() => {
      setGame((g) => (g ? { ...g, done: [...g.done, card] } : g));
      setLeaving(null);
      setTurnFlash(true);
      setTimeout(() => setTurnFlash(false), 1800);
    }, 650);
  }, [open]);

  const putBack = () => {
    playSound("tap");
    setOpen(null);
  };

  const restart = () => {
    if (doneCount > 0 && !finished && !confirm("Ойынды басынан бастайсыз ба? Ашылған карточкалар қайтып келеді.")) return;
    setOpen(null);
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

  const saveDeck = (d: OyuDeck | null) => {
    write(DECK_KEY, d);
    const next = d ?? DEFAULT_DECK;
    setDeck(next);
    setGame(newGame(next.questions.length));
    setOpen(null);
    setEditing(false);
  };

  if (!game) return <div className="h-96 animate-pulse rounded-3xl bg-surface" />;

  return (
    <div ref={box} className={cn("relative", full && "overflow-y-auto bg-ivory p-6 sm:p-10")}>
      {/* toolbar */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="mr-auto min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gold-700">Тақырып</p>
          <h2 className="truncate text-[20px] font-bold leading-tight sm:text-[22px]">{deck.title}</h2>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-[13.5px] font-semibold shadow-sm">
          <span className="num text-brand">{doneCount}</span>
          <span className="text-ink-muted">/ {total} қабылданды</span>
        </div>
        <Button variant="outline" size="icon" onClick={toggleMute} aria-label={muted ? "Дыбысты қосу" : "Дыбысты өшіру"} title={muted ? "Дыбысты қосу" : "Дыбысты өшіру"}>
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </Button>
        <Button variant="outline" size="icon" onClick={toggleFull} aria-label="Толық экран" title="Толық экран (проектор үшін)">
          {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </Button>
        {canEdit && (
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" /> Сұрақтарды өзгерту
          </Button>
        )}
        <Button variant="outline" onClick={restart}>
          <RotateCcw className="h-4 w-4" /> Қайта бастау
        </Button>
      </div>

      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-surface">
        <div className="h-full rounded-full bg-gold transition-all duration-700" style={{ width: `${total ? (doneCount / total) * 100 : 0}%` }} />
      </div>

      {/* whose turn */}
      {!finished && (
        <p className={cn("mb-5 text-center text-[15px] font-semibold text-ink-muted transition", turnFlash && "scale-105 text-brand")}>
          {doneCount === 0 ? "Бірінші оқушы, бір карточканы таңдаңыз" : `${doneCount + 1}-оқушы, келесі карточканы таңдаңыз`}
        </p>
      )}

      {finished ? (
        <div className="relative overflow-hidden rounded-3xl bg-forest px-6 py-14 text-center text-onpri shadow-lift">
          <Confetti />
          <div className="mx-auto flex w-fit gap-2">
            {[0, 7, 15].map((id) => <OrnamentBadge key={id} id={id} size={64} />)}
          </div>
          <h3 className="mt-5 text-[26px] font-bold text-onpri sm:text-[30px]">Барлық карточка ашылды!</h3>
          <p className="mt-2 text-onpri/75">{total} сұрақтың барлығына жауап берілді. Жарайсыңдар!</p>
          <Button variant="gold" size="lg" className="mt-6" onClick={() => setGame(newGame(total))}>
            <RotateCcw className="h-4 w-4" /> Қайта ойнау
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:gap-4 md:grid-cols-4 xl:grid-cols-6">
          {game.order.map((_, card) => {
            const isDone = game.done.includes(card);
            const isLeaving = leaving === card;
            const orn = game.ornaments[card];
            if (isDone) return <div key={card} aria-hidden className="aspect-[3/4] rounded-2xl border-2 border-dashed border-line/70" />;
            return (
              <button
                key={card}
                onClick={() => choose(card)}
                disabled={isLeaving}
                className={cn(
                  "group relative flex aspect-[3/4] flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border border-[#e3d5b8] bg-[#F7F0E1] p-3 text-center shadow-card transition duration-300",
                  "hover:-translate-y-1.5 hover:rotate-[-1deg] hover:border-gold hover:shadow-lift focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gold/40",
                  isLeaving && "pointer-events-none scale-50 rotate-12 opacity-0 duration-[650ms]",
                )}
                aria-label={`${cardName(orn, card, total)} карточкасы`}
              >
                <span className="pointer-events-none absolute inset-1.5 rounded-xl border border-dashed" style={{ borderColor: `${ornamentById(orn).color}55` }} aria-hidden />
                <span className="num absolute left-3 top-2.5 text-[12px] font-bold text-ink-muted/70">{card + 1}</span>
                <OrnamentBadge id={orn} size={96} className="h-auto w-[62%] max-w-[120px] transition duration-500 group-hover:rotate-[20deg] group-hover:scale-105" />
                <span className="text-[14px] font-bold leading-tight sm:text-[15px]" style={{ color: ornamentById(orn).color }}>{cardName(orn, card, total)}</span>
              </button>
            );
          })}
        </div>
      )}

      {open !== null && (
        <QuestionCard
          number={open + 1}
          ornament={game.ornaments[open]}
          name={cardName(game.ornaments[open], open, total)}
          question={deck.questions[game.order[open]]}
          onAccept={accept}
          onBack={putBack}
        />
      )}

      {editing && <DeckEditor deck={deck} onSave={saveDeck} onClose={() => setEditing(false)} isCustom={deck !== DEFAULT_DECK} />}
    </div>
  );
}

/** The chosen card, flipped over: question, hidden answer, «Қабылданды». */
function QuestionCard({ number, ornament, name, question, onAccept, onBack }: {
  number: number; ornament: number; name: string; question: { q: string; a: string }; onAccept: () => void; onBack: () => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const color = ornamentById(ornament).color;

  useEffect(() => {
    const t = setTimeout(() => setFlipped(true), 40);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBack();
    };
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", key);
    };
  }, [onBack]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest-900/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`${name}: сұрақ`}>
      <div className="w-full max-w-2xl [perspective:1600px]">
        <div className={cn("relative transition-transform duration-700 [transform-style:preserve-3d]", flipped && "[transform:rotateY(180deg)]")}>
          {/* front (the ornament side, seen while it turns) */}
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-3xl border border-[#e3d5b8] bg-[#F7F0E1] [backface-visibility:hidden]">
            <OrnamentBadge id={ornament} size={180} />
            <span className="text-[24px] font-bold" style={{ color }}>{name}</span>
          </div>
          {/* back: the question */}
          <div className="relative flex min-h-[420px] flex-col rounded-3xl bg-card p-6 shadow-lift [backface-visibility:hidden] [transform:rotateY(180deg)] sm:p-9">
            <div className="flex items-center gap-3">
              <OrnamentBadge id={ornament} size={52} />
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Карточка №{number}</p>
                <p className="text-[17px] font-bold" style={{ color }}>{name}</p>
              </div>
            </div>
            <p className="mt-6 flex-1 text-[22px] font-bold leading-snug text-ink sm:text-[28px]">{question.q}</p>

            {question.a && (
              <div className="mt-5">
                {showAnswer ? (
                  <div className="animate-pop rounded-2xl border border-gold/40 bg-gold-50 p-4 sm:p-5">
                    <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-gold-700">Жауабы</p>
                    <p className="mt-1.5 whitespace-pre-line text-[16px] leading-relaxed text-ink sm:text-[18px]">{question.a}</p>
                  </div>
                ) : null}
                <button onClick={() => setShowAnswer((v) => !v)} className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-muted transition hover:text-brand">
                  {showAnswer ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />} {showAnswer ? "Жауапты жасыру" : "Жауапты көрсету"}
                </button>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={onBack} title="Карточка орнына қайтады, оны кейін басқа оқушы ала алады">
                <Undo2 className="h-4 w-4" /> Орнына қайтару
              </Button>
              <Button size="lg" onClick={onAccept} autoFocus>
                <Check className="h-5 w-5" /> Қабылданды
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Teacher's own questions in the same plain format they type in Word. */
function DeckEditor({ deck, onSave, onClose, isCustom }: { deck: OyuDeck; onSave: (d: OyuDeck | null) => void; onClose: () => void; isCustom: boolean }) {
  const [title, setTitle] = useState(deck.title);
  const [text, setText] = useState(() => deckToText(deck));
  const parsed = useMemo(() => parseQuestions(text), [text]);
  const missing = parsed.filter((p) => !p.a).length;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-forest-900/60 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Сұрақтарды өзгерту">
      <div className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-card shadow-lift sm:rounded-3xl">
        <div className="border-b border-line p-5 sm:p-6">
          <h3 className="text-[19px] font-bold">Сұрақтарды өзгерту</h3>
          <p className="mt-1 text-[13px] text-ink-muted">
            Сұрақтарды Word-тан көшіріп қойыңыз: әр сұрақ нөмірмен басталады, жауабы «Жауабы:» деп жазылады. Сұрақтар осы құрылғыда сақталады.
          </p>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          <label className="block">
            <span className="text-[13px] font-semibold">Тақырып</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="mt-1.5 w-full rounded-xl border border-line-strong bg-card px-3.5 py-2.5 text-[14px] outline-none focus:border-forest/50 focus:ring-4 focus:ring-forest/10" />
          </label>
          <label className="block">
            <span className="text-[13px] font-semibold">Сұрақтар мен жауаптар</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={14}
              placeholder={"1. Пайда дегеніміз не?\nЖауабы: Пайда – …\n\n2. Табыс дегеніміз не?\nЖауабы: Табыс – …"}
              className="mt-1.5 w-full resize-y rounded-xl border border-line-strong bg-card px-3.5 py-3 font-mono text-[13px] leading-relaxed outline-none focus:border-forest/50 focus:ring-4 focus:ring-forest/10"
            />
          </label>
          <p className={cn("text-[13px] font-semibold", parsed.length ? "text-brand" : "text-danger")}>
            Табылды: {parsed.length} сұрақ{missing ? ` (${missing} сұрақтың жауабы жоқ)` : ""}
            {parsed.length > 60 ? " — ең көбі 60 сұрақ" : ""}
          </p>
          {parsed.length > 0 && (
            <ol className="max-h-40 list-decimal space-y-1 overflow-y-auto rounded-xl bg-surface/60 py-3 pl-9 pr-3 text-[12.5px] text-ink-muted">
              {parsed.slice(0, 60).map((p, i) => <li key={i} className="truncate">{p.q}</li>)}
            </ol>
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-line p-4 sm:flex-row sm:items-center sm:p-5">
          {isCustom && (
            <Button variant="ghost" className="sm:mr-auto" onClick={() => confirm("Бастапқы сұрақтарға («Кәсіпкерлік қызметтің тиімділігі») қайтасыз ба?") && onSave(null)}>
              Бастапқы сұрақтарға қайту
            </Button>
          )}
          <Button variant="outline" onClick={onClose} className={cn(!isCustom && "sm:ml-auto")}>Болдырмау</Button>
          <Button
            disabled={!parsed.length || parsed.length > 60}
            onClick={() => onSave({ title: title.trim() || "Ою-өрнек карточкалары", questions: parsed.slice(0, 60) })}
          >
            <Check className="h-4 w-4" /> Сақтау және жаңа ойын
          </Button>
        </div>
      </div>
    </div>
  );
}
