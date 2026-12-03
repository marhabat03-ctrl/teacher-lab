import Link from "next/link";
import { CornerOrnament } from "@/components/brand/ornament";
import { ArrowRight, Award, BookOpen, CheckCircle2, Flame, Footprints, HeartHandshake, MessagesSquare, Radar, School, SearchCheck, Sparkles, Target, Trophy } from "lucide-react";
import { claimMission } from "@/lib/actions/missions";
import { Progress } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/client";
import { cn, formatDate } from "@/lib/utils";
import type { MissionProgress } from "@/lib/scoring/progress";

const BADGE_ICONS: Record<string, typeof Award> = {
  footprints: Footprints, "book-open": BookOpen, "messages-square": MessagesSquare, "heart-handshake": HeartHandshake,
  "search-check": SearchCheck, flame: Flame, sparkles: Sparkles, trophy: Trophy, school: School, radar: Radar,
};

export function BadgeGrid({ badges, compact = false }: { badges: { id: string; title: string; description: string; icon: string; earned: string | null }[]; compact?: boolean }) {
  return (
    <div className={cn("grid gap-3", compact ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5")}>
      {badges.map((b) => {
        const Icon = BADGE_ICONS[b.icon] ?? Award;
        return (
          <div key={b.id} title={b.description} className={cn("flex flex-col items-center rounded-2xl border p-3 text-center transition", b.earned ? "border-gold/35 bg-gradient-to-b from-gold-50 to-white" : "border-dashed border-line-strong bg-white/70 opacity-60")}>
            <span className={cn("flex h-11 w-11 items-center justify-center rounded-full", b.earned ? "bg-forest text-gold-200 shadow-sm ring-2 ring-gold/40 ring-offset-2" : "bg-surface text-ink-muted")}>
              <Icon className="h-5 w-5" />
            </span>
            <p className="mt-2 text-[12px] font-semibold leading-tight">{b.title}</p>
            {!compact && <p className="mt-1 text-[11px] leading-snug text-ink-muted">{b.earned ? formatDate(b.earned) : b.description}</p>}
          </div>
        );
      })}
    </div>
  );
}

export function MissionList({ missions }: { missions: MissionProgress[] }) {
  return (
    <ul className="space-y-3">
      {missions.map((m) => (
        <li key={m.id} className={cn("rounded-xl border p-3.5 transition", m.completed ? "border-forest-100 bg-forest-50/40" : "border-line-soft bg-white")}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", m.completed ? "bg-forest text-gold-200" : "bg-sage-100 text-forest")}>
                {m.completed ? <CheckCircle2 className="h-4 w-4" /> : <Target className="h-4 w-4" />}
              </span>
              <div>
                <p className="text-[13.5px] font-semibold">{m.title}</p>
                <p className="text-[12.5px] text-ink-muted">{m.description}</p>
              </div>
            </div>
            <span className="shrink-0 text-[12px] font-bold text-gold-600">+{m.xp} XP</span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <Progress value={(m.progress / m.target) * 100} tone={m.completed ? "forest" : "gold"} className="h-1.5" />
            <span className="shrink-0 text-[12px] font-semibold text-ink-muted">{m.progress}/{m.target}</span>
            {m.completed && !m.claimed && (
              <form action={claimMission}>
                <input type="hidden" name="missionId" value={m.id} />
                <SubmitButton size="sm" variant="gold">Алу</SubmitButton>
              </form>
            )}
            {m.claimed && <span className="shrink-0 text-[12px] font-semibold text-forest">Алынды</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function RecentActivity({ items }: { items: { id: string; reason: string; amount: number; created_at: string }[] }) {
  if (!items.length) return <p className="py-6 text-center text-[13px] text-ink-muted">Әзірге белсенділік жоқ. Алғашқы тапсырмадан бастаңыз!</p>;
  return (
    <ul className="divide-y divide-line-soft">
      {items.map((r) => (
        <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{r.reason}</p>
            <p className="text-[11.5px] text-ink-muted">{formatDate(r.created_at)}</p>
          </div>
          <span className="shrink-0 num rounded-full bg-gold-50 px-2 py-0.5 text-[12px] font-bold text-gold-700 ring-1 ring-inset ring-gold/20">+{r.amount}</span>
        </li>
      ))}
    </ul>
  );
}

export function NextTaskCard({ title, text, href }: { title: string; text: string; href: string }) {
  return (
    <Link href={href} className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-gold/30 bg-white p-7 shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-gold">
      <CornerOrnament className="pointer-events-none absolute right-4 top-4 h-16 w-16 rotate-90 opacity-70" />
      <div className="relative">
        <p className="eyebrow">Ұсынылатын келесі қадам</p>
        <p className="mt-4 text-[19px] font-semibold leading-snug text-ink">{title}</p>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">{text}</p>
      </div>
      <span className="relative mt-7 inline-flex w-fit items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-[13px] font-semibold text-ivory transition-all group-hover:gap-3">Бастау <ArrowRight className="h-4 w-4" /></span>
    </Link>
  );
}
