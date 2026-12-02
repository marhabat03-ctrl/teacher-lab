import { ArrowRight, Lightbulb, ThumbsUp, TriangleAlert } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ModeBadge, Notice, Progress } from "@/components/ui/misc";
import { DISCLAIMER_AI_SCORES } from "@/lib/constants";
import type { EvaluationCriterion, SimulationEvaluation } from "@/types/db";
import { cn } from "@/lib/utils";

export function EvaluationView({ evaluation, criteria }: { evaluation: SimulationEvaluation; criteria: EvaluationCriterion[] }) {
  const [summary, ...justifications] = evaluation.summary.split("\n");
  const just = (label: string) => justifications.find((j) => j.startsWith(`${label}:`))?.slice(label.length + 1).trim();
  const tone = evaluation.total >= 80 ? "text-forest" : evaluation.total >= 60 ? "text-gold-600" : "text-[#9b3b2f]";
  return (
    <div className="space-y-5">
      <Card>
        <CardBody className="grid gap-6 p-7 md:grid-cols-[200px_1fr]">
          <div className="flex flex-col items-center justify-center rounded-2xl bg-canvas p-5 text-center">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted">Жалпы балл</p>
            <p className={cn("mt-1 text-[46px] font-extrabold leading-none", tone)}>{evaluation.total}</p>
            <p className="text-[12px] text-ink-muted">/ 100</p>
            <div className="mt-3"><ModeBadge mode={evaluation.mode} /></div>
          </div>
          <div>
            <h2 className="text-[17px] font-semibold">Қорытынды бағалау</h2>
            <p className="mt-2 text-[14.5px] leading-relaxed">{summary}</p>
            <div className="mt-5 space-y-3">
              {criteria.map((c) => {
                const s = evaluation.scores[c.key] ?? 0;
                return (
                  <div key={c.key}>
                    <div className="mb-1 flex items-center justify-between text-[13px]">
                      <span className="font-semibold" title={c.description}>{c.label}</span>
                      <span className="font-bold text-forest">{s}/5</span>
                    </div>
                    <Progress value={(s / 5) * 100} tone={s >= 4 ? "forest" : s >= 3 ? "gold" : "sage"} className="h-1.5" />
                    {just(c.label) && <p className="mt-1 text-[12px] text-ink-muted">{just(c.label)}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><ThumbsUp className="h-4 w-4 text-forest" /> Күшті жақтар</CardTitle></CardHeader>
          <CardBody><ul className="space-y-2 text-[13.5px]">{evaluation.strengths.map((s, i) => <li key={i} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-forest" />{s}</li>)}</ul></CardBody>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><TriangleAlert className="h-4 w-4 text-gold" /> Қателер мен олқылықтар</CardTitle></CardHeader>
          <CardBody>
            {evaluation.mistakes.length ? <ul className="space-y-2 text-[13.5px]">{evaluation.mistakes.map((s, i) => <li key={i} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{s}</li>)}</ul> : <p className="text-[13.5px] text-ink-muted">Елеулі қателер анықталған жоқ.</p>}
          </CardBody>
        </Card>
      </div>

      {evaluation.alternatives.length > 0 && (
        <Card>
          <CardHeader><div><CardTitle>Балама жауап үлгілері</CardTitle><CardDescription>Сіздің жауабыңыз және оны кәсіби тұрғыда жақсарту нұсқасы</CardDescription></div></CardHeader>
          <CardBody className="space-y-4">
            {evaluation.alternatives.map((a, i) => (
              <div key={i} className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
                <div className="rounded-xl bg-canvas p-4"><p className="mb-1 text-[11.5px] font-semibold uppercase text-ink-muted">Сіздің жауабыңыз</p><p className="text-[13.5px]">{a.original}</p></div>
                <ArrowRight className="hidden h-5 w-5 self-center text-gold md:block" />
                <div className="rounded-xl border border-forest-100 bg-forest-50 p-4"><p className="mb-1 text-[11.5px] font-semibold uppercase text-forest">Ұсынылатын нұсқа</p><p className="text-[13.5px]">{a.improved}</p></div>
              </div>
            ))}
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Lightbulb className="h-4 w-4 text-gold" /> Жеке ұсыныстар</CardTitle></CardHeader>
        <CardBody><ol className="list-decimal space-y-2 pl-5 text-[13.5px] marker:font-semibold marker:text-gold-600">{evaluation.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ol></CardBody>
      </Card>

      <Card>
        <CardHeader><div><CardTitle>Бағалау рубрикасы</CardTitle><CardDescription>Әр критерий 1–5 шкаласымен бағаланады</CardDescription></div></CardHeader>
        <CardBody>
          <div className="mb-4 grid grid-cols-5 gap-2 text-center text-[11.5px]">
            {["1 — көрсетілмеген", "2 — әлсіз", "3 — қанағаттанарлық", "4 — жақсы", "5 — үлгілі"].map((l) => <span key={l} className="rounded-lg bg-canvas px-1 py-1.5">{l}</span>)}
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {criteria.map((c) => <div key={c.key}><dt className="text-[13px] font-semibold">{c.label}</dt><dd className="text-[12.5px] text-ink-muted">{c.description}</dd></div>)}
          </dl>
          <Notice tone="info" className="mt-5">{DISCLAIMER_AI_SCORES}{evaluation.mode === "demo" ? " Демо-режимде бағалау хабарламалардағы белгілерге (эмпатия, фактілер, жоспар, мерзім, кінәлау) негізделген ашық ережелер арқылы есептеледі." : ""}</Notice>
        </CardBody>
      </Card>
    </div>
  );
}
