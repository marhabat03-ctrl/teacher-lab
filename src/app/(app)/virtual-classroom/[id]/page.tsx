import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lightbulb, Target, ThumbsUp } from "lucide-react";
import { ClassroomSession } from "@/components/classroom/classroom-session";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ModeBadge, Notice, ProgressRing } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { DISCLAIMER_AI_SCORES } from "@/lib/constants";

export default async function ClassroomSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const session = await db.findOne("classroom_sessions", { id, user_id: user.id });
  if (!session) notFound();
  const scenario = await db.findOne("classroom_scenarios", { id: session.scenario_id });
  if (!scenario) notFound();
  const fb = session.feedback;
  return (
    <div>
      <Link href="/virtual-classroom" className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-forest"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> Виртуалды сынып</Link>
      <div className="mb-5">
        <p className="eyebrow mb-2">Виртуалды сынып</p>
        <h1 className="text-[26px] font-bold sm:text-[30px]" style={{ letterSpacing: "-0.02em" }}>{session.topic}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge tone="sage">{scenario.title}</Badge>
          {session.methods.map((m) => <Badge key={m} tone="outline">{m}</Badge>)}
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-[13px] text-ink-muted"><Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" /> {session.objectives.join(" · ")}</p>
      </div>
      {session.status === "active" ? (
        <ClassroomSession sessionId={id} pupils={scenario.pupils} transcript={session.transcript} engagement={session.engagement} maxTurns={scenario.max_turns} />
      ) : fb ? (
        <div className="space-y-5">
          <Card>
            <CardBody className="grid gap-6 p-7 md:grid-cols-[180px_1fr]">
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-forest p-5 text-ivory"><p className="text-[11px] font-semibold uppercase tracking-eyebrow text-ivory/60">Сабақ бағасы</p><ProgressRing value={fb.score} size={108} stroke={6} track="rgba(244,240,231,0.12)"><span className="num text-[34px] font-extrabold leading-none text-gold-200">{fb.score}</span></ProgressRing><ModeBadge mode={fb.mode} /></div>
              <div><h2 className="text-[17px] font-semibold">Педагогикалық кері байланыс</h2><p className="mt-2 text-[14.5px] leading-relaxed">{fb.summary}</p><p className="mt-3 rounded-xl border-l-2 border-gold bg-gold-50 p-3 text-[13.5px]"><b>Мақсатқа сәйкестік:</b> {fb.objective_alignment}</p></div>
            </CardBody>
          </Card>
          <div className="grid gap-5 md:grid-cols-2">
            <Card><CardHeader><CardTitle className="flex items-center gap-2"><ThumbsUp className="h-4 w-4 text-forest" /> Күшті жақтар</CardTitle></CardHeader><CardBody><ul className="space-y-2 text-[13.5px]">{fb.strengths.map((s, i) => <li key={i}>• {s}</li>)}</ul></CardBody></Card>
            <Card><CardHeader><CardTitle className="flex items-center gap-2"><Lightbulb className="h-4 w-4 text-gold" /> Жетілдіру ұсыныстары</CardTitle></CardHeader><CardBody><ul className="space-y-2 text-[13.5px]">{fb.improvements.map((s, i) => <li key={i}>• {s}</li>)}</ul></CardBody></Card>
          </div>
          <Notice tone="info">{DISCLAIMER_AI_SCORES}</Notice>
          <Card><CardHeader><CardTitle>Сабақ барысы</CardTitle></CardHeader><CardBody className="space-y-2 text-[13.5px]">
            {session.transcript.map((t, i) => <p key={i} className={t.role === "teacher" ? "font-semibold text-forest" : t.role === "narrator" ? "italic text-ink-muted" : ""}>{t.role === "teacher" ? "Мұғалім: " : t.role === "pupil" ? `${scenario.pupils.find((p) => p.id === t.pupil_id)?.name}: ` : ""}{t.content}</p>)}
          </CardBody></Card>
        </div>
      ) : <Notice tone="warning">Бұл сабақ бағаланбаған.</Notice>}
    </div>
  );
}
