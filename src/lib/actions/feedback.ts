"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/auth/guards";
import { rateLimit } from "@/lib/rate-limit";
import { firstError } from "@/lib/validations";
import { ROLE_LABELS } from "@/lib/constants";
import { ADMIN_SIGNATURE, FEEDBACK_CATEGORIES, feedbackLink, parseFeedbackLink } from "@/lib/feedback";

export interface FeedbackState { error?: string; ok?: string }

const sendSchema = z.object({
  category: z.enum(FEEDBACK_CATEGORIES, { message: "Хабарлама түрін таңдаңыз." }),
  message: z.string().trim().min(10, "Хабарлама тым қысқа (кемінде 10 таңба).").max(2000, "Хабарлама 2000 таңбадан аспауы керек."),
  anonymous: z.boolean(),
});

export async function sendFeedback(_p: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const user = await assertUser();
  const parsed = sendSchema.safeParse({ category: formData.get("category"), message: formData.get("message"), anonymous: formData.get("anonymous") === "on" });
  if (!parsed.success) return { error: firstError(parsed.error) };
  if (!rateLimit(`feedback:${user.id}`, 5, 60 * 60_000)) return { error: "Бір сағатта 5 хабарламадан артық жіберуге болмайды. Кейінірек жазыңыз." };
  const admins = (await db.select("user_roles", { where: { role: "admin" } })).map((r) => r.user_id).filter((id) => id !== user.id);
  if (!admins.length) return { error: "Қазір хабарламаны қабылдайтын әкімші жоқ. Кейінірек қайталаңыз." };
  const { category, message, anonymous } = parsed.data;
  const who = anonymous ? "Аноним" : `${user.fullName} (${ROLE_LABELS[user.role]})`;
  await db.insert("notifications", admins.map((id) => ({
    user_id: id, title: `${category} · ${who}`, body: message, link: feedbackLink(anonymous ? null : user.id), read_at: null,
  })));
  return { ok: anonymous ? "Хабарламаңыз жіберілді. Рахмет! (Аноним хабарламаға жауап келмейді.)" : "Хабарламаңыз жіберілді. Рахмет! Жауап келсе, хабарламалар қоңырауында көрінеді." };
}

export async function replyFeedback(_p: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const admin = await assertUser("admin");
  const id = String(formData.get("id") ?? "");
  const reply = z.string().trim().min(2, "Жауап бос.").max(2000).safeParse(formData.get("reply"));
  if (!reply.success) return { error: firstError(reply.error) };
  const n = await db.findOne("notifications", { id, user_id: admin.id });
  const meta = parseFeedbackLink(n?.link ?? null);
  if (!n || !meta.isFeedback) return { error: "Хабарлама табылмады." };
  if (!meta.from) return { error: "Аноним хабарламаға жауап беруге болмайды." };
  const quote = n.body.length > 160 ? `${n.body.slice(0, 157)}…` : n.body;
  await db.insert("notifications", {
    user_id: meta.from, title: `${ADMIN_SIGNATURE} жауап берді`,
    body: `${reply.data}\n\nСіздің хабарламаңыз: «${quote}»`, link: "/feedback", read_at: null,
  });
  await db.update("notifications", { id }, { link: `${n.link}&replied=1`, read_at: n.read_at ?? new Date().toISOString() });
  revalidatePath("/admin/feedback");
  return { ok: "Жауап жіберілді." };
}

export async function markFeedbackRead(formData: FormData) {
  const admin = await assertUser("admin");
  const id = String(formData.get("id") ?? "");
  const n = await db.findOne("notifications", { id, user_id: admin.id });
  if (n && parseFeedbackLink(n.link).isFeedback) await db.update("notifications", { id }, { read_at: n.read_at ? null : new Date().toISOString() });
  revalidatePath("/admin/feedback");
}
