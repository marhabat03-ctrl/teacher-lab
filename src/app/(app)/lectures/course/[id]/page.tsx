import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, FileText } from "lucide-react";
import { PageHeader, EmptyState, Progress } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { courseVisibility } from "@/lib/course-access";

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const course = await db.findOne("courses", { id, status: "published" });
  if (!course || !(await courseVisibility(user))(course)) notFound();
  const [lectures, progress] = await Promise.all([
    db.select("lectures", { where: { course_id: id, status: "published" }, order: { column: "position" } }),
    db.select("lecture_progress", { where: { user_id: user.id } }),
  ]);
  const done = new Set(progress.map((p) => p.lecture_id));
  return (
    <div>
      <Link href="/lectures" className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-card/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-brand"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> Барлық пәндер</Link>
      <PageHeader eyebrow="Пән" variant="academic" art="lectures" title={course.title} description={course.description} />
      {lectures.length === 0 ? (
        <EmptyState icon={FileText} title="Бұл пәнде лекция әлі жоқ" description="Оқытушы лекцияны жариялағанда ол осында пайда болады." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
          <ol className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
            {lectures.map((l, i) => (
              <li key={l.id} className="border-b border-line-soft last:border-0">
                <Link href={`/lectures/${l.id}`} className="group flex items-center gap-5 px-5 py-5 transition hover:bg-ivory-50 sm:px-6">
                  <span className={`num flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[14px] font-bold transition ${done.has(l.id) ? "bg-forest text-gold-200" : "bg-ivory text-brand group-hover:bg-sage-100"}`}>{done.has(l.id) ? <CheckCircle2 className="h-5 w-5" /> : String(i + 1).padStart(2, "0")}</span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[15.5px] font-semibold leading-snug transition group-hover:text-brand">{l.title}</h2>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-ink-muted">{l.summary}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5 sm:hidden">
                      <Badge tone="outline"><Clock className="h-3 w-3" /> {l.duration_minutes} мин</Badge>
                      {done.has(l.id) ? <Badge tone="green">Аяқталды</Badge> : <Badge tone="gold">+{l.xp_reward} XP</Badge>}
                    </div>
                  </div>
                  <div className="hidden shrink-0 items-center gap-2 sm:flex">
                    <Badge tone="outline"><Clock className="h-3 w-3" /> {l.duration_minutes} мин</Badge>
                    {done.has(l.id) ? <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Аяқталды</Badge> : <Badge tone="gold">+{l.xp_reward} XP</Badge>}
                  </div>
                </Link>
              </li>
            ))}
          </ol>
          <aside className="h-fit rounded-2xl border border-line bg-card p-5 shadow-card lg:sticky lg:top-6">
            <p className="eyebrow-plain">Пән бойынша прогресс</p>
            <p className="num mt-3 text-[34px] font-bold leading-none text-brand">{lectures.filter((l) => done.has(l.id)).length}<span className="text-[18px] text-ink-soft">/{lectures.length}</span></p>
            <p className="mt-1 text-[12.5px] text-ink-muted">лекция аяқталды</p>
            <Progress value={(lectures.filter((l) => done.has(l.id)).length / lectures.length) * 100} tone="gold" className="mt-4 h-1.5" />
            <p className="mt-4 text-[12.5px] text-ink-muted"><Clock className="mr-1 inline h-3.5 w-3.5" />Жалпы ұзақтығы: <b className="text-ink">{lectures.reduce((s, l) => s + l.duration_minutes, 0)} мин</b></p>
          </aside>
        </div>
      )}
    </div>
  );
}
