import { locationById, type LocationId } from "../data/locations";
import { assetUrl } from "./media";

/**
 * Фондық дыбыс. Әр локация үшін /public/audio/<id>.mp3 файлы болса, сол ойнатылады;
 * болмаса Web Audio арқылы синтезделген табиғат шуы (жел, су, құс) қолданылады.
 * Ауысқанда дыбыстар бір-біріне жұмсақ ауысады (crossfade).
 */

type Voice = { stop: (fade: number) => void };

class AmbientAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private current: Voice | null = null;
  private currentId: LocationId | null = null;
  private enabled = true;
  private noise: AudioBuffer | null = null;
  private fileOk = new Map<LocationId, boolean>();
  /** "file" — нақты дыбыс файлы, "synth" — синтезделген демо дыбыс. */
  source: "file" | "synth" | null = null;

  /** Must be called from a user gesture (click / VR entry) so browsers allow sound. */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 1 : 0;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.2);
  }

  async play(id: LocationId) {
    if (!this.ctx || !this.master || id === this.currentId) return;
    this.currentId = id;
    this.current?.stop(1.5);
    const voice = (await this.fileVoice(id)) ?? this.synthVoice(id);
    if (this.currentId !== id) return voice.stop(0); // user already moved on
    this.current = voice;
  }

  private async fileVoice(id: LocationId): Promise<Voice | null> {
    if (this.fileOk.get(id) === false) return null;
    const ctx = this.ctx!;
    const el = new Audio();
    el.loop = true;
    el.crossOrigin = "anonymous";
    el.src = assetUrl(locationById(id).media.audio);
    const ok = await new Promise<boolean>((resolve) => {
      el.oncanplaythrough = () => resolve(true);
      el.onerror = () => resolve(false);
      setTimeout(() => resolve(false), 4000);
    });
    this.fileOk.set(id, ok);
    if (!ok) return null;
    const src = ctx.createMediaElementSource(el);
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(gain).connect(this.master!);
    void el.play().catch(() => undefined);
    gain.gain.setTargetAtTime(0.9, ctx.currentTime, 0.6);
    this.source = "file";
    return {
      stop: (fade) => {
        gain.gain.setTargetAtTime(0, ctx.currentTime, fade / 3 + 0.001);
        setTimeout(() => {
          el.pause();
          src.disconnect();
        }, fade * 1000 + 100);
      },
    };
  }

  private noiseBuffer(): AudioBuffer {
    if (this.noise) return this.noise;
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < d.length; i++) {
      // brown-ish noise: softer than white noise
      b = (b + (Math.random() * 2 - 1) * 0.06) * 0.985;
      d[i] = b * 3;
    }
    this.noise = buf;
    return buf;
  }

  private synthVoice(id: LocationId): Voice {
    const ctx = this.ctx!;
    const { wind, water, birds } = locationById(id).ambience;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.master!);
    const nodes: AudioScheduledSourceNode[] = [];

    const noiseLayer = (level: number, type: BiquadFilterType, freq: number, q: number, lfoRate: number, lfoDepth: number) => {
      if (level <= 0) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer();
      src.loop = true;
      src.playbackRate.value = 0.8 + Math.random() * 0.4;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = level;
      // slow swell: gusts of wind / lapping waves
      const lfo = ctx.createOscillator();
      lfo.frequency.value = lfoRate;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = level * lfoDepth;
      lfo.connect(lfoGain).connect(g.gain);
      src.connect(filter).connect(g).connect(out);
      src.start();
      lfo.start();
      nodes.push(src, lfo);
    };
    noiseLayer(wind * 0.5, "lowpass", 520, 0.7, 0.07, 0.8);
    noiseLayer(wind * 0.15, "bandpass", 1300, 1.2, 0.11, 0.9);
    noiseLayer(water * 0.35, "bandpass", 420, 0.9, 0.23, 0.7);
    noiseLayer(water * 0.12, "highpass", 2400, 0.5, 0.31, 0.9);

    let stopped = false;
    const chirp = () => {
      if (stopped || birds <= 0) return;
      const t = ctx.currentTime + 0.05;
      const notes = 2 + Math.floor(Math.random() * 4);
      const base = 2600 + Math.random() * 1800;
      for (let i = 0; i < notes; i++) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const s = t + i * (0.09 + Math.random() * 0.05);
        o.type = "sine";
        o.frequency.setValueAtTime(base * (1 + Math.random() * 0.15), s);
        o.frequency.exponentialRampToValueAtTime(base * (0.75 + Math.random() * 0.5), s + 0.07);
        g.gain.setValueAtTime(0, s);
        g.gain.linearRampToValueAtTime(0.025 * birds, s + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.08);
        o.connect(g).connect(out);
        o.start(s);
        o.stop(s + 0.1);
      }
      setTimeout(chirp, (2500 + Math.random() * 7000) / birds);
    };
    setTimeout(chirp, 1200);

    out.gain.setTargetAtTime(0.8, ctx.currentTime, 0.8);
    this.source = "synth";
    return {
      stop: (fade) => {
        stopped = true;
        out.gain.setTargetAtTime(0, ctx.currentTime, fade / 3 + 0.001);
        setTimeout(() => {
          nodes.forEach((n) => n.stop());
          out.disconnect();
        }, fade * 1000 + 200);
      },
    };
  }
}

export const ambientAudio = new AmbientAudio();
