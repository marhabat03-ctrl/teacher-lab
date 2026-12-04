"use client";

import { startTransition, useActionState, useState } from "react";
import { FileUp, Sparkles, X } from "lucide-react";
import { SubmitButton } from "@/components/ui/client";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Notice } from "@/components/ui/misc";
import { createTopic, type SubjectFormState } from "@/lib/actions/subjects";
import { formatBytes, MAX_UPLOAD as MAX_FILE, MAX_UPLOAD_MB, UPLOAD_ACCEPT as ACCEPT, useDirectUpload } from "@/components/uploads/direct-upload";
import { UploadStatus } from "@/components/uploads/upload-status";


export function TopicForm({ courseId, aiReady }: { courseId: string; aiReady: boolean }) {
  const [state, action, saving] = useActionState<SubjectFormState, FormData>(createTopic.bind(null, courseId), {});
  const upload = useDirectUpload("lectures");
  const [files, setFiles] = useState<File[]>([]);
  const [text, setText] = useState("");
  const tooBig = files.find((f) => f.size > MAX_FILE);

  return (
    <form
      action={async (fd) => {
        const uploads = await upload.run(files);
        if (uploads === null) return;
        fd.set("uploads", uploads);
        startTransition(() => action(fd));
      }}
      className="space-y-5 rounded-2xl border border-line bg-card p-5 shadow-card sm:p-7"
    >
      <Field label="Тақырып атауы" htmlFor="topic-title"><Input id="topic-title" name="title" required minLength={3} maxLength={200} placeholder="Мысалы: Оқыту әдістерінің жіктелуі" /></Field>
      <Field label="Қысқаша сипаттама" htmlFor="topic-summary" hint="Міндетті емес. Тақырыптар тізімінде көрсетіледі."><Input id="topic-summary" name="summary" maxLength={500} /></Field>

      <div>
        <p className="mb-1.5 text-[12.5px] font-semibold text-ink">Тақырып материалдары</p>
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong bg-ivory-50 px-4 py-7 text-center transition hover:border-gold-300">
          <FileUp className="h-7 w-7 text-brand" />
          <span className="text-[14px] font-semibold text-ink">Файлдарды таңдаңыз</span>
          <span className="text-[12px] text-ink-muted">PDF, Word, PowerPoint, сурет немесе бейне · әрқайсысы {MAX_UPLOAD_MB} МБ-қа дейін · 10 файлға дейін</span>
          <input
            type="file"
            multiple
            accept={ACCEPT}
            className="sr-only"
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []);
              setFiles((prev) => [...prev, ...picked].slice(0, 10));
              e.target.value = "";
            }}
          />
        </label>
        {files.length > 0 && (
          <ul className="mt-3 space-y-2">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-[13px]">
                <span className="min-w-0 truncate">{f.name} <span className={f.size > MAX_FILE ? "text-danger" : "text-ink-muted"}>· {formatBytes(f.size)}</span></span>
                <button type="button" aria-label={`${f.name} файлын алып тастау`} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="rounded p-1 text-ink-muted hover:bg-ivory"><X className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Field label="Тақырып мәтіні" htmlFor="topic-content" hint="Міндетті емес, бірақ өзін-өзі тексеру сұрақтары осы мәтіннен құрастырылады. Тақырып белгісі: # Атауы, тізім: - элемент.">
        <Textarea id="topic-content" name="content" value={text} onChange={(e) => setText(e.target.value)} className="min-h-[220px]" placeholder="Лекция мәтінін осында жазыңыз немесе қойыңыз" />
      </Field>

      <label className="flex items-start gap-3 rounded-xl border border-line bg-ivory-50 p-4">
        <input type="checkbox" name="autoQuiz" defaultChecked className="mt-1 h-4 w-4 accent-[#203D32]" />
        <span>
          <span className="flex items-center gap-1.5 text-[14px] font-semibold text-ink"><Sparkles className="h-4 w-4 text-gold-600" /> Өзін-өзі тексеру тестін автоматты құрастыру</span>
          <span className="mt-1 block text-[12.5px] leading-relaxed text-ink-muted">
            {aiReady ? "Мәтін бойынша 5 сұрақ (AI) құрастырылады. Мәтін кемінде 200 таңба болуы керек." : "Назар аударыңыз: сайтқа AI кілті әлі қосылмаған, сондықтан тест автоматты құрастырылмайды. Кілт қосылғанда бұл функция іске қосылады."}
            {text.trim().length > 0 && text.trim().length < 200 && <b className="block text-ink"> Мәтін әлі қысқа ({text.trim().length}/200).</b>}
          </span>
        </span>
      </label>

      {tooBig && <Notice tone="error">«{tooBig.name}» {MAX_UPLOAD_MB} МБ-тан үлкен. Оны кішірейтіңіз немесе алып тастаңыз.</Notice>}
      {(upload.error || state.error) && <Notice tone="error">{upload.error ?? state.error}</Notice>}
      <UploadStatus progress={upload.progress} saving={saving} />
      <div className="flex justify-end">
        <SubmitButton disabled={!!tooBig || saving} pendingText="Жүктелуде...">Тақырыпты қосу</SubmitButton>
      </div>
    </form>
  );
}
