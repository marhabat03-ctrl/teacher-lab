import "server-only";
import { randomInt } from "node:crypto";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { SITE_URL } from "@/lib/site";
import type { ReflectionBoard, ReflectionNote } from "@/types/db";

export const ORNAMENT_COUNT = 20;
export const NOTE_MAX = 600;
export const NAME_MAX = 40;
export const BOARD_NOTE_LIMIT = 400;

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Short, easy-to-type board code (no 0/O, 1/I). */
export async function newBoardCode(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
    if (!(await db.findOne("reflection_boards", { code }))) return code;
  }
  throw new Error("Код жасау мүмкін болмады, қайталап көріңіз.");
}

export const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);

export function boardUrl(code: string) {
  return `${SITE_URL}/r/${code}`;
}

export async function boardQrSvg(code: string): Promise<string> {
  return QRCode.toString(boardUrl(code), { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#1F3A5F", light: "#FFFFFF" } });
}

/** False when the Supabase migration 0004 has not been applied yet. */
export async function boardsReady(): Promise<boolean> {
  try {
    await db.select("reflection_boards", { limit: 1 });
    await db.select("reflection_notes", { limit: 1 });
    return true;
  } catch (err) {
    console.error("[reflection-boards] table check failed:", err);
    return false;
  }
}

export type PublicNote = Pick<ReflectionNote, "id" | "ornament" | "author_name" | "text" | "created_at">;

export async function boardNotes(board: ReflectionBoard): Promise<PublicNote[]> {
  const rows = await db.select("reflection_notes", { where: { board_id: board.id }, order: { column: "created_at", ascending: true }, limit: BOARD_NOTE_LIMIT });
  return rows.map(({ id, ornament, author_name, text, created_at }) => ({ id, ornament, author_name, text, created_at }));
}
