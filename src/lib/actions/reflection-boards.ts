"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertUser } from "@/lib/auth/guards";
import { rateLimit } from "@/lib/rate-limit";
import { BOARD_NOTE_LIMIT, NAME_MAX, newBoardCode, normalizeCode, NOTE_MAX, ORNAMENT_COUNT } from "@/lib/reflection-boards";
import type { SessionUser } from "@/lib/auth/session";

export interface BoardFormState { error?: string }
export interface NoteFormState { error?: string; sent?: { ornament: number; at: number } }

const boardSchema = z.object({
  title: z.string().trim().min(2, "Тақта атауын жазыңыз.").max(160, "Атауы тым ұзын."),
  prompt: z.string().trim().max(400, "Сұрақ 400 таңбадан аспауы керек."),
});

/** Teacher creates a board and gets its QR code. */
export async function createBoard(_p: BoardFormState, formData: FormData): Promise<BoardFormState> {
  const user = await assertUser("teacher", "admin");
  const parsed = boardSchema.safeParse({ title: formData.get("title") ?? "", prompt: formData.get("prompt") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Деректер қате." };
  let id: string;
  try {
    const code = await newBoardCode();
    const [row] = await db.insert("reflection_boards", { code, title: parsed.data.title, prompt: parsed.data.prompt, owner_id: user.id, is_open: true });
    id = row.id;
  } catch (err) {
    console.error("[reflection-boards] create failed:", err);
    return { error: "Тақтаны сақтау мүмкін болмады. Дерекқор дайын екенін тексеріңіз." };
  }
  revalidatePath("/reflection-board");
  redirect(`/reflection-board/${id}`);
}

async function ownedBoard(user: SessionUser, id: string) {
  const board = await db.findOne("reflection_boards", { id });
  if (!board || (board.owner_id !== user.id && user.role !== "admin")) throw new Error("Тақта табылмады.");
  return board;
}

export async function setBoardOpen(formData: FormData) {
  const user = await assertUser("teacher", "admin");
  const board = await ownedBoard(user, String(formData.get("id") ?? ""));
  await db.update("reflection_boards", { id: board.id }, { is_open: formData.get("open") === "1" });
  revalidatePath(`/reflection-board/${board.id}`);
}

export async function deleteBoard(formData: FormData) {
  const user = await assertUser("teacher", "admin");
  const board = await ownedBoard(user, String(formData.get("id") ?? ""));
  await db.remove("reflection_notes", { board_id: board.id });
  await db.remove("reflection_boards", { id: board.id });
  revalidatePath("/reflection-board");
  redirect("/reflection-board");
}

export async function deleteNote(formData: FormData): Promise<void> {
  const user = await assertUser("teacher", "admin");
  const note = await db.findOne("reflection_notes", { id: String(formData.get("id") ?? "") });
  if (!note) return;
  await ownedBoard(user, note.board_id);
  await db.remove("reflection_notes", { id: note.id });
}

const noteSchema = z.object({
  code: z.string().min(4).max(12),
  ornament: z.coerce.number().int().min(0, "Оюды таңдаңыз.").max(ORNAMENT_COUNT - 1, "Оюды таңдаңыз."),
  name: z.string().trim().max(NAME_MAX, `Аты ${NAME_MAX} таңбадан аспасын.`),
  text: z.string().trim().min(2, "Пікіріңізді жазыңыз.").max(NOTE_MAX, `Пікір ${NOTE_MAX} таңбадан аспасын.`),
});

/** Anyone with the QR link (no account) leaves one comment with a chosen ornament. */
export async function submitNote(_p: NoteFormState, formData: FormData): Promise<NoteFormState> {
  // honeypot: real visitors never see or fill this field
  if (String(formData.get("website") ?? "").trim()) return { sent: { ornament: 0, at: Date.now() } };
  const parsed = noteSchema.safeParse({
    code: normalizeCode(String(formData.get("code") ?? "")),
    ornament: formData.get("ornament") ?? -1,
    name: formData.get("name") ?? "",
    text: formData.get("text") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Деректер қате." };
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  if (!rateLimit(`rnote:${ip}`, 60, 60_000)) return { error: "Тым жиі жіберілді. Бір минуттан кейін қайталаңыз." };

  const board = await db.findOne("reflection_boards", { code: parsed.data.code });
  if (!board) return { error: "Тақта табылмады." };
  if (!board.is_open) return { error: "Мұғалім бұл тақтаны жапты, жаңа пікір қабылданбайды." };
  if (!rateLimit(`rnote-board:${board.id}`, 120, 60_000)) return { error: "Қазір пікір көп келіп жатыр. Сәлден кейін қайталаңыз." };
  if ((await db.count("reflection_notes", { board_id: board.id })) >= BOARD_NOTE_LIMIT) return { error: "Тақта толды." };

  const text = parsed.data.text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n");
  await db.insert("reflection_notes", { board_id: board.id, ornament: parsed.data.ornament, author_name: parsed.data.name, text });
  return { sent: { ornament: parsed.data.ornament, at: Date.now() } };
}
