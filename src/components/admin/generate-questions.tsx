"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface GeneratedQuestion { question: string; options: string[]; correct: number; explanation: string }

/**
 * «AI-мен сұрақ құрастыру»: asks the server for multiple-choice questions and hands them
 * to the editor, where the teacher reviews and edits them before saving.
 */
export function GenerateQuestionsButton({ body, onResult, className }: {
  body: () => Record<string, unknown> | null;
  onResult: (q: GeneratedQuestion[]) => void;
  className?: string;
}) {
  const [count, setCount] = useState(5);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "info"; text: string } | null>(null);

  const run = async () => {
    const payload = body();
    if (!payload) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/generate-questions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, count }) });
      const data = await res.json();
      if (!res.ok) { setMsg({ tone: "error", text: data.error ?? "Қате пайда болды." }); return; }
      onResult(data.questions);
      setMsg({ tone: "info", text: `${data.questions.length} сұрақ қосылды${data.mode === "demo" ? " (демо-режим: негізгі терминдер бойынша)" : ""}. Тексеріп, қажет болса түзетіңіз, содан кейін сақтаңыз.${data.notice ? ` ${data.notice}` : ""}` });
    } catch {
      setMsg({ tone: "error", text: "Серверге қосылу мүмкін болмады." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn("rounded-xl border border-gold-200 bg-gold-50/60 p-3", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="gold" disabled={busy} onClick={run}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />} {busy ? "Құрастырылуда..." : "AI-мен сұрақ құрастыру"}
        </Button>
        <label className="flex items-center gap-1.5 text-[12.5px] text-ink-muted">
          Саны
          <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="h-8 rounded-lg border border-line-strong bg-card px-2 text-[12.5px] text-ink">
            {[3, 5, 7, 10].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <span className="text-[12px] text-ink-soft">Лекция мәтіні бойынша тест сұрақтары дайындалады.</span>
      </div>
      {msg && <p role="status" className={cn("mt-2 text-[12.5px]", msg.tone === "error" ? "text-danger" : "text-ink-muted")}>{msg.text}</p>}
    </div>
  );
}
