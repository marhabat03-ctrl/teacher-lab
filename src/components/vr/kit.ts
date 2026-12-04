import * as THREE from "three";

/**
 * Small building kit for the procedural school. Everything uses cheap Lambert
 * materials (no textures except a few small canvas textures) so the scene stays
 * light on Meta Quest 3. Materials are cached by colour and disposed together.
 */
export class Kit {
  private mats = new Map<string, THREE.Material>();
  private disposables: { dispose(): void }[] = [];

  mat(color: string | number, opts: { emissive?: string | number; transparent?: boolean; opacity?: number; side?: THREE.Side } = {}): THREE.MeshLambertMaterial {
    const key = JSON.stringify([color, opts]);
    let m = this.mats.get(key) as THREE.MeshLambertMaterial | undefined;
    if (!m) {
      m = new THREE.MeshLambertMaterial({ color, emissive: opts.emissive ?? 0x000000, transparent: opts.transparent ?? false, opacity: opts.opacity ?? 1, side: opts.side ?? THREE.FrontSide });
      this.mats.set(key, m);
    }
    return m;
  }

  basic(color: string | number, opts: { transparent?: boolean; opacity?: number; side?: THREE.Side } = {}): THREE.MeshBasicMaterial {
    const key = JSON.stringify(["basic", color, opts]);
    let m = this.mats.get(key) as THREE.MeshBasicMaterial | undefined;
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color, transparent: opts.transparent ?? false, opacity: opts.opacity ?? 1, side: opts.side ?? THREE.FrontSide });
      this.mats.set(key, m);
    }
    return m;
  }

  /** Box given by its size and the position of its centre. */
  box(w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
    const g = new THREE.BoxGeometry(w, h, d);
    this.track(g);
    const m = new THREE.Mesh(g, material);
    m.position.set(x, y, z);
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    return m;
  }

  /** Box given by min/max corners (handy for walls). */
  slab(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, material: THREE.Material): THREE.Mesh {
    return this.box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), material, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  }

  track<T extends { dispose(): void }>(o: T): T {
    this.disposables.push(o);
    return o;
  }

  /** Canvas texture; draw() receives a 2D context of the given pixel size. */
  canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    draw(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return this.track(tex);
  }

  /** Flat sign with text (plane facing +z). */
  sign(text: string, width: number, height: number, o: { bg?: string; fg?: string; font?: string; px?: number; border?: string } = {}): THREE.Mesh {
    const px = o.px ?? 256;
    const cw = Math.round((px * width) / height);
    const tex = this.canvasTexture(Math.min(2048, cw), px, (ctx, w, h) => {
      ctx.fillStyle = o.bg ?? "#183B31";
      ctx.fillRect(0, 0, w, h);
      if (o.border) {
        ctx.strokeStyle = o.border;
        ctx.lineWidth = h * 0.05;
        const i = h * 0.06;
        ctx.strokeRect(i, i, w - 2 * i, h - 2 * i);
      }
      ctx.fillStyle = o.fg ?? "#F2EDE2";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = o.font ?? `600 ${Math.round(h * 0.42)}px "Noto Sans", Arial, sans-serif`;
      fitText(ctx, text, w * 0.9);
      ctx.fillText(text, w / 2, h / 2 + h * 0.02);
    });
    const mat = this.track(new THREE.MeshBasicMaterial({ map: tex }));
    const geo = this.track(new THREE.PlaneGeometry(width, height));
    return new THREE.Mesh(geo, mat);
  }

  dispose() {
    for (const m of this.mats.values()) m.dispose();
    for (const d of this.disposables) d.dispose();
    this.mats.clear();
    this.disposables = [];
  }
}

/** Shrinks the current font until the text fits into maxWidth. */
export function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const m = /(\d+)px/.exec(ctx.font);
  let size = m ? Number(m[1]) : 32;
  while (size > 10 && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = ctx.font.replace(/\d+px/, `${size}px`);
  }
}

/** Word-wrap helper for canvas text; returns the y after the last line. */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines = 99): number {
  const words = text.split(/\s+/);
  let line = "";
  let lines = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      y += lineHeight;
      lines++;
      if (lines >= maxLines) return y;
      line = words[i];
    } else line = test;
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

/** Rounded rectangle path. */
export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Thin ethno-modern ornament strip (қошқар мүйіз + rhombus), used on facade and classroom frieze. */
export function drawOrnamentStrip(ctx: CanvasRenderingContext2D, w: number, h: number, stroke: string, bg: string | null) {
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1.5, h * 0.045);
  ctx.lineCap = "round";
  const step = h * 1.6;
  for (let x = step / 2; x < w + step; x += step) {
    const cy = h / 2;
    const r = h * 0.32;
    ctx.beginPath();
    ctx.moveTo(x, cy - r);
    ctx.lineTo(x + r, cy);
    ctx.lineTo(x, cy + r);
    ctx.lineTo(x - r, cy);
    ctx.closePath();
    ctx.stroke();
    // ram's horns
    const s = h * 0.16;
    ctx.beginPath();
    ctx.moveTo(x + step / 2, cy + s);
    ctx.bezierCurveTo(x + step / 2, cy - s * 1.4, x + step / 2 - s * 1.6, cy - s * 1.6, x + step / 2 - s * 1.3, cy - s * 0.2);
    ctx.moveTo(x + step / 2, cy + s);
    ctx.bezierCurveTo(x + step / 2, cy - s * 1.4, x + step / 2 + s * 1.6, cy - s * 1.6, x + step / 2 + s * 1.3, cy - s * 0.2);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.06);
  ctx.lineTo(w, h * 0.06);
  ctx.moveTo(0, h * 0.94);
  ctx.lineTo(w, h * 0.94);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** Instanced copies of one geometry/material at the given transforms. */
export function instanced(kit: Kit, geo: THREE.BufferGeometry, material: THREE.Material, items: { x: number; y: number; z: number; ry?: number; sx?: number; sy?: number; sz?: number }[]): THREE.InstancedMesh {
  kit.track(geo);
  const mesh = new THREE.InstancedMesh(geo, material, items.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  items.forEach((it, i) => {
    q.setFromEuler(e.set(0, it.ry ?? 0, 0));
    m.compose(p.set(it.x, it.y, it.z), q, s.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1));
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}
