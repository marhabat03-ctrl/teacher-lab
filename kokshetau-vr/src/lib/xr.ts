import { createXRStore } from "@react-three/xr";
import { useEffect, useState } from "react";
import { ambientAudio } from "./ambientAudio";
import { flash, getTour, openPanel, setTour, startTour } from "../state/tourStore";

/**
 * WebXR store. Контроллер сәулесі (ray) арқылы мәзірді басуға болады;
 * телепорт қажет емес — 360° панорамада оқушы бір нүктеде тұрады.
 * Компьютерде тексеру үшін: npm run dev, сосын http://localhost:5173/?xr-emulator (src/dev/emulator.ts).
 */
export const xrStore = createXRStore({
  emulate: false, // for desktop testing open the dev server with ?xr-emulator (see src/dev/emulator.ts)
  controller: { teleportPointer: false },
  hand: { teleportPointer: false },
  frameRate: "high",
  foveation: 0.5,
  offerSession: false,
});

xrStore.subscribe((s, prev) => {
  if (!!s.session !== !!prev.session) setTour({ inVR: !!s.session });
});

/** "VR режиміне өту": starts the tour (if needed) and asks the browser for an immersive session. */
export async function enterVR() {
  if (!getTour().started) startTour();
  ambientAudio.unlock();
  try {
    if (!(await isVRSupported())) {
      flash("Бұл құрылғы VR режимін қолдамайды. 360° режимде жалғастырыңыз: көріністі саусақпен немесе тінтуірмен айналдырыңыз.");
      return;
    }
    await xrStore.enterVR();
  } catch (err) {
    console.error(err);
    flash("VR режимін іске қосу мүмкін болмады. Браузер рұқсатын тексеріп, қайталап көріңіз.");
  }
}

export function exitVR() {
  void xrStore.getState().session?.end();
}

/** Leaves the headset and opens the lesson questions on the page. */
export function finishInVR() {
  exitVR();
  openPanel("questions");
}

let supported: Promise<boolean> | null = null;
export function isVRSupported(): Promise<boolean> {
  if (!supported) {
    supported = (async () => {
      if (import.meta.env.DEV && location.search.includes("xr-emulator")) return true;
      const xr = (navigator as Navigator & { xr?: { isSessionSupported(m: string): Promise<boolean> } }).xr;
      if (!xr || !window.isSecureContext) return false;
      return xr.isSessionSupported("immersive-vr").catch(() => false);
    })();
  }
  return supported;
}

export function useVRSupported(): boolean | null {
  const [v, setV] = useState<boolean | null>(null);
  useEffect(() => {
    void isVRSupported().then(setV);
  }, []);
  return v;
}
