import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Kit } from "./kit";
import type { CharacterAsset } from "./assets";

/**
 * Pupils (7–8 years old, ≈1.25–1.35 m).
 *
 * Default: a procedural, anatomically proportioned SkinnedMesh with a Mixamo-style
 * skeleton (Hips, Spine, Spine1, Spine2, Neck, Head, Left/Right Shoulder, Arm, ForeArm,
 * Hand, UpLeg, Leg, Foot, ToeBase). Smooth skin weights give clean elbows and knees;
 * the head carries real eyeballs, blinking eyelids, painted brows/lips, ears, nose and
 * sculpted hair (braids with bows, ponytail, bob, short cuts); clothes are a school
 * uniform (shirt, vest / pinafore, skirt or trousers, tights, leather shoes).
 *
 * When a GLB is configured in /vr/models/manifest.json (see assets.ts) the pupil uses
 * that model and its own animation clips instead — nothing here pretends a model exists.
 *
 * Lower body (Stand / Walking / Sitting) and upper body (Idle / Talking / RaisingHand /
 * LookingAround / Writing / HeadDown / Cheer) are separate clips on disjoint bones, so
 * they combine — e.g. Sitting + RaisingHand.
 */

export type LowerAnim = "Stand" | "Walking" | "Sitting";
export type UpperAnim = "Idle" | "WalkArms" | "Talking" | "RaisingHand" | "LookingAround" | "Writing" | "HeadDown" | "Cheer";
type HairStyle = "braids" | "ponytail" | "bob" | "short" | "side";

export interface StudentLook {
  name: string;
  girl: boolean;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  eyes: string;
  shirt: string;
  /** vest (boys) / pinafore dress (girls) */
  top: string;
  /** trousers (boys) / tights (girls) */
  legs: string;
  shoes: string;
  height: number;
}

// ── skeleton (rest pose: standing, arms down, facing +z, character's left = +x) ──
const BONES = [
  ["Hips", null, 0, 0.7, 0],
  ["Spine", "Hips", 0, 0.775, 0],
  ["Spine1", "Spine", 0, 0.86, 0],
  ["Spine2", "Spine1", 0, 0.945, 0],
  ["Neck", "Spine2", 0, 1.045, 0],
  ["Head", "Neck", 0, 1.1, 0.004],
  ["LeftShoulder", "Spine2", 0.03, 1.02, 0],
  ["LeftArm", "LeftShoulder", 0.152, 1.0, 0],
  ["LeftForeArm", "LeftArm", 0.152, 0.79, 0],
  ["LeftHand", "LeftForeArm", 0.152, 0.6, 0],
  ["RightShoulder", "Spine2", -0.03, 1.02, 0],
  ["RightArm", "RightShoulder", -0.152, 1.0, 0],
  ["RightForeArm", "RightArm", -0.152, 0.79, 0],
  ["RightHand", "RightForeArm", -0.152, 0.6, 0],
  ["LeftUpLeg", "Hips", 0.07, 0.665, 0],
  ["LeftLeg", "LeftUpLeg", 0.07, 0.355, 0.004],
  ["LeftFoot", "LeftLeg", 0.07, 0.068, -0.004],
  ["LeftToeBase", "LeftFoot", 0.07, 0.016, 0.1],
  ["RightUpLeg", "Hips", -0.07, 0.665, 0],
  ["RightLeg", "RightUpLeg", -0.07, 0.355, 0.004],
  ["RightFoot", "RightLeg", -0.07, 0.068, -0.004],
  ["RightToeBase", "RightFoot", -0.07, 0.016, 0.1],
] as const;
type BoneName = (typeof BONES)[number][0];
const BI = Object.fromEntries(BONES.map((b, i) => [b[0], i])) as Record<BoneName, number>;
const REST_POS = BONES.map((b) => new THREE.Vector3(b[2], b[3], b[4]));
/** Segment end of each bone (for skin weights). */
const SEG_END: Record<BoneName, [number, number, number]> = {
  Hips: [0, 0.775, 0],
  Spine: [0, 0.86, 0],
  Spine1: [0, 0.945, 0],
  Spine2: [0, 1.045, 0],
  Neck: [0, 1.1, 0],
  Head: [0, 1.3, 0],
  LeftShoulder: [0.152, 1.0, 0],
  LeftArm: [0.152, 0.79, 0],
  LeftForeArm: [0.152, 0.6, 0],
  LeftHand: [0.152, 0.48, 0],
  RightShoulder: [-0.152, 1.0, 0],
  RightArm: [-0.152, 0.79, 0],
  RightForeArm: [-0.152, 0.6, 0],
  RightHand: [-0.152, 0.48, 0],
  LeftUpLeg: [0.07, 0.355, 0],
  LeftLeg: [0.07, 0.068, 0],
  LeftFoot: [0.07, 0.016, 0.1],
  LeftToeBase: [0.07, 0.016, 0.16],
  RightUpLeg: [-0.07, 0.355, 0],
  RightLeg: [-0.07, 0.068, 0],
  RightFoot: [-0.07, 0.016, 0.1],
  RightToeBase: [-0.07, 0.016, 0.16],
};

