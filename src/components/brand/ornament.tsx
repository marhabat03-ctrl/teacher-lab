import { cn } from "@/lib/utils";

/** Round SVG coordinates so server and client render identical attribute strings. */
const r2 = (n: number) => Math.round(n * 100) / 100;

/*
 * Ethno Modern ornament library.
 * Geometric, line-based reinterpretations of Kazakh motifs: шаңырақ (yurt crown),
 * қошқар мүйіз (ram's horn), кереге (lattice wall) and the rhombus (ромб) element.
 * All drawings are pure stroke SVG and inherit `currentColor` unless a colour is passed.
 */

const GOLD = "rgb(var(--c-gold))";

/* ── Қошқар мүйіз — a symmetric pair of horn spirals ─────────────── */
export function KoshkarMuiz({ className, stroke = "currentColor", strokeWidth = 1.6 }: { className?: string; stroke?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden>
      <g stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <path d="M32 54 V30" />
        <path d="M32 30 C32 18 46 13 51 22 C55 30 47 37 41.5 32.5 C37.5 29 41 23.5 45 26" />
        <path d="M32 30 C32 18 18 13 13 22 C9 30 17 37 22.5 32.5 C26.5 29 23 23.5 19 26" />
        <path d="M26 46 L32 40 L38 46 L32 52 Z" />
      </g>
    </svg>
  );
}

/* ── Шаңырақ — the crown of the yurt: circle, crossed bars and radiating уық ── */
export function Shanyrak({ className, stroke = "currentColor", accent = GOLD, rays = true, strokeWidth = 1.2 }: { className?: string; stroke?: string; accent?: string; rays?: boolean; strokeWidth?: number }) {
  const R = 78;
  const bars = [-30, 0, 30].map((d) => {
    const h = r2(Math.sqrt(R * R - d * d));
    return { d, h };
  });
  return (
    <svg viewBox="0 0 240 240" className={className} fill="none" aria-hidden>
      <g transform="translate(120 120)" strokeLinecap="round">
        {rays && Array.from({ length: 36 }).map((_, i) => {
          const a = (i * 10 * Math.PI) / 180;
          const long = i % 3 === 0;
          return <line key={i} x1={r2(Math.cos(a) * 92)} y1={r2(Math.sin(a) * 92)} x2={r2(Math.cos(a) * (long ? 116 : 104))} y2={r2(Math.sin(a) * (long ? 116 : 104))} stroke={long ? accent : stroke} strokeOpacity={long ? 0.9 : 0.45} strokeWidth={strokeWidth} />;
        })}
        <circle r="90" stroke={accent} strokeWidth={strokeWidth * 1.4} />
        <circle r={R} stroke={stroke} strokeWidth={strokeWidth} strokeOpacity="0.7" />
        {bars.map(({ d, h }) => (
          <g key={d} stroke={stroke} strokeWidth={strokeWidth}>
            <path d={`M${d} ${-h} Q${d * 1.9} 0 ${d} ${h}`} />
            <path d={`M${-h} ${d} Q0 ${d * 1.9} ${h} ${d}`} />
          </g>
        ))}
        <path d="M0 -14 L14 0 L0 14 L-14 0 Z" stroke={accent} strokeWidth={strokeWidth * 1.3} />
        <circle r="3" fill={accent} />
      </g>
    </svg>
  );
}

/* ── Кереге — the lattice wall, as a horizontal band ─────────────── */
export function KeregeBand({ className, stroke = GOLD, opacity = 0.5 }: { className?: string; stroke?: string; opacity?: number }) {
  return (
    <svg className={cn("h-4 w-full", className)} viewBox="0 0 240 16" preserveAspectRatio="none" aria-hidden>
      <defs>
        <pattern id="tl-kerege" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M0 0 L16 16 M16 0 L0 16" stroke={stroke} strokeOpacity={opacity} strokeWidth="0.9" />
          <circle cx="8" cy="8" r="1.1" fill={stroke} fillOpacity={opacity + 0.2} />
        </pattern>
      </defs>
      <rect width="240" height="16" fill="url(#tl-kerege)" />
    </svg>
  );
}

/* ── Divider: hairline — rhombus — horns — rhombus — hairline ─────── */
export function OrnamentDivider({ className, tone = "gold" }: { className?: string; tone?: "gold" | "light" }) {
  const c = tone === "light" ? "rgba(255,255,255,0.55)" : GOLD;
  return (
    <div className={cn("flex items-center gap-3", className)} aria-hidden>
      <span className="h-px flex-1" style={{ background: `linear-gradient(90deg, transparent, ${c})` }} />
      <svg viewBox="0 0 72 16" className="h-4 w-[72px] shrink-0" fill="none">
        <g stroke={c} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 8 L8 4 L12 8 L8 12 Z" />
          <path d="M60 8 L64 4 L68 8 L64 12 Z" />
          <path d="M36 13 V8 M36 8 C36 3 43 1.5 45 5 C46.5 8 43 10 41 8.2 M36 8 C36 3 29 1.5 27 5 C25.5 8 29 10 31 8.2" />
        </g>
      </svg>
      <span className="h-px flex-1" style={{ background: `linear-gradient(270deg, transparent, ${c})` }} />
    </div>
  );
}

/* ── Corner ornament: a quarter of a rhombus frame with a horn curl ── */
export function CornerOrnament({ className, stroke = GOLD }: { className?: string; stroke?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden>
      <g stroke={stroke} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 30 V2 H30" />
        <path d="M10 38 V10 H38" strokeOpacity="0.5" />
        <path d="M10 10 C22 10 28 18 24 24 C21 28 15 26 16 21" />
        <path d="M2 2 L10 10" />
      </g>
    </svg>
  );
}

