"use client";

import { startTransition, useActionState, useState } from "react";
import { FileUp, X } from "lucide-react";
import { SubmitButton } from "@/components/ui/client";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice } from "@/components/ui/misc";
import { shareResource, type ShareState } from "@/lib/actions/shared-resources";
import { formatBytes as size, MAX_UPLOAD as MAX_FILE, MAX_UPLOAD_MB, UPLOAD_ACCEPT, useDirectUpload } from "@/components/uploads/direct-upload";
import { UploadStatus } from "@/components/uploads/upload-status";


export function ShareResourceForm({ categories }: { categories: string[] }) {
  const [state, action, saving] = useActionState<ShareState, FormData>(shareResource, {});
  const upload = useDirectUpload("resources");
  const [file, setFile] = useState<File | null>(null);
  return (
    <form
      action={async (fd) => {
        const uploads = await upload.run(file ? [file] : []);
        if (uploads === null) return;
        fd.set("uploads", uploads);
        startTransition(() => action(fd));
      }}
      className="space-y-5 rounded-2xl border border-line bg-card p-5 shadow-card sm:p-7"
    >
      <Field label="Материал атауы" htmlFor="res-title"><Input id="res-title" name="title" required minLength={3} maxLength={200} placeholder="Мысалы: «Сиқырлы қапшық» дидактикалық ойыны" /></Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Санаты" htmlFor="res-cat">
          <Select id="res-cat" name="category" required defaultValue="">
            <option value="" disabled>Таңдаңыз</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </Field>
        <Field label="Сынып / жас тобы" htmlFor="res-grade" hint="Міндетті емес."><Input id="res-grade" name="grade_level" maxLength={60} placeholder="Мысалы: 2-сынып" /></Field>
      </div>
      <Field label="Қысқаша сипаттама" htmlFor="res-desc"><Textarea id="res-desc" name="description" required minLength={10} maxLength={600} className="min-h-[80px]" placeholder="Материал не туралы және қалай пайдалануға болады" /></Field>

      <div>
        <p className="mb-1.5 text-[12.5px] font-semibold text-ink">Файл</p>
        {file ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5 text-[13px]">
            <span className="min-w-0 truncate">{file.name} <span className={file.size > MAX_FILE ? "text-danger" : "text-ink-muted"}>· {size(file.size)}</span></span>
            <button type="button" aria-label="Файлды алып тастау" onClick={() => setFile(null)} className="rounded p-1 text-ink-muted hover:bg-ivory"><X className="h-4 w-4" /></button>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong bg-ivory-50 px-4 py-6 text-center transition hover:border-gold-300">
            <FileUp className="h-7 w-7 text-brand" />
            <span className="text-[14px] font-semibold text-ink">Файлды таңдаңыз</span>
            <span className="text-[12px] text-ink-muted">PDF, Word, PowerPoint, сурет немесе бейне · {MAX_UPLOAD_MB} МБ-қа дейін</span>
            <input type="file" accept={UPLOAD_ACCEPT} className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
        )}
      </div>

      <Field label="Материал мәтіні" htmlFor="res-content" hint="Файл болмаса міндетті. Мысалы: ойынның барысы, сабақ жоспары, кеңестер.">
        <Textarea id="res-content" name="content" className="min-h-[180px]" />
      </Field>
      <Field label="Тегтер" htmlFor="res-tags" hint="Үтірмен бөліп жазыңыз, мысалы: математика, топтық жұмыс"><Input id="res-tags" name="tags" maxLength={300} /></Field>

      {file && file.size > MAX_FILE && <Notice tone="error">Файл {MAX_UPLOAD_MB} МБ-тан үлкен.</Notice>}
      {(upload.error || state.error) && <Notice tone="error">{upload.error ?? state.error}</Notice>}
      <UploadStatus progress={upload.progress} saving={saving} />
      <div className="flex justify-end"><SubmitButton disabled={(!!file && file.size > MAX_FILE) || saving} pendingText="Жүктелуде...">Материалды бөлісу</SubmitButton></div>
    </form>
  );
}
