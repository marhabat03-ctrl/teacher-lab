import { cn } from "@/lib/utils";

/**
 * TEACHER LAB mark: a rhombus (a classic element of Kazakh ornament) holding a stylised
 * "қошқар мүйіз" (ram's horn) curl pair, which also reads as an open book / two pages.
 */
export function LogoMark({ size = 36, className, inverted = false }: { size?: number; className?: string; inverted?: boolean }) {
  const bg = inverted ? "#F5F1E8" : "#244538";
  const fg = inverted ? "#244538" : "#F5F1E8";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
      <rect x="4" y="4" width="40" height="40" rx="12" fill={bg} />
      <path d="M24 9.5 L38.5 24 L24 38.5 L9.5 24 Z" fill="none" stroke="#B99A60" strokeWidth="1.6" />
      <path d="M24 31 V20.5 M24 20.5 C24 16.5 19.5 15 17.5 17.5 C15.8 19.6 17.6 22.4 20 21.4 M24 20.5 C24 16.5 28.5 15 30.5 17.5 C32.2 19.6 30.4 22.4 28 21.4" fill="none" stroke={fg} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="33.5" r="1.6" fill="#B99A60" />
    </svg>
  );
}

export function Logo({ className, inverted = false, subtitle = false }: { className?: string; inverted?: boolean; subtitle?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark inverted={inverted} />
      <span className="leading-none">
        <span className={cn("block text-[15px] font-extrabold tracking-[0.14em]", inverted ? "text-white" : "text-forest")}>TEACHER LAB</span>
        {subtitle && <span className={cn("mt-1 block text-[10.5px] font-medium", inverted ? "text-white/70" : "text-ink-muted")}>Педагогтің цифрлық зертханасы</span>}
      </span>
    </span>
  );
}

/** Decorative geometric ornament band (subtle, used sparingly). */
export function OrnamentBand({ className }: { className?: string }) {
  return (
    <svg className={cn("h-3 w-full", className)} viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden>
      <defs>
        <pattern id="tl-band" width="24" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 6 L6 0 L12 6 L6 12 Z M12 6 L18 0 L24 6 L18 12 Z" fill="none" stroke="#B99A60" strokeOpacity="0.5" strokeWidth="0.9" />
          <circle cx="12" cy="6" r="1" fill="#B99A60" fillOpacity="0.6" />
        </pattern>
      </defs>
      <rect width="240" height="12" fill="url(#tl-band)" />
    </svg>
  );
}
