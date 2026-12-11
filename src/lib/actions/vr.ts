"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/auth/guards";
import { rateLimit } from "@/lib/rate-limit";
import { awardXp, checkAchievements } from "@/lib/scoring/progress";
import { sid } from "@/data/seed/ids";
import { VR_CRITERIA, VR_SCENARIO_ID, VR_STEPS, VR_STUDENT_NAME, scoreVrRun } from "@/lib/vr/scenario";

export interface VrSaveResult { ok: boolean; error?: string; total?: number; xp?: number; sessionId?: string }

/**
 * The VR scenario lives in simulation_scenarios as an *archived* row: it is not listed
 * among the chat scenarios of AI Situation Lab, but VR runs are stored as ordinary
 * simulation sessions, so they appear in «Менің симуляцияларым», reports and profile.
 */
async function ensureScenario() {
  const existing = await db.findOne("simulation_scenarios", { id: VR_SCENARIO_ID });
  if (existing) return existing;
  const now = new Date().toISOString();
  const [row] = await db.insert("simulation_scenarios", {
    id: VR_SCENARIO_ID, bot_id: sid("bot:student"),
    title: "VR мектеп: Қол көтерген оқушы",
    description: "Виртуалды 3D сыныпта оқушы қолын көтеріп, көбейту есебі бойынша көмек сұрайды. Мұғалім оқушыға жақындап, жауап нұсқаларының бірін таңдайды.",
    category: "VR симуляция", persona: `Оқушы · ${VR_STUDENT_NAME}`, persona_traits: "Ұялшақ, бірақ білуге құштар 2-сынып оқушысы.",
    difficulty: "easy", initial_message: VR_STEPS[0].line, rules: "Жауап нұсқалары арқылы өтетін VR жағдаят.", max_turns: VR_STEPS.length,
    criteria: VR_CRITERIA.map((c) => ({ key: c.key, label: c.label, description: c.description })),
    learning_outcomes: ["Оқушы сұрағына қолдаумен жауап беру", "Дайын жауаптың орнына ойлауға бағыттау", "Нақты кері байланыс беру"],
    feedback_instructions: "", status: "archived", author_id: null, created_at: now, updated_at: now,
  });
  return row;
}

const schema = z.object({ choices: z.array(z.string().max(10)).length(VR_STEPS.length) });

export async function saveVrResult(input: { choices: string[] }): Promise<VrSaveResult> {
  const user = await assertUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Нәтиже дұрыс емес." };
  const run = scoreVrRun(parsed.data.choices);
  if (!run) return { ok: false, error: "Нәтиже дұрыс емес." };
  if (!rateLimit(`vr:${user.id}`, 20, 60 * 60_000)) return { ok: false, error: "Тым жиі сақталды. Кейінірек қайталаңыз." };

  await ensureScenario();
  const now = new Date().toISOString();
  const [session] = await db.insert("simulation_sessions", {
    scenario_id: VR_SCENARIO_ID, user_id: user.id, status: "completed", mode: "demo", is_preview: false,
    turn_count: VR_STEPS.length, resolved: run.total >= 60, end_reason: "resolved", started_at: now, ended_at: now,
  });
  const messages = run.picked.flatMap(({ step, choice }) => [
    { session_id: session.id, role: "bot" as const, content: step.line },
    { session_id: session.id, role: "user" as const, content: choice.text },
    { session_id: session.id, role: "bot" as const, content: choice.reaction },
  ]);
  for (const m of messages) await db.insert("simulation_messages", m);

  const good = run.picked.filter((p) => p.choice.quality === "good");
  const weak = run.picked.filter((p) => p.choice.quality !== "good");
  await db.insert("simulation_evaluations", {
    session_id: session.id, user_id: user.id, scores: run.scores, total: run.total, mode: "demo",
    summary: run.total >= 80
      ? `Сіз ${VR_STUDENT_NAME}ның сұрағын қолдап, оны жауапқа өз бетінше жеткіздіңіз. Бұл — сатылай қолдаудың жақсы үлгісі.`
      : run.total >= 50
        ? `Сіз оқушыға көмектестіңіз, бірақ кей жерде дайын жауап беріп, оның өз бетінше ойлану мүмкіндігін шектедіңіз.`
        : `Оқушының сұрағы толық қолдау таппады. Сұрақ қойған оқушыны мадақтап, ойлауға бағыттайтын тәсілдерді қолданып көріңіз.`,
    strengths: good.length ? good.map((p) => p.choice.feedback) : ["Сіз оқушыға жақындап, оның сұрағын тыңдадыңыз."],
    mistakes: weak.map((p) => p.choice.feedback),
    alternatives: weak.map((p) => ({ original: p.choice.text, improved: p.best.text })),
    recommendations: [
      "Оқушы қателессе, алдымен оның ойлау жолын сұраңыз: «Қалай шығардың?»",
      "Көрнекі модельдерді (заттар, суреттер, сызба) қолданыңыз.",
      "Мақтауды нақты әрекетке байланыстырыңыз: «Топтарға бөліп санағаның өте дұрыс».",
    ],
  });

  const xp = await awardXp(user.id, Math.round(run.total * 0.5), "simulation", VR_SCENARIO_ID, "VR мектеп: Қол көтерген оқушы");
  if (xp) await checkAchievements(user.id).catch(() => undefined);
  revalidatePath("/ai-lab");
  return { ok: true, total: run.total, xp, sessionId: session.id };
}
