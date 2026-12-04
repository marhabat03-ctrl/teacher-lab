import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertUser, canManage } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { handle, jsonError } from "@/lib/api";
import { generateQuestions } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";

export const maxDuration = 60;

const bodySchema = z.object({
  /** Lecture form: the current (possibly unsaved) text. */
  title: z.string().max(300).optional(),
  content: z.string().max(60_000).optional(),
  keyTerms: z.array(z.object({ term: z.string().max(200), definition: z.string().max(1000) })).max(60).optional(),
  /** Game editor: questions come from the game's linked lecture, or its own description. */
  assignmentId: z.string().uuid().optional(),
  count: z.number().int().min(1).max(10).default(5),
});

export const POST = handle(async (req: NextRequest) => {
  const user = await assertUser("teacher", "admin");
  if (!rateLimit(`qgen:${user.id}`, 6)) return jsonError("Тым көп сұраныс. Бір минуттан кейін қайталаңыз.", 429);
  const body = bodySchema.parse(await req.json());
  let source = { title: body.title ?? "", content: body.content ?? "", terms: body.keyTerms ?? [] };
  if (body.assignmentId) {
    const a = await db.findOne("assignments", { id: body.assignmentId });
    if (!a || !canManage(user, a.author_id)) return jsonError("Рұқсат жоқ.", 403);
    const lecture = a.lecture_id ? await db.findOne("lectures", { id: a.lecture_id }) : null;
    source = lecture
      ? { title: lecture.title, content: lecture.content, terms: lecture.key_terms }
      : { title: a.title, content: [a.description, a.instructions].filter(Boolean).join("\n\n"), terms: [] };
  }
  if (source.content.trim().length < 200 && source.terms.length < 3) {
    return jsonError(body.assignmentId ? "Сұрақ құрастыру үшін ойынды лекцияға байланыстырыңыз (тапсырма баптауларында «Лекция» өрісі)." : "Алдымен лекция мазмұнын жазыңыз (кемінде бір-екі абзац) немесе негізгі терминдерді қосыңыз.");
  }
  const { data, mode, notice } = await generateQuestions(source, body.count);
  if (!data.questions.length) {
    return jsonError(mode === "demo"
      ? "AI кілті қосылмағандықтан сұрақтар «Негізгі терминдер» бойынша құрастырылады: кемінде 3 термин мен анықтамасын қосыңыз. Лекция мәтінінен толық сұрақ құрастыру үшін AI кілтін қосыңыз."
      : "AI сұрақ құрастыра алмады. Қайталап көріңіз.");
  }
  return NextResponse.json({ questions: data.questions, mode, notice });
});