// ── animation clips ──────────────────────────────────────────────────────
type E3 = [number, number, number];
type Key = [number, number, number, number];
const qv = new THREE.Quaternion();
const ev = new THREE.Euler();
function rotTrack(node: string, keys: Key[]) {
  const times: number[] = [];
  const values: number[] = [];
  for (const [t, x, y, z] of keys) {
    times.push(t);
    qv.setFromEuler(ev.set(x, y, z));
    values.push(qv.x, qv.y, qv.z, qv.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${node}.quaternion`, times, values);
}
const posTrack = (node: string, keys: Key[]) => new THREE.VectorKeyframeTrack(`${node}.position`, keys.map((k) => k[0]), keys.flatMap((k) => [k[1], k[2], k[3]]));
const loopKeys = (dur: number, frames: [number, ...E3][]): Key[] => {
  const k = frames.map(([t, x, y, z]) => [t * dur, x, y, z] as Key);
  if (k[k.length - 1][0] < dur) k.push([dur, ...frames[0].slice(1)] as Key);
  return k;
};

const HIP_Y = 0.7;
const SIT_Y = 0.43;
const ARM_REST = 0.07;
const UPPER: BoneName[] = ["Spine", "Spine1", "Spine2", "Neck", "Head", "LeftShoulder", "RightShoulder", "LeftArm", "RightArm", "LeftForeArm", "RightForeArm", "LeftHand", "RightHand"];
const LOWER: BoneName[] = ["Hips", "LeftUpLeg", "RightUpLeg", "LeftLeg", "RightLeg", "LeftFoot", "RightFoot"];
const REST: Partial<Record<BoneName, E3>> = {
  LeftArm: [0.03, 0, ARM_REST],
  RightArm: [0.03, 0, -ARM_REST],
  LeftForeArm: [-0.16, 0, 0],
  RightForeArm: [-0.16, 0, 0],
  LeftHand: [-0.08, 0, 0],
  RightHand: [-0.08, 0, 0],
};
/** Seated at a desk (top 0.60 m): forearms lie on the desk, hands turned in towards each other. */
const DESK: Partial<Record<BoneName, [number, ...E3][]>> = {
  Spine1: [[0, 0.1, 0, 0]],
  LeftArm: [[0, -1.0, -0.6, 0.3]],
  LeftForeArm: [[0, -1.6, -0.6, -0.8]],
  LeftHand: [[0, 0, 0, 0]],
  RightArm: [[0, -1.0, 0.6, -0.3]],
  RightForeArm: [[0, -1.6, 0.6, 0.8]],
  RightHand: [[0, 0, 0, 0]],
};

function clip(name: string, dur: number, bones: BoneName[], spec: Partial<Record<BoneName, [number, ...E3][]>>, hips?: [number, ...E3][]) {
  const tracks: THREE.KeyframeTrack[] = [];
  for (const b of bones) {
    const frames = spec[b] ?? [[0, ...(REST[b] ?? [0, 0, 0])]];
    tracks.push(rotTrack(b, loopKeys(dur, frames)));
  }
  if (hips) tracks.push(posTrack("Hips", loopKeys(dur, hips)));
  return new THREE.AnimationClip(name, dur, tracks);
}

let CLIPS: Record<string, THREE.AnimationClip> | null = null;
export function studentClips(): Record<string, THREE.AnimationClip> {
  if (CLIPS) return CLIPS;
  const arms = (amp: number): Partial<Record<BoneName, [number, ...E3][]>> => ({
    LeftArm: [[0, 0.03, 0, ARM_REST], [0.5, -0.02 - amp, 0, ARM_REST + 0.02]],
    RightArm: [[0, -0.02, 0, -ARM_REST], [0.5, 0.03 + amp, 0, -ARM_REST - 0.02]],
  });
  const desk = (extra: Partial<Record<BoneName, [number, ...E3][]>>) => ({ ...DESK, ...extra });
  const L = (n: string, d: number, s: Partial<Record<BoneName, [number, ...E3][]>>, h: [number, ...E3][]) => clip(n, d, LOWER, s, h);
  const U = (n: string, d: number, s: Partial<Record<BoneName, [number, ...E3][]>>) => clip(n, d, UPPER, s);
  const list = [
    // ── lower body ──
    L("Stand", 4, { Hips: [[0, 0, 0, 0], [0.5, 0, 0.02, 0.01]], LeftUpLeg: [[0, 0, 0, 0.01]], RightUpLeg: [[0, 0, 0, -0.03]], RightLeg: [[0, 0.04, 0, 0]] }, [[0, 0, HIP_Y, 0], [0.5, 0.004, HIP_Y - 0.003, 0]]),
    L(
      "Walking",
      1,
      {
        Hips: [[0, 0, 0.07, 0], [0.25, 0.03, 0, 0.02], [0.5, 0, -0.07, 0], [0.75, 0.03, 0, -0.02]],
        LeftUpLeg: [[0, -0.4, 0, 0], [0.5, 0.3, 0, 0]],
        RightUpLeg: [[0, 0.3, 0, 0], [0.5, -0.4, 0, 0]],
        LeftLeg: [[0, 0.06, 0, 0], [0.12, 0.28, 0, 0], [0.32, 0.1, 0, 0], [0.5, 0.3, 0, 0], [0.66, 1.0, 0, 0], [0.86, 0.4, 0, 0]],
        RightLeg: [[0, 0.3, 0, 0], [0.16, 1.0, 0, 0], [0.36, 0.4, 0, 0], [0.5, 0.06, 0, 0], [0.62, 0.28, 0, 0], [0.82, 0.1, 0, 0]],
        LeftFoot: [[0, -0.22, 0, 0], [0.15, 0, 0, 0], [0.45, 0.18, 0, 0], [0.58, 0.42, 0, 0], [0.75, -0.08, 0, 0]],
        RightFoot: [[0, 0.18, 0, 0], [0.08, 0.42, 0, 0], [0.25, -0.08, 0, 0], [0.5, -0.22, 0, 0], [0.65, 0, 0, 0]],
      },
      [[0, 0, HIP_Y - 0.012, 0], [0.25, 0, HIP_Y + 0.008, 0], [0.5, 0, HIP_Y - 0.012, 0], [0.75, 0, HIP_Y + 0.008, 0]],
    ),
    L(
      "Sitting",
      5,
      {
        Hips: [[0, -0.04, 0, 0]],
        LeftUpLeg: [[0, -1.5, 0, 0.06], [0.5, -1.47, 0, 0.08]],
        RightUpLeg: [[0, -1.5, 0, -0.05], [0.6, -1.52, 0, -0.08]],
        LeftLeg: [[0, 1.38, 0, 0], [0.5, 1.3, 0, 0]],
        RightLeg: [[0, 1.42, 0, 0], [0.6, 1.46, 0, 0]],
        LeftFoot: [[0, 0.14, 0, 0], [0.5, 0.18, 0, 0]],
        RightFoot: [[0, 0.1, 0, 0], [0.6, 0.08, 0, 0]],
      },
      [[0, 0, SIT_Y, -0.03]],
    ),
    // ── upper body (standing) ──
    U("Idle", 4, { Spine1: [[0, 0, 0, 0], [0.5, 0.02, 0, 0]], Head: [[0, 0.02, 0, 0], [0.33, 0, 0.12, 0], [0.66, 0.04, -0.06, 0]], ...arms(0.03) }),
    U("WalkArms", 1, {
      Spine1: [[0, 0.04, 0.04, 0], [0.5, 0.04, -0.04, 0]],
      Head: [[0, -0.03, -0.03, 0], [0.5, -0.03, 0.03, 0]],
      LeftArm: [[0, 0.32, 0, ARM_REST], [0.5, -0.32, 0, ARM_REST]],
      RightArm: [[0, -0.32, 0, -ARM_REST], [0.5, 0.32, 0, -ARM_REST]],
      LeftForeArm: [[0, -0.2, 0, 0], [0.5, -0.5, 0, 0]],
      RightForeArm: [[0, -0.5, 0, 0], [0.5, -0.2, 0, 0]],
    }),
    U("Talking", 3, {
      Spine1: [[0, 0, 0.04, 0], [0.5, 0.02, -0.05, 0]],
      Head: [[0, 0, 0, 0], [0.13, 0.1, 0.05, 0], [0.27, 0, 0.08, 0], [0.43, 0.08, -0.04, 0.05], [0.63, -0.02, -0.08, 0], [0.8, 0.09, 0, 0]],
      RightArm: [[0, -0.55, 0, -0.22], [0.23, -0.8, 0.2, -0.3], [0.47, -0.5, -0.1, -0.2], [0.73, -0.78, 0.1, -0.28]],
      RightForeArm: [[0, -1.0, 0, 0], [0.23, -1.3, 0, 0], [0.47, -0.9, 0, 0], [0.73, -1.25, 0, 0]],
      RightHand: [[0, -0.2, -0.3, 0], [0.5, 0, -0.6, 0]],
      LeftArm: [[0, 0.02, 0, ARM_REST], [0.53, -0.35, 0, 0.18]],
      LeftForeArm: [[0, -0.2, 0, 0], [0.53, -0.8, 0, 0]],
    }),
    U("RaisingHand", 2.4, {
      Spine1: [[0, 0.02, 0, 0.04], [0.5, 0.02, 0.04, 0.06]],
      Head: [[0, -0.12, 0.08, 0], [0.5, -0.1, -0.05, 0]],
      RightShoulder: [[0, 0, 0, -0.18]],
      RightArm: [[0, -2.72, 0, -0.16], [0.25, -2.8, 0, -0.2], [0.5, -2.7, 0, -0.14], [0.75, -2.8, 0, -0.2]],
      RightForeArm: [[0, -0.22, 0, 0], [0.5, -0.32, 0, 0]],
      RightHand: [[0, 0, -0.2, 0], [0.5, 0.1, -0.1, 0]],
      LeftArm: [[0, -1.0, -0.6, 0.3]],
      LeftForeArm: [[0, -1.6, -0.6, -0.8]],
      LeftHand: [[0, 0, 0, 0]],
    }),
    U("LookingAround", 6, {
      Spine1: [[0, 0, 0, 0], [0.25, 0, 0.12, 0], [0.5, 0, 0.12, 0], [0.75, 0, -0.1, 0]],
      Head: [[0, 0, 0, 0], [0.2, -0.05, 0.6, 0], [0.43, 0.05, 0.55, 0], [0.57, -0.05, -0.1, 0], [0.77, 0, -0.55, 0]],
      ...arms(0.02),
    }),
    U("Writing", 2, desk({
      Spine1: [[0, 0.12, 0, 0]],
      Spine2: [[0, 0.06, 0, 0]],
      Head: [[0, 0.38, 0, 0], [0.5, 0.42, 0.06, 0]],
      RightArm: [[0, -1.0, 0.55, -0.3], [0.125, -1.02, 0.6, -0.27], [0.25, -1.0, 0.52, -0.32], [0.375, -1.03, 0.6, -0.28], [0.5, -1.0, 0.55, -0.3], [0.75, -1.02, 0.62, -0.26]],
      RightForeArm: [[0, -1.6, 0.5, 0.7], [0.25, -1.6, 0.58, 0.76], [0.5, -1.6, 0.46, 0.68], [0.75, -1.6, 0.56, 0.74]],
      RightHand: [[0, 0.25, 0, 0]],
    })),
    U("HeadDown", 3, desk({ Spine1: [[0, 0.14, 0, 0]], Head: [[0, 0.5, 0, 0], [0.5, 0.55, -0.08, 0]] })),
    U("Cheer", 1.2, {
      Spine1: [[0, -0.05, 0, 0], [0.5, -0.08, 0, 0]],
      Head: [[0, -0.15, 0, 0], [0.5, -0.1, 0.1, 0]],
      RightArm: [[0, -0.3, 0, -2.4], [0.25, -0.3, 0, -2.7], [0.5, -0.3, 0, -2.4], [0.75, -0.3, 0, -2.7]],
      LeftArm: [[0, -0.3, 0, 2.4], [0.25, -0.3, 0, 2.7], [0.5, -0.3, 0, 2.4], [0.75, -0.3, 0, 2.7]],
      LeftForeArm: [[0, -0.4, 0, 0]],
      RightForeArm: [[0, -0.4, 0, 0]],
    }),
    // ── seated variants (forearms resting on the desk) ──
    U("IdleSit", 4, desk({ Spine1: [[0, 0.06, 0, 0], [0.5, 0.08, 0, 0]], Head: [[0, 0.04, 0, 0], [0.33, 0, 0.14, 0], [0.66, 0.06, -0.08, 0]] })),
    U("LookingAroundSit", 6, desk({ Spine1: [[0, 0.04, 0, 0], [0.25, 0.04, 0.1, 0], [0.75, 0.04, -0.1, 0]], Head: [[0, 0, 0, 0], [0.2, -0.05, 0.55, 0], [0.43, 0.05, 0.5, 0], [0.6, -0.05, -0.1, 0], [0.8, 0, -0.5, 0]] })),
    U("TalkingSit", 3, desk({
      Head: [[0, 0, 0.2, 0], [0.27, 0.08, 0.28, 0], [0.5, 0, 0.18, 0.04], [0.77, 0.06, 0.3, 0]],
      RightArm: [[0, -0.7, 0, -0.2], [0.3, -0.95, 0.15, -0.25], [0.6, -0.75, 0, -0.18]],
      RightForeArm: [[0, -1.2, 0, 0], [0.3, -1.45, 0, 0], [0.6, -1.15, 0, 0]],
      RightHand: [[0, -0.2, -0.4, 0], [0.4, 0, -0.7, 0]],
    })),
  ];
  CLIPS = Object.fromEntries(list.map((c) => [c.name, c]));
  return CLIPS;
}

// ── geometry helpers ──────────────────────────────────────────────────────
interface Ring { y: number; rx: number; rzF: number; rzB?: number; ox?: number; oz?: number }
type ColorFn = (x: number, y: number, z: number) => THREE.Color;

/** Vertical tube through elliptical / superelliptical rings (rest pose is upright, so all limbs are vertical). */
function vtube(rings: Ring[], seg: number, color: ColorFn, opts: { exp?: number; capTop?: boolean; capBottom?: boolean; wave?: (theta: number, t: number) => number } = {}) {
  const exp = opts.exp ?? 2;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const cols = seg + 1;
  const n = new THREE.Vector3();
  let vAcc = 0;
  rings.forEach((r, i) => {
    const prev = rings[Math.max(0, i - 1)];
    const next = rings[Math.min(rings.length - 1, i + 1)];
    const dy = next.y - prev.y || 1e-4;
    const avg = (q: Ring) => (q.rx + q.rzF) / 2;
    const slope = -(avg(next) - avg(prev)) / dy;
    if (i > 0) vAcc += Math.hypot(r.y - prev.y, avg(r) - avg(prev));
    for (let s = 0; s <= seg; s++) {
      const th = (s / seg) * Math.PI * 2;
      const c = Math.cos(th);
      const sn = Math.sin(th);
      const pc = Math.sign(c) * Math.pow(Math.abs(c), 2 / exp);
      const ps = Math.sign(sn) * Math.pow(Math.abs(sn), 2 / exp);
      const w = opts.wave ? opts.wave(th, i / (rings.length - 1)) : 1;
      const rz = sn >= 0 ? r.rzF : r.rzB ?? r.rzF;
      const x = (r.ox ?? 0) + pc * r.rx * w;
      const z = (r.oz ?? 0) + ps * rz * w;
      pos.push(x, r.y, z);
      n.set(c / Math.max(r.rx, 1e-3), slope * 0.9, sn / Math.max(rz, 1e-3)).normalize();
      nor.push(n.x, n.y, n.z);
      uv.push((th * (r.rx + rz)) / 2, vAcc);
      const cc = color(x, r.y, z);
      col.push(cc.r, cc.g, cc.b);
    }
  });
  for (let i = 0; i < rings.length - 1; i++) {
    for (let s = 0; s < seg; s++) {
      const a = i * cols + s;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const cap = (ri: number, up: boolean) => {
    const r = rings[ri];
    const centre = pos.length / 3;
    pos.push(r.ox ?? 0, r.y + (up ? 0.002 : -0.002), r.oz ?? 0);
    nor.push(0, up ? 1 : -1, 0);
    uv.push(0, 0);
    const cc = color(r.ox ?? 0, r.y, r.oz ?? 0);
    col.push(cc.r, cc.g, cc.b);
    for (let s = 0; s < seg; s++) {
      const a = ri * cols + s;
      if (up) idx.push(a, centre, a + 1);
      else idx.push(a, a + 1, centre);
    }
  };
  if (opts.capTop) cap(rings.length - 1, true);
  if (opts.capBottom) cap(0, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** Ellipsoid (or any indexed geometry) with a flat colour and metre UVs. */
function solid(g: THREE.BufferGeometry, color: THREE.Color) {
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([color.r, color.g, color.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  if (!g.index) g.setIndex([...Array(n).keys()]);
  return g;
}
const ellipsoid = (rx: number, ry: number, rz: number, x: number, y: number, z: number, ws = 16, hs = 12) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz).translate(x, y, z);

/** Distance from p to segment ab. */
function segDist(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) {
  const ab = b.clone().sub(a);
  const t = THREE.MathUtils.clamp(p.clone().sub(a).dot(ab) / Math.max(ab.lengthSq(), 1e-9), 0, 1);
  return p.distanceTo(a.clone().addScaledVector(ab, t));
}
const SEGS = BONES.map((b) => [REST_POS[BI[b[0]]], new THREE.Vector3(...SEG_END[b[0]])] as const);

/** Smooth skin weights from distances to the candidate bones' segments. */
function weights(g: THREE.BufferGeometry, candidates: BoneName[], sharp = 6, fixed?: (p: THREE.Vector3) => [BoneName, number][] | null) {
  const pos = g.attributes.position;
  const n = pos.count;
  const si = new Uint16Array(n * 4);
  const sw = new Float32Array(n * 4);
  const p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(pos, i);
    let list: [number, number][];
    const f = fixed?.(p);
    if (f) list = f.map(([b, w]) => [BI[b], w]);
    else {
      list = candidates.map((b) => {
        const [a, e] = SEGS[BI[b]];
        const d = segDist(p, a, e);
        return [BI[b], 1 / (Math.pow(d + 0.004, sharp) + 1e-14)] as [number, number];
      });
      list.sort((x, y) => y[1] - x[1]);
      list = list.slice(0, 4);
    }
    const sum = list.reduce((s, x) => s + x[1], 0) || 1;
    list.forEach(([b, w], k) => {
      si[i * 4 + k] = b;
      sw[i * 4 + k] = w / sum;
    });
  }
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  return g;
}

const C = (hex: string) => new THREE.Color(hex);

function buildBody(look: StudentLook) {
  const skin = C(look.skin);
  const shirt = C(look.shirt);
  const top = C(look.top);
  const legs = C(look.legs);
  const shoe = C(look.shoes);
  const sole = C("#DDD6CC");
  const girl = look.girl;

  // torso: front/back profile of a child's trunk, pelvis → neck base
  const torsoRings: Ring[] = [
    { y: 0.598, rx: 0.04, rzF: 0.03 },
    { y: 0.612, rx: 0.085, rzF: 0.06, rzB: 0.07 },
    { y: 0.64, rx: 0.108, rzF: 0.075, rzB: 0.09 },
    { y: 0.69, rx: 0.115, rzF: 0.08, rzB: 0.093 },
    { y: 0.74, rx: 0.106, rzF: 0.076, rzB: 0.08 },
    { y: 0.8, rx: 0.1, rzF: 0.074, rzB: 0.07 },
    { y: 0.86, rx: 0.104, rzF: 0.078, rzB: 0.07, oz: 0.004 },
    { y: 0.92, rx: 0.11, rzF: 0.082, rzB: 0.074, oz: 0.006 },
    { y: 0.97, rx: 0.114, rzF: 0.08, rzB: 0.076, oz: 0.004 },
    { y: 1.005, rx: 0.118, rzF: 0.072, rzB: 0.07 },
    { y: 1.03, rx: 0.1, rzF: 0.06, rzB: 0.06 },
    { y: 1.048, rx: 0.06, rzF: 0.045, rzB: 0.046 },
    { y: 1.058, rx: 0.042, rzF: 0.038, rzB: 0.04 },
  ];
  // uniform: jacket / pinafore over a white shirt (the shirt shows at the collar and cuffs)
  const torsoColor: ColorFn = (_x, y) => {
    if (girl) return top; // pinafore dress covers the trunk
    if (y < 0.765) return legs; // trousers
    if (y < 0.785) return C("#2A2624"); // belt
    return top;
  };
  const torso = weights(vtube(torsoRings, 28, torsoColor, { exp: 2.3, capBottom: true }), ["Hips", "Spine", "Spine1", "Spine2", "Neck", "LeftShoulder", "RightShoulder"], 5);

  const parts: { cloth: THREE.BufferGeometry[]; skin: THREE.BufferGeometry[]; shoes: THREE.BufferGeometry[] } = { cloth: [torso], skin: [], shoes: [] };

  // neck
  parts.skin.push(weights(vtube([{ y: 1.02, rx: 0.036, rzF: 0.036 }, { y: 1.08, rx: 0.034, rzF: 0.035 }, { y: 1.14, rx: 0.036, rzF: 0.04 }], 14, () => skin), ["Spine2", "Neck", "Head"], 6));
  // shirt collar
  const collar = new THREE.TorusGeometry(0.043, 0.012, 6, 20).rotateX(Math.PI / 2).scale(1.05, 1, 1).translate(0, 1.06, 0.004);
  parts.cloth.push(weights(solid(collar, shirt), ["Spine2", "Neck"], 6));
  // buttons on vest / pinafore
  for (const y of girl ? [0.97, 0.92] : [0.9, 0.84, 0.78]) {
    parts.cloth.push(weights(solid(ellipsoid(0.006, 0.006, 0.003, 0, y, 0.082 + (y > 0.9 ? 0.003 : 0)), C(girl ? "#D8C08C" : "#B6975B")), ["Spine1", "Spine2"], 6));
  }
  if (girl) {
    // pleated skirt of the pinafore
    const skirtRings: Ring[] = [
      { y: 0.79, rx: 0.104, rzF: 0.078, rzB: 0.072 },
      { y: 0.74, rx: 0.12, rzF: 0.09, rzB: 0.096 },
      { y: 0.66, rx: 0.15, rzF: 0.125, rzB: 0.125 },
      { y: 0.56, rx: 0.178, rzF: 0.155, rzB: 0.15 },
      { y: 0.535, rx: 0.183, rzF: 0.16, rzB: 0.155 },
    ];
    const skirt = vtube(skirtRings, 48, () => top, { exp: 2.1, wave: (th, t) => 1 + Math.sin(th * 16) * 0.035 * t });
    weights(skirt, ["Hips"], 6, (p) => {
      const t = THREE.MathUtils.clamp((0.74 - p.y) / 0.2, 0, 1) * (p.z > 0 ? 0.9 : 0.35) * THREE.MathUtils.clamp(Math.abs(p.x) / 0.06, 0.2, 1);
      return [["Hips", 1 - t], [p.x >= 0 ? "LeftUpLeg" : "RightUpLeg", t]];
    });
    parts.cloth.push(skirt);
  }

  for (const side of [1, -1] as const) {
    const S = side === 1 ? "Left" : "Right";
    const x = 0.152 * side;
    // sleeve: shoulder cap → wrist (jacket / blouse sleeve with a white shirt cuff)
    const sleeve = vtube(
      [
        { y: 1.035, rx: 0.02, rzF: 0.02, ox: x - side * 0.01 },
        { y: 1.03, rx: 0.038, rzF: 0.038, ox: x - side * 0.006 },
        { y: 1.0, rx: 0.046, rzF: 0.045, ox: x },
        { y: 0.95, rx: 0.042, rzF: 0.041, ox: x },
        { y: 0.88, rx: 0.037, rzF: 0.036, ox: x },
        { y: 0.8, rx: 0.033, rzF: 0.032, ox: x },
        { y: 0.76, rx: 0.033, rzF: 0.033, ox: x, oz: 0.002 },
        { y: 0.69, rx: 0.03, rzF: 0.031, ox: x },
        { y: 0.625, rx: 0.026, rzF: 0.027, ox: x },
        { y: 0.612, rx: 0.028, rzF: 0.029, ox: x },
        { y: 0.6, rx: 0.026, rzF: 0.026, ox: x },
      ],
      16,
      (_x, y) => (y < 0.622 ? shirt : girl ? top.clone().multiplyScalar(1.08) : top),
      { capTop: true },
    );
    parts.cloth.push(weights(sleeve, [`${S}Arm` as BoneName, `${S}ForeArm` as BoneName, "Spine2", `${S}Shoulder` as BoneName], 6));
    // hand: palm + fingers + thumb (palm faces the thigh, fingers down)
    const hand: THREE.BufferGeometry[] = [];
    hand.push(vtube([{ y: 0.615, rx: 0.017, rzF: 0.022, ox: x }, { y: 0.595, rx: 0.016, rzF: 0.026, ox: x }, { y: 0.56, rx: 0.014, rzF: 0.03, ox: x }, { y: 0.535, rx: 0.012, rzF: 0.029, ox: x, oz: 0.002 }], 12, () => skin, { capBottom: true }));
    const fz = [0.019, 0.006, -0.007, -0.019];
    const fl = [0.04, 0.045, 0.043, 0.035];
    fz.forEach((z, i) => {
      const g = new THREE.CapsuleGeometry(0.0072 - i * 0.0004, fl[i] - 0.014, 3, 8).rotateZ(-side * 0.14).translate(x + side * 0.001, 0.535 - fl[i] / 2, z + 0.004);
      hand.push(solid(g, skin));
    });
    hand.push(solid(new THREE.CapsuleGeometry(0.008, 0.026, 3, 8).rotateX(-0.5).rotateZ(side * 0.25).translate(x + side * 0.008, 0.565, 0.03), skin));
    hand.forEach((h) => solid(h, skin));
    const handG = mergeGeometries(hand.map((h) => (h.index ? h : solid(h, skin))), false)!;
    parts.skin.push(weights(handG, [`${S}Hand` as BoneName], 6, () => [[`${S}Hand` as BoneName, 1]]));

    // leg: trousers (boys) or tights (girls), hip → ankle
    const lx = 0.07 * side;
    const leg = vtube(
      [
        { y: 0.71, rx: 0.06, rzF: 0.062, ox: lx * 0.85 },
        { y: 0.66, rx: 0.068, rzF: 0.07, ox: lx },
        { y: 0.56, rx: 0.06, rzF: 0.064, ox: lx },
        { y: 0.44, rx: 0.051, rzF: 0.054, ox: lx },
        { y: 0.36, rx: 0.045, rzF: 0.048, ox: lx, oz: 0.004 },
        { y: 0.3, rx: 0.045, rzF: 0.046, rzB: 0.05, ox: lx },
        { y: 0.22, rx: 0.042, rzF: 0.04, rzB: 0.048, ox: lx },
        { y: 0.14, rx: 0.033, rzF: 0.032, rzB: 0.034, ox: lx },
        { y: 0.09, rx: girl ? 0.026 : 0.038, rzF: girl ? 0.027 : 0.04, ox: lx },
        { y: 0.075, rx: girl ? 0.025 : 0.037, rzF: girl ? 0.026 : 0.039, ox: lx },
      ],
      18,
      () => legs,
      { capBottom: true },
    );
    parts.cloth.push(weights(leg, ["Hips", `${S}UpLeg` as BoneName, `${S}Leg` as BoneName, `${S}Foot` as BoneName], 6));
    // shoe: rounded last with a lighter sole, heel at z ≈ -0.05, toe at z ≈ 0.14
    const shoeG = new THREE.SphereGeometry(1, 20, 12);
    const sp = shoeG.attributes.position;
    const shoeCol: number[] = [];
    for (let i = 0; i < sp.count; i++) {
      const ux = sp.getX(i);
      const uy = sp.getY(i);
      const uz = sp.getZ(i);
      const z = 0.042 + uz * (uz > 0 ? 0.102 : 0.056);
      const toe = THREE.MathUtils.clamp((z - 0.02) / 0.125, 0, 1);
      const top = 0.078 - toe * 0.042;
      const y = (top * (Math.max(uy, -0.62) + 0.62)) / 1.62;
      const x = lx + ux * 0.037 * (1 - Math.max(0, toe - 0.6) * 0.5);
      sp.setXYZ(i, x, y, z);
      const c = uy < -0.5 ? sole : shoe;
      shoeCol.push(c.r, c.g, c.b);
    }
    shoeG.setAttribute("color", new THREE.Float32BufferAttribute(shoeCol, 3));
    shoeG.computeVertexNormals();
    parts.shoes.push(weights(shoeG, [`${S}Foot` as BoneName], 6, () => [[`${S}Foot` as BoneName, 1]]));
  }

  const merge = (list: THREE.BufferGeometry[]) => {
    const fixed = list.map((g) => {
      for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color", "skinIndex", "skinWeight"].includes(k)) g.deleteAttribute(k);
      return g;
    });
    return mergeGeometries(fixed, false)!;
  };
  const geo = mergeGeometries([merge(parts.skin), merge(parts.cloth), merge(parts.shoes)], true)!;
  return geo;
}

/** Equirectangular face texture for the head sphere (front of face at u = 0.25). */
function faceTexture(look: StudentLook, W: number) {
  const H = W / 2;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const skin = new THREE.Color(look.skin);
  ctx.fillStyle = look.skin;
  ctx.fillRect(0, 0, W, H);
  const P = (x: number, y: number, z: number): [number, number] => {
    const l = Math.hypot(x, y, z);
    const th = Math.acos(THREE.MathUtils.clamp(y / l, -1, 1));
    let ph = Math.atan2(z / l, -x / l);
    if (ph < 0) ph += Math.PI * 2;
    return [(ph / (Math.PI * 2)) * W, (th / Math.PI) * H];
  };
  const px = H / Math.PI; // pixels per radian
  const blob = (x: number, y: number, z: number, r: number, color: string, alpha: number, sy = 1) => {
    const [cx, cy] = P(x, y, z);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, sy);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * px);
    g.addColorStop(0, color.replace("A", String(alpha)));
    g.addColorStop(1, color.replace("A", "0"));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * px, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  // subtle skin variation
  let s = look.name.length * 97 + 13;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(${rnd() > 0.5 ? "120,60,40" : "255,235,220"},${0.025 + rnd() * 0.03})`;
    ctx.beginPath();
    ctx.arc(rnd() * W, rnd() * H, 2 + rnd() * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  const darker = `rgba(${Math.round(skin.r * 120)},${Math.round(skin.g * 80)},${Math.round(skin.b * 70)},A)`;
  // eye sockets, cheeks, lips, nose shading
  for (const sx of [-1, 1]) {
    blob(sx * 0.4, 0.04, 0.92, 0.2, darker, 0.32, 0.75);
    blob(sx * 0.52, -0.3, 0.8, 0.26, "rgba(220,120,110,A)", 0.22);
  }
  blob(0, -0.2, 0.98, 0.1, darker, 0.18);
  // eyebrows
  ctx.lineCap = "round";
  for (const sx of [-1, 1]) {
    ctx.strokeStyle = look.hair;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = px * 0.045;
    ctx.beginPath();
    for (let t = 0; t <= 1.0001; t += 0.1) {
      const xx = sx * (0.2 + t * 0.36);
      const yy = 0.27 + Math.sin(t * Math.PI) * 0.06 - t * 0.03;
      const [cx, cy] = P(xx, yy, Math.sqrt(Math.max(0, 1 - xx * xx - yy * yy)));
      if (t === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // nostrils
  for (const sx of [-1, 1]) blob(sx * 0.07, -0.29, 0.95, 0.035, "rgba(60,30,25,A)", 0.55);
  // lips
  const lip = (yy: number, h: number, alpha: number) => {
    ctx.fillStyle = `rgba(178,92,86,${alpha})`;
    ctx.beginPath();
    for (let t = -1; t <= 1.0001; t += 0.1) {
      const xx = t * 0.16;
      const y2 = yy + (1 - t * t) * h;
      const [cx, cy] = P(xx, y2, Math.sqrt(Math.max(0, 1 - xx * xx - y2 * y2)));
      if (t === -1) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    for (let t = 1; t >= -1.0001; t -= 0.1) {
      const xx = t * 0.16;
      const y2 = yy - (1 - t * t) * h * 0.2;
      const [cx, cy] = P(xx, y2, Math.sqrt(Math.max(0, 1 - xx * xx - y2 * y2)));
      ctx.lineTo(cx, cy);
    }
    ctx.closePath();
    ctx.fill();
  };
  lip(-0.5, -0.06, 0.7);
  lip(-0.5, 0.045, 0.55);
  ctx.strokeStyle = "rgba(90,40,38,0.55)";
  ctx.lineWidth = px * 0.012;
  ctx.beginPath();
  for (let t = -1; t <= 1.0001; t += 0.1) {
    const xx = t * 0.15;
    const y2 = -0.5 + Math.abs(t) * 0.012;
    const [cx, cy] = P(xx, y2, Math.sqrt(1 - xx * xx - y2 * y2));
    if (t === -1) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  }
  ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const EYE_TEX = new Map<string, THREE.CanvasTexture>();
function eyeTexture(iris: string) {
  let t = EYE_TEX.get(iris);
  if (t) return t;
  const W = 256;
  const H = 128;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#EFE8E2";
  ctx.fillRect(0, 0, W, H);
  const cx = W * 0.25;
  const cy = H * 0.5;
  const r = (0.5 * H) / Math.PI;
  const g = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r);
  g.addColorStop(0, iris);
  g.addColorStop(0.75, iris);
  g.addColorStop(1, "#1a120c");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,230,190,0.18)";
  for (let a = 0; a < Math.PI * 2; a += 0.22) {
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.38, cy + Math.sin(a) * r * 0.38);
    ctx.lineTo(cx + Math.cos(a) * r * 0.85, cy + Math.sin(a) * r * 0.85);
    ctx.stroke();
  }
  ctx.fillStyle = "#0b0807";
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  EYE_TEX.set(iris, t);
  return t;
}

// head geometry (in Head-bone space)
const HEAD_C = new THREE.Vector3(0, 0.088, 0.004);
const HEAD_R = new THREE.Vector3(0.073, 0.1, 0.087);
const EYE_Y = HEAD_C.y + 0.0;
const EYE_X = 0.0285;
const EYE_Z = 0.07;
const EYE_R = 0.0122;

function buildHead(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 48, 36);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // jaw & chin
    if (v.y < 0) {
      const t = -v.y;
      v.x *= 1 - 0.3 * Math.pow(t, 1.6);
      v.z *= 1 - 0.08 * t;
      if (v.z > 0) v.z += 0.06 * Math.pow(t, 2) * v.z;
    }
    // fuller cranium at the back
    if (v.z < 0 && v.y > -0.2) v.z *= 1.06;
    // cheeks
    if (v.z > 0.5 && v.y < 0 && v.y > -0.6) v.x *= 1 + 0.04 * Math.sin(-v.y * Math.PI / 0.6);
    // eye sockets
    for (const sx of [-1, 1]) {
      const d = Math.hypot(v.x - sx * 0.38, v.y - 0.02, v.z - 0.92);
      if (d < 0.3) {
        const k = 1 - (0.07 * (1 + Math.cos((d / 0.3) * Math.PI))) / 2;
        v.multiplyScalar(k);
      }
    }
    // brow ridge
    if (v.z > 0.7 && v.y > 0.14 && v.y < 0.36) v.z += 0.025 * Math.sin(((v.y - 0.14) / 0.22) * Math.PI);
    p.setXYZ(i, v.x * HEAD_R.x + HEAD_C.x, v.y * HEAD_R.y + HEAD_C.y, v.z * HEAD_R.z + HEAD_C.z);
  }
  g.computeVertexNormals();
  const plain = (geo: THREE.BufferGeometry) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.78, 0.45);
    return geo;
  };
  // nose
  const nose = plain(ellipsoid(0.0115, 0.019, 0.013, 0, HEAD_C.y - 0.018, HEAD_C.z + 0.079, 12, 10));
  const tip = plain(ellipsoid(0.011, 0.0095, 0.009, 0, HEAD_C.y - 0.033, HEAD_C.z + 0.087, 12, 8));
  // ears
  const ears = [-1, 1].map((sx) => plain(ellipsoid(0.009, 0.025, 0.016, sx * (HEAD_R.x - 0.003), HEAD_C.y - 0.004, HEAD_C.z - 0.008, 12, 10).rotateY(0)));
  // lower eyelids (static)
  const lowers = [-1, 1].map((sx) => plain(new THREE.SphereGeometry(EYE_R * 1.06, 16, 6, 0, Math.PI * 2, Math.PI * 0.72, Math.PI * 0.28).rotateX(-0.25).translate(sx * EYE_X, EYE_Y, EYE_Z)));
  return mergeGeometries([g, nose, tip, ...ears, ...lowers].map((x) => (x.index ? x : x)), false)!;
}

function buildLids(): THREE.BufferGeometry {
  const lids = [-1, 1].map((sx) => {
    const lid = new THREE.SphereGeometry(EYE_R * 1.08, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.56).translate(sx * EYE_X, 0, 0);
    const uv = lid.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.78, 0.45);
    return lid;
  });
  return mergeGeometries(lids, false)!;
}

