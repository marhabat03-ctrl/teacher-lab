"use client";

import { useActionState, useState } from "react";
import { Send } from "lucide-react";
import { replyFeedback, sendFeedback, type FeedbackState } from "@/lib/actions/feedback";
import { FEEDBACK_CATEGORIES } from "@/lib/feedback";
import { Field, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/client";
import { Notice } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export function FeedbackForm() {
  const [s, action] = useActionState<FeedbackState, FormData>(sendFeedback, {});
  const [category, setCategory] = useState<string>(FEEDBACK_CATEGORIES[0]);
  return (
    <form action={action} className="space-y-5">
      {s.error && <Notice tone="error">{s.error}</Notice>}
      {s.ok && <Notice tone="success">{s.ok}</Notice>}
      <fieldset>
        <legend className="mb-2 text-[13px] font-semibold text-ink">Хабарлама түрі</legend>
        <div className="flex flex-wrap gap-2">
          {FEEDBACK_CATEGORIES.map((c) => (
            <label key={c} className={cn("chip cursor-pointer", category === c ? "chip-active" : "chip-idle")}>
              <input type="radio" name="category" value={c} checked={category === c} onChange={() => setCategory(c)} className="sr-only" />{c}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Хабарламаңыз" htmlFor="message" hint="Кемінде 10, ең көбі 2000 таңба.">
        <Textarea id="message" name="message" rows={7} minLength={10} maxLength={2000} required placeholder="Ұсынысыңызды, пікіріңізді немесе байқаған қатені жазыңыз..." />
      </Field>
      <label className="flex items-start gap-2.5 text-[13.5px] text-ink-muted">
        <input type="checkbox" name="anonymous" className="mt-0.5 h-4 w-4 accent-forest" />
        <span>Анонимді жіберу — атым көрсетілмесін<span className="block text-[12px] text-ink-soft">Бұл жағдайда әкімшілік сізге жауап бере алмайды.</span></span>
      </label>
      <SubmitButton pendingText="Жіберілуде..."><Send className="h-4 w-4" /> Жіберу</SubmitButton>
    </form>
  );
}

export function ReplyForm({ id }: { id: string }) {
  const [s, action] = useActionState<FeedbackState, FormData>(replyFeedback, {});
  if (s.ok) return <Notice tone="success" className="mt-3">{s.ok}</Notice>;
  return (
    <form action={action} className="mt-3 space-y-2">
      {s.error && <Notice tone="error">{s.error}</Notice>}
      <input type="hidden" name="id" value={id} />
      <Textarea name="reply" rows={3} maxLength={2000} required placeholder="Жауабыңыз «Сайт әкімшілігі» атынан жіберіледі..." aria-label="Жауап" />
      <SubmitButton size="sm" pendingText="Жіберілуде...">Жауап беру</SubmitButton>
    </form>
  );
}
