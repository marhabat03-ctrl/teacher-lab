import Link from "next/link";
import { Award, BookOpen, CheckCircle2, Flame, Footprints, HeartHandshake, MessagesSquare, Radar, School, SearchCheck, Sparkles, Target, Trophy } from "lucide-react";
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
          <div key={b.id} title={b.description} className={cn("flex flex-col items-center rounded-2xl border p-3 text-center transition", b.earned ? "border-gold-200 bg-gold-50/60" : "border-dashed border-[#e2dccd] bg-white opacity-60")}>
            <span className={cn("flex h-11 w-11 items-center justify-center rounded-full", b.earned ? "bg-gold text-white shadow-sm" : "bg-surface text-ink-muted")}>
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
        <li key={m.id} className="rounded-xl border border-[#efeadf] p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", m.completed ? "bg-forest text-white" : "bg-surface text-sage")}>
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
    <ul className="divide-y divide-[#f1ede4]">
      {items.map((r) => (
        <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{r.reason}</p>
            <p className="text-[11.5px] text-ink-muted">{formatDate(r.created_at)}</p>
          </div>
          <span className="shrink-0 rounded-full bg-forest-50 px-2 py-0.5 text-[12px] font-bold text-forest">+{r.amount}</span>
        </li>
      ))}
    </ul>
  );
}

export function NextTaskCard({ title, text, href }: { title: string; text: string; href: string }) {
  return (
    <Link href={href} className="group relative block overflow-hidden rounded-2xl bg-forest p-6 text-white shadow-lift transition hover:bg-forest-600">
      <div className="ornament-bg absolute inset-0 opacity-40" />
      <div className="relative">
        <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gold-200">Ұсынылатын келесі қадам</p>
        <p className="mt-3 text-[18px] font-semibold leading-snug">{title}</p>
        <p className="mt-1.5 text-[13.5px] text-white/75">{text}</p>
        <span className="mt-5 inline-flex items-center gap-1 text-[13px] font-semibold text-gold-200 group-hover:gap-2 transition-all">Бастау →</span>
      </div>
    </Link>
  );
}
