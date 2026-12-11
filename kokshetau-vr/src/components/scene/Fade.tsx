import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { getTour, onFadedOut } from "../../state/tourStore";

const DURATION = 0.55; // seconds for a full fade

/**
 * A small black sphere around the viewer's head. Works the same on screen and inside the
 * headset (a DOM overlay would be invisible in VR). Tells the store when the screen is black.
 */
export function Fade() {
  const mesh = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#02070c", transparent: true, opacity: 1, side: THREE.BackSide, depthTest: false, depthWrite: false, toneMapped: false }),
    [],
  );
  const head = useMemo(() => new THREE.Vector3(), []);
  const notified = useRef(false);

  useFrame(({ camera }, delta) => {
    const m = mesh.current;
    if (!m) return;
    camera.getWorldPosition(head);
    m.position.copy(head);
    const target = getTour().fade;
    const step = Math.min(delta, 0.1) / DURATION;
    material.opacity = target === 1 ? Math.min(1, material.opacity + step) : Math.max(0, material.opacity - step);
    m.visible = material.opacity > 0.002;
    if (target === 1 && material.opacity >= 1 && !notified.current) {
      notified.current = true;
      void onFadedOut();
    }
    if (target === 0) notified.current = false;
  });

  return (
    <mesh ref={mesh} material={material} renderOrder={1000} frustumCulled={false}>
      <sphereGeometry args={[0.25, 24, 16]} />
    </mesh>
  );
}
