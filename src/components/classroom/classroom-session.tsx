"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Flag, Loader2, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice, Progress } from "@/components/ui/misc";
import { CLASSROOM_PROFILE_LABELS } from "@/lib/constants";
import type { ClassroomPupil, ClassroomTurn } from "@/types/db";
import { cn, initials } from "@/lib/utils";

const COLORS = ["rgb(var(--c-sage))", "rgb(var(--c-gold))", "rgb(var(--c-forest-600))", "rgb(var(--c-gold-600))", "rgb(var(--c-sage-600))", "rgb(var(--c-gold-700))"];
const QUICK = ["Алдымен тақтадағы суретке қарайық.", "Көршіңмен жұпта талқылаңдар: ...", "Жарайсыңдар! Енді келесі қадам: ...", "Кім қосымша күрделі тапсырма алғысы келеді?", "Орындарымыздан тұрып, сергіту жасайық!"];

export function ClassroomSession(props: { sessionId: string; pupils: ClassroomPupil[]; transcript: ClassroomTurn[]; engagement: Record<string, number>; maxTurns: number }) {
  const router = useRouter();
  const [transcript, setTranscript] = useState(props.transcript);
  const [engagement, setEngagement] = useState(props.engagement);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const turns = transcript.filter((t) => t.role === "teacher").length;
  const pupil = (id?: string) => props.pupils.find((p) => p.id === id);
  const color = (id?: string) => COLORS[Math.max(0, props.pupils.findIndex((p) => p.id === id)) % COLORS.length];
  const avg = Math.round(Object.values(engagement).reduce((a, b) => a + b, 0) / Math.max(1, Object.values(engagement).length));

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [transcript, busy]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const content = text.trim();
    if (content.length < 3 || busy) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/classroom/${props.sessionId}/turn`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Қате");
      setTranscript((t) => [...t, ...data.added]);
      setEngagement(data.engagement);
      setText("");
      if (data.notice) setNotice(data.notice);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Қате орын алды.");
    } finally { setBusy(false); }
  }

  async function finish() {
    setFinishing(true); setError(null);
    try {
      const res = await fetch(`/api/classroom/${props.sessionId}/finish`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Қате");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Қате орын алды.");
      setFinishing(false);
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex h-[calc(100vh-190px)] min-h-[540px] flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-card">
        <div className="flex items-center justify-between border-b border-line-soft bg-forest px-5 py-3 text-onpri">
          <p className="text-[14px] font-semibold text-onpri">Сынып · {turns}/{props.maxTurns} нұсқаулық</p>
          <span className="text-[12.5px] text-onpri/65">Орташа белсенділік: <b className="num text-gold-200">{avg}%</b></span>
        </div>
        <div className="kerege-bg flex-1 space-y-3 overflow-y-auto bg-ivory-50 p-5 scrollbar-thin" aria-live="polite">
          {transcript.map((t, i) => {
            if (t.role === "narrator") return <p key={i} className="mx-auto max-w-[90%] text-center text-[12.5px] italic text-ink-muted">{t.content}</p>;
            if (t.role === "teacher") return (
              <div key={i} className="flex justify-end"><div className="max-w-[80%] rounded-2xl rounded-tr-md bg-forest px-4 py-2.5 text-[14px] text-onpri shadow-sm"><p className="mb-0.5 flex items-center gap-1 text-[11px] font-semibold text-gold-200"><Megaphone className="h-3 w-3" /> Мұғалім</p>{t.content}</div></div>
            );
            const p = pupil(t.pupil_id);
            return (
              <div key={i} className="flex items-start gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white" style={{ background: color(t.pupil_id) }}>{initials(p?.name ?? "?")}</span>
                <div className="max-w-[80%] rounded-2xl rounded-tl-md bg-card px-4 py-2 text-[14px] shadow-sm ring-1 ring-line-soft"><p className="text-[11px] font-semibold text-ink-muted">{p?.name}</p>{t.content}</div>
              </div>
            );
          })}
          {busy && <p className="flex items-center gap-2 text-[13px] text-ink-muted"><Loader2 className="h-4 w-4 animate-spin" /> Оқушылар әрекет етіп жатыр...</p>}
          <div ref={endRef} />
        </div>
        <div className="space-y-2 border-t border-line-soft p-3 sm:p-4">
          {notice && <Notice tone="warning">{notice}</Notice>}
          {error && <Notice tone="error">{error}</Notice>}
          <div className="scrollbar-thin flex gap-1.5 overflow-x-auto pb-1">
            {QUICK.map((q) => <button key={q} type="button" onClick={() => setText(q)} className="shrink-0 rounded-full border border-line bg-card px-3 py-1 text-[12px] text-ink-muted transition hover:border-gold hover:text-ink">{q}</button>)}
          </div>
          <form onSubmit={send} className="flex items-end gap-2">
            <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} rows={2} maxLength={1500}
              disabled={busy || turns >= props.maxTurns} placeholder="Сыныпқа нұсқаулық беріңіз немесе сұрақ қойыңыз..." aria-label="Нұсқаулық"
              className="min-h-[52px] flex-1 resize-none rounded-2xl border border-line-strong bg-ivory-50 px-4 py-3 text-[14px] focus:border-forest/40 focus:outline-none focus:ring-4 focus:ring-sage-100" />
            <Button type="submit" disabled={busy || text.trim().length < 3 || turns >= props.maxTurns}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Айту"}</Button>
          </form>
          <div className="flex justify-end">
            <Button size="sm" variant={turns >= props.maxTurns ? "gold" : "outline"} onClick={finish} disabled={finishing || turns < 2}>
              {finishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Flag className="h-3.5 w-3.5" />} Сабақты аяқтау және кері байланыс алу
            </Button>
          </div>
        </div>
      </div>
      <aside className="space-y-3">
        <p className="eyebrow-plain px-1">Сынып</p>
        {props.pupils.map((p) => {
          const v = engagement[p.id] ?? 0;
          return (
            <div key={p.id} className="rounded-2xl border border-line bg-card p-4 shadow-card">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full text-[12px] font-bold text-white" style={{ background: color(p.id) }}>{initials(p.name)}</span>
                <div className="min-w-0 flex-1"><p className="text-[13.5px] font-semibold">{p.name}</p><p className="truncate text-[11.5px] text-ink-muted">{CLASSROOM_PROFILE_LABELS[p.profile]}</p></div>
                <span className={cn("text-[13px] font-bold", v >= 65 ? "text-brand" : v >= 45 ? "text-gold-600" : "text-danger")}>{v}%</span>
              </div>
              <Progress value={v} className="mt-2.5 h-1.5" tone={v >= 65 ? "forest" : v >= 45 ? "gold" : "sage"} />
            </div>
          );
        })}
      </aside>
    </div>
  );
}
