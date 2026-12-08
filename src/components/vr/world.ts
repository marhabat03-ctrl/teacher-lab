import * as THREE from "three";
import { Kit, bakeStatic, drawOrnamentStrip, instanced, roundRect, type BakeCategory } from "./kit";
import { STUDENT_LOOKS, Student } from "./characters";
import { fitProp, type PropSlot, type SchoolAssets } from "./assets";
import type { TextureLibrary } from "./textures";
import {
  PAL,
  appScreen,
  backpack,
  bench,
  bookshelf,
  doorFrame,
  doorLeaf,
  framedPoster,
  lampPost,
  ledPanel,
  lockers,
  materials,
  monitor,
  notebookTexture,
  officeChair,
  plant,
  radiator,
  rollerBlind,
  shrub,
  smartBoard,
  studentChair,
  studentDesk,
  teacherDesk,
  tree,
  wallClock,
  windowUnit,
  type Mats,
} from "./props";
import type { SchoolAudio } from "./audio";
import type { ZoneId } from "./types";

/**
 * The school (metres, y up), built with real proportions and PBR materials:
 *   yard        z ∈ [0, 22]  in front of the facade (z = 0)
 *   building    x ∈ [-11.72, 11.72], z ∈ [-30.24, 0], three storeys (only the ground floor is walkable)
 *   corridor    x ∈ [-2.2, 2.2], z ∈ [-30, -0.3]
 *   classroom   x ∈ [-11.6, -2.32], z ∈ [-11, -0.3]; door in the corridor wall at z = -3;
 *               the player starts in the aisle beside Әлия (x ≈ -8.45, z ≈ -6.25), facing her;
 *               its windows are in the building's west wall (x = -11.6), facing the garden.
 * The outdoor scene and the shell are built first; the corridor and classroom are built
 * lazily, then their static meshes are baked per material to keep draw calls low.
 */

export interface Rect { x0: number; x1: number; z0: number; z1: number }
const inRect = (r: Rect, x: number, z: number) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;

export interface Interactable {
  /** Meshes that receive the ray. */
  targets: THREE.Object3D[];
  label: () => string;
  /** Max distance (from the player's feet) at which it can be used. */
  range: number;
  enabled?: () => boolean;
  onSelect: () => void;
}

export interface WorldEnv {
  audio: SchoolAudio;
  info: (text: string) => void;
  onBoardChange: (on: boolean) => void;
  onTalk: () => void;
  /** A door the player opened: the engine may walk the player through it. */
  onDoorOpened: (door: Door) => void;
}

export class Door {
  open = false;
  private t = 0;
  constructor(
    readonly leaves: { pivot: THREE.Group; angle: number }[],
    readonly portal: Rect | null,
    readonly label: string,
    readonly locked: boolean,
    readonly anchor: THREE.Vector3,
    /** Points on either side of the doorway (outside → inside) for walking through it. */
    readonly passage: [THREE.Vector3, THREE.Vector3] | null = null,
  ) {}
  toggle() {
    if (this.locked) return false;
    this.open = !this.open;
    return true;
  }
  update(dt: number) {
    const target = this.open ? 1 : 0;
    if (this.t === target) return;
    this.t += Math.sign(target - this.t) * dt * 1.4;
    this.t = Math.min(1, Math.max(0, this.t));
    const e = this.t * this.t * (3 - 2 * this.t);
    for (const l of this.leaves) l.pivot.rotation.y = l.angle * e;
  }
  /** Passable once mostly open. */
  get passable() {
    return this.open && this.t > 0.6;
  }
}

interface Walker {
  student: Student;
  path: THREE.Vector3[];
  i: number;
  speed: number;
  pause: number;
}

const SLIDES = [
  { title: "Математика · 2-сынып", body: "Көбейту", sub: "Бүгін біз көбейтудің мағынасын заттар арқылы түсінеміз." },
  { title: "3 × 4 = ?", body: "apples", sub: "4 алмадан тұратын 3 топ. Барлығы неше алма?" },
  { title: "Ауыстырымдылық қасиеті", body: "a × b = b × a", sub: "3 × 4 = 4 × 3 = 12. Көбейткіштердің орнын ауыстырғанда көбейтінді өзгермейді." },
  { title: "Рефлексия", body: "Бүгін не үйрендім?", sub: "Бір сөйлеммен жазыңыз және көршіңізбен бөлісіңіз." },
];

const CHAIR_COLORS = ["#2F5D50", "#6E2F3B", "#C9B48F", "#3D5368"];
const BAG_COLORS = ["#7A2E3A", "#2D4157", "#1F4A3F", "#B88A4A", "#4B3F63"];

export class SchoolWorld {
  readonly kit: Kit;
  readonly M: Mats;
  readonly root = new THREE.Group();
  readonly groups = { outdoor: new THREE.Group(), exterior: new THREE.Group(), yard: new THREE.Group(), corridor: new THREE.Group(), classroom: new THREE.Group() };
  readonly areas: Record<ZoneId, Rect> = {
    yard: { x0: -14, x1: 14, z0: 0.35, z1: 22 },
    corridor: { x0: -1.95, x1: 1.95, z0: -29.6, z1: -0.55 },
    classroom: { x0: -11.2, x1: -2.6, z0: -10.6, z1: -0.75 },
  };
  readonly blockers: Rect[] = [];
  readonly doors: Door[] = [];
  readonly floors: THREE.Object3D[] = [];
  readonly solids: THREE.Object3D[] = [];
  readonly interactables: Interactable[] = [];
  readonly students: Student[] = [];
  readonly walkers: Walker[] = [];
  readonly swaying: { obj: THREE.Object3D; phase: number; amp: number }[] = [];
  readonly built = { corridor: false, classroom: false };
  mainDoor!: Door;
  classDoor: Door | null = null;
  alia: Student | null = null;
  seated: Student[] = [];
  talkButton: THREE.Mesh | null = null;
  boardOn = false;
  slide = 0;
  /** Point-light anchors per zone (the engine moves its fill lights there). */
  readonly lightSpots: Record<ZoneId, THREE.Vector3[]> = {
    yard: [new THREE.Vector3(0, 2.9, 1.5), new THREE.Vector3(0, 2.9, -4)],
    corridor: [new THREE.Vector3(0, 2.9, -6), new THREE.Vector3(0, 2.9, -18)],
    classroom: [new THREE.Vector3(-8.6, 2.9, -6.5), new THREE.Vector3(-4.6, 2.9, -4.2)],
  };
  private boardTex: THREE.CanvasTexture | null = null;
  private birds: { obj: THREE.Group; wings: THREE.Mesh[]; r: number; h: number; speed: number; phase: number; cx: number; cz: number }[] = [];
  private clouds: THREE.Sprite[] = [];
  private globe: THREE.Object3D | null = null;
  private globeSpin = 0;
  private clocks: (() => void)[] = [];
  private keep = new Set<THREE.Object3D>();
  private cats = new Map<THREE.Object3D, BakeCategory>();

  constructor(readonly env: WorldEnv, private assets: SchoolAssets, tex: TextureLibrary) {
    this.kit = new Kit(tex);
    this.M = materials(this.kit);
    for (const g of Object.values(this.groups)) this.root.add(g);
  }

  /** Can the player stand here? */
  canStand(x: number, z: number): boolean {
    const inArea = Object.entries(this.areas).some(([k, r]) => (k !== "classroom" || this.built.classroom) && (k !== "corridor" || this.built.corridor) && inRect(r, x, z));
    const inPortal = this.doors.some((d) => d.portal && d.passable && inRect(d.portal, x, z));
    if (!inArea && !inPortal) return false;
    return !this.blockers.some((b) => inRect(b, x, z));
  }

  zoneAt(x: number, z: number): ZoneId {
    if (z > 0) return "yard";
    if (x < -2.2) return "classroom";
    return "corridor";
  }

  // ── helpers ──────────────────────────────────────────────────────────
  private item(it: Interactable) {
    this.interactables.push(it);
    for (const t of it.targets) this.keep.add(t);
  }
  private floor<T extends THREE.Object3D>(o: T): T {
    this.cats.set(o, "floor");
    return o;
  }
  private solid<T extends THREE.Object3D>(o: T): T {
    this.cats.set(o, "solid");
    return o;
  }
  /** Invisible box around an object, used as its ray target so the object itself can be baked. */
  private hitbox(parent: THREE.Object3D, obj: THREE.Object3D, pad = 0.02): THREE.Mesh {
    parent.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const inv = new THREE.Matrix4().copy(parent.matrixWorld).invert();
    box.applyMatrix4(inv);
    const size = box.getSize(new THREE.Vector3()).addScalar(pad * 2);
    const m = new THREE.Mesh(this.kit.track(new THREE.BoxGeometry(size.x, size.y, size.z)), this.hitMat());
    box.getCenter(m.position);
    parent.add(m);
    return m;
  }
  private _hit: THREE.MeshBasicMaterial | null = null;
  private hitMat() {
    return (this._hit ??= this.kit.track(new THREE.MeshBasicMaterial({ visible: false })));
  }
  private place<T extends THREE.Object3D>(parent: THREE.Object3D, o: T, x: number, y: number, z: number, ry = 0): T {
    o.position.set(x, y, z);
    o.rotation.y = ry;
    o.updateMatrix();
    parent.add(o);
    return o;
  }
  /** A GLB from the manifest (fitted to `size`) or the procedural fallback. */
  private prop(slot: PropSlot, size: THREE.Vector3, fallback: () => THREE.Object3D): THREE.Object3D {
    const t = this.assets.props[slot];
    return t ? fitProp(t, size) : fallback();
  }
  private bake(group: THREE.Group) {
    const out = bakeStatic(group, this.keep, this.cats, this.kit);
    this.floors.push(...out.floor);
    this.solids.push(...out.solid);
  }

