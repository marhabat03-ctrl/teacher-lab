import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { aoStripTexture, radialTexture, type TexName, type TextureLibrary } from "./textures";

/**
 * Building kit for the school: PBR materials (MeshStandardMaterial with procedural
 * albedo/roughness/normal maps), geometry helpers with UVs in metres, contact-shadow
 * and AO decals, and a static-merge pass that bakes hundreds of small meshes into a
 * handful of draw calls per material (essential on Meta Quest).
 */

export interface PbrOpts {
  tex?: TexName;
  color?: THREE.ColorRepresentation;
  rough?: number;
  metal?: number;
  env?: number;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  vertexColors?: boolean;
  normalScale?: number;
  /** Use the texture's roughness map (default true when tex is given). */
  roughMap?: boolean;
  /** Multiply the tile size (e.g. 0.5 = finer pattern). */
  tileScale?: number;
  polygonOffset?: boolean;
}

export class Kit {
  private mats = new Map<string, THREE.Material>();
  private disposables: { dispose(): void }[] = [];
  private contactMat: THREE.MeshBasicMaterial | null = null;
  private aoMat: THREE.MeshBasicMaterial | null = null;

  constructor(readonly tex: TextureLibrary) {}

  /** Cached physically based material. */
  pbr(o: PbrOpts = {}): THREE.MeshStandardMaterial {
    const key = JSON.stringify(o);
    let m = this.mats.get(key) as THREE.MeshStandardMaterial | undefined;
    if (m) return m;
    m = new THREE.MeshStandardMaterial({
      color: o.color ?? 0xffffff,
      roughness: o.rough ?? 0.8,
      metalness: o.metal ?? 0,
      envMapIntensity: o.env ?? 1,
      emissive: o.emissive ?? 0x000000,
      emissiveIntensity: o.emissiveIntensity ?? 1,
      transparent: o.transparent ?? false,
      opacity: o.opacity ?? 1,
      side: o.side ?? THREE.FrontSide,
      vertexColors: o.vertexColors ?? false,
      polygonOffset: o.polygonOffset ?? false,
      polygonOffsetFactor: o.polygonOffset ? -1 : 0,
      polygonOffsetUnits: o.polygonOffset ? -1 : 0,
    });
    if (o.tex) {
      const s = this.tex.get(o.tex);
      const scale = o.tileScale ?? 1;
      const wrap = (t: THREE.Texture) => {
        if (scale === 1) return t;
        const c = t.clone();
        c.repeat.set(1 / (s.tile * scale), 1 / (s.tile * scale));
        c.needsUpdate = true;
        return this.track(c);
      };
      m.map = wrap(s.map);
      m.normalMap = wrap(s.normalMap);
      const ns = o.normalScale ?? s.normalScale;
      m.normalScale.set(ns, ns);
      if (o.roughMap !== false) m.roughnessMap = wrap(s.roughnessMap);
      // roughness acts as a multiplier on the map's values
      if (o.roughMap !== false && o.rough === undefined) m.roughness = 1;
    }
    this.mats.set(key, m);
    return m;
  }

  /** Shorthand: plain painted / plastic surface. */
  mat(color: THREE.ColorRepresentation, opts: Omit<PbrOpts, "color"> = {}): THREE.MeshStandardMaterial {
    return this.pbr({ rough: 0.7, ...opts, color });
  }

