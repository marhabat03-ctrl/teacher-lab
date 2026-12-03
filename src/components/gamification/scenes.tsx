"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { playSound } from "@/lib/sound";
import { QuestionCard, SoundToggle, TimerBadge, useStepGame, type StepGameProps } from "./games";
import { ASYQ_DYES, AsyqArt, Child, Elder, SAQA, WrongFind } from "./art";

/*
 * Animated national-game scenes («Асық ату», «Алтыбақан», «Ақсүйек»).
 * Each scene is driven by the same step engine: every answer is checked on the
 * server, and the result moves the story forward (a throw, a swing, a light).
 */

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/* ── shared frame ─────────────────────────────────────────────────── */

function Frame({ children, hud, footer, dark = false, g, total }: { children: React.ReactNode; hud: React.ReactNode; footer: React.ReactNode; dark?: boolean; g?: ReturnType<typeof useStepGame>; total?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const answered = !!g?.verdict;
  // On phones the scene and the answer buttons do not fit on one screen: when an answer is checked,
  // bring the scene back into view so its reaction (bone found, swing flying) is actually seen.
  useEffect(() => {
    const el = ref.current;
    if (!el || !answered) return;
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [answered]);
  return (
    <div ref={ref} className={cn("isolate scroll-mt-20 overflow-hidden rounded-3xl border p-1.5 shadow-lift", dark ? "border-forest-700 bg-forest-900" : "border-line bg-white")}>
      <div className="relative overflow-hidden rounded-[20px]">
        <div className="absolute inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 p-2.5 sm:p-3">{hud}</div>
        {children}
        {g?.verdict && total && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[4%] z-30 flex justify-center">
            <motion.button
              type="button"
              onClick={g.next}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9 }}
              className="pointer-events-auto whitespace-nowrap rounded-full bg-gold px-4 py-1.5 text-[13.5px] font-extrabold text-forest-900 shadow-lg ring-2 ring-ivory/70 hover:bg-gold-300"
            >
              {g.index + 1 >= total ? "Нәтижені көру →" : "Келесі →"}
            </motion.button>
          </div>
        )}
      </div>
      {footer}
    </div>
  );
}

function Dots({ total, history, index, className }: { total: number; history: boolean[]; index: number; className?: string }) {
  return (
    <div className={cn("mt-1.5 flex flex-wrap justify-center gap-1.5 rounded-[20px] bg-forest px-3 py-2.5", className)}>
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className={cn("h-3 w-3 rounded-full border border-ivory/60 transition-colors", i < history.length ? (history[i] ? "bg-sage-200" : "bg-[#C98B6B]") : i === index ? "animate-pulse bg-gold" : "bg-ivory/20")} />
      ))}
    </div>
  );
}

const pill = "rounded-full bg-white/90 px-3 py-1 text-[12.5px] font-extrabold shadow-sm ring-1 ring-black/5 backdrop-blur";

/* ════════════ «Асық ату» — the сақа flies along an arc and knocks the asyq off the line ════════════ */

