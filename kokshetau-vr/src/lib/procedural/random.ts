/** Small seeded PRNG (mulberry32) so every demo panorama looks the same on every device. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Shortest distance between two longitudes given as 0..1 (wraps around). */
export function wrapDist(a: number, b: number): number {
  const d = Math.abs(a - b) % 1;
  return Math.min(d, 1 - d);
}

/** A smooth 1-D noise that wraps seamlessly at u = 0 / 1 (sum of integer-frequency sines). */
export function periodicNoise(seed: number, harmonics = 8, roughness = 0.85): (u: number) => number {
  const r = rng(seed);
  const freqs = [2, 3, 5, 7, 11, 13, 17, 23, 29, 37, 47, 59].slice(0, harmonics);
  const terms = freqs.map((f, i) => ({ f, phase: r() * Math.PI * 2, w: 1 / Math.pow(i + 1, roughness) }));
  const total = terms.reduce((s, t) => s + t.w, 0);
  return (u: number) => {
    let s = 0;
    for (const t of terms) s += Math.sin(u * Math.PI * 2 * t.f + t.phase) * t.w;
    return s / total; // ≈ −1 … 1
  };
}

/** Linear mix of two #rrggbb colours. */
export function mix(a: string, b: string, t: number): string {
  const pa = hex(a);
  const pb = hex(b);
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * clamp(t, 0, 1)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function hex(c: string): [number, number, number] {
  const h = c.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function rgba(c: string, alpha: number): string {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${alpha})`;
}
