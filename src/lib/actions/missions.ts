"use server";

import { revalidatePath } from "next/cache";
import { assertUser } from "@/lib/auth/guards";
import { awardXp, checkAchievements, missionProgress } from "@/lib/scoring/progress";

export async function claimMission(formData: FormData) {
  const user = await assertUser("student", "teacher", "admin");
  const id = String(formData.get("missionId") ?? "");
  const missions = await missionProgress(user.id);
  const m = missions.find((x) => x.id === id);
  // Server-side verification: the mission must be completed this week and not yet claimed.
  if (!m || !m.completed || m.claimed) return;
  await awardXp(user.id, m.xp, "mission", `${m.id}:${m.week}`, `Апталық миссия: ${m.title}`);
  await checkAchievements(user.id);
  revalidatePath("/dashboard");
  revalidatePath("/gamification");
}
