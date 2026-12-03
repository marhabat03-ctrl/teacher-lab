"use client";

import { useActionState, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { saveEntity, type SaveState } from "@/lib/actions/admin";
import { ENTITIES, type FieldDef, type SubField } from "@/lib/content/entities";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/client";
import { Notice } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/ui/markdown";
import { STATUS_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { GenerateQuestionsButton } from "./generate-questions";

export type OptionsMap = Record<string, { value: string; label: string }[]>;

/** Converts stored values to the editable representation (e.g. 0-based → 1-based indexes). */
function toEditable(sf: SubField, v: unknown): unknown {
  if (sf.name === "correct" && typeof v === "number") return v + 1;
  if (sf.type === "lines" && Array.isArray(v)) return v.join("\n");
  return v ?? "";
}

function ObjectListField({ f, initial }: { f: Extract<FieldDef, { type: "objectList" }>; initial: Record<string, unknown>[] }) {
  const [items, setItems] = useState<Record<string, unknown>[]>(() => initial.map((it) => Object.fromEntries(f.fields.map((sf) => [sf.name, toEditable(sf, it[sf.name])]))));
  const [open, setOpen] = useState<number | null>(initial.length ? null : 0);
  const update = (i: number, name: string, v: unknown) => setItems((list) => list.map((it, j) => (j === i ? { ...it, [name]: v } : it)));
  const move = (i: number, d: number) => setItems((list) => {
    const n = [...list];
    const [x] = n.splice(i, 1);
    n.splice(i + d, 0, x);
    return n;
  });
  const anchor = useRef<HTMLDivElement>(null);
  // Self-check questions can be drafted from the lecture text that is currently in the form.
  const lectureSource = () => {
    const form = anchor.current?.closest("form");
    if (!form) return null;
    const fd = new FormData(form);
    let terms: { term: string; definition: string }[] = [];
    try { terms = (JSON.parse(String(fd.get("key_terms") ?? "[]")) as { term?: string; definition?: string }[]).filter((t) => t.term && t.definition).map((t) => ({ term: String(t.term), definition: String(t.definition) })); } catch { /* no terms */ }
    return { title: String(fd.get("title") ?? ""), content: String(fd.get("content") ?? ""), keyTerms: terms };
  };
  return (
    <div className="space-y-2" ref={anchor}>
      <input type="hidden" name={f.name} value={JSON.stringify(items)} />
      {f.name === "self_check" && (
        <GenerateQuestionsButton body={lectureSource} onResult={(qs) => {
          setItems((l) => [...l, ...qs.map((q) => ({ question: q.question, options: q.options.join("\n"), correct: q.correct + 1 }))]);
          setOpen(null);
        }} />
      )}
      {items.map((it, i) => {
        const title = String(it[f.fields[0].name] ?? it[f.fields[1]?.name] ?? "").slice(0, 80) || `${f.itemLabel} ${i + 1}`;
        return (
          <div key={i} className="rounded-xl border border-line bg-canvas/40">
            <div className="flex items-center gap-2 px-3 py-2">
              <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex-1 truncate text-left text-[13px] font-semibold"><span className="mr-2 text-gold-600">{i + 1}.</span>{title}</button>
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-ink-muted hover:bg-card disabled:opacity-30" aria-label="Жоғары"><ChevronUp className="h-4 w-4" /></button>
              <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-ink-muted hover:bg-card disabled:opacity-30" aria-label="Төмен"><ChevronDown className="h-4 w-4" /></button>
              <button type="button" onClick={() => setItems((l) => l.filter((_, j) => j !== i))} className="rounded p-1 text-danger hover:bg-card" aria-label="Жою"><Trash2 className="h-4 w-4" /></button>
            </div>
            {open === i && (
              <div className="grid gap-3 border-t border-line bg-card p-3 sm:grid-cols-2">
                {f.fields.map((sf) => (
                  <Field key={sf.name} label={sf.label} className={sf.type === "textarea" || sf.type === "lines" ? "sm:col-span-2" : ""}>
                    {sf.type === "select" ? (
                      <Select value={String(it[sf.name] ?? "")} onChange={(e) => update(i, sf.name, e.target.value)}>
                        <option value="">—</option>
                        {sf.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </Select>
                    ) : sf.type === "textarea" || sf.type === "lines" ? (
                      <Textarea rows={sf.type === "lines" ? 4 : 3} value={String(it[sf.name] ?? "")} onChange={(e) => update(i, sf.name, e.target.value)} />
                    ) : (
                      <Input type={sf.type === "number" ? "number" : "text"} value={String(it[sf.name] ?? "")} onChange={(e) => update(i, sf.name, e.target.value)} />
                    )}
                  </Field>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <Button type="button" size="sm" variant="outline" onClick={() => { setItems((l) => [...l, {}]); setOpen(items.length); }}><Plus className="h-3.5 w-3.5" /> {f.itemLabel} қосу</Button>
    </div>
  );
}

function MarkdownField({ f, initial }: { f: { name: string; rows?: number; maxLength?: number }; initial: string }) {
  const [value, setValue] = useState(initial);
  const [preview, setPreview] = useState(false);
  return (
    <div>
      <div className="mb-2 flex gap-1">
        <button type="button" onClick={() => setPreview(false)} className={cn("rounded-lg px-3 py-1 text-[12px] font-semibold", !preview ? "bg-forest text-white" : "bg-surface")}>Өңдеу</button>
        <button type="button" onClick={() => setPreview(true)} className={cn("rounded-lg px-3 py-1 text-[12px] font-semibold", preview ? "bg-forest text-white" : "bg-surface")}>Алдын ала қарау</button>
      </div>
      <Textarea name={f.name} rows={f.rows ?? 12} value={value} onChange={(e) => setValue(e.target.value)} maxLength={f.maxLength} className={cn("font-mono text-[13px]", preview && "hidden")} />
      {preview && <div className="min-h-[200px] rounded-xl border border-line bg-card p-5"><Markdown source={value || "_Мазмұн бос_"} /></div>}
    </div>
  );
}

export function EntityForm({ entity, id, initial, options, status }: { entity: string; id: string | null; initial: Record<string, unknown>; options: OptionsMap; status?: string }) {
  const def = ENTITIES[entity];
  const [state, action] = useActionState<SaveState, FormData>(saveEntity.bind(null, entity, id), {});
  const wide = (f: FieldDef) => ["textarea", "markdown", "lines", "multiselect", "objectList"].includes(f.type);

  return (
    <form action={action} className="space-y-5">
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.ok && <Notice tone="success">Өзгерістер сақталды.</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        {def.fields.map((f) => {
          const v = initial[f.name];
          return (
            <Field key={f.name} label={`${f.label}${"required" in f && f.required ? " *" : ""}`} hint={f.hint} htmlFor={f.name} className={wide(f) ? "sm:col-span-2" : ""}>
              {f.type === "text" || f.type === "url" ? (
                <Input id={f.name} name={f.name} type={f.type === "url" ? "url" : "text"} defaultValue={String(v ?? "")} maxLength={f.maxLength} required={f.required} />
              ) : f.type === "number" ? (
                <Input id={f.name} name={f.name} type="number" defaultValue={v === null || v === undefined ? "" : String(v)} min={f.min} max={f.max} step={f.step ?? 1} required={f.required} />
              ) : f.type === "textarea" ? (
                <Textarea id={f.name} name={f.name} rows={f.rows ?? 4} defaultValue={String(v ?? "")} maxLength={f.maxLength} required={f.required} />
              ) : f.type === "markdown" ? (
                <MarkdownField f={f} initial={String(v ?? "")} />
              ) : f.type === "lines" ? (
                <Textarea id={f.name} name={f.name} rows={f.rows ?? 4} defaultValue={Array.isArray(v) ? v.join("\n") : ""} />
              ) : f.type === "select" ? (
                <SelectField f={f} value={v === null || v === undefined ? "" : String(v)} options={f.options ?? options[f.optionsFrom ?? ""] ?? []} />
              ) : f.type === "multiselect" ? (
                <div className="grid max-h-56 gap-1.5 overflow-y-auto rounded-xl border border-line bg-card p-3 scrollbar-thin sm:grid-cols-2">
                  {(options[f.optionsFrom] ?? []).length === 0 && <p className="text-[12.5px] text-ink-muted">Таңдауға элемент жоқ.</p>}
                  {(options[f.optionsFrom] ?? []).map((o) => (
                    <label key={o.value} className="flex items-start gap-2 text-[13px]"><input type="checkbox" name={f.name} value={o.value} defaultChecked={Array.isArray(v) && v.includes(o.value)} className="mt-0.5 accent-forest" />{o.label}</label>
                  ))}
                </div>
              ) : f.type === "objectList" ? (
                <ObjectListField f={f} initial={Array.isArray(v) ? (v as Record<string, unknown>[]) : []} />
              ) : null}
            </Field>
          );
        })}
      </div>
      <div className="flex flex-wrap items-end gap-3 border-t border-line-soft pt-5">
        {def.hasStatus && (
          <Field label="Күйі" htmlFor="status" className="w-48">
            <Select id="status" name="status" defaultValue={status ?? "draft"}>
              {Object.entries(STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </Select>
          </Field>
        )}
        <SubmitButton pendingText="Сақталуда...">{id ? "Өзгерістерді сақтау" : `${def.label} құру`}</SubmitButton>
      </div>
    </form>
  );
}

function SelectField({ f, value, options }: { f: Extract<FieldDef, { type: "select" }>; value: string; options: { value: string; label: string }[] }) {
  const known = !value || options.some((o) => o.value === value);
  const [custom, setCustom] = useState(!known);
  if (custom && f.allowCustom) {
    return (
      <div className="flex gap-2">
        <Input id={f.name} name={f.name} defaultValue={value} required={f.required} maxLength={200} />
        <Button type="button" variant="ghost" size="sm" onClick={() => setCustom(false)}>Тізім</Button>
      </div>
    );
  }
  return (
    <div className="flex gap-2">
      <Select id={f.name} name={f.name} defaultValue={known ? value : ""} required={f.required}>
        <option value="">— Таңдаңыз —</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </Select>
      {f.allowCustom && <Button type="button" variant="ghost" size="sm" onClick={() => setCustom(true)}>Өзім жазамын</Button>}
    </div>
  );
}
