"use client";

import { useActionState } from "react";
import { submitDiagnostic } from "@/lib/actions/diagnostics";
import { SubmitButton } from "@/components/ui/client";
import { Notice } from "@/components/ui/misc";
import { Textarea } from "@/components/ui/form";
import { COMPETENCIES } from "@/lib/constants";
import type { DiagnosticItem } from "@/types/db";

export function DiagnosticForm({ id, items }: { id: string; items: DiagnosticItem[] }) {
  const [state, action] = useActionState(submitDiagnostic.bind(null, id), {});
  return (
    <form action={action} className="space-y-4">
      {items.map((item, i) => (
        <fieldset key={item.id} className="relative rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
          <span className="num absolute -left-px top-6 h-8 w-[3px] rounded-r-full bg-gold" aria-hidden />
          <legend className="sr-only">{i + 1}-сұрақ</legend>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-eyebrow text-gold-600">{COMPETENCIES.find((c) => c.key === item.competency)?.label}</p>
          <p className="mb-3 text-[14.5px] font-semibold">{i + 1}. {item.prompt}</p>
          {item.type === "open" ? (
            <Textarea name={item.id} rows={4} required maxLength={3000} placeholder="Жауабыңызды жазыңыз..." aria-label={item.prompt} />
          ) : (
            <div className={item.type === "likert" ? "grid gap-2 sm:grid-cols-5" : "grid gap-2"}>
              {item.options?.map((o, oi) => (
                <label key={oi} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-3 py-2.5 text-[13.5px] transition hover:border-gold-200 has-[:checked]:border-forest has-[:checked]:bg-forest-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gold">
                  <input type="radio" name={item.id} value={oi} required className="accent-forest" /> {o}
                </label>
              ))}
            </div>
          )}
        </fieldset>
      ))}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton size="lg" pendingText="Нәтиже есептелуде...">Аяқтау және нәтижені көру</SubmitButton>
    </form>
  );
}
