import { NextResponse, type NextRequest } from "next/server";
import { assertUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { handle, jsonError } from "@/lib/api";
import { classroomFeedback } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";
import { awardXp, checkAchievements } from "@/lib/scoring/progress";

export const POST = handle(async (_req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const user = await assertUser();
  if (!rateLimit(`classfin:${user.id}`, 6)) return jsonError("Тым көп сұраныс.", 429);
  const { id } = await ctx.params;
  const session = await db.findOne("classroom_sessions", { id, user_id: user.id });
  if (!session) return jsonError("Сессия табылмады.", 404);
  if (session.status === "completed") return NextResponse.json({ ok: true });
  const turns = session.transcript.filter((t) => t.role === "teacher").length;
  if (turns < 2) return jsonError("Сабақты бағалау үшін кемінде 2 нұсқаулық беріңіз.", 422);
  const scenario = await db.findOne("classroom_scenarios", { id: session.scenario_id });
  if (!scenario) return jsonError("Сценарий табылмады.", 404);

  const { data, mode } = await classroomFeedback(scenario, session.transcript, session.engagement, session.objectives, session.methods);
  const feedback = { ...data, score: Math.max(0, Math.min(100, Math.round(data.score))), mode };
  await db.update("classroom_sessions", { id }, { status: "completed", feedback, ended_at: new Date().toISOString() });
  const xp = await awardXp(user.id, Math.round(feedback.score * 0.8), "classroom", scenario.id, `Виртуалды сынып: ${scenario.title}`);
  const achievements = await checkAchievements(user.id);
  return NextResponse.json({ ok: true, xp, achievements });
});
