import { clamp, mix, periodicNoise, rgba, rng, smoothstep, wrapDist } from "./random";

/**
 * Procedural equirectangular (2:1) landscape painter.
 *
 * These are DEMO illustrations used until real 360° photos are added to /public/panoramas.
 * Horizontal axis = longitude u ∈ [0, 1) (u = 0.5 is straight ahead at start),
 * vertical axis = elevation in degrees (+90 zenith, 0 horizon, −90 nadir).
 */

export interface Peak {
  u: number; // longitude of the summit
  h: number; // extra height, degrees
  w: number; // half-width (fraction of 360°)
  jag?: number; // rocky jaggedness 0..1
}

export interface Range {
  base: number; // average height above horizon, degrees
  amp: number; // undulation, degrees
  seed: number;
  top: string; // colour near the ridge
  bottom: string; // colour near the horizon
  peaks?: Peak[];
  forest?: number; // 0..1 density of pines on the ridge
  forestColor?: string;
  rock?: number; // 0..1 granite streaks
}

export interface SceneSpec {
  seed: number;
  sky: { zenith: string; mid: string; horizon: string; glow?: string };
  sun: { u: number; e: number; color: string; size: number };
  clouds: number;
  ranges: Range[];
  /** Lake in front of the viewer: sector of longitudes where water comes close (nearE degrees below horizon). */
  water?: { from: number; to: number; nearE: number; deep: string; shallow: string };
  ground: { top: string; bottom: string; flowers?: number };
  /** Big pines standing close to the viewer, except inside the gap. */
  nearForest?: { density: number; height: [number, number]; gap?: [number, number]; color: string };
  props?: Prop[];
}

export type Prop =
  | { kind: "sphinx"; u: number; size: number } // Жұмбақтас-like rock in the lake
  | { kind: "stone"; u: number; e: number; size: number }; // large flat stone (Абылай тағы)