/** Hair shell over the cranium with a hairline that follows the face. */
function buildHair(style: HairStyle): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const phiSeg = 56;
  const thSeg = 22;
  const front = style === "short" || style === "side" ? 0.27 : style === "bob" ? 0.25 : 0.3;
  const side = style === "bob" ? 0.6 : style === "short" || style === "side" ? 0.47 : 0.5;
  const back = style === "bob" ? 0.72 : style === "short" || style === "side" ? 0.66 : 0.7;
  const vol = style === "bob" ? 0.1 : style === "short" ? 0.06 : style === "side" ? 0.075 : 0.045;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= phiSeg; i++) {
    const phi = (i / phiSeg) * Math.PI * 2;
    let a = Math.abs(phi - Math.PI / 2);
    if (a > Math.PI) a = Math.PI * 2 - a; // angular distance from the face direction
    const t = a / Math.PI;
    const thMax = (t < 0.5 ? front + (side - front) * THREE.MathUtils.smoothstep(t, 0, 0.5) : side + (back - side) * THREE.MathUtils.smoothstep(t, 0.5, 1)) * Math.PI;
    for (let j = 0; j <= thSeg; j++) {
      const th = (j / thSeg) * thMax;
      const d = new THREE.Vector3(-Math.cos(phi) * Math.sin(th), Math.cos(th), Math.sin(phi) * Math.sin(th));
      const edge = j / thSeg;
      let k = 1.012 + vol * (1 - Math.pow(edge, 3)) + 0.02 * Math.max(0, d.y);
      // side parting / fringe
      if (style === "side" && d.z > 0.2 && d.y > 0.3) k += 0.02 * d.x + 0.02;
      if ((style === "short" || style === "bob") && d.z > 0.3 && edge > 0.7) k += 0.025 * (edge - 0.7) * 3;
      const x = HEAD_C.x + d.x * HEAD_R.x * k;
      const y = HEAD_C.y + d.y * HEAD_R.y * k * (d.y < 0 ? 1 : 1.02);
      const z = HEAD_C.z + d.z * HEAD_R.z * (d.z < 0 ? 1.06 : 1) * k;
      pos.push(x, y, z);
      uv.push(phi * 0.085, th * 0.09);
    }
  }
  for (let i = 0; i < phiSeg; i++) {
    for (let j = 0; j < thSeg; j++) {
      const a = i * (thSeg + 1) + j;
      const b = a + thSeg + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const cap = new THREE.BufferGeometry();
  cap.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  cap.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  cap.setIndex(idx);
  cap.computeVertexNormals();
  out.push(cap);

  const chain = (pts: THREE.Vector3[], r0: number, r1: number) => {
    pts.forEach((p, i) => {
      const t = i / (pts.length - 1);
      const r = r0 + (r1 - r0) * t;
      const lobe = ellipsoid(r, r * 1.35, r, p.x, p.y, p.z, 12, 8);
      const dir = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      lobe.translate(-p.x, -p.y, -p.z);
      lobe.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
      lobe.rotateY(i % 2 ? 0.3 : -0.3);
      lobe.translate(p.x, p.y, p.z);
      out.push(lobe);
    });
  };
  if (style === "braids") {
    for (const sx of [-1, 1]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        pts.push(new THREE.Vector3(sx * (0.06 + t * 0.01), HEAD_C.y - 0.02 - t * 0.24, HEAD_C.z - 0.07 - Math.sin(t * Math.PI) * 0.02 + t * 0.01));
      }
      chain(pts, 0.019, 0.012);
    }
  } else if (style === "ponytail") {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      pts.push(new THREE.Vector3(0, HEAD_C.y + 0.02 - t * 0.2, HEAD_C.z - 0.098 - Math.sin(t * 2) * 0.03));
    }
    chain(pts, 0.026, 0.012);
  }
  return out;
}

