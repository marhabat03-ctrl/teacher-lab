"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { Gauge, Glasses, HelpCircle, Hand, LogOut, Monitor, MousePointerClick, Volume2, VolumeX, X } from "lucide-react";
import { saveVrResult } from "@/lib/actions/vr";
import { cn } from "@/lib/utils";
import { QUALITY_LABELS, ZONE_LABELS, type DialogView, type EngineHandle, type EngineStats, type QualityTier, type ZoneId } from "./types";

type Phase = "idle" | "loading" | "running" | "error";
type XrSupport = "checking" | "yes" | "no";

/**
 * Shell of the VR school: launcher, loading screen, HUD, mobile joystick and the
 * desktop dialogue overlay. three.js and the scene are loaded only after «Кіру».
 */
export function VrSchool() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState({ value: 0, label: "" });
  const [error, setError] = useState<string | null>(null);
  const [xr, setXr] = useState<XrSupport>("checking");
  const [webgl, setWebgl] = useState(true);
  const [zone, setZone] = useState<ZoneId>("yard");
  const [hint, setHint] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogView | null>(null);
  const [inXr, setInXr] = useState(false);
  const [stats, setStats] = useState<EngineStats | null>(null);
  const [muted, setMuted] = useState(false);
  const [help, setHelp] = useState(false);
  const [vrPrompt, setVrPrompt] = useState(false);
  const [touch, setTouch] = useState(false);
  const [mounted, setMounted] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const engine = useRef<EngineHandle | null>(null);

  useEffect(() => {
    setMounted(true);
    setTouch(window.matchMedia("(pointer: coarse)").matches);
    try {
      const c = document.createElement("canvas");
      setWebgl(!!(c.getContext("webgl2") || c.getContext("webgl")));
    } catch {
      setWebgl(false);
    }
    const nav = navigator as Navigator & { xr?: XRSystem };
    if (!nav.xr || !window.isSecureContext) {
      setXr("no");
      return;
    }
    nav.xr.isSessionSupported("immersive-vr").then((ok) => setXr(ok ? "yes" : "no"), () => setXr("no"));
  }, []);

  useEffect(() => () => engine.current?.dispose(), []);

  // lock page scroll while the full-screen stage is open
  useEffect(() => {
    if (phase !== "loading" && phase !== "running") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  const start = useCallback(async () => {
    if (!stage.current) return;
    (document.activeElement as HTMLElement | null)?.blur?.();
    setPhase("loading");
    setError(null);
    setProgress({ value: 0.02, label: "3D модуль жүктелуде" });
    try {
      const { createEngine } = await import("./engine");
      const handle = await createEngine(stage.current, {
        onProgress: (value, label) => setProgress({ value, label }),
        onZone: setZone,
        onHint: setHint,
        onDialog: setDialog,
        onXrChange: (v) => {
          setInXr(v);
          if (!v) setVrPrompt(false);
        },
        onStats: setStats,
        saveResult: async (choices) => {
          try {
            return await saveVrResult({ choices });
          } catch {
            return { ok: false, error: "Желі қатесі: нәтиже сақталмады." };
          }
        },
      });
      engine.current = handle;
      setPhase("running");
      if (xr === "yes") setVrPrompt(true);
    } catch (e) {
      engine.current?.dispose();
      engine.current = null;
      setError(e instanceof Error ? e.message : "Белгісіз қате");
      setPhase("error");
    }
  }, [xr]);

  const enterVr = async () => {
    setVrPrompt(false);
    try {
      await engine.current?.enterVR();
    } catch (e) {
      setHint(`VR режимі іске қосылмады: ${e instanceof Error ? e.message : "құрылғы рұқсат бермеді"}. 3D режимде жалғастыра аласыз.`);
    }
  };

  const exit = () => {
    engine.current?.dispose();
    engine.current = null;
    setPhase("idle");
    setDialog(null);
    setHint(null);
    setStats(null);
    setInXr(false);
  };

  const stageOpen = phase === "loading" || phase === "running";

  return (
    <>
      {/* ── launcher ─────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl bg-forest p-6 text-onpri shadow-lift hero-night sm:p-8">
        <div className="kerege-bg-dark pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="eyebrow text-gold-200 before:bg-gold-200">Интерактивті 3D · WebXR</p>
            <h2 className="mt-3 text-[24px] text-onpri sm:text-[30px]">Виртуалды мектепке кіру</h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-onpri/80">
              Сіз 1 «А» сыныбында, Әлияның партасының дәл жанында тұрасыз. Мектеп ауласы мен дәлізді де аралай аласыз. Сыныпта интерактивті тақтаны басқарып, қолын көтерген оқушымен сөйлесесіз — таңдауыңыз бағаланып, симуляциялар тарихына сақталады.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[12.5px]">
              <StatusPill ok={xr === "yes"} loading={xr === "checking"} icon={<Glasses className="h-3.5 w-3.5" />}>
                {xr === "checking" ? "VR тексерілуде" : xr === "yes" ? "VR көзілдірігі қолжетімді" : "VR жоқ — 3D режимде ашылады"}
              </StatusPill>
              <StatusPill ok={webgl} icon={<Monitor className="h-3.5 w-3.5" />}>{webgl ? "3D графика қолдау табады" : "Браузер WebGL қолдамайды"}</StatusPill>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
            <button type="button" onClick={start} disabled={!webgl || stageOpen} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gold px-6 text-[15px] font-semibold text-forest-900 shadow-gold transition hover:bg-gold-300 disabled:opacity-50">
              <Glasses className="h-5 w-5" /> Мектепке кіру
            </button>
            <p className="text-center text-[12px] text-onpri/60">≈ 1 МБ · модельдер мен дыбыстар құрылғыда жасалады</p>
          </div>
        </div>
        {phase === "error" && <p role="alert" className="relative mt-5 rounded-xl bg-danger-50 px-4 py-3 text-[13.5px] text-danger-700">3D ортаны ашу мүмкін болмады: {error}. Браузерді жаңартып, қайталап көріңіз.</p>}
      </div>

      {/* ── full-screen stage (portal, so it covers the app layout) ── */}
      {mounted && createPortal(
        <div className={cn("fixed inset-0 z-[80] bg-[#0f1714]", stageOpen ? "block" : "hidden")} aria-hidden={!stageOpen}>
          <div ref={stage} className="absolute inset-0" />

          {phase === "loading" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#10241E] px-6 text-center text-[#F2EDE2]">
              <Glasses className="h-10 w-10 text-[#E1CEA4]" strokeWidth={1.4} />
              <p className="mt-5 font-display text-[24px] font-semibold">Виртуалды мектеп жүктелуде</p>
              <p className="mt-2 text-[14px] text-[#F2EDE2]/70">{progress.label}…</p>
              <div className="mt-6 h-1.5 w-64 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={Math.round(progress.value * 100)} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-[#B6975B] transition-all duration-300" style={{ width: `${Math.round(progress.value * 100)}%` }} />
              </div>
            </div>
          )}

          {phase === "running" && !inXr && (
            <>
              {/* top bar */}
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 sm:p-4">
                <div className="pointer-events-auto rounded-xl bg-[#183B31]/90 px-3.5 py-2 text-[13px] font-semibold text-[#F2EDE2] shadow-lg backdrop-blur">
                  <span className="mr-2 inline-block h-2 w-2 rotate-45 bg-[#B6975B]" aria-hidden />{ZONE_LABELS[zone]}
                </div>
                <div className="pointer-events-auto flex flex-wrap justify-end gap-2">
                  {xr === "yes" && (
                    <button type="button" onClick={enterVr} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#B6975B] px-3.5 text-[13.5px] font-semibold text-[#10241E] shadow-lg">
                      <Glasses className="h-4 w-4" /> VR режимі
                    </button>
                  )}
                  <HudButton label={muted ? "Дыбысты қосу" : "Дыбысты өшіру"} onClick={() => { setMuted(!muted); engine.current?.setMuted(!muted); }}>{muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}</HudButton>
                  <HudButton
                    label={`Графика сапасы: ${stats ? QUALITY_LABELS[stats.tier] : "…"} (ауыстыру)`}
                    onClick={() => {
                      const order: QualityTier[] = ["high", "medium", "low"];
                      const cur = engine.current?.getQuality() ?? "medium";
                      const next = order[(order.indexOf(cur) + 1) % order.length];
                      engine.current?.setQuality(next);
                      setHint(`Графика сапасы: ${QUALITY_LABELS[next]}${next === "high" ? " (көлеңке + AO)" : next === "medium" ? " (көлеңке)" : " (жылдам)"}`);
                    }}
                  >
                    <Gauge className="h-4 w-4" />
                  </HudButton>
                  <HudButton label="Басқару нұсқаулығы" onClick={() => setHelp(!help)}><HelpCircle className="h-4 w-4" /></HudButton>
                  <HudButton label="Мектептен шығу" onClick={exit}><LogOut className="h-4 w-4" /></HudButton>
                </div>
              </div>

              {/* centre crosshair (E / «Әрекет» uses the centre of the view) */}
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-white/80 bg-[#183B31]/40" aria-hidden />

              {/* hint */}
              {hint && !dialog && (
                <div className={`pointer-events-none absolute inset-x-0 flex justify-center px-4 ${touch ? "top-20" : "bottom-8"}`}>
                  <p className="max-w-xl rounded-xl bg-[#183B31]/90 px-4 py-2.5 text-center text-[14px] leading-snug text-[#F2EDE2] shadow-lg">{hint}</p>
                </div>
              )}

              {/* mobile controls */}
              {touch && !dialog && (
                <>
                  <Joystick onMove={(x, y) => engine.current?.setMove(x, y)} />
                  <button type="button" onClick={() => engine.current?.interact()} className="absolute bottom-8 right-6 flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full border-2 border-[#E1CEA4] bg-[#183B31]/85 text-[11px] font-semibold text-[#F2EDE2] shadow-xl active:scale-95">
                    <Hand className="mb-0.5 h-5 w-5" />Әрекет
                  </button>
                </>
              )}

              {stats && <p className="pointer-events-none absolute bottom-2 right-3 hidden text-[11px] text-white/60 sm:block">{stats.fps} FPS · {stats.calls} draw calls · {QUALITY_LABELS[stats.tier]}</p>}

              {help && <HelpPanel onClose={() => setHelp(false)} touch={touch} />}

              {vrPrompt && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 p-4">
                  <div className="w-full max-w-sm rounded-2xl bg-[#FBF8F1] p-6 text-center text-[#292B29] shadow-2xl">
                    <Glasses className="mx-auto h-9 w-9 text-[#183B31]" />
                    <p className="mt-3 font-display text-[20px] font-semibold text-[#183B31]">VR көзілдірігі табылды</p>
                    <p className="mt-2 text-[14px] text-[#565C58]">Толық иммерсивті режимге кіру үшін төмендегі батырманы басыңыз.</p>
                    <div className="mt-5 flex flex-col gap-2">
                      <button type="button" onClick={enterVr} className="h-12 rounded-xl bg-[#183B31] text-[15px] font-semibold text-[#F2EDE2]">VR режиміне кіру</button>
                      <button type="button" onClick={() => setVrPrompt(false)} className="h-11 rounded-xl border border-[#D2C9B5] text-[14px] font-semibold">Экранда жалғастыру</button>
                    </div>
                  </div>
                </div>
              )}

              {dialog && <DialogCard view={dialog} engine={engine.current} />}
            </>
          )}

          {phase === "running" && inXr && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#10241E] text-[#F2EDE2]">
              <Glasses className="h-10 w-10 text-[#E1CEA4]" />
              <p className="text-[16px]">VR режимі белсенді. Көзілдірікті киіңіз.</p>
              <button type="button" onClick={() => engine.current?.exitVR()} className="h-11 rounded-xl border border-white/30 px-5 text-[14px] font-semibold">VR режимінен шығу</button>
            </div>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}

function StatusPill({ ok, loading, icon, children }: { ok: boolean; loading?: boolean; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ring-1", loading ? "bg-onpri/10 text-onpri/70 ring-onpri/15" : ok ? "bg-gold/20 text-gold-200 ring-gold/40" : "bg-onpri/10 text-onpri/80 ring-onpri/15")}>
      {icon}{children}
    </span>
  );
}

function HudButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#183B31]/90 text-[#F2EDE2] shadow-lg backdrop-blur transition hover:bg-[#2C5A4B]">
      {children}
    </button>
  );
}

function Joystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const R = 48;
  const move = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId || !base.current) return;
    const r = base.current.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / R, -dy / R);
  };
  const end = () => {
    id.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };
  return (
    <div
      ref={base}
      className="absolute bottom-8 left-6 h-[120px] w-[120px] touch-none rounded-full border-2 border-white/40 bg-[#183B31]/50 backdrop-blur"
      onPointerDown={(e) => {
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      role="application"
      aria-label="Қозғалу джойстигі"
    >
      <div className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full border-2 border-[#E1CEA4] bg-[#B6975B]/80" style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }} />
    </div>
  );
}

function HelpPanel({ onClose, touch }: { onClose: () => void; touch: boolean }) {
  const rows = touch
    ? [["Қарау", "Экранды саусақпен сүйреңіз"], ["Жүру", "Сол жақтағы джойстик немесе еденді түртіңіз"], ["Әрекет", "Нысанды түртіңіз немесе «Әрекет» батырмасы"]]
    : [["Қарау", "Тышқанды басып тұрып сүйреңіз"], ["Жүру", "W A S D / көрсеткілер · Shift — жылдам · еденді басу"], ["Әрекет", "Нысанды басыңыз немесе E (экран ортасындағы нысан)"]];
  return (
    <div className="absolute right-3 top-16 w-[min(360px,calc(100vw-24px))] rounded-2xl bg-[#FBF8F1] p-5 text-[#292B29] shadow-2xl sm:right-4">
      <div className="flex items-center justify-between">
        <p className="font-display text-[18px] font-semibold text-[#183B31]">Басқару</p>
        <button type="button" onClick={onClose} aria-label="Жабу" className="rounded-lg p-1 hover:bg-black/5"><X className="h-4 w-4" /></button>
      </div>
      <dl className="mt-3 space-y-2 text-[13.5px]">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[72px_1fr] gap-2"><dt className="font-semibold">{k}</dt><dd className="text-[#565C58]">{v}</dd></div>
        ))}
      </dl>
      <p className="mt-4 border-t border-black/10 pt-3 text-[12.5px] leading-relaxed text-[#565C58]">
        <b className="text-[#292B29]">Meta Quest 3:</b> Quest шекарасының ішінде жаяу жүре аласыз (шекарадан шықсаңыз, Quest мектепті жасырады). Алыс жүру: джойстикті алға итеріңіз немесе бүйір (grip) батырманы басып тұрып, контроллермен бағытты көрсетіңіз. Оң джойстикті оңға/солға — бұрылу. Контроллерді нысанға бағыттап триггерді басыңыз; еденге бағыттап басса — телепортация. Контроллерсіз, тек қолмен: нысанға (есік, тақта, батырма) сұқ саусақпен тікелей тиіп басыңыз; алыстағы нысанға қолды бағыттап, бас бармақ пен сұқ саусақты шымшыңыз (pinch); еденге бағыттап шымшысаңыз — сол жерге телепорт болып, шекарадан шықпай алыс жүресіз.
      </p>
      <p className="mt-3 flex items-center gap-1.5 text-[12px] text-[#7A807C]"><MousePointerClick className="h-3.5 w-3.5" /> Тапсырма: есікті ашып, 1 «А» сыныбына кіріңіз.</p>
    </div>
  );
}

