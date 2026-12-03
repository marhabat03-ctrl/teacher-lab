"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import type { ClientOption, ClientQuestion } from "@/lib/scoring/grade";
import { Select, Textarea } from "@/components/ui/form";
import { cn, wordCount } from "@/lib/utils";
import { CategoriesQuestion, MemoryGame, WordQuestion } from "./games";

type Props<T> = { q: ClientQuestion; value: T | undefined; onChange: (v: T) => void; disabled?: boolean };

const optionCls = (selected: boolean) =>
  cn("flex w-full cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-left text-[14px] transition",
    selected ? "border-forest bg-forest-50 shadow-sm ring-1 ring-forest/10" : "border-line bg-white hover:border-gold-200 hover:bg-ivory-50");

export function ChoiceQuestion({ q, value, onChange, disabled, multi }: Props<number | number[]> & { multi?: boolean }) {
  const options = q.payload.options as string[];
  const selected = new Set(multi ? ((value as number[]) ?? []) : value === undefined ? [] : [value as number]);
  return (
    <div className="grid gap-2.5" role={multi ? "group" : "radiogroup"}>
      {multi && <p className="text-[12.5px] text-ink-muted">Бірнеше жауап таңдауға болады.</p>}
      {options.map((o, i) => (
        <button
          key={i} type="button" disabled={disabled} role={multi ? "checkbox" : "radio"} aria-checked={selected.has(i)}
          className={optionCls(selected.has(i))}
          onClick={() => {
            if (!multi) return onChange(i);
            const next = new Set(selected);
            if (next.has(i)) next.delete(i); else next.add(i);
            onChange([...next].sort());
          }}
        >
          <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border-2 text-[11px] font-bold", multi ? "rounded-md" : "rounded-full", selected.has(i) ? "border-forest bg-forest text-white" : "border-line-strong")}>
            {selected.has(i) ? "✓" : ""}
          </span>
          <span>{o}</span>
        </button>
      ))}
    </div>
  );
}

export function MatchingQuestion({ q, value, onChange, disabled }: Props<string[]>) {
  const left = q.payload.left as string[];
  const right = q.payload.right as ClientOption[];
  const current = value ?? left.map(() => "");
  return (
    <div className="space-y-3">
      {left.map((l, i) => (
        <div key={i} className="grid items-center gap-2 rounded-xl border border-line-soft bg-white p-3 sm:grid-cols-[1fr_1.4fr]">
          <p className="text-[14px] font-semibold text-forest">{l}</p>
          <Select aria-label={`${l} үшін сәйкестік`} disabled={disabled} value={current[i]} onChange={(e) => onChange(current.map((v, j) => (j === i ? e.target.value : v)))}>
            <option value="">— Таңдаңыз —</option>
            {right.map((r) => <option key={r.id} value={r.id} disabled={current.includes(r.id) && current[i] !== r.id}>{r.text}</option>)}
          </Select>
        </div>
      ))}
    </div>
  );
}

