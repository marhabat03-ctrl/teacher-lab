import { randomBytes, scryptSync } from "node:crypto";
import { COMPETENCIES } from "@/lib/constants";
import { demoEvaluateSimulation } from "@/lib/ai/demo/evaluate";
import { DEFAULT_LEVELS } from "@/lib/scoring/levels";
import type { CompetencyKey, TableMap } from "@/types/db";
import { assignments, A_IDS } from "./assignments";
import { caseDefaults, cases, CASE_IDS } from "./cases";
import { CONTENT_VERSION, DEMO_PASSWORD, daysAgo, sid } from "./ids";
import { courses, lectures, L } from "./lectures";
import { heritage, resources } from "./library";
import { achievements, classroomScenarios, diagnostics } from "./practice";
import { bots, scenarioDefaults, scenarios } from "./simulations";
import { groups, GROUP_A, STUDENT_IDS, TEACHER_ID, users } from "./users";

export { DEMO_PASSWORD } from "./ids";
export { users as seedUsers } from "./users";

type Rows = { [K in keyof TableMap]: Partial<TableMap[K]>[] };

function hash(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
}

/** Deterministic pseudo-random in [0,1) from a string key. */
function rnd(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

const DEFAULT_MISSIONS = [
  { id: "m-lectures", title: "Білім қоржыны", description: "Осы аптада 2 лекцияны өзін-өзі тексерумен аяқтаңыз.", metric: "lectures_completed", target: 2, xp: 40 },
  { id: "m-assignments", title: "Ойын шебері", description: "Осы аптада 3 ойын тапсырмасынан өтіңіз.", metric: "assignments_passed", target: 3, xp: 60 },
  { id: "m-simulation", title: "Диалог шебері", description: "AI Situation Lab-та 1 симуляцияны аяқтаңыз.", metric: "simulations_completed", target: 1, xp: 50 },
  { id: "m-case", title: "Жағдаят талдаушы", description: "1 педагогикалық жағдаятқа жауап жіберіңіз.", metric: "cases_submitted", target: 1, xp: 40 },
];

/** Builds the full demo dataset. Pure: used by the demo store and by scripts/seed-supabase.ts. */
export function buildSeed(): Rows & { demo_credentials: { id: string; email: string; password_hash: string }[] } {
  const now = new Date().toISOString();
  const stamp = <T extends object>(r: T) => ({ created_at: now, updated_at: now, ...r });

  const rows: Rows = {
    profiles: users.map((u) => stamp({ id: u.id, full_name: u.full_name, email: u.email, group_id: u.group_id, avatar_color: u.avatar_color, bio: u.bio })),
    user_roles: users.map((u) => ({ id: sid(`role:${u.id}`), user_id: u.id, role: u.role, created_at: now })),
    groups: groups.map((g) => ({ ...g, created_at: now })),
    courses: courses.map(stamp),
    enrollments: STUDENT_IDS.flatMap((uid) => courses.map((c) => ({ id: sid(`enr:${uid}:${c.id}`), user_id: uid, course_id: c.id, created_at: now }))),
    lectures: lectures.map(stamp),
    lecture_attachments: [],
    lecture_progress: [],
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    assignments: assignments.map(({ questions: _q, ...a }) => stamp(a)),
    assignment_questions: assignments.flatMap((a) => a.questions.map((q, i) => ({ ...q, id: sid(`q:${a.id}:${i}`), assignment_id: a.id, position: i + 1, created_at: now }))),
    assignment_attempts: [],
    assignment_targets: [
      { id: sid("tgt:1"), assignment_id: A_IDS.builder, group_id: GROUP_A, due_date: daysAgo(-5), assigned_by: TEACHER_ID, created_at: daysAgo(3) },
      { id: sid("tgt:2"), assignment_id: A_IDS.scenario, group_id: GROUP_A, due_date: daysAgo(-3), assigned_by: TEACHER_ID, created_at: daysAgo(2) },
      { id: sid("tgt:3"), assignment_id: A_IDS.crossword, group_id: GROUP_A, due_date: daysAgo(-9), assigned_by: TEACHER_ID, created_at: daysAgo(1) },
      { id: sid("tgt:4"), assignment_id: A_IDS.reflection, group_id: GROUP_A, due_date: daysAgo(-7), assigned_by: TEACHER_ID, created_at: daysAgo(1) },
    ],
    simulation_bots: bots.map(stamp),
    simulation_scenarios: scenarios.map((s) => stamp({ max_turns: 10, ...scenarioDefaults, ...s })),
    simulation_sessions: [],
    simulation_messages: [],
    simulation_evaluations: [],
    case_studies: cases.map((c) => stamp({ ...caseDefaults, ...c })),
    case_submissions: [],
    methodology_resources: resources.map((r) => stamp({ ...r, file_path: null, file_name: null, file_size: null, status: "published" as const })),
    resource_favorites: [],
    heritage_materials: heritage.map((h) => stamp({ ...h, status: "published" as const })),
    achievements: achievements.map((a) => ({ ...a, created_at: now })),
    student_achievements: [],
    student_xp: [],
    diagnostics: diagnostics.map(stamp),
    diagnostic_results: [],
    classroom_scenarios: classroomScenarios.map((c) => stamp({ ...c, status: "published" as const, author_id: TEACHER_ID })),
    classroom_sessions: [],
    notifications: [],
    reflection_boards: [],
    reflection_notes: [],
    app_settings: [
      { key: "levels", value: DEFAULT_LEVELS, updated_at: now },
      { key: "weekly_missions", value: DEFAULT_MISSIONS, updated_at: now },
      { key: "content_version", value: CONTENT_VERSION, updated_at: now },
    ],
  };

  // Link a few cases to lectures.
  const lec = rows.lectures as TableMap["lectures"][];
  lec.find((l) => l.id === L.parentCommunication)!.related_case_ids = [CASE_IDS.parentChat, CASE_IDS.grading];
  lec.find((l) => l.id === L.inclusiveBasics)!.related_case_ids = [CASE_IDS.adhd, CASE_IDS.bilingual];
  lec.find((l) => l.id === L.childAge)!.related_case_ids = [CASE_IDS.newcomer, CASE_IDS.motivation];
  lec.find((l) => l.id === L.assessment)!.related_case_ids = [CASE_IDS.grading];

  /* ── Sample learning history so dashboards and charts have real data ── */
  const asgList = assignments.filter((a) => a.activity_type !== "reflection");
  STUDENT_IDS.forEach((uid, si) => {
    const activity = 0.35 + 0.6 * rnd(`act:${uid}`) * (si === 0 ? 1.4 : 1);
    // Lectures
    lectures.forEach((l, li) => {
      if (rnd(`lp:${uid}:${l.id}`) < activity) {
        const at = daysAgo(1 + ((li * 3 + si) % 18), 9 + (li % 8));
        rows.lecture_progress.push({ id: sid(`lp:${uid}:${l.id}`), user_id: uid, lecture_id: l.id, completed_at: at });
        rows.student_xp.push({ id: sid(`xp:l:${uid}:${l.id}`), user_id: uid, amount: l.xp_reward, source_type: "lecture", source_id: l.id, reason: `Лекция: ${l.title}`, created_at: at });
      }
    });
    // Assignments
    asgList.forEach((a, ai) => {
      if (a.id === A_IDS.builder && si === 0) return; // keep a pending task for the main demo student
      if (rnd(`at:${uid}:${a.id}`) < activity) {
        const score = Math.round(55 + 45 * rnd(`sc:${uid}:${a.id}`));
        const passed = score >= a.pass_threshold * 100;
        const at = daysAgo((ai * 2 + si) % 20, 11 + (ai % 7));
        const xp = passed ? Math.round((a.xp_reward * score) / 100) : 0;
        rows.assignment_attempts.push({
          id: sid(`att:${uid}:${a.id}`), assignment_id: a.id, user_id: uid, status: "submitted", responses: {}, results: [], score, passed,
          xp_awarded: xp, started_at: at, submitted_at: at, teacher_feedback: null, created_at: at,
        });
        if (xp) rows.student_xp.push({ id: sid(`xp:a:${uid}:${a.id}`), user_id: uid, amount: xp, source_type: "assignment", source_id: a.id, reason: `Тапсырма: ${a.title}`, created_at: at });
      }
    });
    // Cases
    cases.slice(0, 3).forEach((c, ci) => {
      if (rnd(`cs:${uid}:${c.id}`) < activity * 0.8) {
        const score = Math.round(50 + 45 * rnd(`css:${uid}:${c.id}`));
        const at = daysAgo(2 + ci * 4 + si, 15);
        rows.case_submissions.push({
          id: sid(`csub:${uid}:${c.id}`), case_id: c.id, user_id: uid, created_at: at, score, teacher_feedback: null,
          answer: "Алдымен мәселенің себебін анықтау үшін оқушымен және ата-анамен жеке сөйлесемін. Содан кейін нақты қадамдардан тұратын жоспар ұсынамын: сыныпта тұрақты ережелер енгізу, позитивті ынталандыру, қажет болса мектеп психологымен кеңесу. Нәтижесін екі аптадан кейін бірге талдаймыз.",
          analysis: { scores: caseDefaults.rubric.map((r) => ({ criterion: r.criterion, score: Math.round((r.max_score * score) / 100), max_score: r.max_score, comment: "Критерий ішінара ашылған." })), summary: "Талдау: жауап негізгі критерийлерді қамтиды, бірақ теориялық негіздемені күшейту қажет.", strengths: ["Шешім қадамдарға бөлінген."], improvements: ["Педагогикалық ұғымдармен дәлелдеңіз."], mode: "demo" },
        });
        rows.student_xp.push({ id: sid(`xp:c:${uid}:${c.id}`), user_id: uid, amount: Math.round(score * 0.6), source_type: "case", source_id: c.id, reason: `Жағдаят: ${c.title}`, created_at: at });
      }
    });
    // Diagnostics: initial for everyone, intermediate for some, final for a few
    const stages: [string, number][] = [["initial", 24], ["intermediate", 10], ["final", 1]];
    stages.forEach(([stage, ago], idx) => {
      if (idx === 1 && rnd(`d2:${uid}`) > 0.75) return;
      if (idx === 2 && si !== 1 && si !== 4) return; // keep "final" open for the main demo student
      const scores = Object.fromEntries(COMPETENCIES.map((c) => [c.key, Math.round(Math.min(100, 35 + 30 * rnd(`ds:${uid}:${c.key}`) + idx * (12 + 10 * rnd(`dg:${uid}:${c.key}`))))])) as Record<CompetencyKey, number>;
      const total = Math.round(Object.values(scores).reduce((a, b) => a + b, 0) / COMPETENCIES.length);
      const at = daysAgo(ago + si, 10);
      rows.diagnostic_results.push({ id: sid(`dr:${uid}:${stage}`), diagnostic_id: sid(`diag:${stage}`), user_id: uid, stage: stage as "initial", answers: {}, competency_scores: scores, total, mode: "auto", created_at: at });
      rows.student_xp.push({ id: sid(`xp:d:${uid}:${stage}`), user_id: uid, amount: 30, source_type: "diagnostic", source_id: sid(`diag:${stage}`), reason: "Педагогикалық диагностика", created_at: at });
    });
  });

  // A complete sample simulation for the main demo student (evaluated by the transparent demo rubric).
  const main = STUDENT_IDS[0];
  const scn = rows.simulation_scenarios[0] as TableMap["simulation_scenarios"];
  const sessionId = sid("sess:demo-1");
  const transcript: { role: "bot" | "user"; content: string }[] = [
    { role: "bot", content: scn.initial_message },
    { role: "user", content: "Сәлеметсіз бе! Хабарласқаныңызға рахмет. Сіздің алаңдауыңыз түсінікті, Алмастың үйде дайындалғанын білемін." },
    { role: "bot", content: "Түсінгеніңізге рахмет. Бірақ нақты қай тапсырмадан қате жіберді? Қандай критерий бойынша бағаланды?" },
    { role: "user", content: "Бақылау жұмысында мәтінді есептер бөлімінде қиындық байқадым, себебі ол есептің шартын толық оқымай шешкен. Критерийлер мен дескрипторларды көрсете аламын." },
    { role: "bot", content: "Жарайды, себебін ұқтым. Бірақ мен үйде қалай көмектесе аламын? Сіз сабақта не істейсіз?" },
    { role: "user", content: "Ұсынысым: аптасына екі рет сабақтан кейін 15 минут мәтінді есептермен бірге жұмыс істейміз. Ертең сағат 15:00-де мектепке келіп, жұмысын бірге қарап, жоспарды нақтылайық па?" },
    { role: "bot", content: "Жарайды, енді түсінікті болды. Уақыт бөліп, нақты жоспар ұсынғаныңызға рахмет. Келісілген уақытта міндетті түрде келемін." },
  ];
  const started = daysAgo(4, 18);
  rows.simulation_sessions.push({ id: sessionId, scenario_id: scn.id, user_id: main, status: "completed", mode: "demo", is_preview: false, turn_count: 3, resolved: true, end_reason: "resolved", started_at: started, ended_at: daysAgo(4, 19) });
  transcript.forEach((m, i) => rows.simulation_messages.push({ id: sid(`msg:demo-1:${i}`), session_id: sessionId, role: m.role, content: m.content, created_at: new Date(new Date(started).getTime() + i * 60000).toISOString() }));
  const ev = demoEvaluateSimulation(scn.criteria, transcript, true);
  const evScores = Object.fromEntries(ev.scores.map((s) => [s.key, s.score]));
  const total = Math.round((ev.scores.reduce((a, b) => a + b.score, 0) / (ev.scores.length * 5)) * 100);
  rows.simulation_evaluations.push({ id: sid("eval:demo-1"), session_id: sessionId, user_id: main, scores: evScores, total, summary: ev.summary, strengths: ev.strengths, mistakes: ev.mistakes, alternatives: ev.alternatives, recommendations: ev.recommendations, mode: "demo", created_at: daysAgo(4, 19) });
  rows.student_xp.push({ id: sid("xp:s:demo-1"), user_id: main, amount: Math.round(total * 0.8), source_type: "simulation", source_id: sessionId, reason: `Симуляция: ${scn.title}`, created_at: daysAgo(4, 19) });

  // Achievements consistent with the history above (recomputed on the next activity anyway).
  rows.student_achievements.push(
    { id: sid("sa:1"), user_id: main, achievement_id: sid("ach:first-step"), awarded_at: daysAgo(15) },
    { id: sid("sa:2"), user_id: main, achievement_id: sid("ach:dialog"), awarded_at: daysAgo(4) },
    { id: sid("sa:3"), user_id: main, achievement_id: sid("ach:self-aware"), awarded_at: daysAgo(24) },
  );
  rows.notifications.push(
    { id: sid("n:1"), user_id: main, title: "Жаңа тапсырма", body: "Оқытушы «Сабақ құрастырушы: 2-сынып, «Көбейту»» тапсырмасын тағайындады.", link: `/gamification/${A_IDS.builder}`, read_at: null, created_at: daysAgo(3) },
    { id: sid("n:2"), user_id: main, title: "Жаңа жетістік: Диалог шебері", body: "Алғашқы AI симуляциясын аяқтадыңыз.", link: "/profile", read_at: null, created_at: daysAgo(4) },
  );

  return {
    ...rows,
    demo_credentials: users.map((u) => ({ id: u.id, email: u.email, password_hash: hash(DEMO_PASSWORD) })),
  };
}
