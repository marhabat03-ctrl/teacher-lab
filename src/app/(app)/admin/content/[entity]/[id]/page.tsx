import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, FileText, Play, Trash2 } from "lucide-react";
import { EntityForm } from "@/components/admin/entity-form";
import { QuestionEditor } from "@/components/admin/question-editor";
import { AssignForm, UploadForm } from "@/components/admin/forms";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Notice } from "@/components/ui/misc";
import { LinkButton } from "@/components/ui/button";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/client";
import { requireRole, canManage, managedGroupIds } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/auth/session";
import { ENTITIES } from "@/lib/content/entities";
import { loadOptions } from "@/lib/admin-options";
import { deleteEntity } from "@/lib/actions/admin";
import { deleteLectureAttachment, removeResourceFile, removeTarget } from "@/lib/actions/admin-extra";
import { startSimulation } from "@/lib/actions/simulations";
import { formatDate } from "@/lib/utils";
import { formatSize, fileUrl } from "@/lib/storage";

export default async function EditContent({ params, searchParams }: { params: Promise<{ entity: string; id: string }>; searchParams: Promise<{ created?: string; copied?: string; needCourse?: string }> }) {
  const user = await requireRole("teacher", "admin");
  const { entity, id } = await params;
  const { created, copied, needCourse } = await searchParams;
  const def = ENTITIES[entity];
  if (!def) notFound();
  const isNew = id === "new";
  const row = isNew ? null : ((await db.findOne(def.table, { id })) as Record<string, unknown> | null);
  if (!isNew && !row) notFound();
  if (row && !canManage(user, (row[def.ownerField] as string) ?? null)) {
    return <Notice tone="error">Бұл жазбаны өзгертуге рұқсатыңыз жоқ.</Notice>;
  }
  const options = await loadOptions(user);
  const initial = row ?? def.defaults;
  const title = row ? String(row[def.titleField]) : `Жаңа ${def.label.toLowerCase()}`;

  return (
    <div className="space-y-6">
      <Link href={def.path} className="inline-flex items-center gap-2 rounded-full border border-line bg-card/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-brand"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> {def.plural}</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] font-bold">{title}</h1>
        {row && def.publicPath && row.status === "published" && <LinkButton href={def.publicPath(id)} variant="outline" size="sm"><Eye className="h-3.5 w-3.5" /> Студент ретінде қарау</LinkButton>}
      </div>
      {needCourse && <Notice tone="info">Лекцияны көшіру үшін алдымен өз пәніңізді құрыңыз. Ол тек сіздің топтарыңыздағы студенттерге көрінеді.</Notice>}
      {entity === "courses" && isNew && user.role === "teacher" && !needCourse && <Notice tone="info">Бұл пән және оның лекциялары тек сіздің топтарыңыздағы студенттерге көрінеді.</Notice>}
      {copied && <Notice tone="success">Шаблоннан өз көшірмеңіз жасалды (жоба күйінде). Атауын, сұрақтарын өзгертіп, дайын болғанда «Жарияланған» күйін таңдап сақтаңыз. Түпнұсқа өзгермейді.</Notice>}
      {created && <Notice tone="success">Жазба құрылды. {entity === "assignments" ? "Енді төменде сұрақтарды қосыңыз." : ""}</Notice>}

      <Card><CardBody className="p-6 sm:p-7"><EntityForm entity={entity} id={isNew ? null : id} initial={initial} options={options} status={row ? String(row.status) : "draft"} /></CardBody></Card>

      {row && entity === "lectures" && <LectureAttachments lectureId={id} />}
      {row && entity === "assignments" && <AssignmentExtras assignmentId={id} user={user} />}
      {row && entity === "resources" && (
        <Card>
          <CardHeader><div><CardTitle>Ресурс файлы</CardTitle><CardDescription>Студенттер жүктеп ала алатын файл</CardDescription></div></CardHeader>
          <CardBody className="space-y-4">
            {row.file_path ? (
              <div className="flex items-center gap-3 rounded-xl border border-line-soft p-3">
                <FileText className="h-5 w-5 text-danger" />
                <a href={fileUrl(String(row.file_path), String(row.file_name))} className="flex-1 truncate text-[13px] font-semibold hover:text-brand">{String(row.file_name)} <span className="text-ink-muted">({formatSize(Number(row.file_size))})</span></a>
                <form action={removeResourceFile}><input type="hidden" name="id" value={id} /><SubmitButton size="sm" variant="ghost"><Trash2 className="h-3.5 w-3.5" /></SubmitButton></form>
              </div>
            ) : <p className="text-[13px] text-ink-muted">Файл жүктелмеген.</p>}
            <UploadForm kind="resource" id={id} />
          </CardBody>
        </Card>
      )}
      {row && entity === "scenarios" && (
        <Card>
          <CardHeader><div><CardTitle>Ботты тексеру</CardTitle><CardDescription>Сценарийді студент ретінде сынап көріңіз (жобада да жұмыс істейді, статистикаға кірмейді).</CardDescription></div></CardHeader>
          <CardBody>
            <form action={startSimulation}><input type="hidden" name="scenarioId" value={id} /><input type="hidden" name="preview" value="1" /><SubmitButton variant="gold"><Play className="h-4 w-4" /> Алдын ала тексеру</SubmitButton></form>
          </CardBody>
        </Card>
      )}

      {row && (
        <Card className="border-danger-200">
          <CardHeader><div><CardTitle>Жою</CardTitle><CardDescription>Студент нәтижелері бар болса, жазба жойылмай мұрағатталады.</CardDescription></div></CardHeader>
          <CardBody>
            <form action={deleteEntity.bind(null, entity, id)}><ConfirmSubmit label="Жою" size="sm" variant="outline" /></form>
          </CardBody>
        </Card>
      )}
    </div>
  );
}

