"use server";

import { assertUser } from "@/lib/auth/guards";
import { createUploadTicket, UploadError, type UploadFolder, type UploadTicket } from "@/lib/storage";

/** Hands the browser one-time upload links, so files go straight to storage. */
export async function prepareUploads(folder: UploadFolder, files: { name: string; type: string; size: number }[]): Promise<{ tickets?: UploadTicket[]; error?: string }> {
  const user = await assertUser("teacher", "admin");
  if (folder !== "lectures" && folder !== "resources") return { error: "Жарамсыз бума." };
  if (!Array.isArray(files) || files.length === 0 || files.length > 10) return { error: "1–10 файл таңдаңыз." };
  try {
    const tickets: UploadTicket[] = [];
    for (const f of files) tickets.push(await createUploadTicket(folder, user.id, { name: String(f.name), type: String(f.type), size: Number(f.size) }));
    return { tickets };
  } catch (err) {
    return { error: err instanceof UploadError ? err.message : "Жүктеуге дайындау сәтсіз аяқталды." };
  }
}
