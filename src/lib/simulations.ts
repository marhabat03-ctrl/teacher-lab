import "server-only";
import { db } from "@/lib/db";
import { canManage, managedStudentIds } from "@/lib/auth/guards";
import type { SessionUser } from "@/lib/auth/session";
import { DEFAULT_SIM_CRITERIA } from "@/lib/constants";
import { evaluateSimulation } from "@/lib/ai";
import { awardXp, checkAchievements } from "@/lib/scoring/progress";
import type { SimulationSession } from "@/types/db";


/** Loads a session the user may access (owner, or staff for students they manage / previews). */
export async function loadSession(user: SessionUser, sessionId: string) {
  const session = await db.findOne("simulation_sessions", { id: sessionId });
  if (!session) return null;
  if (session.user_id !== user.id) {
    // Staff may review only sessions of students in their own groups.
    if (user.role === "student" || !(await managedStudentIds(user)).includes(session.user_id)) return null;
  }
  const scenario = await db.findOne("simulation_scenarios", { id: session.scenario_id });
  const bot = scenario ? await db.findOne("simulation_bots", { id: scenario.bot_id }) : null;
  if (!scenario || !bot) return null;
  return { session, scenario, bot };
}

export async function canUseScenario(user: SessionUser, scenarioId: string, preview: boolean) {
  const scenario = await db.findOne("simulation_scenarios", { id: scenarioId });
  if (!scenario) return null;
  if (scenario.status === "published") return scenario;
  if (preview && canManage(user, scenario.author_id)) return scenario;
  return null;
}

/** Ends a session and stores a structured evaluation of the WHOLE conversation. */
export async function finishSession(session: SimulationSession, endReason: SimulationSession["end_reason"]) {
  const scenario = await db.findOne("simulation_scenarios", { id: session.scenario_id });
  const bot = scenario ? await db.findOne("simulation_bots", { id: scenario.bot_id }) : null;
  if (!scenario || !bot) throw new Error("Scenario missing");
  const existing = await db.findOne("simulation_evaluations", { session_id: session.id });
  if (existing) return { evaluation: existing, xp: 0, achievements: [] as string[] };

  const messages = await db.select("simulation_messages", { where: { session_id: session.id }, order: { column: "created_at" } });
  const criteria = scenario.criteria?.length ? scenario.criteria : DEFAULT_SIM_CRITERIA;
  const { data, mode } = await evaluateSimulation(bot, scenario, criteria, messages, session.resolved);

  const scores: Record<string, number> = {};
  criteria.forEach((c) => {
    const s = data.scores.find((x) => x.key === c.key)?.score ?? 1;
    scores[c.key] = Math.max(1, Math.min(5, Math.round(s)));
  });
  const total = Math.round((Object.values(scores).reduce((a, b) => a + b, 0) / (criteria.length * 5)) * 100);
  const justifications = data.scores.map((s) => `${criteria.find((c) => c.key === s.key)?.label ?? s.key}: ${s.justification}`);

  const [evaluation] = await db.insert("simulation_evaluations", {
    session_id: session.id, user_id: session.user_id, scores, total,
    summary: [data.summary, ...justifications].join("\n"),
    strengths: data.strengths, mistakes: data.mistakes, alternatives: data.alternatives, recommendations: data.recommendations, mode,
  });
  await db.update("simulation_sessions", { id: session.id }, { status: "completed", end_reason: endReason, ended_at: new Date().toISOString() });

  let xp = 0;
  let achievements: string[] = [];
  const userMsgs = messages.filter((m) => m.role === "user").length;
  if (!session.is_preview && userMsgs >= 2) {
    // XP per scenario is idempotent: repeating a scenario only adds the improvement.
    xp = await awardXp(session.user_id, Math.round(total * 0.8), "simulation", scenario.id, `Симуляция: ${scenario.title}`);
    achievements = await checkAchievements(session.user_id);
  }
  return { evaluation, xp, achievements };
}
