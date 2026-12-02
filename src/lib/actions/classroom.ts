"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/auth/guards";
import { isAIConfigured } from "@/lib/env";
import { classroomSetupSchema, firstError } from "@/lib/validations";
import type { ClassroomPupil } from "@/types/db";

const INITIAL_ENGAGEMENT: Record<ClassroomPupil["profile"], number> = {
  active: 75, shy: 45, distracted: 40, fast: 65, needs_explanation: 50, instruction_difficulty: 45,
};

export async function startClassroom(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const user = await assertUser();
  const parsed = classroomSetupSchema.safeParse({
    scenarioId: formData.get("scenarioId"),
    topic: formData.get("topic"),
    objectives: String(formData.get("objectives") ?? "").split("\n").map((s) => s.trim()).filter(Boolean),
    methods: formData.getAll("methods").map(String),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const scenario = await db.findOne("classroom_scenarios", { id: parsed.data.scenarioId, status: "published" });
  if (!scenario) return { error: "Сценарий табылмады." };
  const [session] = await db.insert("classroom_sessions", {
    scenario_id: scenario.id, user_id: user.id, topic: parsed.data.topic, objectives: parsed.data.objectives, methods: parsed.data.methods,
    transcript: [{ role: "narrator", content: `Қоңырау соғылды. ${scenario.grade} оқушылары орындарына жайғасты. Сабақ тақырыбы: «${parsed.data.topic}».` }],
    engagement: Object.fromEntries(scenario.pupils.map((p) => [p.id, INITIAL_ENGAGEMENT[p.profile] ?? 55])),
    status: "active", mode: isAIConfigured() ? "ai" : "demo", feedback: null, started_at: new Date().toISOString(), ended_at: null,
  });
  redirect(`/virtual-classroom/${session.id}`);
}
