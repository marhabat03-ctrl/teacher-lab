import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, Notice, StatCard } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { CompetencyRadar } from "@/components/charts/charts";
import { FeedbackForm } from "@/components/admin/forms";
import { BookOpen, MessagesSquare, Puzzle, Sparkles } from "lucide-react";
import { requireRole, managedStudentIds } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { competencyHistory, radarData, studentOverview } from "@/lib/queries";
import { COMPETENCIES, STAGE_LABELS } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/utils";

export default async function StudentDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("teacher", "admin");
  const { id } = await params;
  if (!(await managedStudentIds(user)).includes(id)) {
    return <Notice tone="error">Бұл студенттің деректерін көруге рұқсатыңыз жоқ.</Notice>;
  }
  const profile = await db.findOne("profiles", { id });
  if (!profile) notFound();
  const [o, hist, attempts, assignments, cases, caseList, scenarios] = await Promise.all([
    studentOverview(id, profile.group_id), competencyHistory(id),
    db.select("assignment_attempts", { where: { user_id: id, status: "submitted" }, order: { column: "submitted_at", ascending: false } }),
    db.select("assignments"), db.select("case_submissions", { where: { user_id: id }, order: { column: "created_at", ascending: false } }),
    db.select("case_studies"), db.select("simulation_scenarios"),
  ]);
  const latest = hist.final ?? hist.intermediate ?? hist.initial;
  const series = [
    hist.initial && { key: "s0", label: "Бастапқы", color: "rgb(var(--c-gold))", values: hist.initial.competency_scores },
    latest && latest !== hist.initial && { key: "s1", label: "Соңғы", color: "rgb(var(--c-forest))", values: latest.competency_scores },
  ].filter(Boolean) as { key: string; label: string; color: string; values: Record<string, number> }[];
  const reflections = attempts.filter((a) => assignments.find((x) => x.id === a.assignment_id)?.activity_type === "reflection");

  return (
    <div className="space-y-6">
      <Link href="/admin/students" className="inline-flex items-center gap-2 rounded-full border border-line bg-card/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-brand"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> Студенттер</Link>
      <Card><CardBody className="flex items-center gap-4 p-6"><Avatar name={profile.full_name} color={profile.avatar_color} size={56} /><div><h1 className="text-[22px] font-bold">{profile.full_name}</h1><p className="text-[13px] text-ink-muted">{profile.email} · {o.level.current.title}</p></div></CardBody></Card>
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="XP" value={o.level.xp} icon={Sparkles} accent="gold" />
        <StatCard label="Лекциялар" value={`${o.lecturesDone}/${o.lecturesTotal}`} icon={BookOpen} />
        <StatCard label="Тапсырмалар" value={`${o.assignmentsPassed}/${o.assignmentsTotal}`} icon={Puzzle} accent="sage" />
        <StatCard label="Симуляциялар" value={o.counts.simulations_completed} icon={MessagesSquare} />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <Card><CardHeader><div><CardTitle>Құзыреттер</CardTitle><CardDescription>{hist.results.map((r) => `${STAGE_LABELS[r.stage]}: ${r.total}%`).join(" · ") || "Диагностика жоқ"}</CardDescription></div></CardHeader>
          <CardBody>{series.length ? <CompetencyRadar data={radarData(series.map((s) => ({ label: s.label, values: s.values })), COMPETENCIES)} series={series} /> : <p className="text-[13px] text-ink-muted">Нәтиже жоқ.</p>}</CardBody></Card>
        <Card><CardHeader><CardTitle>AI симуляциялар</CardTitle></CardHeader><CardBody>
          {o.simulations.length === 0 ? <p className="text-[13px] text-ink-muted">Жоқ.</p> : <ul className="divide-y divide-line-soft">{o.simulations.map((s) => { const e = o.evaluations.find((x) => x.session_id === s.id); return (
            <li key={s.id} className="flex justify-between gap-3 py-2 text-[13px]"><Link href={`/ai-lab/session/${s.id}`} className="font-medium hover:text-brand">{scenarios.find((x) => x.id === s.scenario_id)?.title}</Link><span className="shrink-0">{e ? <b className="text-brand">{e.total}</b> : <Badge tone="gold">{s.status === "active" ? "Жалғасуда" : "—"}</Badge>} · {formatDate(s.started_at)}</span></li>); })}</ul>}
        </CardBody></Card>
      </div>
      <Card><CardHeader><div><CardTitle>Кейс жауаптары</CardTitle><CardDescription>Жауапты оқып, пікір қалдырыңыз</CardDescription></div></CardHeader><CardBody className="space-y-4">
        {cases.length === 0 ? <p className="text-[13px] text-ink-muted">Жоқ.</p> : cases.map((c) => (
          <div key={c.id} className="rounded-xl border border-line-soft p-4">
            <div className="flex justify-between gap-3"><p className="text-[13.5px] font-semibold">{caseList.find((x) => x.id === c.case_id)?.title}</p><span className="text-[13px]"><b>{c.score}%</b> · {formatDateTime(c.created_at)}</span></div>
            <p className="mt-2 whitespace-pre-line rounded-lg bg-canvas p-3 text-[13px]">{c.answer}</p>
            <FeedbackForm kind="case" id={c.id} initial={c.teacher_feedback} />
          </div>
        ))}
      </CardBody></Card>
      <Card><CardHeader><div><CardTitle>Тапсырмалар</CardTitle><CardDescription>Рефлексия жауаптарына пікір қалдыруға болады</CardDescription></div></CardHeader><CardBody>
        {attempts.length === 0 ? <p className="text-[13px] text-ink-muted">Жоқ.</p> : <ul className="divide-y divide-line-soft">{attempts.map((a) => (
          <li key={a.id} className="flex justify-between gap-3 py-2 text-[13px]"><span>{assignments.find((x) => x.id === a.assignment_id)?.title}</span><span className="shrink-0"><b className={a.passed ? "text-brand" : ""}>{a.score}%</b> · {formatDate(a.submitted_at)}</span></li>))}</ul>}
        {reflections.map((a) => (
          <div key={a.id} className="mt-4 rounded-xl border border-gold-200 bg-gold-50/40 p-4">
            <p className="text-[13px] font-semibold">Рефлексия: {assignments.find((x) => x.id === a.assignment_id)?.title}</p>
            {Object.values(a.responses).map((v, i) => <p key={i} className="mt-2 whitespace-pre-line text-[13px]">{String(v)}</p>)}
            <FeedbackForm kind="attempt" id={a.id} initial={a.teacher_feedback} />
          </div>
        ))}
      </CardBody></Card>
    </div>
  );
}
