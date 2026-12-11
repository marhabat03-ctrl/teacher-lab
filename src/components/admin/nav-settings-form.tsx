"use client";

import { useActionState } from "react";
import { RotateCcw } from "lucide-react";
import { resetNavSettings, saveNavSettings, type ActionState } from "@/lib/actions/admin-extra";
import { Input } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/client";
import { Notice } from "@/components/ui/misc";

export interface NavRow { href: string; defaultLabel: string; label: string; defaultShort?: string; short?: string; hidden: boolean; position: number; locked: boolean; group: string }

export function NavSettingsForm({ rows, groups }: { rows: NavRow[]; groups: { key: string; defaultLabel: string; label: string }[] }) {
  const [s, action] = useActionState<ActionState, FormData>(saveNavSettings, {});
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-5">
        {s.error && <Notice tone="error">{s.error}</Notice>}
        {s.ok && <Notice tone="success">{s.ok}</Notice>}
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="border-b border-line bg-ivory-50 text-[10.5px] uppercase tracking-eyebrow text-ink-muted">
              <tr><th className="px-3 py-2.5">Реті</th><th className="px-3 py-2.5">Мәзірдегі атауы</th><th className="px-3 py-2.5">Телефондағы қысқа атауы</th><th className="px-3 py-2.5 text-center">Жасыру</th></tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {rows.map((r) => (
                <tr key={r.href}>
                  <td className="w-[76px] px-3 py-2"><Input name={`position:${r.href}`} type="number" min={1} max={99} defaultValue={r.position} className="h-9 w-[60px] px-2" aria-label={`${r.defaultLabel}: реті`} /></td>
                  <td className="px-3 py-2">
                    <Input name={`label:${r.href}`} defaultValue={r.label} maxLength={40} className="h-9" aria-label={`${r.defaultLabel}: атауы`} />
                    <p className="mt-1 text-[11px] text-ink-soft">Бастапқы: {r.defaultLabel} · <span className="font-mono">{r.href}</span></p>
                  </td>
                  <td className="w-[170px] px-3 py-2"><Input name={`short:${r.href}`} defaultValue={r.short ?? ""} placeholder={r.defaultShort ?? "—"} maxLength={12} className="h-9" aria-label={`${r.defaultLabel}: қысқа атауы`} /></td>
                  <td className="w-[80px] px-3 py-2 text-center">
                    {r.locked ? <span className="text-[11px] text-ink-soft" title="Бұл бөлімді жасыруға болмайды">—</span> : <input type="checkbox" name={`hidden:${r.href}`} defaultChecked={r.hidden} className="h-4 w-4 accent-forest" aria-label={`${r.defaultLabel}: жасыру`} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <p className="mb-2 text-[13px] font-semibold">Мәзір топтарының атаулары</p>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {groups.map((g) => (
              <label key={g.key} className="text-[12px] text-ink-muted">{g.defaultLabel}
                <Input name={`group:${g.key}`} defaultValue={g.label} maxLength={30} className="mt-1 h-9" />
              </label>
            ))}
          </div>
        </div>
        <SubmitButton pendingText="Сақталуда...">Мәзірді сақтау</SubmitButton>
      </form>
      <form action={resetNavSettings}>
        <button type="submit" className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-muted hover:text-brand"><RotateCcw className="h-3.5 w-3.5" /> Бастапқы мәзірге қайтару</button>
      </form>
    </div>
  );
}
