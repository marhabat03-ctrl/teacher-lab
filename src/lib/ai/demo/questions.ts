import type { KeyTerm } from "@/types/db";
import type { GeneratedQuestions } from "../schemas";

/**
 * DEMO-mode question builder (no AI key): turns the lecture's key terms into
 * "which term matches this definition?" questions, using the other terms as
 * distractors. Terms can also be picked up from **bold** words followed by a dash.
 */
export function termsFromContent(content: string): KeyTerm[] {
  const out: KeyTerm[] = [];
  for (const m of content.matchAll(/\*\*([^*\n]{2,60})\*\*\s*[—–-]\s*([^\n]{15,300})/g)) out.push({ term: m[1].trim(), definition: m[2].trim().replace(/\.$/, "") });
  return out;
}

export function demoGenerateQuestions(terms: KeyTerm[], content: string, count: number, seed = 0): GeneratedQuestions {
  const pool = [...terms, ...termsFromContent(content)].filter((t, i, a) => t.term && t.definition && a.findIndex((x) => x.term.toLowerCase() === t.term.toLowerCase()) === i);
  if (pool.length < 3) return { questions: [] };
  const questions = pool.slice(0, count).map((t, i) => {
    const others = pool.filter((x) => x !== t);
    const distractors = Array.from({ length: Math.min(3, others.length) }, (_, k) => others[(i + k * 2 + seed) % others.length].term)
      .filter((d, k, a) => a.indexOf(d) === k);
    const correct = (i + seed) % (distractors.length + 1);
    const options = [...distractors];
    options.splice(correct, 0, t.term);
    return {
      question: `«${t.definition.length > 220 ? `${t.definition.slice(0, 217)}…` : t.definition}» — бұл қай ұғымның анықтамасы?`,
      options, correct,
      explanation: `Бұл — «${t.term}» ұғымының анықтамасы.`,
    };
  });
  return { questions };
}