async function LectureAttachments({ lectureId }: { lectureId: string }) {
  const atts = await db.select("lecture_attachments", { where: { lecture_id: lectureId }, order: { column: "created_at" } });
  return (
    <Card>
      <CardHeader><div><CardTitle>Тіркемелер (PDF, бейне, презентация)</CardTitle><CardDescription>Файлдар қорғалған сілтеме арқылы тек жүйеге кірген пайдаланушыларға беріледі</CardDescription></div></CardHeader>
      <CardBody className="space-y-4">
        {atts.length === 0 ? <p className="text-[13px] text-ink-muted">Тіркеме жоқ.</p> : (
          <ul className="space-y-2">
            {atts.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-xl border border-line-soft p-3">
                <FileText className="h-5 w-5 text-danger" />
                <a href={fileUrl(a.file_path, a.file_name)} className="flex-1 truncate text-[13px] font-semibold hover:text-brand">{a.file_name} <span className="text-ink-muted">({formatSize(a.size_bytes)})</span></a>
                <form action={deleteLectureAttachment}><input type="hidden" name="id" value={a.id} /><SubmitButton size="sm" variant="ghost" aria-label="Жою"><Trash2 className="h-3.5 w-3.5" /></SubmitButton></form>
              </li>
            ))}
          </ul>
        )}
        <UploadForm kind="lecture" id={lectureId} />
      </CardBody>
    </Card>
  );
}

async function AssignmentExtras({ assignmentId, user }: { assignmentId: string; user: SessionUser }) {
  const [questions, targets, groups] = await Promise.all([
    db.select("assignment_questions", { where: { assignment_id: assignmentId }, order: { column: "position" } }),
    db.select("assignment_targets", { where: { assignment_id: assignmentId } }),
    db.select("groups", { order: { column: "name" } }),
  ]);
  const managed = await managedGroupIds(user);
  return (
    <>
      <Card>
        <CardHeader><div><CardTitle>Сұрақтар</CardTitle><CardDescription>Тапсырма түріне сай сұрақтар. Дұрыс жауаптар студентке ешқашан жіберілмейді — тексеру серверде жүреді.</CardDescription></div></CardHeader>
        <CardBody><QuestionEditor assignmentId={assignmentId} initial={questions.map((q) => ({ type: q.type, prompt: q.prompt, explanation: q.explanation, points: q.points, payload: q.payload, answer: q.answer }))} /></CardBody>
      </Card>
      <Card>
        <CardHeader><div><CardTitle>Топқа тағайындау</CardTitle><CardDescription>Тағайындалған тапсырма студенттердің «Күтудегі тапсырмалар» тізіміне түседі</CardDescription></div></CardHeader>
        <CardBody className="space-y-4">
          {targets.length > 0 && (
            <ul className="space-y-2">
              {targets.map((t) => (
                <li key={t.id} className="flex items-center justify-between rounded-xl bg-canvas px-4 py-2.5 text-[13px]">
                  <span><b>{groups.find((g) => g.id === t.group_id)?.name}</b> · мерзімі: {formatDate(t.due_date)}</span>
                  {managed.includes(t.group_id) && <form action={removeTarget}><input type="hidden" name="id" value={t.id} /><SubmitButton size="sm" variant="ghost">Алып тастау</SubmitButton></form>}
                </li>
              ))}
            </ul>
          )}
          <AssignForm assignmentId={assignmentId} groups={groups.filter((g) => managed.includes(g.id)).map((g) => ({ id: g.id, name: g.name }))} />
        </CardBody>
      </Card>
    </>
  );
}
