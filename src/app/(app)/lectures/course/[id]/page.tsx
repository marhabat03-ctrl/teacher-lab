import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, FileText } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const course = await db.findOne("courses", { id, status: "published" });
  if (!course) notFound();
  const [lectures, progress] = await Promise.all([
    db.select("lectures", { where: { course_id: id, status: "published" }, order: { column: "position" } }),
    db.select("lecture_progress", { where: { user_id: user.id } }),
  ]);
  const done = new Set(progress.map((p) => p.lecture_id));
  return (
    <div>
      <Link href="/lectures" className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-muted hover:text-forest"><ArrowLeft className="h-4 w-4" /> Барлық пәндер</Link>
      <PageHeader eyebrow="Пән" title={course.title} description={course.description} />
      {lectures.length === 0 ? (
        <EmptyState icon={FileText} title="Бұл пәнде лекция әлі жоқ" description="Оқытушы лекцияны жариялағанда ол осында пайда болады." />
      ) : (
        <ol className="space-y-3">
          {lectures.map((l, i) => (
            <li key={l.id}>
              <Link href={`/lectures/${l.id}`} className="flex items-center gap-4 rounded-2xl border border-[#ebe6da] bg-white p-5 shadow-card transition hover:border-sage">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-canvas text-[15px] font-bold text-forest">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-[15px] font-semibold">{l.title}</h2>
                  <p className="mt-1 line-clamp-1 text-[13px] text-ink-muted">{l.summary}</p>
                </div>
                <div className="hidden shrink-0 items-center gap-2 sm:flex">
                  <Badge tone="outline"><Clock className="h-3 w-3" /> {l.duration_minutes} мин</Badge>
                  {done.has(l.id) ? <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Аяқталды</Badge> : <Badge tone="gold">+{l.xp_reward} XP</Badge>}
                </div>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
