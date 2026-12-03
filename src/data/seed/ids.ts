import { createHash } from "node:crypto";

/** Deterministic UUID (v4-shaped) from a readable key, so seed data is stable across runs. */
export function sid(key: string): string {
  const h = createHash("sha1").update(`teacher-lab:${key}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${((parseInt(h[16], 16) & 0x3) | 0x8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export function daysAgo(days: number, hour = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, (days * 7) % 60, 0, 0);
  return d.toISOString();
}

export const DEMO_PASSWORD = "TeacherLab2026";

/** Version of the built-in content; existing installations are migrated step by step in bootstrap.syncContent. */
export const CONTENT_VERSION = 5;
