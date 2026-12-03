import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, History } from "lucide-react";
import { AssignmentPlayer } from "@/components/gamification/player";
import { SongCard } from "@/components/gamification/song-card";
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
  if (!assignment) notFound();
  const [questionCount, attempts, lecture] = await Promise.all([
    db.count("assignment_questions", { assignment_id: id }),
    db.select("assignment_attempts", { where: { assignment_id: id, user_id: user.id, status: "submitted" }, order: { column: "submitted_at", ascending: false } }),
    assignment.lecture_id ? db.findOne("lectures", { id: assignment.lecture_id }) : null,
  ]);

  return (
    <div>
      <Link href="/gamification" className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-muted hover:text-forest"><ArrowLeft className="h-4 w-4" /> Ойын тапсырмалары</Link>
      <div className="mb-6">
        <div className="flex flex-wrap gap-2">
          <Badge tone="sage">{ACTIVITY_LABELS[assignment.activity_type]}</Badge>
          <Badge tone="outline">{DIFFICULTY_LABELS[assignment.difficulty]}</Badge>
        </div>
        <h1 className="mt-3 text-[28px] font-bold leading-tight">{assignment.title}</h1>
        <p className="mt-2 max-w-2xl text-[15px] text-ink-muted">{assignment.description}</p>
        {lecture && <p className="mt-2 text-[13px] text-ink-muted">Байланысты лекция: <Link href={`/lectures/${lecture.id}`} className="font-semibold text-forest hover:underline">{lecture.title}</Link></p>}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          {questionCount === 0 ? (
            <Card><CardBody>Бұл тапсырмада сұрақтар әлі жоқ.</CardBody></Card>
          ) : (
            <AssignmentPlayer info={{ id, title: assignment.title, instructions: assignment.instructions, timeLimit: assignment.time_limit_seconds, xp: assignment.xp_reward, passThreshold: assignment.pass_threshold, questionCount }} />
          )}
        </div>
        <aside>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><History className="h-4 w-4 text-gold" /> Әрекеттер тарихы</CardTitle></CardHeader>
            <CardBody>
              {attempts.length === 0 ? <p className="text-[13px] text-ink-muted">Әлі әрекет жоқ.</p> : (
                <ul className="space-y-2.5">
                  {attempts.slice(0, 8).map((a) => (
                    <li key={a.id} className="rounded-xl bg-canvas p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[15px] font-bold">{a.score}%</span>
                        <Badge tone={a.passed ? "green" : "neutral"}>{a.passed ? "Өтті" : "Өтпеді"}</Badge>
                      </div>
                      <p className="mt-1 text-[11.5px] text-ink-muted">{formatDateTime(a.submitted_at)}{a.xp_awarded ? ` · +${a.xp_awarded} XP` : ""}</p>
                      {a.teacher_feedback && <p className="mt-2 border-t border-[#e6e0d2] pt-2 text-[12.5px]"><span className="font-semibold text-forest">Оқытушы: </span>{a.teacher_feedback}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
          <SongCard />
        </aside>
      </div>
    </div>
  );
}
