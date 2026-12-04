import * as THREE from "three";

/**
 * Spatial school sounds (Web Audio API via THREE.PositionalAudio).
 * All sounds are synthesised at start-up — no audio files to download:
 * birds and wind in the yard, children's murmur and footsteps in the corridor,
 * a door creak, the school bell and soft UI chimes.
 */
type BufName = "birds" | "wind" | "murmur" | "steps" | "door" | "bell" | "click" | "good" | "soft";

export class SchoolAudio {
  readonly listener = new THREE.AudioListener();
  private buffers = new Map<BufName, AudioBuffer>();
  private sounds: THREE.Audio<GainNode | PannerNode>[] = [];
  private oneShotPool: THREE.PositionalAudio[] = [];
  private ui: THREE.Audio | null = null;

  constructor(camera: THREE.Object3D) {
    camera.add(this.listener);
  }

  get ctx() {
    return this.listener.context;
  }

  async resume() {
    try {
      if (this.ctx.state !== "running") await this.ctx.resume();
    } catch {
      /* the browser may refuse until a gesture: sounds start later */
    }
  }

  setMuted(muted: boolean) {
    this.listener.setMasterVolume(muted ? 0 : 1);
  }

  private buf(name: BufName): AudioBuffer {
    let b = this.buffers.get(name);
    if (!b) {
      b = SYNTH[name](this.ctx);
      this.buffers.set(name, b);
    }
    return b;
  }

  /** Looping positional source attached to an object. */
  loop(name: BufName, parent: THREE.Object3D, volume: number, refDistance = 3, offset = 0) {
    const s = new THREE.PositionalAudio(this.listener);
    s.setBuffer(this.buf(name));
    s.setLoop(true);
    s.setRefDistance(refDistance);
    s.setRolloffFactor(1.4);
    s.setDistanceModel("inverse");
    s.setVolume(volume);
    s.offset = offset % s.buffer!.duration;
    parent.add(s);
    s.play();
    this.sounds.push(s);
    return s;
  }

  /** Non-positional ambience (e.g. wind). */
  ambient(name: BufName, volume: number) {
    const s = new THREE.Audio(this.listener);
    s.setBuffer(this.buf(name));
    s.setLoop(true);
    s.setVolume(volume);
    s.play();
    this.sounds.push(s);
    return s;
  }

  /** One-shot positional sound at a world position. */
  play(name: BufName, at: THREE.Vector3, volume = 1, scene?: THREE.Object3D) {
    let s = this.oneShotPool.find((p) => !p.isPlaying);
    if (!s) {
      if (this.oneShotPool.length >= 6) return;
      s = new THREE.PositionalAudio(this.listener);
      s.setRefDistance(2.5);
      s.setRolloffFactor(1.2);
      this.oneShotPool.push(s);
    }
    if (scene && s.parent !== scene) scene.add(s);
    s.position.copy(at);
    s.updateMatrixWorld();
    s.setBuffer(this.buf(name));
    s.setLoop(false);
    s.setVolume(volume);
    s.play();
  }

  /** Interface click / feedback chime in the listener's head. */
  uiSound(name: "click" | "good" | "soft", volume = 0.5) {
    if (!this.ui) this.ui = new THREE.Audio(this.listener);
    if (this.ui.isPlaying) this.ui.stop();
    this.ui.setBuffer(this.buf(name));
    this.ui.setVolume(volume);
    this.ui.play();
  }

  dispose() {
    for (const s of [...this.sounds, ...this.oneShotPool, ...(this.ui ? [this.ui] : [])]) {
      try {
        if (s.isPlaying) s.stop();
        s.disconnect();
      } catch {
        /* already stopped */
      }
      s.removeFromParent();
    }
    this.sounds = [];
    this.oneShotPool = [];
    this.listener.removeFromParent();
    void this.ctx.close().catch(() => undefined);
  }
}

// ── synthesis ─────────────────────────────────────────────────────────────

function make(ctx: BaseAudioContext, seconds: number, fill: (data: Float32Array, sr: number) => void): AudioBuffer {
  const sr = ctx.sampleRate;
  const b = ctx.createBuffer(1, Math.floor(seconds * sr), sr);
  const d = b.getChannelData(0);
  fill(d, sr);
  // tiny fades at both ends avoid clicks when looping
  const f = Math.min(d.length / 4, Math.floor(sr * 0.02));
  for (let i = 0; i < f; i++) {
    d[i] *= i / f;
    d[d.length - 1 - i] *= i / f;
  }
  return b;
}

