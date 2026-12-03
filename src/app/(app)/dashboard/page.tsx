import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, CalendarClock, Flame, Puzzle, Sparkles, Trophy } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Notice, Progress, StatCard } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { WeeklyActivityChart, XpTrendChart } from "@/components/charts/charts";
import { ModuleArt } from "@/components/brand/edu-art";
import { BadgeGrid, MissionList, NextTaskCard, RecentActivity } from "@/components/dashboard/widgets";
import { requireUser } from "@/lib/auth/guards";
import { studentOverview } from "@/lib/queries";
import { ACTIVITY_LABELS } from "@/lib/constants";
import { formatDate, zonedParts } from "@/lib/utils";

export const metadata: Metadata = { title: "Басты бет" };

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
  const firstName = user.fullName.split(" ")[0];
  const overall = Math.round(((o.lecturesDone + o.assignmentsPassed) / Math.max(1, o.lecturesTotal + o.assignmentsTotal)) * 100);

  return (
    <div className="space-y-8">
      {denied && <Notice tone="warning">Бұл бетке кіруге рұқсатыңыз жоқ.</Notice>}
      <section className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="relative overflow-hidden">
          <ModuleArt art="dashboard" className="pointer-events-none absolute -right-4 -top-2 hidden h-40 w-44 opacity-90 md:block" />
          <CardBody className="relative p-7">
            <p className="text-[13px] font-semibold text-gold-600">{greeting()}, {firstName}!</p>
            <h1 className="mt-2 text-[28px] font-bold leading-tight">{user.fullName}</h1>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Badge tone="green">{o.level.current.level}-деңгей · {o.level.current.title}</Badge>
              <Badge tone="gold"><Sparkles className="h-3 w-3" /> {o.level.xp} XP</Badge>
              {o.counts.streak_days > 0 && <Badge tone="neutral"><Flame className="h-3 w-3 text-gold-600" /> {o.counts.streak_days} күн қатарынан</Badge>}
            </div>
            <div className="mt-6 max-w-lg">
              <div className="mb-2 flex justify-between text-[12.5px]">
                <span className="text-ink-muted">{o.level.next ? `Келесі деңгей: ${o.level.next.title}` : "Ең жоғары деңгейге жеттіңіз"}</span>
                {o.level.next && <span className="font-semibold">{o.level.xpToNext} XP қалды</span>}
              </div>
              <Progress value={o.level.progress * 100} tone="gold" />
            </div>
            <p className="mt-5 max-w-lg text-[13.5px] text-ink-muted">{o.level.current.description}</p>
          </CardBody>
        </Card>
        <NextTaskCard {...o.recommendation} />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Жалпы оқу прогресі" value={`${overall}%`} hint="Лекциялар мен тапсырмалар бойынша" icon={Trophy} />
        <StatCard label="Аяқталған лекциялар" value={`${o.lecturesDone}/${o.lecturesTotal}`} hint="Өзін-өзі тексерумен" icon={BookOpen} accent="sage" />
        <StatCard label="Өтілген тапсырмалар" value={`${o.assignmentsPassed}/${o.assignmentsTotal}`} hint={`${o.counts.simulations_completed} симуляция аяқталды`} icon={Puzzle} accent="gold" />
        <StatCard label="Күтудегі тапсырмалар" value={o.pending.length} hint="Оқытушы тағайындаған" icon={CalendarClock} />
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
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

      <section className="grid gap-5 lg:grid-cols-3">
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
                    <Link href={`/gamification/${assignment.id}`} className="block rounded-xl border border-[#e4ecf4] p-3 transition hover:border-sage">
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
            <Link href="/profile" className="text-[13px] font-semibold text-forest hover:underline">Барлығы</Link>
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
