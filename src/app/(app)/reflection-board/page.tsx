import Link from "next/link";
import { QrCode } from "lucide-react";
import { EmptyState, Notice, PageHeader } from "@/components/ui/misc";
import { CreateBoardForm } from "@/components/reflection-board/create-form";
import { OrnamentBadge } from "@/components/reflection-board/ornaments";
import { requireRole } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { boardsReady } from "@/lib/reflection-boards";
import type { ReflectionBoard } from "@/types/db";

export const metadata = { title: "Рефлексия тақтасы" };
export const dynamic = "force-dynamic";

export default async function ReflectionBoardsPage() {
  const user = await requireRole("teacher", "admin");
  const ready = await boardsReady();
  let boards: ReflectionBoard[] = [];
  let counts: number[] = [];
  let loadError = "";
  if (ready) {
    try {
      boards = await db.select("reflection_boards", { where: { owner_id: user.id }, order: { column: "created_at", ascending: false } });
      counts = await Promise.all(boards.map((b) => db.count("reflection_notes", { board_id: b.id })));
    } catch (err) {
      console.error("[reflection-board] list failed:", err);
      loadError = err instanceof Error ? err.message : String(err);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        eyebrow="Сабақ құралы"
        title="Рефлексия тақтасы"
        description="Тақта құрып, QR кодын сыныпқа көрсетіңіз. Оқушылар тіркелусіз 20 ою-өрнектің бірін таңдап, пікір қалдырады. Әр пікір тақтаға ою болып түседі, оюды басқанда пікір ашылады."
      />
      {loadError && <Notice tone="error" className="mb-6">Тақталарды жүктеу мүмкін болмады: {loadError}</Notice>}
      {!ready && (
        <Notice tone="warning" className="mb-6">
          Дерекқорда рефлексия тақтасының кестелері әлі жоқ. Supabase → SQL Editor ішінде <b>supabase/migrations/0004_reflection_boards.sql</b> файлын бір рет орындаңыз, содан кейін бетті жаңартыңыз.
        </Notice>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section>
          <h2 className="mb-3 text-[15px] font-bold text-ink">Менің тақталарым</h2>
          {boards.length === 0 ? (
            <EmptyState icon={QrCode} title="Әзірге тақта жоқ" description="Оң жақтағы форма арқылы алғашқы тақтаңызды құрыңыз." />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {boards.map((b, i) => (
                <li key={b.id}>
                  <Link href={`/reflection-board/${b.id}`} className="flex h-full items-center gap-3 rounded-2xl border border-line bg-card p-4 shadow-card transition hover:border-gold-200">
                    <OrnamentBadge id={i % 20} size={52} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-bold text-ink">{b.title}</span>
                      <span className="mt-0.5 block text-[12.5px] text-ink-muted">
                        {counts[i]} пікір · код {b.code} · {b.is_open ? "ашық" : "жабық"}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <aside>
          <CreateBoardForm disabled={!ready} />
        </aside>
      </div>
    </div>
  );
}
