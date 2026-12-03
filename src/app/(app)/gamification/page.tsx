import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Crown, Medal, Puzzle, Settings2, Sparkles } from "lucide-react";
import { PageHeader, EmptyState, Avatar, Progress } from "@/components/ui/misc";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { QueryTabs } from "@/components/ui/client";
import { MissionList } from "@/components/dashboard/widgets";
import { requireUser, isStaff } from "@/lib/auth/guards";
import { ensureSeeded } from "@/lib/supabase/bootstrap";
import { db } from "@/lib/db";
import { ACTIVITY_LABELS, DIFFICULTY_LABELS } from "@/lib/constants";
import { getLevels, levelInfo, missionProgress } from "@/lib/scoring/progress";
import { levelFor } from "@/lib/scoring/levels";
import { cn } from "@/lib/utils";
import type { ActivityType } from "@/types/db";

export const metadata: Metadata = { title: "Ойын тапсырмалары" };

export default async function GamificationPage({ searchParams }: { searchParams: Promise<{ tab?: string; type?: string; scope?: string }> }) {
  const user = await requireUser();
  await ensureSeeded();
  const { tab = "tasks", type, scope = "group" } = await searchParams;
  const [assignments, attempts, gameQuestions] = await Promise.all([
    db.select("assignments", { where: { status: "published" }, order: { column: "created_at" } }),
    db.select("assignment_attempts", { where: { user_id: user.id, status: "submitted" } }),
    db.select("assignment_questions", { where: { position: 1 } }),
  ]);
  const GAME_LABELS: Record<string, string> = { arqan: "🪢 Арқан тартыс", asyq: "🦴 Асық ату", memory: "🃏 Жұп тап", categories: "🧺 Сұрыпта", word: "🔤 Сөз құрастыр" };
  const gameOf = (id: string) => {
    const q = gameQuestions.find((x) => x.assignment_id === id);
    const key = (q?.payload.game ?? q?.payload.mode) as string | undefined;
    return key ? GAME_LABELS[key] : undefined;
  };
  const best = new Map<string, number>();
  attempts.forEach((a) => best.set(a.assignment_id, Math.max(best.get(a.assignment_id) ?? 0, a.score)));
  const passed = new Set(attempts.filter((a) => a.passed).map((a) => a.assignment_id));
  const types = [...new Set(assignments.map((a) => a.activity_type))];
  const filtered = type ? assignments.filter((a) => a.activity_type === type) : assignments;

  return (
    <div>
      <PageHeader art="games"
        eyebrow="Геймификация"
        title="Ойын тапсырмалары"
        description="Интерактивті тапсырмаларды орындап, XP жинаңыз, деңгейіңізді көтеріп, жетістіктерге қол жеткізіңіз."
        actions={isStaff(user) ? <LinkButton href="/admin/content/assignments" variant="outline"><Settings2 className="h-4 w-4" /> Тапсырмаларды басқару</LinkButton> : undefined}
      />
      <QueryTabs className="mb-6" tabs={[{ value: "tasks", label: "Тапсырмалар", count: assignments.length }, { value: "leaderboard", label: "Рейтинг" }, { value: "levels", label: "Деңгейлер мен миссиялар" }]} />

      {tab === "tasks" && (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            <Link href="/gamification?tab=tasks" className={cn("rounded-full border px-3 py-1 text-[12.5px] font-semibold", !type ? "border-gold bg-gold-50 text-gold-700" : "border-[#dbe5ef] bg-white text-ink-muted")}>Барлығы</Link>
            {types.map((t) => (
              <Link key={t} href={`/gamification?tab=tasks&type=${t}`} className={cn("rounded-full border px-3 py-1 text-[12.5px] font-semibold", type === t ? "border-gold bg-gold-50 text-gold-700" : "border-[#dbe5ef] bg-white text-ink-muted")}>{ACTIVITY_LABELS[t]}</Link>
            ))}
          </div>
          {filtered.length === 0 ? (
            <EmptyState icon={Puzzle} title="Тапсырмалар табылмады" description="Басқа сүзгіні таңдаңыз немесе кейінірек қайта кіріңіз." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((a) => (
                <Link key={a.id} href={`/gamification/${a.id}`} className="group flex flex-col rounded-2xl border border-[#ebe6da] bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
                  <div className="flex items-center justify-between">
                    {gameOf(a.id) ? <Badge tone="gold">{gameOf(a.id)}</Badge> : <Badge tone="sage">{ACTIVITY_LABELS[a.activity_type as ActivityType]}</Badge>}
                    {passed.has(a.id) ? <CheckCircle2 className="h-5 w-5 text-forest" aria-label="Орындалды" /> : <Badge tone="gold"><Sparkles className="h-3 w-3" /> {a.xp_reward} XP</Badge>}
                  </div>
                  <h2 className="mt-4 text-[15.5px] font-semibold leading-snug group-hover:text-forest">{a.title}</h2>
                  <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-ink-muted">{a.description}</p>
                  <div className="mt-4 flex items-center justify-between text-[12px] text-ink-muted">
                    <span>{DIFFICULTY_LABELS[a.difficulty]}{a.time_limit_seconds ? ` · ${Math.round(a.time_limit_seconds / 60)} мин` : ""}</span>
                    {best.has(a.id) && <span className="font-semibold text-ink">Ең жақсы: {best.get(a.id)}%</span>}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "leaderboard" && <Leaderboard userId={user.id} groupId={user.groupId} scope={scope} />}
      {tab === "levels" && <Levels userId={user.id} />}
    </div>
  );
}

async function Leaderboard({ userId, groupId, scope }: { userId: string; groupId: string | null; scope: string }) {
  const studentRoles = await db.select("user_roles", { where: { role: "student" } });
  const studentIds = studentRoles.map((r) => r.user_id);
  const profiles = await db.select("profiles", { where: { id: studentIds } });
  const pool = scope === "group" && groupId ? profiles.filter((p) => p.group_id === groupId) : profiles;
  const xp = await db.select("student_xp", { where: { user_id: pool.map((p) => p.id) } });
  const levels = await getLevels();
  const rows = pool
    .map((p) => ({ p, xp: xp.filter((x) => x.user_id === p.id).reduce((s, x) => s + x.amount, 0) }))
    .sort((a, b) => b.xp - a.xp)
    .slice(0, 20);
  // Privacy: outside one's own group only first name + initial is shown.
  const display = (p: (typeof profiles)[number]) => (p.group_id === groupId || p.id === userId ? p.full_name : `${p.full_name.split(" ")[0]} ${p.full_name.split(" ")[1]?.[0] ?? ""}.`);
  const icons = [Crown, Medal, Medal];

  return (
    <Card>
      <CardHeader>
        <div><CardTitle>Рейтинг кестесі</CardTitle><CardDescription>Жалпы XP бойынша</CardDescription></div>
        <div className="flex gap-1.5">
          <LinkButton href="/gamification?tab=leaderboard&scope=group" size="sm" variant={scope === "group" ? "primary" : "outline"}>Менің тобым</LinkButton>
          <LinkButton href="/gamification?tab=leaderboard&scope=all" size="sm" variant={scope === "all" ? "primary" : "outline"}>Барлығы</LinkButton>
        </div>
      </CardHeader>
      <CardBody>
        {rows.length === 0 ? <p className="py-8 text-center text-sm text-ink-muted">Рейтингте әзірге ешкім жоқ.</p> : (
          <ol className="divide-y divide-[#e9eff6]">
            {rows.map(({ p, xp }, i) => {
              const Icon = icons[i];
              return (
                <li key={p.id} className={cn("flex items-center gap-4 py-3", p.id === userId && "-mx-3 rounded-xl bg-gold-50/70 px-3")}>
                  <span className={cn("flex h-8 w-8 items-center justify-center rounded-full text-[13px] font-bold", i < 3 ? "bg-gold text-white" : "bg-canvas text-ink-muted")}>{Icon ? <Icon className="h-4 w-4" /> : i + 1}</span>
                  <Avatar name={p.full_name} color={p.avatar_color} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold">{display(p)}{p.id === userId && " (сіз)"}</p>
                    <p className="text-[12px] text-ink-muted">{levelFor(xp, levels).current.title}</p>
                  </div>
                  <span className="text-[14px] font-bold text-forest">{xp} XP</span>
                </li>
              );
            })}
          </ol>
        )}
      </CardBody>
    </Card>
  );
}

async function Levels({ userId }: { userId: string }) {
  const [info, levels, missions] = await Promise.all([levelInfo(userId), getLevels(), missionProgress(userId)]);
  return (
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <Card>
        <CardHeader><div><CardTitle>Педагогикалық деңгейлер</CardTitle><CardDescription>Сіздің XP: {info.xp}</CardDescription></div></CardHeader>
        <CardBody className="space-y-3">
          {levels.map((l) => {
            const reached = info.xp >= l.min_xp;
            const current = l.level === info.current.level;
            return (
              <div key={l.level} className={cn("flex items-center gap-4 rounded-xl border p-4", current ? "border-gold bg-gold-50/60" : "border-[#e4ecf4]", !reached && "opacity-60")}>
                <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[15px] font-bold", reached ? "bg-forest text-white" : "bg-surface text-ink-muted")}>{l.level}</span>
                <div className="flex-1">
                  <p className="text-[14px] font-semibold">{l.title}</p>
                  <p className="text-[12.5px] text-ink-muted">{l.description}</p>
                  {current && info.next && <Progress value={info.progress * 100} tone="gold" className="mt-2 h-1.5" />}
                </div>
                <span className="shrink-0 text-[12.5px] font-semibold text-ink-muted">{l.min_xp}+ XP</span>
              </div>
            );
          })}
        </CardBody>
      </Card>
      <Card>
        <CardHeader><div><CardTitle>Апталық миссиялар</CardTitle><CardDescription>Әр дүйсенбі жаңарады</CardDescription></div></CardHeader>
        <CardBody><MissionList missions={missions} /></CardBody>
      </Card>
    </div>
  );
}
