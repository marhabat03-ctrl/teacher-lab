import type { AssignmentQuestion, QuestionResult } from "@/types/db";
import { seededShuffle, wordCount } from "@/lib/utils";

/* Pure grading logic shared by the server and unit tests. Answer keys never reach the client. */

export interface ClientOption { id: string; text: string }
export interface ClientQuestion {
  id: string;
  type: AssignmentQuestion["type"];
  prompt: string;
  points: number;
  payload: Record<string, unknown>;
}

interface CrosswordEntry { clue: string; row: number; col: number; direction: "across" | "down"; length: number }

const str = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
const num = (v: unknown): number[] => (Array.isArray(v) ? v.map(Number).filter((n) => Number.isFinite(n)) : []);

export function normalize(text: string): string {
  return text.toLocaleLowerCase("kk-KZ").replace(/ё/g, "е").replace(/[.,!?;:«»"'()]/g, "").replace(/\s+/g, " ").trim();
}

/** Strips answer keys and shuffles where the canonical order would reveal the answer. */
export function sanitizeQuestion(q: AssignmentQuestion, seed: string): ClientQuestion {
  const p = q.payload;
  const base = { id: q.id, type: q.type, prompt: q.prompt, points: q.points };
  switch (q.type) {
    case "single_choice":
    case "scenario_choice":
    case "multi_choice":
      return { ...base, payload: { options: str(p.options), ...(p.game ? { game: String(p.game) } : {}) } };
    case "matching": {
      const right = str(p.right).map((text, i) => ({ id: `o${i}`, text }));
      const mode = p.mode === "memory" || p.mode === "categories" ? p.mode : undefined;
      const extra = mode === "categories" ? { categories: [...new Set(str(p.right))].sort() } : {};
      return { ...base, payload: { left: str(p.left), right: seededShuffle(right, seed + q.id), ...(mode ? { mode } : {}), ...extra } };
    }
    case "ordering": {
      const items = str(p.items).map((text, i) => ({ id: `o${i}`, text }));
      return { ...base, payload: { items: seededShuffle(items, seed + q.id) } };
    }
    case "lesson_builder": {
      const options = [
        ...str(p.options).map((text, i) => ({ id: `o${i}`, text })),
        ...str(p.distractors).map((text, i) => ({ id: `d${i}`, text })),
      ];
      return { ...base, payload: { stages: str(p.stages), options: seededShuffle(options, seed + q.id) } };
    }
    case "find_mistake":
      return { ...base, payload: { segments: str(p.segments), select_count: num((q.answer as { indices?: unknown }).indices).length || 1 } };
    case "fill_blank": {
      if (p.mode === "word") {
        // Word builder: letters of the answer (plus a few decoys), shuffled.
        const word = String(((q.answer as { blanks?: string[][] }).blanks ?? [[""]])[0]?.[0] ?? "").toLocaleUpperCase("kk-KZ");
        const decoys = "АӘБДЕҒҚЛМНОӨСТҰҮІ".split("").filter((c) => !word.includes(c)).slice(0, 3);
        const letters = seededShuffle([...word.replace(/\s/g, "").split(""), ...decoys], seed + q.id).map((ch, i) => ({ id: `l${i}`, ch }));
        return { ...base, payload: { mode: "word", clue: String(p.text ?? ""), length: word.replace(/\s/g, "").length, letters } };
      }
      return { ...base, payload: { text: String(p.text ?? ""), bank: p.bank ? seededShuffle(str(p.bank), seed + q.id) : null } };
    }
    case "crossword":
      return { ...base, payload: { rows: Number(p.rows), cols: Number(p.cols), entries: (p.entries as CrosswordEntry[]) ?? [] } };
    case "reflection":
      return { ...base, payload: { min_words: Number(p.min_words ?? 60), guiding: str(p.guiding) } };
    default:
      return { ...base, payload: {} };
  }
}

function result(q: AssignmentQuestion, score: number, solution: string, extra = ""): QuestionResult {
  const s = Math.max(0, Math.min(1, score));
  const correct = s >= 0.999;
  const feedback = correct
    ? `Дұрыс! ${q.explanation}`.trim()
    : s > 0
      ? `Жартылай дұрыс (${Math.round(s * 100)}%). ${extra}${q.explanation}`.trim()
      : `Қате. ${extra}${q.explanation}`.trim();
  return { question_id: q.id, correct, score: s, feedback, solution };
}

/** Resolves an opaque option id ("o3") to its text. */
function textOf(items: string[], id: string | undefined): string | undefined {
  const m = /^o(\d+)$/.exec(id ?? "");
  return m ? items[Number(m[1])] : undefined;
}

/** True when a memory-game pair (left item index, right option id) matches. */
export function isPairCorrect(q: AssignmentQuestion, leftIndex: number, rightId: string): boolean {
  const right = str(q.payload.right);
  return textOf(right, rightId) === right[leftIndex];
}

export function gradeQuestion(q: AssignmentQuestion, response: unknown): QuestionResult {
  const p = q.payload;
  const a = q.answer;
  switch (q.type) {
    case "single_choice":
    case "scenario_choice": {
      const options = str(p.options);
      const correct = Number(a.correct);
      const chosen = Number(response);
      const fb = str(p.feedback)[chosen];
      return result(q, chosen === correct ? 1 : 0, `Дұрыс жауап: ${options[correct] ?? "—"}`, fb ? `${fb} ` : "");
    }
    case "multi_choice": {
      const options = str(p.options);
      const correct = new Set(num(a.correct));
      const chosen = new Set(num(response));
      let hits = 0, wrong = 0;
      chosen.forEach((c) => (correct.has(c) ? hits++ : wrong++));
      const score = correct.size ? Math.max(0, (hits - wrong) / correct.size) : 0;
      return result(q, score, `Дұрыс жауаптар: ${[...correct].map((i) => options[i]).join("; ")}`);
    }
    case "matching": {
      const left = str(p.left), right = str(p.right);
      const solution = left.map((l, i) => `${l} → ${right[i]}`).join("; ");
      // Memory game: progress is tracked server-side as { matched: ids[], mistakes }.
      if (p.mode === "memory" && response && typeof response === "object" && !Array.isArray(response)) {
        const r = response as { matched?: unknown; mistakes?: unknown };
        const matched = str(r.matched);
        const hits = left.filter((_, i) => textOf(right, matched[i]) === right[i]).length;
        const mistakes = Math.max(0, Number(r.mistakes) || 0);
        const efficiency = Math.max(0.5, 1 - 0.05 * Math.max(0, mistakes - left.length));
        return result(q, left.length ? (hits / left.length) * efficiency : 0, solution, `Қате аударылған жұптар: ${mistakes}. `);
      }
      const resp = str(response);
      // Compared by text, so several items may share one category (sorting game).
      const hits = left.filter((_, i) => textOf(right, resp[i]) === right[i]).length;
      return result(q, left.length ? hits / left.length : 0, solution);
    }
    case "ordering": {
      const items = str(p.items);
      const resp = str(response);
      const hits = items.filter((_, i) => resp[i] === `o${i}`).length;
      return result(q, items.length ? hits / items.length : 0, `Дұрыс рет: ${items.map((t, i) => `${i + 1}) ${t}`).join(" ")}`);
    }
    case "lesson_builder": {
      const stages = str(p.stages), options = str(p.options);
      const resp = str(response);
      const hits = stages.filter((_, i) => resp[i] === `o${i}`).length;
      return result(q, stages.length ? hits / stages.length : 0, stages.map((s, i) => `${s}: ${options[i]}`).join("; "));
    }
    case "find_mistake": {
      const segments = str(p.segments);
      const correct = new Set(num(a.indices));
      const chosen = new Set(num(response));
      let hits = 0, wrong = 0;
      chosen.forEach((c) => (correct.has(c) ? hits++ : wrong++));
      const score = correct.size ? Math.max(0, (hits - wrong) / correct.size) : 0;
      return result(q, score, `Қате бар фрагмент: «${[...correct].map((i) => segments[i]).join("», «")}»`);
    }
    case "fill_blank": {
      const blanks = (a.blanks as string[][]) ?? [];
      const resp = str(response);
      const hits = blanks.filter((variants, i) => variants.some((v) => normalize(v) === normalize(resp[i] ?? ""))).length;
      return result(q, blanks.length ? hits / blanks.length : 0, `Дұрыс жауап: ${blanks.map((b) => b[0]).join(", ")}`);
    }
    case "crossword": {
      const words = str(a.words);
      const resp = str(response);
      const hits = words.filter((w, i) => normalize(w) === normalize(resp[i] ?? "")).length;
      return result(q, words.length ? hits / words.length : 0, `Сөздер: ${words.join(", ")}`);
    }
    case "reflection": {
      const text = String(response ?? "");
      const minWords = Number(p.min_words ?? 60);
      const keywords = str(a.keywords);
      const n = wordCount(text);
      const volume = Math.min(1, n / minWords);
      const norm = normalize(text);
      const covered = keywords.filter((k) => norm.includes(normalize(k)));
      const coverage = keywords.length ? covered.length / keywords.length : 1;
      const score = volume * 0.5 + coverage * 0.5;
      const missing = keywords.filter((k) => !covered.includes(k));
      const extra = `Көлемі: ${n}/${minWords} сөз. ${missing.length ? `Қамтылмаған аспектілер: ${missing.join(", ")}. ` : ""}`;
      const r = result(q, score >= 0.85 ? 1 : score, "Рефлексияны оқытушы қосымша қарап, пікір қалдыра алады.", extra);
      return r;
    }
    default:
      return result(q, 0, "—");
  }
}

export function gradeAttempt(questions: AssignmentQuestion[], responses: Record<string, unknown>) {
  const results = questions.map((q) => gradeQuestion(q, responses[q.id]));
  const totalPoints = questions.reduce((s, q) => s + q.points, 0) || 1;
  const earned = questions.reduce((s, q, i) => s + q.points * results[i].score, 0);
  return { results, score: Math.round((earned / totalPoints) * 100) };
}
