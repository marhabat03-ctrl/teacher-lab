import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeQuestion, isPairCorrect, sanitizeQuestion } from "@/lib/scoring/grade";
import type { AssignmentQuestion } from "@/types/db";

const q = (type: AssignmentQuestion["type"], payload: object, answer: object = {}): AssignmentQuestion => ({
  id: `g-${type}`, assignment_id: "a", position: 1, type, prompt: "?", payload: payload as never, answer: answer as never, explanation: "", points: 1, created_at: "",
});

test("categories: items sharing a category may use any option id with that text", () => {
  const x = q("matching", { mode: "categories", left: ["a", "b", "c"], right: ["X", "Y", "X"] });
  assert.equal(gradeQuestion(x, ["o2", "o1", "o0"]).correct, true);
  assert.equal(gradeQuestion(x, ["o1", "o1", "o0"]).score, 2 / 3);
  const s = sanitizeQuestion(x, "s");
  assert.deepEqual(s.payload.categories, ["X", "Y"]);
});

test("memory: server-tracked pairs and mistakes determine the score", () => {
  const x = q("matching", { mode: "memory", left: ["a", "b"], right: ["A", "B"] });
  assert.equal(isPairCorrect(x, 0, "o0"), true);
  assert.equal(isPairCorrect(x, 0, "o1"), false);
  assert.equal(gradeQuestion(x, { matched: ["o0", "o1"], mistakes: 0 }).correct, true);
  assert.ok(gradeQuestion(x, { matched: ["o0", "o1"], mistakes: 8 }).score < 1);
  assert.equal(gradeQuestion(x, { matched: ["o0", ""], mistakes: 0 }).score, 0.5);
});

test("word builder: tiles contain the answer letters and grading is case-insensitive", () => {
  const x = q("fill_blank", { mode: "word", text: "clue" }, { blanks: [["АСЫҚ"]] });
  const s = sanitizeQuestion(x, "seed");
  const letters = (s.payload.letters as { ch: string }[]).map((l) => l.ch).join("");
  for (const ch of "АСЫҚ") assert.ok(letters.includes(ch));
  assert.equal(s.payload.length, 4);
  assert.equal("answer" in s, false);
  assert.equal(gradeQuestion(x, ["асық"]).correct, true);
});

test("choice game tag is passed to the client without the answer", () => {
  const s = sanitizeQuestion(q("single_choice", { game: "arqan", options: ["a", "b"] }, { correct: 1 }), "s");
  assert.equal(s.payload.game, "arqan");
  assert.equal(JSON.stringify(s).includes("correct"), false);
});
