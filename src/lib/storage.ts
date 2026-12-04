import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { env, isSupabaseConfigured } from "@/lib/env";
import { getServiceClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

/** File storage: Supabase Storage when configured, otherwise `.data/uploads` (demo). */
const UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
export type UploadFolder = "lectures" | "resources";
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

/* ───────── Direct uploads ─────────
 * The browser sends the file straight to storage (a one-time signed URL), so large
 * files never pass through the hosting's ~4.5 MB request limit. The server signs the
 * key it hands out and later only accepts keys it signed for that same user.
 */

export interface UploadTicket { key: string; sig: string; url: string; name: string; apikey?: string }
export interface UploadedRef { key: string; sig: string; name: string }

const secret = () => env.supabaseServiceRoleKey || env.sessionSecret || "teacher-lab-demo";
export function signKey(key: string, userId: string) {
  return createHmac("sha256", secret()).update(`${userId}:${key}`).digest("hex");
}
function validSig(key: string, userId: string, sig: string) {
  const a = Buffer.from(signKey(key, userId));
  const b = Buffer.from(String(sig));
  return a.length === b.length && timingSafeEqual(a, b);
}

export function checkUploadMeta(meta: { name: string; type: string; size: number }) {
  if (!meta.size) throw new UploadError(`«${meta.name}» бос файл.`);
  if (meta.size > MAX_UPLOAD_BYTES) throw new UploadError(`«${meta.name}» 50 МБ-тан үлкен.`);
  if (!ALLOWED_TYPES[meta.type]) throw new UploadError(`«${meta.name}»: бұл файл түріне рұқсат жоқ (PDF, DOC(X), PPT(X), PNG, JPG, MP4).`);
}

let bucketTuned = false;
/** Older projects created the bucket with a 15 MB limit; raise it once. */
async function tuneBucket() {
  if (bucketTuned) return;
  bucketTuned = true;
  await getServiceClient().storage.updateBucket(env.storageBucket, { public: false, fileSizeLimit: MAX_UPLOAD_BYTES }).catch(() => undefined);
}

export async function createUploadTicket(folder: UploadFolder, userId: string, meta: { name: string; type: string; size: number }): Promise<UploadTicket> {
  checkUploadMeta(meta);
  const base = slugify(meta.name.replace(/\.[^.]+$/, "")).slice(0, 60) || "file";
  const key = `${folder}/${randomUUID()}-${base}.${ALLOWED_TYPES[meta.type]}`;
  const sig = signKey(key, userId);
  if (isSupabaseConfigured()) {
    await tuneBucket();
    const { data, error } = await getServiceClient().storage.from(env.storageBucket).createSignedUploadUrl(key);
    if (error || !data) throw new UploadError(`Жүктеуге дайындау сәтсіз: ${error?.message ?? "белгісіз қате"}`);
    return { key, sig, url: data.signedUrl, name: meta.name.slice(0, 200), apikey: env.supabaseAnonKey };
  }
  return { key, sig, url: `/api/uploads?key=${encodeURIComponent(key)}&sig=${sig}`, name: meta.name.slice(0, 200) };
}

/** Writes a directly uploaded file in demo (no Supabase) mode. */
export async function writeLocalUpload(key: string, userId: string, sig: string, file: File) {
  if (isSupabaseConfigured()) throw new UploadError("Жергілікті жүктеу өшірулі.");
  if (!validSig(key, userId, sig)) throw new UploadError("Жүктеу рұқсаты жарамсыз.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Файл 50 МБ-тан үлкен.");
  const k = safeKey(key);
  await fs.mkdir(path.dirname(path.join(UPLOAD_DIR, k)), { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, k), Buffer.from(await file.arrayBuffer()));
}

/** Verifies a file the browser uploaded and returns its stored details. */
export async function claimUpload(folder: UploadFolder, userId: string, ref: UploadedRef): Promise<{ path: string; name: string; size: number; type: string }> {
  const key = String(ref.key);
  if (!key.startsWith(`${folder}/`) || !validSig(key, userId, ref.sig)) throw new UploadError("Файл табылмады, қайта жүктеп көріңіз.");
  const k = safeKey(key);
  const ext = k.split(".").pop() ?? "";
  const type = Object.entries(ALLOWED_TYPES).find(([, e]) => e === ext)?.[0];
  if (!type) throw new UploadError("Бұл файл түріне рұқсат жоқ.");
  let size = 0;
  if (isSupabaseConfigured()) {
    const dir = k.slice(0, k.lastIndexOf("/"));
    const file = k.slice(k.lastIndexOf("/") + 1);
    const { data } = await getServiceClient().storage.from(env.storageBucket).list(dir, { search: file, limit: 5 });
    const found = data?.find((o) => o.name === file);
    if (!found) throw new UploadError(`«${ref.name}» жүктелмеген. Қайта жүктеп көріңіз.`);
    size = Number((found.metadata as { size?: number } | null)?.size ?? 0);
  } else {
    size = await fs.stat(path.join(UPLOAD_DIR, k)).then((s) => s.size).catch(() => 0);
    if (!size) throw new UploadError(`«${ref.name}» жүктелмеген. Қайта жүктеп көріңіз.`);
  }
  return { path: k, name: String(ref.name || file_name(k)).slice(0, 200), size, type };
}
const file_name = (k: string) => k.split("/").pop() ?? "file";

/** Parses the `uploads` field the upload widget adds to a form. */
export function readUploadRefs(formData: FormData, max = 10): UploadedRef[] {
  try {
    const raw = JSON.parse(String(formData.get("uploads") ?? "[]"));
    if (!Array.isArray(raw)) return [];
    return raw.filter((r) => r && typeof r.key === "string" && typeof r.sig === "string").slice(0, max).map((r) => ({ key: r.key, sig: r.sig, name: String(r.name ?? "") }));
  } catch {
    return [];
  }
}

/** A short-lived direct link to the stored file (Supabase only), so large files skip the server. */
export async function signedDownloadUrl(key: string, name: string, inline: boolean): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  const { data } = await getServiceClient().storage.from(env.storageBucket).createSignedUrl(safeKey(key), 600, inline ? undefined : { download: name });
  return data?.signedUrl ?? null;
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
