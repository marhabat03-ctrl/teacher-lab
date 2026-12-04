"use client";

import { useState } from "react";
import { prepareUploads } from "@/lib/actions/uploads";

export const MAX_UPLOAD_MB = 50;
export const MAX_UPLOAD = MAX_UPLOAD_MB * 1024 * 1024;
export const UPLOAD_ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.mp4";
export const formatBytes = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} КБ` : `${(b / 1024 / 1024).toFixed(1)} МБ`);

const MIME: Record<string, string> = {
  pdf: "application/pdf", doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", mp4: "video/mp4",
};
/** Some systems report an empty or odd type (e.g. .docx on Windows), so fall back to the extension. */
export const mimeOf = (f: File) => (f.type && Object.values(MIME).includes(f.type) ? f.type : MIME[f.name.split(".").pop()?.toLowerCase() ?? ""] ?? f.type);

function put(url: string, file: File, type: string, apikey: string | undefined, onProgress: (loaded: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("x-upsert", "false");
    if (apikey) xhr.setRequestHeader("apikey", apikey);
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(xhr.status === 413 ? "Файл тым үлкен." : `Жүктеу қатесі (${xhr.status}).`)));
    xhr.onerror = () => reject(new Error("Интернет байланысы үзілді. Қайталап көріңіз."));
    const body = new FormData();
    body.append("cacheControl", "3600");
    body.append("", new File([file], file.name, { type }));
    xhr.send(body);
  });
}

/**
 * Uploads the files straight to storage and returns the JSON the server action expects
 * in the form's `uploads` field. `onProgress` gets 0..1 for all files together.
 */
export async function uploadDirect(folder: "lectures" | "resources", files: File[], onProgress?: (p: number) => void): Promise<string> {
  if (files.length === 0) return "[]";
  const metas = files.map((f) => ({ name: f.name, type: mimeOf(f), size: f.size }));
  const { tickets, error } = await prepareUploads(folder, metas);
  if (error || !tickets) throw new Error(error ?? "Жүктеуге дайындау сәтсіз.");
  const total = files.reduce((s, f) => s + f.size, 0) || 1;
  const loaded = files.map(() => 0);
  for (let i = 0; i < files.length; i++) {
    await put(tickets[i].url, files[i], metas[i].type, tickets[i].apikey, (l) => {
      loaded[i] = l;
      onProgress?.(Math.min(1, loaded.reduce((a, b) => a + b, 0) / total));
    }).catch((e: Error) => { throw new Error(`«${files[i].name}»: ${e.message}`); });
    loaded[i] = files[i].size;
  }
  onProgress?.(1);
  return JSON.stringify(tickets.map((t) => ({ key: t.key, sig: t.sig, name: t.name })));
}

/** Upload state for a form: run() uploads and returns the `uploads` JSON, or null on error. */
export function useDirectUpload(folder: "lectures" | "resources") {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async (files: File[]): Promise<string | null> => {
    setError(null);
    if (files.length === 0) return "[]";
    setProgress(0);
    try {
      return await uploadDirect(folder, files, setProgress);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Файлды жүктеу сәтсіз аяқталды.");
      return null;
    } finally {
      setProgress(null);
    }
  };
  return { progress, error, run };
}
