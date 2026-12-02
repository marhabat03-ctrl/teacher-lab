"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/auth/guards";

export async function markAllNotificationsRead() {
  const user = await assertUser();
  await db.update("notifications", { user_id: user.id, read_at: null }, { read_at: new Date().toISOString() });
  revalidatePath("/", "layout");
}