/** White organza bows at the top of the braids (school tradition). */
function buildBows(style: HairStyle): THREE.BufferGeometry | null {
  if (style !== "braids" && style !== "ponytail") return null;
  const list: THREE.BufferGeometry[] = [];
  const spots = style === "braids" ? [-1, 1].map((sx) => new THREE.Vector3(sx * 0.064, HEAD_C.y - 0.022, HEAD_C.z - 0.07)) : [new THREE.Vector3(0, HEAD_C.y + 0.03, HEAD_C.z - 0.1)];
  for (const p of spots) {
    for (const s of [-1, 1]) {
      const loop = new THREE.TorusGeometry(0.019, 0.007, 6, 14).scale(1, 0.75, 0.6).rotateY(Math.PI / 2 + s * 0.4).translate(p.x + (style === "braids" ? 0 : s * 0.022), p.y + 0.004, p.z + (style === "braids" ? s * 0.02 : 0));
      list.push(loop);
    }
    list.push(ellipsoid(0.008, 0.009, 0.008, p.x, p.y, p.z));
  }
  return mergeGeometries(list, false);
}

// ── shared materials ──────────────────────────────────────────────────────
interface Shared { kit: Kit; skin: THREE.MeshStandardMaterial; cloth: THREE.MeshStandardMaterial; shoes: THREE.MeshStandardMaterial; bow: THREE.MeshStandardMaterial; hit: THREE.MeshBasicMaterial; blobG: THREE.PlaneGeometry; blobM: THREE.MeshBasicMaterial; lidsG: THREE.BufferGeometry; headG: THREE.BufferGeometry; eyeG: THREE.BufferGeometry; hitG: THREE.BoxGeometry }
let SHARED: Shared | null = null;
function shared(kit: Kit): Shared {
  if (SHARED && SHARED.kit === kit) return SHARED;
  BODY_CACHE.clear();
  HAIR_CACHE.clear();
  const blobTex = kit.canvasTexture(64, 64, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, "rgba(0,0,0,0.5)");
    g.addColorStop(0.6, "rgba(0,0,0,0.2)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  });
  const eyes = mergeGeometries([-1, 1].map((sx) => new THREE.SphereGeometry(EYE_R, 20, 14).scale(1.02, 0.9, 1).translate(sx * EYE_X, EYE_Y, EYE_Z)), false)!;
  SHARED = {
    kit,
    skin: kit.track(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 })),
    cloth: kit.pbr({ tex: "fabric", vertexColors: true, rough: 0.95 }),
    shoes: kit.pbr({ tex: "leather", vertexColors: true, rough: 0.7 }),
    bow: kit.pbr({ color: "#FBFAF7", rough: 0.55, side: THREE.DoubleSide }),
    hit: kit.track(new THREE.MeshBasicMaterial({ visible: false })),
    blobG: kit.track(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
    blobM: kit.track(new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })),
    lidsG: kit.track(buildLids()),
    headG: kit.track(buildHead()),
    eyeG: kit.track(eyes),
    hitG: kit.track(new THREE.BoxGeometry(1, 1, 1)),
  };
  return SHARED;
}

