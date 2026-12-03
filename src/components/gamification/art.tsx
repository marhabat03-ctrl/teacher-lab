"use client";

import { useId } from "react";

/*
 * Flat, softly shaded illustrations for the national games (no black outlines):
 * gradients for volume, a light rim and a soft ground shadow — closer to modern
 * edtech illustration than to a cartoon sketch.
 */

/** Lighten (amt > 0) or darken (amt < 0) a #RRGGBB colour. */
export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt))));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Natural and dyed asyq colours (the red one is the «сақа»). */
export const ASYQ_DYES = ["#EADBC0", "#D7B06A", "#9DB5A2", "#C98B6B", "#E7D2A6", "#7FA39A", "#DCC6A0"];
export const SAQA = "#B5523B";

/**
 * Asyq (knucklebone) lying «алшы» side up: an elongated bone with a heavier left
 * head, a slight waist, the twisted central groove and two small knobs.
 * Drawn in a 100×64 box; softly shaded, no outlines.
 */
export function AsyqArt({ color = ASYQ_DYES[0], className, shadow = true, glow = false }: { color?: string; className?: string; shadow?: boolean; glow?: boolean }) {
  const id = useId().replace(/:/g, "");
  const light = shade(color, 0.55), dark = shade(color, -0.22), deep = shade(color, -0.5);
  return (
    <svg viewBox="0 0 100 64" className={className} aria-hidden>
      <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={light} />
          <stop offset="45%" stopColor={color} />
          <stop offset="100%" stopColor={dark} />
        </linearGradient>
        <radialGradient id={`h${id}`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor={deep} stopOpacity="0.85" />
          <stop offset="100%" stopColor={deep} stopOpacity="0.15" />
        </radialGradient>
        {glow && (
          <radialGradient id={`g${id}`}>
            <stop offset="0%" stopColor="#FFF6DC" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FFF6DC" stopOpacity="0" />
          </radialGradient>
        )}
      </defs>
      {glow && <ellipse cx="50" cy="32" rx="50" ry="32" fill={`url(#g${id})`} />}
      {shadow && <ellipse cx="52" cy="57" rx="40" ry="5" fill="#10211A" opacity="0.2" />}
      {/* body */}
      <path
        d="M9 27 C7 15 17 8 28 10 C36 11.5 42 14 50 13.5 C58 13 64 9.5 73 9 C85 8.5 94 15 93 26 C92.5 31 90 33 90 35 C90 38 93 41 92 46 C90 54 80 57 71 54 C63 51.5 57 49.5 50 50 C42 50.5 36 54 27 55 C15 56 6 49 8 40 C9 36 11 34 11 32 C11 30.5 9.5 29.5 9 27 Z"
        fill={`url(#b${id})`}
      />
      {/* lower body shade */}
      <path d="M10 40 C14 50 24 53 32 51 C40 49 46 47 52 47 C60 47 68 51 76 51 C84 51 90 47 91 42 C92 50 84 57 72 54 C64 51.5 57 49.5 50 50 C42 50.5 36 54 27 55 C17 56 8 50 10 40 Z" fill={deep} opacity="0.22" />
      {/* the twisted «алшы» groove */}
      <path d="M30 31 C34 22 44 21 50 26 C55 30 60 33 68 29 C66 38 58 40 51 36 C45 32.5 38 33 34 38 C31 37 29 34 30 31 Z" fill={`url(#h${id})`} />
      <path d="M33 37.5 C37 33.5 44 33 50 36.5 C56 40 63 39 67 31" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      {/* knobs on the heavier head */}
      <ellipse cx="19" cy="22" rx="5.5" ry="4.2" fill={light} opacity="0.9" />
      <ellipse cx="18" cy="21" rx="2.4" ry="1.6" fill="#FFFFFF" opacity="0.75" />
      <ellipse cx="82" cy="20" rx="4.5" ry="3.2" fill={light} opacity="0.7" />
      {/* top rim light */}
      <path d="M26 12.5 C34 13 42 16.5 50 16 C58 15.5 64 12 72 11.5" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* bone pores */}
      <g fill={deep} opacity="0.25">
        <circle cx="24" cy="44" r="0.9" /><circle cx="28" cy="47" r="0.7" /><circle cx="76" cy="43" r="0.9" /><circle cx="80" cy="46" r="0.7" /><circle cx="58" cy="20" r="0.7" />
      </g>
    </svg>
  );
}

/**
 * A flat child figure (front view) used across the game scenes.
 * `hat`: «тақия» (boy) or «үкілі тақия» (girl, with an owl feather).
 */