export function AsyqGame({ attemptId, questions, progress = {}, onFinish }: StepGameProps) {
  const g = useStepGame(attemptId, questions, progress, onFinish);
  const n = questions.length;
  const won = g.history.filter(Boolean).length;
  const lives = 3 - g.history.filter((x) => !x).length;
  const xs = questions.map((_, i) => (n === 1 ? 50 : 12 + (i * 76) / (n - 1)));
  const lineY = 54;
  const tx = xs[g.index] ?? 50;
  const phase = g.verdict ? (g.verdict.correct ? "hit" : "miss") : "rest";
  const size = `${clamp(72 / n, 9, 14)}%`;

  useEffect(() => {
    if (g.verdict?.correct) {
      const t = setTimeout(() => playSound("asyq"), 520);
      return () => clearTimeout(t);
    }
  }, [g.verdict]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-5">
        <Frame
          g={g}
          total={n}
          hud={<>
            <span className={cn(pill, "flex items-center gap-1.5 text-gold-700")}>
              🏆 Ұтылған асық: {won}/{n}
            </span>
            <div className="flex items-center gap-2"><TimerBadge left={g.left} /><SoundToggle /></div>
            <span className={cn(pill, "flex gap-0.5 px-2")} aria-label={`Өмір: ${Math.max(0, lives)}`}>
              {[0, 1, 2].map((i) => (
                <motion.span key={i} animate={i < lives ? { scale: 1 } : { scale: [1.4, 0.9, 1] }} transition={{ duration: 0.4 }}>
                  <Heart className={cn("h-5 w-5", i < lives ? "fill-danger-400 text-danger-400" : "text-line-strong")} />
                </motion.span>
              ))}
            </span>
          </>}
          footer={<Dots total={n} history={g.history} index={g.index} />}
        >
          <div className="relative aspect-[4/3] w-full sm:aspect-[16/8]">
            <SteppeDay />
            {/* the «кон» line */}
            <div className="absolute inset-x-[6%] h-[3px] rounded-full bg-ivory/90 shadow-[0_1px_0_rgba(0,0,0,0.08)]" style={{ top: `${lineY}%` }} aria-hidden>
              <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_10px,rgba(182,154,99,0.55)_10px_14px)]" />
            </div>

            {/* asyqs on the line */}
            {questions.map((_, i) => {
              const done = i < g.history.length;
              const knocked = done && g.history[i];
              const missed = done && !g.history[i];
              const justNow = i === g.index && !!g.verdict;
              const target = i === g.index && !g.verdict;
              return (
                <div key={i} className="absolute -translate-x-1/2 -translate-y-[62%]" style={{ left: `${xs[i]}%`, top: `${lineY}%`, width: size }}>
                  {target && (
                    <motion.span
                      className="absolute left-1/2 top-[78%] h-[26%] w-[120%] -translate-x-1/2 rounded-[50%] border-2 border-gold"
                      animate={{ scale: [0.8, 1.15, 0.8], opacity: [0.9, 0.3, 0.9] }}
                      transition={{ duration: 1.4, repeat: Infinity }}
                      aria-hidden
                    />
                  )}
                  <motion.div
                    initial={false}
                    animate={
                      knocked
                        ? { x: 70 + (i % 3) * 30, y: -260, rotate: 420 + i * 40, opacity: 0 }
                        : missed
                          ? { opacity: 0.45, rotate: (i % 2 ? 8 : -8), filter: "grayscale(0.8)" }
                          : target
                            ? { y: [0, -7, 0], rotate: 0, opacity: 1, filter: "grayscale(0)" }
                            : { y: 0, rotate: ((i * 23) % 24) - 12, opacity: 1, filter: "grayscale(0)" }
                    }
                    transition={
                      knocked
                        ? { duration: justNow ? 0.9 : 0, delay: justNow ? 0.55 : 0, ease: [0.2, 0.7, 0.4, 1] }
                        : target
                          ? { y: { duration: 1.2, repeat: Infinity, ease: "easeInOut" } }
                          : { duration: 0.4 }
                    }
                  >
                    <AsyqArt color={ASYQ_DYES[i % ASYQ_DYES.length]} className="w-full" />
                  </motion.div>
                  {knocked && justNow && (
                    <motion.span
                      className="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold px-2 py-0.5 text-[13px] font-black text-forest-900 shadow"
                      initial={{ opacity: 0, y: 0, scale: 0.6 }}
                      animate={{ opacity: [0, 1, 1, 0], y: -46, scale: 1 }}
                      transition={{ duration: 1.3, delay: 0.55 }}
                    >
                      +1
                    </motion.span>
                  )}
                  {missed && justNow && (
                    <motion.span className="absolute -top-2 left-1/2 -translate-x-1/2 text-[18px]" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0], y: -30 }} transition={{ duration: 1.2, delay: 0.5 }}>
                      💨
                    </motion.span>
                  )}
                </div>
              );
            })}

            {/* the сақа */}
            <motion.div
              className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
              style={{ width: `${clamp(72 / n, 9, 14) + 1}%` }}
              initial={false}
              animate={
                phase === "hit"
                  ? { left: ["50%", `${(50 + tx) / 2}%`, `${tx}%`], top: ["82%", "14%", `${lineY - 2}%`], rotate: [0, 380, 720], scale: [1, 0.78, 0.85] }
                  : phase === "miss"
                    ? { left: ["50%", `${(50 + tx) / 2}%`, `${(50 + tx) / 2 + 3}%`], top: ["82%", "70%", "72%"], rotate: [0, 160, 140, 175], scale: [1, 0.9, 0.9] }
                    : { left: "50%", top: "82%", rotate: 0, scale: 1 }
              }
              transition={phase === "rest" ? { duration: 0.35 } : { duration: phase === "hit" ? 0.6 : 0.75, ease: "easeOut" }}
            >
              <AsyqArt color={SAQA} className="w-full drop-shadow-md" />
            </motion.div>
            {phase === "rest" && (
              <motion.div className="absolute left-1/2 top-[82%] z-10 -translate-x-1/2 translate-y-[30%] text-[11px] font-bold text-forest-700/70" animate={{ y: [0, 4, 0] }} transition={{ duration: 1.6, repeat: Infinity }} aria-hidden>
                ▲
              </motion.div>
            )}

            {/* collected asyqs */}
            <div className="absolute bottom-[4%] left-[3%] z-10 flex max-w-[40%] flex-wrap gap-0.5">
              {g.history.map((ok, i) => ok && (
                <motion.span key={i} initial={{ scale: 0, y: -20 }} animate={{ scale: 1, y: 0 }} transition={{ delay: i === g.index && g.verdict ? 1.2 : 0, type: "spring", stiffness: 300, damping: 15 }} className="block w-7 sm:w-9">
                  <AsyqArt color={ASYQ_DYES[i % ASYQ_DYES.length]} className="w-full" shadow={false} />
                </motion.span>
              ))}
            </div>
          </div>
        </Frame>
        <p className="-mt-2 text-center text-[12.5px] font-bold text-gold-700">Қызыл сақа — дұрыс жауап асықты сызықтан ұшырады!</p>
        <QuestionCard g={g} total={n} />
      </div>
    </MotionConfig>
  );
}

