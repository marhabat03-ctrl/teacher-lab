import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Kit } from "./kit";

/**
 * Pupils. Until real GLB models are ready, each pupil is a light procedural rig
 * (≈ 1.4 m, a few hundred triangles) whose joints are animated by AnimationClips
 * played through THREE.AnimationMixer — the same API a skinned GLB uses, so the
 * placeholders can be swapped for GLB models later (see STUDENT_GLB_URL).
 *
 * Lower body (Stand / Walking / Sitting) and upper body (Idle / Talking / RaisingHand /
 * LookingAround / Writing / HeadDown / Cheer) are separate clips touching different
 * joints, so they combine: e.g. Sitting + RaisingHand.
 */

/** Put a GLB URL here (e.g. "/vr/student.glb") to replace the procedural pupils. */
export const STUDENT_GLB_URL: string | null = null;

export type LowerAnim = "Stand" | "Walking" | "Sitting";
export type UpperAnim = "Idle" | "WalkArms" | "Talking" | "RaisingHand" | "LookingAround" | "Writing" | "HeadDown" | "Cheer";

export interface StudentLook {
  name: string;
  girl: boolean;
  skin: string;
  hair: string;
  shirt: string;
  vest: string;
  legs: string;
  scale?: number;
}

type Key = [number, number, number, number]; // t, euler x, y, z

