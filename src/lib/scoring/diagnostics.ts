import type { CompetencyKey, DiagnosticItem } from "@/types/db";
import { COMPETENCIES } from "@/lib/constants";

/** Consistent rubric for all stages: choice = 0/100, likert 1–5 = 0–100, open 0–4 = 0–100. */
export function scoreDiagnostic(items: DiagnosticItem[], answers: Record<string, unknown>, openScores: Record<string, number>) {
  const per: Record<string, number[]> = {};
  for (const item of items) {
    let v = 0;
    const a = answers[item.id];
    if (item.type === "choice") v = Number(a) === item.correct ? 100 : 0;
    else if (item.type === "likert") v = Number.isFinite(Number(a)) ? Math.max(0, Math.min(4, Number(a))) * 25 : 0;
    else v = Math.max(0, Math.min(4, openScores[item.id] ?? 0)) * 25;
    (per[item.competency] ??= []).push(v);
  }
  const competency_scores = Object.fromEntries(
    COMPETENCIES.map((c) => [c.key, per[c.key]?.length ? Math.round(per[c.key].reduce((x, y) => x + y, 0) / per[c.key].length) : 0]),
  ) as Record<CompetencyKey, number>;
  const present = COMPETENCIES.filter((c) => per[c.key]?.length);
  const total = present.length ? Math.round(present.reduce((s, c) => s + competency_scores[c.key], 0) / present.length) : 0;
  return { competency_scores, total };
}

export function levelLabel(score: number) {
  if (score >= 85) return "Жоғары";
  if (score >= 65) return "Жеткілікті";
  if (score >= 45) return "Орташа";
  return "Бастапқы";
}
