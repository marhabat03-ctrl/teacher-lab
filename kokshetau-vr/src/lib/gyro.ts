import * as THREE from "three";

/**
 * Phone gyroscope → camera orientation (the classic DeviceOrientationControls maths).
 * On iOS the permission must be requested from a button press.
 */
const zee = new THREE.Vector3(0, 0, 1);
const euler = new THREE.Euler();
const q0 = new THREE.Quaternion();
const q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); // camera looks out the back of the device
const deg = THREE.MathUtils.degToRad;

let last: DeviceOrientationEvent | null = null;
let pendingRecenter = false;
const onOrientation = (e: DeviceOrientationEvent) => {
  if (e.alpha !== null) last = e;
};

export const gyro = {
  enabled: false,
  /** Extra yaw added by dragging while the gyroscope is on. */
  offset: 0,
  available: typeof window !== "undefined" && "DeviceOrientationEvent" in window && matchMedia("(pointer: coarse)").matches,

  async enable(): Promise<boolean> {
    const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (DOE.requestPermission) {
      const res = await DOE.requestPermission().catch(() => "denied");
      if (res !== "granted") return false;
    }
    window.addEventListener("deviceorientation", onOrientation);
    this.enabled = true;
    this.recenter();
    return true;
  },

  disable() {
    window.removeEventListener("deviceorientation", onOrientation);
    this.enabled = false;
    last = null;
  },

  /** Turns the view so that wherever the phone points now becomes "straight ahead". */
  recenter() {
    pendingRecenter = true;
  },

  /** Writes the device orientation into q; false until the first reading arrives. */
  read(q: THREE.Quaternion): boolean {
    if (!last) return false;
    const orient = deg((screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation) || 0);
    euler.set(deg(last.beta ?? 0), deg(last.alpha ?? 0), -deg(last.gamma ?? 0), "YXZ");
    q.setFromEuler(euler);
    q.multiply(q1);
    q.multiply(q0.setFromAxisAngle(zee, -orient));
    if (pendingRecenter) {
      pendingRecenter = false;
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
      this.offset = -Math.atan2(-fwd.x, -fwd.z);
    }
    return true;
  },
};