const qv = new THREE.Quaternion();
const ev = new THREE.Euler();
function rotTrack(node: string, keys: Key[]): THREE.QuaternionKeyframeTrack {
  const times: number[] = [];
  const values: number[] = [];
  for (const [t, x, y, z] of keys) {
    times.push(t);
    qv.setFromEuler(ev.set(x, y, z));
    values.push(qv.x, qv.y, qv.z, qv.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${node}.quaternion`, times, values);
}
function posTrack(node: string, keys: [number, number, number, number][]): THREE.VectorKeyframeTrack {
  return new THREE.VectorKeyframeTrack(`${node}.position`, keys.map((k) => k[0]), keys.flatMap((k) => [k[1], k[2], k[3]]));
}
const still = (node: string, x: number, y: number, z: number, dur: number) => rotTrack(node, [[0, x, y, z], [dur, x, y, z]]);

const HIP_Y = 0.68;
const ARM_REST = 0.09;

let CLIPS: Record<LowerAnim | UpperAnim, THREE.AnimationClip> | null = null;

export function studentClips(): Record<LowerAnim | UpperAnim, THREE.AnimationClip> {
  if (CLIPS) return CLIPS;
  const restArms = (d: number) => [
    rotTrack("armL", [[0, 0.02, 0, ARM_REST], [d / 2, -0.03, 0, ARM_REST + 0.03], [d, 0.02, 0, ARM_REST]]),
    rotTrack("armR", [[0, -0.02, 0, -ARM_REST], [d / 2, 0.03, 0, -ARM_REST - 0.03], [d, -0.02, 0, -ARM_REST]]),
    still("elbowL", -0.18, 0, 0, d),
    still("elbowR", -0.18, 0, 0, d),
  ];
  CLIPS = {
    // ── lower body ──
    Stand: new THREE.AnimationClip("Stand", 2, [
      posTrack("hips", [[0, 0, HIP_Y, 0], [2, 0, HIP_Y, 0]]),
      still("legL", 0, 0, 0, 2), still("legR", 0, 0, 0, 2), still("kneeL", 0, 0, 0, 2), still("kneeR", 0, 0, 0, 2),
    ]),
    Walking: new THREE.AnimationClip("Walking", 1, [
      posTrack("hips", [[0, 0, HIP_Y, 0], [0.25, 0, HIP_Y + 0.02, 0], [0.5, 0, HIP_Y, 0], [0.75, 0, HIP_Y + 0.02, 0], [1, 0, HIP_Y, 0]]),
      rotTrack("legL", [[0, -0.42, 0, 0], [0.5, 0.42, 0, 0], [1, -0.42, 0, 0]]),
      rotTrack("legR", [[0, 0.42, 0, 0], [0.5, -0.42, 0, 0], [1, 0.42, 0, 0]]),
      rotTrack("kneeL", [[0, 0.08, 0, 0], [0.25, 0.15, 0, 0], [0.6, 0.65, 0, 0], [0.8, 0.3, 0, 0], [1, 0.08, 0, 0]]),
      rotTrack("kneeR", [[0, 0.65, 0, 0], [0.1, 0.65, 0, 0], [0.3, 0.3, 0, 0], [0.5, 0.08, 0, 0], [0.75, 0.15, 0, 0], [1, 0.65, 0, 0]]),
    ]),
    Sitting: new THREE.AnimationClip("Sitting", 4, [
      posTrack("hips", [[0, 0, 0.44, -0.02], [4, 0, 0.44, -0.02]]),
      rotTrack("legL", [[0, -1.52, 0, 0.04], [2, -1.5, 0, 0.06], [4, -1.52, 0, 0.04]]),
      rotTrack("legR", [[0, -1.52, 0, -0.04], [2.4, -1.54, 0, -0.06], [4, -1.52, 0, -0.04]]),
      rotTrack("kneeL", [[0, 1.48, 0, 0], [2, 1.38, 0, 0], [4, 1.48, 0, 0]]),
      rotTrack("kneeR", [[0, 1.48, 0, 0], [1.4, 1.52, 0, 0], [4, 1.48, 0, 0]]),
    ]),
    // ── upper body ──
    Idle: new THREE.AnimationClip("Idle", 4, [
      rotTrack("spine", [[0, 0, 0, 0], [2, 0.03, 0, 0], [4, 0, 0, 0]]),
      rotTrack("head", [[0, 0.02, 0, 0], [1.3, 0, 0.12, 0], [2.6, 0.04, -0.06, 0], [4, 0.02, 0, 0]]),
      ...restArms(4),
    ]),
    WalkArms: new THREE.AnimationClip("WalkArms", 1, [
      rotTrack("spine", [[0, 0.04, 0.03, 0], [0.5, 0.04, -0.03, 0], [1, 0.04, 0.03, 0]]),
      rotTrack("head", [[0, -0.03, 0, 0], [1, -0.03, 0, 0]]),
      rotTrack("armL", [[0, 0.38, 0, ARM_REST], [0.5, -0.38, 0, ARM_REST], [1, 0.38, 0, ARM_REST]]),
      rotTrack("armR", [[0, -0.38, 0, -ARM_REST], [0.5, 0.38, 0, -ARM_REST], [1, -0.38, 0, -ARM_REST]]),
      still("elbowL", -0.35, 0, 0, 1), still("elbowR", -0.35, 0, 0, 1),
    ]),
    Talking: new THREE.AnimationClip("Talking", 3, [
      rotTrack("spine", [[0, 0, 0.04, 0], [1.5, 0.02, -0.05, 0], [3, 0, 0.04, 0]]),
      rotTrack("head", [[0, 0, 0, 0], [0.4, 0.1, 0.05, 0], [0.8, 0, 0.08, 0], [1.3, 0.08, -0.04, 0.05], [1.9, -0.02, -0.08, 0], [2.4, 0.09, 0, 0], [3, 0, 0, 0]]),
      rotTrack("armR", [[0, -0.55, 0, -0.25], [0.7, -0.85, 0.2, -0.35], [1.4, -0.5, -0.1, -0.2], [2.2, -0.8, 0.1, -0.3], [3, -0.55, 0, -0.25]]),
      rotTrack("elbowR", [[0, -1.0, 0, 0], [0.7, -1.3, 0, 0], [1.4, -0.9, 0, 0], [2.2, -1.25, 0, 0], [3, -1.0, 0, 0]]),
      rotTrack("armL", [[0, 0, 0, ARM_REST], [1.6, -0.35, 0, 0.2], [3, 0, 0, ARM_REST]]),
      rotTrack("elbowL", [[0, -0.2, 0, 0], [1.6, -0.8, 0, 0], [3, -0.2, 0, 0]]),
    ]),
    RaisingHand: new THREE.AnimationClip("RaisingHand", 2.4, [
      rotTrack("spine", [[0, 0.02, 0, 0.05], [1.2, 0.02, 0.04, 0.07], [2.4, 0.02, 0, 0.05]]),
      rotTrack("head", [[0, -0.12, 0.08, 0], [1.2, -0.1, -0.05, 0], [2.4, -0.12, 0.08, 0]]),
      rotTrack("armR", [[0, 0, 0, -2.86], [0.6, 0.05, 0, -2.95], [1.2, 0, 0, -2.84], [1.8, 0.05, 0, -2.95], [2.4, 0, 0, -2.86]]),
      rotTrack("elbowR", [[0, -0.2, 0, 0], [1.2, -0.32, 0, 0], [2.4, -0.2, 0, 0]]),
      still("armL", -0.4, 0, 0.12, 2.4), still("elbowL", -1.1, 0, 0, 2.4),
    ]),
    LookingAround: new THREE.AnimationClip("LookingAround", 6, [
      rotTrack("spine", [[0, 0, 0, 0], [1.5, 0, 0.12, 0], [3, 0, 0.12, 0], [4.5, 0, -0.1, 0], [6, 0, 0, 0]]),
      rotTrack("head", [[0, 0, 0, 0], [1.2, -0.05, 0.65, 0], [2.6, 0.05, 0.6, 0], [3.4, -0.05, -0.1, 0], [4.6, 0, -0.6, 0], [6, 0, 0, 0]]),
      ...restArms(6),
    ]),
    Writing: new THREE.AnimationClip("Writing", 2, [
      still("spine", 0.16, 0, 0, 2),
      rotTrack("head", [[0, 0.42, 0, 0], [1, 0.45, 0.06, 0], [2, 0.42, 0, 0]]),
      rotTrack("armR", [[0, -1.05, 0, -0.1], [0.25, -1.08, 0, -0.04], [0.5, -1.05, 0, -0.12], [0.75, -1.1, 0, -0.05], [1, -1.05, 0, -0.1], [1.5, -1.08, 0, -0.03], [2, -1.05, 0, -0.1]]),
      still("elbowR", -0.95, 0, 0, 2),
      still("armL", -0.85, 0, 0.25, 2), still("elbowL", -1.25, 0, 0, 2),
    ]),
    HeadDown: new THREE.AnimationClip("HeadDown", 3, [
      still("spine", 0.14, 0, 0, 3),
      rotTrack("head", [[0, 0.5, 0, 0], [1.5, 0.55, -0.08, 0], [3, 0.5, 0, 0]]),
      still("armL", -0.5, 0, 0.1, 3), still("armR", -0.5, 0, -0.1, 3),
      still("elbowL", -0.7, 0, 0, 3), still("elbowR", -0.7, 0, 0, 3),
    ]),
    Cheer: new THREE.AnimationClip("Cheer", 1.2, [
      rotTrack("spine", [[0, -0.05, 0, 0], [0.6, -0.08, 0, 0], [1.2, -0.05, 0, 0]]),
      rotTrack("head", [[0, -0.15, 0, 0], [0.6, -0.1, 0.1, 0], [1.2, -0.15, 0, 0]]),
      rotTrack("armR", [[0, 0, 0, -2.5], [0.3, 0, 0, -2.75], [0.6, 0, 0, -2.5], [0.9, 0, 0, -2.75], [1.2, 0, 0, -2.5]]),
      rotTrack("armL", [[0, 0, 0, 2.5], [0.3, 0, 0, 2.75], [0.6, 0, 0, 2.5], [0.9, 0, 0, 2.75], [1.2, 0, 0, 2.5]]),
      still("elbowL", -0.3, 0, 0, 1.2), still("elbowR", -0.3, 0, 0, 1.2),
    ]),
  };
  return CLIPS;
}

/** Shared low-poly geometries for all procedural pupils. */
class Parts {
  head = new THREE.SphereGeometry(0.13, 14, 10);
  hairCap = new THREE.SphereGeometry(0.138, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  bun = new THREE.SphereGeometry(0.055, 8, 6);
  eye = new THREE.SphereGeometry(0.016, 6, 4);
  torso = new THREE.CapsuleGeometry(0.135, 0.2, 4, 10);
  collar = new THREE.BoxGeometry(0.16, 0.05, 0.1);
  upperArm = new THREE.CapsuleGeometry(0.045, 0.14, 3, 8);
  foreArm = new THREE.CapsuleGeometry(0.04, 0.13, 3, 8);
  hand = new THREE.SphereGeometry(0.048, 8, 6);
  thigh = new THREE.CapsuleGeometry(0.062, 0.2, 3, 8);
  shin = new THREE.CapsuleGeometry(0.052, 0.2, 3, 8);
  shoe = new THREE.BoxGeometry(0.1, 0.06, 0.18);
  skirt = new THREE.CylinderGeometry(0.15, 0.23, 0.24, 12, 1, true);
  constructor(kit: Kit) {
    for (const g of Object.values(this)) kit.track(g as THREE.BufferGeometry);
  }
}
let PARTS: { kit: Kit; parts: Parts } | null = null;
function parts(kit: Kit) {
  if (!PARTS || PARTS.kit !== kit) PARTS = { kit, parts: new Parts(kit) };
  return PARTS.parts;
}

function pivot(name: string, parent: THREE.Object3D, x: number, y: number, z: number) {
  const o = new THREE.Group();
  o.name = name;
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}

type BakePart = [THREE.BufferGeometry, string, number, number, number, number?];

let VMAT: { kit: Kit; m: THREE.MeshLambertMaterial; blobG: THREE.CircleGeometry; blobM: THREE.MeshBasicMaterial } | null = null;
function shared(kit: Kit) {
  if (!VMAT || VMAT.kit !== kit) {
    VMAT = {
      kit,
      m: kit.track(new THREE.MeshLambertMaterial({ vertexColors: true })),
      blobG: kit.track(new THREE.CircleGeometry(0.32, 16)),
      blobM: kit.track(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false })),
    };
  }
  return VMAT;
}
const vertexMaterial = (kit: Kit) => shared(kit).m;
const blobGeo = (kit: Kit) => shared(kit).blobG;
const blobMat = (kit: Kit) => shared(kit).blobM;

/**
 * Bakes several primitives (with their colours) into ONE vertex-coloured mesh per
 * joint, so a pupil costs ~10 draw calls instead of ~20 — important on Quest.
 */
function attach(kit: Kit, parent: THREE.Object3D, mat: THREE.Material, list: BakePart[]) {
  const col = new THREE.Color();
  const geos = list.map(([g, color, x, y, z, rx]) => {
    const c = g.clone();
    if (rx) c.rotateX(rx);
    c.translate(x, y, z);
    col.set(color).convertSRGBToLinear();
    const n = c.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) arr.set([col.r, col.g, col.b], i * 3);
    c.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    return c;
  });
  const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
  if (geos.length > 1) geos.forEach((g) => g.dispose());
  if (!merged) return;
  kit.track(merged);
  const mesh = new THREE.Mesh(merged, mat);
  parent.add(mesh);
}

export class Student {
  readonly root = new THREE.Group();
  readonly mixer: THREE.AnimationMixer;
  /** Head anchor for speech bubbles / buttons. */
  readonly headTop = new THREE.Object3D();
  readonly look: StudentLook;
  lowerName: LowerAnim | null = null;
  upperName: UpperAnim | null = null;
  private lower: THREE.AnimationAction | null = null;
  private upper: THREE.AnimationAction | null = null;
  private glbClips: THREE.AnimationClip[] | null = null;
  private tempo: number;

  constructor(kit: Kit, look: StudentLook, glb?: GLTF | null) {
    this.look = look;
    this.root.name = `student:${look.name}`;
    this.tempo = 0.88 + Math.random() * 0.24;
    if (glb) {
      this.buildFromGlb(glb);
    } else {
      this.buildProcedural(kit);
    }
    this.root.scale.setScalar(look.scale ?? 1);
    this.headTop.position.set(0, 1.55, 0);
    this.root.add(this.headTop);
    this.mixer = new THREE.AnimationMixer(this.root);
  }

  private buildProcedural(kit: Kit) {
    const P = parts(kit);
    const { look } = this;
    const mat = vertexMaterial(kit);
    const shoe = "#2a2523";
    const eye = "#1d1b1a";

    const hips = pivot("hips", this.root, 0, HIP_Y, 0);
    const spine = pivot("spine", hips, 0, 0.02, 0);
    attach(kit, spine, mat, [[P.torso, look.vest, 0, 0.22, 0], [P.collar, look.shirt, 0, 0.45, 0.01]]);
    const head = pivot("head", spine, 0, 0.48, 0);
    attach(kit, head, mat, [
      [P.head, look.skin, 0, 0.13, 0],
      [P.hairCap, look.hair, 0, 0.145, -0.012, -0.25],
      [P.eye, eye, -0.045, 0.14, 0.118],
      [P.eye, eye, 0.045, 0.14, 0.118],
      ...(look.girl ? ([[P.bun, look.hair, -0.12, 0.12, -0.05], [P.bun, look.hair, 0.12, 0.12, -0.05]] as BakePart[]) : []),
    ]);
    if (look.girl) attach(kit, hips, mat, [[P.skirt, look.vest, 0, -0.06, 0]]);
    for (const side of [1, -1] as const) {
      const L = side === 1 ? "L" : "R";
      const arm = pivot(`arm${L}`, spine, 0.19 * side, 0.4, 0);
      attach(kit, arm, mat, [[P.upperArm, look.shirt, 0, -0.1, 0]]);
      const elbow = pivot(`elbow${L}`, arm, 0, -0.22, 0);
      attach(kit, elbow, mat, [[P.foreArm, look.shirt, 0, -0.09, 0], [P.hand, look.skin, 0, -0.2, 0]]);
      const leg = pivot(`leg${L}`, hips, 0.08 * side, -0.02, 0);
      attach(kit, leg, mat, [[P.thigh, look.legs, 0, -0.16, 0]]);
      const knee = pivot(`knee${L}`, leg, 0, -0.33, 0);
      attach(kit, knee, mat, [[P.shin, look.girl ? look.skin : look.legs, 0, -0.14, 0], [P.shoe, shoe, 0, -0.3, 0.035]]);
    }
    // soft contact shadow
    const blob = new THREE.Mesh(blobGeo(kit), blobMat(kit));
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.012;
    blob.renderOrder = 1;
    this.root.add(blob);
  }

  private buildFromGlb(glb: GLTF) {
    // Clone keeps skeletons intact for skinned meshes.
    void import("three/examples/jsm/utils/SkeletonUtils.js").then(({ clone }) => {
      const scene = clone(glb.scene);
      this.root.add(scene);
    });
    this.glbClips = glb.animations;
  }

  /** Lower-body animation (with GLB models: the full-body clip of the same name). */
  setLower(name: LowerAnim, fade = 0.4) {
    if (this.lowerName === name) return;
    this.lowerName = name;
    if (this.glbClips) return this.playGlb();
    this.lower = this.swap(this.lower, studentClips()[name], fade);
  }

  setUpper(name: UpperAnim, fade = 0.4) {
    if (this.upperName === name) return;
    this.upperName = name;
    if (this.glbClips) return this.playGlb();
    this.upper = this.swap(this.upper, studentClips()[name], fade);
  }

  private swap(old: THREE.AnimationAction | null, clip: THREE.AnimationClip, fade: number) {
    const next = this.mixer.clipAction(clip);
    next.reset();
    next.timeScale = this.tempo;
    // Start at a random phase so pupils never move in unison.
    next.time = Math.random() * clip.duration;
    next.setEffectiveWeight(1);
    next.play();
    if (old && old !== next) {
      if (fade > 0) {
        next.fadeIn(fade);
        old.fadeOut(fade);
      } else old.stop();
    }
    return next;
  }

  private playGlb() {
    const want = this.upperName && !["Idle", "WalkArms"].includes(this.upperName) ? this.upperName : this.lowerName === "Stand" ? "Idle" : this.lowerName;
    const clip = this.glbClips?.find((c) => c.name === want) ?? this.glbClips?.[0];
    if (!clip) return;
    this.lower = this.swap(this.lower, clip, 0.4);
  }

  update(dt: number) {
    this.mixer.update(dt);
  }

  /** World position just above the pupil's head (follows sitting/standing). */
  aboveHead(target: THREE.Vector3, lift = 0.42) {
    const h = this.root.getObjectByName("head");
    if (h) {
      h.getWorldPosition(target);
      target.y += lift * this.root.scale.y;
      return target;
    }
    return this.headTop.getWorldPosition(target);
  }
}

/** Optional GLB template (null when no model is configured or loading fails). */
export async function loadStudentGlb(): Promise<GLTF | null> {
  if (!STUDENT_GLB_URL) return null;
  try {
    const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
    return await new GLTFLoader().loadAsync(STUDENT_GLB_URL);
  } catch {
    return null;
  }
}

export const STUDENT_LOOKS: StudentLook[] = [
  { name: "Әлия", girl: true, skin: "#E6B994", hair: "#2B1B14", shirt: "#F7F4EE", vest: "#542C36", legs: "#3A2C2E" },
  { name: "Нұрлан", girl: false, skin: "#D9A57E", hair: "#1E1612", shirt: "#F7F4EE", vest: "#183B31", legs: "#25302C" },
  { name: "Аружан", girl: true, skin: "#EDC3A0", hair: "#3B2419", shirt: "#F7F4EE", vest: "#183B31", legs: "#2C2A2A" },
  { name: "Ерасыл", girl: false, skin: "#C99572", hair: "#16110E", shirt: "#EEF1F4", vest: "#2D3A4A", legs: "#262B33" },
  { name: "Дана", girl: true, skin: "#E3B08A", hair: "#4A2E1F", shirt: "#F7F4EE", vest: "#2D3A4A", legs: "#2A2A30" },
  { name: "Әли", girl: false, skin: "#D4A07A", hair: "#241A14", shirt: "#F3F0EA", vest: "#542C36", legs: "#2E2729" },
  { name: "Айсұлу", girl: true, skin: "#E8BC98", hair: "#2A1A12", shirt: "#F7F4EE", vest: "#3B4A3F", legs: "#2B2B2B" },
  { name: "Тимур", girl: false, skin: "#CF9B76", hair: "#1A130F", shirt: "#EEF1F4", vest: "#183B31", legs: "#24302B" },
];
