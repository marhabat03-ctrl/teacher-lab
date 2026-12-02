import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { env, isSupabaseConfigured } from "@/lib/env";
import { getServiceClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

/** File storage: Supabase Storage when configured, otherwise `.data/uploads` (demo). */
const UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const ALLOWED_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "image/png": "png",
  "image/jpeg": "jpg",
  "video/mp4": "mp4",
};

export class UploadError extends Error {}

export async function saveFile(folder: "lectures" | "resources", file: File): Promise<{ path: string; name: string; size: number; type: string }> {
  if (!file || file.size === 0) throw new UploadError("Файл таңдалмаған.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Файл өлшемі 15 МБ-тан аспауы керек.");
  const ext = ALLOWED_TYPES[file.type];
  if (!ext) throw new UploadError("Бұл файл түріне рұқсат жоқ (PDF, DOC(X), PPT(X), PNG, JPG, MP4).");
  const base = slugify(file.name.replace(/\.[^.]+$/, "")) || "file";
  const key = `${folder}/${randomUUID()}-${base}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  if (isSupabaseConfigured()) {
    const { error } = await getServiceClient().storage.from(env.storageBucket).upload(key, bytes, { contentType: file.type, upsert: false });
    if (error) throw new UploadError(`Файлды жүктеу сәтсіз: ${error.message}`);
  } else {
    await fs.mkdir(path.join(UPLOAD_DIR, folder), { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, key), bytes);
  }
  return { path: key, name: file.name.slice(0, 200), size: file.size, type: file.type };
}

export async function deleteFile(key: string | null | undefined) {
  if (!key) return;
  if (isSupabaseConfigured()) {
    await getServiceClient().storage.from(env.storageBucket).remove([key]);
  } else {
    await fs.rm(path.join(UPLOAD_DIR, safeKey(key)), { force: true });
  }
}

function safeKey(key: string): string {
  const normalized = path.posix.normalize(key).replace(/^(\.\.(\/|$))+/, "");
  if (normalized.includes("..") || normalized.startsWith("/")) throw new UploadError("Жарамсыз жол.");
  return normalized;
}

/** Reads a file for the authenticated download route. */
export async function readFile(key: string): Promise<{ data: Buffer; type: string } | null> {
  const k = safeKey(key);
  const ext = k.split(".").pop() ?? "";
  const type = Object.entries(ALLOWED_TYPES).find(([, e]) => e === ext)?.[0] ?? "application/octet-stream";
  if (isSupabaseConfigured()) {
    const { data, error } = await getServiceClient().storage.from(env.storageBucket).download(k);
    if (error || !data) return null;
    return { data: Buffer.from(await data.arrayBuffer()), type };
  }
  try {
    return { data: await fs.readFile(path.join(UPLOAD_DIR, k)), type };
  } catch {
    return null;
  }
}

export function fileUrl(key: string, name?: string | null) {
  return `/api/files/${key}${name ? `?name=${encodeURIComponent(name)}` : ""}`;
}

export function formatSize(bytes: number | null | undefined) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
  return `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
}