function DialogCard({ view, engine }: { view: DialogView; engine: EngineHandle | null }) {
  const tone = view.answer?.quality === "good" ? "bg-[#E5EFE7] border-[#BFD5C5]" : view.answer?.quality === "ok" ? "bg-[#F6EDD8] border-[#E5D3A8]" : "bg-[#F6E3E3] border-[#E7C3C3]";
  return (
    <div className="absolute inset-x-0 bottom-0 flex justify-center p-3 sm:p-5">
      <div role="dialog" aria-label={`${view.speaker}пен сөйлесу`} className="max-h-[78vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#B6975B]/60 bg-[#FBF8F1] text-[#292B29] shadow-2xl">
        <div className="flex items-center justify-between rounded-t-2xl bg-[#183B31] px-5 py-3 text-[#F2EDE2]">
          <p className="text-[14px] font-semibold">{view.speaker} · {view.stepIndex + 1}/{view.stepCount}-қадам</p>
          <button type="button" onClick={() => engine?.closeDialog()} aria-label="Жабу" className="rounded-lg p-1 hover:bg-white/10"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-5">
          {view.result ? (
            view.result.saving ? <p className="text-[15px]">Нәтиже сақталуда…</p> : view.result.error ? (
              <p role="alert" className="text-[14.5px] text-[#9B3B2F]">{view.result.error}</p>
            ) : (
              <div>
                <p className="font-display text-[26px] font-semibold text-[#183B31]">Нәтиже: {view.result.total}/100</p>
                <p className="mt-1 text-[14px] font-semibold text-[#976E2E]">{view.result.xp ? `+${view.result.xp} XP` : "XP бұрын есептелген"}</p>
                <p className="mt-3 text-[14px] text-[#565C58]">Толық талдау (мықты жақтар, қателер, балама жауаптар) симуляциялар тарихына сақталды.</p>
                {view.result.sessionId && <Link href={`/ai-lab/session/${view.result.sessionId}`} className="mt-2 inline-block text-[14px] font-semibold text-[#183B31] underline underline-offset-4">Толық талдауды ашу →</Link>}
              </div>
            )
          ) : (
            <>
              <p className="text-[15.5px] leading-relaxed">«{view.line}»</p>
              {view.choices && (
                <div className="mt-4 space-y-2">
                  <p className="text-[12.5px] font-semibold uppercase tracking-wide text-[#7A807C]">Жауабыңызды таңдаңыз</p>
                  {view.choices.map((c) => (
                    <button key={c.id} type="button" onClick={() => engine?.choose(c.id)} className="block w-full rounded-xl border border-[#D7CDB7] bg-white px-4 py-3 text-left text-[14.5px] leading-snug transition hover:border-[#B6975B] hover:bg-[#F7F0E1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#B6975B]">
                      {c.text}
                    </button>
                  ))}
                </div>
              )}
              {view.answer && (
                <div className="mt-4 space-y-3">
                  <p className="text-[14px] italic text-[#542C36]">{view.speaker}: {view.answer.reaction}</p>
                  <p className={cn("rounded-xl border px-4 py-3 text-[14px] leading-relaxed", tone)}>{view.answer.feedback}</p>
                </div>
              )}
            </>
          )}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            {view.answer && !view.result && (
              <button type="button" onClick={() => engine?.next()} className="h-11 rounded-xl bg-[#183B31] px-5 text-[14.5px] font-semibold text-[#F2EDE2]">
                {view.stepIndex < view.stepCount - 1 ? "Келесі →" : "Нәтижені көру →"}
              </button>
            )}
            {view.result && !view.result.saving && (
              <>
                <button type="button" onClick={() => engine?.restartScenario()} className="h-11 rounded-xl border border-[#D2C9B5] px-5 text-[14px] font-semibold">Қайта бастау</button>
                <button type="button" onClick={() => engine?.closeDialog()} className="h-11 rounded-xl bg-[#183B31] px-5 text-[14.5px] font-semibold text-[#F2EDE2]">Жабу</button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
