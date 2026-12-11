import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useTour } from "../../state/tourStore";

/**
 * 360° panorama on the inside of a large sphere. The sphere follows the viewer's head,
 * so the image never shows parallax (it behaves like a real 360° photo).
 * Rotated so that the centre of the equirectangular image (u = 0.5) is straight ahead.
 */
export function Panorama() {
  const texture = useTour((s) => s.texture);
  const group = useRef<THREE.Group>(null);
  const head = useMemo(() => new THREE.Vector3(), []);
  const geometry = useMemo(() => {
    const g = new THREE.SphereGeometry(60, 128, 64);
    g.scale(-1, 1, 1); // look at the texture from inside, not mirrored
    return g;
  }, []);

  useFrame(({ camera }) => {
    camera.getWorldPosition(head);
    group.current?.position.copy(head);
  });

  if (!texture) return null;
  return (
    <group ref={group}>
      <mesh geometry={geometry} rotation-y={-Math.PI / 2} renderOrder={-10}>
        <meshBasicMaterial key={texture.uuid} map={texture} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
}
