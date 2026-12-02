"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/auth/guards";
import { awardXp, checkAchievements } from "@/lib/scoring/progress";

export interface SelfCheckResult {
  ok: boolean;
  message: string;
  results?: boolean[];
  xp?: number;
  achievements?: string[];
}

/** Completes a lecture only when every self-check question is answered correctly. */
export async function completeLecture(lectureId: string, answers: number[]): Promise<SelfCheckResult> {
  const user = await assertUser();
  const lecture = await db.findOne("lectures", { id: lectureId, status: "published" });
  if (!lecture) return { ok: false, message: "Лекция табылмады." };
  const already = await db.findOne("lecture_progress", { user_id: user.id, lecture_id: lectureId });
  if (already) return { ok: true, message: "Бұл лекция бұрын аяқталған." };

  const results = lecture.self_check.map((q, i) => answers[i] === q.correct);
  if (!results.every(Boolean)) {
    return { ok: false, results, message: "Кейбір жауаптар қате. Лекцияның тиісті бөлімін қайта оқып, тағы байқап көріңіз." };
  }
  await db.insert("lecture_progress", { user_id: user.id, lecture_id: lectureId, completed_at: new Date().toISOString() });
  const xp = await awardXp(user.id, lecture.xp_reward, "lecture", lecture.id, `Лекция: ${lecture.title}`);
  const achievements = await checkAchievements(user.id);
  revalidatePath(`/lectures/${lectureId}`);
  revalidatePath("/lectures");
  revalidatePath("/dashboard");
  return { ok: true, results, xp, achievements, message: "Жарайсыз! Лекция аяқталды." };
}
