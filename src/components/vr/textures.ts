import * as THREE from "three";

/**
 * Procedural PBR texture sets (albedo + roughness + normal) painted on canvases at
 * start-up, so the school needs no texture downloads. Every set tiles seamlessly and
 * is mapped in metres: geometry UVs are in metres and `repeat = 1 / tile`.
 *
 * Swap any set for photographed textures later by giving `TextureLibrary.override`
 * the URLs (same keys) — materials pick the set up by name.
 */

export type TexName =
  | "parquet"
  | "porcelain"
  | "plaster"
  | "ceiling"
  | "veneer"
  | "panel"
  | "laminate"
  | "fabric"
  | "knit"
  | "brushed"
  | "facade"
  | "paving"
  | "grass"
  | "hair"
  | "concrete"
  | "leather";

export interface TexSet {
  map: THREE.Texture;
  roughnessMap: THREE.Texture;
  normalMap: THREE.Texture;
  /** Size in metres of one texture tile. */
  tile: number;
  normalScale: number;
}

// ── tileable value noise ─────────────────────────────────────────────────
class Noise {
  private p = new Uint8Array(512);
  constructor(seed: number) {
    const a = new Uint8Array(256).map((_, i) => i);
    let s = seed >>> 0 || 1;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    for (let i = 0; i < 512; i++) this.p[i] = a[i & 255];
  }
  private h(i: number, j: number) {
    return this.p[(this.p[i & 255] + j) & 255] / 255;
  }
  /** Value noise with integer period `per` (tiles every `per` units). */
  v(x: number, y: number, per: number) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const w = yf * yf * (3 - 2 * yf);
    const x0 = ((xi % per) + per) % per;
    const y0 = ((yi % per) + per) % per;
    const x1 = (x0 + 1) % per;
    const y1 = (y0 + 1) % per;
    const a = this.h(x0, y0);
    const b = this.h(x1, y0);
    const c = this.h(x0, y1);
    const d = this.h(x1, y1);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  }
  /** fbm in [0,1]; x,y in tile units (0..1), base period `per`. */
  fbm(x: number, y: number, per: number, oct = 4) {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    let p = per;
    for (let o = 0; o < oct; o++) {
      sum += this.v(x * p, y * p, p) * amp;
      norm += amp;
      amp *= 0.5;
      p *= 2;
    }
    return sum / norm;
  }
  /** Stable hash for integer cells → [0,1). */
  cell(i: number, j: number, k = 0) {
    return this.h(i + k * 31, j + k * 17);
  }
}

const NOISE = new Noise(1337);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const hex = (c: string): [number, number, number] => {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Per-pixel painter: u,v in [0,1) → albedo rgb (0..255), height 0..1, roughness 0..1. */
type Painter = (u: number, v: number, out: Float32Array) => void;

function paint(size: number, painter: Painter) {
  const buf = paintBuffers(size);
  paintRows(size, painter, buf, 0, size);
  return buf;
}

function paintBuffers(size: number) {
  const n = size * size;
  return { alb: new Uint8ClampedArray(n * 4), rough: new Uint8ClampedArray(n * 4), height: new Float32Array(n) };
}

/** Same as paint(), but yields to the browser every ~10 ms so the page never freezes. */
async function paintAsync(size: number, painter: Painter) {
  const buf = paintBuffers(size);
  let y = 0;
  while (y < size) {
    const t0 = performance.now();
    while (y < size && performance.now() - t0 < 10) {
      paintRows(size, painter, buf, y, y + 8);
      y += 8;
    }
    await yieldToBrowser();
  }
  return buf;
}

export const yieldToBrowser = () => new Promise<void>((r) => setTimeout(r, 0));

function paintRows(size: number, painter: Painter, buf: ReturnType<typeof paintBuffers>, y0: number, y1: number) {
  const { alb, rough, height } = buf;
  const o = new Float32Array(5);
  for (let y = y0; y < Math.min(y1, size); y++) {
    for (let x = 0; x < size; x++) {
      o.fill(0);
      painter(x / size, y / size, o);
      const i = y * size + x;
      alb[i * 4] = o[0];
      alb[i * 4 + 1] = o[1];
      alb[i * 4 + 2] = o[2];
      alb[i * 4 + 3] = 255;
      height[i] = o[3];
      const r = clamp01(o[4]) * 255;
      rough[i * 4] = r;
      rough[i * 4 + 1] = r;
      rough[i * 4 + 2] = r;
      rough[i * 4 + 3] = 255;
    }
  }
}

function normalFromHeight(h: Float32Array, size: number, strength: number) {
  const out = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = ((y - 1 + size) % size) * size;
    const yp = ((y + 1) % size) * size;
    const yr = y * size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (h[yr + xp] - h[yr + xm]) * strength;
      const dy = (h[yp + x] - h[ym + x]) * strength;
      // canvas y grows downwards; with flipY the texture v grows upwards → n.y = +dh/dy
      let nx = -dx;
      let ny = dy;
      let nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l;
      ny /= l;
      nz /= l;
      const i = (yr + x) * 4;
      out[i] = (nx * 0.5 + 0.5) * 255;
      out[i + 1] = (ny * 0.5 + 0.5) * 255;
      out[i + 2] = (nz * 0.5 + 0.5) * 255;
      out[i + 3] = 255;
    }
  }
  return out;
}

