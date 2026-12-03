import { cn } from "@/lib/utils";

/*
 * Original education-themed illustrations (inline SVG, brand palette).
 * Forest #244538 · Sage #617D68 · Gold #B99A60 · Cream #F5F1E8 · Sand #E8E4D9
 */

const C = { forest: "#244538", sage: "#617D68", gold: "#B99A60", cream: "#F5F1E8", sand: "#E8E4D9", mint: "#DCE6E0", wheat: "#F0E6D2", clay: "#C98B6B", white: "#FFFFFF" };

/* ── Small reusable symbols (drawn in a 64×64 box) ───────────────── */

export function BookIcon({ x = 0, y = 0, s = 1, c1 = C.forest, c2 = C.gold }: { x?: number; y?: number; s?: number; c1?: string; c2?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M6 14 Q20 8 32 14 L32 54 Q20 48 6 54 Z" fill={C.white} stroke={c1} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M58 14 Q44 8 32 14 L32 54 Q44 48 58 54 Z" fill={C.white} stroke={c1} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M12 22 Q20 19 27 22 M12 29 Q20 26 27 29 M12 36 Q20 33 27 36 M37 22 Q44 19 52 22 M37 29 Q44 26 52 29" stroke={c2} strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  );
}

export function PencilIcon({ x = 0, y = 0, s = 1, r = -35 }: { x?: number; y?: number; s?: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${r} 32 32)`}>
      <rect x="26" y="4" width="12" height="40" rx="2" fill={C.gold} stroke={C.forest} strokeWidth="2" />
      <rect x="26" y="4" width="12" height="7" fill={C.clay} stroke={C.forest} strokeWidth="2" />
      <path d="M26 44 L32 58 L38 44 Z" fill={C.wheat} stroke={C.forest} strokeWidth="2" strokeLinejoin="round" />
      <path d="M30.5 54 L32 58 L33.5 54 Z" fill={C.forest} />
    </g>
  );
}

export function GlobeIcon({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="32" cy="27" r="19" fill={C.mint} stroke={C.forest} strokeWidth="2.5" />
      <path d="M20 18 Q26 14 30 20 Q28 26 22 26 Q17 24 20 18 Z M36 30 Q44 28 46 34 Q42 42 36 40 Q33 35 36 30 Z M34 12 Q40 11 42 16 Q37 18 34 12 Z" fill={C.sage} />
      <path d="M13 27 A19 19 0 0 0 51 27" fill="none" stroke={C.gold} strokeWidth="2" />
      <path d="M32 46 L32 52 M22 56 L42 56" stroke={C.forest} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

export function BulbIcon({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M32 8 a16 16 0 0 1 9 29 q-2 2 -2 6 h-14 q0 -4 -2 -6 a16 16 0 0 1 9 -29 z" fill={C.wheat} stroke={C.forest} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M27 49 h10 M28 54 h8" stroke={C.forest} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M28 33 q4 -8 8 0" stroke={C.gold} strokeWidth="2" fill="none" />
      <path d="M8 22 h5 M51 22 h5 M14 8 l4 4 M50 8 l-4 4" stroke={C.gold} strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

export function CapIcon({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M4 26 L32 14 L60 26 L32 38 Z" fill={C.forest} stroke={C.forest} strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 31 V42 Q32 52 48 42 V31 L32 38 Z" fill={C.sage} stroke={C.forest} strokeWidth="2" strokeLinejoin="round" />
      <path d="M52 29 V44" stroke={C.gold} strokeWidth="2.5" />
      <circle cx="52" cy="46" r="3" fill={C.gold} />
    </g>
  );
}

export function AbacusIcon({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  const beads = [[18, 22], [24, 22], [40, 22], [18, 34], [36, 34], [42, 34], [24, 46], [30, 46], [46, 46]];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="8" y="10" width="48" height="46" rx="4" fill="none" stroke={C.forest} strokeWidth="3" />
      {[22, 34, 46].map((yy) => <path key={yy} d={`M10 ${yy} H54`} stroke={C.gold} strokeWidth="1.5" />)}
      {beads.map(([bx, by], i) => <circle key={i} cx={bx} cy={by} r="4" fill={i % 3 === 0 ? C.clay : i % 3 === 1 ? C.sage : C.gold} />)}
    </g>
  );
}

export function BlocksIcon({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  const blocks: [number, number, string, string][] = [[6, 30, "Ә", C.wheat], [30, 30, "Б", C.mint], [18, 8, "А", C.white]];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {blocks.map(([bx, by, l, fill]) => (
        <g key={l}>
          <rect x={bx} y={by} width="24" height="24" rx="4" fill={fill} stroke={C.forest} strokeWidth="2.2" />
          <text x={bx + 12} y={by + 17.5} textAnchor="middle" fontSize="15" fontWeight="800" fill={C.forest} fontFamily="Manrope, sans-serif">{l}</text>
        </g>
      ))}
    </g>
  );
}

export function BellIcon({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M32 10 a3 3 0 0 1 3 3 v2 a15 15 0 0 1 12 15 v10 l5 6 h-40 l5 -6 v-10 a15 15 0 0 1 12 -15 v-2 a3 3 0 0 1 3 -3 z" fill={C.gold} stroke={C.forest} strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="32" cy="51" r="4" fill={C.forest} />
      <path d="M8 22 q-3 6 0 12 M56 22 q3 6 0 12" stroke={C.sage} strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </g>
  );
}

export function StarIcon({ x = 0, y = 0, s = 1, fill = C.gold }: { x?: number; y?: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M32 6 l7.6 15.4 17 2.5 -12.3 12 2.9 16.9 -15.2 -8 -15.2 8 2.9 -16.9 -12.3 -12 17 -2.5 z" fill={fill} stroke={C.forest} strokeWidth="2" strokeLinejoin="round" />
    </g>
  );
}

export function SpeechIcon({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M6 12 h36 a6 6 0 0 1 6 6 v16 a6 6 0 0 1 -6 6 h-20 l-10 8 v-8 h-6 a6 6 0 0 1 -6 -6 v-16 a6 6 0 0 1 6 -6 z" fill={C.white} stroke={C.forest} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M24 26 h34 a4 4 0 0 1 4 4 v14 a4 4 0 0 1 -4 4 h-4 v7 l-8 -7 h-22 a4 4 0 0 1 -4 -4 v-14 a4 4 0 0 1 4 -4 z" fill={C.forest} />
      <circle cx="33" cy="37" r="2.2" fill={C.gold} /><circle cx="41" cy="37" r="2.2" fill={C.gold} /><circle cx="49" cy="37" r="2.2" fill={C.gold} />
    </g>
  );
}

export function RulerIcon({ x = 0, y = 0, s = 1, r = 0 }: { x?: number; y?: number; s?: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${r} 32 32)`}>
      <rect x="4" y="24" width="56" height="16" rx="2" fill={C.wheat} stroke={C.forest} strokeWidth="2" />
      {[10, 16, 22, 28, 34, 40, 46, 52].map((xx, i) => <path key={xx} d={`M${xx} 24 v${i % 2 ? 5 : 8}`} stroke={C.forest} strokeWidth="1.6" />)}
    </g>
  );
}

