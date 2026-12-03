"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Flag, Loader2, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export interface ChatMsg { id: string; role: "bot" | "user"; content: string; created_at: string }

const MOOD: Record<string, { label: string; cls: string }> = {
  calm: { label: "Сабырлы", cls: "bg-forest-50 text-forest" },
  neutral: { label: "Бейтарап", cls: "bg-surface text-ink" },
  tense: { label: "Шиеленісті", cls: "bg-gold-50 text-gold-700" },
  upset: { label: "Ренжулі", cls: "bg-danger-50 text-danger" },
  satisfied: { label: "Риза", cls: "bg-forest text-white" },
};

const time = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export function SimulationChat(props: {
  sessionId: string;
  botName: string;
  botSubtitle: string;
  avatarColor: string;
  messenger: boolean;
  initialMessages: ChatMsg[];
  initialTurns: number;
  maxTurns: number;
  initialResolved: boolean;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState(props.initialMessages);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mood, setMood] = useState<string | null>(null);
  const [turns, setTurns] = useState(props.initialTurns);
  const [resolved, setResolved] = useState(props.initialResolved);
  const endRef = useRef<HTMLDivElement>(null);
  const limit = turns >= props.maxTurns;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const content = text.trim();
    if (!content || sending || limit) return;
    setSending(true);
    setError(null);
    const optimistic: ChatMsg = { id: `tmp-${Date.now()}`, role: "user", content, created_at: new Date().toISOString() };
    setMessages((m) => [...m, optimistic]);
    setText("");
    try {
      const res = await fetch(`/api/simulations/${props.sessionId}/message`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Қате");
      setMessages((m) => [...m.filter((x) => x.id !== optimistic.id), data.userMessage, data.botMessage]);
      setMood(data.mood);
      setTurns(data.turnCount);
      setResolved(data.resolved);
      if (data.notice) setNotice(data.notice);
    } catch (err) {
      setMessages((m) => m.filter((x) => x.id !== optimistic.id));
      setText(content);
      setError(err instanceof Error ? err.message : "Хабарламаны жіберу мүмкін болмады.");
    } finally {
      setSending(false);
    }
  }

  async function finish() {
    setFinishing(true);
    setError(null);
    try {
      const res = await fetch(`/api/simulations/${props.sessionId}/finish`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Қате");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Бағалау алу мүмкін болмады.");
      setFinishing(false);
    }
  }

  const userTurns = messages.filter((m) => m.role === "user").length;

  return (
    <div className="flex h-[calc(100vh-180px)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <header className={cn("flex items-center gap-3 px-5 py-3.5", props.messenger ? "bg-forest text-ivory" : "relative bg-forest-900 text-ivory")}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ring-2 ring-white/30" style={{ background: props.avatarColor }}>
          {props.botName.slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] font-semibold">{props.botName}</p>
          <p className={cn("truncate text-[12px]", "text-ivory/65")}>{sending ? "жазып жатыр..." : props.botSubtitle}</p>
        </div>
        {mood && <span className={cn("hidden rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold sm:inline", MOOD[mood]?.cls)}>{MOOD[mood]?.label}</span>}
        <span className={cn("rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold", "num bg-ivory/10 font-mono ring-1 ring-ivory/15")}>{turns}/{props.maxTurns}</span>
      </header>

      <div className={cn("flex-1 space-y-3 overflow-y-auto px-4 py-5 scrollbar-thin sm:px-6", props.messenger ? "bg-[#EFEBE1] ornament-bg" : "lab-grid-light bg-ivory-50")} aria-live="polite">
        <p className="mx-auto w-fit rounded-full bg-white/80 px-3 py-1 text-[11.5px] text-ink-muted shadow-sm">Сіз мұғалім рөліндесіз. Жауабыңызды өз сөзіңізбен жазыңыз.</p>
        {messages.map((m) => (
          <div key={m.id} className={cn("flex animate-fade-up", m.role === "user" ? "justify-end" : "justify-start")}>
            <div className={cn(
              "relative max-w-[82%] px-3.5 pb-1.5 pt-2 text-[14px] leading-relaxed shadow-sm sm:max-w-[70%]",
              m.role === "user" ? "rounded-2xl rounded-tr-md bg-sage-100 text-ink" : "rounded-2xl rounded-tl-md bg-white text-ink ring-1 ring-line-soft",
            )}>
              <p className="whitespace-pre-wrap break-words">{m.content}</p>
              <p className="mt-0.5 flex items-center justify-end gap-1 text-[10.5px] text-ink-muted">
                {time(m.created_at)} {m.role === "user" && <CheckCheck className="h-3 w-3 text-sage" />}
              </p>
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="flex gap-1 rounded-2xl rounded-tl-md bg-white px-4 py-3 shadow-sm">
              {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-pulse-dot rounded-full bg-sage" style={{ animationDelay: `${i * 0.2}s` }} />)}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="space-y-2 border-t border-line-soft bg-white p-3 sm:p-4">
        {notice && <Notice tone="warning">{notice}</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        {(resolved || limit) && (
          <Notice tone={resolved ? "success" : "warning"}>
            {resolved ? "Сындарлы шешімге қол жеткізілді. Енді симуляцияны аяқтап, бағалау алыңыз." : "Хабарламалардың ең көп санына жеттіңіз. Симуляцияны аяқтап, бағалау алыңыз."}
          </Notice>
        )}
        <form onSubmit={send} className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            rows={1}
            maxLength={2000}
            disabled={sending || limit || finishing}
            placeholder={limit ? "Хабарлама шегі жетті" : "Хабарлама жазыңыз... (Enter — жіберу)"}
            aria-label="Хабарлама"
            className="max-h-36 min-h-[46px] flex-1 resize-none rounded-2xl border border-line-strong bg-ivory-50 px-4 py-3 text-[14px] focus:border-forest/40 focus:outline-none focus:ring-4 focus:ring-sage-100"
          />
          <Button type="submit" size="icon" className="h-[46px] w-[46px] rounded-full" disabled={!text.trim() || sending || limit} aria-label="Жіберу">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <SendHorizontal className="h-4 w-4" />}
          </Button>
        </form>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11.5px] text-ink-muted">Бағалау бүкіл диалог бойынша жасалады.</p>
          <Button size="sm" variant={resolved || limit ? "gold" : "outline"} onClick={finish} disabled={finishing || sending || userTurns === 0}>
            {finishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Flag className="h-3.5 w-3.5" />} Аяқтау және бағалау алу
          </Button>
        </div>
      </div>
    </div>
  );
}
