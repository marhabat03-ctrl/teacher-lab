"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { markAllNotificationsRead } from "@/lib/actions/notifications";
import { relativeTime, cn } from "@/lib/utils";

export interface NotificationView { id: string; title: string; body: string; link: string | null; read: boolean; created_at: string }

export function NotificationBell({ items }: { items: NotificationView[] }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  const unread = items.filter((i) => !i.read).length;

  useEffect(() => {
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="relative rounded-xl border border-line bg-white p-2.5 text-ink shadow-sm transition hover:border-gold-200" aria-label={`Хабарламалар${unread ? `, оқылмаған: ${unread}` : ""}`} aria-expanded={open}>
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold px-1 text-[10.5px] font-bold text-white ring-2 ring-canvas">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-[340px] max-w-[calc(100vw-2rem)] animate-fade-up rounded-2xl border border-line bg-white shadow-lift">
          <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
            <p className="text-sm font-semibold">Хабарламалар</p>
            {unread > 0 && (
              <button disabled={pending} onClick={() => start(() => markAllNotificationsRead())} className="inline-flex items-center gap-1 text-[12px] font-semibold text-forest hover:underline disabled:opacity-50">
                <CheckCheck className="h-3.5 w-3.5" /> Барлығын оқылды деу
              </button>
            )}
          </div>
          <ul className="max-h-[360px] overflow-y-auto scrollbar-thin">
            {items.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-ink-muted">Әзірге хабарлама жоқ.</li>}
            {items.map((n) => {
              const content = (
                <div className={cn("px-4 py-3 transition hover:bg-canvas", !n.read && "border-l-2 border-gold bg-gold-50/50")}>
                  <p className="text-[13px] font-semibold">{n.title}</p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-ink-muted">{n.body}</p>
                  <p className="mt-1 text-[11px] text-ink-muted/80">{relativeTime(n.created_at)}</p>
                </div>
              );
              return <li key={n.id} className="border-b border-line-soft last:border-0">{n.link ? <Link href={n.link} onClick={() => setOpen(false)}>{content}</Link> : content}</li>;
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
