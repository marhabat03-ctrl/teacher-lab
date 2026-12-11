"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, FlipHorizontal2, Maximize2, Minimize2, RotateCcw, Shuffle, Sparkles, Users, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * «Оқушы таңдау»: the classroom camera finds the people in the frame and a spinning
 * highlight stops on one of them. Detection runs only in this browser (MediaPipe);
 * no image leaves the device and nobody is identified — only "a person is here".
 */

interface Box { x: number; y: number; w: number; h: number; score: number }
type Phase = "idle" | "loading" | "live" | "spinning" | "picked" | "error";

/** Frames are scaled to this width before detection (the model works at 448 px anyway). */
const DETECT_WIDTH = 960;

/** Runs the detector in a Web Worker; one request at a time, answered with boxes in frame pixels. */
class DetectorClient {
  private worker: Worker;
  private seq = 0;
  private waiting = new Map<number, (r: { boxes: Box[]; ms: number }) => void>();
  ready: Promise<void>;
  lastMs = 0;

  constructor() {
    this.worker = new Worker("/mediapipe/detector-worker.js");
    this.ready = new Promise((resolve, reject) => {
      this.worker.onmessage = (e: MessageEvent) => {
        const m = e.data;
        if (m.type === "ready") resolve();
        else if (m.type === "error") reject(new Error(m.message));
        else if (m.type === "result") {
          this.lastMs = m.ms;
          this.waiting.get(m.id)?.({ boxes: m.boxes, ms: m.ms });
          this.waiting.delete(m.id);
        }
      };
      this.worker.onerror = (e) => reject(new Error(e.message));
    });
    this.worker.postMessage({ type: "init" });
  }

  async detect(source: HTMLVideoElement | HTMLCanvasElement): Promise<Box[]> {
    await this.ready;
    const W = source instanceof HTMLVideoElement ? source.videoWidth : source.width;
    const H = source instanceof HTMLVideoElement ? source.videoHeight : source.height;
    const scale = W > DETECT_WIDTH ? W / DETECT_WIDTH : 1;
    const frame = await createImageBitmap(source, { resizeWidth: Math.round(W / scale), resizeHeight: Math.round(H / scale), resizeQuality: "medium" });
    const id = ++this.seq;
    const result = new Promise<{ boxes: Box[]; ms: number }>((resolve) => this.waiting.set(id, resolve));
    this.worker.postMessage({ type: "detect", id, frame, scale }, [frame]);
    return dedupe((await result).boxes);
  }

  close() {
    this.worker.terminate();
  }
}

/** Drops boxes mostly inside another one (a body and its own head, two hits on one pupil). */
function dedupe(boxes: Box[]): Box[] {
  const sorted = [...boxes].sort((a, b) => b.score - a.score);
  const kept: Box[] = [];
  for (const b of sorted) {
    const covered = kept.some((k) => {
      const ix = Math.max(0, Math.min(k.x + k.w, b.x + b.w) - Math.max(k.x, b.x));
      const iy = Math.max(0, Math.min(k.y + k.h, b.y + b.h) - Math.max(k.y, b.y));
      return (ix * iy) / Math.min(k.w * k.h, b.w * b.h) > 0.6;
    });
    if (!covered) kept.push(b);
  }
  return kept;
}

/** The head is roughly the top part of a person box; the ring is drawn there. */
const head = (b: Box) => {
  const r = Math.max(18, Math.min(b.w * 0.42, b.h * 0.22));
  return { cx: b.x + b.w / 2, cy: b.y + Math.min(b.h * 0.2, r * 1.15), r };
};

function randomInt(n: number) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] % n;
}

function useBeeper(enabled: boolean) {
  const ctx = useRef<AudioContext | null>(null);
  return useCallback((freq: number, dur = 0.05, vol = 0.08) => {
    if (!enabled) return;
    try {
      ctx.current ??= new AudioContext();
      const c = ctx.current;
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.value = freq;
      o.type = "triangle";
      g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + dur);
    } catch {
      /* sound is optional */
    }
  }, [enabled]);
}

