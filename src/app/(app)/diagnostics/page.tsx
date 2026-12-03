import type { Metadata } from "next";
import { CheckCircle2, Lock, Radar as RadarIcon, Settings2 } from "lucide-react";
import { PageHeader, Notice, Progress, EmptyState } from "@/components/ui/misc";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { CompetencyRadar } from "@/components/charts/charts";
import { requireUser, isStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { competencyHistory, radarData } from "@/lib/queries";
import { COMPETENCIES, DISCLAIMER_AI_SCORES, STAGE_LABELS } from "@/lib/constants";
import { levelLabel } from "@/lib/scoring/diagnostics";
import { formatDate } from "@/lib/utils";
import type { DiagnosticStage } from "@/types/db";

export const metadata: Metadata = { title: "Педагогикалық диагностика" };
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
    history.initial && { key: "s0", label: "Бастапқы", color: "#B99A60", values: history.initial.competency_scores },
    latest && latest !== history.initial && { key: `s${history.initial ? 1 : 0}`, label: latest.stage === "final" ? "Қорытынды" : "Аралық", color: "#244538", values: latest.competency_scores },
  ].filter(Boolean) as { key: string; label: string; color: string; values: Record<string, number> }[];
  const data = radarData(series.map((s) => ({ label: s.label, values: s.values })), COMPETENCIES);

  return (
    <div>
      <PageHeader art="diagnostics" eyebrow="Кәсіби құзыреттер" title="Педагогикалық диагностика" description="Жеті құзырет бойынша бастапқы, аралық және қорытынды диагностика. Барлық кезеңде бірдей рубрика мен баламалы тапсырмалар қолданылады."
        actions={isStaff(user) ? <LinkButton href="/admin/diagnostics" variant="outline"><Settings2 className="h-4 w-4" /> Топ нәтижелері</LinkButton> : undefined} />
      {result && <Notice tone="success" className="mb-6">Диагностика аяқталды! Нәтижеңіз төменде көрсетілген.</Notice>}

      <div className="mb-8 grid gap-4 md:grid-cols-3">
        {sorted.map((d, i) => {
          const r = done.get(d.id);
          const prevDone = i === 0 || sorted.slice(0, i).every((p) => done.has(p.id));
          return (
            <Card key={d.id} className={r ? "border-forest-100" : ""}>
              <CardBody>
                <div className="flex items-center justify-between"><Badge tone={r ? "green" : "outline"}>{i + 1}-кезең</Badge>{r ? <CheckCircle2 className="h-5 w-5 text-forest" /> : !prevDone ? <Lock className="h-4 w-4 text-ink-muted" /> : null}</div>
                <h2 className="mt-3 text-[15px] font-semibold">{STAGE_LABELS[d.stage]}</h2>
                <p className="mt-1 text-[12.5px] text-ink-muted">{d.items.length} тапсырма</p>
                {r ? (
                  <div className="mt-4"><p className="text-[26px] font-bold text-forest">{r.total}%</p><p className="text-[12px] text-ink-muted">{levelLabel(r.total)} деңгей · {formatDate(r.created_at)}</p></div>
                ) : prevDone ? (
                  <LinkButton href={`/diagnostics/${d.id}`} className="mt-4" size="sm">Бастау</LinkButton>
                ) : <p className="mt-4 text-[12.5px] text-ink-muted">Алдыңғы кезеңнен кейін ашылады.</p>}
              </CardBody>
            </Card>
          );
        })}
      </div>

      {!latest ? (
        <EmptyState icon={RadarIcon} title="Әзірге нәтиже жоқ" description="Бастапқы диагностикадан өтіп, құзыреттер профиліңізді көріңіз." />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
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
                    <div className="mb-1 flex justify-between text-[13px]"><span className="font-semibold">{c.label}</span><span className="font-bold">{now}%{delta !== null && <span className={delta >= 0 ? "ml-1.5 text-forest" : "ml-1.5 text-[#9b3b2f]"}>{delta >= 0 ? "+" : ""}{delta}</span>}</span></div>
                    <Progress value={now} className="h-1.5" tone={now >= 65 ? "forest" : "gold"} />
                  </div>
                );
              })}
              {(() => {
                const sortedC = [...COMPETENCIES].sort((a, b) => (latest.competency_scores[a.key] ?? 0) - (latest.competency_scores[b.key] ?? 0));
                return (
                  <div className="rounded-xl bg-canvas p-4 text-[13px]">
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