const BODY_CACHE = new Map<string, THREE.BufferGeometry>();
const HAIR_CACHE = new Map<string, THREE.BufferGeometry>();

export class Student {
  readonly root = new THREE.Group();
  readonly mixer: THREE.AnimationMixer;
  /** Invisible collider used for pointing / raycasts (cheap, unlike a skinned mesh). */
  readonly hitbox: THREE.Mesh;
  readonly look: StudentLook;
  lowerName: LowerAnim | null = null;
  upperName: UpperAnim | null = null;
  private lower: THREE.AnimationAction | null = null;
  private upper: THREE.AnimationAction | null = null;
  private glb: { clips: THREE.AnimationClip[]; map: Record<string, string | null> } | null = null;
  private tempo: number;
  private headBone: THREE.Object3D | null = null;
  private neckBone: THREE.Object3D | null = null;
  private lids: THREE.Object3D | null = null;
  private blink = 2 + Math.random() * 3;
  private blinkT = -1;
  private lookTarget: THREE.Vector3 | null = null;
  private lookW = 0;
  private blob: THREE.Mesh;

  constructor(kit: Kit, look: StudentLook, asset?: CharacterAsset | null) {
    this.look = look;
    this.root.name = `student:${look.name}`;
    this.tempo = 0.9 + Math.random() * 0.2;
    const sh = shared(kit);
    if (asset) this.buildFromGlb(asset, look.height);
    else this.buildProcedural(kit, sh);
    this.hitbox = new THREE.Mesh(sh.hitG, sh.hit);
    this.hitbox.name = "hitbox";
    this.root.add(this.hitbox);
    this.blob = new THREE.Mesh(sh.blobG, sh.blobM);
    this.blob.position.y = 0.006;
    this.blob.renderOrder = 1;
    this.root.add(this.blob);
    this.fitHitbox();
    this.mixer = new THREE.AnimationMixer(this.root);
  }

