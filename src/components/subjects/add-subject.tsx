"use client";

import { useActionState, useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/client";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Notice } from "@/components/ui/misc";
import { createSubject, type SubjectFormState } from "@/lib/actions/subjects";

/** «Пән қосу» button with a small dialog (teachers and administrators). */
export function AddSubjectButton({ shared }: { shared: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<SubjectFormState, FormData>(createSubject, {});
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Пән қосу</Button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="add-subject-title" className="w-full max-w-lg rounded-2xl border border-line bg-card p-6 shadow-lift" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 id="add-subject-title" className="text-[19px] font-bold text-ink">Жаңа пән</h2>
                <p className="mt-1 text-[13px] text-ink-muted">{shared ? "Әкімші қосқан пән барлық пайдаланушыларға көрінеді." : "Пән сізге және сіздің топтарыңыздағы студенттерге көрінеді."}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Жабу" className="rounded-lg p-1.5 text-ink-muted hover:bg-ivory"><X className="h-5 w-5" /></button>
            </div>
            <form action={action} className="space-y-4">
              <Field label="Пән атауы" htmlFor="subject-title"><Input id="subject-title" name="title" required minLength={3} maxLength={150} placeholder="Мысалы: Педагогика тарихы" autoFocus /></Field>
              <Field label="Қысқаша сипаттама" htmlFor="subject-desc" hint="Міндетті емес."><Textarea id="subject-desc" name="description" maxLength={600} placeholder="Пәннің мақсаты мен негізгі мазмұны" /></Field>
              {state.error && <Notice tone="error">{state.error}</Notice>}
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setOpen(false)}>Болдырмау</Button>
                <SubmitButton pendingText="Сақталуда...">Пәнді қосу</SubmitButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