/* ── Rhombus bullet ──────────────────────────────────────────────── */
export function Rhombus({ className }: { className?: string }) {
  return <span aria-hidden className={cn("inline-block h-[7px] w-[7px] shrink-0 rotate-45 border border-gold", className)} />;
}

/* ── Section emblems: one line-art glyph per platform area ───────── */
export type EmblemKey = "lectures" | "games" | "lab" | "cases" | "library" | "heritage" | "classroom" | "diagnostics" | "profile" | "admin" | "dashboard";

function EmblemGlyph({ k }: { k: EmblemKey }) {
  switch (k) {
    case "lectures":
      return (<>
        <path d="M30 40 Q45 34 60 40 V84 Q45 78 30 84 Z M90 40 Q75 34 60 40 V84 Q75 78 90 84 Z" />
        <path d="M37 52 H52 M37 60 H52 M37 68 H48 M68 52 H83 M68 60 H83" strokeOpacity="0.55" />
      </>);
    case "games":
      return (<>
        <path d="M60 30 L78 48 L60 66 L42 48 Z" />
        <path d="M42 54 L58 70 L42 86 L26 70 Z M78 54 L94 70 L78 86 L62 70 Z" strokeOpacity="0.6" />
        <circle cx="60" cy="48" r="5" />
      </>);
    case "lab":
      return (<>
        <path d="M60 28 L86 43 V73 L60 88 L34 73 V43 Z" />
        <circle cx="60" cy="58" r="6" />
        <path d="M60 52 V36 M65 61 L80 70 M55 61 L40 70" strokeOpacity="0.6" />
        <circle cx="60" cy="34" r="2.5" /><circle cx="82" cy="71" r="2.5" /><circle cx="38" cy="71" r="2.5" />
      </>);
    case "cases":
      return (<>
        <path d="M30 36 H90 V74 H58 L44 86 V74 H30 Z" />
        <path d="M52 50 C52 44 68 44 68 50 C68 55 60 55 60 61 M60 66 V67" />
      </>);
    case "library":
      return (<>
        <path d="M32 86 V36 H46 V86 M46 86 V30 H60 V86 M66 86 L74 38 L88 41 L80 88" />
        <path d="M28 86 H92" />
        <path d="M32 46 H46 M46 42 H60 M71 52 L84 54" strokeOpacity="0.55" />
      </>);
    case "heritage":
      return (<>
        <path d="M60 86 V58" />
        <path d="M60 58 C60 40 80 34 86 46 C90 56 80 64 72 58 C67 54 71 47 76 50" />
        <path d="M60 58 C60 40 40 34 34 46 C30 56 40 64 48 58 C53 54 49 47 44 50" />
        <path d="M52 78 L60 70 L68 78 L60 86 Z" strokeOpacity="0.7" />
      </>);
    case "classroom":
      return (<>
        <path d="M28 64 Q60 26 92 64" />
        <path d="M28 64 V86 H92 V64" />
        <path d="M34 72 L42 80 L50 72 L58 80 L66 72 L74 80 L82 72" strokeOpacity="0.55" />
        <circle cx="60" cy="42" r="5" />
      </>);
    case "diagnostics":
      return (<>
        <path d="M60 28 L88 48 L78 84 H42 L32 48 Z" strokeOpacity="0.45" />
        <path d="M60 40 L78 52 L70 74 H50 L44 54 Z" />
        <path d="M60 58 L60 28 M60 58 L88 48 M60 58 L78 84 M60 58 L42 84 M60 58 L32 48" strokeOpacity="0.3" />
      </>);
    case "profile":
      return (<>
        <circle cx="60" cy="50" r="12" />
        <path d="M36 88 C36 72 46 66 60 66 C74 66 84 72 84 88" />
        <path d="M60 22 L64 28 L60 34 L56 28 Z" strokeOpacity="0.7" />
      </>);
    case "admin":
      return (<>
        <rect x="32" y="32" width="24" height="24" rx="3" /><rect x="64" y="32" width="24" height="24" rx="3" strokeOpacity="0.6" />
        <rect x="32" y="64" width="24" height="24" rx="3" strokeOpacity="0.6" /><rect x="64" y="64" width="24" height="24" rx="3" />
      </>);
    case "dashboard":
    default:
      return (<>
        <circle cx="60" cy="58" r="28" />
        <path d="M44 38 Q60 58 44 78 M76 38 Q60 58 76 78 M40 50 Q60 66 80 50 M40 66 Q60 50 80 66" strokeOpacity="0.55" />
        <path d="M60 50 L68 58 L60 66 L52 58 Z" />
      </>);
  }
}

/** Line-art emblem inside a rhombus frame. `tone="dark"` for forest backgrounds. */
export function SectionEmblem({ k, className, tone = "light" }: { k: EmblemKey; className?: string; tone?: "light" | "dark" }) {
  const main = tone === "dark" ? "rgb(var(--c-onpri))" : "rgb(var(--c-forest))";
  return (
    <svg viewBox="0 0 120 120" className={cn("h-24 w-24 shrink-0", className)} fill="none" aria-hidden>
      <path d="M60 4 L116 60 L60 116 L4 60 Z" stroke={GOLD} strokeOpacity="0.55" strokeWidth="1" />
      <path d="M60 14 L106 60 L60 106 L14 60 Z" stroke={GOLD} strokeOpacity="0.22" strokeWidth="1" strokeDasharray="2 4" />
      <g stroke={main} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <EmblemGlyph k={k} />
      </g>
      <path d="M60 0 L63 3 L60 6 L57 3 Z M60 114 L63 117 L60 120 L57 117 Z M0 60 L3 57 L6 60 L3 63 Z M114 60 L117 57 L120 60 L117 63 Z" fill={GOLD} />
    </svg>
  );
}
