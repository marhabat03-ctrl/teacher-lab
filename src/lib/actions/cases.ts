"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/auth/guards";
import { analyzeCase } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";
import { awardXp, checkAchievements } from "@/lib/scoring/progress";
import { caseAnswerSchema, firstError } from "@/lib/validations";

export interface CaseFormState { error?: string; submissionId?: string; xp?: number; notice?: string }

export async function submitCase(caseId: string, _prev: CaseFormState, formData: FormData): Promise<CaseFormState> {
  const user = await assertUser();
  if (!rateLimit(`case:${user.id}`, 6)) return { error: "Тым жиі жіберілді. Бір минуттан кейін қайталаңыз." };
  const parsed = caseAnswerSchema.safeParse({ answer: formData.get("answer") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const c = await db.findOne("case_studies", { id: caseId, status: "published" });
  if (!c) return { error: "Жағдаят табылмады." };

  const { data, mode, notice } = await analyzeCase(c, parsed.data.answer);
  const scores = c.rubric.map((r) => {
    const s = data.scores.find((x) => x.criterion === r.criterion);
    return { criterion: r.criterion, max_score: r.max_score, score: Math.max(0, Math.min(r.max_score, Math.round(s?.score ?? 0))), comment: s?.comment ?? "" };
  });
  const max = scores.reduce((a, b) => a + b.max_score, 0) || 1;
  const score = Math.round((scores.reduce((a, b) => a + b.score, 0) / max) * 100);
  const [sub] = await db.insert("case_submissions", {
    case_id: caseId, user_id: user.id, answer: parsed.data.answer, score, teacher_feedback: null,
    analysis: { scores, summary: data.summary, strengths: data.strengths, improvements: data.improvements, mode },
  });
  const xp = await awardXp(user.id, Math.round(score * 0.6), "case", caseId, `Жағдаят: ${c.title}`);
  await checkAchievements(user.id);
  revalidatePath(`/case-studies/${caseId}`);
  revalidatePath("/case-studies");
  return { submissionId: sub.id, xp, notice };
}
