"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/client";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Notice } from "@/components/ui/misc";
import { createBoard, type BoardFormState } from "@/lib/actions/reflection-boards";

export function CreateBoardForm({ disabled }: { disabled?: boolean }) {
  const [state, action] = useActionState<BoardFormState, FormData>(createBoard, {});
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-line bg-card p-5 shadow-card">
      <h2 className="text-[15px] font-bold text-ink">Жаңа тақта</h2>
      <Field label="Тақта атауы" htmlFor="rb-title">
        <Input id="rb-title" name="title" required minLength={2} maxLength={160} placeholder="Мысалы: 3 «Ә» сынып · Математика" disabled={disabled} />
      </Field>
      <Field label="Оқушыларға сұрақ" htmlFor="rb-prompt" hint="Міндетті емес. Оқушылар оны пікір жазар алдында көреді.">
        <Textarea id="rb-prompt" name="prompt" maxLength={400} className="min-h-[90px]" placeholder="Бүгінгі сабақта не ұнады? Не қиын болды?" disabled={disabled} />
      </Field>
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <SubmitButton className="w-full" pendingText="Құрылуда…" disabled={disabled}>Тақта құру</SubmitButton>
    </form>
  );
}
