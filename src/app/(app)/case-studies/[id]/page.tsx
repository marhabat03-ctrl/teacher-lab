import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookCheck, Lightbulb, ThumbsUp, TriangleAlert } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ModeBadge, Notice, Progress } from "@/components/ui/misc";
import { CaseAnswerForm } from "@/components/shared/case-answer-form";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { DIFFICULTY_LABELS, DISCLAIMER_AI_SCORES } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

export default async function CasePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sub?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const { sub } = await searchParams;
  const c = await db.findOne("case_studies", { id, status: "published" });
  if (!c) notFound();
  const subs = await db.select("case_submissions", { where: { case_id: id, user_id: user.id }, order: { column: "created_at", ascending: false } });
  const current = subs.find((s) => s.id === sub) ?? subs[0];

  return (
    <div>
      <Link href="/case-studies" className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-white/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-forest"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> Педагогикалық жағдаяттар</Link>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <Card className="overflow-hidden">
            <CardBody className="p-6 sm:p-8">
              <div className="flex gap-1.5"><Badge tone="sage">{c.category}</Badge><Badge tone="outline">{DIFFICULTY_LABELS[c.difficulty]}</Badge></div>
              <h1 className="mt-4 text-[26px] font-bold leading-tight sm:text-[30px]" style={{ letterSpacing: "-0.02em" }}>{c.title}</h1>
              <h2 className="eyebrow mt-7">Жағдаят</h2>
              <blockquote className="mt-3 border-l-2 border-gold pl-5 text-[15.5px] leading-[1.75] text-ink">{c.situation}</blockquote>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-sage-200 bg-sage-50 p-4"><p className="text-[11.5px] font-semibold uppercase tracking-eyebrow text-forest">Педагогикалық мәселе</p><p className="mt-1.5 text-[13.5px]">{c.problem}</p></div>
                <div className="rounded-xl border border-gold-200 bg-gold-50 p-4"><p className="text-[11.5px] font-semibold uppercase tracking-eyebrow text-gold-700">Сіздің тапсырмаңыз</p><p className="mt-1.5 text-[13.5px]">{c.task}</p></div>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader><div><CardTitle>Сіздің шешіміңіз</CardTitle><CardDescription>Жауапты жібергеннен кейін рубрика бойынша талдау және ұсынылған шешім ашылады.</CardDescription></div></CardHeader>
            <CardBody><CaseAnswerForm caseId={c.id} /></CardBody>
          </Card>
          {current?.analysis && (
            <>
              <Card>
                <CardHeader>
                  <div><CardTitle>Жауапты талдау</CardTitle><CardDescription>{formatDateTime(current.created_at)}</CardDescription></div>
                  <div className="flex items-center gap-2"><ModeBadge mode={current.analysis.mode} /><span className="num rounded-xl bg-forest px-3 py-1 text-[20px] font-bold text-gold-200">{current.score}%</span></div>
                </CardHeader>
                <CardBody className="space-y-5">
                  <p className="text-[14px] leading-relaxed">{current.analysis.summary}</p>
                  <div className="space-y-3">
                    {current.analysis.scores.map((s) => (
                      <div key={s.criterion}>
                        <div className="mb-1 flex justify-between text-[13px]"><span className="font-semibold">{s.criterion}</span><span className="font-bold text-forest">{s.score}/{s.max_score}</span></div>
                        <Progress value={(s.score / s.max_score) * 100} className="h-1.5" tone={s.score / s.max_score >= 0.7 ? "forest" : "gold"} />
                        {s.comment && <p className="mt-1 text-[12px] text-ink-muted">{s.comment}</p>}
                      </div>
                    ))}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div><p className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold"><ThumbsUp className="h-4 w-4 text-forest" /> Күшті жақтар</p><ul className="space-y-1.5 text-[13px]">{current.analysis.strengths.map((s, i) => <li key={i}>• {s}</li>)}</ul></div>
                    <div><p className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold"><TriangleAlert className="h-4 w-4 text-gold" /> Жетілдіру</p><ul className="space-y-1.5 text-[13px]">{current.analysis.improvements.map((s, i) => <li key={i}>• {s}</li>)}</ul></div>
                  </div>
                  {current.teacher_feedback && <Notice tone="success"><strong>Оқытушы пікірі:</strong> {current.teacher_feedback}</Notice>}
                  <Notice tone="info">{DISCLAIMER_AI_SCORES}</Notice>
                </CardBody>
              </Card>
              <Card className="border-gold/30 bg-gradient-to-b from-gold-50/60 to-white">
                <CardHeader><CardTitle className="flex items-center gap-2"><Lightbulb className="h-4 w-4 text-gold" /> Ұсынылған шешім</CardTitle></CardHeader>
                <CardBody><p className="whitespace-pre-line text-[14px] leading-relaxed">{c.suggested_solution}</p><p className="mt-3 text-[12px] text-ink-muted">Бұл — жалғыз дұрыс жауап емес, кәсіби шешімнің бір үлгісі.</p></CardBody>
              </Card>
            </>
          )}
        </div>
        <aside className="space-y-5 lg:sticky lg:top-6 lg:h-fit">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><BookCheck className="h-4 w-4 text-gold" /> Бағалау рубрикасы</CardTitle></CardHeader>
            <CardBody><ul className="space-y-3">{c.rubric.map((r) => <li key={r.criterion} className="border-l-2 border-gold/40 pl-3"><p className="text-[13px] font-semibold">{r.criterion} <span className="text-ink-muted">({r.max_score})</span></p><p className="text-[12px] text-ink-muted">{r.description}</p></li>)}</ul></CardBody>
          </Card>
          {subs.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Менің жауаптарым</CardTitle></CardHeader>
              <CardBody className="space-y-2">
                {subs.map((s) => (
                  <Link key={s.id} href={`/case-studies/${id}?sub=${s.id}`} className={`flex items-center justify-between rounded-xl border p-3 text-[12.5px] ${s.id === current?.id ? "border-forest bg-forest-50" : "border-line-soft hover:border-gold-200"}`}>
                    <span>{formatDateTime(s.created_at)}</span><span className="font-bold">{s.score}%</span>
                  </Link>
                ))}
              </CardBody>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
