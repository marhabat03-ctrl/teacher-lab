import "server-only";
import { isAIConfigured } from "@/lib/env";
import type {
  CaseStudy, ClassroomScenario, ClassroomTurn, DiagnosticItem, EvaluationCriterion, KeyTerm, SimulationBot,
  SimulationMessage, SimulationScenario,
} from "@/types/db";
import { AIUnavailableError, structuredCall, textCall } from "./provider";
import * as P from "./prompts";
import {
  caseAnalysisSchema, classroomFeedbackSchema, classroomReactionSchema, openScoresSchema, simEvaluationSchema, simReplySchema,
} from "./schemas";
import { demoSimulationReply } from "./demo/simulation";
import { demoEvaluateSimulation } from "./demo/evaluate";
import { demoAnalyzeCase, demoAssistantReply, demoClassroomFeedback, demoClassroomReaction, demoScoreOpen } from "./demo/others";

/**
 * AI service facade. With an AI key set (Claude, Gemini, Groq or OpenRouter), calls it server-side; otherwise
 * (or if the API call fails) uses the clearly-labelled rule-based demo engine.
 * Every result carries `mode` so the UI can label it honestly.
 */
export type Mode = "ai" | "demo";
export interface WithMode<T> { data: T; mode: Mode; notice?: string }

async function run<T>(ai: () => Promise<T>, demo: () => T): Promise<WithMode<T>> {
  if (!isAIConfigured()) return { data: demo(), mode: "demo" };
  try {
    return { data: await ai(), mode: "ai" };
  } catch (err) {
    const msg = err instanceof AIUnavailableError ? err.message : "AI қызметі қолжетімсіз.";
    return { data: demo(), mode: "demo", notice: `${msg} Уақытша демо-режим қолданылды.` };
  }
}

type Hist = Pick<SimulationMessage, "role" | "content">[];
const toMsgs = (h: Hist) => h.map((m) => ({ role: m.role === "user" ? ("user" as const) : ("assistant" as const), content: m.content }));

export function simulationReply(bot: SimulationBot, scenario: SimulationScenario, history: Hist) {
  const turn = history.filter((m) => m.role === "user").length;
  return run(
    () => structuredCall({ system: P.simulationSystemPrompt(bot, scenario, turn), messages: toMsgs(history), schema: simReplySchema, effort: "low", maxTokens: 4000 }),
    () => demoSimulationReply(bot.kind, scenario, history),
  );
}

export function evaluateSimulation(bot: SimulationBot, scenario: SimulationScenario, criteria: EvaluationCriterion[], history: Hist, resolved: boolean) {
  return run(
    () => structuredCall({
      system: P.evaluationSystemPrompt(scenario, criteria),
      messages: [{ role: "user", content: `Транскрипт:\n${P.transcriptText(history, bot.name)}\n\nЖағдай шешілді ме (кейіпкердің бағасы бойынша): ${resolved ? "иә" : "жоқ"}.` }],
      schema: simEvaluationSchema, effort: "medium", maxTokens: 12000,
    }),
    () => demoEvaluateSimulation(criteria, history, resolved),
  );
}

export function assistantReply(messages: { role: "user" | "assistant"; content: string }[], glossary: KeyTerm[]) {
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  return run(
    () => textCall({ system: P.ASSISTANT_SYSTEM, messages, effort: "medium", maxTokens: 8000 }),
    () => demoAssistantReply(lastUser, glossary),
  );
}

export function analyzeCase(c: CaseStudy, answer: string) {
  return run(
    () => structuredCall({ system: P.caseAnalysisPrompt(c), messages: [{ role: "user", content: `Студенттің жауабы:\n${answer}` }], schema: caseAnalysisSchema, effort: "medium" }),
    () => demoAnalyzeCase(c, answer),
  );
}

export function classroomReaction(s: ClassroomScenario, topic: string, objectives: string[], methods: string[], transcript: ClassroomTurn[], engagement: Record<string, number>, instruction: string) {
  const turn = transcript.filter((t) => t.role === "teacher").length;
  return run(
    () => structuredCall({
      system: P.classroomSystemPrompt(s, topic, objectives, methods),
      messages: [{ role: "user", content: `Сабақ барысы:\n${P.classroomTranscript(transcript, s) || "(басталды)"}\n\nАғымдағы белсенділік: ${JSON.stringify(engagement)}\n\nМұғалімнің жаңа нұсқаулығы: ${instruction}` }],
      schema: classroomReactionSchema, effort: "low",
    }),
    () => demoClassroomReaction(s, engagement, instruction, turn, topic),
  );
}

export function classroomFeedback(s: ClassroomScenario, transcript: ClassroomTurn[], engagement: Record<string, number>, objectives: string[], methods: string[]) {
  return run(
    () => structuredCall({
      system: P.classroomFeedbackPrompt(objectives, methods),
      messages: [{ role: "user", content: `Оқушылар: ${s.pupils.map((p) => `${p.name} (${p.profile})`).join(", ")}\nСоңғы белсенділік: ${JSON.stringify(engagement)}\n\nСабақ барысы:\n${P.classroomTranscript(transcript, s)}` }],
      schema: classroomFeedbackSchema, effort: "medium",
    }),
    () => demoClassroomFeedback(s, transcript, engagement, objectives, methods),
  );
}

export function scoreOpenAnswers(items: DiagnosticItem[], answers: Record<string, unknown>) {
  if (!items.length) return Promise.resolve({ data: { items: [] }, mode: "demo" as Mode });
  return run(
    () => structuredCall({
      system: P.diagnosticOpenPrompt(items),
      messages: [{ role: "user", content: items.map((i) => `id=${i.id}\nЖауап: ${String(answers[i.id] ?? "") || "(жауап жоқ)"}`).join("\n\n") }],
      schema: openScoresSchema, effort: "low",
    }),
    () => demoScoreOpen(items, answers),
  );
}
