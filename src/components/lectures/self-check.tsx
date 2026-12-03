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
        <fieldset key={qi} className="rounded-xl border border-[#efeadf] p-4" disabled={done || pending}>
          <legend className="px-1 text-[13.5px] font-semibold">{qi + 1}. {q.question}</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {q.options.map((o, oi) => {
              const selected = answers[qi] === oi;
              const verdict = result?.results?.[qi];
              return (
                <label key={oi} className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[13.5px] transition",
                  selected ? "border-forest bg-forest-50" : "border-[#e6e0d2] hover:border-sage",
                  selected && verdict === false && "border-[#c9867b] bg-[#fbf0ee]",
                )}>
                  <input type="radio" name={`q${qi}`} className="accent-[#244538]" checked={selected} onChange={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))} />
                  {o}
                  {selected && verdict === true && <CheckCircle2 className="ml-auto h-4 w-4 text-forest" />}
                  {selected && verdict === false && <XCircle className="ml-auto h-4 w-4 text-[#9b3b2f]" />}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      {result && <Notice tone={result.ok ? "success" : "error"}>{result.message}{result.xp ? ` +${result.xp} XP` : ""}{result.achievements?.length ? ` Жаңа жетістік: ${result.achievements.join(", ")}.` : ""}</Notice>}
      {!done && (
        <Button disabled={pending || answers.some((a) => a < 0)} onClick={() => start(async () => setResult(await completeLecture(lectureId, answers)))}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" />} Тексеру және лекцияны аяқтау {xp > 0 && <span className="opacity-80">(+{xp} XP)</span>}
        </Button>
      )}
    </div>
  );
}