function SteppeDay() {
  return (
    <svg viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="sd-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CFE0D6" />
          <stop offset="100%" stopColor="#F4F0E7" />
        </linearGradient>
        <linearGradient id="sd-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C9B58A" />
          <stop offset="100%" stopColor="#B89F6E" />
        </linearGradient>
        <radialGradient id="sd-kon" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E6D5AE" />
          <stop offset="100%" stopColor="#E6D5AE" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="400" fill="url(#sd-sky)" />
      <motion.g style={{ originX: "680px", originY: "70px" }} animate={{ rotate: 360 }} transition={{ duration: 60, repeat: Infinity, ease: "linear" }}>
        {Array.from({ length: 12 }).map((_, i) => <rect key={i} x="677" y="18" width="6" height="16" rx="3" fill="#E8C98A" transform={`rotate(${i * 30} 680 70)`} />)}
      </motion.g>
      <circle cx="680" cy="70" r="28" fill="#F1D9A0" />
      <motion.g animate={{ x: [0, 50, 0] }} transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }} fill="#FFFFFF" opacity="0.9">
        <ellipse cx="140" cy="62" rx="44" ry="14" /><ellipse cx="170" cy="50" rx="28" ry="15" /><ellipse cx="420" cy="44" rx="36" ry="11" />
      </motion.g>
      <path d="M0 150 Q160 110 330 140 T640 128 T800 138 V400 H0 Z" fill="#A9C2B0" />
      <path d="M0 172 Q200 140 420 168 T800 160 V400 H0 Z" fill="#8FAD99" />
      {/* yurt */}
      <g transform="translate(610 120)">
        <path d="M0 34 Q30 0 60 34 Z" fill="#F7F1E4" /><rect x="0" y="34" width="60" height="22" fill="#FBF7EE" />
        <path d="M0 40 H60" stroke="#B69A63" strokeWidth="3" /><path d="M24 56 V44 Q30 40 36 44 V56 Z" fill="#203D32" />
        <path d="M22 8 Q30 2 38 8" stroke="#B69A63" strokeWidth="2" fill="none" />
      </g>
      <path d="M0 190 Q400 172 800 190 V400 H0 Z" fill="url(#sd-ground)" />
      <ellipse cx="400" cy="230" rx="360" ry="70" fill="url(#sd-kon)" />
      {[60, 150, 700, 760, 250, 560].map((x, i) => (
        <path key={x} d={`M${x} ${340 + (i % 3) * 14} q4 -14 8 0 q4 -18 8 0 q4 -12 8 0`} stroke="#8E7A50" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.6" />
      ))}
    </svg>
  );
}

