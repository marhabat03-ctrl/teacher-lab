/**
 * VR school · first pedagogical situation: «Қол көтерген оқушы».
 * Pure data, shared by the 3D client (dialogue) and the server action (scoring),
 * so the score is always recomputed on the server from the chosen option ids.
 */

export const VR_SCENARIO_ID = "5f1c2a7e-9b3d-4e61-8a2f-0c7d4b1e9a31";
export const VR_STUDENT_NAME = "Әлия";

export const VR_CRITERIA = [
  { key: "empathy", label: "Эмпатия және қолдау", description: "Оқушының сұрағын құрметтеп, оған қауіпсіз әрі жылы орта жасау." },
  { key: "scaffolding", label: "Ойлауға бағыттау", description: "Дайын жауап бермей, оқушыны жауапқа өз бетінше жеткізу (сатылай қолдау)." },
  { key: "feedback", label: "Кері байланыс", description: "Нақты мақтау, қатенің себебін түсіндіру және келесі қадамды ұсыну." },
] as const;

export type VrCriterionKey = (typeof VR_CRITERIA)[number]["key"];
export type VrQuality = "good" | "ok" | "bad";

export interface VrChoice {
  id: string;
  text: string;
  quality: VrQuality;
  scores: Record<VrCriterionKey, number>; // 1..5
  /** What the pupil says/does in answer. */
  reaction: string;
  /** Short pedagogical comment shown after the choice. */
  feedback: string;
}

export interface VrStep {
  id: string;
  line: string;
  choices: VrChoice[];
}

