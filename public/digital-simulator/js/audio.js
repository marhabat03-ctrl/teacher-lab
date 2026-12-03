/* ==========================================================================
 * Web Audio API: генерацияланған жұмсақ футуристік дыбыстар (файлсыз)
 * ========================================================================== */
window.KA = window.KA || {};

KA.Audio = (function () {
  let ctx = null, master = null, ambient = null, enabled = true;

  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = enabled ? 0.6 : 0; master.connect(ctx.destination);
    startAmbient();
    return true;
  }

  function startAmbient() {
    const g = ctx.createGain(); g.gain.value = 0.0; g.connect(master);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600; lp.connect(g);
    [110, 164.8, 220.5].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = i === 1 ? "triangle" : "sine"; o.frequency.value = f;
      const og = ctx.createGain(); og.gain.value = i === 0 ? 0.5 : 0.22;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07 + i * 0.05;
      const lg = ctx.createGain(); lg.gain.value = 0.15; lfo.connect(lg); lg.connect(og.gain);
      o.connect(og); og.connect(lp); o.start(); lfo.start();
    });
    g.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 3);
    ambient = g;
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol || 0.15, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(dur, freqFrom, freqTo, vol, q) {
    if (!ctx || !enabled) return;
    const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = q || 1.2;
    f.frequency.setValueAtTime(freqFrom, ctx.currentTime); f.frequency.exponentialRampToValueAtTime(freqTo, ctx.currentTime + dur);
    const g = ctx.createGain(); g.gain.value = vol || 0.2;
    s.connect(f); f.connect(g); g.connect(master); s.start();
  }

  return {
    unlock: ensure,
    get enabled() { return enabled; },
    setEnabled(v) {
      enabled = v;
      if (master) master.gain.setTargetAtTime(v ? 0.6 : 0, ctx.currentTime, 0.1);
    },
    step(run) { noise(0.09, run ? 900 : 650, 220, run ? 0.12 : 0.08, 2.5); },
    hover() { tone(1320, 0.12, "sine", 0.05); },
    open() { tone(523, 0.35, "sine", 0.12); tone(784, 0.4, "sine", 0.1, 0.08); tone(1046, 0.5, "triangle", 0.06, 0.16); },
    close() { tone(660, 0.25, "sine", 0.08, 0, 330); },
    toggle(toDigital) { noise(0.9, toDigital ? 200 : 3000, toDigital ? 4000 : 200, 0.18, 0.8); tone(toDigital ? 220 : 880, 0.9, "sine", 0.07, 0, toDigital ? 880 : 220); },
    click() { tone(900, 0.06, "square", 0.03); },
    success() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.6, "triangle", 0.09, i * 0.12)); },
  };
})();
