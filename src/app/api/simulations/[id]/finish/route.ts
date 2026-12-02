import { NextResponse, type NextRequest } from "next/server";
import { assertUser } from "@/lib/auth/guards";
import { handle, jsonError } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { finishSession, loadSession } from "@/lib/simulations";

export const POST = handle(async (_req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const user = await assertUser();
  if (!rateLimit(`simfin:${user.id}`, 10)) return jsonError("Тым көп сұраныс. Біраз күтіңіз.", 429);
  const { id } = await ctx.params;
  const loaded = await loadSession(user, id);
  if (!loaded || loaded.session.user_id !== user.id) return jsonError("Сессия табылмады.", 404);
  const { session, scenario } = loaded;
  const reason = session.resolved ? "resolved" : session.turn_count >= scenario.max_turns ? "max_turns" : "user_ended";
  const result = await finishSession(session, reason);
  return NextResponse.json({ ok: true, xp: result.xp, achievements: result.achievements });
});
