import type { Metadata } from "next";
import { givenName } from "@/lib/names";
import Link from "next/link";
import { BookOpen, ClipboardList, MessagesSquare, Plus, Puzzle, Users } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, PageHeader, StatCard } from "@/components/ui/misc";
import { LinkButton } from "@/components/ui/button";
import { GroupBarChart } from "@/components/charts/charts";
import { requireRole } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { groupCompetencies, studentRows } from "@/lib/admin-queries";
import { COMPETENCIES } from "@/lib/constants";
import { relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Оқытушы кабинеті" };

export default async function AdminHome() {
  const user = await requireRole("teacher", "admin");
  const rows = await studentRows(user);
  const [lectures, assignments, cases, scenarios, comp] = await Promise.all([
    db.count("lectures", { status: "published" }), db.count("assignments", { status: "published" }),
    db.count("case_studies", { status: "published" }), db.count("simulation_scenarios", { status: "published" }),
    groupCompetencies(rows.map((r) => r.id)),
  ]);
  const ids = rows.map((r) => r.id);
  const recentSubs = ids.length ? (await db.select("case_submissions", { where: { user_id: ids }, order: { column: "created_at", ascending: false }, limit: 6 })) : [];
  const recentSims = ids.length ? (await db.select("simulation_evaluations", { where: { user_id: ids }, order: { column: "created_at", ascending: false }, limit: 6 })) : [];
  const caseTitles = await db.select("case_studies");
  const chart = COMPETENCIES.map((c) => ({ label: c.short, initial: comp.initial?.[c.key] ?? 0, final: (comp.final ?? comp.intermediate)?.[c.key] ?? 0 }));
  const activeWeek = rows.filter((r) => r.lastActive && Date.now() - new Date(r.lastActive).getTime() < 7 * 86400000).length;

  return (
    <div className="space-y-6">
      <PageHeader art="admin" title={`Қош келдіңіз, ${givenName(user.fullName)}!`} description="Топтарыңыздың оқу белсенділігі, нәтижелері және мазмұнды басқару."
        actions={<><LinkButton href="/admin/content/lectures/new" variant="outline"><Plus className="h-4 w-4" /> Лекция</LinkButton><LinkButton href="/admin/content/scenarios/new"><Plus className="h-4 w-4" /> AI сценарий</LinkButton></>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Студенттер" value={rows.length} hint={`Осы аптада белсенді: ${activeWeek}`} icon={Users} />
        <StatCard label="Орташа XP" value={rows.length ? Math.round(rows.reduce((s, r) => s + r.xp, 0) / rows.length) : 0} icon={Puzzle} accent="gold" />
        <StatCard label="Симуляциялар" value={rows.reduce((s, r) => s + r.simulations, 0)} hint={`Орташа балл: ${(() => { const v = rows.filter((r) => r.avgSim !== null); return v.length ? Math.round(v.reduce((s, r) => s + (r.avgSim ?? 0), 0) / v.length) : "—"; })()}`} icon={MessagesSquare} accent="sage" />
        <StatCard label="Жарияланған мазмұн" value={lectures + assignments + cases + scenarios} hint={`${lectures} лекция · ${assignments} тапсырма · ${cases} кейс · ${scenarios} сценарий`} icon={BookOpen} />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader><div><CardTitle>Топтың құзыреттері</CardTitle><CardDescription>Бастапқы және соңғы диагностиканың орташа мәні (%)</CardDescription></div><LinkButton href="/admin/diagnostics" size="sm" variant="ghost">Толығырақ</LinkButton></CardHeader>
          <CardBody><GroupBarChart data={chart} bars={[{ key: "initial", label: "Бастапқы", color: "rgb(var(--c-gold))" }, { key: "final", label: "Соңғы", color: "rgb(var(--c-forest))" }]} /></CardBody>
        </Card>
        <Card>
          <CardHeader><CardTitle>Үздік студенттер</CardTitle><LinkButton href="/admin/students" size="sm" variant="ghost">Барлығы</LinkButton></CardHeader>
          <CardBody>
            {rows.length === 0 ? <p className="text-[13px] text-ink-muted">Сізге тіркелген топ немесе студент жоқ.</p> : (
              <ul className="space-y-2.5">{rows.slice(0, 6).map((r) => (
                <li key={r.id}><Link href={`/admin/students/${r.id}`} className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-canvas">
                  <Avatar name={r.name} color={r.color} size={32} /><span className="flex-1 truncate text-[13.5px] font-semibold">{r.name}</span><span className="text-[12px] text-ink-muted">{r.group}</span><b className="text-[13px] text-brand">{r.xp} XP</b>
                </Link></li>
              ))}</ul>
            )}
          </CardBody>
        </Card>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><ClipboardList className="h-4 w-4 text-gold" /> Соңғы кейс жауаптары</CardTitle></CardHeader>
          <CardBody>{recentSubs.length === 0 ? <p className="text-[13px] text-ink-muted">Жауаптар жоқ.</p> : <ul className="divide-y divide-line-soft">{recentSubs.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]"><Link href={`/admin/students/${s.user_id}`} className="min-w-0"><p className="truncate font-semibold">{rows.find((r) => r.id === s.user_id)?.name}</p><p className="truncate text-[12px] text-ink-muted">{caseTitles.find((c) => c.id === s.case_id)?.title}</p></Link><span className="shrink-0 text-right"><b>{s.score}%</b><br /><span className="text-[11px] text-ink-muted">{relativeTime(s.created_at)}</span></span></li>
          ))}</ul>}</CardBody>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><MessagesSquare className="h-4 w-4 text-gold" /> Соңғы симуляциялар</CardTitle></CardHeader>
          <CardBody>{recentSims.length === 0 ? <p className="text-[13px] text-ink-muted">Симуляциялар жоқ.</p> : <ul className="divide-y divide-line-soft">{recentSims.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]"><Link href={`/ai-lab/session/${e.session_id}`} className="truncate font-semibold hover:text-brand">{rows.find((r) => r.id === e.user_id)?.name}</Link><span className="shrink-0"><b className="text-brand">{e.total}/100</b> · <span className="text-[11px] text-ink-muted">{relativeTime(e.created_at)}</span></span></li>
          ))}</ul>}</CardBody>
        </Card>
      </div>
    </div>
  );
}