  private buildProcedural(kit: Kit, sh: Shared) {
    const { look } = this;
    const key = JSON.stringify([look.girl, look.skin, look.shirt, look.top, look.legs, look.shoes]);
    let geo = BODY_CACHE.get(key);
    if (!geo) {
      geo = kit.track(buildBody(look));
      BODY_CACHE.set(key, geo);
    }
    const bones = BONES.map(([name]) => {
      const b = new THREE.Bone();
      b.name = name;
      return b;
    });
    BONES.forEach(([, parent], i) => {
      const local = REST_POS[i].clone();
      if (parent) {
        local.sub(REST_POS[BI[parent]]);
        bones[BI[parent]].add(bones[i]);
      }
      bones[i].position.copy(local);
    });
    const body = new THREE.SkinnedMesh(geo, [sh.skin, sh.cloth, sh.shoes]);
    body.name = "body";
    body.add(bones[0]);
    body.updateMatrixWorld(true);
    body.bind(new THREE.Skeleton(bones));
    body.castShadow = true;
    body.receiveShadow = true;
    body.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0.15), 1.0);
    body.frustumCulled = true;
    const s = look.height / 1.3;
    const wrap = new THREE.Group();
    wrap.scale.setScalar(s);
    wrap.add(body);
    this.root.add(wrap);

    const head = bones[BI.Head];
    this.headBone = head;
    this.neckBone = bones[BI.Neck];
    const faceMat = kit.track(new THREE.MeshStandardMaterial({ map: kit.track(faceTexture(look, kit.tex.size >= 1024 ? 1024 : 512)), roughness: 0.55 }));
    const headMesh = new THREE.Mesh(sh.headG, faceMat);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    head.add(headMesh);
    const eyes = new THREE.Mesh(sh.eyeG, kit.track(new THREE.MeshStandardMaterial({ map: eyeTexture(look.eyes), roughness: 0.06, envMapIntensity: 1.6 })));
    head.add(eyes);
    const lids = new THREE.Group();
    lids.position.set(0, EYE_Y, EYE_Z);
    lids.rotation.x = -0.72;
    const lidMesh = new THREE.Mesh(sh.lidsG, faceMat);
    lids.add(lidMesh);
    head.add(lids);
    this.lids = lids;
    let hairG = HAIR_CACHE.get(look.hairStyle);
    if (!hairG) {
      hairG = kit.track(mergeGeometries(buildHair(look.hairStyle).map((g) => (g.attributes.normal ? g : (g.computeVertexNormals(), g))).map((g) => {
        for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
        if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
        return g;
      }), false)!);
      HAIR_CACHE.set(look.hairStyle, hairG);
    }
    const hair = new THREE.Mesh(hairG, kit.pbr({ tex: "hair", color: look.hair, rough: 0.62, side: THREE.DoubleSide, env: 0.7 }));
    hair.castShadow = true;
    head.add(hair);
    const bowG = buildBows(look.hairStyle);
    if (bowG) head.add(new THREE.Mesh(kit.track(bowG), sh.bow));
  }

  private buildFromGlb(asset: CharacterAsset, height: number) {
    const scene = cloneSkinned(asset.gltf.scene);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false;
      }
    });
    // normalise height (GLB units are metres by convention; models may be any size)
    const box = new THREE.Box3().setFromObject(scene);
    const h = box.max.y - box.min.y;
    if (h > 0.01) scene.scale.multiplyScalar((asset.height ?? height) / h);
    scene.position.y -= box.min.y * scene.scale.y;
    this.root.add(scene);
    this.headBone = scene.getObjectByProperty("type", "Bone") ? findBone(scene, /head$/i) : null;
    this.neckBone = findBone(scene, /neck$/i);
    this.glb = { clips: asset.clips, map: asset.clipMap };
  }

  private fitHitbox() {
    const sitting = this.lowerName === "Sitting";
    const h = this.look.height * (sitting ? 0.82 : 1);
    this.hitbox.scale.set(0.5, h, sitting ? 0.75 : 0.4);
    this.hitbox.position.set(0, h / 2, sitting ? 0.15 : 0);
    this.blob.scale.set(sitting ? 0.7 : 0.6, 1, sitting ? 0.9 : 0.6);
    this.blob.position.z = sitting ? 0.12 : 0;
  }

  /** Lower-body animation (with GLB models: the full-body clip that fits best). */
  setLower(name: LowerAnim, fade = 0.4) {
    if (this.lowerName === name) return;
    this.lowerName = name;
    this.fitHitbox();
    if (this.glb) return this.playGlb(fade);
    this.lower = this.swap(this.lower, studentClips()[name], fade);
    // seated pupils keep their forearms on the desk
    if (this.upperName) {
      const u = this.upperName;
      this.upperName = null;
      this.setUpper(u, fade);
    }
  }

  setUpper(name: UpperAnim, fade = 0.4) {
    if (this.upperName === name) return;
    this.upperName = name;
    if (this.glb) return this.playGlb(fade);
    const sit = this.lowerName === "Sitting";
    const clips = studentClips();
    const variant = sit && clips[`${name}Sit`] ? `${name}Sit` : name;
    this.upper = this.swap(this.upper, clips[variant], fade);
  }

  private swap(old: THREE.AnimationAction | null, clip: THREE.AnimationClip, fade: number) {
    const next = this.mixer.clipAction(clip);
    if (next === old) return next;
    next.reset();
    next.timeScale = this.tempo;
    // random phase so pupils never move in unison
    next.time = Math.random() * clip.duration;
    next.setEffectiveWeight(1);
    next.play();
    if (old) {
      if (fade > 0) {
        next.fadeIn(fade);
        old.fadeOut(fade);
      } else old.stop();
    }
    return next;
  }

  private playGlb(fade: number) {
    if (!this.glb) return;
    const lower = this.lowerName ?? "Stand";
    const upper = this.upperName ?? "Idle";
    const wants = lower === "Sitting" ? [`Sitting${upper}`, "Sitting"] : lower === "Walking" ? ["Walking"] : [upper === "WalkArms" ? "Idle" : upper, "Idle"];
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    let clip: THREE.AnimationClip | undefined;
    for (const w of wants) {
      const mapped = this.glb.map[w];
      const target = norm(mapped ?? w);
      clip = this.glb.clips.find((c) => norm(c.name) === target) ?? this.glb.clips.find((c) => norm(c.name).endsWith(target));
      if (clip) break;
    }
    clip ??= this.glb.clips[0];
    if (clip) this.lower = this.swap(this.lower, clip, fade);
  }

  /** Make the pupil glance at a point (e.g. the teacher's head); null to stop. */
  lookAt(target: THREE.Vector3 | null) {
    this.lookTarget = target;
  }

  update(dt: number) {
    this.mixer.update(dt);
    // blinking
    if (this.lids) {
      this.blink -= dt;
      if (this.blink <= 0 && this.blinkT < 0) {
        this.blinkT = 0;
        this.blink = 2.5 + Math.random() * 4;
      }
      if (this.blinkT >= 0) {
        this.blinkT += dt;
        const t = this.blinkT / 0.16;
        const c = t < 0.5 ? t * 2 : Math.max(0, 2 - t * 2);
        this.lids.rotation.x = -0.72 + c * 1.05;
        if (t >= 1) {
          this.blinkT = -1;
          this.lids.rotation.x = -0.72;
        }
      }
    }
    // glance at the teacher (additive on top of the clip). The offset applied last frame is
    // undone first when the clip did not rewrite the bone, so it never accumulates (spinning head).
    for (const g of this.glance) {
      if (g.bone.quaternion.equals(g.after)) g.bone.quaternion.premultiply(g.offset.invert());
    }
    this.glance = [];
    const want = this.lookTarget ? 1 : 0;
    this.lookW += (want - this.lookW) * Math.min(1, dt * 3);
    if (this.headBone && this.lookW > 0.01 && this.lookTarget) {
      const local = this.root.worldToLocal(this.lookTarget.clone());
      const headH = this.lowerName === "Sitting" ? 0.85 : this.look.height * 0.88;
      const yaw = THREE.MathUtils.clamp(Math.atan2(local.x, local.z), -1.0, 1.0);
      const pitch = THREE.MathUtils.clamp(-Math.atan2(local.y - headH, Math.hypot(local.x, local.z)), -0.45, 0.35);
      this.glanceBone(this.headBone, pitch * 0.6 * this.lookW, yaw * 0.65 * this.lookW);
      if (this.neckBone) this.glanceBone(this.neckBone, pitch * 0.25 * this.lookW, yaw * 0.3 * this.lookW);
    }
  }

  private glance: { bone: THREE.Object3D; offset: THREE.Quaternion; after: THREE.Quaternion }[] = [];

  /** Rotates a bone by pitch/yaw given in the pupil's own frame (converted to the bone's parent frame). */
  private glanceBone(bone: THREE.Object3D, pitch: number, yaw: number) {
    const inRoot = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, "YXZ"));
    const rootQ = this.root.getWorldQuaternion(new THREE.Quaternion());
    const parentQ = bone.parent ? bone.parent.getWorldQuaternion(new THREE.Quaternion()) : new THREE.Quaternion();
    // offset in the parent's frame: P⁻¹ · R · q · R⁻¹ · P
    const toParent = parentQ.clone().invert().multiply(rootQ);
    const offset = toParent.clone().multiply(inRoot).multiply(toParent.clone().invert());
    bone.quaternion.premultiply(offset);
    this.glance.push({ bone, offset, after: bone.quaternion.clone() });
  }

  /** World position just above the pupil's head (follows sitting / standing). */
  aboveHead(target: THREE.Vector3, lift = 0.42) {
    if (this.headBone) {
      this.headBone.getWorldPosition(target);
      target.y += (lift - 0.1) * (this.look.height / 1.3) + 0.12;
      return target;
    }
    this.root.getWorldPosition(target);
    target.y += this.look.height + lift * 0.5;
    return target;
  }
}

