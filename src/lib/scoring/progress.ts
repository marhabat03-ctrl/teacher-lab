import "server-only";
import { db } from "@/lib/db";
import type { AchievementCriteria, XpSource } from "@/types/db";
import { computeStreak, DEFAULT_LEVELS, levelFor, startOfWeek, weekKey, type LevelDef } from "./levels";

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  metric: "assignments_passed" | "lectures_completed" | "simulations_completed" | "cases_submitted" | "classroom_completed";
  target: number;
  xp: number;
}

export const DEFAULT_MISSIONS: MissionDef[] = [
  { id: "m-lectures", title: "Білім қоржыны", description: "Осы аптада 2 лекцияны өзін-өзі тексерумен аяқтаңыз.", metric: "lectures_completed", target: 2, xp: 40 },
  { id: "m-assignments", title: "Ойын шебері", description: "Осы аптада 3 ойын тапсырмасынан өтіңіз.", metric: "assignments_passed", target: 3, xp: 60 },
  { id: "m-simulation", title: "Диалог шебері", description: "AI Situation Lab-та 1 симуляцияны аяқтаңыз.", metric: "simulations_completed", target: 1, xp: 50 },
  { id: "m-case", title: "Жағдаят талдаушы", description: "1 педагогикалық жағдаятқа жауап жіберіңіз.", metric: "cases_submitted", target: 1, xp: 40 },
];

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.findOne("app_settings", { key });
  return (row?.value as T) ?? fallback;
}

export async function getLevels(): Promise<LevelDef[]> {
  const levels = await getSetting<LevelDef[]>("levels", DEFAULT_LEVELS);
  return Array.isArray(levels) && levels.length ? levels : DEFAULT_LEVELS;
}

export async function getMissions(): Promise<MissionDef[]> {
  const m = await getSetting<MissionDef[]>("weekly_missions", DEFAULT_MISSIONS);
  return Array.isArray(m) ? m : DEFAULT_MISSIONS;
}

export async function totalXp(userId: string): Promise<number> {
  const rows = await db.select("student_xp", { where: { user_id: userId } });
  return rows.reduce((s, r) => s + r.amount, 0);
}

/**
 * Idempotent XP award keyed by (user, source_type, source_id). If a better result is
 * achieved later, only the difference is added (the row is raised to the new amount).
 * Returns the XP actually added.
 */
export async function awardXp(userId: string, amount: number, source: XpSource, sourceId: string, reason: string): Promise<number> {
  const value = Math.max(0, Math.round(amount));
  if (value === 0) return 0;
  const existing = await db.findOne("student_xp", { user_id: userId, source_type: source, source_id: sourceId });
  if (existing) {
    if (value <= existing.amount) return 0;
    await db.update("student_xp", { id: existing.id }, { amount: value, reason });
    return value - existing.amount;
  }
  await db.insert("student_xp", { user_id: userId, amount: value, source_type: source, source_id: sourceId, reason });
  return value;
}

export interface ActivityCounts {
  xp: number;
  assignments_passed: number;
  lectures_completed: number;
  simulations_completed: number;
  best_simulation_score: number;
  cases_submitted: number;
  diagnostics_completed: number;
  classroom_completed: number;
  streak_days: number;
}

export async function activityCounts(userId: string, since?: Date): Promise<ActivityCounts> {
  const after = (t: string | null | undefined) => !since || (t ? new Date(t) >= since : false);
  const [xpRows, attempts, progress, sessions, evals, cases, diags, classes] = await Promise.all([
    db.select("student_xp", { where: { user_id: userId } }),
    db.select("assignment_attempts", { where: { user_id: userId, status: "submitted" } }),
    db.select("lecture_progress", { where: { user_id: userId } }),
    db.select("simulation_sessions", { where: { user_id: userId, status: "completed", is_preview: false } }),
    db.select("simulation_evaluations", { where: { user_id: userId } }),
    db.select("case_submissions", { where: { user_id: userId } }),
    db.select("diagnostic_results", { where: { user_id: userId } }),
    db.select("classroom_sessions", { where: { user_id: userId, status: "completed" } }),
  ]);
  const passedIds = new Set(attempts.filter((a) => a.passed && after(a.submitted_at)).map((a) => a.assignment_id));
  const activityDates = [
    ...xpRows.map((r) => r.created_at),
    ...attempts.map((a) => a.submitted_at ?? a.created_at),
    ...progress.map((p) => p.completed_at),
  ];
  return {
    xp: xpRows.filter((r) => after(r.created_at)).reduce((s, r) => s + r.amount, 0),
    assignments_passed: passedIds.size,
    lectures_completed: progress.filter((p) => after(p.completed_at)).length,
    simulations_completed: sessions.filter((s) => after(s.ended_at)).length,
    best_simulation_score: evals.reduce((m, e) => Math.max(m, e.total), 0),
    cases_submitted: new Set(cases.filter((c) => after(c.created_at)).map((c) => c.case_id)).size,
    diagnostics_completed: diags.filter((d) => after(d.created_at)).length,
    classroom_completed: classes.filter((c) => after(c.ended_at)).length,
    streak_days: computeStreak(activityDates),
  };
}

function criteriaMet(c: AchievementCriteria, counts: ActivityCounts): boolean {
  switch (c.type) {
    case "xp_total": return counts.xp >= c.value;
    case "assignments_passed": return counts.assignments_passed >= c.value;
    case "lectures_completed": return counts.lectures_completed >= c.value;
    case "simulations_completed": return counts.simulations_completed >= c.value;
    case "simulation_score": return counts.best_simulation_score >= c.value;
    case "cases_submitted": return counts.cases_submitted >= c.value;
    case "streak_days": return counts.streak_days >= c.value;
    case "diagnostics_completed": return counts.diagnostics_completed >= c.value;
    case "classroom_completed": return counts.classroom_completed >= c.value;
    default: return false;
  }
}

/** Awards any newly-earned achievements and notifies the student. Returns new titles. */
export async function checkAchievements(userId: string): Promise<string[]> {
  const [all, owned, counts] = await Promise.all([
    db.select("achievements"),
    db.select("student_achievements", { where: { user_id: userId } }),
    activityCounts(userId),
  ]);
  const have = new Set(owned.map((o) => o.achievement_id));
  const earned = all.filter((a) => !have.has(a.id) && criteriaMet(a.criteria, counts));
  for (const a of earned) {
    await db.insert("student_achievements", { user_id: userId, achievement_id: a.id, awarded_at: new Date().toISOString() });
    await db.insert("notifications", {
      user_id: userId, title: `Жаңа жетістік: ${a.title}`, body: a.description, link: "/profile", read_at: null,
    });
  }
  return earned.map((a) => a.title);
}

export interface MissionProgress extends MissionDef {
  progress: number;
  completed: boolean;
  claimed: boolean;
  week: string;
}

export async function missionProgress(userId: string, now = new Date()): Promise<MissionProgress[]> {
  const missions = await getMissions();
  const week = weekKey(now);
  const counts = await activityCounts(userId, startOfWeek(now));
  const claimed = await db.select("student_xp", { where: { user_id: userId, source_type: "mission" } });
  return missions.map((m) => {
    const progress = counts[m.metric];
    return {
      ...m,
      week,
      progress: Math.min(progress, m.target),
      completed: progress >= m.target,
      claimed: claimed.some((c) => c.source_id === `${m.id}:${week}`),
    };
  });
}

export async function levelInfo(userId: string) {
  const [xp, levels] = await Promise.all([totalXp(userId), getLevels()]);
  return { xp, ...levelFor(xp, levels) };
}
