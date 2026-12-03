"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/auth/guards";
import { gradeAttempt, gradeQuestion, isPairCorrect, sanitizeQuestion, type ClientQuestion } from "@/lib/scoring/grade";
import { awardXp, checkAchievements } from "@/lib/scoring/progress";
import type { AssignmentAttempt, QuestionResult } from "@/types/db";

const GRACE_SECONDS = 10;

/** Already checked game answers of a resumed attempt (question id → picked option and verdict). */
export type StepProgress = Record<string, { choice: number; correct: boolean; solution?: string }>;
export interface StartResult { ok: boolean; error?: string; attemptId?: string; startedAt?: string; questions?: ClientQuestion[]; progress?: StepProgress }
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
    let open: AssignmentAttempt | undefined = (await db.select("assignment_attempts", { where: { assignment_id: assignmentId, user_id: user.id, status: "in_progress" } }))[0];
    const questions = await db.select("assignment_questions", { where: { assignment_id: assignmentId }, order: { column: "position" } });
    // An unfinished attempt whose time is over can no longer accept answers: close it (late, no points) and start fresh.
    if (open && assignment.time_limit_seconds && (Date.now() - new Date(open.started_at).getTime()) / 1000 > assignment.time_limit_seconds + GRACE_SECONDS) {
      const graded = gradeAttempt(questions, open.responses);
      await db.update("assignment_attempts", { id: open.id }, { status: "submitted", results: graded.results, score: 0, passed: false, xp_awarded: 0, submitted_at: new Date().toISOString() });
      open = undefined;
    }
    const attempt = open ?? (await db.insert("assignment_attempts", {
      assignment_id: assignmentId, user_id: user.id, status: "in_progress", responses: {}, results: [], score: 0, passed: false,
      xp_awarded: 0, started_at: new Date().toISOString(), submitted_at: null, teacher_feedback: null,
    }))[0];
    // Game answers checked before a reload are locked: send them back so the game resumes where it stopped.
    const progress: StepProgress = {};
    for (const q of questions) {
      const response = attempt.responses?.[q.id];
      if (typeof response !== "number" || (q.type !== "single_choice" && q.type !== "scenario_choice")) continue;
      const r = gradeQuestion(q, response);
      progress[q.id] = { choice: response, correct: r.correct, solution: r.solution };
    }
    return { ok: true, attemptId: attempt.id, startedAt: attempt.started_at, questions: questions.map((q) => sanitizeQuestion(q, attempt.id)), progress };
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

    // Answers already checked step-by-step (games) are locked server-side and cannot be changed.
    const graded = gradeAttempt(questions, { ...responses, ...attempt.responses });
    // Late timed submissions are recorded but earn no points.
    const score = late ? 0 : graded.score;
    const passed = !late && score >= assignment.pass_threshold * 100;
    const xpTarget = passed ? Math.round((assignment.xp_reward * score) / 100) : 0;
    const xp = xpTarget ? await awardXp(user.id, xpTarget, "assignment", assignment.id, `Тапсырма: ${assignment.title}`) : 0;

    await db.update("assignment_attempts", { id: attempt.id }, {
      status: "submitted", responses: { ...responses, ...attempt.responses }, results: graded.results, score, passed, xp_awarded: xp, submitted_at: new Date().toISOString(),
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

export interface StepResult { ok: boolean; error?: string; correct?: boolean; feedback?: string; solution?: string; choice?: unknown; already?: boolean }

async function openAttempt(attemptId: string) {
  const user = await assertUser();
  const attempt = await db.findOne("assignment_attempts", { id: attemptId, user_id: user.id });
  if (!attempt || attempt.status !== "in_progress") return null;
  const assignment = await db.findOne("assignments", { id: attempt.assignment_id });
  if (!assignment) return null;
  if (assignment.time_limit_seconds && (Date.now() - new Date(attempt.started_at).getTime()) / 1000 > assignment.time_limit_seconds + GRACE_SECONDS) return null;
  return attempt;
}

/** Game step: checks one answer immediately and locks it (used by «Арқан тартыс» and «Асық ату»). */
export async function checkStep(attemptId: string, questionId: string, response: unknown): Promise<StepResult> {
  try {
    const attempt = await openAttempt(attemptId);
    if (!attempt) return { ok: false, error: "Әрекет аяқталған немесе табылмады." };
    const q = await db.findOne("assignment_questions", { id: questionId, assignment_id: attempt.assignment_id });
    if (!q) return { ok: false, error: "Сұрақ табылмады." };
    // Answer is locked: repeat the stored verdict (e.g. double tap or a page reload) instead of failing.
    if (questionId in attempt.responses) {
      const prev = attempt.responses[questionId];
      const r = gradeQuestion(q, prev);
      return { ok: true, already: true, choice: prev, correct: r.correct, feedback: r.feedback, solution: r.solution };
    }
    const r = gradeQuestion(q, response);
    await db.update("assignment_attempts", { id: attempt.id }, { responses: { ...attempt.responses, [questionId]: response } });
    return { ok: true, correct: r.correct, feedback: r.feedback, solution: r.solution };
  } catch {
    return { ok: false, error: "Жауапты тексеру мүмкін болмады." };
  }
}

/** Memory game step: checks a flipped pair; progress and mistakes are tracked on the server. */
export async function checkPair(attemptId: string, questionId: string, leftIndex: number, rightId: string): Promise<StepResult & { matched?: number }> {
  try {
    const attempt = await openAttempt(attemptId);
    if (!attempt) return { ok: false, error: "Әрекет аяқталған немесе табылмады." };
    const q = await db.findOne("assignment_questions", { id: questionId, assignment_id: attempt.assignment_id });
    if (!q || q.type !== "matching") return { ok: false, error: "Сұрақ табылмады." };
    const left = (q.payload.left as string[]) ?? [];
    if (!Number.isInteger(leftIndex) || leftIndex < 0 || leftIndex >= left.length) return { ok: false, error: "Қате карта." };
    const state = (attempt.responses[questionId] as { matched: string[]; mistakes: number } | undefined) ?? { matched: left.map(() => ""), mistakes: 0 };
    if (state.matched[leftIndex] || state.matched.includes(rightId)) return { ok: false, error: "Бұл карта ашылған." };
    const correct = isPairCorrect(q, leftIndex, rightId);
    const next = correct
      ? { ...state, matched: state.matched.map((m, i) => (i === leftIndex ? rightId : m)) }
      : { ...state, mistakes: state.mistakes + 1 };
    await db.update("assignment_attempts", { id: attempt.id }, { responses: { ...attempt.responses, [questionId]: next } });
    return { ok: true, correct, matched: next.matched.filter(Boolean).length };
  } catch {
    return { ok: false, error: "Тексеру мүмкін болмады." };
  }
}