/* ════════════ «Алтыбақан» — every correct answer makes the swing fly higher ════════════ */

const STARS = [
  [30, 30], [70, 60], [110, 22], [160, 48], [205, 18], [245, 64], [290, 30], [330, 56], [372, 20], [470, 90],
  [20, 96], [95, 110], [185, 92], [318, 100], [400, 70], [455, 40], [140, 132], [262, 120], [350, 140], [60, 150],
] as const;

const PLAYER_SHIRTS = ["#2F5D4E", "#A6513E"] as const;

export function AltybakanGame({ attemptId, questions, progress = {}, onFinish }: StepGameProps) {
  // «Жұппен»: two players on one device answer in turns (odd questions — 1st, even — 2nd).
  const [mode, setMode] = useState<"solo" | "pair" | null>(null);
  const [names, setNames] = useState(["", ""]);
  const g = useStepGame(attemptId, questions, progress, onFinish, mode === null);
  const n = questions.length;
  const good = g.history.filter(Boolean).length;
  const bad = g.history.length - good;
  const base = clamp(5 + good * (36 / Math.max(1, n)) * 1.1 - bad * 2, 4, 42);
  // The answer moves the swing at once: a correct one pushes it hard, a wrong one nearly stops it.
  const moment = g.verdict ? (g.verdict.correct ? "up" : "down") : null;
  const amp = moment === "up" ? clamp(base + 16, 20, 56) : moment === "down" ? 3 : base;
  const period = moment === "up" ? 1.15 : moment === "down" ? 0.5 : 1.8;
  const height = Math.round((good / Math.max(1, n)) * 100);
  const pair = mode === "pair";
  const label = (i: number) => names[i].trim() || `${i + 1}-ойыншы`;
  const turn = g.index % 2;
  const scores = [0, 1].map((p) => g.history.filter((ok, i) => ok && i % 2 === p).length);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    if (g.verdict?.correct) setBurst((b) => b + 1);
  }, [g.verdict]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-5">
        <Frame
          g={g}
          total={n}
          dark
          hud={<>
            <span className={cn(pill, "text-forest")}>🌙 Алтыбақан{pair && mode && <> · Кезек: <span style={{ color: PLAYER_SHIRTS[turn] }}>{label(turn)}</span></>}</span>
            <div className="flex items-center gap-2"><TimerBadge left={g.left} /><SoundToggle /></div>
          </>}
          footer={<Dots total={n} history={g.history} index={g.index} className="bg-forest-800" />}
        >
          <div className="relative aspect-[5/4] w-full sm:aspect-[5/3]">
            <svg viewBox="0 0 500 300" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden>
              <defs>
                <linearGradient id="ab-sky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14261F" />
                  <stop offset="55%" stopColor="#2C4A3E" />
                  <stop offset="100%" stopColor="#B98E5A" />
                </linearGradient>
                <radialGradient id="ab-moon">
                  <stop offset="0%" stopColor="#FFF4D6" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#FFF4D6" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="ab-fire">
                  <stop offset="0%" stopColor="#FFD58A" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#FFD58A" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="500" height="300" fill="url(#ab-sky)" />
              {STARS.map(([x, y], i) => (
                <motion.circle key={i} cx={x} cy={y} r={i % 4 === 0 ? 1.8 : 1.1} fill="#FFF6DC" animate={{ opacity: [0.25, 1, 0.25] }} transition={{ duration: 2 + (i % 5) * 0.6, repeat: Infinity, delay: (i % 7) * 0.3 }} />
              ))}
              <circle cx="430" cy="52" r="46" fill="url(#ab-moon)" />
              <circle cx="430" cy="52" r="17" fill="#F6E7BF" />
              <circle cx="438" cy="46" r="15" fill="#22392F" opacity="0.9" />
              <path d="M0 226 Q90 196 190 220 T380 210 T500 220 V300 H0 Z" fill="#1E3A30" />
              {/* distant yurts with warm doors */}
              {[[50, 206], [395, 196]].map(([x, y]) => (
                <g key={x} transform={`translate(${x} ${y})`}>
                  <path d="M0 18 Q18 0 36 18 Z" fill="#2E4C40" /><rect x="0" y="18" width="36" height="12" fill="#2E4C40" />
                  <motion.rect x="14" y="21" width="8" height="9" rx="1" fill="#F6C76E" animate={{ opacity: [0.7, 1, 0.7] }} transition={{ duration: 3, repeat: Infinity }} />
                </g>
              ))}
              <path d="M0 252 Q250 236 500 252 V300 H0 Z" fill="#16302A" />
              {/* campfire */}
              <g transform="translate(70 262)">
                <circle r="34" fill="url(#ab-fire)" />
                <path d="M-12 8 L12 2 M-12 2 L12 8" stroke="#5B3A29" strokeWidth="4" strokeLinecap="round" />
                <motion.path d="M-8 4 Q-6 -14 0 -22 Q6 -12 8 4 Z" fill="#F39C4A" style={{ originX: "0px", originY: "4px" }} animate={{ scaleY: [1, 1.25, 0.9, 1.15, 1] }} transition={{ duration: 0.9, repeat: Infinity }} />
                <motion.path d="M-4 4 Q-2 -6 0 -12 Q3 -5 4 4 Z" fill="#FFE08A" style={{ originX: "0px", originY: "4px" }} animate={{ scaleY: [1, 0.8, 1.2, 1] }} transition={{ duration: 0.7, repeat: Infinity }} />
              </g>
              {/* six poles: two tripods and a crossbar */}
              {[150, 350].map((x) => (
                <g key={x} strokeLinecap="round">
                  <path d={`M${x} 64 L${x} 270`} stroke="#4A3524" strokeWidth="6" />
                  <path d={`M${x} 64 L${x - 46} 268 M${x} 64 L${x + 46} 268`} stroke="#7A5638" strokeWidth="7" />
                  <path d={`M${x - 3} 70 L${x - 40} 230`} stroke="#A07A52" strokeWidth="2" opacity="0.6" />
                </g>
              ))}
              <path d="M132 62 H368" stroke="#8B6340" strokeWidth="8" strokeLinecap="round" />
              <path d="M136 60 H364" stroke="#B88E5E" strokeWidth="2" strokeLinecap="round" />
              {/* ribbons */}
              {[[170, "#B69A63"], [205, "#C25B44"], [295, "#DCE5DC"], [330, "#B69A63"]].map(([x, c], i) => (
                <motion.path key={i} d={`M${x} 64 q4 12 -2 22 q8 -6 10 -18 Z`} fill={c as string} style={{ originX: `${x}px`, originY: "64px" }} animate={{ rotate: [-12, 12, -12] }} transition={{ duration: 1.6 + i * 0.3, repeat: Infinity, ease: "easeInOut" }} />
              ))}
            </svg>

            {/* the swing */}
            <motion.div
              className="absolute left-1/2 top-[21.3%] h-[51%] w-[30%] -translate-x-1/2"
              style={{ originX: 0.5, originY: 0 }}
              animate={{ rotate: [-amp, amp] }}
              transition={{ duration: period, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
            >
              <span className="absolute left-[10%] top-0 h-[94%] w-[3px] -translate-x-1/2 rounded bg-gradient-to-b from-[#D9BE8C] to-[#A9834F]" />
              <span className="absolute right-[10%] top-0 h-[94%] w-[3px] translate-x-1/2 rounded bg-gradient-to-b from-[#D9BE8C] to-[#A9834F]" />
              <span className="absolute inset-x-[2%] bottom-0 h-[7%] rounded-md bg-[#8E5F3B] shadow-[0_3px_0_#5B3A29]">
                <span className="absolute inset-x-[8%] top-1/2 h-[2px] -translate-y-1/2 bg-[repeating-linear-gradient(90deg,#D7B06A_0_6px,transparent_6px_10px)]" />
              </span>
              {[0, 1].map((p) => (
                <div key={p} className={cn("absolute bottom-[6%] w-[34%]", p ? "right-[14%]" : "left-[14%]")}>
                  {pair && !g.verdict && turn === p && <motion.span className="absolute -inset-[18%] rounded-full bg-[radial-gradient(circle,rgba(246,199,110,0.55),transparent_65%)]" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.2, repeat: Infinity }} />}
                  <Child shirt={PLAYER_SHIRTS[p]} hat={p ? "uki" : "taqiya"} className="relative w-full" arm={moment === "down" ? "down" : "up"} />
                </div>
              ))}
              {/* notes of the song fly from the swing on a correct answer */}
              {burst > 0 && [0, 1, 2].map((k) => (
                <motion.span key={`${burst}-${k}`} className="absolute top-[30%] text-[20px] font-black text-gold-200" style={{ left: `${25 + k * 25}%` }} initial={{ opacity: 0, y: 0 }} animate={{ opacity: [0, 1, 0], y: -90, x: (k - 1) * 30 }} transition={{ duration: 1.6, delay: k * 0.15 }} aria-hidden>
                  ♪
                </motion.span>
              ))}
            </motion.div>

            {/* height meter */}
            <div className="absolute bottom-[8%] right-[3%] top-[22%] z-10 flex w-9 flex-col items-center gap-1 sm:w-11">
              <div className="relative w-2.5 flex-1 overflow-hidden rounded-full bg-ivory/15 ring-1 ring-ivory/25">
                <motion.div className="absolute inset-x-0 bottom-0 rounded-full bg-gradient-to-t from-gold-600 to-gold-200" initial={false} animate={{ height: `${height}%` }} transition={{ type: "spring", stiffness: 120, damping: 14 }} />
              </div>
              <span className="num text-[11px] font-black text-gold-200">{height}%</span>
            </div>

            <AnimatePresence>
              {moment && (
                <motion.div key={`ab-${g.index}`} className="absolute inset-x-0 top-[30%] z-20 sm:top-[16%] flex justify-center" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 15 }}>
                  <span className={cn("rounded-2xl px-4 py-1 text-[16px] font-black shadow-lg ring-4 sm:text-[20px]", moment === "up" ? "bg-gold text-forest-900 ring-ivory/80" : "bg-[#3B2A1E] text-ivory ring-[#C98B6B]/60")}>
                    {moment === "up" ? (pair ? `${label(turn)}: биікке!` : "Биікке!") : (pair ? `${label(turn)}: әткеншек баяулады...` : "Әткеншек баяулады...")}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {mode === null && (
              <div className="absolute inset-0 z-40 flex items-center justify-center bg-forest-900/75 p-4 backdrop-blur-[2px]">
                <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-center shadow-lift">
                  <p className="text-[16px] font-bold text-ink">Қалай ойнайсыз?</p>
                  <p className="mt-1 text-[12.5px] text-ink-muted">Жұппен ойнағанда екі ойыншы бір құрылғыда кезекпен жауап береді. Әр дұрыс жауап әткеншекті биікке көтереді.</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {[0, 1].map((p) => (
                      <input key={p} value={names[p]} maxLength={20} onChange={(e) => setNames((v) => v.map((x, i) => (i === p ? e.target.value : x)))} placeholder={`${p + 1}-ойыншы аты`}
                        className="h-10 rounded-xl border-2 px-3 text-[13.5px] outline-none focus:border-gold" style={{ borderColor: `${PLAYER_SHIRTS[p]}55` }} aria-label={`${p + 1}-ойыншының аты`} />
                    ))}
                  </div>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <button type="button" onClick={() => setMode("pair")} className="h-11 flex-1 rounded-xl bg-forest text-[14px] font-bold text-white hover:bg-forest-600">👫 Жұппен ойнау</button>
                    <button type="button" onClick={() => setMode("solo")} className="h-11 flex-1 rounded-xl border-2 border-line text-[14px] font-bold text-forest hover:border-forest/40">Жалғыз ойнау</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Frame>
        {pair && (
          <div className="grid grid-cols-2 gap-2">
            {[0, 1].map((p) => (
              <div key={p} className={cn("flex items-center justify-between rounded-2xl border-2 bg-white px-4 py-2.5 shadow-card transition", turn === p && !g.verdict ? "border-gold" : "border-line")}>
                <span className="flex items-center gap-2 text-[13.5px] font-bold"><span className="h-3 w-3 rounded-full" style={{ background: PLAYER_SHIRTS[p] }} />{label(p)}</span>
                <span className="num text-[15px] font-black text-forest">{scores[p]}</span>
              </div>
            ))}
          </div>
        )}
        <QuestionCard g={g} total={n} />
      </div>
    </MotionConfig>
  );
}

