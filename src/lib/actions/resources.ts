"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/auth/guards";

export async function toggleFavorite(formData: FormData) {
  const user = await assertUser();
  const resourceId = String(formData.get("resourceId") ?? "");
  const resource = await db.findOne("methodology_resources", { id: resourceId, status: "published" });
  if (!resource) return;
  const existing = await db.findOne("resource_favorites", { user_id: user.id, resource_id: resourceId });
  if (existing) await db.remove("resource_favorites", { id: existing.id });
  else await db.insert("resource_favorites", { user_id: user.id, resource_id: resourceId });
  revalidatePath("/methodology");
}
