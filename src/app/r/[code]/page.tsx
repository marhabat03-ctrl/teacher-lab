import type { Metadata } from "next";
import Link from "next/link";
import { NoteForm } from "@/components/reflection-board/note-form";
import { db } from "@/lib/db";
import { boardsReady, normalizeCode } from "@/lib/reflection-boards";
import { PublicShell } from "@/components/reflection-board/public-shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Рефлексия", robots: { index: false, follow: false } };

export default async function PublicBoardPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = normalizeCode(decodeURIComponent(raw));
  const board = code.length >= 4 && (await boardsReady()) ? await db.findOne("reflection_boards", { code }) : null;
  if (!board) {
    return (
      <PublicShell>
        <h1 className="text-[22px] font-bold">Тақта табылмады</h1>
        <p className="mt-2 text-[15px] text-[#1F3A5F]/75">Кодты тексеріп, қайта сканерлеңіз немесе мұғаліміңізден сұраңыз.</p>
        <Link href="/r" className="mt-5 inline-block rounded-full bg-[#1F3A5F] px-5 py-2.5 text-[14px] font-semibold text-white">Кодты енгізу</Link>
      </PublicShell>
    );
  }
  return (
    <PublicShell>
      <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#C8643B]">Рефлексия</p>
      <h1 className="mt-1 text-[24px] font-bold leading-tight">{board.title}</h1>
      {board.prompt && <p className="mt-2 whitespace-pre-wrap text-[16px] text-[#1F3A5F]/85">{board.prompt}</p>}
      {board.is_open ? (
        <NoteForm code={board.code} />
      ) : (
        <p className="mt-6 rounded-2xl bg-[#F7F0E1] p-4 text-[15px]">Мұғалім бұл тақтаны жапты, жаңа пікір қабылданбайды.</p>
      )}
    </PublicShell>
  );
}
