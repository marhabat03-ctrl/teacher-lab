import { navLabel } from "@/lib/nav-config";
import { givenName } from "@/lib/names";
import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, CalendarClock, Flame, Puzzle, Sparkles, Trophy } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Notice, ProgressRing, StatCard } from "@/components/ui/misc";
import { Shanyrak } from "@/components/brand/ornament";
import { Badge } from "@/components/ui/badge";
import { WeeklyActivityChart, XpTrendChart } from "@/components/charts/charts";
import { BadgeGrid, MissionList, NextTaskCard, RecentActivity } from "@/components/dashboard/widgets";
import { requireUser } from "@/lib/auth/guards";
import { studentOverview } from "@/lib/queries";
import { ACTIVITY_LABELS } from "@/lib/constants";
import { formatDate, zonedParts } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await navLabel("/dashboard") };
}

function greeting() {
  const h = zonedParts(new Date()).hour;
  if (h < 12) return "Қайырлы таң";
  if (h < 18) return "Қайырлы күн";
  return "Қайырлы кеш";
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const { denied } = await searchParams;
  const o = await studentOverview(user.id, user.groupId);
  const firstName = givenName(user.fullName);
  const overall = Math.round(((o.lecturesDone + o.assignmentsPassed) / Math.max(1, o.lecturesTotal + o.assignmentsTotal)) * 100);

  return (
    <div className="space-y-8">
      {denied && <Notice tone="warning">Бұл бетке кіруге рұқсатыңыз жоқ.</Notice>}
      <section className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
        <div className="relative overflow-hidden rounded-3xl bg-forest hero-night p-7 text-onpri shadow-lift sm:p-9">
          <div className="kerege-bg-dark pointer-events-none absolute inset-0" aria-hidden />
          <Shanyrak className="pointer-events-none absolute -right-20 -top-20 h-[320px] w-[320px] opacity-[0.16]" stroke="rgb(var(--c-onpri))" />
          <div className="relative flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="eyebrow text-gold-200 before:bg-gold-200">{greeting()}, {firstName}!</p>
              <h1 className="mt-3 text-[28px] font-bold leading-tight text-onpri sm:text-[34px]">{user.fullName}</h1>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Badge tone="dark" className="bg-onpri/10 ring-1 ring-inset ring-onpri/15">{o.level.current.level}-деңгей · {o.level.current.title}</Badge>
                <Badge tone="gold" className="bg-gold/15 text-gold-200 ring-gold/30"><Sparkles className="h-3 w-3" /> {o.level.xp} XP</Badge>
                {o.counts.streak_days > 0 && <Badge tone="dark" className="bg-onpri/10 ring-1 ring-inset ring-onpri/15"><Flame className="h-3 w-3 text-gold-200" /> {o.counts.streak_days} күн қатарынан</Badge>}
              </div>
              <p className="mt-5 max-w-md text-[13.5px] leading-relaxed text-onpri/70">{o.level.current.description}</p>
            </div>
            <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-center sm:text-center">
              <ProgressRing value={o.level.progress * 100} size={132} stroke={7} track="rgba(244,240,231,0.12)">
                <span className="num text-[30px] font-bold leading-none text-onpri">{Math.round(o.level.progress * 100)}%</span>
                <span className="mt-1 text-[10.5px] font-semibold uppercase tracking-eyebrow text-onpri/55">деңгей</span>
              </ProgressRing>
              <p className="max-w-[170px] text-[12px] leading-snug text-onpri/65">{o.level.next ? <>Келесі деңгей: <b className="text-onpri">{o.level.next.title}</b> · {o.level.xpToNext} XP қалды</> : "Ең жоғары деңгейге жеттіңіз"}</p>
            </div>
          </div>
        </div>
        <NextTaskCard {...o.recommendation} />
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Жалпы оқу прогресі" value={`${overall}%`} hint="Лекциялар мен тапсырмалар бойынша" icon={Trophy} />
        <StatCard label="Аяқталған лекциялар" value={`${o.lecturesDone}/${o.lecturesTotal}`} hint="Өзін-өзі тексерумен" icon={BookOpen} accent="sage" />
        <StatCard label="Өтілген тапсырмалар" value={`${o.assignmentsPassed}/${o.assignmentsTotal}`} hint={`${o.counts.simulations_completed} симуляция аяқталды`} icon={Puzzle} accent="gold" />
        <StatCard label="Күтудегі тапсырмалар" value={o.pending.length} hint="Оқытушы тағайындаған" icon={CalendarClock} />
      </section>

      <section className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader>
            <div><CardTitle>Апталық статистика</CardTitle><CardDescription>Соңғы 7 күнде жинақталған XP</CardDescription></div>
            <Badge tone="outline">{o.week.reduce((s, d) => s + d.xp, 0)} XP</Badge>
          </CardHeader>
          <CardBody className="pt-2"><WeeklyActivityChart data={o.week} /></CardBody>
        </Card>
        <Card>
          <CardHeader><div><CardTitle>Апталық миссиялар</CardTitle><CardDescription>Миссияны орындап, қосымша XP алыңыз</CardDescription></div></CardHeader>
          <CardBody><MissionList missions={o.missions} /></CardBody>
        </Card>
      </section>

      <section className="grid items-start gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><div><CardTitle>XP динамикасы</CardTitle><CardDescription>Соңғы 30 күн</CardDescription></div></CardHeader>
          <CardBody className="pt-2"><XpTrendChart data={o.trend} /></CardBody>
        </Card>
        <Card>
          <CardHeader><CardTitle>Күтудегі тапсырмалар</CardTitle></CardHeader>
          <CardBody>
            {o.pending.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-ink-muted">Барлық тағайындалған тапсырмалар орындалды.</p>
            ) : (
              <ul className="space-y-2.5">
                {o.pending.slice(0, 5).map(({ target, assignment }) => (
                  <li key={target.id}>
                    <Link href={`/gamification/${assignment.id}`} className="row-link">
                      <p className="text-[13.5px] font-semibold">{assignment.title}</p>
                      <p className="mt-0.5 text-[12px] text-ink-muted">{ACTIVITY_LABELS[assignment.activity_type]} · Мерзімі: {formatDate(target.due_date)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Жетістіктер</CardTitle>
            <Link href="/profile" className="text-[13px] font-semibold text-brand hover:underline">Барлығы</Link>
          </CardHeader>
          <CardBody><BadgeGrid badges={o.badges.slice(0, 10)} compact /></CardBody>
        </Card>
        <Card>
          <CardHeader><CardTitle>Соңғы белсенділік</CardTitle></CardHeader>
          <CardBody className="pt-2"><RecentActivity items={o.recent} /></CardBody>
        </Card>
      </section>
    </div>
  );
}
