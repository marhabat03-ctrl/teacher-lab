import { test } from "node:test";
import assert from "node:assert/strict";
import { demoSimulationReply } from "@/lib/ai/demo/simulation";
import { demoEvaluateSimulation } from "@/lib/ai/demo/evaluate";
import { demoClassroomReaction, demoScoreOpen } from "@/lib/ai/demo/others";
import { DEFAULT_SIM_CRITERIA } from "@/lib/constants";
import type { SimulationScenario } from "@/types/db";

const scenario = { persona: "Талапшыл ата-ана", max_turns: 10 } as SimulationScenario;
type M = { role: "bot" | "user"; content: string };

const good: M[] = [
  { role: "bot", content: "Неге бағасы төмен?" },
  { role: "user", content: "Сәлеметсіз бе! Сіздің алаңдауыңыз түсінікті, бала үшін уайымдауыңыз орынды." },
  { role: "bot", content: "..." },
  { role: "user", content: "Бақылау жұмысында мәтінді есептерде қиындық байқадым, себебі шартын толық оқымаған. Бағалау критерийлерін көрсетемін." },
  { role: "bot", content: "..." },
  { role: "user", content: "Ұсынысым: аптасына екі рет бірге жаттығу жасаймыз. Ертең сағат 15:00-де кездесейік пе?" },
];
const bad: M[] = [
  { role: "bot", content: "Неге бағасы төмен?" },
  { role: "user", content: "Балаңыз жалқау, үйде қарамайсыз." },
  { role: "bot", content: "..." },
  { role: "user", content: "Менің шаруам емес." },
];

test("demo parent reaches resolution only after empathy, facts, plan and time", () => {
  assert.equal(demoSimulationReply("parent", scenario, good).resolved, true);
  assert.equal(demoSimulationReply("parent", scenario, good.slice(0, 4)).resolved, false);
  const r = demoSimulationReply("parent", scenario, bad);
  assert.equal(r.resolved, false);
  assert.equal(r.mood, "upset");
});

test("demo simulators answer greetings, small talk and goodbyes in kind", () => {
  for (const kind of ["parent", "student", "colleague", "administration"] as const) {
    const hi = demoSimulationReply(kind, scenario, [{ role: "bot", content: "..." }, { role: "user", content: "Сәлеметсіз бе!" }]);
    assert.match(hi.reply, /Сәлеметсіз бе/, kind);
    const how = demoSimulationReply(kind, scenario, [{ role: "bot", content: "..." }, { role: "user", content: "Қалайсыз?" }]);
    assert.doesNotMatch(how.reply, /Түсінбедім|Нақтырақ/, kind);
  }
  const done = demoSimulationReply("parent", scenario, [...good, { role: "bot", content: "..." }, { role: "user", content: "Рахмет, сау болыңыз!" }]);
  assert.match(done.reply, /Сау болыңыз/);
  const early = demoSimulationReply("parent", scenario, [{ role: "bot", content: "..." }, { role: "user", content: "Рахмет, сау болыңыз" }]);
  assert.equal(early.resolved, false);
});

test("demo evaluation scores a professional dialogue higher on every ethics-related criterion", () => {
  const g = demoEvaluateSimulation(DEFAULT_SIM_CRITERIA, good, true);
  const b = demoEvaluateSimulation(DEFAULT_SIM_CRITERIA, bad, false);
  const sum = (e: typeof g) => e.scores.reduce((s, x) => s + x.score, 0);
  assert.ok(sum(g) > sum(b));
  assert.equal(g.scores.length, 7);
  assert.ok(b.mistakes.length > 0);
  assert.ok(g.scores.every((s) => s.score >= 1 && s.score <= 5));
});

test("demo classroom: step-by-step visual instruction raises engagement of instruction-difficulty pupil", () => {
  const s = { pupils: [{ id: "p1", name: "Сая", profile: "instruction_difficulty", note: "" }] } as never;
  const up = demoClassroomReaction(s, { p1: 45 }, "Алдымен тақтадағы суретке қараңдар. 1) Санаңдар. 2) Жазыңдар.", 0);
  const down = demoClassroomReaction(s, { p1: 45 }, "Тыныш отыр!", 0);
  assert.ok(up.reactions[0].engagement > 45);
  assert.ok(down.reactions[0].engagement < 45);
});

test("demo classroom: pupils greet back, answer by name and say goodbye", () => {
  const s = { topic: "Көбейту", pupils: [
    { id: "p1", name: "Әли", profile: "active", note: "" }, { id: "p2", name: "Іңкәр", profile: "shy", note: "" },
    { id: "p3", name: "Ернұр", profile: "distracted", note: "" },
  ] } as never;
  const hi = demoClassroomReaction(s, {}, "Сәлеметсіздер ме, балалар!", 0);
  assert.ok(hi.reactions.length >= 3 && hi.reactions.every((r) => /сәлеметсіз/i.test(r.content)));
  const named = demoClassroomReaction(s, { p2: 45 }, "Іңкәр, 3 рет 2 неше болады?", 1);
  assert.equal(named.reactions[0].pupil_id, "p2");
  assert.ok(named.reactions[0].engagement > 45);
  const bye = demoClassroomReaction(s, {}, "Сау болыңдар!", 2);
  assert.ok(bye.reactions.every((r) => /сау болыңыз|рахмет/i.test(r.content)));
});

test("demo open-answer scoring is bounded 0..4", () => {
  const r = demoScoreOpen([{ id: "x", competency: "communication", type: "open", prompt: "", rubric: "эмпатия, критерий, кездесу" }], { x: "Эмпатия білдіріп, критерий бойынша түсіндіріп, кездесу ұсынамын." });
  assert.ok(r.items[0].score >= 0 && r.items[0].score <= 4);
});

test("demo question builder makes valid term-definition questions", async () => {
  const { demoGenerateQuestions } = await import("@/lib/ai/demo/questions");
  const terms = [
    { term: "Дидактика", definition: "Оқыту теориясы, білім беру мен оқытудың заңдылықтарын зерттейтін педагогика саласы" },
    { term: "Тәрбие", definition: "Тұлғаны мақсатты түрде қалыптастыру процесі" },
    { term: "Әдіс", definition: "Мұғалім мен оқушының бірлескен әрекетінің тәсілі" },
  ];
  const content = "**Рефлексия** — оқушының өз іс-әрекетін саналы түрде бағалауы және талдауы.";
  const { questions } = demoGenerateQuestions(terms, content, 5, 2);
  assert.equal(questions.length, 4);
  for (const q of questions) {
    assert.ok(q.options.length >= 3 && new Set(q.options).size === q.options.length);
    assert.ok(q.correct >= 0 && q.correct < q.options.length);
    assert.ok(q.question.includes("анықтамасы"));
  }
  assert.equal(demoGenerateQuestions(terms.slice(0, 2), "", 5).questions.length, 0);
});