  // ── Outdoor scene, building shell and yard ───────────────────────────
  buildYard() {
    const k = this.kit;
    const M = this.M;
    const out = this.groups.outdoor;
    const yard = this.groups.yard;

    // sky dome: soft morning gradient with a warm glow towards the sun
    const skyGeo = k.track(new THREE.SphereGeometry(260, 32, 16));
    const colors: number[] = [];
    const top = new THREE.Color("#6FA3D6");
    const mid = new THREE.Color("#BFD9EE");
    const low = new THREE.Color("#F3E6D2");
    const sunDir = new THREE.Vector3(-28, 30, 22).normalize();
    const pos = skyGeo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      const h = v.y;
      const c = h > 0.2 ? mid.clone().lerp(top, Math.min(1, (h - 0.2) / 0.7)) : low.clone().lerp(mid, Math.max(0, (h + 0.05) / 0.25));
      const glow = Math.pow(Math.max(0, v.dot(sunDir)), 8);
      c.lerp(new THREE.Color("#FFF4DD"), glow * 0.7);
      colors.push(c.r, c.g, c.b);
    }
    skyGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const sky = new THREE.Mesh(skyGeo, k.track(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false })));
    sky.renderOrder = -1;
    this.keep.add(sky);
    this.root.add(sky);
    const cloudTex = k.canvasTexture(256, 128, (ctx, w, h) => {
      for (let i = 0; i < 14; i++) {
        const x = w * (0.15 + Math.random() * 0.7);
        const y = h * (0.4 + Math.random() * 0.3);
        const r = h * (0.18 + Math.random() * 0.2);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, "rgba(255,255,255,0.55)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Sprite(k.track(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: 0.9 })));
      s.scale.set(70 + (i % 3) * 25, 22 + (i % 2) * 8, 1);
      s.position.set(-150 + i * 38, 60 + (i % 3) * 12, -90 - (i % 2) * 60 + (i % 4) * 30);
      this.root.add(s);
      this.clouds.push(s);
    }

    // ground: lawn, paved plaza and walk, kerbs
    const grass = this.floor(new THREE.Mesh(k.track(metreGround(220, 220)), k.pbr({ tex: "grass" })));
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, -0.01, 10);
    grass.receiveShadow = true;
    grass.updateMatrix();
    out.add(grass);
    const paving = k.pbr({ tex: "paving" });
    out.add(this.floor(k.slab(-11.72, -0.01, 0, 11.72, 0.012, 7, paving)), this.floor(k.slab(-2, -0.01, 7, 2, 0.012, 30, paving)));
    out.add(k.slab(-11.72, -0.06, -30.6, 11.72, -0.03, 0, paving));
    const kerb = k.pbr({ tex: "concrete", color: "#D8D3CA" });
    out.add(k.slab(-2.12, 0, 7, -2, 0.08, 30, kerb), k.slab(2, 0, 7, 2.12, 0.08, 30, kerb), k.slab(-11.72, 0, 7, -2, 0.08, 7.12, kerb), k.slab(2, 0, 7, 11.72, 0.08, 7.12, kerb));

    this.buildShell();

    // trees around the yard, along the garden side (seen from the classroom) and behind the school
    const spots: [number, number, number][] = [
      [-11, 4.5, 1], [-12.5, 10, 1.1], [-9.5, 15.5, 0.95], [-12, 20, 1.05], [11, 4.5, 1], [12.5, 11, 1.1], [9.8, 16, 1], [12, 20.5, 0.9], [-5.5, 20.5, 1], [5.8, 20, 1.05],
      [-15, -2.5, 1.1], [-17, -7.5, 1.2], [-15.2, -11.8, 1], [-18.5, -15, 1.25], [-15.5, -21, 1.1], [-19, -26, 1.2], [15, -4, 1.1], [16.5, -13, 1.2], [-3, -36, 1.2], [4, -35, 1.1], [-10, -37, 1.25],
    ];
    spots.forEach(([x, z, s], i) => {
      const t = tree(k, i + 1, s);
      t.group.position.set(x, 0, z);
      t.group.rotation.y = i * 1.3;
      out.add(t.group);
      this.keep.add(t.crown);
      this.swaying.push({ obj: t.crown, phase: i * 1.7, amp: 0.02 });
      if (z > 0) this.blockers.push({ x0: x - 0.35, x1: x + 0.35, z0: z - 0.35, z1: z + 0.35 });
      out.add(k.contact(3.2 * s, 3.2 * s, x, z, 0.015));
    });
    // hedge under the classroom windows
    for (let z = -1; z > -11; z -= 1.4) {
      const sh = shrub(k, 0.8, Math.round(-z * 3));
      sh.position.set(-12.4, 0, z);
      sh.updateMatrix();
      out.add(sh);
    }
    // fence (black steel bars)
    const bars: { x: number; y: number; z: number }[] = [];
    for (let x = -14.3; x <= 14.3; x += 0.14) if (Math.abs(x) > 2.2) bars.push({ x, y: 0.75, z: 22.4 });
    for (let z = 0.4; z <= 22.4; z += 0.14) bars.push({ x: -14.4, y: 0.75, z }, { x: 14.4, y: 0.75, z });
    out.add(instanced(k, new THREE.BoxGeometry(0.02, 1.5, 0.02), M.darkAlu, bars, false));
    out.add(k.slab(-14.4, 1.42, 22.37, -2.2, 1.47, 22.43, M.darkAlu), k.slab(2.2, 1.42, 22.37, 14.4, 1.47, 22.43, M.darkAlu));
    out.add(k.slab(-14.43, 1.42, 0.4, -14.37, 1.47, 22.4, M.darkAlu), k.slab(14.37, 1.42, 0.4, 14.43, 1.47, 22.4, M.darkAlu));
    for (const [x0, x1] of [[-14.4, -2.2], [2.2, 14.4]]) out.add(k.slab(x0, 0.08, 22.37, x1, 0.13, 22.43, M.darkAlu));

    // yard furniture: benches, lamps, planters
    for (const [x, z, ry] of [[-6, 9, Math.PI / 2], [6, 9, -Math.PI / 2], [-6, 13.5, Math.PI / 2], [6, 13.5, -Math.PI / 2]] as const) {
      this.place(yard, bench(k, M), x, 0, z, ry);
      this.blockers.push({ x0: x - 0.4, x1: x + 0.4, z0: z - 1, z1: z + 1 });
      yard.add(k.contact(0.9, 2.2, x, z, 0.015));
    }
    for (const [x, z] of [[-4, 3], [4, 3], [-3.2, 10], [3.2, 10], [-3.2, 18], [3.2, 18]]) {
      this.place(yard, lampPost(k, M), x, 0, z, x < 0 ? Math.PI / 2 : -Math.PI / 2);
      this.blockers.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2 });
    }
    for (const x of [-7, 7]) {
      yard.add(k.rbox(3.4, 0.45, 1.2, 0.04, k.pbr({ tex: "concrete", color: "#D6D0C5" }), x, 0.225, 1.8));
      yard.add(k.slab(x - 1.6, 0.44, 1.3, x + 1.6, 0.455, 2.3, k.pbr({ color: "#3B2B20", rough: 1 })));
      for (let i = 0; i < 4; i++) {
        const sh = shrub(k, 0.55, i + (x > 0 ? 10 : 20));
        sh.position.set(x - 1.2 + i * 0.8, 0.42, 1.8);
        sh.updateMatrix();
        yard.add(sh);
      }
      this.blockers.push({ x0: x - 1.8, x1: x + 1.8, z0: 1.1, z1: 2.5 });
    }

    // birds (small, far away) — moving elements
    const wingGeo = k.track(new THREE.PlaneGeometry(0.22, 0.06));
    const birdMat = k.pbr({ color: "#2c2a2a", side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      const w1 = new THREE.Mesh(wingGeo, birdMat);
      const w2 = w1.clone();
      w1.position.x = -0.11;
      w2.position.x = 0.11;
      g.add(w1, w2);
      yard.add(g);
      this.keep.add(g);
      this.birds.push({ obj: g, wings: [w1, w2], r: 7 + i * 2.2, h: 11 + i * 1.4, speed: 0.22 + i * 0.05, phase: i * 1.6, cx: i % 2 ? 5 : -5, cz: 12 });
    }

    // pupils in the yard: one waiting near the entrance, one walking around the plaza
    const waiting = this.addStudent(6, new THREE.Vector3(-3.4, 0, 4.4), yard);
    waiting.root.rotation.y = 0.6;
    waiting.setLower("Stand");
    waiting.setUpper("LookingAround");
    const stroller = this.addStudent(7, new THREE.Vector3(5, 0, 7.8), yard);
    this.walkers.push({ student: stroller, path: [new THREE.Vector3(5, 0, 7.8), new THREE.Vector3(5, 0, 15), new THREE.Vector3(-5, 0, 15), new THREE.Vector3(-5, 0, 7.8)], i: 1, speed: 0.75, pause: 0 });
    this.env.audio.loop("birds", this.birds[0].obj, 0.5, 6);
    this.env.audio.loop("birds", this.birds[2].obj, 0.35, 5, 2.5);
    this.env.audio.loop("steps", stroller.root, 0.25, 1.5);

    this.bake(out);
    this.bake(this.groups.exterior);
    this.bake(yard);
  }

  /** Facade, side and back walls, roof, windows, entrance canopy and main doors. */
  private buildShell() {
    const k = this.kit;
    const M = this.M;
    const ext = this.groups.exterior;
    const X = 11.72;
    const ZB = -30.24;
    const H = 10.4;
    const facade = k.pbr({ tex: "facade" });
    const plaster = k.pbr({ tex: "plaster", color: "#F3F0E9" });
    const band = k.pbr({ tex: "concrete", color: "#CEC8BE" });
    const S = (o: THREE.Mesh) => ext.add(this.solid(o));

    // front facade (z ∈ [-0.3, 0]) with the entrance opening x ∈ [-1.4, 1.4], y < 2.75
    S(k.slab(-X, 0, -0.3, -1.4, H, 0, facade));
    S(k.slab(1.4, 0, -0.3, X, H, 0, facade));
    S(k.slab(-1.4, 2.75, -0.3, 1.4, H, 0, facade));
    // east wall, back wall (with the corridor end window), roof
    S(k.slab(11.6, 0, ZB, X, H, -0.3, facade));
    S(k.slab(-X, 0, ZB, -1.6, H, -30.12, facade));
    S(k.slab(1.6, 0, ZB, X, H, -30.12, facade));
    S(k.slab(-1.6, 0, ZB, 1.6, 0.8, -30.12, facade));
    S(k.slab(-1.6, 2.7, ZB, 1.6, H, -30.12, facade));
    S(k.slab(-X - 0.1, H, ZB - 0.1, X + 0.1, H + 0.35, 0.1, k.pbr({ color: "#3A3D3F", rough: 0.7 })));
    S(k.slab(-X - 0.12, H + 0.35, -0.02, X + 0.12, H + 0.5, 0.12, k.pbr({ color: "#2E3133", rough: 0.5, metal: 0.4 })));
    // west wall: classroom windows (openings z ∈ [-10,-7.6], [-6.6,-4.2], [-3.2,-0.8], y ∈ [0.9, 2.6])
    const wx0 = -X;
    const wx1 = -11.6;
    const openings: [number, number][] = [[-10, -7.6], [-6.6, -4.2], [-3.2, -0.8]];
    S(k.slab(wx0, 0, ZB, wx1, H, -11.12, facade));
    S(k.slab(wx0, 3.2, -11.12, wx1, H, -0.3, facade));
    let z = -11.12;
    for (const [a, b] of openings) {
      S(k.slab(wx0, 0, z, wx0 + 0.02, 3.2, a, facade));
      S(k.slab(wx0 + 0.02, 0, z, wx1, 3.2, a, plaster));
      S(k.slab(wx0, 0, a, wx0 + 0.02, 0.9, b, facade));
      S(k.slab(wx0 + 0.02, 0, a, wx1, 0.9, b, plaster));
      S(k.slab(wx0, 2.6, a, wx0 + 0.02, 3.2, b, facade));
      S(k.slab(wx0 + 0.02, 2.6, a, wx1, 3.2, b, plaster));
      const w = windowUnit(k, M, b - a, 1.7);
      w.rotation.y = Math.PI / 2;
      w.position.set(wx0 + 0.04, 0.9, (a + b) / 2);
      ext.add(w);
      ext.add(k.rbox(0.12, 0.04, b - a + 0.1, 0.01, band, wx0 - 0.04, 0.88, (a + b) / 2));
      z = b;
    }
    S(k.slab(wx0, 0, z, wx0 + 0.02, 3.2, -0.3, facade));
    S(k.slab(wx0 + 0.02, 0, z, wx1, 3.2, -0.3, plaster));
    // corridor end window (back wall)
    const ew = windowUnit(k, M, 3.2, 1.9);
    ew.rotation.y = Math.PI;
    ew.position.set(0, 0.8, -30.2);
    ext.add(ew);

    // storey bands and windows on the facade
    for (const y of [3.35, 6.8]) {
      ext.add(k.slab(-X - 0.02, y, -0.02, X + 0.02, y + 0.3, 0.06, band));
      ext.add(k.slab(-X - 0.06, y, ZB, -X + 0.02, y + 0.3, -0.02, band));
    }
    const facadeWindow = (x: number, y: number, w: number, h: number, zFace: number, ry = 0) => {
      const g = new THREE.Group();
      g.add(k.rbox(w + 0.1, h + 0.1, 0.06, 0.008, M.darkAlu, 0, h / 2, 0.03));
      const back = k.box(w, h, 0.01, k.pbr({ color: "#2B3336", rough: 0.9 }), 0, h / 2, 0.0);
      g.add(back);
      const glass = k.box(w - 0.04, h - 0.04, 0.01, k.pbr({ color: "#6F8A92", rough: 0.03, metal: 0.2, env: 1.6 }), 0, h / 2, 0.055);
      glass.castShadow = false;
      g.add(glass);
      g.add(k.box(0.05, h, 0.03, M.darkAlu, 0, h / 2, 0.065));
      g.add(k.rbox(w + 0.16, 0.04, 0.12, 0.01, band, 0, -0.02, 0.08));
      g.position.set(x, y, zFace);
      g.rotation.y = ry;
      ext.add(g);
    };
    for (let i = 0; i < 8; i++) {
      const x = -9.45 + i * 2.7;
      for (const y of [1.0, 4.25, 7.7]) {
        if (y < 3 && Math.abs(x) < 3.6) continue;
        facadeWindow(x, y, 2.1, y < 3 ? 1.65 : 1.9, 0.0);
      }
      if (i < 7) for (const y of [4.1, 7.55]) ext.add(k.rbox(0.07, 2.3, 0.26, 0.01, M.oak, x + 1.35, y + 1.05, 0.13));
    }
    for (let i = 0; i < 10; i++) {
      const zz = -14 - i * 1.6;
      for (const y of [4.25, 7.7]) facadeWindow(-X, y, 1.2, 1.9, zz, -Math.PI / 2);
    }

    // entrance: canopy on two steel columns, downlights, sign, ornament panel
    ext.add(k.slab(-3.7, 3.0, 0, 3.7, 3.22, 3.1, k.pbr({ tex: "concrete", color: "#E4E0D8" })));
    ext.add(k.slab(-3.72, 3.12, 3.08, 3.72, 3.24, 3.14, k.pbr({ color: PAL.gold, rough: 0.35, metal: 0.8 })));
    for (const x of [-3.3, 3.3]) ext.add(k.cyl(0.07, 0.07, 3.0, M.darkAlu, x, 1.5, 2.75, 16));
    for (const x of [-2.4, -0.8, 0.8, 2.4]) {
      const dl = k.cyl(0.08, 0.08, 0.01, k.pbr({ color: "#FFFFFF", emissive: "#FFF1D6", emissiveIntensity: 1.5 }), x, 2.995, 1.6, 20);
      dl.castShadow = false;
      ext.add(dl);
    }
    const signTex = k.canvasTexture(2048, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#C9A86A";
      ctx.font = '600 150px "Noto Serif", Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("TEACHER · LAB МЕКТЕБІ", w / 2, h / 2 + 8);
    });
    const sign = new THREE.Mesh(k.track(new THREE.PlaneGeometry(6.6, 0.82)), k.track(new THREE.MeshStandardMaterial({ map: signTex, transparent: true, roughness: 0.35, metalness: 0.75, alphaTest: 0.3 })));
    sign.position.set(0, 3.78, 0.03);
    ext.add(sign);
    const ornament = k.canvasTexture(2048, 64, (ctx, w, h) => drawOrnamentStrip(ctx, w, h, "#C9A86A", PAL.emerald));
    ornament.wrapS = THREE.RepeatWrapping;
    ornament.repeat.set(2, 1);
    const orn = new THREE.Mesh(k.track(new THREE.PlaneGeometry(7.4, 0.26)), k.track(new THREE.MeshStandardMaterial({ map: ornament, roughness: 0.5 })));
    orn.position.set(0, 3.36, 3.145);
    ext.add(orn);
    // entrance reveal and mat
    ext.add(k.slab(-1.5, 0, -0.32, -1.4, 2.75, 0.02, M.darkAlu), k.slab(1.4, 0, -0.32, 1.5, 2.75, 0.02, M.darkAlu), k.slab(-1.5, 2.65, -0.32, 1.5, 2.75, 0.02, M.darkAlu));
    ext.add(this.floor(k.slab(-1.4, 0, 0.05, 1.4, 0.016, 1.6, k.pbr({ tex: "fabric", color: "#3A3D3F", rough: 1, tileScale: 3 }))));
    ext.add(this.floor(k.slab(-1.4, -0.01, -0.3, 1.4, 0.008, 0.05, band)));

    // main double glass doors (open inwards)
    const leaves: { pivot: THREE.Group; angle: number }[] = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(1.36 * side, 0, -0.15 + (side > 0 ? 0.006 : 0));
      const leaf = doorLeaf(k, M, { width: 1.37, height: 2.62, leafMat: M.darkAlu, glass: M.glass, handleSide: 1, vision: "full" });
      if (side > 0) leaf.rotation.y = Math.PI;
      leaf.updateMatrix();
      bakeStatic(leaf, new Set(), new Map(), k);
      pivot.add(leaf);
      ext.add(pivot);
      leaves.push({ pivot, angle: side === -1 ? 1.42 : -1.42 });
    }
    this.mainDoor = new Door(leaves, { x0: -1.05, x1: 1.05, z0: -0.95, z1: 0.6 }, "Мектеп есігі", false, new THREE.Vector3(0, 1.3, 0), [new THREE.Vector3(0, 0, 1.4), new THREE.Vector3(0, 0, -2.2)]);
    this.doors.push(this.mainDoor);
    this.item({
      targets: leaves.map((l) => l.pivot),
      label: () => (this.mainDoor.open ? "Есікті жабу" : "Мектеп есігін ашу"),
      range: 3.2,
      onSelect: () => {
        this.mainDoor.toggle();
        this.env.audio.play("door", this.mainDoor.anchor, 0.9, this.root);
        if (this.mainDoor.open) {
          this.ensureCorridor();
          this.env.onDoorOpened(this.mainDoor);
        }
      },
    });
  }

  // ── Corridor ──────────────────────────────────────────────────────────
  ensureCorridor() {
    if (this.built.corridor) return;
    this.built.corridor = true;
    const k = this.kit;
    const M = this.M;
    const g = this.groups.corridor;
    const H = 3.2;
    g.add(this.floor(k.slab(-2.2, -0.02, -30, 2.2, 0.0, -0.3, k.pbr({ tex: "porcelain" }))));
    g.add(this.solid(k.slab(-2.32, H, -30.12, 2.32, H + 0.12, -0.3, k.pbr({ tex: "ceiling" }))));
    for (let z = -2.4; z > -29.5; z -= 2.4) this.place(g, ledPanel(k, M, 0.6, 1.2), 0, H, z);
    for (const sx of [-1, 1]) {
      g.add(k.aoStrip(sx * 2.2, -0.3, sx * 2.2, -30, -sx, 0, 0, 0.3));
      g.add(k.aoStrip(sx * 2.2, -0.3, sx * 2.2, -30, -sx, 0, H, 0.25, true));
    }
    g.add(k.aoStrip(-2.2, -30, 2.2, -30, 0, 1, 0, 0.3));

    const doorsL = [{ z: -3, label: "1 «А» сынып", no: "104", main: true }, { z: -16, label: "2 «А» сынып", no: "108" }, { z: -24, label: "Кітапхана", no: "112" }];
    const doorsR = [{ z: -6, label: "Мұғалімдер бөлмесі", no: "105" }, { z: -14, label: "1 «Ә» сынып", no: "107" }, { z: -22, label: "Ас блогы", no: "111" }];
    this.wallX(g, -1, doorsL.map((d) => d.z), H);
    this.wallX(g, 1, doorsR.map((d) => d.z), H);
    // end wall (inner face) around the window
    const plaster = k.pbr({ tex: "plaster", color: "#F1ECE2" });
    g.add(this.solid(k.slab(-2.2, 0, -30.12, -1.6, H, -30, plaster)), this.solid(k.slab(1.6, 0, -30.12, 2.2, H, -30, plaster)));
    g.add(this.solid(k.slab(-1.6, 0, -30.12, 1.6, 0.8, -30, plaster)), this.solid(k.slab(-1.6, 2.7, -30.12, 1.6, H, -30, plaster)));
    g.add(k.rbox(3.3, 0.04, 0.25, 0.01, M.stone, 0, 0.8, -29.98));
    this.place(g, radiator(k, M, 2.4), 0, 0, -29.93);

    for (const d of [...doorsL.map((d) => ({ ...d, side: -1 })), ...doorsR.map((d) => ({ ...d, side: 1 }))]) {
      const door = this.makeDoor(g, d.side, d.z, d.label, d.no, !("main" in d));
      if ("main" in d) this.classDoor = door;
    }
    // locker banks on the right wall
    const runs: [number, number][] = [[-12.6, -7.0], [-20.6, -15.4], [-28.6, -23.4]];
    runs.forEach(([a, b], i) => {
      const n = Math.floor((b - a) / 0.4);
      const bank = this.prop("locker", new THREE.Vector3(n * 0.4, 1.8, 0.45), () => lockers(k, M, n, i % 2 ? ["#2E5A4E", "#A9BBB0"] : ["#A9BBB0", "#2E5A4E"]));
      this.place(g, bank, 2.2 - 0.235, 0, (a + b) / 2, -Math.PI / 2);
      g.add(k.contact(0.8, b - a + 0.3, 1.95, (a + b) / 2, 0.003));
      this.blockers.push({ x0: 1.65, x1: 2.3, z0: a, z1: b });
      if (i === 0) {
        const hb = this.hitbox(g, bank);
        this.item({ targets: [hb], label: () => "Оқушылар шкафы", range: 2.5, onSelect: () => this.env.info("Оқушылар шкафтары: әр оқушының өз шкафы бар. Сабақтан кейін кітаптар мен киім осында сақталады.") });
      }
    });

    // information board (cork, oak frame)
    const boardTex = k.canvasTexture(1024, 640, (ctx, w, h) => {
      ctx.fillStyle = "#B88B5E";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        ctx.fillStyle = `rgba(${Math.random() > 0.5 ? "90,60,35" : "220,180,140"},0.25)`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      ctx.fillStyle = "#FBF8F1";
      roundRect(ctx, 300, 26, 424, 74, 8);
      ctx.fill();
      ctx.fillStyle = PAL.emerald;
      ctx.font = '600 44px "Noto Serif", Georgia, serif';
      ctx.textAlign = "center";
      ctx.fillText("Ақпарат тақтасы", w / 2, 78);
      const cards = [
        ["Сабақ кестесі", "1. Ана тілі · 2. Математика\n3. Дүниетану · 4. Дене шынықтыру", -0.03],
        ["Мектеп жаңалықтары", "Жұма күні — «Кітап апталығы».\nБарлық сыныптар қатысады.", 0.025],
        ["Үздік оқушылар", "Әлия, Нұрлан, Аружан —\nматематика олимпиадасы", 0.02],
        ["Ата-аналарға", "Ата-аналар жиналысы:\nсейсенбі, 18:00", -0.02],
      ] as const;
      cards.forEach(([t, b, rot], i) => {
        const x = 50 + (i % 2) * 480;
        const y = 140 + Math.floor(i / 2) * 240;
        ctx.save();
        ctx.translate(x + 215, y + 100);
        ctx.rotate(rot);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(-209, -94, 430, 200);
        ctx.fillStyle = i % 2 ? "#FFFDF6" : "#FFFFFF";
        ctx.fillRect(-215, -100, 430, 200);
        ctx.fillStyle = i === 2 ? PAL.wine : PAL.emerald;
        ctx.fillRect(-215, -100, 430, 10);
        ctx.textAlign = "left";
        ctx.font = '600 32px "Noto Sans", Arial';
        ctx.fillText(t, -190, -40);
        ctx.fillStyle = "#333";
        ctx.font = '400 26px "Noto Sans", Arial';
        b.split("\\n").join("\n").split("\n").forEach((line, j) => ctx.fillText(line, -190, 10 + j * 38));
        ctx.fillStyle = ["#C0392B", "#2E86C1", "#27AE60", "#D4AC0D"][i];
        ctx.beginPath();
        ctx.arc(0, -86, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    });
    const info = new THREE.Mesh(k.track(new THREE.PlaneGeometry(2.5, 1.56)), k.track(new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.85 })));
    info.rotation.y = Math.PI / 2;
    info.position.set(-2.165, 1.55, -9.2);
    g.add(info);
    const ib = k.rbox(0.035, 1.66, 2.6, 0.006, M.oak, -2.185, 1.55, -9.2);
    g.add(ib);
    this.item({ targets: [info], label: () => "Ақпарат тақтасы", range: 3, onSelect: () => this.env.info("Ақпарат тақтасы: бүгін 2-сабақ — математика. 1 «А» сыныбы — дәліздің сол жағындағы бірінші есік.") });

    // children's drawings between the classroom door and the board
    const drawings: ((ctx: CanvasRenderingContext2D, w: number, h: number) => void)[] = [
      (ctx, w, h) => {
        ctx.fillStyle = "#FFFDF7";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#F4C542";
        ctx.beginPath();
        ctx.arc(w * 0.78, h * 0.22, 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#7DB46C";
        ctx.fillRect(0, h * 0.72, w, h * 0.28);
        ctx.fillStyle = "#C0563F";
        ctx.fillRect(w * 0.22, h * 0.44, w * 0.36, h * 0.3);
        ctx.fillStyle = "#7A2E3A";
        ctx.beginPath();
        ctx.moveTo(w * 0.18, h * 0.46);
        ctx.lineTo(w * 0.4, h * 0.28);
        ctx.lineTo(w * 0.62, h * 0.46);
        ctx.fill();
      },
      (ctx, w, h) => {
        ctx.fillStyle = "#FFFDF7";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#2E86C1";
        ctx.lineWidth = 6;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(w / 2, h * 0.9, 60 + i * 26, Math.PI, 0);
          ctx.strokeStyle = ["#C0392B", "#E67E22", "#F1C40F", "#27AE60", "#2E86C1"][i];
          ctx.stroke();
        }
        ctx.fillStyle = "#333";
        ctx.font = '600 30px "Noto Sans", Arial';
        ctx.fillText("Аружан, 2 «А»", 20, 40);
      },
      (ctx, w, h) => {
        ctx.fillStyle = "#FFFDF7";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#5B8C3A";
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.38, 90, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#7A5230";
        ctx.fillRect(w / 2 - 14, h * 0.5, 28, h * 0.4);
        ctx.fillStyle = "#C0392B";
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.arc(w / 2 - 60 + (i % 3) * 55, h * 0.3 + Math.floor(i / 3) * 60, 11, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    ];
    drawings.forEach((d, i) => {
      const p = framedPoster(k, M, 0.5, 0.38, d, M.whiteLam);
      this.place(g, p, -2.2, 1.55 + (i % 2) * 0.12, -4.6 - i * 0.85, Math.PI / 2);
    });

    // benches, plants, water cooler, fire extinguisher, clock, exit sign
    for (const z of [-11.5, -19.5]) {
      this.place(g, bench(k, M, 1.6), -1.95, 0, z, Math.PI / 2);
      g.add(k.contact(0.8, 1.9, -1.95, z, 0.003));
      this.blockers.push({ x0: -2.2, x1: -1.5, z0: z - 0.9, z1: z + 0.9 });
    }
    for (const z of [-27.6, -1.2]) {
      const p = this.prop("plant", new THREE.Vector3(0.6, 1.25, 0.6), () => plant(k, M, 1.25, "#D9D3C7"));
      this.place(g, p, -1.85, 0, z);
      g.add(k.contact(0.7, 0.7, -1.85, z, 0.003));
      this.blockers.push({ x0: -2.2, x1: -1.5, z0: z - 0.35, z1: z + 0.35 });
    }
    const cooler = new THREE.Group();
    cooler.add(k.rbox(0.32, 1.0, 0.32, 0.03, M.whiteLam, 0, 0.5, 0));
    cooler.add(k.rbox(0.12, 0.08, 0.06, 0.01, M.black, 0, 0.82, 0.17));
    cooler.add(k.cyl(0.13, 0.13, 0.4, k.pbr({ color: "#9CC7DE", rough: 0.05, transparent: true, opacity: 0.55, env: 1.4 }), 0, 1.22, 0, 24));
    this.place(g, cooler, 1.95, 0, -2.3, -Math.PI / 2);
    g.add(k.contact(0.55, 0.55, 1.95, -2.3, 0.003));
    this.blockers.push({ x0: 1.7, x1: 2.3, z0: -2.6, z1: -2.0 });
    const ext = new THREE.Group();
    ext.add(k.rbox(0.3, 0.6, 0.18, 0.01, k.pbr({ color: "#B3261E", rough: 0.4 }), 0, 1.0, 0.09));
    ext.add(k.box(0.24, 0.46, 0.005, M.glass, 0, 1.0, 0.182));
    ext.add(k.cyl(0.07, 0.07, 0.4, k.pbr({ color: "#C62828", rough: 0.3, metal: 0.3 }), 0, 0.98, 0.09, 16));
    this.place(g, ext, -2.2, 0, -13.2, Math.PI / 2);
    const clock = wallClock(k, M);
    this.place(g, clock.group, 2.2, 2.55, -10.2, -Math.PI / 2);
    clock.dynamic.forEach((d) => this.keep.add(d));
    this.clocks.push(clock.update);
    const exit = k.sign("ШЫҒУ  ⟶", 0.42, 0.16, { bg: "#1E8E4A", fg: "#FFFFFF", glow: true, px: 128 });
    exit.position.set(1.0, 2.85, -0.31);
    exit.rotation.y = Math.PI;
    g.add(exit);

    // pupils: two walking up and down, two talking by the lockers
    const w1 = this.addStudent(1, new THREE.Vector3(0.9, 0, -2), g);
    this.walkers.push({ student: w1, path: [new THREE.Vector3(0.9, 0, -2), new THREE.Vector3(0.9, 0, -27)], i: 1, speed: 0.85, pause: 0 });
    const w2 = this.addStudent(4, new THREE.Vector3(-0.7, 0, -26), g);
    this.walkers.push({ student: w2, path: [new THREE.Vector3(-0.7, 0, -26), new THREE.Vector3(-0.7, 0, -4.5)], i: 1, speed: 0.7, pause: 1.5 });
    const t1 = this.addStudent(3, new THREE.Vector3(1.0, 0, -18.3), g);
    const t2 = this.addStudent(2, new THREE.Vector3(0.1, 0, -18.9), g);
    t1.root.lookAt(t2.root.position);
    t2.root.lookAt(t1.root.position);
    t1.setLower("Stand");
    t1.setUpper("Talking");
    t2.setLower("Stand");
    t2.setUpper("Idle");
    this.blockers.push({ x0: -0.3, x1: 1.4, z0: -19.4, z1: -17.8 });
    for (const s of [t1, t2]) this.studentInteract(s, () => `${s.look.name} үзілісте сөйлесіп тұр.`);
    this.env.audio.loop("murmur", t1.root, 0.55, 2.5);
    this.env.audio.loop("steps", w1.root, 0.3, 1.5);
    this.env.audio.loop("steps", w2.root, 0.3, 1.5, 0.3);
    this.env.audio.loop("murmur", w2.root, 0.3, 2, 3.1);
    this.bake(g);
  }

  /** Corridor wall (side -1 = west, +1 = east) with 1.1 m door openings at the given z centres. */
  private wallX(g: THREE.Group, side: number, doorZ: number[], H: number) {
    const k = this.kit;
    const M = this.M;
    const face = 2.2 * side;
    const xa = side < 0 ? -2.32 : 2.2;
    const xb = side < 0 ? -2.2 : 2.32;
    const plaster = k.pbr({ tex: "plaster", color: "#F1ECE2" });
    const wains = k.pbr({ tex: "panel", color: "#E6D2B5" });
    const skirt = k.pbr({ color: "#3A3D3F", rough: 0.5 });
    const cuts = [...doorZ].sort((a, b) => b - a);
    let z = -0.3;
    const segs: [number, number][] = [];
    for (const dz of cuts) {
      segs.push([dz + 0.55, z]);
      z = dz - 0.55;
    }
    segs.push([-30, z]);
    const inner = side < 0 ? xb : xa; // corridor-side surface
    const d = -side; // direction into the corridor
    for (const [z0, z1] of segs) {
      if (z1 - z0 < 0.01) continue;
      g.add(this.solid(k.slab(xa, 0, z0, xb, H, z1, plaster)));
      // wainscot panelling with oak cap and dark skirting
      g.add(k.slab(Math.min(inner, inner + d * 0.016), 0.1, z0, Math.max(inner, inner + d * 0.016), 1.1, z1, wains));
      g.add(k.rbox(0.04, 0.035, z1 - z0, 0.008, M.oak, inner + d * 0.02, 1.115, (z0 + z1) / 2));
      g.add(k.slab(Math.min(inner, inner + d * 0.02), 0, z0, Math.max(inner, inner + d * 0.02), 0.1, z1, skirt));
    }
    for (const dz of cuts) g.add(this.solid(k.slab(xa, 2.15, dz - 0.55, xb, H, dz + 0.55, plaster)));
    void face;
  }

  /** Door in a corridor wall; side -1 = west wall (opens into the classroom). */
  private makeDoor(g: THREE.Group, side: number, z: number, label: string, no: string, locked: boolean) {
    const k = this.kit;
    const M = this.M;
    const x = side * 2.26;
    const pivot = new THREE.Group();
    pivot.position.set(x, 0, z + 0.5);
    const leaf = doorLeaf(k, M, { width: 1.0, height: 2.12, leafMat: k.pbr({ tex: "veneer", color: "#D8C3A5" }), glass: M.frosted, handleSide: 1, vision: "strip" });
    leaf.rotation.y = Math.PI / 2;
    leaf.updateMatrix();
    bakeStatic(leaf, new Set(), new Map(), k);
    pivot.add(leaf);
    g.add(pivot);
    // frames on both faces
    for (const s of [-1, 1]) {
      const f = doorFrame(k, M, 1.1, 2.15, M.whiteLam);
      f.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
      f.position.set(side * 2.26 + s * 0.06, 0, z);
      if (s * side < 0 || !locked) g.add(f);
    }
    // rooms behind locked doors are not modelled: close the opening behind the leaf
    if (locked) g.add(k.slab(side < 0 ? -2.55 : 2.34, 0, z - 0.62, side < 0 ? -2.34 : 2.55, 2.2, z + 0.62, k.pbr({ color: "#5E5A52", rough: 0.9 })));
    // room sign: number + name
    const plaque = k.sign(`${no}   ${label}`, 0.62, 0.16, { bg: "#F7F4EE", fg: PAL.emerald, px: 128, border: PAL.gold });
    plaque.rotation.y = -side * Math.PI / 2;
    plaque.position.set(x - side * 0.075, 1.62, z - 0.95);
    g.add(plaque);
    const door = new Door(
      [{ pivot, angle: side < 0 ? 1.45 : -1.45 }],
      locked ? null : { x0: -2.75, x1: -1.6, z0: -3.4, z1: -2.6 },
      label,
      locked,
      new THREE.Vector3(x, 1.2, z),
      locked ? null : [new THREE.Vector3(-1.2, 0, z), new THREE.Vector3(-3.7, 0, z)],
    );
    this.doors.push(door);
    this.item({
      targets: [pivot],
      label: () => (locked ? `${label} · жабық` : door.open ? "Есікті жабу" : `${label} · есікті ашу`),
      range: 2.6,
      onSelect: () => {
        if (locked) {
          this.env.info(`«${label}» бұл нұсқада жабық. Келесі кезеңде қосылады. Қазір 1 «А» сыныбына кіріңіз.`);
          this.env.audio.play("soft", door.anchor, 0.6, this.root);
          return;
        }
        door.toggle();
        this.env.audio.play("door", door.anchor, 0.9, this.root);
        if (door.open) {
          this.ensureClassroom();
          this.env.onDoorOpened(door);
        }
      },
    });
    return door;
  }

  // ── Classroom ─────────────────────────────────────────────────────────
  ensureClassroom() {
    if (this.built.classroom) return;
    this.ensureCorridor();
    this.built.classroom = true;
    const k = this.kit;
    const M = this.M;
    const g = this.groups.classroom;
    const H = 3.2;
    const X0 = -11.6;
    const X1 = -2.32;
    const Z0 = -11;
    const Z1 = -0.3;
    const plaster = k.pbr({ tex: "plaster", color: "#F3EFE6" });
    g.add(this.floor(k.slab(X0, -0.02, Z0, X1, 0.0, Z1, k.pbr({ tex: "parquet" }))));
    g.add(this.solid(k.slab(X0, H, Z0, X1, H + 0.12, Z1, k.pbr({ tex: "ceiling" }))));
    g.add(this.solid(k.slab(X0, 0, Z0 - 0.12, X1, H, Z0, k.pbr({ tex: "plaster", color: "#E9E4D6" }))));
    g.add(this.solid(k.slab(X0, 0, Z1 - 0.012, X1, H, Z1, plaster)));
    for (const x of [-9.6, -7.0, -4.4]) for (const z of [-8.2, -3.8]) this.place(g, ledPanel(k, M, 0.6, 1.2), x, H, z, Math.PI / 2);
    // AO along all wall bases and ceiling edges
    g.add(k.aoStrip(X0, Z0, X1, Z0, 0, 1, 0, 0.3), k.aoStrip(X0, Z1 - 0.012, X1, Z1 - 0.012, 0, -1, 0, 0.3));
    g.add(k.aoStrip(X0, Z0, X0, Z1, 1, 0, 0, 0.3), k.aoStrip(X1, Z0, X1, Z1, -1, 0, 0, 0.3));
    g.add(k.aoStrip(X0, Z0, X1, Z0, 0, 1, H, 0.25, true), k.aoStrip(X0, Z0, X0, Z1, 1, 0, H, 0.25, true), k.aoStrip(X1, Z0, X1, Z1, -1, 0, H, 0.25, true), k.aoStrip(X0, Z1 - 0.012, X1, Z1 - 0.012, 0, -1, H, 0.25, true));
    // skirting
    const skirt = k.pbr({ tex: "veneer", color: "#B9A07F" });
    g.add(k.slab(X0, 0, Z0, X1, 0.08, Z0 + 0.015, skirt), k.slab(X0, 0, Z1 - 0.027, X1, 0.08, Z1 - 0.012, skirt));
    g.add(k.slab(X1 - 0.015, 0, Z0, X1, 0.08, -3.55, skirt), k.slab(X1 - 0.015, 0, -2.45, X1, 0.08, Z1, skirt));
    // ornament frieze along the front wall
    const frieze = k.canvasTexture(1024, 40, (ctx, w, h) => drawOrnamentStrip(ctx, w, h, PAL.gold, null));
    frieze.wrapS = THREE.RepeatWrapping;
    frieze.repeat.set(2, 1);
    const fz = new THREE.Mesh(k.track(new THREE.PlaneGeometry(9.2, 0.18)), k.track(new THREE.MeshStandardMaterial({ map: frieze, transparent: true, roughness: 0.5 })));
    fz.position.set((X0 + X1) / 2, 2.95, Z0 + 0.005);
    g.add(fz);

    // windows (interior side): stone sills, radiators, roller blinds, plants
    [-8.8, -5.4, -2.0].forEach((z, i) => {
      g.add(k.rbox(0.28, 0.035, 2.5, 0.008, M.stone, X0 + 0.12, 0.9, z));
      this.place(g, radiator(k, M, 1.6), X0 + 0.07, 0, z, Math.PI / 2);
      this.place(g, rollerBlind(k, 2.4, [0.55, 0.35, 0.7][i]), X0 + 0.12, 2.58, z, Math.PI / 2);
      for (const dz of [-0.75, 0.7]) {
        const p = plant(k, M, 0.45, i % 2 ? "#C7D1C6" : "#E9E4DA");
        this.place(g, p, X0 + 0.15, 0.92, z + dz);
      }
    });
    this.item({
      targets: [this.hitbox(g, this.place(g, new THREE.Group(), X0 + 0.05, 0.9, -5.4)).translateY(0)],
      label: () => "Терезе",
      range: 2.4,
      onSelect: () => this.env.info("Терезе: таңғы күн сыныпты жарықтандырып тұр. Жалюзиді түсіріп, тақтадағы шағылысты азайтуға болады."),
    });
    // (the window hitbox above is replaced by a proper one below)
    this.interactables.pop();
    const winHit = new THREE.Mesh(k.track(new THREE.BoxGeometry(0.1, 1.7, 8.6)), this.hitMat());
    winHit.position.set(X0 + 0.04, 1.75, -5.4);
    g.add(winHit);
    this.item({ targets: [winHit], label: () => "Терезе", range: 2.6, onSelect: () => this.env.info("Терезе: таңғы күн сыныпты жарықтандырып тұр. Таза ауа мен жарық — сабаққа зейін қоюға көмектеседі.") });

    // smart board + whiteboards + alphabet strip
    this.boardTex = k.canvasTexture(1280, 720, (ctx, w, h) => this.drawBoard(ctx, w, h));
    const board = smartBoard(k, M, this.boardTex);
    this.place(g, board.group, -7.3, 0, Z0);
    this.keep.add(board.screen);
    const abc = k.canvasTexture(2048, 96, (ctx, w, h) => {
      ctx.fillStyle = "#FBF8F1";
      ctx.fillRect(0, 0, w, h);
      const letters = "А Ә Б В Г Ғ Д Е Ё Ж З И Й К Қ Л М Н Ң О Ө П Р С Т У Ұ Ү Ф Х Һ Ц Ч Ш Щ Ъ Ы І Ь Э Ю Я".split(" ");
      ctx.font = '600 56px "Noto Sans", Arial';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      letters.forEach((l, i) => {
        ctx.fillStyle = "ӘҒҚҢӨҰҮҺІ".includes(l) ? PAL.wine : PAL.emerald;
        ctx.fillText(l, 30 + (i * (w - 60)) / (letters.length - 1), h / 2 + 3);
      });
    });
    const abcMesh = new THREE.Mesh(k.track(new THREE.PlaneGeometry(4.6, 0.22)), k.track(new THREE.MeshStandardMaterial({ map: abc, roughness: 0.6 })));
    abcMesh.position.set(-7.3, 2.5, Z0 + 0.01);
    g.add(abcMesh);
    // board control buttons on the console under the screen
    const btn = (labelText: string, dx: number, act: () => void, title: string) => {
      const b = k.sign(labelText, 0.26, 0.1, { bg: PAL.emerald, fg: "#F2EDE2", px: 128, glow: true });
      b.position.set(-7.3 + dx, board.controlY + 0.032, Z0 + 0.1);
      b.rotation.x = -1.0;
      g.add(b);
      this.item({ targets: [b], label: () => title, range: 3, onSelect: act });
    };
    btn("◀", -0.32, () => this.setSlide(this.slide - 1), "Алдыңғы слайд");
    btn("ҚОСУ", 0, () => this.toggleBoard(), "Тақтаны қосу / өшіру");
    btn("▶", 0.32, () => this.setSlide(this.slide + 1), "Келесі слайд");
    this.item({
      targets: [board.screen],
      label: () => (this.boardOn ? "Тақта · келесі слайд" : "Интерактивті тақтаны қосу"),
      range: 4.5,
      onSelect: () => (this.boardOn ? this.setSlide(this.slide + 1) : this.toggleBoard()),
    });
    this.blockers.push({ x0: -9.6, x1: -5.0, z0: -11, z1: -10.7 });

    // teacher's desk, office chair, monitor, globe, journal, stationery
    const td = this.prop("teacherDesk", new THREE.Vector3(1.5, 0.76, 0.75), () => teacherDesk(k, M).group);
    this.place(g, td, -3.9, 0, -9.0);
    g.add(k.contact(1.9, 1.1, -3.9, -9.0, 0.003));
    const chair = this.prop("teacherChair", new THREE.Vector3(0.6, 1.1, 0.6), () => officeChair(k, M));
    this.place(g, chair, -3.75, 0, -9.85, 0.25);
    g.add(k.contact(0.8, 0.8, -3.75, -9.85, 0.003));
    const mon = monitor(k, M, appScreen(k, "Электронды журнал · 1 «А»", PAL.emerald));
    this.place(g, mon.group, -3.5, 0.75, -9.12, Math.PI);
    const journal = k.rbox(0.32, 0.025, 0.24, 0.004, k.pbr({ color: PAL.wine, rough: 0.6 }), -4.0, 0.765, -8.82);
    g.add(journal);
    for (let i = 0; i < 3; i++) g.add(k.rbox(0.26, 0.022, 0.2, 0.003, k.pbr({ color: ["#2D4157", "#1F4A3F", "#B88A4A"][i], rough: 0.7 }), -4.5, 0.762 + i * 0.023, -9.2));
    g.add(k.cyl(0.035, 0.03, 0.1, k.pbr({ color: "#ECE7DD", rough: 0.3 }), -4.25, 0.8, -9.25, 16));
    for (let i = 0; i < 3; i++) g.add(k.cyl(0.004, 0.004, 0.14, k.pbr({ color: ["#2D4157", "#7A2E3A", "#1F4A3F"][i], rough: 0.4 }), -4.25 + (i - 1) * 0.01, 0.87, -9.25, 6));
    const globe = new THREE.Group();
    globe.position.set(-4.5, 0.75, -8.82);
    globe.add(k.cyl(0.07, 0.08, 0.02, M.darkAlu, 0, 0.01, 0, 20));
    globe.add(k.cyl(0.008, 0.008, 0.12, M.chrome, 0, 0.08, 0, 8));
    const sphere = new THREE.Group();
    sphere.position.y = 0.3;
    sphere.rotation.z = 0.41;
    const globeTex = k.canvasTexture(512, 256, (ctx, w, h) => {
      ctx.fillStyle = "#3D7EB0";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#8DB36A";
      const blobs = [[120, 80, 70, 50], [150, 170, 40, 60], [270, 70, 60, 40], [330, 100, 110, 60], [300, 170, 50, 50], [440, 190, 40, 25], [380, 60, 60, 30]];
      for (const [x, y, rx, ry] of blobs) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#EEF3F6";
      ctx.fillRect(0, 0, w, 14);
      ctx.fillRect(0, h - 18, w, 18);
    });
    const ball = new THREE.Mesh(k.track(new THREE.SphereGeometry(0.15, 32, 20)), k.track(new THREE.MeshStandardMaterial({ map: globeTex, roughness: 0.35 })));
    ball.castShadow = true;
    sphere.add(ball);
    sphere.add(new THREE.Mesh(k.track(new THREE.TorusGeometry(0.165, 0.005, 6, 40, Math.PI * 1.2)), M.chrome));
    globe.add(sphere);
    g.add(globe);
    this.globe = sphere;
    this.keep.add(globe);
    this.item({ targets: [ball], label: () => "Глобус", range: 2.6, onSelect: () => { this.globeSpin = 6; this.env.info("Глобус: Қазақстанды тауып көрсетіңіз — дүниетану сабағына пайдалы құрал."); } });
    this.item({ targets: [journal], label: () => "Сынып журналы", range: 2.6, onSelect: () => this.env.info("Сынып журналы: бүгін 10 оқушы қатысып отыр. Сабақ жоспары: көбейтудің мағынасы, ауыстырымдылық қасиеті, рефлексия.") });
    this.blockers.push({ x0: -4.8, x1: -3.0, z0: -10.4, z1: -8.5 });

    // tall storage cabinet (front-left corner)
    const cab = new THREE.Group();
    cab.add(k.rbox(0.9, 2.0, 0.5, 0.006, M.whiteLam, 0, 1.0, 0));
    for (const sx of [-1, 1]) {
      cab.add(k.rbox(0.44, 1.96, 0.02, 0.004, M.oak, sx * 0.225, 1.0, 0.255));
      cab.add(k.rbox(0.015, 0.22, 0.025, 0.006, M.chrome, sx * 0.04, 1.05, 0.28));
    }
    this.place(g, cab, -11.05, 0, -10.45);
    g.add(k.contact(1.1, 0.7, -11.05, -10.45, 0.003));
    this.blockers.push({ x0: -11.6, x1: -10.5, z0: -11, z1: -10.1 });

    // wall clock (back wall, facing the teacher), posters, coat hooks
    const clock = wallClock(k, M);
    this.place(g, clock.group, -6.2, 2.45, Z1 - 0.012, Math.PI);
    clock.dynamic.forEach((d) => this.keep.add(d));
    this.clocks.push(clock.update);
    const poster = (title: string, lines: string[], accent: string) => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      ctx.fillStyle = "#FFFDF8";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, w, h * 0.17);
      ctx.fillStyle = "#F2EDE2";
      ctx.font = `600 ${Math.round(w * 0.085)}px "Noto Serif", Georgia`;
      ctx.textAlign = "center";
      ctx.fillText(title, w / 2, h * 0.115);
      ctx.fillStyle = "#292B29";
      ctx.font = `500 ${Math.round(w * 0.065)}px "Noto Sans", Arial`;
      lines.forEach((l, i) => ctx.fillText(l, w / 2, h * 0.28 + i * h * 0.1));
    };
    this.place(g, framedPoster(k, M, 0.7, 0.9, poster("Көбейту кестесі", ["2 × 2 = 4", "2 × 3 = 6", "3 × 3 = 9", "3 × 4 = 12", "4 × 4 = 16", "5 × 5 = 25", "…"], PAL.emerald)), X1, 1.7, -9.6, -Math.PI / 2);
    this.place(g, framedPoster(k, M, 0.7, 0.9, poster("Сынып ережесі", ["Бір-бірімізді", "тыңдаймыз", "Қол көтеріп", "сөйлейміз", "Қателесуден", "қорықпаймыз"], PAL.wine)), X1, 1.7, -8.5, -Math.PI / 2);
    const hooks = new THREE.Group();
    hooks.add(k.rbox(3.2, 0.12, 0.025, 0.006, M.oak, 0, 0, 0.0125));
    const coatColors = ["#2D4157", "#7A2E3A", "#3E5E52", "#B88A4A", "#4B3F63", "#2D4157"];
    for (let i = 0; i < 8; i++) {
      const hx = -1.4 + i * 0.4;
      hooks.add(k.tube(new THREE.Vector3(hx, 0, 0.02), new THREE.Vector3(hx, 0.04, 0.08), 0.006, M.chrome, 6));
      if (i % 2 === 0 || i === 5) {
        const coat = k.rbox(0.34, 0.6, 0.08, 0.04, k.pbr({ tex: "fabric", color: coatColors[i % coatColors.length], rough: 1 }), hx, -0.3, 0.07, 3);
        hooks.add(coat);
      }
    }
    this.place(g, hooks, X1 - 0.002, 1.42, -6.6, -Math.PI / 2);
    this.blockers.push({ x0: -2.75, x1: -2.3, z0: -8.3, z1: -4.9 });

    // bookshelves on the back wall + reading corner
    const shelfA = this.prop("bookshelf", new THREE.Vector3(2.2, 1.5, 0.36), () => bookshelf(k, M, 2.2, 1.5, 3));
    this.place(g, shelfA, -10.2, 0, Z1 - 0.2, Math.PI);
    const shelfB = this.prop("bookshelf", new THREE.Vector3(2.2, 1.5, 0.36), () => bookshelf(k, M, 2.2, 1.5, 7));
    this.place(g, shelfB, -7.85, 0, Z1 - 0.2, Math.PI);
    g.add(k.contact(4.8, 0.6, -9.0, Z1 - 0.25, 0.003));
    const shelfHit = this.hitbox(g, shelfA);
    this.item({ targets: [shelfHit, this.hitbox(g, shelfB)], label: () => "Кітап сөресі", range: 2.6, onSelect: () => this.env.info("Кітап сөресі: «Әліппе», «Ана тілі», «Математика», «Дүниетану» оқулықтары және ертегілер жинағы.") });
    this.blockers.push({ x0: -11.4, x1: -6.7, z0: -0.75, z1: -0.3 });
    // children's art above the shelves
    ["#F4C542", "#7DB46C", "#2E86C1", "#C0563F"].forEach((c, i) => {
      const p = framedPoster(k, M, 0.42, 0.32, (ctx, w, h) => {
        ctx.fillStyle = "#FFFDF7";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(w * (0.3 + i * 0.1), h * 0.45, h * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#7DB46C";
        ctx.fillRect(0, h * 0.78, w, h * 0.22);
      }, M.whiteLam);
      this.place(g, p, -10.8 + i * 1.1, 2.0, Z1 - 0.012, Math.PI);
    });

    // computer corner (back right)
    const ct = new THREE.Group();
    ct.add(k.rbox(2.0, 0.03, 0.62, 0.006, M.laminate, 0, 0.72, 0));
    for (const sx of [-1, 1]) ct.add(k.rbox(0.03, 0.7, 0.58, 0.006, M.whiteLam, sx * 0.97, 0.36, 0));
    this.place(g, ct, -4.35, 0, -0.65, Math.PI);
    g.add(k.contact(2.3, 0.9, -4.35, -0.7, 0.003));
    for (const [i, dx] of [[0, -0.5], [1, 0.5]] as const) {
      const pc = this.prop("computer", new THREE.Vector3(0.55, 0.47, 0.35), () => monitor(k, M, appScreen(k, i ? "Логикалық ойындар" : "Математика тренажёры", i ? PAL.wine : PAL.emerald), { allInOne: true }).group);
      this.place(g, pc, -4.35 + dx, 0.735, -0.72, Math.PI);
      const ch = this.prop("studentChair", new THREE.Vector3(0.4, 0.68, 0.45), () => studentChair(k, M, CHAIR_COLORS[3 - i]));
      this.place(g, ch, -4.35 + dx, 0, -1.35, Math.PI + (i ? -0.2 : 0.15));
    }
    const pcHit = new THREE.Mesh(k.track(new THREE.BoxGeometry(2.0, 0.5, 0.4)), this.hitMat());
    pcHit.position.set(-4.35, 1.0, -0.72);
    g.add(pcHit);
    this.item({ targets: [pcHit], label: () => "Компьютер бұрышы", range: 2.6, onSelect: () => this.env.info("Компьютер бұрышы: оқушылар сабақта математикалық тренажёр мен логикалық ойындарды кезекпен орындайды.") });
    this.blockers.push({ x0: -5.45, x1: -3.25, z0: -1.65, z1: -0.3 });

    // pupil desks (3 columns × 3 rows), chairs, bags, notebooks
    const cols = [-9.6, -7.3, -5.0];
    const rows = [-7.6, -5.5, -3.4];
    const seats: { x: number; z: number; desk: number }[] = [];
    let di = 0;
    for (const x of cols) {
      for (const z of rows) {
        const desk = this.prop("studentDesk", new THREE.Vector3(1.2, 0.62, 0.5), () => studentDesk(k, M));
        this.place(g, desk, x, 0, z);
        g.add(k.contact(1.5, 0.8, x, z, 0.003));
        for (const dx of [-0.3, 0.3]) {
          const seat = { x: x + dx, z: z + 0.4, desk: di };
          seats.push(seat);
          const ch = this.prop("studentChair", new THREE.Vector3(0.4, 0.68, 0.45), () => studentChair(k, M, CHAIR_COLORS[(di + (dx > 0 ? 1 : 0)) % CHAIR_COLORS.length]));
          this.place(g, ch, seat.x, 0, seat.z, Math.PI);
          g.add(k.contact(0.55, 0.55, seat.x, seat.z, 0.004));
        }
        this.blockers.push({ x0: x - 0.64, x1: x + 0.64, z0: z - 0.28, z1: z + 0.72 });
        di++;
      }
    }
    // seated pupils: Әлия sits in the left column, middle row (inner seat)
    const plan: { look: number; seat: number }[] = [
      { look: 0, seat: 3 }, // Әлия: desk 1 (col 0, row 1), right seat
      { look: 1, seat: 2 },
      { look: 2, seat: 0 },
      { look: 9, seat: 5 },
      { look: 3, seat: 7 },
      { look: 4, seat: 8 },
      { look: 5, seat: 10 },
      { look: 8, seat: 12 },
      { look: 6, seat: 15 },
      { look: 7, seat: 17 },
    ];
    const upper: ("Writing" | "LookingAround" | "Idle" | "Talking")[] = ["Idle", "Writing", "LookingAround", "Writing", "Talking", "Idle", "Writing", "LookingAround", "Writing", "Idle"];
    const taken = new Set(plan.map((p) => p.seat));
    const nb = notebookTexture(k, ["2 × 5 = 10", "4 × 2 = 8", "3 + 3 + 3 = 9"]);
    const nbMat = k.track(new THREE.MeshStandardMaterial({ map: nb, roughness: 0.85 }));
    plan.forEach(({ look, seat }, i) => {
      const st = seats[seat];
      const s = this.addStudent(look, new THREE.Vector3(st.x, 0, st.z), g);
      s.root.rotation.y = Math.PI;
      s.setLower("Sitting", 0);
      s.setUpper(upper[i], 0);
      this.seated.push(s);
      if (i === 0) this.alia = s;
      else {
        this.studentInteract(s, () => `${s.look.name}: «Сәлеметсіз бе, апай!»`);
        // notebook + pencil case on the desk
        const n = new THREE.Mesh(k.track(new THREE.PlaneGeometry(0.21, 0.28)), nbMat);
        n.rotation.set(-Math.PI / 2, 0, (i % 3) * 0.08 - 0.08);
        n.position.set(st.x, 0.6015, st.z - 0.55);
        g.add(n);
        g.add(k.rbox(0.2, 0.035, 0.06, 0.015, k.pbr({ tex: "fabric", color: BAG_COLORS[i % BAG_COLORS.length], rough: 1 }), st.x + 0.17, 0.617, st.z - 0.63));
      }
      const bag = backpack(k, BAG_COLORS[i % BAG_COLORS.length]);
      this.place(g, bag, st.x + (seat % 2 ? 0.32 : -0.32), 0, st.z - 0.1, Math.PI + (i % 2 ? 0.3 : -0.3));
    });
    // a few bags on empty chairs, textbooks on empty desks
    seats.forEach((st, si) => {
      if (taken.has(si) || si % 3 !== 1) return;
      const bag = backpack(k, BAG_COLORS[si % BAG_COLORS.length]);
      bag.rotation.x = -0.15;
      this.place(g, bag, st.x, 0.36, st.z + 0.05, Math.PI);
    });
    // notebook of Әлия with the mistake
    const ali = seats[plan[0].seat];
    const nbA = new THREE.Mesh(k.track(new THREE.PlaneGeometry(0.21, 0.28)), k.track(new THREE.MeshStandardMaterial({ map: notebookTexture(k, ["3 × 4 = 7 ?", "2 × 5 = 10", ""]), roughness: 0.85 })));
    nbA.rotation.x = -Math.PI / 2;
    nbA.position.set(ali.x + 0.02, 0.602, ali.z - 0.53);
    g.add(nbA);
    g.add(k.cyl(0.004, 0.004, 0.15, k.pbr({ color: "#F2C14E", rough: 0.5 }), ali.x + 0.14, 0.606, ali.z - 0.53, 6).rotateZ(Math.PI / 2).rotateY(0.4));
    this.item({ targets: [nbA], label: () => "Әлияның дәптері", range: 2.4, onSelect: () => this.env.info("Әлияның дәптері: «3 × 4 = 7 ?» деп жазылған. Оқушы көбейтудің орнына қосып қойған сияқты.") });

    // the talk button above Әлия (billboard, visible while she raises her hand)
    const talkTex = k.canvasTexture(512, 160, (ctx, w, h) => {
      ctx.fillStyle = PAL.wine;
      roundRect(ctx, 6, 6, w - 12, h - 34, 50);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w / 2 - 22, h - 30);
      ctx.lineTo(w / 2, h - 4);
      ctx.lineTo(w / 2 + 22, h - 30);
      ctx.fill();
      ctx.strokeStyle = "#E1CEA4";
      ctx.lineWidth = 5;
      roundRect(ctx, 6, 6, w - 12, h - 34, 50);
      ctx.stroke();
      ctx.fillStyle = "#F2EDE2";
      ctx.font = '600 54px "Noto Sans", Arial';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Сөйлесу", w / 2, (h - 28) / 2 + 4);
    });
    this.talkButton = new THREE.Mesh(k.track(new THREE.PlaneGeometry(0.62, 0.2)), k.track(new THREE.MeshBasicMaterial({ map: talkTex, transparent: true, depthTest: false, toneMapped: false })));
    this.talkButton.renderOrder = 10;
    this.talkButton.visible = false;
    g.add(this.talkButton);
    this.item({
      targets: [this.talkButton],
      label: () => "Әлиямен сөйлесу",
      range: 2.4,
      enabled: () => !!this.talkButton?.visible,
      onSelect: () => this.env.onTalk(),
    });
    if (this.alia) {
      const alia = this.alia;
      this.item({
        targets: [alia.hitbox],
        label: () => (this.talkButton?.visible ? "Әлия қолын көтеріп отыр" : "Әлия"),
        range: 2.4,
        onSelect: () => (this.talkButton?.visible ? this.env.onTalk() : this.env.info("Әлия: «Апай, мен есеп шығарып отырмын.»")),
      });
    }
    this.env.audio.loop("murmur", this.seated[4].root, 0.22, 2, 1.7);
    this.bake(g);
  }

  private studentInteract(s: Student, text: () => string) {
    this.item({
      targets: [s.hitbox],
      label: () => s.look.name,
      range: 2.4,
      onSelect: () => {
        const prev = s.upperName;
        s.setUpper("Talking");
        this.env.info(text());
        window.setTimeout(() => prev && s.upperName === "Talking" && s.setUpper(prev), 2600);
      },
    });
  }

  private addStudent(lookIndex: number, at: THREE.Vector3, parent: THREE.Group) {
    const look = STUDENT_LOOKS[lookIndex % STUDENT_LOOKS.length];
    const s = new Student(this.kit, look, look.girl ? this.assets.girl : this.assets.boy);
    s.root.position.copy(at);
    s.setLower("Walking", 0);
    s.setUpper("WalkArms", 0);
    parent.add(s.root);
    this.keep.add(s.root);
    this.students.push(s);
    return s;
  }

  // ── Interactive board ─────────────────────────────────────────────────
  toggleBoard() {
    this.boardOn = !this.boardOn;
    if (this.boardOn) this.slide = 0;
    this.redrawBoard();
    this.env.audio.uiSound("click", 0.5);
    this.env.onBoardChange(this.boardOn);
  }

  setSlide(i: number) {
    if (!this.boardOn) {
      this.toggleBoard();
      return;
    }
    this.slide = (i + SLIDES.length) % SLIDES.length;
    this.redrawBoard();
    this.env.audio.uiSound("click", 0.45);
  }

  private redrawBoard() {
    if (!this.boardTex) return;
    const canvas = this.boardTex.image as HTMLCanvasElement;
    this.drawBoard(canvas.getContext("2d")!, canvas.width, canvas.height);
    this.boardTex.needsUpdate = true;
  }

  private drawBoard(ctx: CanvasRenderingContext2D, w: number, h: number) {
    if (!this.boardOn) {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#0E1214");
      g.addColorStop(1, "#1A2023");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#6F7A76";
      ctx.font = '500 38px "Noto Sans", Arial';
      ctx.textAlign = "center";
      ctx.fillText("Интерактивті тақта өшірулі", w / 2, h / 2 - 12);
      ctx.font = '400 28px "Noto Sans", Arial';
      ctx.fillText("Қосу үшін экранды немесе «ҚОСУ» батырмасын басыңыз", w / 2, h / 2 + 36);
      return;
    }
    const s = SLIDES[this.slide];
    ctx.fillStyle = "#FBF8F1";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = PAL.emerald;
    ctx.fillRect(0, 0, w, 64);
    drawOrnamentStrip(ctx, w, 22, PAL.gold, PAL.emerald);
    ctx.fillStyle = "#F2EDE2";
    ctx.font = '500 26px "Noto Sans", Arial';
    ctx.textAlign = "left";
    ctx.fillText("TEACHER · LAB  ·  1 «А» сынып", 32, 52);
    ctx.textAlign = "right";
    ctx.fillText(`${this.slide + 1} / ${SLIDES.length}`, w - 32, 52);
    ctx.fillStyle = PAL.emerald;
    ctx.textAlign = "center";
    ctx.font = '600 64px "Noto Serif", Georgia';
    ctx.fillText(s.title, w / 2, 160);
    if (s.body === "apples") {
      for (let gi = 0; gi < 3; gi++) {
        const gx = w / 2 + (gi - 1) * 360;
        ctx.strokeStyle = PAL.gold;
        ctx.lineWidth = 4;
        roundRect(ctx, gx - 140, 210, 280, 220, 28);
        ctx.stroke();
        for (let a = 0; a < 4; a++) {
          const ax = gx - 60 + (a % 2) * 120;
          const ay = 275 + Math.floor(a / 2) * 95;
          const ag = ctx.createRadialGradient(ax - 10, ay - 10, 4, ax, ay, 36);
          ag.addColorStop(0, "#E8665B");
          ag.addColorStop(1, "#A9302A");
          ctx.fillStyle = ag;
          ctx.beginPath();
          ctx.arc(ax, ay, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#4F7D45";
          ctx.fillRect(ax - 3, ay - 50, 6, 18);
        }
      }
    } else {
      ctx.fillStyle = PAL.wine;
      ctx.font = '600 80px "Noto Sans", Arial';
      ctx.fillText(s.body, w / 2, 330);
    }
    ctx.fillStyle = "#292B29";
    ctx.font = '400 36px "Noto Sans", Arial';
    const lines: string[] = [];
    let line = "";
    for (const word of s.sub.split(" ")) {
      const t = line ? `${line} ${word}` : word;
      if (ctx.measureText(t).width > w - 200 && line) {
        lines.push(line);
        line = word;
      } else line = t;
    }
    lines.push(line);
    lines.forEach((l, i) => ctx.fillText(l, w / 2, 520 + i * 50));
  }

  // ── per-frame ─────────────────────────────────────────────────────────
  private clockT = 0;
  update(dt: number, time: number, camera: THREE.Camera) {
    for (const d of this.doors) d.update(dt);
    for (const s of this.swaying) {
      s.obj.rotation.z = Math.sin(time * 0.9 + s.phase) * s.amp;
      s.obj.rotation.x = Math.sin(time * 0.7 + s.phase * 1.3) * s.amp * 0.6;
    }
    if (this.groups.yard.visible) {
      for (const b of this.birds) {
        const a = time * b.speed + b.phase;
        b.obj.position.set(b.cx + Math.cos(a) * b.r, b.h + Math.sin(a * 2) * 0.4, b.cz + Math.sin(a) * b.r);
        b.obj.rotation.y = -a;
        const flap = Math.sin(time * 9 + b.phase) * 0.6;
        b.wings[0].rotation.z = flap;
        b.wings[1].rotation.z = -flap;
      }
    }
    for (const c of this.clouds) {
      c.position.x += dt * 0.8;
      if (c.position.x > 180) c.position.x = -180;
    }
    this.clockT -= dt;
    if (this.clockT <= 0) {
      this.clockT = 0.25;
      for (const c of this.clocks) c();
    }
    for (const w of this.walkers) {
      if (!w.student.root.parent?.visible) continue;
      if (w.pause > 0) {
        w.pause -= dt;
        if (w.pause <= 0) {
          w.student.setLower("Walking");
          w.student.setUpper("WalkArms");
        }
        continue;
      }
      const p = w.student.root.position;
      const target = w.path[w.i];
      const dx = target.x - p.x;
      const dz = target.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.05) {
        w.i = (w.i + 1) % w.path.length;
        if (w.path.length === 2) {
          w.pause = 1.2 + Math.random() * 2;
          w.student.setLower("Stand");
          w.student.setUpper(Math.random() < 0.5 ? "LookingAround" : "Idle");
        }
        continue;
      }
      const step = Math.min(dist, w.speed * dt);
      p.x += (dx / dist) * step;
      p.z += (dz / dist) * step;
      const yaw = Math.atan2(dx, dz);
      let diff = yaw - w.student.root.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      w.student.root.rotation.y += diff * Math.min(1, dt * 6);
    }
    for (const s of this.students) if (s.root.parent?.visible) s.update(dt);
    if (this.globe && this.globeSpin > 0) {
      this.globe.rotation.y += dt * this.globeSpin;
      this.globeSpin = Math.max(0, this.globeSpin - dt * 2);
    }
    if (this.talkButton?.visible && this.alia) {
      this.alia.aboveHead(this.talkButton.position, 0.55);
      this.talkButton.position.y += Math.sin(time * 3) * 0.02;
      this.talkButton.quaternion.copy(camera.getWorldQuaternion(new THREE.Quaternion()));
    }
  }

  dispose() {
    this.root.removeFromParent();
    this.kit.dispose();
  }
}

/** Large ground plane with metre UVs (for the grass texture). */
function metreGround(w: number, h: number) {
  const g = new THREE.PlaneGeometry(w, h, 1, 1);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
  return g;
}
