import { LinkButton } from "@/components/ui/button";
import { VR_SCENARIO_ID } from "@/lib/vr/scenario";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, RotateCcw, Target } from "lucide-react";
import { SimulationChat } from "@/components/chat/simulation-chat";
import { EvaluationView } from "@/components/simulations/evaluation-view";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ModeBadge, Notice } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/client";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { loadSession } from "@/lib/simulations";
import { startSimulation } from "@/lib/actions/simulations";
import { BOT_KIND_LABELS, DEFAULT_SIM_CRITERIA, DIFFICULTY_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const loaded = await loadSession(user, id);
  if (!loaded) notFound();
  const { session, scenario, bot } = loaded;
  const [messages, evaluation] = await Promise.all([
    db.select("simulation_messages", { where: { session_id: id }, order: { column: "created_at" } }),
    db.findOne("simulation_evaluations", { session_id: id }),
  ]);
  const criteria = scenario.criteria?.length ? scenario.criteria : DEFAULT_SIM_CRITERIA;
  const own = session.user_id === user.id;

  return (
    <div>
      <Link href="/ai-lab" className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-card/70 py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold text-ink-muted shadow-sm transition hover:border-gold-200 hover:text-brand"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-ivory"><ArrowLeft className="h-3.5 w-3.5" /></span> AI Situation Lab</Link>
      {session.is_preview && <Notice tone="warning" className="mb-4">Алдын ала қарау режимі: бұл сессия студент статистикасына кірмейді және XP берілмейді.</Notice>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          {session.status === "active" && own ? (
            <SimulationChat
              sessionId={id}
              botName={`${bot.name} · ${scenario.persona}`}
              botSubtitle={scenario.category}
              avatarColor={bot.avatar_color}
              messenger={bot.kind === "parent"}
              initialMessages={messages.map((m) => ({ id: m.id, role: m.role, content: m.content, created_at: m.created_at }))}
              initialTurns={session.turn_count}
              maxTurns={scenario.max_turns}
              initialResolved={session.resolved}
            />
          ) : (
            <div className="space-y-5">
              {evaluation ? <EvaluationView evaluation={evaluation} criteria={criteria} /> : <Notice tone="warning">Бұл сессия бағаланбаған.</Notice>}
              <Card>
                <CardHeader><CardTitle>Диалог транскрипті</CardTitle></CardHeader>
                <CardBody className="space-y-2.5">
                  {messages.map((m) => (
                    <div key={m.id} className={m.role === "user" ? "ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-forest-50 px-4 py-2.5 text-[13.5px]" : "max-w-[85%] rounded-2xl rounded-tl-md bg-canvas px-4 py-2.5 text-[13.5px]"}>
                      <p className="mb-0.5 text-[11px] font-semibold text-ink-muted">{m.role === "user" ? "Мұғалім" : bot.name}</p>
                      {m.content}
                    </div>
                  ))}
                </CardBody>
              </Card>
            </div>
          )}
        </div>
        <aside className="space-y-5">
          <Card>
            <CardHeader><CardTitle>{scenario.title}</CardTitle></CardHeader>
            <CardBody className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="sage">{BOT_KIND_LABELS[bot.kind]}</Badge>
                <Badge tone="outline">{DIFFICULTY_LABELS[scenario.difficulty]}</Badge>
                <ModeBadge mode={session.mode} />
              </div>
              <p className="text-[13.5px] leading-relaxed text-ink-muted">{scenario.description}</p>
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-brand"><Target className="h-3.5 w-3.5" /> Күтілетін нәтижелер</p>
                <ul className="space-y-1.5 text-[13px]">{scenario.learning_outcomes.map((o) => <li key={o} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{o}</li>)}</ul>
              </div>
              <p className="text-[12px] text-ink-muted">Басталды: {formatDateTime(session.started_at)}</p>
            </CardBody>
          </Card>
          {session.status === "completed" && own && scenario.id === VR_SCENARIO_ID && (
            <LinkButton href="/vr-school" variant="outline" className="w-full"><RotateCcw className="h-4 w-4" /> VR мектепте қайта өту</LinkButton>
          )}
          {session.status === "completed" && own && scenario.id !== VR_SCENARIO_ID && (
            <form action={startSimulation}>
              <input type="hidden" name="scenarioId" value={scenario.id} />
              {session.is_preview && <input type="hidden" name="preview" value="1" />}
              <SubmitButton variant="outline" className="w-full"><RotateCcw className="h-4 w-4" /> Сценарийді қайта өту</SubmitButton>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