/**
 * Asyq (sheep knucklebone) — drawn after the real bone: two rounded knobs, a waist,
 * the central «алшы» hollow and side ridges. Kids often dye them; the big red one is the «сақа».
 */
export function AsyqIcon({ x = 0, y = 0, s = 1, fill = "#F7E9CC", r = 0 }: { x?: number; y?: number; s?: number; fill?: string; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${r} 32 32)`}>
      <ellipse cx="32" cy="52" rx="22" ry="4" fill="#000" opacity="0.12" />
      <path d="M7 30 C5 16 17 9 25 15 C28 20 36 20 39 15 C47 9 59 16 57 30 C56 36 58 40 56 45 C52 54 42 52 39 45 C36 41 28 41 25 45 C22 52 12 54 8 45 C6 40 8 36 7 30 Z"
        fill={fill} stroke="#6B4A2B" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M23 27 C27 34 37 34 41 27 C39 38 25 38 23 27 Z" fill="#000" opacity="0.22" />
      <path d="M32 21 V24 M32 38 V41" stroke="#6B4A2B" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
      <path d="M14 24 C16 20 20 19 22 21 M50 24 C48 20 44 19 42 21" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" fill="none" />
      <path d="M15 38 C17 42 21 43 24 41 M49 38 C47 42 43 43 40 41" stroke="#6B4A2B" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" fill="none" />
      <ellipse cx="20" cy="22" rx="4" ry="2.2" fill="#fff" opacity="0.65" />
    </g>
  );
}

/** Kiyiz uy (yurt) with a shanyrak and ornament band. */
export function YurtIcon({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M8 36 Q32 6 56 36 Z" fill={C.cream} stroke={C.forest} strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="8" y="36" width="48" height="20" fill={C.white} stroke={C.forest} strokeWidth="2.4" />
      <path d="M8 42 H56" stroke={C.gold} strokeWidth="3" />
      {[14, 22, 30, 38, 46].map((xx) => <path key={xx} d={`M${xx} 40 l3 -3 l3 3`} fill="none" stroke={C.clay} strokeWidth="1.4" />)}
      <path d="M26 56 V46 Q32 42 38 46 V56 Z" fill={C.forest} />
      <circle cx="32" cy="16" r="4" fill="none" stroke={C.forest} strokeWidth="2" />
      <path d="M32 12 V20 M28 16 H36" stroke={C.forest} strokeWidth="1.4" />
    </g>
  );
}

/** Dombyra — two-stringed Kazakh instrument. */
export function DombyraIcon({ x = 0, y = 0, s = 1, r = -35 }: { x?: number; y?: number; s?: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${r} 32 32)`}>
      <path d="M32 30 Q46 34 44 48 Q40 60 32 60 Q24 60 20 48 Q18 34 32 30 Z" fill={C.gold} stroke={C.forest} strokeWidth="2.2" />
      <rect x="29.5" y="2" width="5" height="32" rx="2" fill={C.clay} stroke={C.forest} strokeWidth="1.8" />
      <circle cx="32" cy="46" r="4" fill={C.forest} />
      <path d="M31 4 V56 M33 4 V56" stroke={C.cream} strokeWidth="0.8" />
      <path d="M27 6 h-3 M27 11 h-3 M37 6 h3 M37 11 h3" stroke={C.forest} strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

