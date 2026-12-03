import "server-only";
import { db } from "@/lib/db";
import { activityCounts, levelInfo, missionProgress } from "@/lib/scoring/progress";
import { dayKey } from "@/lib/scoring/levels";
import type { CompetencyKey } from "@/types/db";

const WEEKDAYS = ["Жс", "Дс", "Сс", "Ср", "Бс", "Жм", "Сб"];

/** Aggregated, real data for a student's dashboard and profile. */
export async function studentOverview(userId: string, groupId: string | null) {
  const [level, counts, missions, xpRows, allLectures, progress, attempts, targets, assignments, owned, achievements, sessions, evals] = await Promise.all([
    levelInfo(userId),
    activityCounts(userId),
    missionProgress(userId),
    db.select("student_xp", { where: { user_id: userId }, order: { column: "created_at", ascending: true } }),
    db.select("lectures", { where: { status: "published" }, order: { column: "position" } }),
    db.select("lecture_progress", { where: { user_id: userId } }),
    db.select("assignment_attempts", { where: { user_id: userId, status: "submitted" } }),
    groupId ? db.select("assignment_targets", { where: { group_id: groupId } }) : Promise.resolve([]),
    db.select("assignments", { where: { status: "published" } }),
    db.select("student_achievements", { where: { user_id: userId } }),
    db.select("achievements"),
    db.select("simulation_sessions", { where: { user_id: userId, is_preview: false }, order: { column: "started_at", ascending: false } }),
    db.select("simulation_evaluations", { where: { user_id: userId } }),
  ]);
  // Only lectures of subjects this student can see (shared ones + their group teacher's).
  const [courses, group] = await Promise.all([db.select("courses"), groupId ? db.findOne("groups", { id: groupId }) : null]);
  const visibleCourses = new Set(courses.filter((c) => !c.owner_id || (group?.teacher_id && c.owner_id === group.teacher_id)).map((c) => c.id));
  const lectures = allLectures.filter((l) => visibleCourses.has(l.course_id));

  const completedLectureIds = new Set(progress.map((p) => p.lecture_id));
  const passedIds = new Set(attempts.filter((a) => a.passed).map((a) => a.assignment_id));
  const pending = targets
    .filter((t) => !passedIds.has(t.assignment_id))
    .map((t) => ({ target: t, assignment: assignments.find((a) => a.id === t.assignment_id) }))
    .filter((x): x is { target: typeof x.target; assignment: NonNullable<typeof x.assignment> } => !!x.assignment)
    .sort((a, b) => (a.target.due_date ?? "").localeCompare(b.target.due_date ?? ""));

  // Weekly statistics (last 7 days)
  const today = new Date();
  const week = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    const key = dayKey(d);
    return {
      day: WEEKDAYS[d.getDay()],
      xp: xpRows.filter((r) => dayKey(new Date(r.created_at)) === key).reduce((s, r) => s + r.amount, 0),
      actions: xpRows.filter((r) => dayKey(new Date(r.created_at)) === key).length,
    };
  });

  // Cumulative XP over the last 30 days
  let running = xpRows.filter((r) => new Date(r.created_at) < new Date(Date.now() - 30 * 86400000)).reduce((s, r) => s + r.amount, 0);
  const trend = Array.from({ length: 30 }).map((_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (29 - i));
    const key = dayKey(d);
    running += xpRows.filter((r) => dayKey(new Date(r.created_at)) === key).reduce((s, r) => s + r.amount, 0);
    return { date: `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}`, xp: running };
  });

  const recent = [...xpRows].reverse().slice(0, 6);
  const nextLecture = lectures.find((l) => !completedLectureIds.has(l.id)) ?? null;
  const notAttempted = assignments.find((a) => !attempts.some((t) => t.assignment_id === a.id)) ?? null;

  let recommendation: { title: string; text: string; href: string };
  if (pending[0]) recommendation = { title: pending[0].assignment.title, text: "Оқытушы тағайындаған тапсырма — мерзімін өткізіп алмаңыз.", href: `/gamification/${pending[0].assignment.id}` };
  else if (counts.diagnostics_completed === 0) recommendation = { title: "Бастапқы диагностика", text: "Өз құзыреттеріңіздің бастапқы деңгейін анықтаңыз.", href: "/diagnostics" };
  else if (counts.simulations_completed === 0) recommendation = { title: "Алғашқы AI симуляция", text: "Ата-анамен қарым-қатынас сценарийінен бастаңыз.", href: "/ai-lab" };
  else if (nextLecture) recommendation = { title: nextLecture.title, text: "Келесі лекцияны оқып, өзін-өзі тексеруден өтіңіз.", href: `/lectures/${nextLecture.id}` };
  else if (notAttempted) recommendation = { title: notAttempted.title, text: "Әлі орындалмаған ойын тапсырмасы.", href: `/gamification/${notAttempted.id}` };
  else recommendation = { title: "Виртуалды сынып", text: "Білгеніңізді сабақ өткізу арқылы бекітіңіз.", href: "/virtual-classroom" };

  return {
    level, counts, missions, week, trend, recent, pending, recommendation,
    lecturesTotal: lectures.length, lecturesDone: completedLectureIds.size,
    assignmentsTotal: assignments.length, assignmentsPassed: passedIds.size,
    badges: achievements.map((a) => ({ ...a, earned: owned.find((o) => o.achievement_id === a.id)?.awarded_at ?? null })),
    simulations: sessions, evaluations: evals,
  };
}

export async function competencyHistory(userId: string) {
  const results = await db.select("diagnostic_results", { where: { user_id: userId }, order: { column: "created_at", ascending: true } });
  const latest = (stage: string) => [...results].reverse().find((r) => r.stage === stage) ?? null;
  return { results, initial: latest("initial"), intermediate: latest("intermediate"), final: latest("final") };
}

export function radarData(scores: { label: string; values: Partial<Record<CompetencyKey, number>> }[], competencies: { key: CompetencyKey; short: string }[]) {
  return competencies.map((c) => {
    const row: Record<string, string | number> = { label: c.short };
    scores.forEach((s, i) => (row[`s${i}`] = s.values[c.key] ?? 0));
    return row;
  });
}
