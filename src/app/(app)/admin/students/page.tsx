import type { Metadata } from "next";
import Link from "next/link";
import { Download, Users } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, EmptyState, PageHeader } from "@/components/ui/misc";
import { Select } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/client";
import { GroupForm } from "@/components/admin/forms";
import { requireRole, managedGroupIds } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { studentRows } from "@/lib/admin-queries";
import { setStudentGroup } from "@/lib/actions/admin-extra";
import { relativeTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Студенттер мен топтар" };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ group?: string; welcome?: string }> }) {
  const user = await requireRole("teacher", "admin");
  const { group, welcome } = await searchParams;
  const [rows, groupIds, allGroups, roles, profiles] = await Promise.all([
    studentRows(user), managedGroupIds(user), db.select("groups", { order: { column: "name" } }), db.select("user_roles"), db.select("profiles"),
  ]);
  const groups = allGroups.filter((g) => groupIds.includes(g.id));
  const list = group ? rows.filter((r) => r.groupId === group) : rows;
  const staffIds = new Set(roles.filter((r) => r.role !== "student").map((r) => r.user_id));
  const unassigned = profiles.filter((p) => !p.group_id && !staffIds.has(p.id));
  const teachers = user.role === "admin" ? profiles.filter((p) => roles.some((r) => r.user_id === p.id && r.role === "teacher")).map((p) => ({ id: p.id, name: p.full_name })) : undefined;

  return (
    <div className="space-y-6">
      <PageHeader title="Студенттер мен топтар" description="Студенттердің прогресі, нәтижелері және топтарды басқару. Сіз тек өз топтарыңыздың студенттерін көресіз."
        actions={<a href="/api/admin/export?type=students" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line-strong bg-card px-4 text-sm font-semibold hover:border-sage"><Download className="h-4 w-4" /> CSV экспорт</a>} />
      {user.role === "teacher" && (welcome || groups.length === 0) && (
        <Card className="border-gold-200 bg-gold-50/60">
          <CardBody className="p-5 sm:p-6">
            <p className="eyebrow mb-2">Оқытушы ретінде бастау</p>
            <ol className="ml-5 list-decimal space-y-1.5 text-[14px] leading-relaxed text-ink">
              <li><b>Өз тобыңызды құрыңыз</b> («Жаңа топ» бөлімінде). Студенттер тіркелгенде осы топты таңдайды.</li>
              <li><Link href="/admin/content/courses/new" className="font-semibold text-brand underline-offset-2 hover:underline">Пән қосыңыз</Link>, содан кейін оған <Link href="/admin/content/lectures/new" className="font-semibold text-brand underline-offset-2 hover:underline">лекциялар</Link> мен ойын тапсырмаларын жариялаңыз.</li>
              <li>Сіздің пәндеріңіз бен лекцияларыңыз <b>тек сіздің топтарыңыздағы</b> студенттерге көрінеді. Ортақ кітапханадағы материалдарды «Шаблон ретінде алу» арқылы көшіріп, өзгерте аласыз.</li>
            </ol>
          </CardBody>
        </Card>
      )}
      <div className="grid gap-4 md:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader><CardTitle>Топтар</CardTitle></CardHeader>
          <CardBody className="flex flex-wrap gap-2">
            <Link href="/admin/students" className={`rounded-xl border px-4 py-2.5 text-[13px] font-semibold ${!group ? "border-forest bg-forest-50" : "border-line"}`}>Барлық топтар ({rows.length})</Link>
            {groups.map((g) => (
              <Link key={g.id} href={`/admin/students?group=${g.id}`} className={`rounded-xl border px-4 py-2.5 text-[13px] font-semibold ${group === g.id ? "border-forest bg-forest-50" : "border-line"}`}>
                {g.name} · {g.year}-курс ({rows.filter((r) => r.groupId === g.id).length})
              </Link>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader><CardTitle>Жаңа топ</CardTitle></CardHeader>
          <CardBody><GroupForm teachers={teachers} /></CardBody>
        </Card>
      </div>

      {list.length === 0 ? <EmptyState icon={Users} title="Студенттер жоқ" description="Студенттер тіркелу кезінде топты таңдайды немесе төменнен топқа қоса аласыз." /> : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-[13px]">
              <thead className="border-b border-line bg-ivory-50 text-[10.5px] uppercase tracking-eyebrow text-ink-muted">
                <tr>{["Студент", "Топ", "XP", "Лекция", "Тапсырма", "Симуляция (орт.)", "Кейс", "Диагностика", "Белсенділік", "Топқа ауыстыру"].map((h) => <th key={h} className="px-3 py-3 font-semibold first:pl-5">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-line-soft [&>tr]:transition-colors [&>tr:hover]:bg-ivory-50/70">
                {list.map((r) => (
                  <tr key={r.id} className="hover:bg-canvas/40">
                    <td className="py-2.5 pl-5 pr-3"><Link href={`/admin/students/${r.id}`} className="flex items-center gap-2.5 font-semibold hover:text-brand"><Avatar name={r.name} color={r.color} size={30} />{r.name}</Link></td>
                    <td className="px-3">{r.group}</td>
                    <td className="px-3 font-bold text-brand">{r.xp}</td>
                    <td className="px-3">{r.lectures}</td>
                    <td className="px-3">{r.passed}</td>
                    <td className="px-3">{r.simulations} {r.avgSim !== null && <span className="text-ink-muted">({r.avgSim})</span>}</td>
                    <td className="px-3">{r.cases}</td>
                    <td className="px-3">{r.initial ?? "—"}{r.final !== null && <> → <b className={r.final >= (r.initial ?? 0) ? "text-brand" : "text-danger"}>{r.final}</b></>}</td>
                    <td className="px-3 text-ink-muted">{r.lastActive ? relativeTime(r.lastActive) : "—"}</td>
                    <td className="px-3">
                      <form action={setStudentGroup} className="flex gap-1">
                        <input type="hidden" name="studentId" value={r.id} />
                        <Select name="groupId" defaultValue={r.groupId ?? ""} className="h-8 w-32 text-[12px]">{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</Select>
                        <SubmitButton size="sm" variant="outline">OK</SubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {unassigned.length > 0 && groups.length > 0 && (
        <Card>
          <CardHeader><div><CardTitle>Топқа бекітілмеген студенттер</CardTitle><CardDescription>Оларды өз топтарыңызға қосуға болады</CardDescription></div></CardHeader>
          <CardBody className="space-y-2">
            {unassigned.map((p) => (
              <form key={p.id} action={setStudentGroup} className="flex flex-wrap items-center gap-2 rounded-xl border border-line-soft p-2.5">
                <input type="hidden" name="studentId" value={p.id} />
                <Avatar name={p.full_name} color={p.avatar_color} size={28} />
                <span className="flex-1 text-[13px] font-semibold">{p.full_name} <span className="font-normal text-ink-muted">{p.email}</span></span>
                <Select name="groupId" className="h-8 w-40 text-[12px]">{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</Select>
                <SubmitButton size="sm">Қосу</SubmitButton>
              </form>
            ))}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
