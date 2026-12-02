export interface LevelDef {
  level: number;
  title: string;
  min_xp: number;
  description: string;
}

export const DEFAULT_LEVELS: LevelDef[] = [
  { level: 1, title: "Педагогикалық зерттеуші", min_xp: 0, description: "Кәсіптің негіздерімен танысып, алғашқы қадамдарды жасап жүрсіз." },
  { level: 2, title: "Жас педагог", min_xp: 300, description: "Негізгі ұғымдарды меңгеріп, тәжірибелік тапсырмаларға кірістіңіз." },
  { level: 3, title: "Болашақ ұстаз", min_xp: 800, description: "Педагогикалық жағдаяттарды саналы талдап, шешім қабылдай аласыз." },
  { level: 4, title: "Тәжірибелі педагог", min_xp: 1600, description: "Түрлі әдістерді икемді қолданып, коммуникацияны сенімді жүргізесіз." },
  { level: 5, title: "Педагог-шебер", min_xp: 3000, description: "Кәсіби құзыреттердің жоғары деңгейі: өзгелерге үлгі бола аласыз." },
];

export interface LevelInfo {
  current: LevelDef;
  next: LevelDef | null;
  progress: number; // 0..1 towards next level
  xpToNext: number;
}

export function levelFor(xp: number, levels: LevelDef[] = DEFAULT_LEVELS): LevelInfo {
  const sorted = [...levels].sort((a, b) => a.min_xp - b.min_xp);
  let idx = 0;
  sorted.forEach((l, i) => {
    if (xp >= l.min_xp) idx = i;
  });
  const current = sorted[idx];
  const next = sorted[idx + 1] ?? null;
  if (!next) return { current, next: null, progress: 1, xpToNext: 0 };
  const span = next.min_xp - current.min_xp;
  return { current, next, progress: span > 0 ? (xp - current.min_xp) / span : 1, xpToNext: next.min_xp - xp };
}

/** Consecutive-day streak ending today or yesterday, from ISO timestamps. */
export function computeStreak(timestamps: string[], now = new Date()): number {
  const days = new Set(timestamps.map((t) => dayKey(new Date(t))));
  let streak = 0;
  const cursor = new Date(now);
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** ISO week key (Monday-based), e.g. "2026-W49". */
export function weekKey(d: Date): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function startOfWeek(d: Date): Date {
  const r = new Date(d);
  const day = (r.getDay() + 6) % 7;
  r.setHours(0, 0, 0, 0);
  r.setDate(r.getDate() - day);
  return r;
}
