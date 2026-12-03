"use client";

import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { saveSettings, type ActionState } from "@/lib/actions/admin-extra";
import { Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/client";
import { Notice } from "@/components/ui/misc";

type Level = { level: number; title: string; min_xp: number; description: string };
type Mission = { id: string; title: string; description: string; metric: string; target: number; xp: number };
const METRICS = [["lectures_completed", "Лекция аяқтау"], ["assignments_passed", "Тапсырмадан өту"], ["simulations_completed", "Симуляция аяқтау"], ["cases_submitted", "Кейс жіберу"], ["classroom_completed", "Виртуалды сабақ"]];

export function SettingsForm({ levels: l0, missions: m0 }: { levels: Level[]; missions: Mission[] }) {
  const [levels, setLevels] = useState(l0);
  const [missions, setMissions] = useState(m0);
  const [s, action] = useActionState<ActionState, FormData>(saveSettings, {});
  const upL = (i: number, k: keyof Level, v: string) => setLevels((x) => x.map((r, j) => (j === i ? { ...r, [k]: k === "min_xp" || k === "level" ? Number(v) : v } : r)));
  const upM = (i: number, k: keyof Mission, v: string) => setMissions((x) => x.map((r, j) => (j === i ? { ...r, [k]: k === "target" || k === "xp" ? Number(v) : v } : r)));
  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="levels" value={JSON.stringify(levels)} />
      <input type="hidden" name="missions" value={JSON.stringify(missions)} />
      {s.error && <Notice tone="error">{s.error}</Notice>}
      {s.ok && <Notice tone="success">{s.ok}</Notice>}
      <section>
        <h2 className="mb-3 text-[16px] font-semibold">Деңгейлер</h2>
        <div className="space-y-2">
          {levels.map((l, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-[#e4ecf4] p-3 sm:grid-cols-[1fr_120px_2fr_auto]">
              <Input aria-label="Атауы" value={l.title} onChange={(e) => upL(i, "title", e.target.value)} />
              <Input aria-label="Ең аз XP" type="number" value={l.min_xp} onChange={(e) => upL(i, "min_xp", e.target.value)} />
              <Input aria-label="Сипаттамасы" value={l.description} onChange={(e) => upL(i, "description", e.target.value)} />
              <Button type="button" variant="ghost" size="icon" onClick={() => setLevels((x) => x.filter((_, j) => j !== i))} aria-label="Жою"><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={() => setLevels((x) => [...x, { level: x.length + 1, title: "", min_xp: (x[x.length - 1]?.min_xp ?? 0) + 1000, description: "" }])}><Plus className="h-3.5 w-3.5" /> Деңгей қосу</Button>
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-[16px] font-semibold">Апталық миссиялар</h2>
        <div className="space-y-2">
          {missions.map((m, i) => (
            <div key={i} className="grid gap-2 rounded-xl border border-[#e4ecf4] p-3 sm:grid-cols-[1fr_2fr_180px_80px_80px_auto]">
              <Input aria-label="Атауы" value={m.title} onChange={(e) => upM(i, "title", e.target.value)} />
              <Input aria-label="Сипаттамасы" value={m.description} onChange={(e) => upM(i, "description", e.target.value)} />
              <Select aria-label="Көрсеткіш" value={m.metric} onChange={(e) => upM(i, "metric", e.target.value)}>{METRICS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
              <Input aria-label="Мақсат" type="number" value={m.target} onChange={(e) => upM(i, "target", e.target.value)} />
              <Input aria-label="XP" type="number" value={m.xp} onChange={(e) => upM(i, "xp", e.target.value)} />
              <Button type="button" variant="ghost" size="icon" onClick={() => setMissions((x) => x.filter((_, j) => j !== i))} aria-label="Жою"><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={() => setMissions((x) => [...x, { id: `m-${Date.now().toString(36)}`, title: "", description: "", metric: "assignments_passed", target: 1, xp: 30 }])}><Plus className="h-3.5 w-3.5" /> Миссия қосу</Button>
        </div>
      </section>
      <SubmitButton>Баптауларды сақтау</SubmitButton>
    </form>
  );
}
