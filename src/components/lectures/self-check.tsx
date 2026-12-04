"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { completeLecture, type SelfCheckResult } from "@/lib/actions/lectures";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export function SelfCheck({ lectureId, questions, completed, xp }: { lectureId: string; questions: { question: string; options: string[] }[]; completed: boolean; xp: number }) {
  const [answers, setAnswers] = useState<number[]>(questions.map(() => -1));
  const [result, setResult] = useState<SelfCheckResult | null>(null);
  const [pending, start] = useTransition();
  const done = completed || (result?.ok ?? false);

  if (completed && !result) {
    return <Notice tone="success">Бұл лекцияны өзін-өзі тексерумен сәтті аяқтадыңыз.</Notice>;
  }

  return (
    <div className="space-y-5">
      {questions.map((q, qi) => (
        <fieldset key={qi} className="rounded-2xl border border-line-soft bg-ivory-50 p-4 sm:p-5" disabled={done || pending}>
          <legend className="rounded-full bg-card px-2.5 py-0.5 text-[13.5px] font-semibold shadow-sm ring-1 ring-line">{qi + 1}. {q.question}</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {q.options.map((o, oi) => {
              const selected = answers[qi] === oi;
              const verdict = result?.results?.[qi];
              return (
                <label key={oi} className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[13.5px] transition",
                  selected ? "border-forest bg-forest-50" : "border-line bg-card hover:border-gold-200",
                  selected && verdict === false && "border-danger-400 bg-danger-50",
                )}>
                  <input type="radio" name={`q${qi}`} className="accent-forest" checked={selected} onChange={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))} />
                  {o}
                  {selected && verdict === true && <CheckCircle2 className="ml-auto h-4 w-4 text-brand" />}
                  {selected && verdict === false && <XCircle className="ml-auto h-4 w-4 text-danger" />}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      {result && <Notice tone={result.ok ? "success" : "error"}>{result.message}{result.xp ? ` +${result.xp} XP` : ""}{result.achievements?.length ? ` Жаңа жетістік: ${result.achievements.join(", ")}.` : ""}</Notice>}
      {!done && (
        <Button disabled={pending || answers.some((a) => a < 0)} onClick={() => start(async () => setResult(await completeLecture(lectureId, answers)))}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} {questions.length ? "Тексеру және тақырыпты аяқтау" : "Тақырыпты аяқтау"} {xp > 0 && <span className="opacity-80">(+{xp} XP)</span>}
        </Button>
      )}
    </div>
  );
}
