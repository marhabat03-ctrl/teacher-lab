import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type * as THREE from "three";

/**
 * VR buttons can be pressed three ways: a controller / hand ray (trigger or pinch),
 * a mouse click (when testing in the browser), or by looking at them for a moment (gaze).
 * Everything that can be pressed registers here so the gaze cursor can find it.
 */
export interface Interactive {
  mesh: THREE.Object3D;
  select: () => void;
  setGaze: (on: boolean) => void;
}

export const interactives = new Set<Interactive>();

/** Ignore repeated presses (a ray click and a gaze dwell landing together). */
let lastPress = 0;
export function press(fn: () => void) {
  const now = performance.now();
  if (now - lastPress < 600) return;
  lastPress = now;
  fn();
}

export function useInteractive(onSelect: () => void, enabled = true) {
  const ref = useRef<THREE.Mesh>(null);
  const [pointerHover, setPointerHover] = useState(false);
  const [gazeHover, setGazeHover] = useState(false);
  const select = useRef(onSelect);
  select.current = onSelect;

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh || !enabled) return;
    const item: Interactive = { mesh, select: () => press(() => select.current()), setGaze: setGazeHover };
    interactives.add(item);
    return () => {
      interactives.delete(item);
    };
  }, [enabled]);

  const handlers = enabled
    ? {
        onPointerEnter: (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setPointerHover(true);
        },
        onPointerLeave: () => setPointerHover(false),
        onClick: (e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          press(() => select.current());
        },
      }
    : {};

  return { ref, hovered: enabled && (pointerHover || gazeHover), handlers };
}
