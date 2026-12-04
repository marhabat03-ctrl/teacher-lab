import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Optional GLB models. /vr/models/manifest.json lists slots for characters and
 * furniture; every slot is null until a real model is added, and then the
 * procedural placeholder is replaced. Nothing is assumed to exist: a missing or
 * broken file simply falls back to the procedural version (and is logged once).
 */

export const MANIFEST_URL = "/vr/models/manifest.json";

export type PropSlot = "studentDesk" | "studentChair" | "teacherDesk" | "teacherChair" | "bookshelf" | "computer" | "plant" | "locker";

export interface CharacterAsset {
  gltf: GLTF;
  clips: THREE.AnimationClip[];
  clipMap: Record<string, string | null>;
  height: number | null;
}

export interface SchoolAssets {
  girl: CharacterAsset | null;
  boy: CharacterAsset | null;
  props: Partial<Record<PropSlot, THREE.Object3D>>;
  /** Human-readable status of each slot, for the help panel / console. */
  report: string[];
}

interface Manifest {
  characters?: Record<"girl" | "boy", { url: string | null; height?: number | null; clips?: Record<string, string | null> } | undefined>;
  animations?: string[];
  props?: Partial<Record<PropSlot, string | null>>;
}

const EMPTY: SchoolAssets = { girl: null, boy: null, props: {}, report: [] };

export async function loadAssets(onProgress?: (label: string) => void): Promise<SchoolAssets> {
  let manifest: Manifest;
  try {
    const res = await fetch(MANIFEST_URL, { cache: "no-cache" });
    if (!res.ok) return EMPTY;
    manifest = (await res.json()) as Manifest;
  } catch {
    return EMPTY;
  }
  const urls = [manifest.characters?.girl?.url, manifest.characters?.boy?.url, ...(manifest.animations ?? []), ...Object.values(manifest.props ?? {})].filter((u): u is string => typeof u === "string" && u.length > 0);
  if (urls.length === 0) return { ...EMPTY, report: ["GLB модельдер қосылмаған — процедуралық модельдер қолданылады."] };

  onProgress?.("GLB модельдер жүктелуде");
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/libs/meshopt_decoder.module.js")]);
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const report: string[] = [];
  const load = async (url: string, what: string): Promise<GLTF | null> => {
    try {
      const g = await loader.loadAsync(url);
      report.push(`${what}: ${url} ✓`);
      return g;
    } catch (e) {
      report.push(`${what}: ${url} жүктелмеді — процедуралық нұсқа қолданылады`);
      console.warn(`[vr] ${what} GLB could not be loaded`, url, e);
      return null;
    }
  };

  const extra: THREE.AnimationClip[] = [];
  for (const url of manifest.animations ?? []) {
    const g = await load(url, "Анимация");
    if (g) extra.push(...g.animations);
  }
  const character = async (key: "girl" | "boy"): Promise<CharacterAsset | null> => {
    const c = manifest.characters?.[key];
    if (!c?.url) return null;
    const g = await load(c.url, key === "girl" ? "Оқушы қыз" : "Оқушы ұл");
    if (!g) return null;
    return { gltf: g, clips: [...g.animations, ...extra], clipMap: c.clips ?? {}, height: c.height ?? null };
  };
  const [girl, boy] = await Promise.all([character("girl"), character("boy")]);
  const props: SchoolAssets["props"] = {};
  await Promise.all(
    Object.entries(manifest.props ?? {}).map(async ([slot, url]) => {
      if (!url) return;
      const g = await load(url, slot);
      if (g) props[slot as PropSlot] = g.scene;
    }),
  );
  return { girl: girl ?? boy, boy: boy ?? girl, props, report };
}

/**
 * Clone of a prop GLB fitted to the placeholder's size (by height, or by the
 * largest horizontal side when height is 0), standing on y = 0, facing +z.
 */
export function fitProp(template: THREE.Object3D, size: THREE.Vector3): THREE.Object3D {
  const o = template.clone(true);
  const box = new THREE.Box3().setFromObject(o);
  const s = box.getSize(new THREE.Vector3());
  const k = size.y > 0 && s.y > 1e-3 ? size.y / s.y : Math.max(size.x, size.z) / Math.max(s.x, s.z, 1e-3);
  o.scale.multiplyScalar(k);
  const c = box.getCenter(new THREE.Vector3());
  o.position.set(-c.x * k, -box.min.y * k, -c.z * k);
  const wrap = new THREE.Group();
  wrap.add(o);
  wrap.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  return wrap;
}
