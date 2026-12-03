import { visibleCourseIds } from "@/lib/course-access";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, History } from "lucide-react";
import { AssignmentPlayer } from "@/components/gamification/player";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { ACTIVITY_LABELS, DIFFICULTY_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

export default async function AssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const assignment = await db.findOne("assignments", { id, status: "published" });
  if (!assignment || (assignment.course_id && !(await visibleCourseIds(user)).has(assignment.course_id))) notFound();
  const [questionCount, attempts, lecture] = await Promise.all([
    db.count("assignment_questions", { assignment_id: id }),
    db.select("assignment_attempts", { where: { assignment_id: id, user_id: user.id, status: "submitted" }, order: { column: "submitted_at", ascending: false } }),
    assignment.lecture_id ? db.findOne("lectures", { id: assignment.lecture_id }) : null,
  ]);

  // National games (Арқан тартыс, Асық ату, ...) are tagged on their questions.
  const firstQuestion = (await db.select("assignment_questions", { where: { assignment_id: id }, order: { column: "position" }, limit: 1 }))[0];

  return (
    <div>
      <Link href="/gamification" className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-card/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-brand"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> Ойын тапсырмалары</Link>
      <div className="relative mb-6 overflow-hidden rounded-3xl bg-forest hero-night px-6 py-7 text-onpri shadow-lift sm:px-8">
        <div className="kerege-bg-dark pointer-events-none absolute inset-0" aria-hidden />
        <div className="relative">
        <div className="flex flex-wrap gap-2">
          <Badge tone="gold" className="bg-gold/20 text-gold-200 ring-gold/30">{ACTIVITY_LABELS[assignment.activity_type]}</Badge>
          <Badge tone="dark" className="bg-onpri/10 ring-1 ring-inset ring-onpri/15">{DIFFICULTY_LABELS[assignment.difficulty]}</Badge>
        </div>
        <h1 className="mt-3 text-[26px] font-bold leading-tight text-onpri sm:text-[32px]">{assignment.title}</h1>
        <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-onpri/75">{assignment.description}</p>
        {lecture && <p className="mt-3 text-[13px] text-onpri/60">Байланысты лекция: <Link href={`/lectures/${lecture.id}`} className="font-semibold text-gold-200 hover:underline">{lecture.title}</Link></p>}
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          {questionCount === 0 ? (
            <Card><CardBody>Бұл тапсырмада сұрақтар әлі жоқ.</CardBody></Card>
          ) : (
            <AssignmentPlayer info={{ id, title: assignment.title, instructions: assignment.instructions, timeLimit: assignment.time_limit_seconds, xp: assignment.xp_reward, passThreshold: assignment.pass_threshold, questionCount, game: firstQuestion?.payload.game ? String(firstQuestion.payload.game) : null }} />
          )}
        </div>
        <aside>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><History className="h-4 w-4 text-gold" /> Әрекеттер тарихы</CardTitle></CardHeader>
            <CardBody>
              {attempts.length === 0 ? <p className="text-[13px] text-ink-muted">Әлі әрекет жоқ.</p> : (
                <ul className="space-y-2.5">
                  {attempts.slice(0, 8).map((a) => (
                    <li key={a.id} className="rounded-xl border border-line-soft bg-ivory-50 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[15px] font-bold">{a.score}%</span>
                        <Badge tone={a.passed ? "green" : "neutral"}>{a.passed ? "Өтті" : "Өтпеді"}</Badge>
                      </div>
                      <p className="mt-1 text-[11.5px] text-ink-muted">{formatDateTime(a.submitted_at)}{a.xp_awarded ? ` · +${a.xp_awarded} XP` : ""}</p>
                      {a.teacher_feedback && <p className="mt-2 border-t border-line pt-2 text-[12.5px]"><span className="font-semibold text-brand">Оқытушы: </span>{a.teacher_feedback}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
