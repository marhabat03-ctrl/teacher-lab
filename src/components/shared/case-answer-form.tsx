"use client";

import { useActionState, useState } from "react";
import { submitCase, type CaseFormState } from "@/lib/actions/cases";
import { Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/client";
import { Notice } from "@/components/ui/misc";
import { wordCount } from "@/lib/utils";

export function CaseAnswerForm({ caseId }: { caseId: string }) {
  const [state, action] = useActionState<CaseFormState, FormData>(submitCase.bind(null, caseId), {});
  const [text, setText] = useState("");
  return (
    <form action={action} className="space-y-3">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.submissionId && <Notice tone="success">Жауап жіберілді және талданды.{state.xp ? ` +${state.xp} XP` : ""} Нәтиже төменде көрсетілген.</Notice>}
      {state.notice && <Notice tone="warning">{state.notice}</Notice>}
      <Textarea name="answer" rows={10} value={text} onChange={(e) => setText(e.target.value)} maxLength={6000} required minLength={80}
        placeholder="Мәселені анықтаңыз, шешіміңізді қадамдарға бөліп жазыңыз және оны педагогикалық тұрғыдан негіздеңіз..." aria-label="Жауап" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[12px] text-ink-muted">{wordCount(text)} сөз · кемінде 80 таңба</span>
        <SubmitButton pendingText="Талдануда...">Жіберу және талдау алу</SubmitButton>
      </div>
    </form>
  );
}
