import { NextResponse, type NextRequest } from "next/server";
import { assertUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { handle, jsonError } from "@/lib/api";
import { assistantReply } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";
import { assistantSchema } from "@/lib/validations";

export const POST = handle(async (req: NextRequest) => {
  const user = await assertUser();
  if (!rateLimit(`assistant:${user.id}`, 15)) return jsonError("Тым көп сұраныс. Бір минуттан кейін қайталаңыз.", 429);
  const { messages } = assistantSchema.parse(await req.json());
  if (messages[messages.length - 1].role !== "user") return jsonError("Соңғы хабарлама пайдаланушыдан болуы керек.");
  const lectures = await db.select("lectures", { where: { status: "published" } });
  const glossary = lectures.flatMap((l) => l.key_terms);
  const { data, mode, notice } = await assistantReply(messages, glossary);
  return NextResponse.json({ reply: data, mode, notice });
});
