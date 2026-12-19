import { OrnamentBand } from "@/components/brand/ornament-band";
import { navLabel } from "@/lib/nav-config";
import { visibleCourseIds } from "@/lib/course-access";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Crown, Medal, Puzzle, Settings2, Sparkles } from "lucide-react";
import { PageHeader, EmptyState, Avatar, Progress } from "@/components/ui/misc";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { YurtScene } from "@/components/gamification/kiiz-uy-art";
import { OrnamentBadge } from "@/components/reflection-board/ornaments";
import type { ActivityType } from "@/types/db";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await navLabel("/gamification") };
}

/** Geometric card headers — rotating through the brand palette. */
const THEMES = [
  { bg: "bg-forest", stroke: "rgb(var(--c-gold))", chip: "bg-onpri/15 text-onpri ring-1 ring-onpri/20" },
  { bg: "bg-sage-100", stroke: "rgb(var(--c-forest))", chip: "bg-card/80 text-brand" },
  { bg: "bg-gold-100", stroke: "rgb(var(--c-gold-600))", chip: "bg-card/80 text-gold-700" },
  { bg: "bg-forest-600", stroke: "rgb(var(--c-onpri))", chip: "bg-onpri/15 text-onpri ring-1 ring-onpri/20" },
];

export default async function GamificationPage({ searchParams }: { searchParams: Promise<{ tab?: string; type?: string; scope?: string }> }) {
  const user = await requireUser();
  await ensureSeeded();
  const { tab = "tasks", type, scope = "group" } = await searchParams;
  const [allAssignments, attempts, gameQuestions, courseIds] = await Promise.all([
    db.select("assignments", { where: { status: "published" }, order: { column: "created_at" } }),
    db.select("assignment_attempts", { where: { user_id: user.id, status: "submitted" } }),
    db.select("assignment_questions", { where: { position: 1 } }),
    visibleCourseIds(user),
  ]);
  // Games tied to another teacher's subject stay within that teacher's groups.
  const assignments = allAssignments.filter((a) => !a.course_id || courseIds.has(a.course_id));
  const GAME_LABELS: Record<string, string> = { arqan: "🪢 Арқан тартыс", asyq: "🦴 Асық ату", altybakan: "🌙 Алтыбақан", aksuiek: "✨ Ақсүйек", memory: "🃏 Жұп тап", categories: "🧺 Сұрыпта", word: "🔤 Сөз құрастыр" };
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
      <PageHeader art="games" variant="dark"
        eyebrow="Геймификация"
        title={await navLabel("/gamification")}
        description="Интерактивті тапсырмаларды орындап, XP жинаңыз, деңгейіңізді көтеріп, жетістіктерге қол жеткізіңіз."
        actions={isStaff(user) ? <LinkButton href="/admin/content/assignments" variant="ivory"><Settings2 className="h-4 w-4" /> Тапсырмаларды басқару</LinkButton> : undefined}
      />
      <QueryTabs className="mb-6" tabs={[{ value: "tasks", label: "Тапсырмалар", count: assignments.length }, { value: "leaderboard", label: "Рейтинг" }, { value: "levels", label: "Деңгейлер мен миссиялар" }]} />

      {tab === "tasks" && (
        <>
          <div className="mb-6 grid gap-4 xl:grid-cols-2">
          <Link href="/gamification/kiiz-uy" className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-[#e3d5b8] bg-[#F7F0E1] p-5 shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-gold hover:shadow-lift sm:flex-row sm:items-center sm:p-6">
            <div className="w-full shrink-0 overflow-hidden rounded-xl shadow-sm sm:w-36">
              <YurtScene built={10} idPrefix="card-yurt" className="block h-auto w-full transition duration-500 group-hover:scale-105" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="rounded-full bg-forest px-2.5 py-1 text-[11px] font-bold text-onpri">Тест ойыны · жаңа</span>
              <h2 className="mt-2 text-[17px] font-bold text-[#1F3A5F]">Киіз үй тігу және дастарқан жаю</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">Әр дұрыс жауап киіз үйге бір бөлік қосады, үй тігілген соң дастарқан жайылады. Өз тестіңізді қоюға болады.</p>
            </div>
            <span className="shrink-0 font-semibold text-brand transition group-hover:translate-x-1">Ойнау →</span>
          </Link>
          <Link href="/gamification/oyu-cards" className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-[#e3d5b8] bg-[#F7F0E1] p-5 shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-gold hover:shadow-lift sm:flex-row sm:items-center sm:p-6">
            <div className="flex shrink-0 -space-x-4">
              {[0, 15, 7, 13].map((id, i) => (
                <OrnamentBadge key={id} id={id} size={60} className={cn("rounded-full shadow-sm transition duration-500", i % 2 ? "group-hover:-translate-y-1 group-hover:rotate-12" : "group-hover:translate-y-1 group-hover:-rotate-12")} />
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <span className="rounded-full bg-forest px-2.5 py-1 text-[11px] font-bold text-onpri">Сынып ойыны · жаңа</span>
              <h2 className="mt-2 text-[17px] font-bold text-[#1F3A5F]">Ою-өрнек карточкалары</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">Оқушы ою-өрнек карточкасын таңдайды — сұрақ ашылады. «Қабылданды» басылғанда карточка жоғалып, келесі оқушы шығады. Проекторға ыңғайлы.</p>
            </div>
            <span className="shrink-0 font-semibold text-brand transition group-hover:translate-x-1">Ойнау →</span>
          </Link>
          </div>
          <div className="mb-5 flex flex-wrap gap-2">
            <Link href="/gamification?tab=tasks" className={cn("chip", !type ? "chip-active" : "chip-idle")}>Барлығы</Link>
            {types.map((t) => (
              <Link key={t} href={`/gamification?tab=tasks&type=${t}`} className={cn("chip", type === t ? "chip-active" : "chip-idle")}>{ACTIVITY_LABELS[t]}</Link>
            ))}
          </div>
          {filtered.length === 0 ? (
            <EmptyState icon={Puzzle} title="Тапсырмалар табылмады" description="Басқа сүзгіні таңдаңыз немесе кейінірек қайта кіріңіз." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((a, idx) => {
                const game = gameOf(a.id);
                const theme = THEMES[idx % THEMES.length];
                return (
                  <Link key={a.id} href={`/gamification/${a.id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-card transition duration-300 hover:-translate-y-1 hover:border-gold-200 hover:shadow-lift">
                    <div className={cn("relative h-24 overflow-hidden", theme.bg)}>
                      <OrnamentBand id={`band-${a.id}`} stroke={theme.stroke} className="absolute inset-0" />
                      <div className="absolute inset-x-4 bottom-3 flex items-end justify-between">
                        <span className={cn("rounded-full px-2.5 py-1 text-[11.5px] font-bold backdrop-blur", theme.chip)}>{game ?? ACTIVITY_LABELS[a.activity_type as ActivityType]}</span>
                        {passed.has(a.id) ? <span className="flex h-8 w-8 items-center justify-center rounded-full bg-card text-brand shadow" aria-label="Орындалды"><CheckCircle2 className="h-5 w-5" /></span> : <span className="num inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-[11.5px] font-bold text-gold-700 shadow-sm"><Sparkles className="h-3 w-3" /> {a.xp_reward} XP</span>}
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h2 className="text-[15.5px] font-semibold leading-snug transition group-hover:text-brand">{a.title}</h2>
                      <p className="mt-1.5 line-clamp-3 flex-1 text-[13px] leading-relaxed text-ink-muted">{a.description}</p>
                      <div className="mt-4 flex items-center justify-between border-t border-line-soft pt-3 text-[12px] text-ink-muted">
                        <span className="inline-flex items-center gap-1.5"><span className={cn("h-1.5 w-1.5 rotate-45", a.difficulty === "hard" ? "bg-danger-400" : a.difficulty === "medium" ? "bg-gold" : "bg-sage")} />{DIFFICULTY_LABELS[a.difficulty]}{a.time_limit_seconds ? ` · ${Math.round(a.time_limit_seconds / 60)} мин` : ""}</span>
                        {best.has(a.id) ? <span className="num font-semibold text-ink">Ең жақсы: {best.get(a.id)}%</span> : <span className="font-semibold text-brand opacity-0 transition group-hover:opacity-100">Ойнау →</span>}
                      </div>
                    </div>
                  </Link>
                );
              })}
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
          <ol className="divide-y divide-line-soft">
            {rows.map(({ p, xp }, i) => {
              const Icon = icons[i];
              return (
                <li key={p.id} className={cn("flex items-center gap-4 py-3", p.id === userId && "-mx-3 rounded-xl bg-gold-50 px-3 ring-1 ring-inset ring-gold/25")}>
                  <span className={cn("flex h-8 w-8 items-center justify-center rounded-full text-[13px] font-bold", i === 0 ? "bg-gold text-white shadow-gold" : i < 3 ? "bg-forest text-gold-200" : "bg-ivory text-ink-muted")}>{Icon ? <Icon className="h-4 w-4" /> : i + 1}</span>
                  <Avatar name={p.full_name} color={p.avatar_color} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold">{display(p)}{p.id === userId && " (сіз)"}</p>
                    <p className="text-[12px] text-ink-muted">{levelFor(xp, levels).current.title}</p>
                  </div>
                  <span className="text-[14px] font-bold text-brand">{xp} XP</span>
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
              <div key={l.level} className={cn("flex items-center gap-4 rounded-xl border p-4", current ? "border-gold/50 bg-gold-50 shadow-gold" : "border-line-soft", !reached && "opacity-60")}>
                <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[15px] font-bold", reached ? "bg-forest text-gold-200" : "bg-surface text-ink-muted")}>{l.level}</span>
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
