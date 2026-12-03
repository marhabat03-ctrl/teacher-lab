"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Loader2, Play, RotateCcw, Sparkles, Trophy, XCircle } from "lucide-react";
import { startAttempt, submitAttempt, type StepProgress, type SubmitResult } from "@/lib/actions/assignments";
import type { ClientQuestion } from "@/lib/scoring/grade";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Notice, Progress } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { isAnswered, QuestionRenderer } from "./questions";
import { ArqanGame, GameResultBanner, StarRating, type GameKind } from "./games";
import { AksuiekGame, AltybakanGame, AsyqGame } from "./scenes";
import { playSound } from "@/lib/sound";
import { Confetti } from "@/components/brand/edu-art";
import { CornerOrnament } from "@/components/brand/ornament";
import { cn } from "@/lib/utils";
import { nationalGame } from "@/lib/national-games";

interface Info { id: string; title: string; instructions: string; timeLimit: number | null; xp: number; passThreshold: number; questionCount: number; game?: string | null }

function initialResponses(qs: ClientQuestion[]): Record<string, unknown> {
  const r: Record<string, unknown> = {};
  qs.forEach((q) => { if (q.type === "ordering") r[q.id] = (q.payload.items as { id: string }[]).map((i) => i.id); });
  return r;
}

export function AssignmentPlayer({ info }: { info: Info }) {
  const [phase, setPhase] = useState<"intro" | "running" | "done">("intro");
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [progress, setProgress] = useState<StepProgress>({});
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [responses, setResponses] = useState<Record<string, unknown>>({});
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submitted = useRef(false);

  const begin = () => start(async () => {
    setError(null);
    const r = await startAttempt(info.id);
    if (!r.ok || !r.questions || !r.attemptId) return setError(r.error ?? "Қате.");
    submitted.current = false;
    setQuestions(r.questions);
    setAttemptId(r.attemptId);
    setProgress(r.progress ?? {});
    setResponses(initialResponses(r.questions));
    setResult(null);
    setDeadline(info.timeLimit ? new Date(r.startedAt!).getTime() + info.timeLimit * 1000 : null);
    setPhase("running");
  });

  const submit = useCallback(() => {
    if (!attemptId || submitted.current) return;
    submitted.current = true;
    start(async () => {
      const r = await submitAttempt(attemptId, responses);
      if (!r.ok) { submitted.current = false; return setError(r.error ?? "Қате."); }
      setResult(r);
      playSound(r.passed ? "win" : "lose");
      setPhase("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }, [attemptId, responses]);

  useEffect(() => {
    if (phase !== "running" || !deadline) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [phase, deadline]);

  useEffect(() => {
    if (phase === "running" && deadline && now >= deadline) submit();
  }, [now, deadline, phase, submit]);

  const answered = questions.filter((q) => isAnswered(q, responses[q.id])).length;
  // Step-by-step games: every question is a choice question tagged with the same game.
  const gameKind = questions.length > 0 && questions.every((q) => (q.type === "single_choice" || q.type === "scenario_choice") && q.payload.game === questions[0].payload.game)
    ? ((["arqan", "asyq", "altybakan", "aksuiek"] as const).find((k) => k === questions[0].payload.game) as GameKind | undefined)
    : undefined;
  const remaining = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;

  if (phase === "intro") {
    return (
      <Card className="relative overflow-hidden">
        <CornerOrnament className="pointer-events-none absolute right-3 top-3 h-14 w-14 rotate-90 opacity-60" />
        <CardBody className="p-7 sm:p-8">
          {nationalGame(info.game) && <NationalGameNote kind={info.game!} />}
          <h2 className="eyebrow">Нұсқаулық</h2>
          <p className="mt-2 text-[14.5px] leading-relaxed text-ink-muted">{info.instructions}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Badge tone="outline">{info.questionCount} сұрақ</Badge>
            <Badge tone="gold"><Sparkles className="h-3 w-3" /> {info.xp} XP-ге дейін</Badge>
            <Badge tone="outline">Өту шегі: {Math.round(info.passThreshold * 100)}%</Badge>
            {info.timeLimit && <Badge tone="red"><Clock className="h-3 w-3" /> {Math.floor(info.timeLimit / 60)}:{String(info.timeLimit % 60).padStart(2, "0")} мин</Badge>}
          </div>
          <p className="mt-4 text-[12.5px] text-ink-muted">XP тек дұрыс жауаптар үшін беріледі: ұпай нәтиже пайызына пропорционал. Қайта өткенде нәтижеңіз жақсарса, тек айырмасы қосылады.</p>
          {error && <Notice tone="error" className="mt-4">{error}</Notice>}
          <Button className="mt-6" size="lg" onClick={begin} disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} Бастау
          </Button>
        </CardBody>
      </Card>
    );
  }

  if (phase === "done" && result) {
    const wins = result.results?.filter((r) => r.correct).length ?? 0;
    return (
      <div className="space-y-5">
        {result.passed && <Confetti />}
        {gameKind && <GameResultBanner kind={gameKind} wins={wins} total={questions.length} />}
        <Card className={cn("overflow-hidden", result.passed ? "border-forest-100" : "border-gold-200")}>
          <CardBody className="flex flex-col items-start gap-5 p-7 sm:flex-row sm:items-center">
            <span className={cn("flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl", result.passed ? "bg-forest text-gold-200 ring-4 ring-gold/25" : "bg-gold-50 text-gold-600")}>
              {result.passed ? <Trophy className="h-8 w-8" /> : <RotateCcw className="h-8 w-8" />}
            </span>
            <div className="flex-1">
              <p className="text-[13px] font-semibold uppercase tracking-wider text-ink-muted">Нәтиже</p>
              <div className="flex flex-wrap items-center gap-3"><p className="num text-[38px] font-bold leading-tight text-forest">{result.score}%</p><StarRating score={result.score ?? 0} passed={!!result.passed} /></div>
              <p className="text-[14px] text-ink-muted">
                {result.late ? "Уақыт шегінен кеш жіберілді — ұпай берілмеді." : result.passed ? "Тапсырма сәтті орындалды!" : "Өту шегіне жетпеді. Түсіндірмелерді оқып, қайталап көріңіз."}
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              {!!result.xp && <Badge tone="gold" className="text-[14px]"><Sparkles className="h-3.5 w-3.5" /> +{result.xp} XP</Badge>}
              {result.passed && !result.xp && <span className="text-[12.5px] text-ink-muted">XP бұрынғы ең жақсы нәтижеңіз үшін берілген.</span>}
              {result.achievements?.map((a) => <Badge key={a} tone="green">Жаңа жетістік: {a}</Badge>)}
            </div>
          </CardBody>
        </Card>
        {questions.map((q, i) => {
          const r = result.results?.find((x) => x.question_id === q.id);
          return (
            <Card key={q.id}>
              <CardBody>
                <div className="flex items-start gap-3">
                  {r?.correct ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-forest" /> : r && r.score > 0 ? <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-gold" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />}
                  <div className="min-w-0">
                    <p className="text-[14.5px] font-semibold">{i + 1}. {q.prompt}</p>
                    <p className="mt-2 text-[13.5px] leading-relaxed">{r?.feedback}</p>
                    {r && !r.correct && <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-[13px] text-ink-muted"><span className="font-semibold text-forest">Шешімі: </span>{r.solution}</p>}
                  </div>
                </div>
              </CardBody>
            </Card>
          );
        })}
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={begin} disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />} Қайта өту</Button>
          <Link href="/gamification" className="inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold text-forest hover:bg-surface/60">Барлық тапсырмалар</Link>
        </div>
      </div>
    );
  }

  if (gameKind && attemptId) {
    const Game = { arqan: ArqanGame, asyq: AsyqGame, altybakan: AltybakanGame, aksuiek: AksuiekGame }[gameKind];
    return (
      <div className="space-y-4">
        <Game key={attemptId} attemptId={attemptId} questions={questions} progress={progress} onFinish={submit} />
        {pending && <p className="flex items-center gap-2 text-[13px] text-ink-muted"><Loader2 className="h-4 w-4 animate-spin" /> Нәтиже есептелуде...</p>}
        {error && <Notice tone="error">{error}</Notice>}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="sticky top-14 z-20 flex items-center gap-4 rounded-2xl border border-line bg-white/95 px-5 py-3 shadow-card backdrop-blur lg:top-3">
        <div className="flex-1">
          <p className="mb-1.5 text-[12px] font-semibold text-ink-muted">Жауап берілді: {answered}/{questions.length}</p>
          <Progress value={(answered / Math.max(1, questions.length)) * 100} className="h-1.5" />
        </div>
        {remaining !== null && (
          <span className={cn("inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-[15px] font-bold", remaining <= 15 ? "bg-danger-50 text-danger" : "bg-canvas text-forest")} aria-live="polite">
            <Clock className="h-4 w-4" />{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
          </span>
        )}
      </div>
      {questions.map((q, i) => (
        <Card key={q.id}>
          <CardBody className="p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <p className="text-[15px] font-semibold leading-snug">{i + 1}. {q.prompt}</p>
              <Badge tone="outline">{q.points} ұпай</Badge>
            </div>
            <QuestionRenderer q={q} attemptId={attemptId ?? undefined} value={responses[q.id]} onChange={(v) => setResponses((r) => ({ ...r, [q.id]: v }))} disabled={pending} />
          </CardBody>
        </Card>
      ))}
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex flex-wrap items-center gap-3">
        <Button size="lg" onClick={submit} disabled={pending || answered === 0}>{pending && <Loader2 className="h-4 w-4 animate-spin" />} Тексеру</Button>
        {answered < questions.length && <span className="text-[13px] text-ink-muted">Барлық сұраққа жауап бермесеңіз де жіберуге болады.</span>}
      </div>
    </div>
  );
}

function NationalGameNote({ kind }: { kind: string }) {
  const g = nationalGame(kind)!;
  return (
    <div className="mb-6 rounded-2xl border border-gold-200 bg-gold-50/60 p-5">
      <p className="eyebrow text-gold-700">Қазақтың ұлттық ойыны</p>
      <h3 className="mt-1 text-[18px] font-bold text-forest">«{g.name}»</h3>
      <p className="mt-2 text-[14px] leading-relaxed text-ink">{g.about}</p>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-muted"><span className="font-semibold text-ink">Қалай ойналған: </span>{g.howPlayed}</p>
      <p className="mt-3 rounded-xl bg-white/80 px-3 py-2 text-[13.5px] text-forest"><span className="font-semibold">Бұл ойында: </span>{g.here}</p>
    </div>
  );
}