export function ClassPicker() {
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useRef<HTMLCanvasElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const detector = useRef<DetectorClient | null>(null);
  const busy = useRef(false);
  const boxes = useRef<Box[]>([]);
  const highlight = useRef<{ boxes: Box[]; active: number; final: boolean } | null>(null);
  const lastT = useRef(0);

  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const [count, setCount] = useState(0);
  const [mirror, setMirror] = useState(true);
  const [sound, setSound] = useState(true);
  const [noRepeat, setNoRepeat] = useState(true);
  const [picked, setPicked] = useState<{ x: number; y: number }[]>([]);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [full, setFull] = useState(false);
  const [notice, setNotice] = useState("");
  const beep = useBeeper(sound);
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;
  const mirrorRef = useRef(mirror);
  mirrorRef.current = mirror;

  /* ── drawing ── */
  const draw = useCallback(() => {
    const cv = canvas.current;
    const v = video.current;
    if (!cv || !v) return;
    const frozen = phaseRef.current === "spinning" || phaseRef.current === "picked";
    const src: HTMLVideoElement | HTMLCanvasElement | null = frozen ? still.current : v;
    if (!src) return;
    const W = frozen ? (src as HTMLCanvasElement).width : v.videoWidth;
    const H = frozen ? (src as HTMLCanvasElement).height : v.videoHeight;
    if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
    }
    const ctx = cv.getContext("2d")!;
    const m = mirrorRef.current;
    ctx.save();
    if (m) {
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(src, 0, 0, W, H);
    ctx.restore();
    const flip = (b: Box): Box => (m ? { ...b, x: W - b.x - b.w } : b);
    const unit = Math.max(2, W / 400);
    const hl = highlight.current;

    if (!hl) {
      // live: soft markers on every detected person
      for (const b of boxes.current.map(flip)) {
        const h = head(b);
        ctx.strokeStyle = "rgba(255,255,255,0.75)";
        ctx.lineWidth = unit;
        ctx.setLineDash([unit * 3, unit * 2]);
        ctx.beginPath();
        ctx.arc(h.cx, h.cy, h.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      return;
    }

    const list = hl.boxes.map(flip);
    const cur = list[hl.active];
    if (hl.final && cur) {
      // spotlight: darken everything except the chosen pupil
      const h = head(cur);
      const rx = Math.max(cur.w * 0.75, h.r * 1.8);
      const ry = Math.max(cur.h * 0.62, h.r * 2.2);
      const cy = cur.y + cur.h * 0.45;
      ctx.save();
      ctx.fillStyle = "rgba(10,20,15,0.62)";
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.ellipse(h.cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill("evenodd");
      ctx.restore();
    }
    list.forEach((b, i) => {
      const h = head(b);
      const on = i === hl.active;
      ctx.lineWidth = on ? unit * (hl.final ? 4 : 3) : unit;
      ctx.strokeStyle = on ? "#f2c230" : "rgba(255,255,255,0.45)";
      if (on) {
        ctx.shadowColor = "#f2c230";
        ctx.shadowBlur = unit * 12;
      }
      ctx.beginPath();
      ctx.arc(h.cx, h.cy, on ? h.r * 1.25 : h.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    });
    if (hl.final && cur) {
      const h = head(cur);
      const label = "Сен!";
      ctx.font = `700 ${Math.round(h.r * 0.9 + unit * 8)}px system-ui, sans-serif`;
      const tw = ctx.measureText(label).width;
      const pad = unit * 5;
      const ly = Math.max(h.cy - h.r * 1.25 - pad * 3, pad * 4);
      ctx.fillStyle = "#f2c230";
      ctx.beginPath();
      ctx.roundRect(h.cx - tw / 2 - pad * 2, ly - pad * 3.4, tw + pad * 4, pad * 5.2, pad * 2);
      ctx.fill();
      ctx.fillStyle = "#1b2a22";
      ctx.textAlign = "center";
      ctx.fillText(label, h.cx, ly);
    }
  }, []);

  /* ── render + live detection loop ── */
  useEffect(() => {
    let raf = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const v = video.current;
      // Live markers: one detection at a time, spaced by how long the device needs, paused in a hidden tab.
      const gap = Math.max(500, (detector.current?.lastMs ?? 0) * 2);
      if (phaseRef.current === "live" && detector.current && !busy.current && !document.hidden && v && v.readyState >= 2 && t - lastT.current > gap) {
        lastT.current = t;
        busy.current = true;
        detector.current.detect(v)
          .then((found) => {
            if (phaseRef.current === "live") {
              boxes.current = found;
              setCount(found.length);
            }
          })
          .catch(() => undefined)
          .finally(() => {
            busy.current = false;
            lastT.current = performance.now();
          });
      }
      if (phaseRef.current !== "idle" && phaseRef.current !== "error") draw();
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [draw]);

  const stopCamera = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };
  useEffect(() => () => {
    stopCamera();
    detector.current?.close();
    detector.current = null;
  }, []);

  const start = async (id = deviceId) => {
    setError("");
    setPhase("loading");
    try {
      stopCamera();
      const s = await navigator.mediaDevices.getUserMedia({
        video: id ? { deviceId: { exact: id }, width: { ideal: 1920 }, height: { ideal: 1080 } } : { facingMode: "user", width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      stream.current = s;
      const v = video.current!;
      v.srcObject = s;
      await v.play();
      const list = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
      setDevices(list);
      setDeviceId(s.getVideoTracks()[0]?.getSettings().deviceId ?? id);
      detector.current ??= new DetectorClient();
      await detector.current.ready;
      highlight.current = null;
      setPhase("live");
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      setError(
        name === "NotAllowedError" ? "Камераға рұқсат берілмеді. Мекенжай жолындағы сайт белгісін басып, «Камера → Рұқсат беру» таңдаңыз. Тақтада «Этот сайт не может запросить разрешение» шықса, экрандағы қалқыма құралдар панелін жауып, қайталаңыз немесе Chrome → Настройки → Настройки сайтов → Камера бөлімінен осы сайтқа рұқсат беріңіз."
          : name === "NotFoundError" || name === "OverconstrainedError" ? "Камера табылмады. Тақтаға камера қосылғанын тексеріңіз."
            : name === "NotReadableError" ? "Камераны басқа бағдарлама (мысалы, Zoom) пайдаланып тұр. Оны жауып, қайталаңыз."
              : "Камераны немесе тану модулін іске қосу мүмкін болмады. Интернет байланысын тексеріп, қайталаңыз.",
      );
      setPhase("error");
    }
  };

  const near = (b: Box, W: number, H: number) =>
    picked.some((p) => Math.hypot((b.x + b.w / 2) / W - p.x, (b.y + b.h / 2) / H - p.y) < 0.07);

  const pick = async () => {
    const v = video.current;
    if (!v || !detector.current || phaseRef.current === "spinning") return;
    setNotice("");
    // freeze the frame, so the chosen pupil stays marked even if they move
    const c = (still.current ??= document.createElement("canvas"));
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    setPhase("spinning");
    highlight.current = { boxes: [], active: 0, final: false };
    let found: Box[] = [];
    try {
      found = await detector.current.detect(c);
    } catch {
      found = boxes.current;
    }
    if (found.length === 0) {
      highlight.current = null;
      setPhase("live");
      setNotice("Кадрдан ешкім табылмады. Камераны сыныпқа бұрып, жарықты тексеріңіз.");
      return;
    }
    let pool = found.map((_, i) => i);
    if (noRepeat) {
      const fresh = pool.filter((i) => !near(found[i], c.width, c.height));
      if (fresh.length === 0) {
        setPicked([]);
        setNotice("Барлығы таңдалды — тізім басынан басталды.");
      } else pool = fresh;
    }
    const target = pool[randomInt(pool.length)];
    highlight.current = { boxes: found, active: randomInt(found.length), final: false };
    setPhase("spinning");

    // roulette: fast at first, slowing down, landing on the target
    const steps = Math.max(14, Math.min(26, found.length * 3));
    for (let i = 0; i < steps; i++) {
      const last = i === steps - 1;
      let next = last ? target : randomInt(found.length);
      if (!last && found.length > 1 && next === highlight.current.active) next = (next + 1) % found.length;
      highlight.current = { boxes: found, active: next, final: false };
      beep(520 + (i % 2) * 90, 0.04);
      await new Promise((r) => setTimeout(r, 55 + Math.pow(i / steps, 2.4) * 420));
    }
    highlight.current = { boxes: found, active: target, final: true };
    beep(660, 0.12, 0.1);
    setTimeout(() => beep(880, 0.25, 0.1), 120);
    const b = found[target];
    setPicked((p) => [...p, { x: (b.x + b.w / 2) / c.width, y: (b.y + b.h / 2) / c.height }]);
    setCount(found.length);
    setPhase("picked");
  };

  const backToLive = () => {
    highlight.current = null;
    setPhase("live");
  };

  const toggleFull = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await wrap.current?.requestFullscreen();
    } catch {
      /* not supported */
    }
  };
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  // Space / Enter picks, Escape returns to the live view (handy with a whiteboard remote).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("select, input, textarea")) return;
      if ((e.key === " " || e.key === "Enter") && (phaseRef.current === "live" || phaseRef.current === "picked")) {
        e.preventDefault();
        void pick();
      } else if (e.key === "Escape" && phaseRef.current === "picked") backToLive();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const running = phase === "live" || phase === "spinning" || phase === "picked";

  return (
    <div ref={wrap} className={cn("relative overflow-hidden rounded-2xl border border-line bg-[#0f1a15] text-white shadow-card", full && "flex h-screen flex-col rounded-none border-0")}>
      <div className={cn("relative flex items-center justify-center", full ? "min-h-0 flex-1" : "aspect-video")}>
        <video ref={video} playsInline muted className="hidden" />
        <canvas ref={canvas} className={cn("max-h-full max-w-full", running ? "block" : "hidden")} aria-label="Сынып камерасы" />

        {!running && (
          <div className="flex max-w-md flex-col items-center gap-4 p-6 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10"><Camera className="h-8 w-8" /></span>
            {phase === "loading" ? (
              <p className="text-[15px] text-white/80">Камера және тану модулі жүктелуде... Алғашқы рет бірнеше секунд алуы мүмкін.</p>
            ) : (
              <>
                <p className="text-[15px] leading-relaxed text-white/80">Камера сыныпты көрсетеді, сайт кадрдағы оқушыларды тауып, біреуін кездейсоқ таңдайды.</p>
                {error && <p className="rounded-xl bg-danger/20 px-4 py-3 text-[13.5px] text-white">{error}</p>}
                <button onClick={() => void start()} className="inline-flex h-12 items-center gap-2 rounded-xl bg-gold px-6 text-[15px] font-bold text-[#1b2a22] transition hover:brightness-105">
                  <Camera className="h-5 w-5" /> Камераны қосу
                </button>
              </>
            )}
          </div>
        )}

        {running && (
          <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/55 px-3.5 py-1.5 text-[14px] font-semibold backdrop-blur">
            <Users className="h-4 w-4" /> Кадрда: {count}
          </div>
        )}
        {notice && running && <div className="absolute inset-x-3 top-14 mx-auto max-w-lg rounded-xl bg-black/70 px-4 py-2.5 text-center text-[14px] backdrop-blur">{notice}</div>}
      </div>

      {running && (
        <div className="flex flex-wrap items-center justify-center gap-2 border-t border-white/10 bg-black/30 p-3">
          {phase === "picked" ? (
            <>
              <button onClick={() => void pick()} className="inline-flex h-14 items-center gap-2 rounded-xl bg-gold px-7 text-[17px] font-bold text-[#1b2a22] transition hover:brightness-105"><Shuffle className="h-5 w-5" /> Тағы таңдау</button>
              <button onClick={backToLive} className="inline-flex h-14 items-center gap-2 rounded-xl bg-white/10 px-5 text-[15px] font-semibold transition hover:bg-white/20"><Camera className="h-5 w-5" /> Камераға оралу</button>
            </>
          ) : (
            <button onClick={() => void pick()} disabled={phase === "spinning"} className="inline-flex h-14 items-center gap-2 rounded-xl bg-gold px-8 text-[17px] font-bold text-[#1b2a22] transition hover:brightness-105 disabled:opacity-70">
              <Sparkles className="h-5 w-5" /> {phase === "spinning" ? "Таңдауда..." : "Оқушыны таңдау"}
            </button>
          )}
          <span className="mx-1 hidden h-8 w-px bg-white/15 sm:block" />
          <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-white/10 px-3 text-[13px] font-medium">
            <input type="checkbox" checked={noRepeat} onChange={(e) => setNoRepeat(e.target.checked)} className="h-4 w-4 accent-[#f2c230]" />
            Қайталамау {picked.length > 0 && <span className="text-white/60">({picked.length})</span>}
          </label>
          {picked.length > 0 && <button onClick={() => setPicked([])} className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-[13px] font-medium hover:bg-white/20" title="Таңдалғандар тізімін тазалау"><RotateCcw className="h-4 w-4" /> Тазалау</button>}
          <button onClick={() => setMirror((m) => !m)} className={cn("inline-flex h-11 w-11 items-center justify-center rounded-xl hover:bg-white/20", mirror ? "bg-white/20" : "bg-white/10")} aria-label="Айналық көрініс" title="Айналық көрініс"><FlipHorizontal2 className="h-5 w-5" /></button>
          <button onClick={() => setSound((x) => !x)} className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20" aria-label={sound ? "Дыбысты өшіру" : "Дыбысты қосу"} title="Дыбыс">{sound ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}</button>
          {devices.length > 1 && (
            <select value={deviceId} onChange={(e) => { setDeviceId(e.target.value); void start(e.target.value); }} className="h-11 max-w-[180px] rounded-xl bg-white/10 px-2 text-[13px] text-white" aria-label="Камера">
              {devices.map((d, i) => <option key={d.deviceId} value={d.deviceId} className="text-black">{d.label || `Камера ${i + 1}`}</option>)}
            </select>
          )}
          <button onClick={() => void toggleFull()} className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20" aria-label={full ? "Толық экраннан шығу" : "Толық экран"} title="Толық экран">{full ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}</button>
        </div>
      )}
    </div>
  );
}
