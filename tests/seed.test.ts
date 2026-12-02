import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSeed } from "@/data/seed";
import type { TableMap } from "@/types/db";

const seed = buildSeed() as unknown as { [K in keyof TableMap]: TableMap[K][] };

test("demo content volume meets the specification", () => {
  assert.ok(seed.lectures.length >= 5);
  assert.ok(seed.assignments.length >= 10);
  assert.ok(seed.case_studies.length >= 10);
  assert.ok(seed.methodology_resources.length >= 10);
  const kind = (id: string) => seed.simulation_bots.find((b) => b.id === id)?.kind;
  const count = (k: string) => seed.simulation_scenarios.filter((s) => kind(s.bot_id) === k).length;
  assert.ok(count("parent") >= 5 && count("student") >= 5 && count("colleague") >= 3 && count("administration") >= 3);
  assert.equal(new Set(seed.diagnostics.map((d) => d.stage)).size, 3);
});

test("referential integrity of seed data", () => {
  const ids = (rows: { id: string }[]) => new Set(rows.map((r) => r.id));
  const lectures = ids(seed.lectures), courses = ids(seed.courses), cases = ids(seed.case_studies);
  seed.lectures.forEach((l) => { assert.ok(courses.has(l.course_id)); l.related_case_ids.forEach((c) => assert.ok(cases.has(c))); });
  seed.assignments.forEach((a) => a.lecture_id && assert.ok(lectures.has(a.lecture_id)));
  seed.heritage_materials.forEach((h) => h.lecture_ids.forEach((l) => assert.ok(lectures.has(l))));
  const all = (Object.entries(seed) as [string, { id?: string }[]][]).filter(([k]) => k !== "demo_credentials").flatMap(([, v]) => v);
  const allIds = all.map((r) => r.id).filter(Boolean);
  assert.equal(new Set(allIds).size, allIds.length, "ids must be unique");
});

test("self-check answers and matching pairs are well-formed", () => {
  seed.lectures.forEach((l) => l.self_check.forEach((q) => assert.ok(q.correct >= 0 && q.correct < q.options.length)));
  seed.assignment_questions.forEach((q) => {
    const p = q.payload as Record<string, unknown[]>;
    if (q.type === "matching") assert.equal(p.left.length, p.right.length);
    if (q.type === "lesson_builder") assert.equal(p.stages.length, p.options.length);
  });
});

test("crossword words fit the grid and intersections agree", () => {
  for (const q of seed.assignment_questions.filter((x) => x.type === "crossword")) {
    const p = q.payload as { rows: number; cols: number; entries: { row: number; col: number; direction: string; length: number }[] };
    const words = (q.answer as { words: string[] }).words;
    const grid = new Map<string, string>();
    p.entries.forEach((e, i) => {
      assert.equal(words[i].length, e.length, words[i]);
      for (let k = 0; k < e.length; k++) {
        const r = e.direction === "across" ? e.row : e.row + k;
        const c = e.direction === "across" ? e.col + k : e.col;
        assert.ok(r < p.rows && c < p.cols);
        const prev = grid.get(`${r}:${c}`);
        assert.ok(!prev || prev === words[i][k], `conflict at ${r},${c}`);
        grid.set(`${r}:${c}`, words[i][k]);
      }
    });
  }
});

test("diagnostic stages are structurally equivalent (same competency/type per slot)", () => {
  const [a, b, c] = ["initial", "intermediate", "final"].map((s) => seed.diagnostics.find((d) => d.stage === s)!);
  const shape = (d: typeof a) => d.items.map((i) => `${i.competency}:${i.type}`).join("|");
  assert.equal(shape(a), shape(b));
  assert.equal(shape(b), shape(c));
});
