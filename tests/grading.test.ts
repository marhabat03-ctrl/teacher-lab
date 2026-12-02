import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeAttempt, gradeQuestion, normalize, sanitizeQuestion } from "@/lib/scoring/grade";
import type { AssignmentQuestion } from "@/types/db";

const q = (type: AssignmentQuestion["type"], payload: object, answer: object = {}): AssignmentQuestion => ({
  id: `q-${type}`, assignment_id: "a", position: 1, type, prompt: "?", payload: payload as never, answer: answer as never, explanation: "", points: 1, created_at: "",
});

test("single choice: correct and incorrect", () => {
  const x = q("single_choice", { options: ["a", "b", "c"] }, { correct: 1 });
  assert.equal(gradeQuestion(x, 1).correct, true);
  assert.equal(gradeQuestion(x, 0).score, 0);
});

test("multi choice: partial credit and penalty for wrong picks", () => {
  const x = q("multi_choice", { options: ["a", "b", "c", "d"] }, { correct: [0, 2] });
  assert.equal(gradeQuestion(x, [0, 2]).score, 1);
  assert.equal(gradeQuestion(x, [0]).score, 0.5);
  assert.equal(gradeQuestion(x, [0, 1]).score, 0);
});

test("matching / ordering / lesson builder use opaque ids", () => {
  assert.equal(gradeQuestion(q("matching", { left: ["x", "y"], right: ["1", "2"] }), ["o0", "o1"]).correct, true);
  assert.equal(gradeQuestion(q("ordering", { items: ["a", "b", "c", "d"] }), ["o0", "o1", "o3", "o2"]).score, 0.5);
  assert.equal(gradeQuestion(q("lesson_builder", { stages: ["s1", "s2"], options: ["a", "b"], distractors: ["z"] }), ["o0", "d0"]).score, 0.5);
});

test("fill blank accepts variants, case- and punctuation-insensitive", () => {
  const x = q("fill_blank", { text: "{{1}} және {{2}}" }, { blanks: [["Мадақтау"], ["әдісі", "әдіс"]] });
  assert.equal(gradeQuestion(x, ["мадақтау.", "ӘДІС"]).correct, true);
});

test("crossword and find-mistake", () => {
  assert.equal(gradeQuestion(q("crossword", { rows: 5, cols: 5, entries: [] }, { words: ["АБВ", "ГД"] }), ["абв", "гд"]).correct, true);
  assert.equal(gradeQuestion(q("find_mistake", { segments: ["a", "b", "c"] }, { indices: [2] }), [2]).correct, true);
  assert.equal(gradeQuestion(q("find_mistake", { segments: ["a", "b", "c"] }, { indices: [2] }), [1]).score, 0);
});

test("reflection scores volume and keyword coverage", () => {
  const x = q("reflection", { min_words: 10 }, { keywords: ["жоспар", "даму"] });
  const good = gradeQuestion(x, "Менің даму жоспарым: әр апта сайын жаңа әдісті байқап көремін және нәтижесін талдаймын.");
  const weak = gradeQuestion(x, "Жақсы.");
  assert.ok(good.score > weak.score);
  assert.equal(good.correct, true);
});

test("sanitize never leaks answer keys and shuffles order-revealing payloads", () => {
  const items = Array.from({ length: 8 }, (_, i) => `item${i}`);
  const s = sanitizeQuestion(q("ordering", { items }), "seed");
  assert.equal("answer" in s, false);
  const ids = (s.payload.items as { id: string }[]).map((i) => i.id);
  assert.notDeepEqual(ids, items.map((_, i) => `o${i}`));
  const choice = sanitizeQuestion(q("single_choice", { options: ["a", "b"] }, { correct: 1 }), "s");
  assert.deepEqual(Object.keys(choice.payload), ["options"]);
});

test("attempt score is weighted by points", () => {
  const a = { ...q("single_choice", { options: ["a", "b"] }, { correct: 0 }), id: "1", points: 3 };
  const b = { ...q("single_choice", { options: ["a", "b"] }, { correct: 0 }), id: "2", points: 1 };
  assert.equal(gradeAttempt([a, b], { "1": 0, "2": 1 }).score, 75);
});

test("normalize handles Kazakh text", () => {
  assert.equal(normalize("  ҚАЗАҚ   Тілі! "), "қазақ тілі");
});
