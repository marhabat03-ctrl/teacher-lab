import { navLabel } from "@/lib/nav-config";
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

export async function generateMetadata(): Promise<Metadata> {
  return { title: await navLabel("/ai-lab") };
}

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
  const mode = appMode().ai;

  return (
    <div>
      <PageHeader art="lab" variant="lab"
        eyebrow="Педагогикалық симуляция зертханасы"
        title={await navLabel("/ai-lab")}
        description="Шынайы педагогикалық жағдаяттарды қауіпсіз ортада жаттықтырыңыз. Кейіпкер сіздің нақты жауабыңызға әрекет етеді, ал симуляция соңында бүкіл диалог рубрика бойынша бағаланады."
        actions={
          <>
            <LinkButton href="/ai-lab/assistant" variant="gold"><Sparkles className="h-4 w-4" /> AI педагог-ассистент</LinkButton>
            {isStaff(user) && <LinkButton href="/admin/content/scenarios" variant="ivory"><Settings2 className="h-4 w-4" /> Симуляция құрастырушы</LinkButton>}
          </>
        }
      />
      {error && <Notice tone="error" className="mb-5">Сценарий табылмады немесе қолжетімсіз.</Notice>}
      {mode === "demo" && user.role === "admin" && (
        <Notice tone="warning" className="mb-6">
          <strong>Әкімшіге ескерту:</strong> AI кілті қосылмаған, сондықтан кейіпкерлер ережеге негізделген демо-қозғалтқышпен жауап береді: ол сіздің хабарламаңыздағы эмпатияны, фактілерді, нақты жоспар мен мерзімді, кінәлауды анықтап, соған сай әрекет етеді. Толық AI режимі үшін Vercel-де GEMINI_API_KEY немесе GROQ_API_KEY орнатыңыз. Бұл ескертуді тек әкімші көреді.
        </Notice>
      )}

      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(Object.keys(KIND_META) as (keyof typeof KIND_META)[]).map((k) => {
          const Meta = KIND_META[k];
          const count = scenarios.filter((s) => botKind(s.bot_id) === k).length;
          const active = kind === k;
          return (
            <Link key={k} href={active ? qs(undefined, difficulty) : qs(k, difficulty)} aria-pressed={active} className={cn("group relative overflow-hidden rounded-2xl border p-5 shadow-card transition duration-300 hover:-translate-y-0.5", active ? "border-forest-900 bg-forest-900 text-onpri shadow-lift" : "border-line bg-card hover:border-sage-300")}>
              <span className={cn("pointer-events-none absolute inset-0", active ? "lab-grid" : "lab-grid-light opacity-0 transition group-hover:opacity-100")} aria-hidden />
              <span className="relative flex items-center justify-between"><span className={cn("flex h-10 w-10 items-center justify-center rounded-xl ring-1", active ? "bg-onpri/10 text-gold-200 ring-onpri/15" : "bg-sage-50 text-brand ring-forest/10")}><Meta.icon className="h-5 w-5" strokeWidth={1.75} /></span><span className={cn("font-mono text-[11px] tracking-wider", active ? "text-onpri/60" : "text-ink-soft")}>0{(Object.keys(KIND_META) as string[]).indexOf(k) + 1}</span></span>
              <p className="relative mt-4 text-[14.5px] font-semibold">{BOT_KIND_LABELS[k]}</p>
              <p className={cn("relative mt-1 text-[12.5px] leading-relaxed", active ? "text-onpri/70" : "text-ink-muted")}>{Meta.text}</p>
              <p className={cn("relative mt-3 inline-flex items-center gap-1.5 font-mono text-[11.5px] font-medium", active ? "text-gold-200" : "text-gold-600")}><span className="h-1.5 w-1.5 rounded-full bg-current" />{count} сценарий</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold text-ink-muted">Күрделілігі:</span>
            {[undefined, "easy", "medium", "hard"].map((d) => (
              <Link key={d ?? "all"} href={qs(kind, d)} className={cn("chip", difficulty === d ? "chip-active" : "chip-idle")}>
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
                  <div key={s.id} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-sage-300 hover:shadow-lift">
                    <div className="flex items-center justify-between border-b border-line-soft bg-ivory-50 px-5 py-2.5 font-mono text-[11px] uppercase tracking-wider text-ink-soft">
                      <span className="inline-flex items-center gap-1.5"><span className={cn("h-1.5 w-1.5 rounded-full", s.difficulty === "hard" ? "bg-danger-400" : s.difficulty === "medium" ? "bg-gold" : "bg-sage")} />{k ? BOT_KIND_SHORT[k] : "AI"}</span>
                      <span>{DIFFICULTY_LABELS[s.difficulty]}</span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex flex-wrap gap-1.5"><Badge tone="gold">{s.persona}</Badge></div>
                      <h3 className="mt-3 text-[15px] font-semibold leading-snug">{s.title}</h3>
                      <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-ink-muted">{s.description}</p>
                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line-soft pt-4">
                        <span className="text-[12px] text-ink-muted">{s.category} · {s.max_turns} хабарламаға дейін</span>
                        <form action={startSimulation}>
                          <input type="hidden" name="scenarioId" value={s.id} />
                          <SubmitButton size="sm" pendingText="Ашылуда..."><Play className="h-3.5 w-3.5" /> Бастау</SubmitButton>
                        </form>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <aside className="space-y-5 lg:sticky lg:top-6 lg:h-fit">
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
                        <Link href={`/ai-lab/session/${s.id}`} className="row-link">
                          <p className="line-clamp-1 text-[13px] font-semibold">{sc?.title ?? "Сценарий"}</p>
                          <div className="mt-1 flex items-center justify-between text-[11.5px] text-ink-muted">
                            <span>{formatDate(s.started_at)}</span>
                            {ev ? <span className="font-bold text-brand">{ev.total}/100</span> : <Badge tone={s.status === "active" ? "gold" : "neutral"}>{s.status === "active" ? "Жалғасуда" : "Аяқталды"}</Badge>}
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
