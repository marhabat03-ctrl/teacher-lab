"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/auth/guards";
import { gradeAttempt, sanitizeQuestion, type ClientQuestion } from "@/lib/scoring/grade";
import { awardXp, checkAchievements } from "@/lib/scoring/progress";
import type { QuestionResult } from "@/types/db";

const GRACE_SECONDS = 10;

export interface StartResult { ok: boolean; error?: string; attemptId?: string; startedAt?: string; questions?: ClientQuestion[] }
export interface SubmitResult {
  ok: boolean;
  error?: string;
  score?: number;
  passed?: boolean;
  xp?: number;
  late?: boolean;
  results?: QuestionResult[];
  achievements?: string[];
}

export async function startAttempt(assignmentId: string): Promise<StartResult> {
  try {
    const user = await assertUser();
    const assignment = await db.findOne("assignments", { id: assignmentId, status: "published" });
    if (!assignment) return { ok: false, error: "Тапсырма табылмады." };
    // Reuse an unfinished attempt (so reloading the page does not reset a timer).
    const open = (await db.select("assignment_attempts", { where: { assignment_id: assignmentId, user_id: user.id, status: "in_progress" } }))[0];
    const attempt = open ?? (await db.insert("assignment_attempts", {
      assignment_id: assignmentId, user_id: user.id, status: "in_progress", responses: {}, results: [], score: 0, passed: false,
      xp_awarded: 0, started_at: new Date().toISOString(), submitted_at: null, teacher_feedback: null,
    }))[0];
    const questions = await db.select("assignment_questions", { where: { assignment_id: assignmentId }, order: { column: "position" } });
    return { ok: true, attemptId: attempt.id, startedAt: attempt.started_at, questions: questions.map((q) => sanitizeQuestion(q, attempt.id)) };
  } catch {
    return { ok: false, error: "Тапсырманы бастау мүмкін болмады." };
  }
}

export async function submitAttempt(attemptId: string, responses: Record<string, unknown>): Promise<SubmitResult> {
  try {
    const user = await assertUser();
    const attempt = await db.findOne("assignment_attempts", { id: attemptId, user_id: user.id });
    if (!attempt) return { ok: false, error: "Әрекет табылмады." };
    if (attempt.status === "submitted") return { ok: false, error: "Бұл әрекет бұрын жіберілген." };
    const assignment = await db.findOne("assignments", { id: attempt.assignment_id });
    if (!assignment) return { ok: false, error: "Тапсырма табылмады." };
    if (JSON.stringify(responses).length > 50_000) return { ok: false, error: "Жауап көлемі тым үлкен." };

    const questions = await db.select("assignment_questions", { where: { assignment_id: assignment.id }, order: { column: "position" } });
    const elapsed = (Date.now() - new Date(attempt.started_at).getTime()) / 1000;
    const late = !!assignment.time_limit_seconds && elapsed > assignment.time_limit_seconds + GRACE_SECONDS;

    const graded = gradeAttempt(questions, responses);
    // Late timed submissions are recorded but earn no points.
    const score = late ? 0 : graded.score;
    const passed = !late && score >= assignment.pass_threshold * 100;
    const xpTarget = passed ? Math.round((assignment.xp_reward * score) / 100) : 0;
    const xp = xpTarget ? await awardXp(user.id, xpTarget, "assignment", assignment.id, `Тапсырма: ${assignment.title}`) : 0;

    await db.update("assignment_attempts", { id: attempt.id }, {
      status: "submitted", responses, results: graded.results, score, passed, xp_awarded: xp, submitted_at: new Date().toISOString(),
    });
    const achievements = passed ? await checkAchievements(user.id) : [];
    revalidatePath(`/gamification/${assignment.id}`);
    revalidatePath("/gamification");
    revalidatePath("/dashboard");
    return { ok: true, score, passed, xp, late, results: graded.results, achievements };
  } catch {
    return { ok: false, error: "Жауаптарды жіберу кезінде қате орын алды." };
  }
}
