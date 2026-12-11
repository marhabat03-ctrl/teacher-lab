import type { Metadata } from "next";
import { Settings2 } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Notice, PageHeader } from "@/components/ui/misc";
import { LinkButton } from "@/components/ui/button";
import { CompetencyRadar, GroupBarChart } from "@/components/charts/charts";
import { requireRole, managedGroupIds } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { groupCompetencies, studentRows } from "@/lib/admin-queries";
import { radarData } from "@/lib/queries";
import { COMPETENCIES, DISCLAIMER_AI_SCORES } from "@/lib/constants";

export const metadata: Metadata = { title: "Диагностика нәтижелері" };

export default async function AdminDiagnostics({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  const user = await requireRole("teacher", "admin");
  const { group } = await searchParams;
  const [rows, gids, groups] = await Promise.all([studentRows(user), managedGroupIds(user), db.select("groups")]);
  const list = group ? rows.filter((r) => r.groupId === group) : rows;
  const comp = await groupCompetencies(list.map((r) => r.id));
  const series = [
    comp.initial && { key: "s0", label: `Бастапқы (n=${comp.count.initial})`, color: "rgb(var(--c-gold))", values: comp.initial },
    comp.intermediate && { key: "s1", label: `Аралық (n=${comp.count.intermediate})`, color: "rgb(var(--c-sage))", values: comp.intermediate },
    comp.final && { key: "s2", label: `Қорытынды (n=${comp.count.final})`, color: "rgb(var(--c-forest))", values: comp.final },
  ].filter(Boolean) as { key: string; label: string; color: string; values: Record<string, number> }[];
  const paired = list.filter((r) => r.initial !== null && r.final !== null);

  return (
    <div className="space-y-6">
      <PageHeader title="Диагностика: топ статистикасы" description="Бастапқы, аралық және қорытынды нәтижелерді салыстыру. Барлық кезеңде бірдей рубрика және баламалы тапсырмалар қолданылады."
        actions={<LinkButton href="/admin/content/diagnostics" variant="outline"><Settings2 className="h-4 w-4" /> Диагностиканы өңдеу</LinkButton>} />
      <div className="flex flex-wrap gap-2">
        <LinkButton href="/admin/diagnostics" size="sm" variant={!group ? "primary" : "outline"}>Барлық топтар</LinkButton>
        {groups.filter((g) => gids.includes(g.id)).map((g) => <LinkButton key={g.id} href={`/admin/diagnostics?group=${g.id}`} size="sm" variant={group === g.id ? "primary" : "outline"}>{g.name}</LinkButton>)}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><CardHeader><div><CardTitle>Құзыреттер профилі</CardTitle><CardDescription>Топтың орташа көрсеткіштері (%)</CardDescription></div></CardHeader>
          <CardBody>{series.length ? <CompetencyRadar data={radarData(series.map((s) => ({ label: s.label, values: s.values })), COMPETENCIES)} series={series.map((s, i) => ({ ...s, key: `s${i}` }))} /> : <p className="text-[13px] text-ink-muted">Нәтиже жоқ.</p>}</CardBody></Card>
        <Card><CardHeader><div><CardTitle>Кезеңдер бойынша салыстыру</CardTitle><CardDescription>Құзырет бойынша орташа балл</CardDescription></div></CardHeader>
          <CardBody><GroupBarChart data={COMPETENCIES.map((c) => ({ label: c.short, ...Object.fromEntries(series.map((s, i) => [`s${i}`, s.values[c.key] ?? 0])) }))} bars={series.map((s, i) => ({ key: `s${i}`, label: s.label, color: s.color }))} /></CardBody></Card>
      </div>
      <Card>
        <CardHeader><div><CardTitle>Жеке динамика</CardTitle><CardDescription>Бастапқы және соңғы нәтижесі бар студенттер ({paired.length})</CardDescription></div></CardHeader>
        <CardBody>
          {paired.length === 0 ? <p className="text-[13px] text-ink-muted">Екі кезеңнен өткен студенттер әлі жоқ.</p> : (
            <table className="w-full text-[13px]"><thead className="text-left text-[11.5px] uppercase text-ink-muted"><tr><th className="py-2">Студент</th><th>Топ</th><th>Бастапқы</th><th>Соңғы</th><th>Өзгеріс</th></tr></thead>
              <tbody className="divide-y divide-line-soft [&>tr]:transition-colors [&>tr:hover]:bg-ivory-50/70">{paired.map((r) => { const d = (r.final ?? 0) - (r.initial ?? 0); return <tr key={r.id}><td className="py-2 font-semibold">{r.name}</td><td>{r.group}</td><td>{r.initial}%</td><td>{r.final}%</td><td className={d >= 0 ? "font-bold text-brand" : "font-bold text-danger"}>{d >= 0 ? "+" : ""}{d}</td></tr>; })}</tbody></table>
          )}
          <Notice tone="info" className="mt-4">{DISCLAIMER_AI_SCORES} Топтық салыстыру тек осы платформадағы бірдей құрылымды тапсырмаларға негізделген.</Notice>
        </CardBody>
      </Card>
    </div>
  );
}
