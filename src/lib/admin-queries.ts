import "server-only";
import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/auth/session";
import { managedGroupIds, managedStudentIds } from "@/lib/auth/guards";
import { COMPETENCIES } from "@/lib/constants";
import type { CompetencyKey } from "@/types/db";

export interface StudentRow {
  id: string; name: string; email: string; group: string; groupId: string | null; color: string | null;
  xp: number; lectures: number; passed: number; simulations: number; avgSim: number | null; cases: number;
  initial: number | null; final: number | null; lastActive: string | null;
}

/** Aggregated statistics for the students a staff member is authorized to see. */
export async function studentRows(user: SessionUser): Promise<StudentRow[]> {
  const ids = await managedStudentIds(user);
  if (!ids.length) return [];
  const [profiles, groups, xp, progress, attempts, sessions, evals, cases, diags] = await Promise.all([
    db.select("profiles", { where: { id: ids } }),
    db.select("groups"),
    db.select("student_xp", { where: { user_id: ids } }),
    db.select("lecture_progress", { where: { user_id: ids } }),
    db.select("assignment_attempts", { where: { user_id: ids, status: "submitted" } }),
    db.select("simulation_sessions", { where: { user_id: ids, status: "completed", is_preview: false } }),
    db.select("simulation_evaluations", { where: { user_id: ids } }),
    db.select("case_submissions", { where: { user_id: ids } }),
    db.select("diagnostic_results", { where: { user_id: ids } }),
  ]);
  return profiles.map((p) => {
    const mine = <T extends { user_id: string }>(arr: T[]) => arr.filter((x) => x.user_id === p.id);
    const ev = mine(evals);
    const dates = mine(xp).map((x) => x.created_at).sort();
    const latest = (stage: string) => mine(diags).filter((d) => d.stage === stage).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]?.total ?? null;
    return {
      id: p.id, name: p.full_name, email: p.email, groupId: p.group_id, group: groups.find((g) => g.id === p.group_id)?.name ?? "—", color: p.avatar_color,
      xp: mine(xp).reduce((s, x) => s + x.amount, 0),
      lectures: mine(progress).length,
      passed: new Set(mine(attempts).filter((a) => a.passed).map((a) => a.assignment_id)).size,
      simulations: mine(sessions).length,
      avgSim: ev.length ? Math.round(ev.reduce((s, e) => s + e.total, 0) / ev.length) : null,
      cases: mine(cases).length,
      initial: latest("initial"),
      final: latest("final") ?? latest("intermediate"),
      lastActive: dates[dates.length - 1] ?? null,
    };
  }).sort((a, b) => b.xp - a.xp);
}

/** Average competency scores per stage for a set of students. */
export async function groupCompetencies(studentIds: string[]) {
  const results = studentIds.length ? await db.select("diagnostic_results", { where: { user_id: studentIds } }) : [];
  const avg = (stage: string) => {
    const rs = results.filter((r) => r.stage === stage);
    if (!rs.length) return null;
    return Object.fromEntries(COMPETENCIES.map((c) => [c.key, Math.round(rs.reduce((s, r) => s + (r.competency_scores[c.key] ?? 0), 0) / rs.length)])) as Record<CompetencyKey, number>;
  };
  return { initial: avg("initial"), intermediate: avg("intermediate"), final: avg("final"), count: { initial: results.filter((r) => r.stage === "initial").length, intermediate: results.filter((r) => r.stage === "intermediate").length, final: results.filter((r) => r.stage === "final").length } };
}

export { managedGroupIds };