  /** Unlit material (screens, signs, sky). */
  basic(color: THREE.ColorRepresentation, opts: { transparent?: boolean; opacity?: number; side?: THREE.Side; map?: THREE.Texture; toneMapped?: boolean } = {}): THREE.MeshBasicMaterial {
    const key = JSON.stringify(["basic", color, { ...opts, map: opts.map?.uuid }]);
    let m = this.mats.get(key) as THREE.MeshBasicMaterial | undefined;
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color, map: opts.map ?? null, transparent: opts.transparent ?? false, opacity: opts.opacity ?? 1, side: opts.side ?? THREE.FrontSide, toneMapped: opts.toneMapped ?? true });
      this.mats.set(key, m);
    }
    return m;
  }

  track<T extends { dispose(): void }>(o: T): T {
    this.disposables.push(o);
    return o;
  }

  private place(g: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
    const m = new THREE.Mesh(g, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    return m;
  }

  /** Box given by its size and the position of its centre; UVs in metres. */
  box(w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
    return this.place(this.track(metreUV(new THREE.BoxGeometry(w, h, d))), material, x, y, z);
  }

  /** Box with rounded edges (radius r) — catches highlights like real furniture. */
  rbox(w: number, h: number, d: number, r: number, material: THREE.Material, x = 0, y = 0, z = 0, seg = 2): THREE.Mesh {
    const rr = Math.min(r, w / 2 - 0.0005, h / 2 - 0.0005, d / 2 - 0.0005);
    return this.place(this.track(metreUV(new RoundedBoxGeometry(w, h, d, seg, Math.max(0.0005, rr)))), material, x, y, z);
  }

  /** Box given by min/max corners, built in place so textures continue across slabs. */
  slab(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, material: THREE.Material): THREE.Mesh {
    const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return this.place(this.track(metreUV(g)), material, 0, 0, 0);
  }

  /** Cylinder (tubes, legs, posts). */
  cyl(rTop: number, rBottom: number, h: number, material: THREE.Material, x = 0, y = 0, z = 0, seg = 16): THREE.Mesh {
    return this.place(this.track(metreUV(new THREE.CylinderGeometry(rTop, rBottom, h, seg))), material, x, y, z);
  }

  /** Tube between two points (frames, rails). */
  tube(a: THREE.Vector3, b: THREE.Vector3, r: number, material: THREE.Material, seg = 12): THREE.Mesh {
    const len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
    g.translate(0, len / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    g.applyQuaternion(q);
    g.translate(a.x, a.y, a.z);
    return this.place(this.track(metreUV(g)), material, 0, 0, 0);
  }

  /** Any geometry as a placed mesh (UVs kept). */
  mesh(g: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
    return this.place(this.track(g), material, x, y, z);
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

  /** Printed sign / plaque (plane facing +z); lit like paper unless `glow`. */
  sign(text: string, width: number, height: number, o: { bg?: string; fg?: string; font?: string; px?: number; border?: string; glow?: boolean; align?: "center" | "left" } = {}): THREE.Mesh {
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
      ctx.textAlign = o.align ?? "center";
      ctx.textBaseline = "middle";
      ctx.font = o.font ?? `600 ${Math.round(h * 0.42)}px "Noto Sans", Arial, sans-serif`;
      fitText(ctx, text, w * 0.9);
      ctx.fillText(text, o.align === "left" ? h * 0.35 : w / 2, h / 2 + h * 0.02);
    });
    const mat = o.glow ? this.track(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })) : this.track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }));
    const geo = this.track(new THREE.PlaneGeometry(width, height));
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    return m;
  }

  /** Soft contact shadow on the floor (w × d metres) centred at x,z. */
  contact(w: number, d: number, x: number, z: number, y = 0.004, ry = 0): THREE.Mesh {
    if (!this.contactMat) {
      this.contactMat = this.track(new THREE.MeshBasicMaterial({ map: this.track(radialTexture("rgba(0,0,0,0.6)")), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    }
    const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(ry);
    const m = this.place(this.track(g), this.contactMat, x, y, z);
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 1;
    m.userData.decal = true;
    return m;
  }

  /**
   * Ambient-occlusion strip along a wall base (or under a ceiling when `ceiling`),
   * from (x0,z0) to (x1,z1); `nx,nz` = unit normal pointing into the room.
   */
  aoStrip(x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, y = 0, h = 0.35, ceiling = false): THREE.Mesh {
    if (!this.aoMat) this.aoMat = this.track(new THREE.MeshBasicMaterial({ map: this.track(aoStripTexture()), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const len = Math.hypot(x1 - x0, z1 - z0);
    const g = new THREE.PlaneGeometry(len, h);
    if (ceiling) g.rotateX(Math.PI);
    g.translate(0, ceiling ? -h / 2 : h / 2, 0);
    // plane faces +z; turn it to face (nx, nz)
    g.rotateY(Math.atan2(nx, nz));
    const m = this.place(this.track(g), this.aoMat, (x0 + x1) / 2 + nx * 0.006, y, (z0 + z1) / 2 + nz * 0.006);
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 1;
    m.userData.decal = true;
    return m;
  }

  dispose() {
    for (const m of this.mats.values()) m.dispose();
    for (const d of this.disposables) d.dispose();
    this.mats.clear();
    this.disposables = [];
  }
}

/** Box-projected UVs in metres (by dominant normal axis). */
export function metreUV<T extends THREE.BufferGeometry>(g: T): T {
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  if (!nor) g.computeVertexNormals();
  const n = g.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (ay >= ax && ay >= az) {
      uv[i * 2] = x;
      uv[i * 2 + 1] = z;
    } else if (ax >= az) {
      uv[i * 2] = z;
      uv[i * 2 + 1] = y;
    } else {
      uv[i * 2] = x;
      uv[i * 2 + 1] = y;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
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

/** Thin ethno-modern ornament strip (қошқар мүйіз + rhombus). */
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
export function instanced(kit: Kit, geo: THREE.BufferGeometry, material: THREE.Material, items: { x: number; y: number; z: number; ry?: number; rx?: number; rz?: number; sx?: number; sy?: number; sz?: number }[], shadows = true): THREE.InstancedMesh {
  kit.track(geo);
  const mesh = new THREE.InstancedMesh(geo, material, items.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  items.forEach((it, i) => {
    q.setFromEuler(e.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0));
    m.compose(p.set(it.x, it.y, it.z), q, s.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1));
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.castShadow = shadows;
  mesh.receiveShadow = true;
  return mesh;
}

export type BakeCategory = "floor" | "solid";

/**
 * Merges static meshes under `root` by material (+ category, shadow flags) into a
 * few big meshes. Meshes under `keep` objects (interactables, doors, characters,
 * animated parts) are left alone. Returns the merged meshes per category so the
 * caller can refresh its floor / solid raycast lists.
 */
export function bakeStatic(root: THREE.Object3D, keep: Set<THREE.Object3D>, category: Map<THREE.Object3D, BakeCategory>, kit: Kit) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map<string, { mat: THREE.Material; cat: BakeCategory | null; cast: boolean; recv: boolean; order: number; geos: THREE.BufferGeometry[] }>();
  const remove: THREE.Mesh[] = [];
  const visit = (o: THREE.Object3D) => {
    if (keep.has(o)) return;
    if (o !== root && !o.visible) return;
    for (const c of o.children) visit(c);
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || (mesh as unknown as THREE.InstancedMesh).isInstancedMesh || (mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh) return;
    if (Array.isArray(mesh.material)) return;
    const mat = mesh.material as THREE.Material;
    const cat = category.get(mesh) ?? null;
    const key = `${mat.uuid}|${cat}|${mesh.castShadow}|${mesh.receiveShadow}|${mesh.renderOrder}`;
    let b = buckets.get(key);
    if (!b) {
      b = { mat, cat, cast: mesh.castShadow, recv: mesh.receiveShadow, order: mesh.renderOrder, geos: [] };
      buckets.set(key, b);
    }
    let g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color"].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld));
    if ((mat as THREE.MeshStandardMaterial).vertexColors && !g.attributes.color) g = withColor(g, 1, 1, 1);
    b.geos.push(g);
    remove.push(mesh);
  };
  visit(root);
  for (const m of remove) m.removeFromParent();
  const out: Record<BakeCategory, THREE.Mesh[]> = { floor: [], solid: [] };
  for (const b of buckets.values()) {
    const sets = new Map<string, THREE.BufferGeometry[]>();
    for (const g of b.geos) {
      const sig = Object.keys(g.attributes).sort().join();
      if (!sets.has(sig)) sets.set(sig, []);
      sets.get(sig)!.push(g);
    }
    for (const list of sets.values()) {
      const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
      if (list.length > 1) list.forEach((g) => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      merged.computeBoundingBox();
      kit.track(merged);
      const m = new THREE.Mesh(merged, b.mat);
      m.castShadow = b.cast;
      m.receiveShadow = b.recv;
      m.renderOrder = b.order;
      m.matrixAutoUpdate = false;
      root.add(m);
      if (b.cat) out[b.cat].push(m);
    }
  }
  return out;
}

function withColor(g: THREE.BufferGeometry, r: number, gg: number, b: number) {
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([r, gg, b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return g;
}