/* ── Composed scenes ─────────────────────────────────────────────── */

function Sparkle({ x, y, s = 1, color = C.gold }: { x: number; y: number; s?: number; color?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -8 C1 -2 2 -1 8 0 C2 1 1 2 0 8 C-1 2 -2 1 -8 0 C-2 -1 -1 -2 0 -8 Z" fill={color} />;
}

/** Large hero scene: a teacher's desk with books, globe, abacus, letter blocks and a light bulb. */
export function HeroScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 360" className={className} role="img" aria-label="Оқу құралдары: кітаптар, глобус, есепшот, әріп текшелері">
      <circle cx="250" cy="170" r="150" fill={C.mint} opacity="0.55" />
      <circle cx="250" cy="170" r="110" fill={C.wheat} opacity="0.6" />
      <path d="M250 40 L370 160 L250 280 L130 160 Z" fill="none" stroke={C.gold} strokeWidth="1.5" strokeDasharray="4 6" opacity="0.7" />
      {/* blackboard */}
      <g transform="translate(150 52)">
        <rect width="200" height="120" rx="10" fill={C.forest} />
        <rect x="8" y="8" width="184" height="104" rx="6" fill="#2E5546" />
        <text x="24" y="44" fontSize="22" fontWeight="800" fill={C.cream} fontFamily="Manrope, sans-serif">Ә Б В</text>
        <text x="24" y="78" fontSize="18" fontWeight="700" fill={C.wheat} fontFamily="Manrope, sans-serif">2 + 3 = 5</text>
        <path d="M128 30 L150 52 L128 74 L106 52 Z M128 42 q-8 0 -6 8 q3 2 6 -1 M128 42 q8 0 6 8 q-3 2 -6 -1" fill="none" stroke={C.gold} strokeWidth="2" />
        <path d="M24 96 h60" stroke={C.cream} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      </g>
      {/* desk */}
      <rect x="60" y="270" width="380" height="16" rx="8" fill={C.sage} />
      <rect x="84" y="286" width="12" height="54" rx="4" fill={C.sage} opacity="0.7" />
      <rect x="404" y="286" width="12" height="54" rx="4" fill={C.sage} opacity="0.7" />
      {/* book stack */}
      <g transform="translate(86 214)">
        <rect x="0" y="36" width="96" height="20" rx="3" fill={C.gold} stroke={C.forest} strokeWidth="2" />
        <rect x="8" y="16" width="84" height="20" rx="3" fill={C.forest} stroke={C.forest} strokeWidth="2" />
        <rect x="2" y="-4" width="88" height="20" rx="3" fill={C.clay} stroke={C.forest} strokeWidth="2" />
        <path d="M14 46 h40 M20 26 h30 M14 6 h44" stroke={C.cream} strokeWidth="2" strokeLinecap="round" />
      </g>
      <GlobeIcon x={196} y={198} s={1.15} />
      <AbacusIcon x={292} y={208} s={1} />
      <BlocksIcon x={352} y={206} s={1} />
      <BulbIcon x={56} y={92} s={1.1} />
      <YurtIcon x={392} y={232} s={0.62} />
      <AsyqIcon x={186} y={286} s={0.5} r={-15} />
      <AsyqIcon x={214} y={290} s={0.45} fill={C.mint} r={20} />
      <DombyraIcon x={18} y={150} s={1.05} r={-20} />
      <CapIcon x={360} y={60} s={1.05} />
      <PencilIcon x={110} y={150} s={0.9} r={-30} />
      <Sparkle x={420} y={150} s={1.2} />
      <Sparkle x={70} y={200} s={0.8} color={C.sage} />
      <Sparkle x={300} y={34} s={0.9} />
    </svg>
  );
}

export type ArtKey = "lectures" | "games" | "lab" | "cases" | "library" | "heritage" | "classroom" | "diagnostics" | "profile" | "admin" | "dashboard";

