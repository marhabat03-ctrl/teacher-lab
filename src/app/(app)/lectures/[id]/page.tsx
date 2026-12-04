import { courseVisibility } from "@/lib/course-access";
import { themed } from "@/lib/palette";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookMarked, CheckCircle2, ClipboardList, Clock, Download, FileText, Gem, Pencil, Puzzle, Target, Video } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Markdown } from "@/components/ui/markdown";
import { LinkButton } from "@/components/ui/button";
import { SelfCheck } from "@/components/lectures/self-check";
import { OrnamentDivider } from "@/components/brand/ornament";
import { Notice } from "@/components/ui/misc";
import { requireUser, canManage } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { ACTIVITY_LABELS } from "@/lib/constants";
import { fileUrl, formatSize } from "@/lib/storage";

function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

export default async function LecturePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string; quiz?: string; why?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const { created, quiz, why } = await searchParams;
  const lecture = await db.findOne("lectures", { id });
  if (!lecture || (lecture.status !== "published" && !canManage(user, lecture.author_id))) notFound();

  const [course, attachments, progress, assignments, cases, heritage] = await Promise.all([
    db.findOne("courses", { id: lecture.course_id }),
    db.select("lecture_attachments", { where: { lecture_id: id }, order: { column: "created_at" } }),
    db.findOne("lecture_progress", { user_id: user.id, lecture_id: id }),
    db.select("assignments", { where: { lecture_id: id, status: "published" } }),
    lecture.related_case_ids.length ? db.select("case_studies", { where: { id: lecture.related_case_ids, status: "published" } }) : Promise.resolve([]),
    db.select("heritage_materials", { where: { status: "published" } }),
  ]);
  if (course && !(await courseVisibility(user))(course) && !canManage(user, lecture.author_id)) notFound();
  const linkedHeritage = heritage.filter((h) => h.lecture_ids.includes(id));
  const video = lecture.video_url ? embedUrl(lecture.video_url) : null;
  const isVideoFile = (a: { mime_type: string }) => a.mime_type.startsWith("video/");

  return (
    <div>
      {created && (
        <Notice tone="success" className="mb-5">
          Тақырып қосылды және студенттерге көрінеді.{" "}
          {Number(quiz) > 0
            ? `Мәтін бойынша ${quiz} өзін-өзі тексеру сұрағы автоматты құрастырылды — «Өңдеу» батырмасы арқылы тексеріп, түзете аласыз.`
            : why === "noai"
              ? "Тест құрастырылмады: сайтқа AI кілті қосылмаған. Сұрақтарды «Өңдеу» бетінде қолмен қосуға болады."
              : why === "short"
                ? "Тест құрастырылмады: тақырып мәтіні жоқ немесе 200 таңбадан қысқа. Сұрақтарды «Өңдеу» бетінде қоса аласыз."
                : why === "failed"
                  ? "AI тест құрастыра алмады. «Өңдеу» бетіндегі «AI-мен сұрақ құрастыру» батырмасымен қайталап көріңіз."
                  : "Сұрақтарды кейін «Өңдеу» бетінде қоса аласыз."}
        </Notice>
      )}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href={course ? `/lectures/course/${course.id}` : "/lectures"} className="inline-flex items-center gap-2 rounded-full border border-line bg-card/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-brand"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> {course?.title ?? "Пәндер"}</Link>
        {canManage(user, lecture.author_id) && <LinkButton href={`/admin/content/lectures/${lecture.id}`} variant="outline" size="sm"><Pencil className="h-3.5 w-3.5" /> Өңдеу</LinkButton>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <article className="min-w-0 space-y-6">
          <Card className="overflow-hidden">
            <div className="h-[3px] w-full" style={{ background: themed(course?.color, "gold") }} aria-hidden />
            <CardBody className="p-6 sm:p-10 lg:px-14">
              {course && <p className="eyebrow mb-4">{course.title}</p>}
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="outline"><Clock className="h-3 w-3" /> {lecture.duration_minutes} мин</Badge>
                {progress ? <Badge tone="green"><CheckCircle2 className="h-3 w-3" /> Аяқталды</Badge> : <Badge tone="gold">+{lecture.xp_reward} XP</Badge>}
                {lecture.status !== "published" && <Badge tone="red">Жарияланбаған</Badge>}
              </div>
              <h1 className="mt-4 text-[28px] font-bold leading-[1.15] sm:text-[36px]">{lecture.title}</h1>
              <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-muted">{lecture.summary}</p>
              <OrnamentDivider className="mt-8" />

              {lecture.objectives.length > 0 && (
                <div className="mt-8 rounded-2xl border border-sage-200 bg-sage-50 p-5 sm:p-6">
                  <p className="mb-3 flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-eyebrow text-brand"><Target className="h-4 w-4 text-gold-600" /> Оқу мақсаттары</p>
                  <ul className="space-y-2">
                    {lecture.objectives.map((o, i) => <li key={i} className="flex gap-2.5 text-[14px]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{o}</li>)}
                  </ul>
                </div>
              )}

              {video && (
                <div className="mt-7 aspect-video overflow-hidden rounded-2xl bg-ink/5">
                  <iframe src={video} title={lecture.title} className="h-full w-full" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
                </div>
              )}
              {lecture.video_url && !video && (
                <a href={lecture.video_url} target="_blank" rel="noopener noreferrer" className="mt-7 flex items-center gap-2 rounded-xl border border-line p-4 text-[14px] font-semibold text-brand hover:border-sage"><Video className="h-4 w-4" /> Бейнелекцияны ашу</a>
              )}
              {attachments.filter(isVideoFile).map((a) => (
                <video key={a.id} controls preload="metadata" className="mt-7 w-full rounded-2xl" src={fileUrl(a.file_path, a.file_name)} />
              ))}

              <Markdown source={lecture.content} className="mt-8 max-w-[68ch]" />
            </CardBody>
          </Card>

          <Card>
            {lecture.self_check.length > 0 ? (
              <CardHeader><div><CardTitle>Өзін-өзі тексеру</CardTitle><p className="mt-1 text-[13px] text-ink-muted">Тақырып барлық сұраққа дұрыс жауап бергенде ғана аяқталды деп есептеледі.</p></div></CardHeader>
            ) : (
              <CardHeader><div><CardTitle>Тақырыпты аяқтау</CardTitle><p className="mt-1 text-[13px] text-ink-muted">Материалдармен танысып болған соң, тақырыпты аяқталды деп белгілеңіз.</p></div></CardHeader>
            )}
            <CardBody>
              <SelfCheck lectureId={lecture.id} questions={lecture.self_check.map((q) => ({ question: q.question, options: q.options }))} completed={!!progress} xp={lecture.xp_reward} />
            </CardBody>
          </Card>
        </article>

        <aside className="space-y-5 lg:sticky lg:top-6 lg:h-fit">
          {lecture.key_terms.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><BookMarked className="h-4 w-4 text-gold" /> Негізгі терминдер</CardTitle></CardHeader>
              <CardBody>
                <dl className="space-y-3.5">
                  {lecture.key_terms.map((t) => (
                    <div key={t.term} className="border-l-2 border-gold/40 pl-3"><dt className="text-[13.5px] font-semibold text-brand">{t.term}</dt><dd className="mt-0.5 text-[13px] leading-relaxed text-ink-muted">{t.definition}</dd></div>
                  ))}
                </dl>
              </CardBody>
            </Card>
          )}
          {attachments.filter((a) => !isVideoFile(a)).length > 0 && (
            <Card>
              <CardHeader><CardTitle>Материалдар</CardTitle></CardHeader>
              <CardBody className="space-y-2">
                {attachments.filter((a) => !isVideoFile(a)).map((a) => (
                  <a key={a.id} href={fileUrl(a.file_path, a.file_name)} target="_blank" rel="noopener" className="row-link flex items-center gap-3">
                    <FileText className="h-5 w-5 shrink-0 text-danger" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold">{a.file_name}</span><span className="text-[11.5px] text-ink-muted">{formatSize(a.size_bytes)}</span></span>
                    <Download className="h-4 w-4 text-ink-muted" />
                  </a>
                ))}
              </CardBody>
            </Card>
          )}
          {assignments.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Puzzle className="h-4 w-4 text-gold" /> Байланысты тапсырмалар</CardTitle></CardHeader>
              <CardBody className="space-y-2">
                {assignments.map((a) => (
                  <Link key={a.id} href={`/gamification/${a.id}`} className="row-link">
                    <p className="text-[13px] font-semibold">{a.title}</p>
                    <p className="text-[11.5px] text-ink-muted">{ACTIVITY_LABELS[a.activity_type]} · +{a.xp_reward} XP</p>
                  </Link>
                ))}
              </CardBody>
            </Card>
          )}
          {cases.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><ClipboardList className="h-4 w-4 text-gold" /> Педагогикалық жағдаяттар</CardTitle></CardHeader>
              <CardBody className="space-y-2">
                {cases.map((c) => (
                  <Link key={c.id} href={`/case-studies/${c.id}`} className="row-link text-[13px] font-semibold">{c.title}</Link>
                ))}
              </CardBody>
            </Card>
          )}
          {linkedHeritage.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Gem className="h-4 w-4 text-gold" /> Ұлттық мұра</CardTitle></CardHeader>
              <CardBody className="space-y-2">
                {linkedHeritage.map((h) => (
                  <Link key={h.id} href={`/heritage#${h.id}`} className="row-link text-[13px] font-semibold">{h.title}</Link>
                ))}
              </CardBody>
            </Card>
          )}
          {lecture.additional_reading.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Қосымша әдебиет</CardTitle></CardHeader>
              <CardBody><ul className="list-disc space-y-1.5 pl-4 text-[13px] text-ink-muted marker:text-gold">{lecture.additional_reading.map((r, i) => <li key={i}>{r}</li>)}</ul></CardBody>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