function toTexture(data: Uint8ClampedArray<ArrayBuffer>, size: number, srgb: boolean, anisotropy: number) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  c.getContext("2d")!.putImageData(new ImageData(data, size, size), 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = anisotropy;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// ── painters ─────────────────────────────────────────────────────────────

/** Oak plank floor, 14 boards per 2 m tile, staggered ends. */
const parquet: Painter = (u, v, o) => {
  const boards = 14;
  const bi = Math.floor(u * boards);
  const bu = u * boards - bi;
  const len = 4; // ends per tile along v
  const shift = NOISE.cell(bi, 3);
  const vv = (v + shift) % 1;
  const ei = Math.floor(vv * len);
  const ev = vv * len - ei;
  const tone = NOISE.cell(bi, ei, 2);
  const grain = NOISE.fbm(u * 0.25 + bi * 0.37, vv * 6, 8, 4);
  const streak = Math.sin((bu * 9 + grain * 6 + tone * 10) * Math.PI) * 0.5 + 0.5;
  const base = mix(hex("#C79A68"), hex("#9C6F45"), tone * 0.7 + streak * 0.25);
  const c = mix(base, hex("#7B5434"), Math.pow(grain, 2) * 0.45);
  const gap = Math.min(bu, 1 - bu) * (2 / boards) < 0.0022 || Math.min(ev, 1 - ev) * (2 / len) < 0.0022;
  o[0] = gap ? c[0] * 0.45 : c[0];
  o[1] = gap ? c[1] * 0.45 : c[1];
  o[2] = gap ? c[2] * 0.45 : c[2];
  o[3] = gap ? 0 : 0.6 + grain * 0.15;
  o[4] = gap ? 0.8 : 0.42 + grain * 0.18 + tone * 0.06;
};

/** Large-format porcelain tiles 0.6 × 1.2 m (2 × 1 per 1.2 m tile), polished concrete look. */
const porcelain: Painter = (u, v, o) => {
  const tu = u * 2;
  const ti = Math.floor(tu);
  const fu = tu - ti;
  const joint = Math.min(fu, 1 - fu) < 0.004 || Math.min(v, 1 - v) < 0.002;
  const cloud = NOISE.fbm(u, v, 3, 5);
  const fleck = NOISE.v(u * 180, v * 180, 180);
  const tone = NOISE.cell(ti, 7) * 0.08;
  const c = mix(hex("#D9D5CD"), hex("#C2BDB3"), clamp01(cloud * 1.2 - 0.2 + tone));
  const f = fleck > 0.93 ? 0.88 : 1;
  o[0] = joint ? 150 : c[0] * f;
  o[1] = joint ? 146 : c[1] * f;
  o[2] = joint ? 140 : c[2] * f;
  o[3] = joint ? 0 : 0.7;
  o[4] = joint ? 0.9 : 0.16 + cloud * 0.18;
};

const plaster: Painter = (u, v, o) => {
  const n = NOISE.fbm(u, v, 6, 5);
  const fine = NOISE.v(u * 256, v * 256, 256);
  const c = 236 + (n - 0.5) * 10 + (fine - 0.5) * 5;
  o[0] = c;
  o[1] = c;
  o[2] = c;
  o[3] = n * 0.5 + fine * 0.15;
  o[4] = 0.86 + fine * 0.08;
};

/** Acoustic ceiling tiles 0.6 m (2 × 2 per 1.2 m tile) with T-bar grid. */
const ceiling: Painter = (u, v, o) => {
  const fu = (u * 2) % 1;
  const fv = (v * 2) % 1;
  const bar = Math.min(fu, 1 - fu) < 0.012 || Math.min(fv, 1 - fv) < 0.012;
  const bevel = Math.min(fu, 1 - fu) < 0.024 || Math.min(fv, 1 - fv) < 0.024;
  const pits = NOISE.v(u * 220, v * 220, 220);
  const fiss = NOISE.fbm(u, v, 24, 3);
  const c = bar ? 246 : 238 - (pits > 0.82 ? 26 : 0) - fiss * 6;
  o[0] = c;
  o[1] = c;
  o[2] = bar ? 246 : c - 2;
  o[3] = bar ? 1 : bevel ? 0.55 : 0.7 - (pits > 0.82 ? 0.25 : 0) - fiss * 0.05;
  o[4] = bar ? 0.4 : 0.95;
};

/** Straight-grained light oak veneer (doors, cabinets, desks). */
const veneer: Painter = (u, v, o) => {
  const g = NOISE.fbm(u * 0.5, v * 8, 4, 5);
  const rings = Math.sin((u * 26 + g * 9) * Math.PI) * 0.5 + 0.5;
  const c = mix(hex("#D2AE80"), hex("#A97C4F"), clamp01(rings * 0.35 + g * 0.55));
  o[0] = c[0];
  o[1] = c[1];
  o[2] = c[2];
  o[3] = rings * 0.12 + g * 0.1;
  o[4] = 0.5 + g * 0.12;
};

/** Wall panelling: veneer with V-grooves every 0.3 m (tile 1.2 m). */
const panel: Painter = (u, v, o) => {
  veneer(u, v, o);
  const fu = (u * 4) % 1;
  const groove = Math.min(fu, 1 - fu);
  if (groove < 0.012) {
    o[0] *= 0.55;
    o[1] *= 0.55;
    o[2] *= 0.55;
    o[3] = groove * 40;
    o[4] = 0.75;
  }
};

/** Desk laminate (birch decor, very fine grain). */
const laminate: Painter = (u, v, o) => {
  const g = NOISE.fbm(u * 0.4, v * 6, 4, 4);
  const c = mix(hex("#E3D3B8"), hex("#CDB592"), g * 0.8);
  o[0] = c[0];
  o[1] = c[1];
  o[2] = c[2];
  o[3] = g * 0.05;
  o[4] = 0.36 + g * 0.1;
};

/** Woven fabric (white albedo, tinted by material colour). Tile 0.08 m. */
const fabric: Painter = (u, v, o) => {
  const t = 48;
  const wu = Math.sin(u * t * Math.PI * 2) * 0.5 + 0.5;
  const wv = Math.sin(v * t * Math.PI * 2) * 0.5 + 0.5;
  const over = (Math.floor(u * t * 2) + Math.floor(v * t * 2)) % 2 === 0;
  const h = over ? wu * 0.7 + 0.3 : wv * 0.7 + 0.3;
  const n = NOISE.v(u * 128, v * 128, 128);
  const c = 222 + h * 28 + (n - 0.5) * 10;
  o[0] = c;
  o[1] = c;
  o[2] = c;
  o[3] = h;
  o[4] = 0.82 + n * 0.12;
};

/** Knit (vests / cardigans), tile 0.06 m. */
const knit: Painter = (u, v, o) => {
  const cols = 24;
  const rows = 32;
  const cu = u * cols;
  const fu = cu - Math.floor(cu);
  const fv = (v * rows) % 1;
  const lean = fu < 0.5 ? fu * 2 : (1 - fu) * 2;
  const loop = Math.max(0, 1 - Math.abs(fv - lean * 0.6 - 0.2) * 3);
  const c = 205 + loop * 50;
  o[0] = c;
  o[1] = c;
  o[2] = c;
  o[3] = loop;
  o[4] = 0.92;
};

const brushed: Painter = (u, v, o) => {
  const s = NOISE.v(u * 2, v * 400, 400) * 0.6 + NOISE.v(u * 4, v * 900, 900) * 0.4;
  const c = 200 + s * 40;
  o[0] = c;
  o[1] = c;
  o[2] = c + 3;
  o[3] = s * 0.2;
  o[4] = 0.28 + s * 0.2;
};

/** Facade: fibre-cement panels 1.2 × 0.6 m staggered (tile 2.4 × 2.4 m). */
const facade: Painter = (u, v, o) => {
  const rows = 4;
  const ri = Math.floor(v * rows);
  const cols = 2;
  const cu = u * cols + (ri % 2) * 0.5;
  const ci = Math.floor(cu);
  const fu = cu - ci;
  const fv = v * rows - ri;
  const joint = Math.min(fu, 1 - fu) < 0.006 || Math.min(fv, 1 - fv) < 0.012;
  const tone = NOISE.cell(ci + ri * 7, ri, 4) * 0.12;
  const n = NOISE.fbm(u, v, 8, 4);
  const c = mix(hex("#E8E1D4"), hex("#CFC6B6"), clamp01(tone + n * 0.35));
  o[0] = joint ? 120 : c[0];
  o[1] = joint ? 116 : c[1];
  o[2] = joint ? 110 : c[2];
  o[3] = joint ? 0 : 0.6 + n * 0.1;
  o[4] = joint ? 0.9 : 0.78 + n * 0.1;
};

/** Concrete pavers 0.4 × 0.2 m, herringbone-ish running bond (tile 1.6 m). */
const paving: Painter = (u, v, o) => {
  const rows = 8;
  const ri = Math.floor(v * rows);
  const cols = 4;
  const cu = u * cols + (ri % 2) * 0.5;
  const ci = Math.floor(cu);
  const fu = cu - ci;
  const fv = v * rows - ri;
  const edge = Math.min(Math.min(fu, 1 - fu) * 2, Math.min(fv, 1 - fv));
  const joint = edge < 0.03;
  const tone = NOISE.cell(ci + 3, ri, 5);
  const n = NOISE.fbm(u, v, 16, 4);
  const c = mix(hex("#B9B3A8"), hex("#9C958A"), clamp01(tone * 0.6 + n * 0.4));
  o[0] = joint ? 92 : c[0];
  o[1] = joint ? 90 : c[1];
  o[2] = joint ? 84 : c[2];
  o[3] = joint ? 0 : Math.min(1, edge * 6) * 0.6 + n * 0.2;
  o[4] = 0.86 + n * 0.1;
};

const grass: Painter = (u, v, o) => {
  const n = NOISE.fbm(u, v, 8, 5);
  const blades = NOISE.v(u * 300, v * 90, 90) * NOISE.v(u * 90, v * 300, 90);
  const c = mix(hex("#5F7E3B"), hex("#8AA453"), clamp01(n * 0.9 + blades * 0.5 - 0.15));
  const dry = NOISE.fbm(u + 0.3, v + 0.7, 4, 3);
  const d = mix(c, hex("#A4A262"), clamp01((dry - 0.62) * 3));
  o[0] = d[0];
  o[1] = d[1];
  o[2] = d[2];
  o[3] = blades * 0.8 + n * 0.2;
  o[4] = 0.95;
};

/** Hair strands (white albedo tinted by colour), strands along v. */
const hair: Painter = (u, v, o) => {
  const s = NOISE.v(u * 160, v * 3, 160) * 0.65 + NOISE.v(u * 420, v * 6, 420) * 0.35;
  const c = 150 + s * 105;
  o[0] = c;
  o[1] = c;
  o[2] = c;
  o[3] = s;
  o[4] = 0.42 + (1 - s) * 0.2;
};

const concrete: Painter = (u, v, o) => {
  const n = NOISE.fbm(u, v, 6, 5);
  const pits = NOISE.v(u * 200, v * 200, 200);
  const c = 182 + (n - 0.5) * 30 - (pits > 0.9 ? 25 : 0);
  o[0] = c;
  o[1] = c - 1;
  o[2] = c - 4;
  o[3] = n * 0.5 - (pits > 0.9 ? 0.2 : 0);
  o[4] = 0.88;
};

const leather: Painter = (u, v, o) => {
  const n = NOISE.v(u * 70, v * 70, 70) * 0.6 + NOISE.fbm(u, v, 8, 3) * 0.4;
  const c = 220 + n * 30;
  o[0] = c;
  o[1] = c;
  o[2] = c;
  o[3] = n;
  o[4] = 0.45 + n * 0.2;
};

const SPECS: Record<TexName, { painter: Painter; tile: number; normal: number; normalScale: number; size?: number }> = {
  parquet: { painter: parquet, tile: 2, normal: 3, normalScale: 0.6 },
  porcelain: { painter: porcelain, tile: 1.2, normal: 4, normalScale: 0.5 },
  plaster: { painter: plaster, tile: 2, normal: 2.5, normalScale: 0.35 },
  ceiling: { painter: ceiling, tile: 1.2, normal: 5, normalScale: 0.8 },
  veneer: { painter: veneer, tile: 1, normal: 2, normalScale: 0.3 },
  panel: { painter: panel, tile: 1.2, normal: 4, normalScale: 0.8 },
  laminate: { painter: laminate, tile: 1.2, normal: 1, normalScale: 0.2 },
  fabric: { painter: fabric, tile: 0.08, normal: 3, normalScale: 0.7, size: 256 },
  knit: { painter: knit, tile: 0.06, normal: 3, normalScale: 0.9, size: 256 },
  brushed: { painter: brushed, tile: 0.5, normal: 1, normalScale: 0.15, size: 256 },
  facade: { painter: facade, tile: 2.4, normal: 4, normalScale: 0.6 },
  paving: { painter: paving, tile: 1.6, normal: 5, normalScale: 0.9 },
  grass: { painter: grass, tile: 3, normal: 3, normalScale: 0.8 },
  hair: { painter: hair, tile: 0.12, normal: 4, normalScale: 0.9, size: 256 },
  concrete: { painter: concrete, tile: 2, normal: 3, normalScale: 0.5 },
  leather: { painter: leather, tile: 0.25, normal: 3, normalScale: 0.6, size: 256 },
};

export class TextureLibrary {
  private sets = new Map<TexName, TexSet>();
  constructor(readonly size: number, private anisotropy: number) {}

  get(name: TexName): TexSet {
    let s = this.sets.get(name);
    if (!s) {
      s = this.build(name);
      this.sets.set(name, s);
    }
    return s;
  }

  /** Builds the given sets, yielding to the browser between them (loading screen stays alive). */
  async preload(names: TexName[], onEach?: (i: number, n: number) => void) {
    for (let i = 0; i < names.length; i++) {
      const name = names[i];
      if (!this.sets.has(name)) {
        const spec = SPECS[name];
        const size = Math.min(this.size, spec.size ?? this.size);
        const buf = await paintAsync(size, spec.painter);
        this.sets.set(name, this.finish(name, size, buf));
      }
      onEach?.(i + 1, names.length);
      await yieldToBrowser();
    }
  }

  private build(name: TexName): TexSet {
    const spec = SPECS[name];
    const size = Math.min(this.size, spec.size ?? this.size);
    return this.finish(name, size, paint(size, spec.painter));
  }

  private finish(name: TexName, size: number, { alb, rough, height }: ReturnType<typeof paintBuffers>): TexSet {
    const spec = SPECS[name];
    const normal = normalFromHeight(height, size, spec.normal * (size / 512));
    const set: TexSet = {
      map: toTexture(alb, size, true, this.anisotropy),
      roughnessMap: toTexture(rough, size, false, this.anisotropy),
      normalMap: toTexture(normal, size, false, this.anisotropy),
      tile: spec.tile,
      normalScale: spec.normalScale,
    };
    for (const t of [set.map, set.roughnessMap, set.normalMap]) t.repeat.set(1 / spec.tile, 1 / spec.tile);
    return set;
  }

  dispose() {
    for (const s of this.sets.values()) {
      s.map.dispose();
      s.roughnessMap.dispose();
      s.normalMap.dispose();
    }
    this.sets.clear();
  }
}

/** Soft radial gradient used for contact shadows and light pools. */
export function radialTexture(inner = "rgba(0,0,0,0.55)", outer = "rgba(0,0,0,0)", size = 128) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.55, inner.replace(/[\d.]+\)$/, (m) => `${parseFloat(m) * 0.45})`));
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Vertical gradient (0 at bottom → alpha at top) for ambient-occlusion strips along wall bases. */
export function aoStripTexture() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 64, 0, 0);
  g.addColorStop(0, "rgba(0,0,0,0.42)");
  g.addColorStop(0.35, "rgba(0,0,0,0.14)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Leaf cluster card (alpha-tested) for trees and indoor plants. */
export function leafTexture(dark: string, light: string, size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    const x = size * (0.12 + rnd() * 0.76);
    const y = size * (0.12 + rnd() * 0.76);
    const r = size * (0.05 + rnd() * 0.05);
    const a = rnd() * Math.PI * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    const g = ctx.createLinearGradient(-r, 0, r, 0);
    g.addColorStop(0, dark);
    g.addColorStop(1, rnd() > 0.5 ? light : dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(0, -r * 0.55, r, 0);
    ctx.quadraticCurveTo(0, r * 0.55, -r, 0);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, 0);
    ctx.lineTo(r * 0.9, 0);
    ctx.stroke();
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