export function LessonBuilderQuestion({ q, value, onChange, disabled }: Props<string[]>) {
  const stages = q.payload.stages as string[];
  const options = q.payload.options as ClientOption[];
  const current = value ?? stages.map(() => "");
  return (
    <div className="space-y-3">
      <p className="text-[12.5px] text-ink-muted">Әр кезеңге бір әрекет таңдаңыз. Карточкалар саны кезеңдерден көп — артық әрекеттер сабақ мақсатына сай келмейді.</p>
      <ol className="relative space-y-3 border-l-2 border-dashed border-gold-200 pl-5">
        {stages.map((s, i) => (
          <li key={i} className="relative">
            <span className="absolute -left-[29px] top-3 flex h-6 w-6 items-center justify-center rounded-full bg-gold text-[11px] font-bold text-white">{i + 1}</span>
            <div className="rounded-xl border border-line-soft bg-white p-3">
              <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-forest">{s}</p>
              <Select aria-label={`${s} кезеңі`} disabled={disabled} value={current[i]} onChange={(e) => onChange(current.map((v, j) => (j === i ? e.target.value : v)))}>
                <option value="">— Әрекетті таңдаңыз —</option>
                {options.map((o) => <option key={o.id} value={o.id} disabled={current.includes(o.id) && current[i] !== o.id}>{o.text}</option>)}
              </Select>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function OrderingQuestion({ q, value, onChange, disabled }: Props<string[]>) {
  const items = q.payload.items as ClientOption[];
  const order = value ?? items.map((i) => i.id);
  const byId = useMemo(() => Object.fromEntries(items.map((i) => [i.id, i.text])), [items]);
  const [dragging, setDragging] = useState<number | null>(null);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    onChange(next);
  };
  return (
    <ol className="space-y-2" aria-label="Ретке келтірілетін тізім">
      {order.map((id, i) => (
        <li
          key={id}
          draggable={!disabled}
          onDragStart={() => setDragging(i)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => { if (dragging !== null) move(dragging, i); setDragging(null); }}
          className={cn("flex items-center gap-3 rounded-xl border bg-white px-3 py-2.5 text-[14px] transition", dragging === i ? "border-gold opacity-60" : "border-line", !disabled && "cursor-grab active:cursor-grabbing")}
        >
          <GripVertical className="h-4 w-4 shrink-0 text-ink-muted" />
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-canvas text-[12px] font-bold text-forest">{i + 1}</span>
          <span className="flex-1">{byId[id]}</span>
          <span className="flex gap-1">
            <button type="button" disabled={disabled || i === 0} onClick={() => move(i, i - 1)} className="rounded-md p-1.5 text-ink-muted hover:bg-canvas disabled:opacity-30" aria-label="Жоғары жылжыту"><ArrowUp className="h-4 w-4" /></button>
            <button type="button" disabled={disabled || i === order.length - 1} onClick={() => move(i, i + 1)} className="rounded-md p-1.5 text-ink-muted hover:bg-canvas disabled:opacity-30" aria-label="Төмен жылжыту"><ArrowDown className="h-4 w-4" /></button>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function FindMistakeQuestion({ q, value, onChange, disabled }: Props<number[]>) {
  const segments = q.payload.segments as string[];
  const count = Number(q.payload.select_count ?? 1);
  const selected = new Set(value ?? []);
  return (
    <div>
      <p className="mb-3 text-[12.5px] text-ink-muted">Қате бар {count > 1 ? `${count} фрагментті` : "фрагментті"} басып белгілеңіз.</p>
      <div className="rounded-2xl border border-line-soft bg-white p-4 leading-8">
        {segments.map((s, i) => (
          <button
            key={i} type="button" disabled={disabled} aria-pressed={selected.has(i)}
            onClick={() => {
              const next = new Set(selected);
              if (next.has(i)) next.delete(i);
              else { if (count === 1) next.clear(); next.add(i); }
              onChange([...next]);
            }}
            className={cn("mr-1 rounded-md px-1.5 py-0.5 text-left text-[14.5px] transition", selected.has(i) ? "bg-danger-100 text-danger-700 underline decoration-danger-400 decoration-wavy" : "hover:bg-gold-50")}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

export function FillBlankQuestion({ q, value, onChange, disabled }: Props<string[]>) {
  const text = String(q.payload.text ?? "");
  const bank = (q.payload.bank as string[] | null) ?? null;
  const parts = text.split(/(\{\{\d+\}\})/g);
  const blanks = parts.filter((p) => /^\{\{\d+\}\}$/.test(p)).length;
  const current = value ?? Array.from({ length: blanks }, () => "");
  let idx = -1;
  return (
    <div className="space-y-4">
      <p className="rounded-2xl border border-line-soft bg-white p-4 text-[15px] leading-[2.4]">
        {parts.map((p, i) => {
          if (!/^\{\{\d+\}\}$/.test(p)) return <span key={i}>{p}</span>;
          idx++;
          const k = idx;
          return (
            <input
              key={i} disabled={disabled} aria-label={`${k + 1}-бос орын`} value={current[k] ?? ""}
              onChange={(e) => onChange(current.map((v, j) => (j === k ? e.target.value : v)))}
              className="mx-1 inline-block w-36 rounded-lg border-b-2 border-gold bg-gold-50/60 px-2 py-0.5 text-center text-[14.5px] font-semibold text-forest focus:outline-none focus:ring-2 focus:ring-gold-200"
            />
          );
        })}
      </p>
      {bank && (
        <div>
          <p className="mb-2 text-[12px] font-semibold text-ink-muted">Сөз банкі (бос орынды таңдап, сөзді басыңыз):</p>
          <div className="flex flex-wrap gap-2">
            {bank.map((w) => (
              <button key={w} type="button" disabled={disabled} onClick={() => {
                const empty = current.findIndex((c) => !c);
                if (empty >= 0) onChange(current.map((v, j) => (j === empty ? w : v)));
              }} className="rounded-full border border-line bg-white px-3 py-1 text-[13px] font-medium hover:border-gold hover:bg-gold-50">{w}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface Entry { clue: string; row: number; col: number; direction: "across" | "down"; length: number }

export function CrosswordQuestion({ q, value, onChange, disabled }: Props<string[]>) {
  const rows = Number(q.payload.rows), cols = Number(q.payload.cols);
  const entries = q.payload.entries as Entry[];
  const cellsOf = (e: Entry) => Array.from({ length: e.length }, (_, k) => (e.direction === "across" ? [e.row, e.col + k] : [e.row + k, e.col]) as [number, number]);
  const active = new Map<string, number[]>(); // cell -> entry indices
  const starts = new Map<string, number>();
  entries.forEach((e, ei) => {
    cellsOf(e).forEach(([r, c]) => active.set(`${r}:${c}`, [...(active.get(`${r}:${c}`) ?? []), ei]));
    if (!starts.has(`${e.row}:${e.col}`)) starts.set(`${e.row}:${e.col}`, ei + 1);
  });
  // Grid letters are derived from the word responses so intersections stay consistent.
  const words = value ?? entries.map((e) => " ".repeat(e.length));
  const letter = (r: number, c: number) => {
    for (const ei of active.get(`${r}:${c}`) ?? []) {
      const e = entries[ei];
      const k = e.direction === "across" ? c - e.col : r - e.row;
      const ch = (words[ei] ?? "")[k];
      if (ch && ch !== " ") return ch;
    }
    return "";
  };
  const setLetter = (r: number, c: number, ch: string) => {
    const next = entries.map((e, ei) => {
      const w = (words[ei] ?? "").padEnd(e.length, " ").split("");
      if ((active.get(`${r}:${c}`) ?? []).includes(ei)) {
        const k = e.direction === "across" ? c - e.col : r - e.row;
        w[k] = ch || " ";
      }
      return w.join("");
    });
    onChange(next);
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
      <div className="overflow-x-auto">
        <div className="inline-grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${cols}, 2.15rem)` }}>
          {Array.from({ length: rows * cols }).map((_, i) => {
            const r = Math.floor(i / cols), c = i % cols;
            if (!active.has(`${r}:${c}`)) return <span key={i} className="h-[2.15rem] w-[2.15rem]" />;
            return (
              <span key={i} className="relative">
                {starts.has(`${r}:${c}`) && <span className="absolute left-0.5 top-0 text-[9px] font-bold text-gold-600">{starts.get(`${r}:${c}`)}</span>}
                <input
                  disabled={disabled} maxLength={1} aria-label={`Ұяшық ${r + 1}-${c + 1}`} value={letter(r, c)}
                  onChange={(e) => setLetter(r, c, e.target.value.slice(-1).toLocaleUpperCase("kk-KZ"))}
                  className="h-[2.15rem] w-[2.15rem] rounded-md border border-line-strong bg-white text-center text-[15px] font-bold uppercase text-forest focus:border-forest focus:outline-none focus:ring-2 focus:ring-sage-100"
                />
              </span>
            );
          })}
        </div>
      </div>
      <ol className="space-y-2 text-[13.5px]">
        {entries.map((e, i) => (
          <li key={i} className="rounded-lg bg-canvas px-3 py-2"><span className="font-bold text-gold-600">{i + 1}.</span> <span className="text-[11.5px] font-semibold uppercase text-ink-muted">{e.direction === "across" ? "Көлденең" : "Тігінен"}</span> — {e.clue} <span className="text-ink-muted">({e.length} әріп)</span></li>
        ))}
      </ol>
    </div>
  );
}

export function ReflectionQuestion({ q, value, onChange, disabled }: Props<string>) {
  const min = Number(q.payload.min_words ?? 60);
  const guiding = (q.payload.guiding as string[]) ?? [];
  const n = wordCount(value ?? "");
  return (
    <div className="space-y-3">
      {guiding.length > 0 && (
        <ul className="list-disc space-y-1 rounded-xl bg-canvas px-8 py-3 text-[13.5px] text-ink-muted marker:text-gold">{guiding.map((g) => <li key={g}>{g}</li>)}</ul>
      )}
      <Textarea disabled={disabled} rows={8} value={value ?? ""} onChange={(e) => onChange(e.target.value)} placeholder="Ойыңызды еркін жазыңыз..." aria-label="Рефлексия мәтіні" maxLength={6000} />
      <p className={cn("text-right text-[12px] font-semibold", n >= min ? "text-forest" : "text-ink-muted")}>{n} / {min} сөз</p>
    </div>
  );
}

export function QuestionRenderer(props: Props<unknown> & { attemptId?: string }) {
  const { q } = props;
  if (q.type === "matching" && q.payload.mode === "memory" && props.attemptId) return <MemoryGame attemptId={props.attemptId} q={q} onDone={props.onChange} disabled={props.disabled} />;
  if (q.type === "matching" && q.payload.mode === "categories") return <CategoriesQuestion q={q} value={props.value as string[] | undefined} onChange={props.onChange} disabled={props.disabled} />;
  if (q.type === "fill_blank" && q.payload.mode === "word") return <WordQuestion q={q} value={props.value as string[] | undefined} onChange={props.onChange} disabled={props.disabled} />;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = props as any;
  switch (q.type) {
    case "single_choice":
    case "scenario_choice": return <ChoiceQuestion {...p} />;
    case "multi_choice": return <ChoiceQuestion {...p} multi />;
    case "matching": return <MatchingQuestion {...p} />;
    case "lesson_builder": return <LessonBuilderQuestion {...p} />;
    case "ordering": return <OrderingQuestion {...p} />;
    case "find_mistake": return <FindMistakeQuestion {...p} />;
    case "fill_blank": return <FillBlankQuestion {...p} />;
    case "crossword": return <CrosswordQuestion {...p} />;
    case "reflection": return <ReflectionQuestion {...p} />;
    default: return <p className="text-sm text-ink-muted">Бұл сұрақ түрі қолдау көрсетілмейді.</p>;
  }
}

export function isAnswered(q: ClientQuestion, v: unknown): boolean {
  if (v === undefined || v === null) return false;
  if (typeof v === "number") return v >= 0;
  if (typeof v === "string") return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0 && v.some((x) => (typeof x === "string" ? x.trim() !== "" : true));
  return true;
}
