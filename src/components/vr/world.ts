import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Kit, drawOrnamentStrip, instanced, roundRect } from "./kit";
import { STUDENT_LOOKS, Student } from "./characters";
import type { SchoolAudio } from "./audio";
import type { ZoneId } from "./types";

/**
 * The procedural school (metres, y up). Layout:
 *   yard        z ∈ [0, 22]   — in front of the facade (z = 0), player starts at z ≈ 15
 *   corridor    x ∈ [-2.2, 2.2], z ∈ [-30, 0]
 *   classroom   x ∈ [-11.6, -2.2], z ∈ [-11, -0.3] — door in the corridor wall at z = -3
 * Zones are built lazily: the yard first, the corridor and classroom on approach.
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
  /** Meshes tinted while hovered (defaults to targets). */
  glow?: THREE.Mesh[];
}

export interface WorldEnv {
  audio: SchoolAudio;
  info: (text: string) => void;
  onBoardChange: (on: boolean) => void;
  onTalk: () => void;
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
  ) {}
  toggle() {
    if (this.locked) return false;
    this.open = !this.open;
    return true;
  }
  update(dt: number) {
    const target = this.open ? 1 : 0;
    if (this.t === target) return;
    this.t += Math.sign(target - this.t) * dt * 1.6;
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

const C = {
  emerald: "#183B31",
  emeraldSoft: "#2C5A4B",
  ivory: "#F2EDE2",
  ivoryWarm: "#EDE4D3",
  gold: "#B6975B",
  graphite: "#292B29",
  wine: "#542C36",
  facade: "#E9E2D3",
  facadeDark: "#CFC5B1",
  glass: "#3E5D63",
  wood: "#B98D5E",
  woodDark: "#7A573A",
  floor: "#D8D0C1",
  grass: "#7DA05A",
  path: "#BDB6AA",
};

const SLIDES = [
  { title: "Математика · 2-сынып", body: "Сабақтың тақырыбы: Көбейту", sub: "Бүгін біз көбейтудің мағынасын заттар арқылы түсінеміз." },
  { title: "3 × 4 = ?", body: "apples", sub: "4 алмадан тұратын 3 топ. Барлығы неше алма?" },
  { title: "Ауыстырымдылық қасиеті", body: "a × b = b × a", sub: "3 × 4 = 4 × 3 = 12. Көбейткіштердің орнын ауыстырғанда көбейтінді өзгермейді." },
  { title: "Рефлексия", body: "Бүгін не үйрендім?", sub: "Бір сөйлеммен жазыңыз және көршіңізбен бөлісіңіз." },
];

export class SchoolWorld {
  readonly kit = new Kit();
  readonly root = new THREE.Group();
  readonly groups = { yard: new THREE.Group(), exterior: new THREE.Group(), corridor: new THREE.Group(), classroom: new THREE.Group() };
  readonly areas: Record<ZoneId, Rect> = {
    yard: { x0: -14, x1: 14, z0: 0.35, z1: 22 },
    corridor: { x0: -1.95, x1: 1.95, z0: -29.6, z1: -0.55 },
    classroom: { x0: -11.25, x1: -2.5, z0: -10.6, z1: -0.65 },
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
  private boardTex: THREE.CanvasTexture | null = null;
  private birds: { obj: THREE.Group; wings: THREE.Mesh[]; r: number; h: number; speed: number; phase: number; cx: number; cz: number }[] = [];
  private clouds: THREE.Mesh[] = [];
  private globe: THREE.Mesh | null = null;
  private globeSpin = 0;

  constructor(readonly env: WorldEnv, private glb: GLTF | null) {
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

  // ── Yard + exterior ────────────────────────────────────────────────────
  buildYard() {
    const k = this.kit;
    const yard = this.groups.yard;
    const ext = this.groups.exterior;

    // sky dome with a soft morning gradient
    const skyGeo = k.track(new THREE.SphereGeometry(220, 24, 12));
    const colors: number[] = [];
    const top = new THREE.Color("#7FB2E0");
    const mid = new THREE.Color("#CFE3F2");
    const low = new THREE.Color("#F6E7CF");
    const pos = skyGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const h = pos.getY(i) / 220;
      const c = h > 0.25 ? mid.clone().lerp(top, Math.min(1, (h - 0.25) / 0.6)) : low.clone().lerp(mid, Math.max(0, (h + 0.05) / 0.3));
      colors.push(c.r, c.g, c.b);
    }
    skyGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const sky = new THREE.Mesh(skyGeo, k.track(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false })));
    sky.renderOrder = -1;
    this.root.add(sky);

    // ground
    const ground = new THREE.Mesh(k.track(new THREE.PlaneGeometry(160, 160)), k.mat(C.grass));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.01, 20);
    yard.add(ground);
    this.floors.push(ground);
    const plaza = k.slab(-9, -0.01, 0, 9, 0.01, 6, k.mat(C.path));
    const walk = k.slab(-1.8, -0.01, 6, 1.8, 0.012, 30, k.mat(C.path));
    yard.add(plaza, walk);
    this.floors.push(plaza, walk);
    // ornament border stones around the plaza (gold / wine accents)
    const stones = instanced(k, new THREE.BoxGeometry(0.35, 0.04, 0.35), k.mat(C.gold), Array.from({ length: 13 }, (_, i) => ({ x: -9 + i * 1.5, y: 0.02, z: 6.1, ry: Math.PI / 4 })).filter((s) => Math.abs(s.x) > 2));
    yard.add(stones);

    // ── facade (front wall with door opening) ──
    const fm = k.mat(C.facade);
    const H = 10.4;
    ext.add(
      k.slab(-18, 0, -0.3, -1.3, H, 0, fm),
      k.slab(1.3, 0, -0.3, 18, H, 0, fm),
      k.slab(-1.3, 2.7, -0.3, 1.3, H, 0, fm),
      // sides, back and roof (seen from outside only)
      k.slab(-18.3, 0, -34, -18, H, 0, fm),
      k.slab(18, 0, -34, 18.3, H, 0, fm),
      k.slab(-18.3, H, -34, 18.3, H + 0.4, 0.3, k.mat(C.graphite)),
      k.slab(-18.3, 0, -34.3, 18.3, H, -34, fm),
      k.slab(-18.3, 0, 0, 18.3, 0.6, 0.12, k.mat(C.facadeDark)),
    );
    this.solids.push(...ext.children);
    // window grid
    const win: { x: number; y: number; z: number }[] = [];
    for (const y of [1.8, 5.2, 8.6]) for (let x = -16.2; x <= 16.3; x += 2.7) if (!(y < 3 && Math.abs(x) < 3.5)) win.push({ x, y, z: 0.02 });
    ext.add(instanced(k, new THREE.PlaneGeometry(2.0, 1.7), k.mat("#F7F4EE"), win));
    ext.add(instanced(k, new THREE.PlaneGeometry(1.8, 1.5), k.mat(C.glass, { emissive: "#1d2c30" }), win.map((w) => ({ ...w, z: 0.03 }))));
    // ornament frieze between floors
    const friezeTex = k.canvasTexture(2048, 64, (ctx, w, h) => drawOrnamentStrip(ctx, w, h, C.gold, C.emerald));
    friezeTex.wrapS = THREE.RepeatWrapping;
    friezeTex.repeat.set(3, 1);
    for (const y of [3.5, 6.9]) {
      const f = new THREE.Mesh(k.track(new THREE.PlaneGeometry(36, 0.42)), k.track(new THREE.MeshBasicMaterial({ map: friezeTex })));
      f.position.set(0, y, 0.025);
      ext.add(f);
    }
    // entrance canopy, pillars and sign
    ext.add(k.slab(-3.4, 3.0, 0, 3.4, 3.22, 2.8, k.mat(C.emerald)));
    ext.add(k.slab(-3.4, 2.96, 2.7, 3.4, 3.0, 2.8, k.mat(C.gold)));
    for (const x of [-3, 3]) ext.add(k.box(0.28, 3.0, 0.28, k.mat(C.ivory), x, 1.5, 2.5));
    const sign = k.sign("TEACHER · LAB МЕКТЕБІ", 6.4, 0.78, { bg: C.emerald, fg: "#E1CEA4", border: C.gold });
    sign.position.set(0, 3.75, 0.04);
    ext.add(sign);
    const mat = k.slab(-1.4, 0, 0.05, 1.4, 0.02, 1.4, k.mat(C.graphite));
    yard.add(mat);
    this.floors.push(mat);

    // main double door (opens inwards)
    const leaves: { pivot: THREE.Group; angle: number }[] = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(1.3 * side, 0, -0.15);
      const leaf = new THREE.Group();
      const dir = -side; // towards the centre
      // leaves overlap slightly in the middle so a centre ray never slips through the seam
      leaf.add(k.box(1.34, 2.68, 0.06 + (side + 1) * 0.004, k.mat(C.wine), (dir * 1.34) / 2, 1.34, (side + 1) * 0.004));
      leaf.add(k.box(0.8, 1.3, 0.07, k.mat("#9FC1C9", { emissive: "#2a3d42" }), (dir * 1.28) / 2, 1.6, 0));
      leaf.add(k.box(0.05, 0.45, 0.12, k.mat(C.gold), dir * 1.12, 1.15, 0));
      pivot.add(leaf);
      ext.add(pivot);
      leaves.push({ pivot, angle: side === -1 ? 1.42 : -1.42 });
    }
    this.mainDoor = new Door(leaves, { x0: -1.05, x1: 1.05, z0: -0.95, z1: 0.6 }, "Мектеп есігі", false, new THREE.Vector3(0, 1.3, 0));
    this.doors.push(this.mainDoor);
    this.interactables.push({
      targets: leaves.map((l) => l.pivot),
      label: () => (this.mainDoor.open ? "Есікті жабу" : "Мектеп есігін ашу"),
      range: 3.2,
      onSelect: () => {
        this.mainDoor.toggle();
        this.env.audio.play("door", this.mainDoor.anchor, 0.9, this.root);
        if (this.mainDoor.open) this.ensureCorridor();
      },
    });

    // trees (crowns sway), benches, lamps, fence
    const trunkGeo = k.track(new THREE.CylinderGeometry(0.12, 0.18, 2.4, 7));
    const crownGeo = k.track(new THREE.IcosahedronGeometry(1.3, 1));
    const crownMats = [k.mat("#5E8A4A"), k.mat("#6D9852"), k.mat("#557F45")];
    const treeSpots = [[-11, 4], [-12.5, 10], [-9.5, 15.5], [-12, 20], [11, 4.5], [12.5, 11], [9.8, 16], [12, 20.5], [-5.5, 20.5], [5.8, 20]];
    treeSpots.forEach(([x, z], i) => {
      const t = new THREE.Group();
      t.position.set(x, 0, z);
      const trunk = new THREE.Mesh(trunkGeo, k.mat("#6B4F36"));
      trunk.position.y = 1.2;
      const crown = new THREE.Group();
      crown.position.y = 2.4;
      const c1 = new THREE.Mesh(crownGeo, crownMats[i % 3]);
      c1.position.y = 0.9;
      const c2 = new THREE.Mesh(crownGeo, crownMats[(i + 1) % 3]);
      c2.scale.setScalar(0.75);
      c2.position.set(0.5, 1.7, 0.2);
      crown.add(c1, c2);
      t.add(trunk, crown);
      yard.add(t);
      this.swaying.push({ obj: crown, phase: i * 1.7, amp: 0.035 });
      this.blockers.push({ x0: x - 0.35, x1: x + 0.35, z0: z - 0.35, z1: z + 0.35 });
    });
    const benchSpots = [[-6, 9, 0], [6, 9, Math.PI]];
    for (const [x, z, ry] of benchSpots) {
      const b = new THREE.Group();
      b.position.set(x, 0, z);
      b.rotation.y = ry + Math.PI / 2;
      b.add(k.box(1.8, 0.08, 0.45, k.mat(C.wood), 0, 0.45, 0), k.box(1.8, 0.4, 0.06, k.mat(C.wood), 0, 0.75, -0.2));
      for (const sx of [-0.75, 0.75]) b.add(k.box(0.08, 0.45, 0.4, k.mat(C.graphite), sx, 0.22, 0));
      yard.add(b);
      this.blockers.push({ x0: x - 0.4, x1: x + 0.4, z0: z - 1, z1: z + 1 });
    }
    const lampPosts = [[-4, 3], [4, 3], [-3.2, 10], [3.2, 10], [-3.2, 20], [3.2, 20]];
    yard.add(instanced(k, new THREE.CylinderGeometry(0.05, 0.07, 3.2, 6), k.mat(C.graphite), lampPosts.map(([x, z]) => ({ x, y: 1.6, z }))));
    yard.add(instanced(k, new THREE.SphereGeometry(0.17, 8, 6), k.mat("#FFF6DF", { emissive: "#8a7a55" }), lampPosts.map(([x, z]) => ({ x, y: 3.3, z }))));
    // flower beds with low ornament fence
    for (const x of [-6.5, 6.5]) {
      yard.add(k.slab(x - 1.6, 0, 1.2, x + 1.6, 0.25, 2.4, k.mat(C.ivory)));
      yard.add(instanced(k, new THREE.SphereGeometry(0.16, 6, 5), k.mat(x < 0 ? "#C75B6E" : "#E2B44D"), Array.from({ length: 9 }, (_, i) => ({ x: x - 1.3 + (i % 5) * 0.65, y: 0.36, z: 1.5 + Math.floor(i / 5) * 0.5 }))));
      this.blockers.push({ x0: x - 1.8, x1: x + 1.8, z0: 1, z1: 2.6 });
    }
    const posts: { x: number; y: number; z: number }[] = [];
    for (let x = -14; x <= 14; x += 1.4) posts.push({ x, y: 0.5, z: 22.3 });
    for (let z = 0.6; z <= 22; z += 1.4) posts.push({ x: -14.3, y: 0.5, z }, { x: 14.3, y: 0.5, z });
    yard.add(instanced(k, new THREE.BoxGeometry(0.07, 1, 0.07), k.mat(C.emerald), posts));
    yard.add(k.slab(-14.3, 0.85, 22.27, 14.3, 0.9, 22.33, k.mat(C.gold)), k.slab(-14.33, 0.85, 0.5, -14.27, 0.9, 22.3, k.mat(C.gold)), k.slab(14.27, 0.85, 0.5, 14.33, 0.9, 22.3, k.mat(C.gold)));

    // birds and clouds (moving elements)
    const wingGeo = k.track(new THREE.PlaneGeometry(0.28, 0.08));
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      const w1 = new THREE.Mesh(wingGeo, k.mat("#2c2a2a", { side: THREE.DoubleSide }));
      const w2 = w1.clone();
      w1.position.x = -0.14;
      w2.position.x = 0.14;
      g.add(w1, w2);
      yard.add(g);
      this.birds.push({ obj: g, wings: [w1, w2], r: 6 + i * 2.2, h: 9 + i * 1.4, speed: 0.25 + i * 0.05, phase: i * 1.6, cx: i % 2 ? 5 : -5, cz: 12 });
    }
    const cloudGeo = k.track(new THREE.SphereGeometry(6, 10, 6));
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(cloudGeo, k.basic("#FFFFFF", { transparent: true, opacity: 0.85 }));
      c.scale.set(2.2, 0.5, 1);
      c.position.set(-90 + i * 36, 55 + (i % 3) * 8, -60 - (i % 2) * 40);
      this.root.add(c);
      this.clouds.push(c);
    }

    // pupils in the yard: one waiting near the entrance, one walking around the plaza
    const waiting = this.addStudent(6, new THREE.Vector3(-3.2, 0, 4.2), yard);
    waiting.root.rotation.y = 0.6;
    waiting.setLower("Stand");
    waiting.setUpper("LookingAround");
    const stroller = this.addStudent(7, new THREE.Vector3(5, 0, 7), yard);
    this.walkers.push({ student: stroller, path: [new THREE.Vector3(5, 0, 7), new THREE.Vector3(5, 0, 15), new THREE.Vector3(-5, 0, 15), new THREE.Vector3(-5, 0, 7)], i: 1, speed: 0.75, pause: 0 });
    this.env.audio.loop("birds", this.birds[0].obj, 0.5, 6);
    this.env.audio.loop("birds", yard.children.find((c) => c.position.x === 12.5) ?? yard, 0.35, 5, 2.5);
    this.env.audio.loop("steps", stroller.root, 0.25, 1.5);
  }

  // ── Corridor ──────────────────────────────────────────────────────────
  ensureCorridor() {
    if (this.built.corridor) return;
    this.built.corridor = true;
    const k = this.kit;
    const g = this.groups.corridor;
    const H = 3.2;
    const floor = k.slab(-2.2, -0.02, -30, 2.2, 0.0, -0.3, k.mat(C.floor));
    g.add(floor);
    this.floors.push(floor);
    // floor inlay: thin gold rhombus line down the middle
    g.add(instanced(k, new THREE.BoxGeometry(0.4, 0.005, 0.4), k.mat(C.gold), Array.from({ length: 9 }, (_, i) => ({ x: 0, y: 0.004, z: -3 - i * 3, ry: Math.PI / 4 }))));
    g.add(k.slab(-2.2, H, -30, 2.2, H + 0.1, -0.3, k.mat("#F4F1EA")));
    g.add(instanced(k, new THREE.BoxGeometry(1.2, 0.03, 0.5), k.mat("#FFFFFF", { emissive: "#BDB5A4" }), Array.from({ length: 9 }, (_, i) => ({ x: 0, y: H - 0.02, z: -2 - i * 3.2 }))));

    const doorsL = [{ z: -3, label: "1 «А» сынып", main: true }, { z: -16, label: "2 «А» сынып" }, { z: -24, label: "Кітапхана" }];
    const doorsR = [{ z: -6, label: "Мұғалімдер бөлмесі" }, { z: -14, label: "1 «Ә» сынып" }, { z: -22, label: "Ас блогы" }];
    this.wallX(g, -2.2, -1, doorsL.map((d) => d.z), H);
    this.wallX(g, 2.2, 1, doorsR.map((d) => d.z), H);
    // end wall with a big bright window
    g.add(k.slab(-2.2, 0, -30.12, 2.2, H, -30, k.mat(C.ivoryWarm)));
    const endWin = new THREE.Mesh(k.track(new THREE.PlaneGeometry(3.2, 1.9)), k.track(new THREE.MeshBasicMaterial({ map: this.skyWindowTexture() })));
    endWin.position.set(0, 1.75, -29.98);
    g.add(endWin, k.slab(-1.7, 0.75, -29.98, 1.7, 0.8, -29.8, k.mat("#FFFFFF")));
    this.solids.push(...g.children.filter((c) => c !== floor));

    for (const d of [...doorsL.map((d) => ({ ...d, side: -1 })), ...doorsR.map((d) => ({ ...d, side: 1 }))]) {
      const door = this.makeDoor(g, d.side * 2.2, d.z, d.side, d.label, !("main" in d));
      if ("main" in d) this.classDoor = door;
    }
    // lockers along the right wall
    const lockers: { x: number; y: number; z: number }[] = [];
    for (const [a, b] of [[-12.6, -7.0], [-20.6, -15.4], [-28.6, -23.4]]) for (let z = a + 0.25; z <= b; z += 0.48) lockers.push({ x: 1.93, y: 0.95, z });
    g.add(instanced(k, new THREE.BoxGeometry(0.45, 1.9, 0.46), k.mat(C.emeraldSoft), lockers));
    g.add(instanced(k, new THREE.BoxGeometry(0.01, 0.06, 0.2), k.mat(C.gold), lockers.map((l) => ({ ...l, x: 1.703, y: 1.2 }))));
    g.add(instanced(k, new THREE.BoxGeometry(0.01, 0.015, 0.3), k.mat("#1d3a31"), lockers.flatMap((l) => [0.2, 0.25, 0.3].map((dy) => ({ ...l, x: 1.703, y: 1.6 + dy })))));
    for (const [a, b] of [[-12.6, -7.0], [-20.6, -15.4], [-28.6, -23.4]]) this.blockers.push({ x0: 1.65, x1: 2.3, z0: a, z1: b });
    this.interactables.push({
      targets: [g.children[g.children.length - 3]],
      label: () => "Оқушылар шкафы",
      range: 2.5,
      onSelect: () => this.env.info("Оқушылар шкафтары: әр оқушының өз шкафы бар. Сабақтан кейін кітаптар мен киім осында сақталады."),
    });

    // information board
    const boardTex = k.canvasTexture(1024, 640, (ctx, w, h) => {
      ctx.fillStyle = "#F7F2E7";
      ctx.fillRect(0, 0, w, h);
      drawOrnamentStrip(ctx, w, 46, C.gold, C.emerald);
      ctx.fillStyle = C.emerald;
      ctx.font = '600 54px "Noto Serif", Georgia, serif';
      ctx.textAlign = "center";
      ctx.fillText("Ақпарат тақтасы", w / 2, 120);
      const cards = [
        ["Сабақ кестесі", "1. Ана тілі · 2. Математика\n3. Дүниетану · 4. Дене шынықтыру"],
        ["Мектеп жаңалықтары", "Жұма күні — «Кітап апталығы».\nБарлық сыныптар қатысады."],
        ["Үздік оқушылар", "Әлия, Нұрлан, Аружан —\nматематика олимпиадасы"],
        ["Ата-аналарға", "Ата-аналар жиналысы:\nсейсенбі, 18:00"],
      ];
      cards.forEach(([t, b], i) => {
        const x = 40 + (i % 2) * 492;
        const y = 160 + Math.floor(i / 2) * 230;
        ctx.fillStyle = i % 3 === 0 ? "#FFFFFF" : "#FFF8E6";
        roundRect(ctx, x, y, 452, 200, 16);
        ctx.fill();
        ctx.fillStyle = i === 2 ? C.wine : C.emerald;
        ctx.fillRect(x, y, 10, 200);
        ctx.textAlign = "left";
        ctx.font = '600 34px "Noto Sans", Arial';
        ctx.fillText(t, x + 32, y + 52);
        ctx.fillStyle = C.graphite;
        ctx.font = '400 27px "Noto Sans", Arial';
        b.split("\n").forEach((line, j) => ctx.fillText(line, x + 32, y + 104 + j * 40));
      });
    });
    const info = new THREE.Mesh(k.track(new THREE.PlaneGeometry(2.6, 1.62)), k.track(new THREE.MeshLambertMaterial({ map: boardTex })));
    info.rotation.y = Math.PI / 2;
    info.position.set(-2.11, 1.6, -9.2);
    g.add(info, k.slab(-2.18, 0.76, -10.55, -2.12, 2.44, -7.85, k.mat(C.woodDark)));
    this.interactables.push({ targets: [info], label: () => "Ақпарат тақтасы", range: 3, onSelect: () => this.env.info("Ақпарат тақтасы: бүгін 2-сабақ — математика. 1 «А» сыныбы — дәліздің сол жағындағы бірінші есік.") });

    // benches + plants
    for (const z of [-11.5, -19.5]) {
      g.add(k.box(0.45, 0.08, 1.6, k.mat(C.wood), -1.85, 0.45, z), k.box(0.4, 0.42, 0.06, k.mat(C.graphite), -1.85, 0.22, z - 0.7), k.box(0.4, 0.42, 0.06, k.mat(C.graphite), -1.85, 0.22, z + 0.7));
      this.blockers.push({ x0: -2.2, x1: -1.5, z0: z - 0.9, z1: z + 0.9 });
    }
    for (const z of [-27.5, -1.2]) {
      g.add(k.box(0.4, 0.45, 0.4, k.mat(C.wine), -1.85, 0.22, z));
      const leaf = new THREE.Mesh(k.track(new THREE.IcosahedronGeometry(0.42, 1)), k.mat("#4F7D45"));
      leaf.position.set(-1.85, 0.85, z);
      g.add(leaf);
      this.blockers.push({ x0: -2.2, x1: -1.5, z0: z - 0.35, z1: z + 0.35 });
    }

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
  }

  /** Corridor wall at x with door openings (1 m wide) at the given z centres. */
  private wallX(g: THREE.Group, x: number, side: number, doorZ: number[], H: number) {
    const k = this.kit;
    const t = 0.12;
    const xa = side < 0 ? x - t : x;
    const xb = side < 0 ? x : x + t;
    const cuts = [...doorZ].sort((a, b) => b - a);
    let z = -0.3;
    const segs: [number, number][] = [];
    for (const dz of cuts) {
      segs.push([dz + 0.55, z]);
      z = dz - 0.55;
    }
    segs.push([-30, z]);
    for (const [z0, z1] of segs) {
      if (z1 - z0 < 0.01) continue;
      g.add(k.slab(xa, 1.1, z0, xb, H, z1, k.mat(C.ivoryWarm)), k.slab(xa, 0, z0, xb, 1.1, z1, k.mat("#B9C4BC")));
      const inner = side < 0 ? xb + 0.005 : xa - 0.005;
      g.add(k.slab(inner - 0.005, 1.08, z0, inner + 0.005, 1.13, z1, k.mat(C.gold)));
    }
    for (const dz of cuts) g.add(k.slab(xa, 2.2, dz - 0.55, xb, H, dz + 0.55, k.mat(C.ivoryWarm)));
  }

  /** Door leaf in a corridor wall; `side` -1 = left wall (opens into the classroom). */
  private makeDoor(g: THREE.Group, x: number, z: number, side: number, label: string, locked: boolean) {
    const k = this.kit;
    const pivot = new THREE.Group();
    pivot.position.set(x, 0, z + 0.5);
    const leaf = new THREE.Group();
    leaf.add(k.box(0.05, 2.15, 1.0, k.mat(C.wine), 0, 1.075, -0.5));
    leaf.add(k.box(0.06, 0.6, 0.35, k.mat("#9FC1C9", { emissive: "#2a3d42" }), 0, 1.6, -0.5));
    leaf.add(k.box(0.12, 0.05, 0.16, k.mat(C.gold), -side * 0.04, 1.05, -0.88));
    pivot.add(leaf);
    g.add(pivot);
    // frame + plaque
    g.add(k.slab(x - 0.07, 2.15, z - 0.58, x + 0.07, 2.22, z + 0.58, k.mat(C.gold)));
    const plaque = k.sign(label, 0.95, 0.22, { bg: C.emerald, fg: "#F2EDE2" });
    plaque.rotation.y = -side * Math.PI / 2;
    plaque.position.set(x - side * 0.075, 2.45, z);
    g.add(plaque);
    const door = new Door([{ pivot, angle: side < 0 ? 1.45 : -1.45 }], locked ? null : { x0: -2.75, x1: -1.6, z0: -3.4, z1: -2.6 }, label, locked, new THREE.Vector3(x, 1.2, z));
    this.doors.push(door);
    this.interactables.push({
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
        if (door.open) this.ensureClassroom();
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
    const g = this.groups.classroom;
    const H = 3.2;
    const X0 = -11.6;
    const X1 = -2.32;
    const Z0 = -11;
    const Z1 = -0.3;
    const floor = k.slab(X0, -0.02, Z0, X1, 0.0, Z1, k.mat("#C29A6B"));
    g.add(floor);
    this.floors.push(floor);
    // parquet stripes
    g.add(instanced(k, new THREE.BoxGeometry(9.2, 0.003, 0.02), k.mat("#A9825A"), Array.from({ length: 13 }, (_, i) => ({ x: (X0 + X1) / 2, y: 0.002, z: Z0 + 0.4 + i * 0.8 }))));
    g.add(k.slab(X0, H, Z0, X1, H + 0.1, Z1, k.mat("#F6F3EC")));
    g.add(instanced(k, new THREE.BoxGeometry(1.4, 0.03, 0.6), k.mat("#FFFFFF", { emissive: "#C9C1AF" }), [-9.4, -6.9, -4.4].flatMap((x) => [-8, -4.5].map((z) => ({ x, y: H - 0.02, z })))));
    const wall = k.mat(C.ivory);
    const low = k.mat("#C7D1C6");
    // front wall (board), back wall, window wall
    g.add(k.slab(X0, 0, Z0 - 0.12, X1, H, Z0, wall), k.slab(X0, 0, Z1 - 0.02, X1, H, Z1, wall));
    g.add(k.slab(X0 - 0.12, 0, Z0, X0, H, Z1, wall), k.slab(X0, 0, Z0, X0 + 0.02, 0.85, Z1, low));
    g.add(k.slab(X0, 0, Z1 - 0.04, X1, 0.85, Z1 - 0.02, low));
    this.solids.push(...g.children.filter((c) => c !== floor));
    // ornament frieze under the ceiling
    const frieze = k.canvasTexture(1024, 40, (ctx, w, h) => drawOrnamentStrip(ctx, w, h, C.gold, null));
    frieze.wrapS = THREE.RepeatWrapping;
    frieze.repeat.set(2, 1);
    const fz = new THREE.Mesh(k.track(new THREE.PlaneGeometry(9.2, 0.22)), k.track(new THREE.MeshBasicMaterial({ map: frieze, transparent: true })));
    fz.position.set((X0 + X1) / 2, 3.07, Z0 + 0.01);
    g.add(fz);

    // windows (left wall) with bright morning light
    const skyTex = this.skyWindowTexture();
    for (const z of [-8.8, -5.4, -2]) {
      const w = new THREE.Mesh(k.track(new THREE.PlaneGeometry(2.3, 1.6)), k.track(new THREE.MeshBasicMaterial({ map: skyTex })));
      w.rotation.y = Math.PI / 2;
      w.position.set(X0 + 0.01, 1.75, z);
      g.add(w);
      g.add(k.slab(X0, 0.9, z - 1.2, X0 + 0.25, 0.95, z + 1.2, k.mat("#FFFFFF")));
      g.add(k.slab(X0 + 0.01, 0.95, z - 0.02, X0 + 0.03, 2.55, z + 0.02, k.mat("#FFFFFF")), k.slab(X0 + 0.01, 1.73, z - 1.15, X0 + 0.03, 1.77, z + 1.15, k.mat("#FFFFFF")));
      for (const s of [-1, 1]) g.add(k.slab(X0 + 0.05, 0.95, z + s * 1.15 - 0.2, X0 + 0.12, 2.75, z + s * 1.15 + 0.2, k.mat("#E7D8BE")));
      const pot = k.box(0.18, 0.16, 0.18, k.mat(C.wine), X0 + 0.13, 1.03, z + 0.6);
      const plant = new THREE.Mesh(k.track(new THREE.IcosahedronGeometry(0.16, 0)), k.mat("#5B8A4C"));
      plant.position.set(X0 + 0.13, 1.25, z + 0.6);
      g.add(pot, plant);
    }
    const sun = new THREE.PointLight("#FFE9C4", 6, 9, 1.6);
    sun.position.set(-8, 2.6, -5.5);
    g.add(sun);

    // interactive board + alphabet strip + teacher desk
    this.boardTex = k.canvasTexture(1024, 576, (ctx, w, h) => this.drawBoard(ctx, w, h));
    const screen = new THREE.Mesh(k.track(new THREE.PlaneGeometry(3.4, 1.9)), k.track(new THREE.MeshBasicMaterial({ map: this.boardTex })));
    screen.position.set(-6.9, 1.65, Z0 + 0.06);
    g.add(k.slab(-8.75, 0.66, Z0, -5.05, 2.64, Z0 + 0.05, k.mat(C.graphite)), screen);
    g.add(k.slab(-8.75, 0.66, Z0, -5.05, 0.7, Z0 + 0.12, k.mat(C.gold)));
    const abc = k.canvasTexture(2048, 96, (ctx, w, h) => {
      ctx.fillStyle = "#FBF8F1";
      ctx.fillRect(0, 0, w, h);
      const letters = "А Ә Б В Г Ғ Д Е Ё Ж З И Й К Қ Л М Н Ң О Ө П Р С Т У Ұ Ү Ф Х Һ Ц Ч Ш Щ Ъ Ы І Ь Э Ю Я".split(" ");
      ctx.font = '600 56px "Noto Sans", Arial';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      letters.forEach((l, i) => {
        ctx.fillStyle = "ӘҒҚҢӨҰҮҺІ".includes(l) ? C.wine : C.emerald;
        ctx.fillText(l, 30 + (i * (w - 60)) / (letters.length - 1), h / 2 + 3);
      });
    });
    const abcMesh = new THREE.Mesh(k.track(new THREE.PlaneGeometry(6.6, 0.3)), k.track(new THREE.MeshBasicMaterial({ map: abc })));
    abcMesh.position.set(-6.9, 2.8, Z0 + 0.02);
    g.add(abcMesh);
    // board buttons
    const btn = (label: string, x: number, act: () => void, title: string) => {
      const b = k.sign(label, 0.42, 0.22, { bg: C.emerald, fg: "#F2EDE2", px: 128 });
      b.position.set(x, 0.52, Z0 + 0.14);
      b.rotation.x = -0.35;
      const base = k.box(0.46, 0.26, 0.04, k.mat(C.gold), x, 0.515, Z0 + 0.115);
      base.rotation.x = -0.35;
      base.updateMatrix();
      g.add(base, b);
      this.interactables.push({ targets: [b], label: () => title, range: 3, onSelect: act, glow: [base] });
    };
    btn("◀", -7.6, () => this.setSlide(this.slide - 1), "Алдыңғы слайд");
    btn("ҚОСУ", -6.9, () => this.toggleBoard(), "Тақтаны қосу / өшіру");
    btn("▶", -6.2, () => this.setSlide(this.slide + 1), "Келесі слайд");
    this.interactables.push({
      targets: [screen],
      label: () => (this.boardOn ? "Тақта · келесі слайд" : "Интерактивті тақтаны қосу"),
      range: 4.5,
      onSelect: () => (this.boardOn ? this.setSlide(this.slide + 1) : this.toggleBoard()),
    });

    // teacher desk, chair, globe, journal
    const td = new THREE.Group();
    td.position.set(-4.2, 0, -9.2);
    td.add(k.box(1.5, 0.06, 0.75, k.mat(C.woodDark), 0, 0.76, 0), k.box(1.5, 0.7, 0.04, k.mat(C.woodDark), 0, 0.38, 0.35), k.box(0.04, 0.73, 0.72, k.mat(C.woodDark), -0.73, 0.37, 0), k.box(0.04, 0.73, 0.72, k.mat(C.woodDark), 0.73, 0.37, 0));
    td.add(k.box(0.5, 0.45, 0.5, k.mat(C.emerald), 0.1, 0.45, -0.75));
    const journal = k.box(0.32, 0.03, 0.24, k.mat(C.wine), -0.35, 0.805, 0.05);
    td.add(journal);
    this.globe = new THREE.Mesh(k.track(new THREE.SphereGeometry(0.15, 16, 12)), k.mat("#4A88B8"));
    this.globe.position.set(0.45, 1.0, 0);
    const land = new THREE.Mesh(k.track(new THREE.SphereGeometry(0.152, 10, 8, 0, 2, 0.6, 1.4)), k.mat("#7FA35B"));
    this.globe.add(land);
    td.add(this.globe, k.box(0.04, 0.12, 0.04, k.mat(C.gold), 0.45, 0.84, 0));
    g.add(td);
    this.blockers.push({ x0: -5.1, x1: -3.3, z0: -10.2, z1: -8.7 });
    this.interactables.push({ targets: [this.globe], label: () => "Глобус", range: 2.6, onSelect: () => { this.globeSpin = 6; this.env.info("Глобус: Қазақстанды тауып көрсетіңіз — дүниетану сабағына пайдалы құрал."); } });
    this.interactables.push({ targets: [journal], label: () => "Сынып журналы", range: 2.6, onSelect: () => this.env.info("Сынып журналы: бүгін 6 оқушы қатысып отыр. Сабақ жоспары: көбейтудің мағынасы, ауыстырымдылық қасиеті, рефлексия.") });

    // bookshelf on the back wall
    const shelf = new THREE.Group();
    shelf.position.set(-7, 0, -0.55);
    shelf.add(k.box(3.2, 1.6, 0.4, k.mat(C.wood), 0, 0.8, 0));
    const books: { x: number; y: number; z: number; sy?: number }[] = [];
    const bookColors = [C.wine, C.emerald, "#2D3A4A", C.gold, "#8A4E3B"];
    for (const y of [0.45, 1.05]) for (let x = -1.45; x < 1.45; x += 0.07) books.push({ x, y, z: -0.12, sy: 0.85 + Math.abs((x * 31) % 0.2) });
    bookColors.forEach((col, ci) => shelf.add(instanced(k, new THREE.BoxGeometry(0.055, 0.38, 0.26), k.mat(col), books.filter((_, i) => i % bookColors.length === ci))));
    g.add(shelf);
    this.blockers.push({ x0: -8.7, x1: -5.3, z0: -1.0, z1: -0.3 });
    this.interactables.push({ targets: [shelf], label: () => "Кітап сөресі", range: 2.6, onSelect: () => this.env.info("Кітап сөресі: «Әліппе», «Ана тілі», «Математика», «Дүниетану» оқулықтары және ертегілер жинағы.") });

    // posters on the corridor-side wall
    const poster = (title: string, lines: string[], z: number, accent: string) => {
      const tex = k.canvasTexture(512, 640, (ctx, w, h) => {
        ctx.fillStyle = "#FFFDF8";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = accent;
        ctx.fillRect(0, 0, w, 110);
        ctx.fillStyle = "#F2EDE2";
        ctx.font = '600 44px "Noto Serif", Georgia';
        ctx.textAlign = "center";
        ctx.fillText(title, w / 2, 72);
        ctx.fillStyle = C.graphite;
        ctx.font = '500 34px "Noto Sans", Arial';
        lines.forEach((l, i) => ctx.fillText(l, w / 2, 180 + i * 60));
      });
      const m = new THREE.Mesh(k.track(new THREE.PlaneGeometry(0.9, 1.12)), k.track(new THREE.MeshLambertMaterial({ map: tex })));
      m.rotation.y = -Math.PI / 2;
      m.position.set(X1 - 0.02, 1.7, z);
      g.add(m);
    };
    poster("Көбейту кестесі", ["2 × 2 = 4", "2 × 3 = 6", "3 × 3 = 9", "3 × 4 = 12", "4 × 4 = 16", "5 × 5 = 25", "…"], -8.5, C.emerald);
    poster("Сынып ережесі", ["Бір-бірімізді", "тыңдаймыз", "Қол көтеріп", "сөйлейміз", "Қателесуден", "қорықпаймыз"], -6.2, C.wine);

    // pupil desks (3 rows × 2 columns), chairs, notebooks
    const deskGeo = new THREE.BoxGeometry(1.2, 0.05, 0.55);
    const legGeo = new THREE.BoxGeometry(0.05, 0.66, 0.05);
    const seatGeo = new THREE.BoxGeometry(0.4, 0.04, 0.38);
    const backGeo = new THREE.BoxGeometry(0.4, 0.38, 0.04);
    const desks: { x: number; z: number }[] = [];
    for (const x of [-8.6, -5.2]) for (const z of [-7.6, -5.4, -3.2]) desks.push({ x, z });
    g.add(instanced(k, deskGeo, k.mat("#D9C3A0"), desks.map((d) => ({ x: d.x, y: 0.69, z: d.z }))));
    g.add(instanced(k, legGeo, k.mat(C.graphite), desks.flatMap((d) => [[-0.55, -0.22], [0.55, -0.22], [-0.55, 0.22], [0.55, 0.22]].map(([dx, dz]) => ({ x: d.x + dx, y: 0.33, z: d.z + dz })))));
    const seats = desks.flatMap((d) => [-0.3, 0.3].map((dx) => ({ x: d.x + dx, z: d.z + 0.62 })));
    g.add(instanced(k, seatGeo, k.mat(C.emerald), seats.map((s) => ({ x: s.x, y: 0.4, z: s.z }))));
    g.add(instanced(k, backGeo, k.mat(C.emerald), seats.map((s) => ({ x: s.x, y: 0.62, z: s.z + 0.2 }))));
    g.add(instanced(k, new THREE.BoxGeometry(0.04, 0.4, 0.04), k.mat(C.graphite), seats.map((s) => ({ x: s.x, y: 0.2, z: s.z }))));
    g.add(instanced(k, new THREE.BoxGeometry(0.22, 0.012, 0.3), k.mat("#FFFFFF"), seats.map((s, i) => ({ x: s.x + (i % 2 ? -0.02 : 0.02), y: 0.72, z: s.z - 0.75, ry: (i % 3) * 0.08 - 0.08 }))));
    g.add(instanced(k, new THREE.BoxGeometry(0.16, 0.03, 0.06), k.mat(C.wine), seats.filter((_, i) => i % 3 === 0).map((s) => ({ x: s.x + 0.15, y: 0.73, z: s.z - 0.85 }))));
    for (const d of desks) this.blockers.push({ x0: d.x - 0.68, x1: d.x + 0.68, z0: d.z - 0.32, z1: d.z + 0.88 });

    // seated pupils — Әлия sits in the middle row, left column
    const seatFor = [
      { look: 0, seat: seats[2] }, // Әлия (x -8.9, z -4.78)
      { look: 1, seat: seats[3] },
      { look: 2, seat: seats[0] },
      { look: 3, seat: seats[7] },
      { look: 4, seat: seats[8] },
      { look: 5, seat: seats[11] },
    ];
    const upper: ("Writing" | "LookingAround" | "Idle" | "Talking")[] = ["Idle", "Writing", "LookingAround", "Writing", "Talking", "Idle"];
    seatFor.forEach(({ look, seat }, i) => {
      const s = this.addStudent(look, new THREE.Vector3(seat.x, 0, seat.z), g);
      s.root.rotation.y = Math.PI;
      s.setLower("Sitting", 0);
      s.setUpper(upper[i], 0);
      this.seated.push(s);
      if (i === 0) this.alia = s;
      else this.studentInteract(s, () => `${s.look.name}: «Сәлеметсіз бе, апай!»`);
    });
    // notebook of Әлия with the mistake
    const nb = k.canvasTexture(256, 320, (ctx, w, h) => {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#B8CCE0";
      for (let y = 40; y < h; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.fillStyle = "#2B4C7E";
      ctx.font = '500 34px "Noto Sans", Arial';
      ctx.fillText("3 × 4 = 7 ?", 30, 110);
      ctx.fillText("2 × 5 = 10", 30, 170);
    });
    const nbMesh = new THREE.Mesh(k.track(new THREE.PlaneGeometry(0.24, 0.3)), k.track(new THREE.MeshLambertMaterial({ map: nb })));
    nbMesh.rotation.x = -Math.PI / 2;
    nbMesh.position.set(seats[2].x + 0.02, 0.725, seats[2].z - 0.76);
    g.add(nbMesh);
    this.interactables.push({ targets: [nbMesh], label: () => "Әлияның дәптері", range: 2.4, onSelect: () => this.env.info("Әлияның дәптері: «3 × 4 = 7 ?» деп жазылған. Оқушы көбейтудің орнына қосып қойған сияқты.") });

    // the talk button above Әлия (billboard, visible while she raises her hand)
    const talkTex = k.canvasTexture(512, 160, (ctx, w, h) => {
      ctx.fillStyle = C.wine;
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
    this.talkButton = new THREE.Mesh(k.track(new THREE.PlaneGeometry(0.62, 0.2)), k.track(new THREE.MeshBasicMaterial({ map: talkTex, transparent: true, depthTest: false })));
    this.talkButton.renderOrder = 10;
    this.talkButton.visible = false;
    g.add(this.talkButton);
    this.interactables.push({
      targets: [this.talkButton],
      label: () => "Әлиямен сөйлесу",
      range: 2.4,
      enabled: () => !!this.talkButton?.visible,
      onSelect: () => this.env.onTalk(),
    });
    if (this.alia) {
      const alia = this.alia;
      this.interactables.push({
        targets: [alia.root],
        label: () => (this.talkButton?.visible ? "Әлия қолын көтеріп отыр" : "Әлия"),
        range: 2.4,
        onSelect: () => (this.talkButton?.visible ? this.env.onTalk() : this.env.info("Әлия: «Апай, мен есеп шығарып отырмын.»")),
      });
    }
    this.env.audio.loop("murmur", this.seated[4].root, 0.22, 2, 1.7);
  }

  private studentInteract(s: Student, text: () => string) {
    this.interactables.push({
      targets: [s.root],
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
    const s = new Student(this.kit, STUDENT_LOOKS[lookIndex % STUDENT_LOOKS.length], this.glb);
    s.root.position.copy(at);
    s.setLower("Walking", 0);
    s.setUpper("WalkArms", 0);
    parent.add(s.root);
    this.students.push(s);
    return s;
  }

  private skyWindowTexture() {
    return this.kit.canvasTexture(256, 256, (ctx, w, h) => {
      const grd = ctx.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, "#BFDDF4");
      grd.addColorStop(0.65, "#EAF3F8");
      grd.addColorStop(1, "#C9DDB4");
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(110,150,95,0.85)";
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(20 + i * 46, h * 0.86, 30 + (i % 3) * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    });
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
      ctx.fillStyle = "#1E2321";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#8C958F";
      ctx.font = '500 34px "Noto Sans", Arial';
      ctx.textAlign = "center";
      ctx.fillText("Интерактивті тақта өшірулі", w / 2, h / 2 - 10);
      ctx.font = '400 26px "Noto Sans", Arial';
      ctx.fillText("Қосу үшін тақтаны немесе «ҚОСУ» батырмасын басыңыз", w / 2, h / 2 + 36);
      return;
    }
    const s = SLIDES[this.slide];
    ctx.fillStyle = "#FBF8F1";
    ctx.fillRect(0, 0, w, h);
    drawOrnamentStrip(ctx, w, 36, C.gold, C.emerald);
    ctx.fillStyle = C.emerald;
    ctx.textAlign = "center";
    ctx.font = '600 58px "Noto Serif", Georgia';
    ctx.fillText(s.title, w / 2, 120);
    if (s.body === "apples") {
      for (let gi = 0; gi < 3; gi++) {
        const gx = 190 + gi * 320;
        ctx.strokeStyle = C.gold;
        ctx.lineWidth = 4;
        roundRect(ctx, gx - 120, 170, 240, 190, 24);
        ctx.stroke();
        for (let a = 0; a < 4; a++) {
          const ax = gx - 55 + (a % 2) * 110;
          const ay = 225 + Math.floor(a / 2) * 85;
          ctx.fillStyle = "#C2453F";
          ctx.beginPath();
          ctx.arc(ax, ay, 30, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#4F7D45";
          ctx.fillRect(ax - 3, ay - 44, 6, 16);
        }
      }
    } else {
      ctx.fillStyle = C.wine;
      ctx.font = '600 64px "Noto Sans", Arial';
      ctx.fillText(s.body, w / 2, 270);
    }
    ctx.fillStyle = C.graphite;
    ctx.font = '400 32px "Noto Sans", Arial';
    ctx.textAlign = "center";
    const lines: string[] = [];
    let line = "";
    for (const word of s.sub.split(" ")) {
      const t = line ? `${line} ${word}` : word;
      if (ctx.measureText(t).width > w - 140 && line) {
        lines.push(line);
        line = word;
      } else line = t;
    }
    lines.push(line);
    lines.forEach((l, i) => ctx.fillText(l, w / 2, 430 + i * 44));
    ctx.fillStyle = "#8C958F";
    ctx.font = '500 24px "Noto Sans", Arial';
    ctx.fillText(`${this.slide + 1} / ${SLIDES.length}`, w - 70, h - 26);
  }

  // ── per-frame ─────────────────────────────────────────────────────────
  update(dt: number, time: number, camera: THREE.Camera) {
    for (const d of this.doors) d.update(dt);
    for (const s of this.swaying) {
      if (!s.obj.parent?.parent?.visible) continue;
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
      for (const c of this.clouds) {
        c.position.x += dt * 0.8;
        if (c.position.x > 130) c.position.x = -130;
      }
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
