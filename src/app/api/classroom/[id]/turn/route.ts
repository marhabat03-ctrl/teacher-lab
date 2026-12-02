import { NextResponse, type NextRequest } from "next/server";
import { assertUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { handle, jsonError } from "@/lib/api";
import { classroomReaction } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";
import { classroomTurnSchema } from "@/lib/validations";
import type { ClassroomTurn } from "@/types/db";

export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const user = await assertUser();
  if (!rateLimit(`class:${user.id}`, 20)) return jsonError("Тым көп сұраныс. Біраз күтіңіз.", 429);
  const { id } = await ctx.params;
  const session = await db.findOne("classroom_sessions", { id, user_id: user.id });
  if (!session) return jsonError("Сессия табылмады.", 404);
  if (session.status !== "active") return jsonError("Сабақ аяқталған.", 409);
  const scenario = await db.findOne("classroom_scenarios", { id: session.scenario_id });
  if (!scenario) return jsonError("Сценарий табылмады.", 404);
  const turns = session.transcript.filter((t) => t.role === "teacher").length;
  if (turns >= scenario.max_turns) return jsonError("Нұсқаулықтар саны шегіне жетті. Сабақты аяқтаңыз.", 409);

  const { content } = classroomTurnSchema.parse(await req.json());
  const { data, mode, notice } = await classroomReaction(scenario, session.topic, session.objectives, session.methods, session.transcript, session.engagement, content);

  const validIds = new Set(scenario.pupils.map((p) => p.id));
  const reactions = data.reactions.filter((r) => validIds.has(r.pupil_id)).slice(0, 6);
  const engagement = { ...session.engagement };
  reactions.forEach((r) => (engagement[r.pupil_id] = Math.max(0, Math.min(100, Math.round(r.engagement)))));
  const added: ClassroomTurn[] = [
    { role: "teacher", content },
    ...reactions.map((r) => ({ role: "pupil" as const, pupil_id: r.pupil_id, content: r.content.slice(0, 500) })),
    ...(data.narrator ? [{ role: "narrator" as const, content: data.narrator.slice(0, 300) }] : []),
  ];
  const transcript = [...session.transcript, ...added];
  await db.update("classroom_sessions", { id }, { transcript, engagement, mode: mode === "ai" ? "ai" : session.mode });
  return NextResponse.json({ added, engagement, mode, notice, turns: turns + 1, maxTurns: scenario.max_turns });
});
