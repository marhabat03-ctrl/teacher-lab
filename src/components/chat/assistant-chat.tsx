"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, SendHorizontal, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Markdown } from "@/components/ui/markdown";
import { ModeBadge, Notice } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

type Msg = { role: "user" | "assistant"; content: string; mode?: "ai" | "demo" };
const STORAGE_KEY = "tl-assistant-history";

const SUGGESTIONS = [
  "«Саралау» ұғымын мысалмен түсіндіріп бер",
  "2-сыныпқа «Зат есім» тақырыбына қысқа сабақ жоспарын құр",
  "Ұялшақ оқушыны сабаққа қалай тартуға болады?",
  "Бағаға наразы ата-анаға қалай жауап беремін?",
  "Инклюзивті сыныпта қандай стратегиялар тиімді?",
  "Ұлттық ойынды математика сабағында қалай қолдануға болады?",
];

export function AssistantChat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try { const saved = sessionStorage.getItem(STORAGE_KEY); if (saved) setMessages(JSON.parse(saved)); } catch { /* ignore */ }
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30))); } catch { /* ignore */ }
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  async function ask(q?: string) {
    const content = (q ?? text).trim();
    if (!content || loading) return;
    const next = [...messages, { role: "user" as const, content }].slice(-20);
    setMessages(next);
    setText("");
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: next.map(({ role, content }) => ({ role, content: content.slice(0, 4000) })) }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Қате");
      setMessages((m) => [...m, { role: "assistant", content: data.reply, mode: data.mode }]);
      setNotice(data.notice ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Жауап алу мүмкін болмады.");
      setMessages((m) => m.slice(0, -1));
      setText(content);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-200px)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="lab-grid-light flex-1 space-y-4 overflow-y-auto p-5 scrollbar-thin sm:p-7">
        {messages.length === 0 && (
          <div className="mx-auto max-w-xl py-6 text-center">
            <span className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-900 text-gold-200 shadow-lift"><span className="lab-grid absolute inset-0 rounded-2xl" /><Sparkles className="relative h-7 w-7" /></span>
            <h2 className="mt-4 text-[18px] font-semibold">Сәлеметсіз бе! Мен — AI педагог-ассистентпін.</h2>
            <p className="mt-2 text-[13.5px] text-ink-muted">Терминдерді түсіндіремін, әдіс ұсынамын, сабақ жоспарын құруға көмектесемін. Жалпы педагогикалық ұсыныстарды ресми талаптардан ажыратып көрсетемін.</p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {SUGGESTIONS.map((s) => <button key={s} onClick={() => ask(s)} className="group rounded-xl border border-line bg-ivory-50 px-3.5 py-3 text-left text-[13px] leading-snug transition hover:-translate-y-0.5 hover:border-gold-200 hover:bg-white hover:shadow-card">{s}</button>)}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            {m.role === "user" ? (
              <p className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-tr-md bg-forest px-4 py-2.5 text-[14px] text-ivory shadow-sm">{m.content}</p>
            ) : (
              <div className="max-w-[92%] rounded-2xl rounded-tl-md border border-line bg-white px-5 py-4 shadow-card">
                <Markdown source={m.content} className="text-[14px] [&_h2]:mt-3 [&_h2]:text-base" />
                {m.mode && <div className="mt-2"><ModeBadge mode={m.mode} /></div>}
              </div>
            )}
          </div>
        ))}
        {loading && <div className="flex items-center gap-2 text-[13px] text-ink-muted"><Loader2 className="h-4 w-4 animate-spin" /> Ассистент жауап дайындап жатыр...</div>}
        <div ref={endRef} />
      </div>
      <div className="space-y-2 border-t border-line-soft p-3 sm:p-4">
        {notice && <Notice tone="warning">{notice}</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="flex items-end gap-2">
          <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); } }} rows={1} maxLength={4000} placeholder="Сұрағыңызды жазыңыз..." aria-label="Сұрақ"
            className="max-h-40 min-h-[46px] flex-1 resize-none rounded-2xl border border-line-strong bg-ivory-50 px-4 py-3 text-[14px] focus:border-forest/40 focus:outline-none focus:ring-4 focus:ring-sage-100" />
          <Button type="submit" size="icon" className="h-[46px] w-[46px] rounded-full" disabled={!text.trim() || loading} aria-label="Жіберу"><SendHorizontal className="h-4 w-4" /></Button>
          {messages.length > 0 && <Button type="button" variant="ghost" size="icon" className="h-[46px] w-[46px]" onClick={() => setMessages([])} aria-label="Тарихты тазалау" title="Тарихты тазалау"><Trash2 className="h-4 w-4" /></Button>}
        </form>
      </div>
    </div>
  );
}
