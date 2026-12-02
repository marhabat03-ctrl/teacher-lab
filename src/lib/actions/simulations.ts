"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { assertUser, isStaff } from "@/lib/auth/guards";
import { isAIConfigured } from "@/lib/env";
import { canUseScenario } from "@/lib/simulations";

export async function startSimulation(formData: FormData) {
  const user = await assertUser();
  const scenarioId = String(formData.get("scenarioId") ?? "");
  const preview = formData.get("preview") === "1" && isStaff(user);
  const scenario = await canUseScenario(user, scenarioId, preview);
  if (!scenario) redirect("/ai-lab?error=notfound");
  const [session] = await db.insert("simulation_sessions", {
    scenario_id: scenario.id, user_id: user.id, status: "active", mode: isAIConfigured() ? "ai" : "demo", is_preview: preview,
    turn_count: 0, resolved: false, end_reason: null, started_at: new Date().toISOString(), ended_at: null,
  });
  await db.insert("simulation_messages", { session_id: session.id, role: "bot", content: scenario.initial_message });
  redirect(`/ai-lab/session/${session.id}`);
}