/** Compact illustration shown next to each section title. */
export function ModuleArt({ art, className }: { art: ArtKey; className?: string }) {
  const content: Record<ArtKey, React.ReactNode> = {
    lectures: <><BookIcon x={34} y={34} s={1.3} /><PencilIcon x={92} y={22} s={0.9} r={25} /><BulbIcon x={4} y={6} s={0.7} /></>,
    games: <><BlocksIcon x={30} y={38} s={1.25} /><StarIcon x={96} y={12} s={0.75} /><AsyqIcon x={6} y={14} s={0.62} r={-20} /><AsyqIcon x={100} y={74} s={0.6} fill={C.mint} r={25} /></>,
    lab: <><SpeechIcon x={36} y={30} s={1.35} /><BulbIcon x={100} y={8} s={0.7} /></>,
    cases: <><BookIcon x={20} y={44} s={1.0} c2={C.clay} /><BulbIcon x={70} y={20} s={1.1} /></>,
    library: <><BookIcon x={10} y={52} s={0.9} /><BookIcon x={62} y={44} s={1.0} c1={C.sage} /><RulerIcon x={40} y={6} s={0.9} r={-12} /></>,
    heritage: <><YurtIcon x={36} y={26} s={1.3} /><DombyraIcon x={100} y={18} s={0.8} r={30} /><AsyqIcon x={6} y={78} s={0.6} /></>,
    classroom: <><BellIcon x={8} y={20} s={0.9} /><BlocksIcon x={70} y={52} s={1.0} /><PencilIcon x={100} y={6} s={0.8} r={30} /></>,
    diagnostics: <><circle cx="80" cy="70" r="46" fill={C.mint} stroke={C.forest} strokeWidth="3" /><path d="M80 34 L108 82 L58 96 L50 58 Z" fill={C.gold} fillOpacity="0.55" stroke={C.forest} strokeWidth="2.5" strokeLinejoin="round" /><circle cx="80" cy="70" r="3" fill={C.forest} /></>,
    profile: <><CapIcon x={40} y={20} s={1.3} /><StarIcon x={8} y={70} s={0.55} /><StarIcon x={118} y={64} s={0.55} fill={C.sage} /></>,
    admin: <><RulerIcon x={8} y={62} s={0.9} r={-8} /><BookIcon x={60} y={30} s={1.1} /><PencilIcon x={8} y={0} s={0.85} r={-20} /></>,
    dashboard: <><GlobeIcon x={44} y={30} s={1.2} /><StarIcon x={110} y={12} s={0.55} /><PencilIcon x={0} y={40} s={0.8} r={-25} /></>,
  };
  return (
    <svg viewBox="0 0 160 140" className={cn("h-28 w-32 shrink-0", className)} aria-hidden>
      <circle cx="80" cy="74" r="62" fill={C.cream} />
      <circle cx="80" cy="74" r="62" fill="none" stroke={C.sand} strokeWidth="2" strokeDasharray="3 5" />
      {content[art]}
    </svg>
  );
}

/** Subject icon for course cards (choice by course slug / title). */
export function CourseGlyph({ title, className }: { title: string; className?: string }) {
  const t = title.toLowerCase();
  const pick =
    t.includes("психолог") ? <BulbIcon x={8} y={8} s={1.25} /> :
    t.includes("дидактик") ? <AbacusIcon x={8} y={8} s={1.25} /> :
    t.includes("тәрбие") ? <SpeechIcon x={6} y={6} s={1.25} /> :
    t.includes("инклюзив") ? <StarIcon x={8} y={8} s={1.25} fill={C.sage} /> :
    t.includes("ата-ана") ? <SpeechIcon x={6} y={6} s={1.25} /> :
    t.includes("әдістеме") ? <BlocksIcon x={8} y={10} s={1.25} /> :
    t.includes("негіздер") ? <GlobeIcon x={8} y={8} s={1.25} /> :
    <BookIcon x={8} y={10} s={1.25} />;
  return (
    <svg viewBox="0 0 96 96" className={cn("h-16 w-16", className)} aria-hidden>
      <rect width="96" height="96" rx="24" fill={C.cream} />
      {pick}
    </svg>
  );
}

/** Confetti burst for successful results (pure CSS animation). */
export function Confetti() {
  const colors = [C.gold, C.forest, C.sage, C.clay, "#E2CFA8"];
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {Array.from({ length: 60 }).map((_, i) => (
        <span
          key={i}
          className="absolute top-[-12px] block h-3 w-2 animate-confetti rounded-sm"
          style={{
            left: `${(i * 37) % 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 12) * 0.08}s`,
            animationDuration: `${2.2 + ((i * 13) % 10) / 10}s`,
            transform: `rotate(${(i * 47) % 360}deg)`,
          }}
        />
      ))}
    </div>
  );
}
