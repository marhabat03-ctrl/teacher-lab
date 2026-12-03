import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { Avatar, PageHeader } from "@/components/ui/misc";
import { Select } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/client";
import { requireRole } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { setUserRole } from "@/lib/actions/admin-extra";
import { ROLE_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { resolveRole } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Пайдаланушылар" };

export default async function UsersPage() {
  const me = await requireRole("admin");
  const [profiles, groups] = await Promise.all([db.select("profiles", { order: { column: "full_name" } }), db.select("groups")]);
  const roles = await Promise.all(profiles.map((p) => resolveRole(p.id)));
  return (
    <div>
      <PageHeader title="Пайдаланушылар мен рөлдер" description="Жаңа тіркелген пайдаланушылар әрқашан «Студент» рөлін алады. Оқытушы және әкімші рөлдерін тек әкімші береді." />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <thead className="border-b border-line bg-ivory-50 text-[10.5px] uppercase tracking-eyebrow text-ink-muted"><tr><th className="py-3 pl-5">Пайдаланушы</th><th>Топ</th><th>Тіркелген</th><th>Рөл</th></tr></thead>
            <tbody className="divide-y divide-line-soft [&>tr]:transition-colors [&>tr:hover]:bg-ivory-50/70">
              {profiles.map((p, i) => (
                <tr key={p.id}>
                  <td className="py-2.5 pl-5"><div className="flex items-center gap-2.5"><Avatar name={p.full_name} color={p.avatar_color} size={30} /><div><p className="font-semibold">{p.full_name}</p><p className="text-[12px] text-ink-muted">{p.email}</p></div></div></td>
                  <td>{groups.find((g) => g.id === p.group_id)?.name ?? "—"}</td>
                  <td className="text-ink-muted">{formatDate(p.created_at)}</td>
                  <td className="pr-5">
                    {p.id === me.id ? <span className="font-semibold">{ROLE_LABELS[roles[i]]} (сіз)</span> : (
                      <form action={setUserRole} className="flex gap-1.5">
                        <input type="hidden" name="userId" value={p.id} />
                        <Select name="role" defaultValue={roles[i]} className="h-8 w-36 text-[12.5px]">{Object.entries(ROLE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
                        <SubmitButton size="sm" variant="outline">Сақтау</SubmitButton>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
