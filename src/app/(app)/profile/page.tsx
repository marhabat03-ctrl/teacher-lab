import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, ClipboardList, MessagesSquare, Puzzle, Radar, School, Sparkles } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, Progress, StatCard } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { QueryTabs } from "@/components/ui/client";
import { BadgeGrid } from "@/components/dashboard/widgets";
import { CompetencyRadar } from "@/components/charts/charts";
import { ProfileForm } from "@/components/shared/profile-form";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { competencyHistory, radarData, studentOverview } from "@/lib/queries";
import { COMPETENCIES, ROLE_LABELS, STAGE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Жеке кабинет" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser();
  const { tab = "overview" } = await searchParams;
  const [o, profile, group, hist, progress, lectures, attempts, assignments, cases, caseList, scenarios] = await Promise.all([
    studentOverview(user.id, user.groupId),
    db.findOne("profiles", { id: user.id }),
    user.groupId ? db.findOne("groups", { id: user.groupId }) : null,
    competencyHistory(user.id),
    db.select("lecture_progress", { where: { user_id: user.id }, order: { column: "completed_at", ascending: false } }),
    db.select("lectures"),
    db.select("assignment_attempts", { where: { user_id: user.id, status: "submitted" }, order: { column: "submitted_at", ascending: false } }),
    db.select("assignments"),
    db.select("case_submissions", { where: { user_id: user.id }, order: { column: "created_at", ascending: false } }),
    db.select("case_studies"),
    db.select("simulation_scenarios"),
  ]);
  const latest = hist.final ?? hist.intermediate ?? hist.initial;
  const series = [
    hist.initial && { key: "s0", label: "Бастапқы", color: "#B99A60", values: hist.initial.competency_scores },
    latest && latest !== hist.initial && { key: "s1", label: "Соңғы", color: "#244538", values: latest.competency_scores },
  ].filter(Boolean) as { key: string; label: string; color: string; values: Record<string, number> }[];
  const weakest = latest ? [...COMPETENCIES].sort((a, b) => (latest.competency_scores[a.key] ?? 0) - (latest.competency_scores[b.key] ?? 0)).slice(0, 2) : [];

  const recommendations: { text: string; href: string }[] = [];
  if (!hist.initial) recommendations.push({ text: "Бастапқы диагностикадан өтіп, құзыреттер профиліңізді анықтаңыз.", href: "/diagnostics" });
  weakest.forEach((c) => {
    const map: Record<string, { text: string; href: string }> = {
      communication: { text: "Коммуникацияны дамыту үшін ата-ана симуляторында 2 сценарий өтіңіз.", href: "/ai-lab?kind=parent" },
      theory: { text: "Теориялық білімді бекіту үшін «Педагогика» пәнінің лекцияларын қайталаңыз.", href: "/lectures" },
      methodology: { text: "Әдістемелік қоржыннан белсенді оқыту әдістерін зерттеңіз.", href: "/methodology?category=Оқыту%20әдістері" },
      decision: { text: "Шешім қабылдауды жаттықтыру үшін педагогикалық жағдаяттарды талдаңыз.", href: "/case-studies" },
      ethics: { text: "Кәсіби этика бойынша жағдаяттарды талдап, «Қатені тап» тапсырмасын орындаңыз.", href: "/case-studies?category=Мұғалімнің%20кәсіби%20этикасы" },
      practice: { text: "Практикалық дағды үшін виртуалды сыныпта сабақ өткізіңіз.", href: "/virtual-classroom" },
      reflection: { text: "Рефлексия тапсырмасын орындап, өз тәжірибеңізді талдаңыз.", href: "/gamification?type=reflection" },
    };
    recommendations.push(map[c.key]);
  });
  if (o.counts.simulations_completed < 3) recommendations.push({ text: "AI Situation Lab-та түрлі кейіпкерлермен кемінде 3 симуляция өтіңіз.", href: "/ai-lab" });

  return (
    <div className="space-y-6">
      <Card>
        <CardBody className="flex flex-col gap-6 p-7 sm:flex-row sm:items-center">
          <Avatar name={user.fullName} color={user.avatarColor} size={72} />
          <div className="flex-1">
            <h1 className="text-[26px] font-bold">{user.fullName}</h1>
            <p className="text-[14px] text-ink-muted">{ROLE_LABELS[user.role]}{group ? ` · ${group.name} тобы` : ""} · {user.email}</p>
            <div className="mt-3 flex flex-wrap gap-2"><Badge tone="green">{o.level.current.title}</Badge><Badge tone="gold"><Sparkles className="h-3 w-3" /> {o.level.xp} XP</Badge></div>
          </div>
          <div className="w-full sm:w-64">
            <p className="mb-1.5 text-[12.5px] text-ink-muted">{o.level.next ? `${o.level.next.title} деңгейіне дейін ${o.level.xpToNext} XP` : "Ең жоғары деңгей"}</p>
            <Progress value={o.level.progress * 100} tone="gold" />
          </div>
        </CardBody>
      </Card>

      <QueryTabs tabs={[{ value: "overview", label: "Шолу" }, { value: "history", label: "Оқу тарихы" }, { value: "competencies", label: "Құзыреттер" }, { value: "settings", label: "Жеке деректер" }]} />

      {tab === "overview" && (
        <>
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <StatCard label="Лекциялар" value={o.lecturesDone} icon={BookOpen} />
            <StatCard label="Тапсырмалар" value={o.assignmentsPassed} icon={Puzzle} accent="gold" />
            <StatCard label="Симуляциялар" value={o.counts.simulations_completed} icon={MessagesSquare} accent="sage" />
            <StatCard label="Жағдаяттар" value={o.counts.cases_submitted} icon={ClipboardList} />
            <StatCard label="Сабақтар" value={o.counts.classroom_completed} icon={School} accent="gold" />
            <StatCard label="Диагностика" value={o.counts.diagnostics_completed} icon={Radar} accent="sage" />
          </div>
          <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
            <Card><CardHeader><CardTitle>Жетістіктер</CardTitle></CardHeader><CardBody><BadgeGrid badges={o.badges} /></CardBody></Card>
            <Card>
              <CardHeader><div><CardTitle>Жеке ұсыныстар</CardTitle><CardDescription>Нәтижелеріңізге негізделген</CardDescription></div></CardHeader>
              <CardBody><ul className="space-y-2.5">{recommendations.slice(0, 4).map((r) => <li key={r.text}><Link href={r.href} className="block rounded-xl border border-[#efeadf] p-3 text-[13px] hover:border-sage">{r.text}</Link></li>)}</ul></CardBody>
            </Card>
          </div>
        </>
      )}

      {tab === "history" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card><CardHeader><CardTitle>Аяқталған лекциялар</CardTitle></CardHeader><CardBody>
            {progress.length === 0 ? <p className="text-[13px] text-ink-muted">Әлі жоқ.</p> : <ul className="divide-y divide-[#f1ede4]">{progress.map((p) => { const l = lectures.find((x) => x.id === p.lecture_id); return l ? <li key={p.id} className="flex justify-between gap-3 py-2 text-[13px]"><Link href={`/lectures/${l.id}`} className="font-medium hover:text-forest">{l.title}</Link><span className="shrink-0 text-ink-muted">{formatDate(p.completed_at)}</span></li> : null; })}</ul>}
          </CardBody></Card>
          <Card><CardHeader><CardTitle>Тапсырмалар</CardTitle></CardHeader><CardBody>
            {attempts.length === 0 ? <p className="text-[13px] text-ink-muted">Әлі жоқ.</p> : <ul className="divide-y divide-[#f1ede4]">{attempts.slice(0, 15).map((a) => <li key={a.id} className="flex justify-between gap-3 py-2 text-[13px]"><span className="font-medium">{assignments.find((x) => x.id === a.assignment_id)?.title}</span><span className="shrink-0"><b className={a.passed ? "text-forest" : "text-ink-muted"}>{a.score}%</b> · {formatDate(a.submitted_at)}</span></li>)}</ul>}
          </CardBody></Card>
          <Card><CardHeader><CardTitle>AI симуляциялар тарихы</CardTitle></CardHeader><CardBody>
            {o.simulations.length === 0 ? <p className="text-[13px] text-ink-muted">Әлі жоқ.</p> : <ul className="divide-y divide-[#f1ede4]">{o.simulations.map((s) => { const ev = o.evaluations.find((e) => e.session_id === s.id); return <li key={s.id} className="flex justify-between gap-3 py-2 text-[13px]"><Link href={`/ai-lab/session/${s.id}`} className="font-medium hover:text-forest">{scenarios.find((x) => x.id === s.scenario_id)?.title}</Link><span className="shrink-0">{ev ? <b className="text-forest">{ev.total}/100</b> : "—"} · {formatDate(s.started_at)}</span></li>; })}</ul>}
          </CardBody></Card>
          <Card><CardHeader><CardTitle>Жағдаяттар</CardTitle></CardHeader><CardBody>
            {cases.length === 0 ? <p className="text-[13px] text-ink-muted">Әлі жоқ.</p> : <ul className="divide-y divide-[#f1ede4]">{cases.map((c) => <li key={c.id} className="flex justify-between gap-3 py-2 text-[13px]"><Link href={`/case-studies/${c.case_id}?sub=${c.id}`} className="font-medium hover:text-forest">{caseList.find((x) => x.id === c.case_id)?.title}</Link><span className="shrink-0"><b>{c.score}%</b> · {formatDate(c.created_at)}</span></li>)}</ul>}
          </CardBody></Card>
        </div>
      )}

      {tab === "competencies" && (
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <Card><CardHeader><div><CardTitle>Құзыреттердің дамуы</CardTitle><CardDescription>Диагностика нәтижелері бойынша</CardDescription></div></CardHeader><CardBody>
            {series.length ? <CompetencyRadar data={radarData(series.map((s) => ({ label: s.label, values: s.values })), COMPETENCIES)} series={series} /> : <p className="py-10 text-center text-[13px] text-ink-muted">Диагностика нәтижелері әлі жоқ. <Link href="/diagnostics" className="font-semibold text-forest">Бастау</Link></p>}
          </CardBody></Card>
          <Card><CardHeader><CardTitle>Диагностика нәтижелері</CardTitle></CardHeader><CardBody>
            {hist.results.length === 0 ? <p className="text-[13px] text-ink-muted">Әлі жоқ.</p> : <ul className="space-y-2">{hist.results.map((r) => <li key={r.id} className="flex items-center justify-between rounded-xl bg-canvas p-3 text-[13px]"><span className="font-semibold">{STAGE_LABELS[r.stage]}</span><span><b className="text-forest">{r.total}%</b> · {formatDate(r.created_at)}</span></li>)}</ul>}
          </CardBody></Card>
        </div>
      )}

      {tab === "settings" && profile && (
        <Card className="max-w-xl"><CardHeader><CardTitle>Жеке деректер</CardTitle></CardHeader><CardBody><ProfileForm fullName={profile.full_name} bio={profile.bio ?? ""} email={profile.email} /></CardBody></Card>
      )}
    </div>
  );
}
