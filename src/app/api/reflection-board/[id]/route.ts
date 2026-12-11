import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { boardNotes } from "@/lib/reflection-boards";

export const dynamic = "force-dynamic";

/** Live notes of a reflection board (polled by the board view of its owner). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "teacher" && user.role !== "admin")) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const board = await db.findOne("reflection_boards", { id });
  if (!board || (board.owner_id !== user.id && user.role !== "admin")) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ isOpen: board.is_open, notes: await boardNotes(board) }, { headers: { "Cache-Control": "no-store" } });
}