export const VR_STEPS: VrStep[] = [
  {
    id: "s1",
    line: "Апай, кешіріңізші... Мен 3 × 4 есебін шығара алмай жатырмын. Жауабы 7 сияқты, бірақ сенімді емеспін.",
    choices: [
      {
        id: "s1a", quality: "bad", text: "Тағы да тыңдамай отырсың ғой. Отыр, кейін көрерміз.",
        scores: { empathy: 1, scaffolding: 1, feedback: 1 },
        reaction: "(басын төмен салып, үнсіз отырады)",
        feedback: "Оқушының сұрағы еленбеді. Ол келесі жолы қол көтеруден қорқуы мүмкін. Сұрақ қою — оқуға деген ынтаның белгісі.",
      },
      {
        id: "s1b", quality: "ok", text: "Жоқ, 7 емес. Дұрысы — 12. Дәптеріңе жазып ал.",
        scores: { empathy: 3, scaffolding: 1, feedback: 2 },
        reaction: "(жауапты жазады, бірақ түсінбеген күйде қалады) Жарайды...",
        feedback: "Жауап дұрыс, бірақ дайын күйінде берілді. Оқушы қатесінің себебін түсінбеді: ол 3 пен 4-ті қосып қойған.",
      },
      {
        id: "s1c", quality: "good", text: "Жақсы сұрақ, Әлия! 3 × 4 дегеніміз — 4 алмадан тұратын 3 топ. Дәптеріңе салып, санап көрейікші?",
        scores: { empathy: 5, scaffolding: 5, feedback: 4 },
        reaction: "(дәптеріне алма салып санайды) 4, 8, 12... Апай, 12 екен ғой! Мен қосып қойыппын!",
        feedback: "Тамаша! Сұрақ қолдау тапты, ал көрнекі модель оқушыны жауапқа өз бетінше жеткізді.",
      },
    ],
  },
  {
    id: "s2",
    line: "Апай, енді түсіндім: 3 × 4 = 12. Ал 4 × 3 те 12 бола ма?",
    choices: [
      {
        id: "s2a", quality: "bad", text: "Бұл келесі сабақтың тақырыбы. Қазір асықпа.",
        scores: { empathy: 2, scaffolding: 1, feedback: 2 },
        reaction: "(қолын түсіреді) Жарайды...",
        feedback: "Оқушының сұрағы орынды еді. Қысқа жауап беріп, қызығушылығын қолдауға болатын еді.",
      },
      {
        id: "s2b", quality: "good", text: "Жарайсың, Әлия! Ал өзің қалай ойлайсың? 4 алмадан 3 топ пен 3 алмадан 4 топты салыстырып көрші.",
        scores: { empathy: 5, scaffolding: 5, feedback: 5 },
        reaction: "(салыстырады) Екеуі де 12! Орындарын ауыстырсақ та жауабы өзгермейді екен!",
        feedback: "Өте жақсы: мақтау нақты, ал жаңа сұрақ оқушыны көбейтудің ауыстырымдылық қасиетін өзі ашуға бағыттады.",
      },
      {
        id: "s2c", quality: "ok", text: "Иә, 12 болады. Отыра ғой.",
        scores: { empathy: 3, scaffolding: 2, feedback: 2 },
        reaction: "(отырады) Мм... неге екенін түсінбедім.",
        feedback: "Жауап дұрыс, бірақ оқушының өз бетінше ойлануына мүмкіндік берілмеді.",
      },
    ],
  },
  {
    id: "s3",
    line: "Апай, мен шығарғанымды сыныпқа айтып берсем бола ма?",
    choices: [
      {
        id: "s3a", quality: "ok", text: "Иә, бірақ тек жауабын ғана айт.",
        scores: { empathy: 3, scaffolding: 2, feedback: 3 },
        reaction: "Он екі... (отырады)",
        feedback: "Оқушы сөз алды, бірақ ойлау жолын бөлісу мүмкіндігі шектелді.",
      },
      {
        id: "s3b", quality: "bad", text: "Жоқ, уақыт аз. Келесі жолы.",
        scores: { empathy: 2, scaffolding: 1, feedback: 1 },
        reaction: "(көңілі түсіп, отырады)",
        feedback: "Оқушының белсенділігі тоқтатылды. Бір минуттық түсіндіру бүкіл сыныпқа пайдалы болар еді.",
      },
      {
        id: "s3c", quality: "good", text: "Әрине! Тақтаға шығып, алма суреттері арқылы түсіндіріп берші. Сынып, мұқият тыңдайық.",
        scores: { empathy: 5, scaffolding: 4, feedback: 5 },
        reaction: "(тақтаға шығып, сенімді түрде түсіндіреді) Қараңыздар: 4 алмадан 3 топ...",
        feedback: "Керемет! Оқушы өз ойын сыныппен бөлісті — бұл өзара оқытуды және сенімділікті дамытады.",
      },
    ],
  },
];

export interface VrScore {
  scores: Record<VrCriterionKey, number>;
  total: number; // 0..100
  picked: { step: VrStep; choice: VrChoice; best: VrChoice }[];
}

/** Scores a complete run. Returns null if the ids do not form one answer per step. */
export function scoreVrRun(choiceIds: string[]): VrScore | null {
  if (choiceIds.length !== VR_STEPS.length) return null;
  const picked: VrScore["picked"] = [];
  for (let i = 0; i < VR_STEPS.length; i++) {
    const step = VR_STEPS[i];
    const choice = step.choices.find((c) => c.id === choiceIds[i]);
    if (!choice) return null;
    const best = step.choices.reduce((a, b) => (sum(b.scores) > sum(a.scores) ? b : a));
    picked.push({ step, choice, best });
  }
  const scores = {} as Record<VrCriterionKey, number>;
  for (const c of VR_CRITERIA) scores[c.key] = Math.round((picked.reduce((s, p) => s + p.choice.scores[c.key], 0) / picked.length) * 10) / 10;
  const avg = VR_CRITERIA.reduce((s, c) => s + scores[c.key], 0) / VR_CRITERIA.length;
  return { scores, total: Math.round(((avg - 1) / 4) * 100), picked };
}

function sum(s: Record<VrCriterionKey, number>) {
  return s.empathy + s.scaffolding + s.feedback;
}
