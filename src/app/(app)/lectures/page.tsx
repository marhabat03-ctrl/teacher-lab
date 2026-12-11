import { navLabel } from "@/lib/nav-config";
import { themed } from "@/lib/palette";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Settings2 } from "lucide-react";
import { PageHeader, Progress, EmptyState } from "@/components/ui/misc";
import { LinkButton } from "@/components/ui/button";
import { CourseGlyph } from "@/components/brand/edu-art";
import { requireUser, isStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/supabase/bootstrap";
import { courseVisibility } from "@/lib/course-access";
import { AddSubjectButton } from "@/components/subjects/add-subject";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await navLabel("/lectures") };
}

export default async function LecturesPage() {
  const user = await requireUser();
  await ensureSeeded();
  const [allCourses, lectures, progress, visible] = await Promise.all([
    db.select("courses", { where: { status: "published" }, order: { column: "position" } }),
    db.select("lectures", { where: { status: "published" } }),
    db.select("lecture_progress", { where: { user_id: user.id } }),
    courseVisibility(user),
  ]);
  const courses = allCourses.filter(visible);
  const done = new Set(progress.map((p) => p.lecture_id));

  return (
    <div>
      <PageHeader art="lectures" variant="academic"
        eyebrow="Теориялық білім"
        title={await navLabel("/lectures")}
        description="Пәндер мен олардың тақырыптары. Әр тақырыпты өзін-өзі тексеру сұрақтарымен аяқтап, XP жинаңыз."
        actions={isStaff(user) ? (
          <div className="flex flex-wrap gap-2">
            <AddSubjectButton shared={user.role === "admin"} />
            <LinkButton href="/admin/content/lectures" variant="outline"><Settings2 className="h-4 w-4" /> Басқару</LinkButton>
          </div>
        ) : undefined}
      />
      {courses.length === 0 ? (
        <EmptyState icon={BookOpen} title="Пәндер әлі қосылмаған" description={isStaff(user) ? "«Пән қосу» батырмасымен алғашқы пәніңізді жасаңыз." : "Оқытушы пәндер мен тақырыптарды жариялағаннан кейін олар осында көрінеді."} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c, idx) => {
            const ls = lectures.filter((l) => l.course_id === c.id);
            const completed = ls.filter((l) => done.has(l.id)).length;
            const pct = ls.length ? Math.round((completed / ls.length) * 100) : 0;
            return (
              <Link key={c.id} href={`/lectures/course/${c.id}`} className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-card p-6 shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-gold-200 hover:shadow-lift">
                <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: themed(c.color) }} aria-hidden />
                <div className="flex items-start justify-between gap-4">
                  <span className="num text-[13px] font-semibold tracking-[0.12em] text-gold-600">{String(idx + 1).padStart(2, "0")}</span>
                  <CourseGlyph title={c.title} className="h-14 w-14" />
                </div>
                <h2 className="mt-3 text-[18px] font-bold leading-snug text-ink transition group-hover:text-brand">{c.title}</h2>
                <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-ink-muted">{c.description}</p>
                <div className="mt-6 border-t border-line-soft pt-4">
                  <div className="mb-2 flex items-center justify-between text-[12px] text-ink-muted"><span>{ls.length} тақырып</span><span className="num font-semibold text-ink">{completed}/{ls.length} · {pct}%</span></div>
                  <Progress value={pct} className="h-1.5" />
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand opacity-80 transition group-hover:gap-2.5 group-hover:opacity-100">Пәнді ашу <ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
