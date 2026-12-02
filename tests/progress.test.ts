import { test } from "node:test";
import assert from "node:assert/strict";
import { computeStreak, DEFAULT_LEVELS, levelFor, weekKey } from "@/lib/scoring/levels";
import { scoreDiagnostic } from "@/lib/scoring/diagnostics";
import type { DiagnosticItem } from "@/types/db";

test("levels: boundaries and progress", () => {
  assert.equal(levelFor(0).current.title, "Педагогикалық зерттеуші");
  assert.equal(levelFor(299).current.level, 1);
  assert.equal(levelFor(300).current.level, 2);
  assert.equal(levelFor(5000).next, null);
  assert.ok(Math.abs(levelFor(550).progress - 0.5) < 1e-9);
  assert.equal(DEFAULT_LEVELS.length, 5);
});

test("streak counts consecutive days ending today or yesterday", () => {
  const now = new Date("2026-12-02T12:00:00");
  const d = (s: string) => new Date(s).toISOString();
  assert.equal(computeStreak([d("2026-12-02T09:00:00"), d("2026-12-01T09:00:00"), d("2026-11-30T09:00:00")], now), 3);
  assert.equal(computeStreak([d("2026-12-01T09:00:00"), d("2026-11-30T09:00:00")], now), 2);
  assert.equal(computeStreak([d("2026-11-28T09:00:00")], now), 0);
});

test("week key is ISO-week based", () => {
  assert.equal(weekKey(new Date("2026-12-02T10:00:00")), "2026-W49");
});

test("diagnostic scoring uses one rubric for all stages", () => {
  const items: DiagnosticItem[] = [
    { id: "a", competency: "theory", type: "choice", prompt: "", options: ["x", "y"], correct: 1 },
    { id: "b", competency: "reflection", type: "likert", prompt: "", options: ["1", "2", "3", "4", "5"] },
    { id: "c", competency: "communication", type: "open", prompt: "" },
  ];
  const r = scoreDiagnostic(items, { a: 1, b: 4, c: "..." }, { c: 2 });
  assert.equal(r.competency_scores.theory, 100);
  assert.equal(r.competency_scores.reflection, 100);
  assert.equal(r.competency_scores.communication, 50);
  assert.equal(r.total, Math.round((100 + 100 + 50) / 3));
});
