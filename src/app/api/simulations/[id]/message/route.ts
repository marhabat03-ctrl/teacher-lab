import { NextResponse, type NextRequest } from "next/server";
import { assertUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { handle, jsonError } from "@/lib/api";
import { simulationReply } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";
import { loadSession } from "@/lib/simulations";
import { chatMessageSchema } from "@/lib/validations";

export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const user = await assertUser();
  if (!rateLimit(`sim:${user.id}`, 20)) return jsonError("Тым көп сұраныс. Бір минуттан кейін қайталаңыз.", 429);
  const { id } = await ctx.params;
  const loaded = await loadSession(user, id);
  if (!loaded || loaded.session.user_id !== user.id) return jsonError("Сессия табылмады.", 404);
  const { session, scenario, bot } = loaded;
  if (session.status !== "active") return jsonError("Симуляция аяқталған.", 409);
  if (session.turn_count >= scenario.max_turns) return jsonError("Хабарламалардың ең көп саны жетті. Симуляцияны аяқтаңыз.", 409);

  const { content } = chatMessageSchema.parse(await req.json());
  const [userMsg] = await db.insert("simulation_messages", { session_id: id, role: "user", content });
  const history = await db.select("simulation_messages", { where: { session_id: id }, order: { column: "created_at" } });

  const { data, mode, notice } = await simulationReply(bot, scenario, history);
  const reply = data.reply.trim().slice(0, 2000) || "...";
  const [botMsg] = await db.insert("simulation_messages", { session_id: id, role: "bot", content: reply, created_at: new Date(Date.now() + 1).toISOString() });
  const turnCount = session.turn_count + 1;
  const resolved = session.resolved || data.resolved;
  await db.update("simulation_sessions", { id }, { turn_count: turnCount, resolved, mode: mode === "ai" ? "ai" : session.mode });

  return NextResponse.json({
    userMessage: userMsg, botMessage: botMsg, mood: data.mood, resolved, mode, notice,
    turnCount, maxTurns: scenario.max_turns, limitReached: turnCount >= scenario.max_turns,
  });
});
