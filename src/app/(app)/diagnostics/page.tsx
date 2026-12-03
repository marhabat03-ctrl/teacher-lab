import { navLabel } from "@/lib/nav-config";
import type { Metadata } from "next";
import { CheckCircle2, Lock, Radar as RadarIcon, Settings2 } from "lucide-react";
import { PageHeader, Notice, Progress, EmptyState } from "@/components/ui/misc";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { CompetencyRadar } from "@/components/charts/charts";
import { requireUser, isStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { competencyHistory, radarData } from "@/lib/queries";
import { COMPETENCIES, DISCLAIMER_AI_SCORES, STAGE_LABELS } from "@/lib/constants";
import { levelLabel } from "@/lib/scoring/diagnostics";
import { cn, formatDate } from "@/lib/utils";
import type { DiagnosticStage } from "@/types/db";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await navLabel("/diagnostics") };
}
const ORDER: DiagnosticStage[] = ["initial", "intermediate", "final"];

export default async function DiagnosticsPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const user = await requireUser();
  const { result } = await searchParams;
  const [diagnostics, history] = await Promise.all([
    db.select("diagnostics", { where: { status: "published" } }),
    competencyHistory(user.id),
  ]);
  const sorted = [...diagnostics].sort((a, b) => ORDER.indexOf(a.stage) - ORDER.indexOf(b.stage));
  const done = new Map(history.results.map((r) => [r.diagnostic_id, r]));
  const latest = history.final ?? history.intermediate ?? history.initial;
  const series = [
    history.initial && { key: "s0", label: "Бастапқы", color: "rgb(var(--c-gold))", values: history.initial.competency_scores },
    latest && latest !== history.initial && { key: `s${history.initial ? 1 : 0}`, label: latest.stage === "final" ? "Қорытынды" : "Аралық", color: "rgb(var(--c-forest))", values: latest.competency_scores },
  ].filter(Boolean) as { key: string; label: string; color: string; values: Record<string, number> }[];
  const data = radarData(series.map((s) => ({ label: s.label, values: s.values })), COMPETENCIES);

  return (
    <div>
      <PageHeader art="diagnostics" eyebrow="Кәсіби құзыреттер" title={await navLabel("/diagnostics")} description="Жеті құзырет бойынша бастапқы, аралық және қорытынды диагностика. Барлық кезеңде бірдей рубрика мен баламалы тапсырмалар қолданылады."
        actions={isStaff(user) ? <LinkButton href="/admin/diagnostics" variant="outline"><Settings2 className="h-4 w-4" /> Топ нәтижелері</LinkButton> : undefined} />
      {result && <Notice tone="success" className="mb-6">Диагностика аяқталды! Нәтижеңіз төменде көрсетілген.</Notice>}

      <ol className="relative mb-10 grid gap-4 md:grid-cols-3">
        <span className="pointer-events-none absolute left-[16.6%] right-[16.6%] top-[30px] hidden h-px bg-gradient-to-r from-gold/60 via-gold/40 to-gold/60 md:block" aria-hidden />
        {sorted.map((d, i) => {
          const r = done.get(d.id);
          const prevDone = i === 0 || sorted.slice(0, i).every((p) => done.has(p.id));
          return (
            <li key={d.id} className="relative flex flex-col items-center text-center">
              <span className={cn("relative z-10 flex h-[60px] w-[60px] items-center justify-center rounded-2xl border-2 text-[18px] font-bold shadow-card", r ? "rotate-45 border-forest bg-forest text-gold-200" : prevDone ? "rotate-45 border-gold bg-card text-gold-700" : "rotate-45 border-line-strong bg-ivory text-ink-soft")}>
                <span className="-rotate-45">{r ? <CheckCircle2 className="h-6 w-6" /> : !prevDone ? <Lock className="h-5 w-5" /> : i + 1}</span>
              </span>
              <div className={cn("mt-5 w-full rounded-2xl border bg-card p-5 shadow-card", r ? "border-forest-100" : prevDone ? "border-gold/40" : "border-line")}>
                <p className="eyebrow-plain">{i + 1}-кезең</p>
                <h2 className="mt-2 text-[15.5px] font-semibold">{STAGE_LABELS[d.stage]}</h2>
                <p className="mt-1 text-[12.5px] text-ink-muted">{d.items.length} тапсырма</p>
                {r ? (
                  <div className="mt-4"><p className="num text-[30px] font-bold leading-none text-brand">{r.total}%</p><p className="mt-1.5 text-[12px] text-ink-muted">{levelLabel(r.total)} деңгей · {formatDate(r.created_at)}</p></div>
                ) : prevDone ? (
                  <LinkButton href={`/diagnostics/${d.id}`} className="mt-4" size="sm">Бастау</LinkButton>
                ) : <p className="mt-4 text-[12.5px] text-ink-muted">Алдыңғы кезеңнен кейін ашылады.</p>}
              </div>
            </li>
          );
        })}
      </ol>

      {!latest ? (
        <EmptyState icon={RadarIcon} title="Әзірге нәтиже жоқ" description="Бастапқы диагностикадан өтіп, құзыреттер профиліңізді көріңіз." />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[1.1fr_1fr]">
          <Card>
            <CardHeader><div><CardTitle>Құзыреттер профилі</CardTitle><CardDescription>{series.length > 1 ? "Бастапқы және соңғы нәтижені салыстыру" : "Бастапқы нәтиже"}</CardDescription></div></CardHeader>
            <CardBody><CompetencyRadar data={data} series={series} /></CardBody>
          </Card>
          <Card>
            <CardHeader><div><CardTitle>Жеке есеп</CardTitle><CardDescription>Құзыреттер бойынша динамика</CardDescription></div></CardHeader>
            <CardBody className="space-y-4">
              {COMPETENCIES.map((c) => {
                const now = latest.competency_scores[c.key] ?? 0;
                const start = history.initial?.competency_scores[c.key];
                const delta = start !== undefined && latest !== history.initial ? now - start : null;
                return (
                  <div key={c.key}>
                    <div className="mb-1 flex justify-between text-[13px]"><span className="font-semibold">{c.label}</span><span className="font-bold">{now}%{delta !== null && <span className={delta >= 0 ? "num ml-1.5 rounded-full bg-forest-50 px-1.5 text-[11.5px] text-brand" : "num ml-1.5 rounded-full bg-danger-50 px-1.5 text-[11.5px] text-danger"}>{delta >= 0 ? "+" : ""}{delta}</span>}</span></div>
                    <Progress value={now} className="h-1.5" tone={now >= 65 ? "forest" : "gold"} />
                  </div>
                );
              })}
              {(() => {
                const sortedC = [...COMPETENCIES].sort((a, b) => (latest.competency_scores[a.key] ?? 0) - (latest.competency_scores[b.key] ?? 0));
                return (
                  <div className="rounded-xl border-l-2 border-gold bg-gold-50/70 p-4 text-[13px] leading-relaxed">
                    <p><b>Күшті тұсыңыз:</b> {sortedC[sortedC.length - 1].label}.</p>
                    <p className="mt-1"><b>Дамыту қажет:</b> {sortedC[0].label}, {sortedC[1].label}.</p>
                    <p className="mt-1 text-ink-muted">Ұсыныс: осы құзыреттерге байланысты лекцияларды қайталап, AI Situation Lab пен виртуалды сыныпта жаттығыңыз.</p>
                  </div>
                );
              })()}
              <Notice tone="info">{DISCLAIMER_AI_SCORES}</Notice>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
