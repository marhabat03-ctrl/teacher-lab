"use client";

/**
 * Tiny game sound effects synthesized with the Web Audio API (no audio files).
 * Muted state is remembered per browser.
 */
export type SoundKind = "correct" | "wrong" | "flip" | "tap" | "tick" | "win" | "lose";

const KEY = "tl-sound-muted";
let ctx: AudioContext | null = null;

export function isMuted(): boolean {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
}
export function setMuted(v: boolean) {
  try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* ignore */ }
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
  }
}
