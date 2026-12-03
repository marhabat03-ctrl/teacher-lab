"use client";

import { useActionState, useState } from "react";
import { startClassroom } from "@/lib/actions/classroom";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/client";
import { Notice } from "@/components/ui/misc";
import { CLASSROOM_PROFILE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface Scn { id: string; title: string; topic: string; description: string; suggested_objectives: string[]; pupils: { id: string; name: string; profile: string; note: string }[] }

export function ClassroomSetup({ scenarios, methods }: { scenarios: Scn[]; methods: string[] }) {
  const [state, action] = useActionState(startClassroom, {});
  const [sid, setSid] = useState(scenarios[0]?.id ?? "");
  const s = scenarios.find((x) => x.id === sid);
  const [step, setStep] = useState(1);
  return (
    <form action={action} className="space-y-6">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      <ol className="grid grid-cols-3 gap-2 text-[12.5px] font-semibold">
        {["Тақырып", "Мақсаттар", "Әдістер"].map((l, i) => (
          <li key={l}>
            <button type="button" onClick={() => setStep(i + 1)} aria-current={step === i + 1 ? "step" : undefined} className={cn("flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition", step === i + 1 ? "border-forest bg-forest text-ivory shadow-sm" : step > i + 1 ? "border-forest-100 bg-forest-50 text-forest" : "border-line bg-white text-ink-muted hover:border-gold-200")}>
              <span className={cn("num flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold", step === i + 1 ? "bg-gold text-forest-900" : step > i + 1 ? "bg-forest text-ivory" : "bg-ivory text-ink-muted")}>{i + 1}</span>
              <span className="truncate">{l}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className={cn("space-y-4", step !== 1 && "hidden")}>
        <Field label="Сынып сценарийі" htmlFor="scenarioId">
          <Select id="scenarioId" name="scenarioId" value={sid} onChange={(e) => setSid(e.target.value)}>
            {scenarios.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
          </Select>
        </Field>
        {s && (
          <>
            <p className="text-[13.5px] text-ink-muted">{s.description}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {s.pupils.map((p) => (
                <div key={p.id} className="rounded-xl border border-line-soft bg-ivory-50 p-3">
                  <p className="text-[13.5px] font-semibold">{p.name}</p>
                  <p className="text-[12px] text-gold-700">{CLASSROOM_PROFILE_LABELS[p.profile]}</p>
                  <p className="mt-0.5 text-[12px] text-ink-muted">{p.note}</p>
                </div>
              ))}
            </div>
          </>
        )}
        <Field label="Сабақ тақырыбы" htmlFor="topic"><Input id="topic" name="topic" key={sid} defaultValue={s?.topic} required maxLength={200} /></Field>
      </div>
      <div className={cn("space-y-4", step !== 2 && "hidden")}>
        <Field label="Оқу мақсаттары" htmlFor="objectives" hint="Әр мақсатты жаңа жолдан жазыңыз (1–5 мақсат). Өлшенетін етістіктерді қолданыңыз.">
          <Textarea id="objectives" name="objectives" key={sid} rows={5} defaultValue={s?.suggested_objectives.join("\n")} required />
        </Field>
      </div>
      <fieldset className={cn("space-y-3", step !== 3 && "hidden")}>
        <legend className="mb-2 text-[13px] font-semibold">Оқыту әдістері (кемінде біреуі)</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {methods.map((m) => (
            <label key={m} className="flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-[13px] has-[:checked]:border-forest has-[:checked]:bg-forest-50">
              <input type="checkbox" name="methods" value={m} className="accent-forest" /> {m}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex gap-2">
        {step > 1 && <button type="button" onClick={() => setStep(step - 1)} className="h-10 rounded-xl px-4 text-[13.5px] font-semibold text-ink-muted transition hover:bg-forest/[0.06]">Артқа</button>}
        {step < 3 ? <button type="button" onClick={() => setStep(step + 1)} className="h-10 rounded-xl bg-forest px-5 text-[13.5px] font-semibold text-ivory transition hover:bg-forest-600">Келесі</button> : <SubmitButton pendingText="Сынып дайындалуда...">Сабақты бастау</SubmitButton>}
      </div>
    </form>
  );
}
