import type { ThreeElements } from "@react-three/fiber";
import { useEffect, useMemo, useState, type DependencyList, type Ref } from "react";
import * as THREE from "three";

type MeshProps = Omit<ThreeElements["mesh"], "ref">;

interface Props extends MeshProps {
  /** Width in metres; height follows the canvas aspect ratio. */
  width: number;
  pixels: [number, number];
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  deps: DependencyList;
  meshRef?: Ref<THREE.Mesh>;
}

/** Bumps once the web fonts have loaded, so canvases can redraw with the right typeface. */
function useFontsReady() {
  const [ready, setReady] = useState(() => document.fonts?.status === "loaded");
  useEffect(() => {
    if (!ready) void document.fonts?.ready.then(() => setReady(true));
  }, [ready]);
  return ready;
}

/** A flat panel whose picture is drawn with the 2D canvas API (crisp text in VR without font files). */
export function CanvasPlane({ width, pixels, draw, deps, meshRef, ...mesh }: Props) {
  const [pw, ph] = pixels;
  const fonts = useFontsReady();
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = pw;
    c.height = ph;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, [pw, ph]);

  useEffect(() => {
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, pw, ph);
    draw(ctx, pw, ph);
    texture.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvas, texture, fonts, ...deps]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh ref={meshRef} {...mesh}>
      <planeGeometry args={[width, (width * ph) / pw]} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} depthWrite={false} />
    </mesh>
  );
}
