import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getTour } from "../../state/tourStore";
import { gyro } from "../../lib/gyro";

const MAX_PITCH = THREE.MathUtils.degToRad(85);

/**
 * 360° looking around without a headset:
 *  • drag with the mouse or a finger ("grab the world"),
 *  • mouse wheel / pinch to zoom, arrow keys to turn,
 *  • phone gyroscope when enabled (see lib/gyro.ts),
 *  • slow automatic rotation behind the start screen.
 * Disabled inside an immersive VR session, where the headset drives the camera.
 */
export function LookControls() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const el = useThree((s) => s.gl.domElement);
  const view = useRef({ yaw: 0, pitch: 0, tYaw: 0, tPitch: 0, fov: 75, tFov: 75 });
  const tmp = useMemo(() => ({ euler: new THREE.Euler(0, 0, 0, "YXZ"), q: new THREE.Quaternion(), yawQ: new THREE.Quaternion(), up: new THREE.Vector3(0, 1, 0) }), []);

  useEffect(() => {
    const v = view.current;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const perPixel = () => THREE.MathUtils.degToRad(v.fov) / Math.max(1, el.clientHeight);

    const down = (e: PointerEvent) => {
      if (getTour().inVR) return;
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) pinch = distance();
    };
    const move = (e: PointerEvent) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      if (pointers.size === 1) {
        const k = perPixel();
        if (gyro.enabled) gyro.offset += (e.clientX - p.x) * k;
        else {
          v.tYaw += (e.clientX - p.x) * k;
          v.tPitch = THREE.MathUtils.clamp(v.tPitch + (e.clientY - p.y) * k, -MAX_PITCH, MAX_PITCH);
        }
      }
      p.x = e.clientX;
      p.y = e.clientY;
      if (pointers.size === 2) {
        const d = distance();
        if (pinch > 0) v.tFov = THREE.MathUtils.clamp(v.tFov * (pinch / d), 35, 95);
        pinch = d;
      }
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      pinch = 0;
    };
    const distance = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      v.tFov = THREE.MathUtils.clamp(v.tFov + e.deltaY * 0.03, 35, 95);
    };
    const key = (e: KeyboardEvent) => {
      if (!getTour().started || (e.target as HTMLElement)?.closest?.("input,textarea")) return;
      const s = THREE.MathUtils.degToRad(12);
      if (e.key === "ArrowLeft") v.tYaw += s;
      else if (e.key === "ArrowRight") v.tYaw -= s;
      else if (e.key === "ArrowUp") v.tPitch = Math.min(MAX_PITCH, v.tPitch + s);
      else if (e.key === "ArrowDown") v.tPitch = Math.max(-MAX_PITCH, v.tPitch - s);
    };
    el.style.touchAction = "none";
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
    };
  }, [el]);

  // A new location starts facing its main view.
  useEffect(() => {
    let last = getTour().locationId;
    const id = setInterval(() => {
      const now = getTour().locationId;
      if (now !== last) {
        last = now;
        const v = view.current;
        v.yaw = v.tYaw = 0;
        v.pitch = v.tPitch = 0;
        gyro.recenter();
      }
    }, 100);
    return () => clearInterval(id);
  }, []);

  useFrame((_, delta) => {
    const tour = getTour();
    if (tour.inVR) return;
    const v = view.current;
    const dt = Math.min(delta, 0.1);
    if (!tour.started) v.tYaw += dt * 0.035; // idle drift behind the start screen
    const k = 1 - Math.exp(-dt * 12);
    v.yaw += (v.tYaw - v.yaw) * k;
    v.pitch += (v.tPitch - v.pitch) * k;
    v.fov += (v.tFov - v.fov) * k;
    if (Math.abs(camera.fov - v.fov) > 0.01) {
      camera.fov = v.fov;
      camera.updateProjectionMatrix();
    }
    if (gyro.enabled && gyro.read(tmp.q)) {
      tmp.yawQ.setFromAxisAngle(tmp.up, gyro.offset);
      camera.quaternion.copy(tmp.yawQ).multiply(tmp.q);
      return;
    }
    tmp.euler.set(v.pitch, v.yaw, 0, "YXZ");
    camera.quaternion.setFromEuler(tmp.euler);
  });

  return null;
}
