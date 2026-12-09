import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BoardView } from "@/components/reflection-board/board-view";
import { Notice } from "@/components/ui/misc";
import { requireRole } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { boardNotes, boardQrSvg, boardsReady, boardUrl } from "@/lib/reflection-boards";

export const metadata = { title: "Рефлексия тақтасы" };
export const dynamic = "force-dynamic";

export default async function ReflectionBoardPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("teacher", "admin");
  const { id } = await params;
  if (!(await boardsReady())) notFound();
  const board = await db.findOne("reflection_boards", { id });
  if (!board || (board.owner_id !== user.id && user.role !== "admin")) notFound();
  let notes: Awaited<ReturnType<typeof boardNotes>> = [];
  let qr = "";
  let loadError = "";
  try {
    [notes, qr] = await Promise.all([boardNotes(board), boardQrSvg(board.code)]);
  } catch (err) {
    console.error("[reflection-board] board load failed:", err);
    loadError = err instanceof Error ? err.message : String(err);
  }
  return (
    <div className="mx-auto max-w-7xl">
      <Link href="/reflection-board" className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-card/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-brand">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> Барлық тақталар
      </Link>
      {loadError && <Notice tone="error" className="mb-4">Тақтаны толық жүктеу мүмкін болмады: {loadError}</Notice>}
      <BoardView
        board={{ id: board.id, code: board.code, title: board.title, prompt: board.prompt, isOpen: board.is_open }}
        url={boardUrl(board.code)}
        qrSvg={qr}
        initialNotes={notes}
      />
    </div>
  );
}
