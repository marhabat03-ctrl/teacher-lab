"use client";

import { useState, useTransition } from "react";
import { ChevronDown, ChevronUp, Loader2, Plus, Trash2 } from "lucide-react";
import { saveQuestions } from "@/lib/actions/admin-extra";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice } from "@/components/ui/misc";
import { QUESTION_TYPE_LABELS } from "@/lib/constants";
import type { QuestionType } from "@/types/db";
import { GenerateQuestionsButton } from "./generate-questions";

/* Form-friendly representation of every question type (all strings), converted to JSON on save. */
type EQ = { type: QuestionType; prompt: string; explanation: string; points: string; a: string; b: string; c: string; d: string; e: string; g?: string };

const GAME_OPTIONS: Partial<Record<QuestionType, [string, string][]>> = {
  single_choice: [["", "Кәдімгі сұрақ"], ["arqan", "🪢 Арқан тартыс (барлық сұраққа бірдей қойыңыз)"], ["asyq", "🦴 Асық ату (барлық сұраққа бірдей қойыңыз)"], ["altybakan", "🌙 Алтыбақан (барлық сұраққа бірдей қойыңыз)"], ["aksuiek", "✨ Ақсүйек (барлық сұраққа бірдей қойыңыз)"]],
  scenario_choice: [["", "Кәдімгі сұрақ"], ["arqan", "🪢 Арқан тартыс"], ["asyq", "🦴 Асық ату"], ["altybakan", "🌙 Алтыбақан"], ["aksuiek", "✨ Ақсүйек"]],
  matching: [["", "Кәдімгі сәйкестендіру"], ["memory", "🃏 Жұп тап (есте сақтау ойыны)"], ["categories", "🧺 Топтарға сұрыпта (оң жақ — себет атауы)"]],
  fill_blank: [["", "Бос орынды толтыру"], ["word", "🔤 Сөз құрастыр (мәтін — анықтама, жауап — бір сөз)"]],
};

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const nums1 = (s: string) => s.split(/[,\s]+/).map((x) => Number(x) - 1).filter((n) => Number.isInteger(n) && n >= 0);

const HELP: Record<QuestionType, { a?: string; b?: string; c?: string; d?: string; e?: string }> = {
  single_choice: { a: "Жауап нұсқалары (әрқайсысы жаңа жолда)", b: "Дұрыс жауап нөмірі (мысалы: 2)" },
  scenario_choice: { a: "Әрекет нұсқалары (әрқайсысы жаңа жолда)", b: "Дұрыс нұсқа нөмірі", c: "Әр нұсқаға түсініктеме (сол ретпен, әрқайсысы жаңа жолда)" },
  multi_choice: { a: "Жауап нұсқалары (әрқайсысы жаңа жолда)", b: "Дұрыс жауап нөмірлері (мысалы: 1, 3)" },
  matching: { a: "Жұптар: әр жолда «Сол жақ | Оң жақ»" },
  ordering: { a: "Элементтер ДҰРЫС ретпен (студентке араластырылып көрсетіледі)" },
  lesson_builder: { a: "Кезеңдер мен дұрыс әрекет: әр жолда «Кезең | Әрекет»", c: "Артық (қате) әрекеттер, әрқайсысы жаңа жолда" },
  find_mistake: { a: "Мәтін фрагменттері (әрқайсысы жаңа жолда)", b: "Қате бар фрагмент нөмірлері (мысалы: 3)" },
  fill_blank: { a: "Мәтін: бос орындарды {{1}}, {{2}} деп белгілеңіз", b: "Әр бос орынның жауабы (жаңа жолда; баламаларды / арқылы)", c: "Сөз банкі (міндетті емес, әрқайсысы жаңа жолда)" },
  crossword: { a: "Сөздер: әр жолда «Анықтама | жол | баған | across/down | СӨЗ» (жол мен баған 1-ден)", d: "Тор жолдары", e: "Тор бағандары" },
  reflection: { a: "Бағыттаушы сұрақтар (әрқайсысы жаңа жолда)", b: "Кілт сөздер (автоматты тексеру үшін, әрқайсысы жаңа жолда)", d: "Ең аз сөз саны" },
};

