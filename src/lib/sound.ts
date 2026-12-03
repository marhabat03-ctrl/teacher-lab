"use client";

/**
 * Tiny game sound effects synthesized with the Web Audio API (no audio files).
 * Muted state is remembered per browser.
 */
export type SoundKind = "correct" | "wrong" | "flip" | "tap" | "tick" | "win" | "lose" | "asyq";

const KEY = "tl-sound-muted";
let ctx: AudioContext | null = null;

/* ── Plucked-string (Karplus–Strong) voice: a dombyra-like timbre generated in the browser ── */
function pluck(a: AudioContext, freq: number, when: number, vol = 0.22, dur = 1.1) {
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  const period = Math.max(2, Math.round(a.sampleRate / freq));
  for (let i = 0; i < period; i++) data[i] = Math.random() * 2 - 1;
  for (let i = period; i < len; i++) data[i] = 0.996 * 0.5 * (data[i - period] + data[i - period + 1]);
  const src = a.createBufferSource();
  src.buffer = buf;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(g).connect(a.destination);
  src.start(a.currentTime + when);
}

function drum(a: AudioContext, when: number, vol = 0.35) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.frequency.setValueAtTime(120, a.currentTime + when);
  o.frequency.exponentialRampToValueAtTime(45, a.currentTime + when + 0.18);
  g.gain.setValueAtTime(vol, a.currentTime + when);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + when + 0.22);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + when);
  o.stop(a.currentTime + when + 0.25);
}

/** Bone-on-bone «тық» of an asyq: two short filtered noise clicks. */
function clack(a: AudioContext) {
  [0, 0.07].forEach((t, i) => {
    const len = Math.floor(a.sampleRate * 0.05);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 6);
    const src = a.createBufferSource();
    src.buffer = buf;
    const bp = a.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = i ? 2400 : 3200;
    bp.Q.value = 6;
    const g = a.createGain();
    g.gain.value = 0.9;
    src.connect(bp).connect(g).connect(a.destination);
    src.start(a.currentTime + t);
  });
}

/*
 * Original background tunes in the spirit of a dombyra küi (not a recording of any existing piece):
 * D–G tuning, pentatonic runs over a drone, energetic for the tug of war, lighter for asyq.
 */
const D = 146.83, G = 196.0, A = 220.0, B = 246.94, C5 = 261.63, D5 = 293.66, E5 = 329.63;
const TUNES: Record<"arqan" | "asyq", { bpm: number; notes: (number | 0)[]; drum: boolean }> = {
  arqan: { bpm: 168, drum: true, notes: [D5, A, D5, A, E5, D5, C5, A, G, A, B, A, G, D, G, 0, D5, D5, E5, D5, C5, A, G, A, B, D5, B, A, G, D, G, 0] },
  asyq: { bpm: 132, drum: false, notes: [G, B, D5, B, A, G, A, 0, D5, E5, D5, B, A, B, G, 0, A, B, A, G, D, G, A, B, D5, B, A, G, A, G, D, 0] },
};
let musicTimer: ReturnType<typeof setInterval> | null = null;

export function startMusic(kind: "arqan" | "asyq") {
  stopMusic();
  if (isMuted()) return;
  const a = audio();
  if (!a) return;
  const tune = TUNES[kind];
  const stepSec = 60 / tune.bpm / 2;
  let i = 0;
  const tick = () => {
    if (isMuted()) return stopMusic();
    // schedule one bar (8 steps) ahead
    for (let k = 0; k < 8; k++) {
      const n = tune.notes[(i + k) % tune.notes.length];
      const t = k * stepSec;
      if (n) pluck(a, n, t, 0.16);
      if ((i + k) % 4 === 0) pluck(a, D / 2, t, 0.1, 1.6); // low drone string
      if (tune.drum && (i + k) % 2 === 0) drum(a, t, (i + k) % 4 === 0 ? 0.32 : 0.18);
    }
    i += 8;
  };
  tick();
  musicTimer = setInterval(tick, stepSec * 8 * 1000);
}

export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}

/** «Алға! Алға!» — spoken with the browser's speech synthesis (Kazakh voice if available). */
export function cheer(text = "Алға! Алға!") {
  if (isMuted() || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find((v) => v.lang.startsWith("kk")) ?? voices.find((v) => v.lang.startsWith("ru"));
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? "kk-KZ";
  u.rate = 1.15;
  u.pitch = 1.2;
  u.volume = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function isMuted(): boolean {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
}
export function setMuted(v: boolean) {
  try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* ignore */ }
  if (v) {
    stopMusic();
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(a: AudioContext, freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.18) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, a.currentTime + start);
  g.gain.setValueAtTime(0.0001, a.currentTime + start);
  g.gain.exponentialRampToValueAtTime(vol, a.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + start);
  o.stop(a.currentTime + start + dur + 0.05);
}

export function playSound(kind: SoundKind) {
  if (isMuted()) return;
  const a = audio();
  if (!a) return;
  switch (kind) {
    case "correct": [523, 659, 784].forEach((f, i) => tone(a, f, i * 0.09, 0.22, "triangle")); break;
    case "wrong": tone(a, 196, 0, 0.18, "square", 0.08); tone(a, 147, 0.16, 0.28, "square", 0.08); break;
    case "flip": tone(a, 880, 0, 0.06, "triangle", 0.1); tone(a, 1320, 0.04, 0.06, "triangle", 0.08); break;
    case "tap": tone(a, 660, 0, 0.07, "sine", 0.12); break;
    case "tick": tone(a, 1000, 0, 0.05, "square", 0.05); break;
    case "win": [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(a, f, i * 0.12, 0.25, "triangle", 0.16)); break;
    case "lose": [392, 349, 311, 262].forEach((f, i) => tone(a, f, i * 0.16, 0.3, "sine", 0.12)); break;
    case "asyq": clack(a); break;
  }
}
