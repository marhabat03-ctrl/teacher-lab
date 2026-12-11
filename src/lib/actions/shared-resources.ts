"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertUser, canManage } from "@/lib/auth/guards";
import { claimUpload, deleteFile, readUploadRefs, UploadError } from "@/lib/storage";
import { RESOURCE_CATEGORIES } from "@/lib/constants";

export interface ShareState { error?: string }

const schema = z.object({
  title: z.string().trim().min(3, "Атауы кемінде 3 таңбадан тұруы керек.").max(200, "Атауы тым ұзын."),
  category: z.enum(RESOURCE_CATEGORIES as unknown as [string, ...string[]], { message: "Санатты таңдаңыз." }),
  description: z.string().trim().min(10, "Қысқаша сипаттама кемінде 10 таңба болсын.").max(600, "Сипаттама 600 таңбадан аспауы керек."),
  content: z.string().max(40_000, "Мәтін тым ұзын."),
  grade_level: z.string().trim().max(60),
  tags: z.string().max(300),
});

/** «Материал қосу»: a teacher shares a resource with every user of the methodological library. */
export async function shareResource(_p: ShareState, formData: FormData): Promise<ShareState> {
  const user = await assertUser("teacher", "admin");
  const parsed = schema.safeParse({
    title: formData.get("title") ?? "",
    category: formData.get("category") ?? "",
    description: formData.get("description") ?? "",
    content: String(formData.get("content") ?? ""),
    grade_level: formData.get("grade_level") ?? "",
    tags: formData.get("tags") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Деректер қате." };
  const [file] = readUploadRefs(formData, 1);
  const hasFile = !!file;
  if (!hasFile && parsed.data.content.trim().length < 20) return { error: "Файл жүктеңіз немесе материал мәтінін жазыңыз." };
  let saved: Awaited<ReturnType<typeof claimUpload>> | null = null;
  if (file) {
    try {
      saved = await claimUpload("resources", user.id, file);
    } catch (err) {
      return { error: err instanceof UploadError ? err.message : "Файлды жүктеу сәтсіз аяқталды." };
    }
  }
  const tags = parsed.data.tags.split(/[,#]/).map((t) => t.trim()).filter(Boolean).slice(0, 8);
  const [row] = await db.insert("methodology_resources", {
    title: parsed.data.title,
    category: parsed.data.category,
    description: parsed.data.description,
    content: parsed.data.content.trim(),
    grade_level: parsed.data.grade_level || "Бастауыш сынып",
    tags,
    file_path: saved?.path ?? null,
    file_name: saved?.name ?? null,
    file_size: saved?.size ?? null,
    status: "published",
    author_id: user.id,
  });
  revalidatePath("/methodology");
  redirect(`/methodology?open=${row.id}&shared=1`);
}

/** The author (or an administrator) removes a shared resource. */
export async function removeSharedResource(formData: FormData) {
  const user = await assertUser("teacher", "admin");
  const res = await db.findOne("methodology_resources", { id: String(formData.get("id") ?? "") });
  if (!res || !canManage(user, res.author_id)) return;
  await deleteFile(res.file_path);
  await db.remove("resource_favorites", { resource_id: res.id });
  await db.remove("methodology_resources", { id: res.id });
  revalidatePath("/methodology");
  redirect("/methodology");
}
