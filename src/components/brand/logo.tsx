import { cn } from "@/lib/utils";
import { KeregeBand } from "./ornament";

/** Round SVG coordinates so server and client render identical attribute strings. */
const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * TEACHER LAB mark: a shanyrak ring (the crown of the yurt — a symbol of home and shared
 * knowledge) framing a rhombus with a «қошқар мүйіз» (ram's horn) curl pair, which also
 * reads as an open book.
 */
export function LogoMark({ size = 36, className, inverted = false }: { size?: number; className?: string; inverted?: boolean }) {
  const bg = inverted ? "rgb(var(--c-onpri))" : "rgb(var(--c-forest))";
  const fg = inverted ? "rgb(var(--c-forest))" : "rgb(var(--c-onpri))";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
      <rect x="2" y="2" width="44" height="44" rx="13" fill={bg} />
      <circle cx="24" cy="24" r="16.5" fill="none" stroke="rgb(var(--c-gold))" strokeWidth="1" strokeOpacity="0.85" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return <line key={i} x1={r2(24 + Math.cos(a) * 16.5)} y1={r2(24 + Math.sin(a) * 16.5)} x2={r2(24 + Math.cos(a) * 19)} y2={r2(24 + Math.sin(a) * 19)} stroke="rgb(var(--c-gold))" strokeWidth="1" strokeOpacity="0.7" strokeLinecap="round" />;
      })}
      <path d="M24 31.5 V21.5 M24 21.5 C24 17 19.2 15.6 17.3 18.2 C15.7 20.4 17.6 23.1 19.9 22.1 M24 21.5 C24 17 28.8 15.6 30.7 18.2 C32.3 20.4 30.4 23.1 28.1 22.1" fill="none" stroke={fg} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 30 L26.3 32.3 L24 34.6 L21.7 32.3 Z" fill="rgb(var(--c-gold))" />
    </svg>
  );
}

export function Logo({ className, inverted = false, subtitle = false, size = 36 }: { className?: string; inverted?: boolean; subtitle?: boolean; size?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <LogoMark inverted={inverted} size={size} />
      <span className="leading-none">
        <span className={cn("block text-[14.5px] font-extrabold tracking-[0.2em]", inverted ? "text-onpri" : "text-brand")}>TEACHER<span className="text-gold"> · </span>LAB</span>
        {subtitle && <span className={cn("mt-1.5 block text-[10.5px] font-medium tracking-wide", inverted ? "text-onpri/65" : "text-ink-muted")}>Педагогтің цифрлық зертханасы</span>}
      </span>
    </span>
  );
}

/** Decorative kerege (lattice) band — subtle, used sparingly. */
export function OrnamentBand({ className }: { className?: string }) {
  return <KeregeBand className={cn("h-3", className)} />;
}
