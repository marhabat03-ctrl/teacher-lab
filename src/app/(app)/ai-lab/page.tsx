import type { Metadata } from "next";
import Link from "next/link";
import { Bot, Briefcase, GraduationCap, History, MessagesSquare, Play, Settings2, Sparkles, Users } from "lucide-react";
import { PageHeader, EmptyState, Notice, ModeBadge } from "@/components/ui/misc";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/client";
import { requireUser, isStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { startSimulation } from "@/lib/actions/simulations";
import { BOT_KIND_LABELS, BOT_KIND_SHORT, DIFFICULTY_LABELS } from "@/lib/constants";
import { appMode } from "@/lib/env";
import { cn, formatDate } from "@/lib/utils";
import type { BotKind } from "@/types/db";

export const metadata: Metadata = { title: "AI Situation Lab" };

const KIND_META: Record<Exclude<BotKind, "assistant">, { icon: typeof Bot; text: string }> = {
  parent: { icon: Users, text: "Наразы, күмәнді немесе эмоционалды ата-анамен мессенджердегі диалог." },
  student: { icon: GraduationCap, text: "Ұялшақ, белсенді немесе қиналатын оқушымен жеке әңгіме." },
  colleague: { icon: MessagesSquare, text: "Әдістер бойынша пікірталас, тәжірибе алмасу, бірлескен жоспарлау." },
  administration: { icon: Briefcase, text: "Нәтижелерді түсіндіру, құжаттама, ресми шағымдар." },
};

export default async function AiLabPage({ searchParams }: { searchParams: Promise<{ kind?: string; difficulty?: string; error?: string }> }) {
  const user = await requireUser();
  const { kind, difficulty, error } = await searchParams;
  const [bots, scenarios, sessions, evals] = await Promise.all([
    db.select("simulation_bots", { where: { status: "published" } }),
    db.select("simulation_scenarios", { where: { status: "published" }, order: { column: "created_at" } }),
    db.select("simulation_sessions", { where: { user_id: user.id, is_preview: false }, order: { column: "started_at", ascending: false }, limit: 10 }),
    db.select("simulation_evaluations", { where: { user_id: user.id } }),
  ]);
  const botKind = (botId: string) => bots.find((b) => b.id === botId)?.kind;
  const filtered = scenarios.filter((s) => (!kind || botKind(s.bot_id) === kind) && (!difficulty || s.difficulty === difficulty));
  const qs = (k?: string, d?: string) => `/ai-lab?${new URLSearchParams({ ...(k ? { kind: k } : {}), ...(d ? { difficulty: d } : {}) }).toString()}`;
  const mode = appMode().ai === "claude" ? "ai" : "demo";

  return (
    <div>
      <PageHeader art="lab"
        eyebrow="Педагогикалық симуляция зертханасы"
        title="AI Situation Lab"
        description="Шынайы педагогикалық жағдаяттарды қауіпсіз ортада жаттықтырыңыз. Кейіпкер сіздің нақты жауабыңызға әрекет етеді, ал симуляция соңында бүкіл диалог рубрика бойынша бағаланады."
        actions={
          <>
            <LinkButton href="/ai-lab/assistant" variant="gold"><Sparkles className="h-4 w-4" /> AI педагог-ассистент</LinkButton>
            {isStaff(user) && <LinkButton href="/admin/content/scenarios" variant="outline"><Settings2 className="h-4 w-4" /> Симуляция құрастырушы</LinkButton>}
          </>
        }
      />
      {error && <Notice tone="error" className="mb-5">Сценарий табылмады немесе қолжетімсіз.</Notice>}
      {mode === "demo" && (
        <Notice tone="warning" className="mb-6">
          <strong>Демо-режим.</strong> Claude API кілті қосылмаған, сондықтан кейіпкерлер ережеге негізделген демо-қозғалтқышпен жауап береді: ол сіздің хабарламаңыздағы эмпатияны, фактілерді, нақты жоспар мен мерзімді, кінәлауды анықтап, соған сай әрекет етеді. Толық AI режимі үшін әкімші ANTHROPIC_API_KEY орнатуы керек.
        </Notice>
      )}

      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(Object.keys(KIND_META) as (keyof typeof KIND_META)[]).map((k) => {
          const Meta = KIND_META[k];
          const count = scenarios.filter((s) => botKind(s.bot_id) === k).length;
          const active = kind === k;
          return (
            <Link key={k} href={active ? qs(undefined, difficulty) : qs(k, difficulty)} className={cn("rounded-2xl border p-5 shadow-card transition hover:-translate-y-0.5", active ? "border-forest bg-forest text-white" : "border-[#ebe6da] bg-white")}>
              <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl", active ? "bg-white/15 text-gold-200" : "bg-forest-50 text-forest")}><Meta.icon className="h-5 w-5" /></span>
              <p className="mt-4 text-[14.5px] font-semibold">{BOT_KIND_LABELS[k]}</p>
              <p className={cn("mt-1 text-[12.5px] leading-relaxed", active ? "text-white/75" : "text-ink-muted")}>{Meta.text}</p>
              <p className={cn("mt-3 text-[12px] font-semibold", active ? "text-gold-200" : "text-gold-600")}>{count} сценарий</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold text-ink-muted">Күрделілігі:</span>
            {[undefined, "easy", "medium", "hard"].map((d) => (
              <Link key={d ?? "all"} href={qs(kind, d)} className={cn("rounded-full border px-3 py-1 text-[12.5px] font-semibold", difficulty === d ? "border-gold bg-gold-50 text-gold-700" : "border-[#e6e0d2] bg-white text-ink-muted")}>
                {d ? DIFFICULTY_LABELS[d as "easy"] : "Барлығы"}
              </Link>
            ))}
          </div>
          {filtered.length === 0 ? (
            <EmptyState icon={MessagesSquare} title="Сценарий табылмады" description="Басқа сүзгіні таңдаңыз." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((s) => {
                const k = botKind(s.bot_id);
                return (
                  <Card key={s.id} className="flex flex-col">
                    <CardBody className="flex flex-1 flex-col">
                      <div className="flex flex-wrap gap-1.5">
                        {k && <Badge tone="sage">{BOT_KIND_SHORT[k]}</Badge>}
                        <Badge tone="outline">{DIFFICULTY_LABELS[s.difficulty]}</Badge>
                        <Badge tone="gold">{s.persona}</Badge>
                      </div>
                      <h3 className="mt-3 text-[15px] font-semibold leading-snug">{s.title}</h3>
                      <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-ink-muted">{s.description}</p>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="text-[12px] text-ink-muted">{s.category} · {s.max_turns} хабарламаға дейін</span>
                        <form action={startSimulation}>
                          <input type="hidden" name="scenarioId" value={s.id} />
                          <SubmitButton size="sm" pendingText="Ашылуда..."><Play className="h-3.5 w-3.5" /> Бастау</SubmitButton>
                        </form>
                      </div>
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
        <aside className="space-y-5">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><History className="h-4 w-4 text-gold" /> Менің симуляцияларым</CardTitle><ModeBadge mode={mode} /></CardHeader>
            <CardBody>
              {sessions.length === 0 ? <p className="text-[13px] text-ink-muted">Әзірге симуляция жоқ. Алғашқы сценарийді таңдаңыз!</p> : (
                <ul className="space-y-2">
                  {sessions.map((s) => {
                    const sc = scenarios.find((x) => x.id === s.scenario_id);
                    const ev = evals.find((e) => e.session_id === s.id);
                    return (
                      <li key={s.id}>
                        <Link href={`/ai-lab/session/${s.id}`} className="block rounded-xl border border-[#efeadf] p-3 transition hover:border-sage">
                          <p className="line-clamp-1 text-[13px] font-semibold">{sc?.title ?? "Сценарий"}</p>
                          <div className="mt-1 flex items-center justify-between text-[11.5px] text-ink-muted">
                            <span>{formatDate(s.started_at)}</span>
                            {ev ? <span className="font-bold text-forest">{ev.total}/100</span> : <Badge tone={s.status === "active" ? "gold" : "neutral"}>{s.status === "active" ? "Жалғасуда" : "Аяқталды"}</Badge>}
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}
