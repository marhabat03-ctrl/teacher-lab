import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Settings2 } from "lucide-react";
import { PageHeader, Progress, EmptyState } from "@/components/ui/misc";
import { LinkButton } from "@/components/ui/button";
import { CourseGlyph } from "@/components/brand/edu-art";
import { requireUser, isStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/supabase/bootstrap";

export const metadata: Metadata = { title: "Лекциялар" };

export default async function LecturesPage() {
  const user = await requireUser();
  await ensureSeeded();
  const [courses, lectures, progress] = await Promise.all([
    db.select("courses", { where: { status: "published" }, order: { column: "position" } }),
    db.select("lectures", { where: { status: "published" } }),
    db.select("lecture_progress", { where: { user_id: user.id } }),
  ]);
  const done = new Set(progress.map((p) => p.lecture_id));

  return (
    <div>
      <PageHeader art="lectures"
        eyebrow="Теориялық білім"
        title="Лекциялар"
        description="Пәндер бойынша құрылымдалған лекциялар. Әр лекцияны өзін-өзі тексеру сұрақтарымен аяқтап, XP жинаңыз."
        actions={isStaff(user) ? <LinkButton href="/admin/content/lectures" variant="outline"><Settings2 className="h-4 w-4" /> Лекцияларды басқару</LinkButton> : undefined}
      />
      {courses.length === 0 ? (
        <EmptyState icon={BookOpen} title="Пәндер әлі қосылмаған" description="Оқытушы пәндер мен лекцияларды жариялағаннан кейін олар осында көрінеді." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => {
            const ls = lectures.filter((l) => l.course_id === c.id);
            const completed = ls.filter((l) => done.has(l.id)).length;
            return (
              <Link key={c.id} href={`/lectures/course/${c.id}`} className="group flex flex-col rounded-2xl border border-[#ebe6da] bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
                <div className="flex items-center justify-between"><CourseGlyph title={c.title} /><span className="h-2.5 w-10 rounded-full" style={{ background: c.color }} /></div>
                <h2 className="mt-5 text-[17px] font-semibold leading-snug group-hover:text-forest">{c.title}</h2>
                <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-ink-muted">{c.description}</p>
                <div className="mt-5">
                  <div className="mb-1.5 flex justify-between text-[12px] text-ink-muted"><span>{ls.length} лекция</span><span className="font-semibold text-ink">{completed}/{ls.length}</span></div>
                  <Progress value={ls.length ? (completed / ls.length) * 100 : 0} className="h-1.5" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
