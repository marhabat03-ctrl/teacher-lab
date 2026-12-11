import { useSyncExternalStore } from "react";
import type * as THREE from "three";
import type { LocationId } from "../data/locations";
import { ambientAudio } from "../lib/ambientAudio";
import { getPanorama } from "../lib/media";

/**
 * Саяхаттың жалғыз күй қоймасы (React-тен тыс та, Three.js сахнасынан да қолжетімді).
 * Локация ауыстыру: fade → қара экран → жаңа панорама жүктеледі → fade-in.
 */
export type Panel = null | "picker" | "about" | "questions";

export interface TourState {
  started: boolean;
  locationId: LocationId;
  target: LocationId;
  /** 1 — экран қараяды, 0 — ашылады. Сахнадағы Fade компоненті осыған ұмтылады. */
  fade: 0 | 1;
  loading: boolean;
  texture: THREE.Texture | null;
  isPhoto: boolean;
  visited: LocationId[];
  panel: Panel;
  soundOn: boolean;
  inVR: boolean;
  message: string | null;
}

let state: TourState = {
  started: false,
  locationId: "home",
  target: "home",
  fade: 1,
  loading: true,
  texture: null,
  isPhoto: false,
  visited: [],
  panel: null,
  soundOn: true,
  inVR: false,
  message: null,
};

const listeners = new Set<() => void>();
export const getTour = () => state;
export function setTour(patch: Partial<TourState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Select one value; keep selectors returning primitives or stable references. */
export function useTour<T>(selector: (s: TourState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state), () => selector(state));
}

/* ── Actions ─────────────────────────────────────────────────────────────── */

let transitioning = false;

/** Opens a location: fade out, swap the panorama, fade in. */
export function goTo(id: LocationId) {
  if (state.texture && id === state.locationId && state.fade === 0) return;
  setTour({ target: id, fade: 1, panel: state.panel === "picker" ? null : state.panel });
  ambientAudio.play(id);
  if (!state.texture) void swap(); // nothing on screen yet — no need to wait for the fade
}

/** Called by the scene once the screen is fully black. */
export async function onFadedOut() {
  if (state.fade === 1) await swap();
}

async function swap() {
  if (transitioning) return;
  transitioning = true;
  try {
    while (state.locationId !== state.target || !state.texture) {
      const id = state.target;
      setTour({ loading: true });
      const pano = await getPanorama(id);
      if (state.target !== id) continue; // a newer choice arrived meanwhile
      const visited = state.started && !state.visited.includes(id) ? [...state.visited, id] : state.visited;
      setTour({ locationId: id, texture: pano.texture, isPhoto: pano.isPhoto, visited });
    }
    setTour({ loading: false, fade: 0 });
  } catch (err) {
    console.error(err);
    setTour({ loading: false, fade: 0, message: "Панораманы жүктеу мүмкін болмады." });
  } finally {
    transitioning = false;
  }
}

export function startTour(id: LocationId = "home") {
  ambientAudio.unlock();
  ambientAudio.setEnabled(state.soundOn);
  setTour({ started: true, panel: null });
  if (id !== state.locationId) return goTo(id);
  if (!state.visited.includes(id)) setTour({ visited: [...state.visited, id] });
  ambientAudio.play(id);
}

export function goHome() {
  goTo("home");
}

export function openPanel(panel: Panel) {
  setTour({ panel });
}

export function toggleSound() {
  const soundOn = !state.soundOn;
  ambientAudio.unlock();
  ambientAudio.setEnabled(soundOn);
  if (soundOn) ambientAudio.play(state.locationId);
  setTour({ soundOn });
}

export function flash(message: string) {
  setTour({ message });
  setTimeout(() => {
    if (state.message === message) setTour({ message: null });
  }, 4500);
}

// Load the opening panorama right away so the start screen's background tour is ready.
goTo("home");
