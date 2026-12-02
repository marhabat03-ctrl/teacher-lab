"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/auth/guards";
import { firstError, profileSchema } from "@/lib/validations";

export async function updateProfile(_prev: { error?: string; ok?: boolean }, formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const user = await assertUser();
  const parsed = profileSchema.safeParse({ fullName: formData.get("fullName"), bio: formData.get("bio") ?? "" });
  if (!parsed.success) return { error: firstError(parsed.error) };
  await db.update("profiles", { id: user.id }, { full_name: parsed.data.fullName, bio: parsed.data.bio || null });
  revalidatePath("/", "layout");
  return { ok: true };
}
