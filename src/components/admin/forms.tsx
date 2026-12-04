"use client";

import { startTransition, useActionState, useState } from "react";
import { MAX_UPLOAD, MAX_UPLOAD_MB, UPLOAD_ACCEPT, useDirectUpload } from "@/components/uploads/direct-upload";
import { UploadStatus } from "@/components/uploads/upload-status";
import { assignToGroup, attemptFeedback, caseFeedback, createGroup, uploadLectureAttachment, uploadResourceFile, type ActionState } from "@/lib/actions/admin-extra";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/client";
import { Notice } from "@/components/ui/misc";

function Msg({ s }: { s: ActionState }) {
  return <>{s.error && <Notice tone="error">{s.error}</Notice>}{s.ok && <Notice tone="success">{s.ok}</Notice>}</>;
}

export function UploadForm({ kind, id }: { kind: "lecture" | "resource"; id: string }) {
  const fn = kind === "lecture" ? uploadLectureAttachment : uploadResourceFile;
  const [s, action, saving] = useActionState<ActionState, FormData>(fn.bind(null, id), {});
  const upload = useDirectUpload(kind === "lecture" ? "lectures" : "resources");
  const [file, setFile] = useState<File | null>(null);
  return (
    <form
      action={async (fd) => {
        if (!file) return;
        const uploads = await upload.run([file]);
        if (uploads === null) return;
        fd.delete("file");
        fd.set("uploads", uploads);
        startTransition(() => action(fd));
      }}
      className="space-y-3"
    >
      <Msg s={s} />
      {upload.error && <Notice tone="error">{upload.error}</Notice>}
      {file && file.size > MAX_UPLOAD && <Notice tone="error">Файл {MAX_UPLOAD_MB} МБ-тан үлкен.</Notice>}
      <div className="flex flex-wrap items-center gap-3">
        <input type="file" name="file" required accept={UPLOAD_ACCEPT} onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-[13px] file:mr-3 file:rounded-lg file:border-0 file:bg-surface file:px-3 file:py-2 file:text-[13px] file:font-semibold" aria-label="Файл" />
        <SubmitButton size="sm" disabled={saving || (!!file && file.size > MAX_UPLOAD)} pendingText="Жүктелуде...">Жүктеу</SubmitButton>
      </div>
      <UploadStatus progress={upload.progress} saving={saving} />
      <p className="text-[12px] text-ink-muted">PDF, DOC(X), PPT(X), PNG, JPG, MP4 — {MAX_UPLOAD_MB} МБ-қа дейін.</p>
    </form>
  );
}

export function AssignForm({ assignmentId, groups }: { assignmentId: string; groups: { id: string; name: string }[] }) {
  const [s, action] = useActionState<ActionState, FormData>(assignToGroup.bind(null, assignmentId), {});
  return (
    <form action={action} className="space-y-3">
      <Msg s={s} />
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Топ"><Select name="groupId" required defaultValue="">{[<option key="" value="">— Топ —</option>, ...groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)]}</Select></Field>
        <Field label="Мерзімі"><Input type="date" name="dueDate" /></Field>
        <SubmitButton>Тағайындау</SubmitButton>
      </div>
    </form>
  );
}

export function FeedbackForm({ kind, id, initial }: { kind: "attempt" | "case"; id: string; initial?: string | null }) {
  const [s, action] = useActionState<ActionState, FormData>(kind === "attempt" ? attemptFeedback : caseFeedback, {});
  return (
    <form action={action} className="mt-2 space-y-2">
      <input type="hidden" name="id" value={id} />
      <Textarea name="feedback" rows={2} defaultValue={initial ?? ""} placeholder="Студентке пікір..." maxLength={2000} className="min-h-[64px]" aria-label="Пікір" />
      <div className="flex items-center gap-2"><SubmitButton size="sm" variant="outline">Пікірді сақтау</SubmitButton>{s.ok && <span className="text-[12px] text-brand">{s.ok}</span>}{s.error && <span className="text-[12px] text-danger">{s.error}</span>}</div>
    </form>
  );
}

export function GroupForm({ teachers }: { teachers?: { id: string; name: string }[] }) {
  const [s, action] = useActionState<ActionState, FormData>(createGroup, {});
  return (
    <form action={action} className="space-y-3">
      <Msg s={s} />
      <div className="grid gap-3 sm:grid-cols-[1fr_100px_auto] sm:items-end">
        <Field label="Топ атауы"><Input name="name" required maxLength={60} placeholder="БББП-23-1" /></Field>
        <Field label="Курс"><Input name="year" type="number" min={1} max={6} defaultValue={1} required /></Field>
        <SubmitButton>Құру</SubmitButton>
      </div>
      {teachers && (
        <Field label="Топ жетекшісі (оқытушы)"><Select name="teacherId" defaultValue="">{[<option key="" value="">— Мен —</option>, ...teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)]}</Select></Field>
      )}
    </form>
  );
}