/** Deterministic pseudo-random so every load sounds the same. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const SYNTH: Record<BufName, (ctx: BaseAudioContext) => AudioBuffer> = {
  birds: (ctx) =>
    make(ctx, 6, (d, sr) => {
      const r = rng(7);
      let t = 0.2;
      while (t < 5.6) {
        const n = 2 + Math.floor(r() * 4);
        const f0 = 2600 + r() * 1800;
        for (let k = 0; k < n; k++) {
          const start = Math.floor((t + k * 0.11) * sr);
          const len = Math.floor((0.05 + r() * 0.05) * sr);
          let ph = 0;
          for (let i = 0; i < len && start + i < d.length; i++) {
            const p = i / len;
            const f = f0 * (1 + 0.35 * Math.sin(p * Math.PI)) - p * 600;
            ph += (2 * Math.PI * f) / sr;
            d[start + i] += Math.sin(ph) * Math.sin(p * Math.PI) * 0.35;
          }
        }
        t += 0.6 + r() * 1.4;
      }
    }),
  wind: (ctx) =>
    make(ctx, 8, (d, sr) => {
      const r = rng(3);
      let lp = 0;
      let lp2 = 0;
      for (let i = 0; i < d.length; i++) {
        lp += 0.02 * (r() * 2 - 1 - lp);
        lp2 += 0.05 * (lp - lp2);
        const env = 0.55 + 0.45 * Math.sin((2 * Math.PI * i) / d.length) * Math.sin((6 * Math.PI * i) / d.length + 1);
        d[i] = lp2 * 6 * env;
      }
      void sr;
    }),
  murmur: (ctx) =>
    make(ctx, 7, (d, sr) => {
      // three children's voices: syllables of a filtered buzz at child pitch
      const voices = [{ f: 260, seed: 11 }, { f: 310, seed: 23 }, { f: 230, seed: 37 }];
      for (const v of voices) {
        const r = rng(v.seed);
        let t = r() * 0.4;
        while (t < 6.6) {
          const words = 2 + Math.floor(r() * 4);
          for (let w = 0; w < words; w++) {
            const start = Math.floor(t * sr);
            const len = Math.floor((0.09 + r() * 0.14) * sr);
            const pitch = v.f * (0.9 + r() * 0.25);
            let ph = 0;
            let lp = 0;
            const cut = 0.12 + r() * 0.1;
            for (let i = 0; i < len && start + i < d.length; i++) {
              const p = i / len;
              ph += pitch * (1 + 0.08 * Math.sin(p * 3)) / sr;
              const saw = 2 * (ph % 1) - 1;
              lp += cut * (saw - lp);
              d[start + i] += lp * Math.sin(p * Math.PI) ** 0.7 * 0.12;
            }
            t += len / sr + 0.03 + r() * 0.08;
          }
          t += 0.35 + r() * 1.1;
        }
      }
    }),
  steps: (ctx) =>
    make(ctx, 1, (d, sr) => {
      const r = rng(5);
      for (const at of [0.05, 0.55]) {
        const start = Math.floor(at * sr);
        const len = Math.floor(0.05 * sr);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          lp += 0.15 * (r() * 2 - 1 - lp);
          d[start + i] += lp * Math.exp(-i / (len / 5)) * 1.4;
        }
      }
    }),
  door: (ctx) =>
    make(ctx, 1.1, (d, sr) => {
      const r = rng(9);
      let ph = 0;
      const len = Math.floor(0.75 * sr);
      for (let i = 0; i < len; i++) {
        const p = i / len;
        const f = 95 + 70 * p + 15 * Math.sin(p * 40) + (r() - 0.5) * 20;
        ph += f / sr;
        const saw = 2 * (ph % 1) - 1;
        d[i] += saw * 0.12 * Math.sin(p * Math.PI);
      }
      const thud = Math.floor(0.8 * sr);
      let lp = 0;
      for (let i = 0; i < Math.floor(0.12 * sr) && thud + i < d.length; i++) {
        lp += 0.08 * (r() * 2 - 1 - lp);
        d[thud + i] += lp * Math.exp(-i / (sr * 0.03)) * 2.2;
      }
    }),
  bell: (ctx) =>
    make(ctx, 2.6, (d, sr) => {
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        const on = t < 1.9 ? 1 : Math.exp(-(t - 1.9) * 8);
        const trem = 0.6 + 0.4 * Math.sin(2 * Math.PI * 22 * t);
        const s = Math.sin(2 * Math.PI * 1046 * t) * 0.5 + Math.sin(2 * Math.PI * 2093 * t) * 0.2 + Math.sin(2 * Math.PI * 1568 * t) * 0.15;
        d[i] = s * trem * on * 0.35;
      }
    }),
  click: (ctx) =>
    make(ctx, 0.08, (d, sr) => {
      for (let i = 0; i < d.length; i++) d[i] = Math.sin((2 * Math.PI * 1250 * i) / sr) * Math.exp(-i / (sr * 0.015)) * 0.5;
    }),
  good: (ctx) =>
    make(ctx, 0.7, (d, sr) => {
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        const f = t < 0.15 ? 784 : t < 0.3 ? 988 : 1319;
        d[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-((t % 0.15) * 10)) * 0.35 * (t < 0.6 ? 1 : 0);
      }
    }),
  soft: (ctx) =>
    make(ctx, 0.5, (d, sr) => {
      for (let i = 0; i < d.length; i++) {
        const t = i / sr;
        d[i] = Math.sin(2 * Math.PI * 440 * t) * Math.exp(-t * 7) * 0.3;
      }
    }),
};