export function Child({ shirt, hat = "taqiya", skin = "#E9B994", className, arm = "down", lantern = false }: { shirt: string; hat?: "taqiya" | "uki"; skin?: string; className?: string; arm?: "down" | "up" | "hold"; lantern?: boolean }) {
  const id = useId().replace(/:/g, "");
  const shirtDark = shade(shirt, -0.25);
  return (
    <svg viewBox="0 0 60 110" className={className} aria-hidden>
      <defs>
        <linearGradient id={`s${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={shade(shirt, 0.18)} />
          <stop offset="100%" stopColor={shirtDark} />
        </linearGradient>
      </defs>
      <ellipse cx="30" cy="106" rx="16" ry="3.5" fill="#10211A" opacity="0.18" />
      {/* legs */}
      <rect x="21" y="78" width="7" height="26" rx="3.5" fill="#2E3B35" />
      <rect x="32" y="78" width="7" height="26" rx="3.5" fill="#26312C" />
      {/* arms */}
      {arm === "up" ? (
        <>
          <rect x="7" y="30" width="7" height="26" rx="3.5" fill={shirtDark} transform="rotate(-28 10 52)" />
          <rect x="46" y="30" width="7" height="26" rx="3.5" fill={shirtDark} transform="rotate(28 50 52)" />
        </>
      ) : arm === "hold" ? (
        <>
          <rect x="10" y="44" width="7" height="22" rx="3.5" fill={shirtDark} transform="rotate(-12 13 46)" />
          <rect x="43" y="40" width="7" height="22" rx="3.5" fill={shirtDark} transform="rotate(-60 46 42)" />
        </>
      ) : (
        <>
          <rect x="10" y="44" width="7" height="26" rx="3.5" fill={shirtDark} transform="rotate(10 13 46)" />
          <rect x="43" y="44" width="7" height="26" rx="3.5" fill={shirtDark} transform="rotate(-10 46 46)" />
        </>
      )}
      {/* body (шапан-like coat with a gold trim) */}
      <path d="M16 46 Q16 40 22 40 H38 Q44 40 44 46 V82 H16 Z" fill={`url(#s${id})`} />
      <path d="M30 40 V82" stroke={shade(shirt, -0.4)} strokeOpacity="0.4" strokeWidth="1" />
      <path d="M16 80 H44" stroke="#B69A63" strokeWidth="2.5" />
      {/* head */}
      <rect x="26" y="33" width="8" height="8" rx="2" fill={shade(skin, -0.12)} />
      <circle cx="30" cy="24" r="12" fill={skin} />
      <circle cx="25.5" cy="25" r="1.4" fill="#2E2A26" />
      <circle cx="34.5" cy="25" r="1.4" fill="#2E2A26" />
      <path d="M26.5 30 Q30 32.5 33.5 30" stroke="#8A4E3A" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <circle cx="22.5" cy="29" r="2.2" fill="#E58C7A" opacity="0.35" />
      <circle cx="37.5" cy="29" r="2.2" fill="#E58C7A" opacity="0.35" />
      {hat === "uki" ? (
        <>
          <path d="M18 20 Q18 9 30 9 Q42 9 42 20 Q36 16 30 16 Q24 16 18 20 Z" fill="#8E3B2E" />
          <path d="M19 19 Q30 13 41 19" stroke="#D7B06A" strokeWidth="1.6" fill="none" />
          <path d="M33 10 C36 2 42 -1 44 1 C42 4 38 7 35 11 Z" fill="#F4F0E7" />
          <path d="M34 10 C37 4 41 1.5 43 1.5" stroke="#B69A63" strokeWidth="0.8" fill="none" />
        </>
      ) : (
        <>
          <path d="M18 21 Q18 10 30 10 Q42 10 42 21 Q36 17 30 17 Q24 17 18 21 Z" fill="#203D32" />
          <path d="M21 15 L24 12 L27 15 L30 12 L33 15 L36 12 L39 15" stroke="#D7B06A" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
        </>
      )}
      {lantern && (
        <g transform="translate(50 22)">
          <circle cx="4" cy="14" r="12" fill="#FFE8A8" opacity="0.35" />
          <path d="M4 0 V4" stroke="#3B3127" strokeWidth="1.2" />
          <rect x="-1" y="4" width="10" height="15" rx="3" fill="#F6D27A" stroke="#7A5A2E" strokeWidth="1" />
          <rect x="1.5" y="7" width="5" height="9" rx="1.5" fill="#FFF3C9" />
        </g>
      )}
    </svg>
  );
}
