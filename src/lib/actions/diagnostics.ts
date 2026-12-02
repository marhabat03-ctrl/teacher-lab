"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/auth/guards";
import { scoreOpenAnswers } from "@/lib/ai";
import { scoreDiagnostic } from "@/lib/scoring/diagnostics";
import { awardXp, checkAchievements } from "@/lib/scoring/progress";

export async function submitDiagnostic(diagnosticId: string, _prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const user = await assertUser();
  const diag = await db.findOne("diagnostics", { id: diagnosticId, status: "published" });
  if (!diag) return { error: "Диагностика табылмады." };
  if (await db.findOne("diagnostic_results", { diagnostic_id: diagnosticId, user_id: user.id })) return { error: "Бұл диагностикадан бұрын өткенсіз." };

  const answers: Record<string, unknown> = {};
  for (const item of diag.items) {
    const raw = formData.get(item.id);
    if (raw === null || String(raw).trim() === "") return { error: "Барлық сұраққа жауап беріңіз." };
    answers[item.id] = item.type === "open" ? String(raw).slice(0, 3000) : Number(raw);
  }
  const openItems = diag.items.filter((i) => i.type === "open");
  const { data, mode } = await scoreOpenAnswers(openItems, answers);
  const openScores = Object.fromEntries(data.items.map((i) => [i.id, i.score]));
  const { competency_scores, total } = scoreDiagnostic(diag.items, answers, openScores);

  const [result] = await db.insert("diagnostic_results", {
    diagnostic_id: diag.id, user_id: user.id, stage: diag.stage, answers: { ...answers, _open_comments: Object.fromEntries(data.items.map((i) => [i.id, i.comment])) },
    competency_scores, total, mode: openItems.length ? mode : "auto",
  });
  await awardXp(user.id, 30, "diagnostic", diag.id, `Диагностика: ${diag.title}`);
  await checkAchievements(user.id);
  redirect(`/diagnostics?result=${result.id}`);
}
