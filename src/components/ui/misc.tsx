import { AlertCircle, CheckCircle2, Info, type LucideIcon } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { ModuleArt, type ArtKey } from "@/components/brand/edu-art";

export function Progress({ value, className, tone = "forest" }: { value: number; className?: string; tone?: "forest" | "gold" | "sage" }) {
  const v = Math.max(0, Math.min(100, value));
  const color = tone === "gold" ? "bg-gold" : tone === "sage" ? "bg-sage" : "bg-forest";
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-surface", className)} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-all duration-700", color)} style={{ width: `${v}%` }} />
    </div>
  );
}

export function Avatar({ name, color, size = 36, className }: { name: string; color?: string | null; size?: number; className?: string }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white", className)}
      style={{ width: size, height: size, background: color ?? "#617D68", fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#ddd6c6] bg-white/60 px-6 py-14 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-50 text-gold-600"><Icon className="h-6 w-6" /></span>
      <h3 className="text-[15px] font-semibold">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, description, eyebrow, actions, art }: { title: string; description?: string; eyebrow?: string; actions?: React.ReactNode; art?: ArtKey }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex max-w-3xl items-center gap-5">
      {art && <ModuleArt art={art} className="hidden sm:block" />}
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-gold-600">{eyebrow}</p>}
        <h1 className="text-[26px] font-bold leading-tight sm:text-[30px]">{title}</h1>
        {description && <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{description}</p>}
      </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Notice({ tone = "info", children, className }: { tone?: "info" | "success" | "error" | "warning"; children: React.ReactNode; className?: string }) {
  const map = {
    info: { cls: "border-sage-200 bg-sage-50 text-forest", Icon: Info },
    success: { cls: "border-[#cfe0d3] bg-forest-50 text-forest", Icon: CheckCircle2 },
    error: { cls: "border-[#ecc9c2] bg-[#fbf0ee] text-[#8a352a]", Icon: AlertCircle },
    warning: { cls: "border-gold-200 bg-gold-50 text-gold-700", Icon: AlertCircle },
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[13.5px] leading-relaxed", map.cls, className)}>
      <map.Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, accent = "forest" }: { label: string; value: React.ReactNode; hint?: string; icon: LucideIcon; accent?: "forest" | "gold" | "sage" }) {
  const accentCls = accent === "gold" ? "bg-gold-50 text-gold-600" : accent === "sage" ? "bg-sage-50 text-sage-600" : "bg-forest-50 text-forest";
  return (
    <div className="rounded-2xl border border-[#ebe6da] bg-white p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-ink-muted">{label}</p>
        <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", accentCls)}><Icon className="h-[18px] w-[18px]" /></span>
      </div>
      <p className="mt-3 text-[26px] font-bold leading-none">{value}</p>
      {hint && <p className="mt-2 text-[12.5px] text-ink-muted">{hint}</p>}
    </div>
  );
}

export function ModeBadge({ mode }: { mode: "ai" | "demo" }) {
  return mode === "ai" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-2.5 py-0.5 text-[11.5px] font-semibold text-forest"><span className="h-1.5 w-1.5 rounded-full bg-forest" />Claude AI</span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 px-2.5 py-0.5 text-[11.5px] font-semibold text-gold-700" title="AI API кілті қосылмаған: жауаптар ережеге негізделген демо-қозғалтқышпен жасалады."><span className="h-1.5 w-1.5 rounded-full bg-gold" />Демо-режим</span>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="text-[17px] font-semibold">{children}</h2>
      {action}
    </div>
  );
}