/* ════════════ «Ақсүйек» — the light searches the night steppe for the white bone ════════════ */

function Bone({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 40" className={className} aria-hidden>
      <defs>
        <linearGradient id="bone-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DCD3C0" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="36" rx="50" ry="3.5" fill="#000" opacity="0.25" />
      <path d="M16 8 C6 2 0 12 6 18 C0 24 6 34 16 28 C20 26 24 24 30 24 H90 C96 24 100 26 104 28 C114 34 120 24 114 18 C120 12 114 2 104 8 C100 10 96 12 90 12 H30 C24 12 20 10 16 8 Z" fill="url(#bone-g)" />
      <path d="M30 15 H90" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

/** Where the elder searches in each round (x %, light circle centre). */
const SPOTS = [30, 62, 44, 74, 36, 56, 26, 68, 48, 40];
const WRONG_LABELS = ["Тас екен...", "Ескі етік екен...", "Құрғақ бұтақ екен..."];

export function AksuiekGame({ attemptId, questions, progress = {}, onFinish }: StepGameProps) {
  const g = useStepGame(attemptId, questions, progress, onFinish);
  const n = questions.length;
  const good = g.history.filter(Boolean).length;
  // Each question is one throw of the bone into the dark: the elder searches at a new spot.
  const x = SPOTS[g.index % SPOTS.length];
  const result = g.verdict ? (g.verdict.correct ? "found" : "wrong") : "search";
  const pose = result === "found" ? "joy" : result === "wrong" ? "sad" : "search";

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-5">
        <Frame
          g={g}
          total={n}
          dark
          hud={<>
            <span className={cn(pill, "text-forest")}>✨ Ақсүйек</span>
            <div className="flex items-center gap-2"><TimerBadge left={g.left} /><SoundToggle /></div>
          </>}
          footer={<Dots total={n} history={g.history} index={g.index} className="bg-forest-800" />}
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/8]">
            {/* night sky */}
            <svg viewBox="0 0 800 400" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 h-full w-full" aria-hidden>
              <defs>
                <linearGradient id="ak-sky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0C1A15" />
                  <stop offset="100%" stopColor="#24443A" />
                </linearGradient>
                <radialGradient id="ak-moon">
                  <stop offset="0%" stopColor="#FFF4D6" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#FFF4D6" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="800" height="400" fill="url(#ak-sky)" />
              {STARS.map(([sx, sy], i) => (
                <motion.circle key={i} cx={sx * 1.6} cy={sy * 0.95} r={i % 4 === 0 ? 2 : 1.2} fill="#FFF6DC" animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 2.2 + (i % 5) * 0.5, repeat: Infinity, delay: (i % 6) * 0.4 }} />
              ))}
              <circle cx="130" cy="70" r="70" fill="url(#ak-moon)" />
              <circle cx="130" cy="70" r="26" fill="#F6E7BF" />
              <circle cx="122" cy="62" r="5" fill="#E8D3A0" /><circle cx="140" cy="80" r="3.5" fill="#E8D3A0" />
              <path d="M0 170 Q140 140 300 160 T600 150 T800 160 V400 H0 Z" fill="#183229" />
            </svg>

            {/* ground with grass and the darkness around the lantern light */}
            <div className="absolute inset-x-0 bottom-0 top-[40%] overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-[#2C4C3F] to-[#1C352C]" />
              <svg viewBox="0 0 800 240" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
                {Array.from({ length: 26 }).map((_, i) => {
                  const gx = (i * 131) % 800, gy = 40 + ((i * 67) % 190);
                  return <path key={i} d={`M${gx} ${gy} q3 -12 6 0 q3 -16 6 0 q3 -10 6 0`} stroke="#5F8A72" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.8" />;
                })}
              </svg>
              <motion.div
                className="pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  boxShadow: "0 0 0 2400px rgba(5,13,10,0.93), inset 0 0 28px 22px rgba(5,13,10,0.93)",
                  background: result === "found" ? "radial-gradient(circle, rgba(255,231,168,0.32), transparent 70%)" : "radial-gradient(circle, rgba(255,231,168,0.16), transparent 70%)",
                }}
                initial={false}
                animate={{ left: `${x + 8}%`, top: "58%", width: result === "found" ? "58%" : result === "wrong" ? "30%" : "38%", opacity: result === "wrong" ? [1, 0.55, 1, 0.7, 1] : 1 }}
                transition={{ left: { duration: 1.1, ease: "easeInOut" }, width: { duration: 0.7 }, opacity: { duration: 0.8 } }}
              />
            </div>

            {/* the elder walks to the new spot, then reacts to the answer */}
            <motion.div
              className="absolute top-[42%] z-10 w-[15%] -translate-x-1/2 sm:w-[10%]"
              initial={false}
              animate={{ left: `${x}%` }}
              transition={{ duration: 1.1, ease: "easeInOut" }}
            >
              <motion.div
                key={`${g.index}-${result}`}
                style={{ originX: 0.5, originY: 1 }}
                animate={
                  result === "search" ? { y: [0, -3, 0] }
                    : result === "found" ? { y: [0, -14, 0, -8, 0] }
                      : { rotate: [0, -7, 7, -7, 7, -4, 0] }
                }
                transition={result === "search" ? { duration: 0.7, repeat: Infinity } : { duration: 1.3, delay: 0.35 }}
              >
                <Elder pose={pose} className="w-full" />
              </motion.div>
            </motion.div>

            {/* what he found: the white bone, or a stone / boot / twig */}
            <AnimatePresence>
              {result !== "search" && (
                <motion.div
                  key={`find-${g.index}`}
                  className="absolute z-20 w-[16%] -translate-x-1/2 sm:w-[11%]"
                  style={{ left: `${x + 12}%` }}
                  initial={{ top: "80%", opacity: 0, scale: 0.4, rotate: -20 }}
                  animate={result === "found" ? { top: "36%", opacity: 1, scale: 1.1, rotate: [0, -10, 0] } : { top: "70%", opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: "spring", stiffness: 160, damping: 13 }}
                >
                  {result === "found" && <motion.span className="absolute -inset-[60%] rounded-full bg-[radial-gradient(circle,rgba(255,244,214,0.75),transparent_65%)]" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.4, repeat: Infinity }} />}
                  {result === "found" ? <Bone className="relative w-full" /> : <WrongFind kind={g.index} className="relative w-full" />}
                </motion.div>
              )}
            </AnimatePresence>

            {/* caption of the moment */}
            <AnimatePresence>
              {result !== "search" && (
                <motion.div key={`cap-${g.index}`} className="absolute inset-x-0 top-[18%] z-20 flex justify-center" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 15, delay: 0.25 }}>
                  <span className={cn("rounded-2xl px-4 py-1 text-[17px] font-black shadow-lg ring-4 sm:text-[22px]", result === "found" ? "bg-gold text-forest-900 ring-ivory/80" : "bg-[#3B2A1E] text-ivory ring-[#C98B6B]/60")}>
                    {result === "found" ? "Ақсүйек табылды!" : `${WRONG_LABELS[g.index % WRONG_LABELS.length]} Сүйек емес!`}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* collected bones */}
            <div className="absolute bottom-[4%] left-[3%] z-20 flex items-center gap-1.5 rounded-full bg-forest-900/75 px-3 py-1 text-[12px] font-bold text-gold-200 ring-1 ring-gold/30">
              <Bone className="h-3.5 w-7" /> {good}/{n}
            </div>
          </div>
        </Frame>
        <QuestionCard g={g} total={n} />
      </div>
    </MotionConfig>
  );
}
