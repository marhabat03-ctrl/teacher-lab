/**
 * Moving ethno band for card headers: a қошқар мүйіз (ram's horn) rhombus motif
 * over a thin kerege lattice. The two layers drift in opposite directions;
 * each SVG is one tile wider than the band, so the loop is seamless.
 * Motion stops automatically under prefers-reduced-motion.
 */
export function OrnamentBand({ id, stroke, className }: { id: string; stroke: string; className?: string }) {
  return (
    <div className={className} aria-hidden>
      <svg className="band-drift-b absolute inset-y-0 left-0 h-full" style={{ width: "calc(100% + 48px)" }}>
        <defs>
          <pattern id={`${id}-k`} width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M0 0 L48 48 M48 0 L0 48" fill="none" stroke={stroke} strokeWidth="0.8" strokeOpacity="0.16" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id}-k)`} />
      </svg>
      <svg className="band-drift-a absolute inset-y-0 left-0 h-full" style={{ width: "calc(100% + 96px)" }}>
        <defs>
          <pattern id={`${id}-m`} width="96" height="96" patternUnits="userSpaceOnUse">
            <g fill="none" stroke={stroke} strokeLinecap="round" strokeLinejoin="round">
              <path d="M0 9 H96 M0 87 H96" strokeWidth="0.8" strokeOpacity="0.35" />
              <path d="M44 9 L48 5 L52 9 L48 13 Z M44 87 L48 83 L52 87 L48 91 Z" strokeWidth="1" strokeOpacity="0.55" />
              <path d="M48 22 L74 48 L48 74 L22 48 Z" strokeWidth="1.1" strokeOpacity="0.5" />
              <path d="M48 52 V44 M48 44 C48 35 39 32 35.5 37 C33 41 37 45 41 42.5 M48 44 C48 35 57 32 60.5 37 C63 41 59 45 55 42.5" strokeWidth="1.4" strokeOpacity="0.85" />
              <path d="M48 52 C48 61 39 64 35.5 59 C33 55 37 51 41 53.5 M48 52 C48 61 57 64 60.5 59 C63 55 59 51 55 53.5" strokeWidth="1.4" strokeOpacity="0.85" />
              <path d="M0 40 L8 48 L0 56 M96 40 L88 48 L96 56" strokeWidth="1.1" strokeOpacity="0.5" />
              <circle cx="48" cy="48" r="1.6" fill={stroke} fillOpacity="0.8" stroke="none" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id}-m)`} />
      </svg>
    </div>
  );
}