function toEditable(q: { type: QuestionType; prompt: string; explanation: string; points: number; payload: Record<string, unknown>; answer: Record<string, unknown> }): EQ {
  const p = q.payload as Record<string, never>;
  const a = q.answer as Record<string, never>;
  const e: EQ = { type: q.type, prompt: q.prompt, explanation: q.explanation ?? "", points: String(q.points ?? 1), a: "", b: "", c: "", d: "", e: "", g: String(p.game ?? p.mode ?? "") };
  const join = (x: unknown) => (Array.isArray(x) ? x.join("\n") : "");
  switch (q.type) {
    case "single_choice": case "scenario_choice": e.a = join(p.options); e.b = String((a.correct ?? 0) + 1); e.c = join(p.feedback); break;
    case "multi_choice": e.a = join(p.options); e.b = ((a.correct as number[]) ?? []).map((n) => n + 1).join(", "); break;
    case "matching": e.a = ((p.left as string[]) ?? []).map((l, i) => `${l} | ${(p.right as string[])[i] ?? ""}`).join("\n"); break;
    case "ordering": e.a = join(p.items); break;
    case "lesson_builder": e.a = ((p.stages as string[]) ?? []).map((s, i) => `${s} | ${(p.options as string[])[i] ?? ""}`).join("\n"); e.c = join(p.distractors); break;
    case "find_mistake": e.a = join(p.segments); e.b = ((a.indices as number[]) ?? []).map((n) => n + 1).join(", "); break;
    case "fill_blank": e.a = String(p.text ?? ""); e.b = ((a.blanks as string[][]) ?? []).map((v) => v.join(" / ")).join("\n"); e.c = join(p.bank); break;
    case "crossword": e.d = String(p.rows ?? 10); e.e = String(p.cols ?? 10); e.a = ((p.entries as { clue: string; row: number; col: number; direction: string }[]) ?? []).map((en, i) => `${en.clue} | ${en.row + 1} | ${en.col + 1} | ${en.direction} | ${(a.words as string[])?.[i] ?? ""}`).join("\n"); break;
    case "reflection": e.a = join(p.guiding); e.b = join(a.keywords); e.d = String(p.min_words ?? 60); break;
  }
  return e;
}

function toJson(e: EQ) {
  const j = toJsonBase(e);
  if (!e.g || !j) return j;
  const key = e.type === "single_choice" || e.type === "scenario_choice" ? "game" : "mode";
  return { ...j, payload: { ...j.payload, [key]: e.g } };
}

function toJsonBase(e: EQ) {
  const common = { type: e.type, prompt: e.prompt, explanation: e.explanation, points: Number(e.points) || 1 };
  const pairs = (s: string) => lines(s).map((l) => l.split("|").map((x) => x.trim()));
  switch (e.type) {
    case "single_choice": return { ...common, payload: { options: lines(e.a) }, answer: { correct: Number(e.b) - 1 } };
    case "scenario_choice": return { ...common, payload: { options: lines(e.a), feedback: lines(e.c) }, answer: { correct: Number(e.b) - 1 } };
    case "multi_choice": return { ...common, payload: { options: lines(e.a) }, answer: { correct: nums1(e.b) } };
    case "matching": { const pr = pairs(e.a); return { ...common, payload: { left: pr.map((x) => x[0]), right: pr.map((x) => x[1] ?? "") }, answer: {} }; }
    case "ordering": return { ...common, payload: { items: lines(e.a) }, answer: {} };
    case "lesson_builder": { const pr = pairs(e.a); return { ...common, payload: { stages: pr.map((x) => x[0]), options: pr.map((x) => x[1] ?? ""), distractors: lines(e.c) }, answer: {} }; }
    case "find_mistake": return { ...common, payload: { segments: lines(e.a) }, answer: { indices: nums1(e.b) } };
    case "fill_blank": return { ...common, payload: { text: e.a, bank: lines(e.c).length ? lines(e.c) : null }, answer: { blanks: lines(e.b).map((l) => l.split("/").map((x) => x.trim()).filter(Boolean)) } };
    case "crossword": {
      const rows = pairs(e.a);
      return { ...common, payload: { rows: Number(e.d), cols: Number(e.e), entries: rows.map((r) => ({ clue: r[0], row: Number(r[1]) - 1, col: Number(r[2]) - 1, direction: r[3] === "down" ? "down" : "across", length: (r[4] ?? "").length })) }, answer: { words: rows.map((r) => (r[4] ?? "").toLocaleUpperCase("kk-KZ")) } };
    }
    case "reflection": return { ...common, payload: { min_words: Number(e.d) || 60, guiding: lines(e.a) }, answer: { keywords: lines(e.b) } };
  }
}

const blank = (type: QuestionType): EQ => ({ type, prompt: "", explanation: "", points: "1", a: "", b: "", c: "", d: type === "crossword" ? "10" : type === "reflection" ? "60" : "", e: type === "crossword" ? "10" : "" });

