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
      <ol className="flex flex-wrap gap-2 text-[12.5px] font-semibold">
        {["Тақырып", "Мақсаттар", "Әдістер"].map((l, i) => (
          <li key={l}><button type="button" onClick={() => setStep(i + 1)} className={cn("rounded-full px-3 py-1", step === i + 1 ? "bg-forest text-white" : "bg-white text-ink-muted border border-[#dbe5ef]")}>{i + 1}. {l}</button></li>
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
                <div key={p.id} className="rounded-xl border border-[#e4ecf4] bg-canvas/50 p-3">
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
            <label key={m} className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#dbe5ef] bg-white px-3 py-2.5 text-[13px] has-[:checked]:border-forest has-[:checked]:bg-forest-50">
              <input type="checkbox" name="methods" value={m} className="accent-[#244538]" /> {m}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex gap-2">
        {step > 1 && <button type="button" onClick={() => setStep(step - 1)} className="h-10 rounded-xl px-4 text-sm font-semibold text-ink-muted hover:bg-surface/60">Артқа</button>}
        {step < 3 ? <button type="button" onClick={() => setStep(step + 1)} className="h-10 rounded-xl bg-forest px-5 text-sm font-semibold text-white">Келесі</button> : <SubmitButton pendingText="Сынып дайындалуда...">Сабақты бастау</SubmitButton>}
      </div>
    </form>
  );
}