export function paintPanorama(canvas: HTMLCanvasElement, spec: SceneSpec, width = 4096): HTMLCanvasElement {
  const W = width;
  const H = width / 2;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const S = W / 4096; // pixel scale relative to the full-size render
  const r = rng(spec.seed);
  const yOf = (e: number) => H / 2 - (e / 90) * (H / 2);
  const y0 = yOf(0);

  /** Draws fn at x and, when near an edge, again wrapped around so the seam is invisible. */
  const wrap = (x: number, halfWidth: number, fn: (x: number) => void) => {
    fn(x);
    if (x - halfWidth < 0) fn(x + W);
    if (x + halfWidth > W) fn(x - W);
  };

  // ── 1. Sky ────────────────────────────────────────────────────────────────
  const sky = ctx.createLinearGradient(0, 0, 0, y0);
  sky.addColorStop(0, spec.sky.zenith);
  sky.addColorStop(0.55, spec.sky.mid);
  sky.addColorStop(1, spec.sky.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  const sx = spec.sun.u * W;
  const sy = yOf(spec.sun.e);
  wrap(sx, 600 * S, (x) => {
    const g = ctx.createRadialGradient(x, sy, 0, x, sy, 700 * S * spec.sun.size);
    g.addColorStop(0, rgba(spec.sun.color, 0.95));
    g.addColorStop(0.04, rgba(spec.sun.color, 0.75));
    g.addColorStop(0.2, rgba(spec.sun.color, 0.22));
    g.addColorStop(1, rgba(spec.sun.color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - 800 * S * spec.sun.size, sy - 800 * S * spec.sun.size, 1600 * S * spec.sun.size, 1600 * S * spec.sun.size);
  });
  if (spec.sky.glow) {
    const glow = ctx.createLinearGradient(0, yOf(18), 0, y0);
    glow.addColorStop(0, rgba(spec.sky.glow, 0));
    glow.addColorStop(1, rgba(spec.sky.glow, 0.45));
    ctx.fillStyle = glow;
    ctx.fillRect(0, yOf(18), W, y0 - yOf(18));
  }

  // ── 2. Clouds ─────────────────────────────────────────────────────────────
  for (let c = 0; c < spec.clouds; c++) {
    const u = r();
    const e = 6 + Math.pow(r(), 1.4) * 40;
    const stretch = 1 / Math.cos((e * Math.PI) / 180); // equirect widens near the zenith
    const size = (40 + r() * 90) * S * (1 - e / 80);
    const puffs = 7 + Math.floor(r() * 9);
    const cx = u * W;
    const cy = yOf(e);
    wrap(cx, size * 6 * stretch, (x) => {
      for (let p = 0; p < puffs; p++) {
        const px = x + (r() - 0.5) * size * 3.4 * stretch;
        const py = cy + (r() - 0.6) * size * 0.7;
        const pr = size * (0.6 + r() * 0.9);
        const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
        g.addColorStop(0, "rgba(255,255,255,0.55)");
        g.addColorStop(0.6, "rgba(245,248,252,0.25)");
        g.addColorStop(1, "rgba(240,245,250,0)");
        ctx.fillStyle = g;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(stretch * 1.15, 0.6);
        ctx.beginPath();
        ctx.arc(0, 0, pr, 0, Math.PI * 2);
        ctx.restore();
        ctx.fill();
      }
    });
  }

  // ── 3. Mountain ranges, far → near ────────────────────────────────────────
  const step = Math.max(1, Math.round(2 * S));
  for (const range of spec.ranges) {
    const n = periodicNoise(range.seed, 10, 0.9);
    const fine = periodicNoise(range.seed + 99, 12, 0.35);
    const ridge = (u: number) => {
      let e = range.base + range.amp * (n(u) * 0.5 + 0.5);
      for (const p of range.peaks ?? []) {
        const d = wrapDist(u, p.u) / p.w;
        const k = Math.exp(-d * d * 2.2);
        e += p.h * k + (p.jag ?? 0) * k * fine(u * 3) * p.h * 0.18;
      }
      return e;
    };
    const path = new Path2D();
    path.moveTo(0, yOf(-2.5)); // reach below the shoreline so no sky shows through
    const pts: number[] = [];
    for (let x = 0; x <= W; x += step) {
      const y = yOf(ridge(x / W));
      pts.push(y);
      path.lineTo(x, y);
    }
    path.lineTo(W, yOf(-2.5));
    path.closePath();
    const top = Math.min(...pts);
    const grad = ctx.createLinearGradient(0, top, 0, y0);
    grad.addColorStop(0, range.top);
    grad.addColorStop(1, range.bottom);
    ctx.fillStyle = grad;
    ctx.fill(path);

    ctx.save();
    ctx.clip(path);
    // Granite streaks and sunlit faces.
    if (range.rock) {
      const count = Math.floor(2600 * range.rock * S);
      for (let i = 0; i < count; i++) {
        const x = r() * W;
        const yr = pts[Math.min(pts.length - 1, Math.floor(x / step))];
        const y = yr + r() * (y0 - yr);
        const len = (6 + r() * 26) * S;
        ctx.strokeStyle = r() < 0.5 ? "rgba(255,248,240,0.10)" : "rgba(30,25,25,0.13)";
        ctx.lineWidth = (1 + r() * 2) * S;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (r() - 0.5) * len * 0.6, y + len);
        ctx.stroke();
      }
      // light from the sun's side
      const side = ctx.createLinearGradient(sx - W / 2, 0, sx + W / 2, 0);
      side.addColorStop(0, "rgba(0,0,0,0.12)");
      side.addColorStop(0.5, "rgba(255,240,220,0.10)");
      side.addColorStop(1, "rgba(0,0,0,0.12)");
      ctx.fillStyle = side;
      ctx.fillRect(0, top, W, y0 - top);
    }
    // Forest texture on the slopes.
    if (range.forest) {
      const fc = range.forestColor ?? "#1d3a28";
      const count = Math.floor(9000 * range.forest * S);
      for (let i = 0; i < count; i++) {
        const x = r() * W;
        const yr = pts[Math.min(pts.length - 1, Math.floor(x / step))];
        const y = yr + Math.pow(r(), 0.7) * (y0 - yr);
        const h = (3 + r() * 6) * S * (0.6 + (y - yr) / Math.max(1, y0 - yr));
        ctx.fillStyle = r() < 0.7 ? rgba(fc, 0.55) : "rgba(60,90,55,0.35)";
        ctx.beginPath();
        ctx.moveTo(x, y - h);
        ctx.lineTo(x - h * 0.35, y);
        ctx.lineTo(x + h * 0.35, y);
        ctx.fill();
      }
    }
    ctx.restore();

    // Pines silhouetted on the ridge line.
    if (range.forest) {
      const fc = range.forestColor ?? "#1d3a28";
      for (let x = 0; x < W; x += (2 + r() * 4) * S) {
        if (r() > range.forest) continue;
        const y = pts[Math.min(pts.length - 1, Math.floor(x / step))] + r() * 3 * S;
        pine(ctx, x, y, (5 + r() * 9) * S, fc, r);
      }
    }
  }

  // Aerial haze just above the horizon.
  const haze = ctx.createLinearGradient(0, yOf(7), 0, y0);
  haze.addColorStop(0, rgba(spec.sky.horizon, 0));
  haze.addColorStop(1, rgba(spec.sky.horizon, 0.35));
  ctx.fillStyle = haze;
  ctx.fillRect(0, yOf(7), W, y0 - yOf(7));

  // Snapshot of everything above the horizon, for reflections.
  const above = document.createElement("canvas");
  above.width = W;
  above.height = Math.ceil(y0);
  above.getContext("2d")!.drawImage(canvas, 0, 0);

  // ── 4. Shoreline: where the lake ends and land begins ─────────────────────
  const shoreNoise = periodicNoise(spec.seed + 7, 8, 1);
  const water = spec.water;
  const inLake = (u: number) => {
    if (!water) return 0;
    const span = (water.to - water.from + 1) % 1 || 1;
    const rel = ((u - water.from + 1) % 1) / span; // 0..1 inside the sector
    if (rel > 1) return 0;
    return smoothstep(0, 0.18, rel) * smoothstep(1, 0.82, rel);
  };
  const shoreE = (u: number) => {
    const w = inLake(u);
    const land = -0.6 - 1.2 * (shoreNoise(u) * 0.5 + 0.5);
    if (!water) return land;
    return land * (1 - w) + (-water.nearE + shoreNoise(u * 2) * 4) * w;
  };
  const shorePts: number[] = [];
  for (let x = 0; x <= W; x += step) shorePts.push(yOf(shoreE(x / W)));
  const shoreAt = (x: number) => shorePts[clamp(Math.floor(((x % W) + W) % W / step), 0, shorePts.length - 1)];

  // ── 5. Water with reflection ──────────────────────────────────────────────
  if (water) {
    const lake = new Path2D();
    lake.moveTo(0, y0 - 1);
    for (let x = 0; x <= W; x += step) lake.lineTo(x, y0 - 1);
    for (let x = W; x >= 0; x -= step) lake.lineTo(x, shoreAt(x));
    lake.closePath();
    ctx.save();
    ctx.clip(lake);
    ctx.fillStyle = water.deep;
    ctx.fillRect(0, y0, W, H - y0);
    // mirror image of sky and hills
    ctx.save();
    ctx.translate(0, 2 * y0);
    ctx.scale(1, -1);
    ctx.globalAlpha = 0.62;
    ctx.drawImage(above, 0, 0);
    ctx.restore();
    const tint = ctx.createLinearGradient(0, y0, 0, yOf(-water.nearE));
    tint.addColorStop(0, rgba(water.shallow, 0.25));
    tint.addColorStop(0.35, rgba(water.deep, 0.45));
    tint.addColorStop(1, rgba(water.deep, 0.8));
    ctx.fillStyle = tint;
    ctx.fillRect(0, y0, W, H - y0);
    // ripples: dense and thin far away, sparse and long close by
    for (let i = 0; i < 5200 * S; i++) {
      const t = Math.pow(r(), 1.6);
      const y = y0 + t * (yOf(-water.nearE) - y0);
      const len = (10 + r() * 60) * S * (0.4 + t * 2);
      const x = r() * W;
      ctx.strokeStyle = r() < 0.55 ? "rgba(255,255,255,0.07)" : "rgba(0,30,50,0.10)";
      ctx.lineWidth = (0.6 + t * 2.2) * S;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }
    // sun glitter path
    if (spec.sun.e < 45) {
      for (let i = 0; i < 900 * S; i++) {
        const t = Math.pow(r(), 1.3);
        const y = y0 + t * (yOf(-water.nearE) - y0);
        const x = sx + (r() - 0.5) * (40 + t * 260) * S;
        ctx.fillStyle = `rgba(255,250,230,${0.12 + r() * 0.3})`;
        wrap(x, 10, (xx) => ctx.fillRect(xx, y, (3 + r() * 12) * S * (0.5 + t), (1 + t * 2) * S));
      }
    }
    ctx.restore();
  }

  // ── 6. Ground ─────────────────────────────────────────────────────────────
  const groundPath = new Path2D();
  groundPath.moveTo(0, H);
  for (let x = 0; x <= W; x += step) groundPath.lineTo(x, shoreAt(x));
  groundPath.lineTo(W, H);
  groundPath.closePath();
  ctx.save();
  ctx.clip(groundPath);
  const gg = ctx.createLinearGradient(0, y0, 0, H);
  gg.addColorStop(0, spec.ground.top);
  gg.addColorStop(1, spec.ground.bottom);
  ctx.fillStyle = gg;
  ctx.fillRect(0, y0, W, H - y0);
  // grass and pebbles: tiny strokes, larger towards the viewer's feet
  for (let i = 0; i < 26000 * S; i++) {
    const x = r() * W;
    const ys = shoreAt(x);
    const t = r();
    const y = ys + t * (H - ys);
    const s = (1 + t * 5) * S;
    const g = r();
    ctx.fillStyle =
      g < 0.45 ? `rgba(70,110,50,${0.25 + r() * 0.3})` : g < 0.8 ? `rgba(120,150,70,${0.15 + r() * 0.25})` : g < 0.93 ? "rgba(40,55,30,0.35)" : "rgba(150,140,120,0.35)";
    ctx.fillRect(x, y, s * 0.6, s * (1.5 + r() * 2));
  }
  if (spec.ground.flowers) {
    for (let i = 0; i < 2500 * spec.ground.flowers * S; i++) {
      const x = r() * W;
      const ys = shoreAt(x);
      const t = Math.pow(r(), 0.8);
      const y = ys + t * (H - ys) * 0.7;
      const s = (1.2 + t * 4) * S;
      ctx.fillStyle = ["#f4f1e8", "#f2d35b", "#c98fd6", "#e9e2ff"][Math.floor(r() * 4)];
      ctx.beginPath();
      ctx.arc(x, y, s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // rocks on the shore
  for (let i = 0; i < 60; i++) {
    const x = r() * W;
    const ys = shoreAt(x);
    const t = Math.pow(r(), 1.5) * 0.5;
    const y = ys + t * (H - ys) + 4 * S;
    const s = (6 + r() * 22) * S * (0.5 + t * 3);
    const rock = ctx.createLinearGradient(x, y - s, x, y + s * 0.4);
    rock.addColorStop(0, "#b5aca3");
    rock.addColorStop(1, "#5d5650");
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.ellipse(x, y, s * 1.3, s * 0.55, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();

  // Shoreline highlight where water meets land.
  if (water) {
    ctx.strokeStyle = "rgba(230,240,235,0.25)";
    ctx.lineWidth = 2 * S;
    ctx.beginPath();
    for (let x = 0; x <= W; x += step) {
      if (inLake(x / W) < 0.05) {
        ctx.moveTo(x + step, shoreAt(x + step));
        continue;
      }
      ctx.lineTo(x, shoreAt(x));
    }
    ctx.stroke();
  }

  // ── 7. Props ──────────────────────────────────────────────────────────────
  for (const prop of spec.props ?? []) {
    if (prop.kind === "sphinx") drawSphinx(ctx, prop.u * W, yOf(-0.8), prop.size * (H / 180), r, S);
    if (prop.kind === "stone") drawStone(ctx, prop.u * W, yOf(prop.e), prop.size * S);
  }

  // ── 8. Tall pines close to the viewer ─────────────────────────────────────
  if (spec.nearForest) {
    const f = spec.nearForest;
    const trees: { x: number; y: number; h: number }[] = [];
    for (let x = 0; x < W; x += (14 + r() * 26) * S) {
      const u = x / W;
      if (water && inLake(u) > 0.05) continue;
      if (f.gap && wrapDist(u, (f.gap[0] + f.gap[1]) / 2) < (f.gap[1] - f.gap[0]) / 2) continue;
      if (r() > f.density) continue;
      const hDeg = f.height[0] + r() * (f.height[1] - f.height[0]);
      trees.push({ x, y: shoreAt(x) + r() * 6 * S, h: (hDeg / 90) * (H / 2) });
    }
    trees.sort((a, b) => a.y - b.y);
    for (const t of trees) wrap(t.x, t.h * 0.3, (x) => pine(ctx, x, t.y, t.h, f.color, r, true));
  }

  // ── 9. Film grain so flat colours don't band ─────────────────────────────
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 9;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** A stylised Scots pine: thin trunk, layered crown, lit on one side. */
function pine(ctx: CanvasRenderingContext2D, x: number, baseY: number, h: number, color: string, r: () => number, detailed = false) {
  const w = h * (0.22 + r() * 0.1);
  if (detailed) {
    ctx.fillStyle = "#4a3426";
    ctx.fillRect(x - w * 0.06, baseY - h * 0.45, w * 0.12, h * 0.45);
  }
  const layers = detailed ? 7 : 4;
  for (let i = 0; i < layers; i++) {
    const t0 = i / layers;
    const top = baseY - h + h * t0 * 0.85;
    const bottom = top + h * (0.32 + (detailed ? 0.05 : 0.15));
    const half = w * (0.35 + t0 * 0.75);
    ctx.fillStyle = mix(color, "#000000", detailed ? 0.15 - t0 * 0.15 : 0);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x - half, bottom);
    ctx.lineTo(x + half, bottom);
    ctx.closePath();
    ctx.fill();
    if (detailed) {
      ctx.fillStyle = "rgba(150,180,110,0.16)";
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x + half, bottom);
      ctx.lineTo(x + half * 0.25, bottom);
      ctx.closePath();
      ctx.fill();
    }
  }
}

/** A rock rising from the lake whose outline reads as a reclining head — like Жұмбақтас. */
function drawSphinx(ctx: CanvasRenderingContext2D, x: number, baseY: number, size: number, r: () => number, S: number) {
  const profile: [number, number][] = [
    [-1.2, 0], [-1.05, 0.22], [-0.8, 0.34], [-0.55, 0.38], [-0.35, 0.5], [-0.22, 0.72], [-0.05, 0.92], [0.12, 1],
    [0.28, 0.96], [0.36, 0.84], [0.33, 0.72], [0.42, 0.66], [0.4, 0.56], [0.52, 0.5], [0.62, 0.42], [0.85, 0.36], [1.05, 0.2], [1.25, 0],
  ];
  const shape = (flip: number) => {
    const p = new Path2D();
    p.moveTo(x + profile[0][0] * size, baseY);
    for (let i = 1; i < profile.length; i++) {
      const [px, py] = profile[i];
      const [qx, qy] = profile[i - 1];
      p.quadraticCurveTo(x + qx * size, baseY - flip * qy * size, x + ((px + qx) / 2) * size, baseY - flip * ((py + qy) / 2) * size);
    }
    p.lineTo(x + profile[profile.length - 1][0] * size, baseY);
    p.closePath();
    return p;
  };
  // reflection
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = "#3b3a36";
  ctx.fill(shape(-0.8));
  ctx.restore();
  const g = ctx.createLinearGradient(x - size, baseY - size, x + size, baseY);
  g.addColorStop(0, "#a39a8c");
  g.addColorStop(0.55, "#7c7468");
  g.addColorStop(1, "#4b4640");
  ctx.fillStyle = g;
  const body = shape(1);
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  for (let i = 0; i < 260; i++) {
    const px = x + (r() - 0.5) * size * 2.4;
    const py = baseY - r() * size;
    ctx.strokeStyle = r() < 0.5 ? "rgba(255,245,230,0.12)" : "rgba(20,15,10,0.18)";
    ctx.lineWidth = (1 + r() * 2) * S;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + (r() - 0.5) * size * 0.2, py + size * 0.08);
    ctx.stroke();
  }
  // a few pines growing on top
  for (let i = 0; i < 5; i++) pine(ctx, x + (r() - 0.6) * size * 0.8, baseY - size * (0.55 + r() * 0.3), size * (0.12 + r() * 0.1), "#22402c", r);
  ctx.restore();
}

/** A broad, flat light-grey stone lying in the meadow. */
function drawStone(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.fillStyle = "rgba(20,30,15,0.35)";
  ctx.beginPath();
  ctx.ellipse(x + size * 0.15, y + size * 0.32, size * 1.6, size * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  const side = ctx.createLinearGradient(0, y - size * 0.1, 0, y + size * 0.35);
  side.addColorStop(0, "#bdb6a8");
  side.addColorStop(1, "#7d766b");
  ctx.fillStyle = side;
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.1, size * 1.45, size * 0.38, 0, 0, Math.PI);
  ctx.lineTo(x - size * 1.45, y - size * 0.05);
  ctx.fill();
  const top = ctx.createRadialGradient(x - size * 0.4, y - size * 0.15, 0, x, y, size * 1.5);
  top.addColorStop(0, "#f1ede4");
  top.addColorStop(1, "#c7c0b2");
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.ellipse(x, y - size * 0.05, size * 1.45, size * 0.33, 0, 0, Math.PI * 2);
  ctx.fill();
}