export function QuestionEditor({ assignmentId, initial }: { assignmentId: string; initial: Parameters<typeof toEditable>[0][] }) {
  const [items, setItems] = useState<EQ[]>(() => initial.map(toEditable));
  const [open, setOpen] = useState<number | null>(initial.length ? null : 0);
  const [msg, setMsg] = useState<{ error?: string; ok?: string }>({});
  const [pending, start] = useTransition();
  const [newType, setNewType] = useState<QuestionType>("single_choice");
  const up = (i: number, k: keyof EQ, v: string) => setItems((l) => l.map((q, j) => (j === i ? { ...q, [k]: v } : q)));
  const move = (i: number, d: number) => setItems((l) => { const n = [...l]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); return n; });

  return (
    <div className="space-y-3">
      {items.map((q, i) => {
        const h = HELP[q.type];
        return (
          <div key={i} className="rounded-xl border border-line">
            <div className="flex items-center gap-2 px-4 py-2.5">
              <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex-1 truncate text-left text-[13.5px] font-semibold">
                <span className="mr-2 text-gold-600">{i + 1}.</span>{q.prompt || "Жаңа сұрақ"} <span className="ml-2 text-[11.5px] font-medium text-ink-muted">{QUESTION_TYPE_LABELS[q.type]}</span>
              </button>
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-ink-muted hover:bg-canvas disabled:opacity-30" aria-label="Жоғары"><ChevronUp className="h-4 w-4" /></button>
              <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-ink-muted hover:bg-canvas disabled:opacity-30" aria-label="Төмен"><ChevronDown className="h-4 w-4" /></button>
              <button type="button" onClick={() => setItems((l) => l.filter((_, j) => j !== i))} className="rounded p-1 text-danger hover:bg-canvas" aria-label="Жою"><Trash2 className="h-4 w-4" /></button>
            </div>
            {open === i && (
              <div className="grid gap-3 border-t border-line-soft bg-canvas/30 p-4 sm:grid-cols-2">
                <Field label="Сұрақ мәтіні" className="sm:col-span-2"><Textarea rows={2} value={q.prompt} onChange={(e) => up(i, "prompt", e.target.value)} /></Field>
                {GAME_OPTIONS[q.type] && (
                  <Field label="Ойын режимі" className="sm:col-span-2">
                    <Select value={q.g ?? ""} onChange={(e) => up(i, "g", e.target.value)}>
                      {GAME_OPTIONS[q.type]!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </Select>
                  </Field>
                )}
                {h.a && <Field label={h.a} className="sm:col-span-2"><Textarea rows={q.type === "fill_blank" ? 3 : 5} value={q.a} onChange={(e) => up(i, "a", e.target.value)} /></Field>}
                {h.b && <Field label={h.b} className={q.type === "fill_blank" || q.type === "reflection" ? "sm:col-span-2" : ""}>{q.type === "fill_blank" || q.type === "reflection" ? <Textarea rows={3} value={q.b} onChange={(e) => up(i, "b", e.target.value)} /> : <Input value={q.b} onChange={(e) => up(i, "b", e.target.value)} />}</Field>}
                {h.c && <Field label={h.c} className="sm:col-span-2"><Textarea rows={3} value={q.c} onChange={(e) => up(i, "c", e.target.value)} /></Field>}
                {h.d && <Field label={h.d}><Input type="number" value={q.d} onChange={(e) => up(i, "d", e.target.value)} /></Field>}
                {h.e && <Field label={h.e}><Input type="number" value={q.e} onChange={(e) => up(i, "e", e.target.value)} /></Field>}
                <Field label="Түсіндірме (жауаптан кейін көрсетіледі)" className="sm:col-span-2"><Textarea rows={2} value={q.explanation} onChange={(e) => up(i, "explanation", e.target.value)} /></Field>
                <Field label="Ұпай"><Input type="number" min={1} max={20} value={q.points} onChange={(e) => up(i, "points", e.target.value)} /></Field>
              </div>
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Сұрақ түрі" className="w-64">
          <Select value={newType} onChange={(e) => setNewType(e.target.value as QuestionType)}>
            {Object.entries(QUESTION_TYPE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </Select>
        </Field>
        <Button type="button" variant="outline" onClick={() => { setItems((l) => [...l, blank(newType)]); setOpen(items.length); }}><Plus className="h-4 w-4" /> Сұрақ қосу</Button>
      </div>
      <GenerateQuestionsButton body={() => ({ assignmentId })} onResult={(qs) => {
        // New questions join the game mode the existing ones use (e.g. all «Арқан тартыс»).
        const game = items.find((q) => q.type === "single_choice")?.g ?? "";
        setItems((l) => [...l, ...qs.map((q): EQ => ({ type: "single_choice", prompt: q.question, explanation: q.explanation, points: "1", a: q.options.join("\n"), b: String(q.correct + 1), c: "", d: "", e: "", g: game }))]);
        setOpen(null);
      }} />
      {msg.error && <Notice tone="error">{msg.error}</Notice>}
      {msg.ok && <Notice tone="success">{msg.ok}</Notice>}
      <Button disabled={pending} onClick={() => start(async () => setMsg(await saveQuestions(assignmentId, JSON.stringify(items.map(toJson)))))}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} Сұрақтарды сақтау
      </Button>
    </div>
  );
}
