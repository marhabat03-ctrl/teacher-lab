import { AlertCircle, CheckCircle2, Info, type LucideIcon } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { themed } from "@/lib/palette";
import { ModuleArt, type ArtKey } from "@/components/brand/edu-art";
import { KoshkarMuiz, Shanyrak } from "@/components/brand/ornament";

export function Progress({ value, className, tone = "forest" }: { value: number; className?: string; tone?: "forest" | "gold" | "sage" }) {
  const v = Math.max(0, Math.min(100, value));
  const color = tone === "gold" ? "bg-gradient-to-r from-gold-300 to-gold" : tone === "sage" ? "bg-sage" : "bg-gradient-to-r from-forest-600 to-forest";
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-sage-100", className)} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-[width] duration-700 ease-out", color)} style={{ width: `${v}%` }} />
    </div>
  );
}

/** Circular progress ring — used for levels and scores. */
export function ProgressRing({ value, size = 88, stroke = 6, tone = "gold", children, className, track = "rgb(var(--c-sage-100))" }: { value: number; size?: number; stroke?: number; tone?: "gold" | "forest" | "ivory"; children?: React.ReactNode; className?: string; track?: string }) {
  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = tone === "forest" ? "rgb(var(--c-forest))" : tone === "ivory" ? "rgb(var(--c-onpri))" : "rgb(var(--c-gold))";
  return (
    <div className={cn("relative inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: "stroke-dashoffset .9s cubic-bezier(.22,1,.36,1)" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

export function Avatar({ name, color, size = 36, className }: { name: string; color?: string | null; size?: number; className?: string }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-card", className)}
      style={{ width: size, height: size, background: themed(color), fontSize: size * 0.36 }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-dashed border-line-strong bg-card/60 px-6 py-16 text-center">
      <KoshkarMuiz className="pointer-events-none absolute -bottom-6 left-1/2 h-40 w-40 -translate-x-1/2 text-gold/10" strokeWidth={1} />
      <span className="relative mb-4 flex h-12 w-12 rotate-45 items-center justify-center rounded-xl border border-gold/40 bg-gold-50">
        <Icon className="h-5 w-5 -rotate-45 text-gold-600" />
      </span>
      <h3 className="relative mt-2 text-[15.5px] font-semibold">{title}</h3>
      {description && <p className="relative mt-1.5 max-w-md text-[13.5px] leading-relaxed text-ink-muted">{description}</p>}
      {action && <div className="relative mt-5">{action}</div>}
    </div>
  );
}

export type HeaderVariant = "default" | "academic" | "dark" | "lab" | "heritage";

/**
 * Section header. Each platform area picks a variant that suits its content:
 * academic (lectures, library) · dark (games) · lab (AI Situation Lab) · heritage · default.
 */
export function PageHeader({ title, description, eyebrow, actions, art, variant = "default" }: { title: string; description?: string; eyebrow?: string; actions?: React.ReactNode; art?: ArtKey; variant?: HeaderVariant }) {
  if (variant === "dark" || variant === "lab") {
    const lab = variant === "lab";
    return (
      <header className={cn("relative mb-8 overflow-hidden rounded-3xl px-6 py-8 text-onpri shadow-lift sm:px-9 sm:py-10", lab ? "bg-forest-900" : "bg-forest hero-night")}>
        <div className={cn("pointer-events-none absolute inset-0", lab ? "lab-grid" : "kerege-bg-dark")} aria-hidden />
        {lab ? (
          <>
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sage/25 blur-3xl" aria-hidden />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-sage-200/60 to-transparent" aria-hidden />
          </>
        ) : (
          <Shanyrak className="pointer-events-none absolute -right-16 top-1/2 hidden h-[340px] w-[340px] -translate-y-1/2 text-onpri/15 sm:block" stroke="rgba(244,240,231,0.35)" />
        )}
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-3xl items-start gap-6">
            {art && <ModuleArt art={art} tone="dark" className="hidden h-24 w-24 md:block" />}
            <div>
              {eyebrow && (
                lab
                  ? <p className="mb-3 inline-flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.2em] text-onpri/60"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />{eyebrow}</p>
                  : <p className="eyebrow mb-3 text-gold-200 before:bg-gold-200">{eyebrow}</p>
              )}
              <h1 className="text-[26px] font-semibold leading-[1.15] text-onpri sm:text-[34px]">{title}</h1>
              {description && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-onpri/80">{description}</p>}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2 [&_a]:shadow-none">{actions}</div>}
        </div>
      </header>
    );
  }

  return (
    <header className={cn("relative mb-8 border-b pb-7", variant === "heritage" ? "border-gold/30" : "border-line")}>
      {variant === "heritage" && <KoshkarMuiz className="pointer-events-none absolute -top-6 right-0 hidden h-44 w-44 text-gold/20 md:block" strokeWidth={0.9} />}
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex max-w-3xl items-start gap-6">
          {art && variant !== "heritage" && <ModuleArt art={art} className="hidden h-[88px] w-[88px] sm:block" />}
          <div className="min-w-0">
            {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
            <h1 className={cn("font-semibold leading-[1.15] text-ink", variant === "academic" ? "text-[27px] sm:text-[36px]" : "text-[26px] sm:text-[34px]")}>{title}</h1>
            {description && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-muted">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <span className="absolute -bottom-px left-0 h-[2px] w-16 bg-gold" aria-hidden />
    </header>
  );
}

export function Notice({ tone = "info", children, className }: { tone?: "info" | "success" | "error" | "warning"; children: React.ReactNode; className?: string }) {
  const map = {
    info: { cls: "border-sage-200 bg-sage-50 text-brand", Icon: Info },
    success: { cls: "border-forest-100 bg-forest-50 text-brand", Icon: CheckCircle2 },
    error: { cls: "border-danger-200 bg-danger-50 text-danger-700", Icon: AlertCircle },
    warning: { cls: "border-gold-200 bg-gold-50 text-gold-700", Icon: AlertCircle },
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-3 rounded-xl border px-4 py-3 text-[13.5px] leading-relaxed", map.cls, className)}>
      <map.Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, accent = "forest" }: { label: string; value: React.ReactNode; hint?: string; icon: LucideIcon; accent?: "forest" | "gold" | "sage" }) {
  const accentCls = accent === "gold" ? "bg-gold-50 text-gold-600 ring-gold/20" : accent === "sage" ? "bg-sage-100 text-brand ring-forest/10" : "bg-forest text-gold-200 ring-forest/10";
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-line bg-card p-5 shadow-card transition duration-300 hover:border-gold-200">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12.5px] font-medium leading-snug text-ink-muted">{label}</p>
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1", accentCls)}><Icon className="h-[17px] w-[17px]" strokeWidth={1.75} /></span>
      </div>
      <p className="num mt-3 text-[28px] font-bold leading-none tracking-tight text-ink">{value}</p>
      {hint && <p className="mt-2 text-[12px] leading-snug text-ink-muted">{hint}</p>}
      <span className="absolute inset-x-5 bottom-0 h-[2px] origin-left scale-x-0 bg-gold transition-transform duration-500 group-hover:scale-x-100" aria-hidden />
    </div>
  );
}

/** Shown to users only in AI mode; the "demo" badge is for the admin settings page. */
export function ModeBadge({ mode, showDemo = false }: { mode: "ai" | "demo"; showDemo?: boolean }) {
  if (mode === "demo" && !showDemo) return null;
  return mode === "ai" ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-2.5 py-[3px] text-[11.5px] font-semibold text-brand ring-1 ring-inset ring-forest/10"><span className="h-1.5 w-1.5 rounded-full bg-forest" />Claude AI</span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 px-2.5 py-[3px] text-[11.5px] font-semibold text-gold-700 ring-1 ring-inset ring-gold/25" title="AI API кілті қосылмаған: жауаптар ережеге негізделген демо-қозғалтқышпен жасалады."><span className="h-1.5 w-1.5 rounded-full bg-gold" />Демо-режим</span>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 text-[17px] font-semibold"><span className="h-[7px] w-[7px] rotate-45 bg-gold" aria-hidden />{children}</h2>
      {action}
    </div>
  );
}
