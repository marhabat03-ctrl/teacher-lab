import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { interactives, type Interactive } from "./interactive";

const DWELL = 2; // seconds of looking at a button to press it
const SEGMENTS = 48;

/**
 * Gaze selection for headsets without controllers (or when the student prefers it):
 * a small ring sits where the student is looking; on a button it fills up and presses it.
 */
export function GazeCursor() {
  const group = useRef<THREE.Group>(null);
  const progressMesh = useRef<THREE.Mesh>(null);
  const tmp = useMemo(() => ({ ray: new THREE.Raycaster(), head: new THREE.Vector3(), dir: new THREE.Vector3(), hits: [] as THREE.Intersection[] }), []);
  const state = useRef<{ target: Interactive | null; time: number; fired: boolean }>({ target: null, time: 0, fired: false });
  const ring = useMemo(() => new THREE.RingGeometry(0.011, 0.016, SEGMENTS, 1), []);
  const progress = useMemo(() => new THREE.RingGeometry(0.011, 0.016, SEGMENTS, 1, Math.PI / 2), []);

  useFrame(({ camera }, delta) => {
    const g = group.current;
    if (!g) return;
    camera.getWorldPosition(tmp.head);
    camera.getWorldDirection(tmp.dir);
    tmp.ray.set(tmp.head, tmp.dir);
    tmp.ray.far = 5;

    let best: { item: Interactive; dist: number } | null = null;
    for (const item of interactives) {
      tmp.hits.length = 0;
      item.mesh.raycast(tmp.ray, tmp.hits);
      const d = tmp.hits[0]?.distance;
      if (d !== undefined && (!best || d < best.dist)) best = { item, dist: d };
    }

    const s = state.current;
    const target = best?.item ?? null;
    if (target !== s.target) {
      s.target?.setGaze(false);
      target?.setGaze(true);
      s.target = target;
      s.time = 0;
      s.fired = false;
    } else if (target && !s.fired) {
      s.time += Math.min(delta, 0.1);
      if (s.time >= DWELL) {
        s.fired = true;
        target.select();
      }
    }

    const dist = best ? best.dist - 0.01 : 1.5;
    g.position.copy(tmp.head).addScaledVector(tmp.dir, dist);
    g.quaternion.copy(camera.getWorldQuaternion(new THREE.Quaternion()));
    g.scale.setScalar(dist / 1.25);
    const p = target && !s.fired ? s.time / DWELL : 0;
    if (progressMesh.current) {
      progressMesh.current.visible = p > 0.02;
      progress.setDrawRange(0, Math.floor(p * SEGMENTS) * 6);
    }
  });

  return (
    <group ref={group}>
      <mesh geometry={ring} renderOrder={999}>
        <meshBasicMaterial color="#ffffff" transparent opacity={0.65} depthTest={false} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={progressMesh} geometry={progress} renderOrder={1000}>
        <meshBasicMaterial color="#38b6ff" depthTest={false} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