function findBone(root: THREE.Object3D, re: RegExp): THREE.Object3D | null {
  let found: THREE.Object3D | null = null;
  root.traverse((o) => {
    if (!found && (o as THREE.Bone).isBone && re.test(o.name)) found = o;
  });
  return found;
}

export const STUDENT_LOOKS: StudentLook[] = [
  { name: "Әлия", girl: true, skin: "#E2B590", hair: "#22150F", hairStyle: "braids", eyes: "#4A2E1C", shirt: "#F6F4EF", top: "#5A2A36", legs: "#E9E4DC", shoes: "#2A1F1C", height: 1.29 },
  { name: "Нұрлан", girl: false, skin: "#D4A07A", hair: "#16100C", hairStyle: "short", eyes: "#3A2416", shirt: "#F4F3EF", top: "#1E3A32", legs: "#23272A", shoes: "#1B1917", height: 1.33 },
  { name: "Аружан", girl: true, skin: "#E8BE9B", hair: "#2E1C12", hairStyle: "ponytail", eyes: "#3F2A1A", shirt: "#F6F4EF", top: "#1F3A33", legs: "#E9E4DC", shoes: "#2B201C", height: 1.27 },
  { name: "Ерасыл", girl: false, skin: "#C8946E", hair: "#120D0A", hairStyle: "side", eyes: "#2E1D12", shirt: "#EEF1F4", top: "#2C3746", legs: "#22262D", shoes: "#1A1A1A", height: 1.35 },
  { name: "Дана", girl: true, skin: "#DDAE88", hair: "#3D2618", hairStyle: "bob", eyes: "#5A3C22", shirt: "#F6F4EF", top: "#2C3746", legs: "#2A2A2E", shoes: "#22201E", height: 1.26 },
  { name: "Әли", girl: false, skin: "#D09C76", hair: "#1F1611", hairStyle: "short", eyes: "#3A2416", shirt: "#F3F1EC", top: "#5A2A36", legs: "#26292C", shoes: "#1C1A18", height: 1.31 },
  { name: "Айсұлу", girl: true, skin: "#E5B994", hair: "#24170F", hairStyle: "braids", eyes: "#3F2A1A", shirt: "#F6F4EF", top: "#3A4A40", legs: "#E9E4DC", shoes: "#2A1F1C", height: 1.28 },
  { name: "Тимур", girl: false, skin: "#CB9874", hair: "#1A130F", hairStyle: "side", eyes: "#2E1D12", shirt: "#EEF1F4", top: "#1E3A32", legs: "#23272A", shoes: "#1B1917", height: 1.34 },
  { name: "Мадина", girl: true, skin: "#E0B28C", hair: "#2B1A10", hairStyle: "ponytail", eyes: "#4A2E1C", shirt: "#F6F4EF", top: "#5A2A36", legs: "#2A2A2E", shoes: "#22201E", height: 1.3 },
  { name: "Санжар", girl: false, skin: "#D6A47E", hair: "#17110D", hairStyle: "short", eyes: "#3A2416", shirt: "#F4F3EF", top: "#2C3746", legs: "#22262D", shoes: "#1A1A1A", height: 1.32 },
];
