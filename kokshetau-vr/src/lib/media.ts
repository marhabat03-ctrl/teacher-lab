import * as THREE from "three";
import { locationById, type LocationId } from "../data/locations";
import { paintPanorama } from "./procedural/panorama";

/** Resolves a path inside /public, respecting Vite's `base` (e.g. when hosted under /kokshetau/). */
export const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;

/** Loads an image; resolves null if the file is missing or is not an image. */
export function loadImage(path: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
    img.onerror = () => resolve(null);
    img.src = assetUrl(path);
  });
}

export interface Panorama {
  texture: THREE.Texture;
  /** true — нақты 360° фото; false — демонстрациялық иллюстрация. */
  isPhoto: boolean;
}

const panoramaSize = () => {
  // Phones get a lighter texture; headsets and desktops get 4K.
  const small = Math.min(screen.width, screen.height) < 500 && !/OculusBrowser|Quest|Pico/i.test(navigator.userAgent);
  return small ? 3072 : 4096;
};

const cache = new Map<LocationId, Panorama>();

/** Returns the location's 360° photo if present in /public/panoramas, otherwise paints a demo illustration. */
export async function getPanorama(id: LocationId): Promise<Panorama> {
  const hit = cache.get(id);
  if (hit) return hit;
  const loc = locationById(id);
  const img = await loadImage(loc.media.panorama);
  let pano: Panorama;
  if (img) {
    const tex = new THREE.Texture(img);
    tex.needsUpdate = true;
    pano = { texture: finish(tex), isPhoto: true };
  } else {
    await new Promise((r) => setTimeout(r, 0)); // let the fade frame paint first
    const canvas = paintPanorama(document.createElement("canvas"), loc.demo, panoramaSize());
    pano = { texture: finish(new THREE.CanvasTexture(canvas)), isPhoto: false };
  }
  cache.set(id, pano);
  // Keep GPU memory small on headsets: only the current and the previous panorama stay loaded.
  for (const key of [...cache.keys()]) {
    if (cache.size <= 2) break;
    if (key !== id) {
      cache.get(key)!.texture.dispose();
      cache.delete(key);
    }
  }
  return pano;
}

function finish<T extends THREE.Texture>(tex: T): T {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  return tex;
}

/* ── Thumbnails ─────────────────────────────────────────────────────────── */

const thumbs = new Map<LocationId, Promise<{ image: CanvasImageSource; url: string; isPhoto: boolean }>>();

/** Menu picture: /public/thumbnails/<id>.jpg if present, otherwise a crop of the demo illustration. */
export function getThumbnail(id: LocationId) {
  let p = thumbs.get(id);
  if (!p) {
    p = (async () => {
      const loc = locationById(id);
      const img = await loadImage(loc.media.thumbnail);
      if (img) return { image: img, url: img.src, isPhoto: true };
      const full = paintPanorama(document.createElement("canvas"), loc.demo, 1600);
      const c = document.createElement("canvas");
      c.width = 480;
      c.height = 300;
      // front view: u 0.38–0.62 (86°), elevation +30° … −24° — same 1.6 aspect as the card
      c.getContext("2d")!.drawImage(full, 0.38 * 1600, 800 * (0.5 - 30 / 180), 0.24 * 1600, 240, 0, 0, 480, 300);
      return { image: c, url: c.toDataURL("image/jpeg", 0.85), isPhoto: false };
    })();
    thumbs.set(id, p);
  }
  return p;
}
