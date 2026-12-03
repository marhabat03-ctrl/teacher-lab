"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button, type ButtonProps } from "./button";
import { cn } from "@/lib/utils";

/** Submit button that shows a spinner while the parent <form> server action runs. */
export function SubmitButton({ children, pendingText, ...props }: ButtonProps & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-busy={pending} {...props}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {pending ? pendingText ?? children : children}
    </Button>
  );
}

/** Two-step confirmation for destructive actions inside a form. */
export function ConfirmSubmit({ label, confirmLabel = "Растаймын", ...props }: ButtonProps & { label: string; confirmLabel?: string }) {
  const [armed, setArmed] = useState(false);
  const { pending } = useFormStatus();
  if (!armed) return <Button {...props} type="button" onClick={() => setArmed(true)}>{label}</Button>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Button {...props} type="submit" variant="danger" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{confirmLabel}</Button>
      <Button size={props.size} variant="ghost" type="button" onClick={() => setArmed(false)}>Болдырмау</Button>
    </span>
  );
}

/** Query-string driven tabs (works with server components). */
export function QueryTabs({ tabs, param = "tab", className }: { tabs: { value: string; label: string; count?: number }[]; param?: string; className?: string }) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const active = sp.get(param) ?? tabs[0]?.value;
  return (
    <div className={cn("no-scrollbar -mx-1 overflow-x-auto px-1", className)}>
      <div className="inline-flex min-w-max gap-1 rounded-2xl border border-line bg-white/80 p-1 shadow-sm" role="tablist">
        {tabs.map((t) => {
          const next = new URLSearchParams(sp.toString());
          next.set(param, t.value);
          const isActive = active === t.value;
          return (
            <Link
              key={t.value}
              role="tab"
              aria-selected={isActive}
              href={`${pathname}?${next.toString()}`}
              scroll={false}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-all duration-200",
                isActive ? "bg-forest text-ivory shadow-sm" : "text-ink-muted hover:bg-ivory hover:text-ink",
              )}
            >
              {t.label}
              {t.count !== undefined && <span className={cn("num rounded-full px-1.5 text-[11px]", isActive ? "bg-ivory/15 text-gold-200" : "bg-surface")}>{t.count}</span>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
