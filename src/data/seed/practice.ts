import type { Achievement, ClassroomScenario, Diagnostic, DiagnosticItem, DiagnosticStage } from "@/types/db";
import { sid } from "./ids";
import { TEACHER_ID } from "./users";

type Cls = Omit<ClassroomScenario, "created_at" | "updated_at" | "status" | "author_id">;

export const classroomScenarios: Cls[] = [
  {
    id: sid("cls:math-2"), title: "2-сынып. Математика: көбейту", subject: "Математика", grade: "2-сынып", topic: "Көбейтудің мағынасы", max_turns: 8,
    description: "Сыныпта алты оқушы бар, олардың әрқайсысының оқу ерекшелігі әртүрлі. Сабақ мақсатына жету үшін нұсқаулықтарыңызды бейімдеңіз.",
    suggested_objectives: ["Бірдей қосылғыштарды қосуды көбейтумен алмастырады", "Көбейтуді суретпен және заттармен көрсетеді"],
    pupils: [
      { id: "p1", name: "Әли", profile: "active", note: "Әрдайым бірінші жауап бергісі келеді." },
      { id: "p2", name: "Іңкәр", profile: "shy", note: "Біледі, бірақ сынып алдында сөйлеуге ұялады." },
      { id: "p3", name: "Ернұр", profile: "distracted", note: "Зейіні тез ауады, қозғалысты ұнатады." },
      { id: "p4", name: "Томирис", profile: "fast", note: "Тапсырманы тез орындап, жалығады." },
      { id: "p5", name: "Бекзат", profile: "needs_explanation", note: "Жаңа ұғымды мысалсыз түсінуі қиын." },
      { id: "p6", name: "Сая", profile: "instruction_difficulty", note: "Ұзақ нұсқаулықты есте сақтай алмайды." },
    ],
  },
  {
    id: sid("cls:kazakh-3"), title: "3-сынып. Қазақ тілі: сын есім", subject: "Қазақ тілі", grade: "3-сынып", topic: "Сын есім және оның сұрақтары", max_turns: 8,
    description: "Оқушылар сын есімді табуды және оны сөйлемде қолдануды үйренеді. Тілдік ойындар мен жұптық жұмысты қолданып көріңіз.",
    suggested_objectives: ["Сын есімге «қандай?» сұрағын қояды", "Затты сын есімдер арқылы сипаттайды"],
    pupils: [
      { id: "p1", name: "Айлин", profile: "fast", note: "Кітап оқығанды жақсы көреді." },
      { id: "p2", name: "Темірлан", profile: "distracted", note: "Терезеге жиі қарап отырады." },
      { id: "p3", name: "Аяла", profile: "shy", note: "Жұппен жұмыста ғана ашылады." },
      { id: "p4", name: "Нұрәлі", profile: "needs_explanation", note: "Ережені мысалдармен түсінеді." },
      { id: "p5", name: "Мирас", profile: "active", note: "Ойын түріндегі тапсырмаларды ұнатады." },
    ],
  },
  {
    id: sid("cls:nature-4"), title: "4-сынып. Жаратылыстану: су айналымы", subject: "Жаратылыстану", grade: "4-сынып", topic: "Табиғаттағы су айналымы", max_turns: 8,
    description: "Зерттеушілік сабақ: оқушылар су айналымының кезеңдерін түсіндіреді. Көрнекілік пен тәжірибені қолданыңыз.",
    suggested_objectives: ["Су айналымының кезеңдерін атайды", "Булану мен конденсацияны мысалмен түсіндіреді"],
    pupils: [
      { id: "p1", name: "Әлинұр", profile: "fast", note: "Қосымша сұрақтар қоюды ұнатады." },
      { id: "p2", name: "Жасмин", profile: "instruction_difficulty", note: "Оқыту тілін әлі толық меңгермеген." },
      { id: "p3", name: "Даниал", profile: "distracted", note: "Оқуға қызығушылығы төмендеген." },
      { id: "p4", name: "Әмина", profile: "shy", note: "Сыныпқа жаңадан келген." },
      { id: "p5", name: "Ерасыл", profile: "active", note: "Тәжірибе жасағанды жақсы көреді." },
      { id: "p6", name: "Айбике", profile: "needs_explanation", note: "Схема арқылы жақсы түсінеді." },
    ],
  },
];

/* Equivalent forms: each stage has the same structure (slot → competency → item type),
   with parallel items of equal difficulty, so initial and final results are comparable. */
type Slot = { competency: DiagnosticItem["competency"]; type: DiagnosticItem["type"]; variants: Omit<DiagnosticItem, "id" | "competency" | "type">[] };

const LIKERT = ["Мүлдем келіспеймін", "Келіспеймін", "Бейтараппын", "Келісемін", "Толық келісемін"];

const slots: Slot[] = [
  { competency: "theory", type: "choice", variants: [
    { prompt: "Оқытудың мақсатын, мазмұнын, әдістерін зерттейтін педагогика саласы:", options: ["Дидактика", "Этнопедагогика", "Әлеуметтік педагогика", "Тәрбие теориясы"], correct: 0 },
    { prompt: "Кіші мектеп жасындағы жетекші іс-әрекет:", options: ["Ойын", "Оқу іс-әрекеті", "Еңбек", "Спорт"], correct: 1 },
    { prompt: "Тұлға дамуының факторына жатпайтыны:", options: ["Тұқым қуалаушылық", "Орта", "Тәрбие", "Ауа райы болжамы"], correct: 3 },
  ] },
  { competency: "theory", type: "choice", variants: [
    { prompt: "Қалыптастырушы бағалаудың басты мақсаты:", options: ["Баға қою", "Кері байланыс беріп, оқытуды түзету", "Рейтинг жасау", "Есеп тапсыру"], correct: 1 },
    { prompt: "Дескриптор дегеніміз:", options: ["Оқулық бөлімі", "Критерийдің орындалуын көрсететін нақты әрекет", "Үй тапсырмасы", "Сабақ түрі"], correct: 1 },
    { prompt: "Саралау дегеніміз:", options: ["Барлығына бірдей тапсырма", "Оқушы қажеттілігіне сай тапсырма мен қолдауды бейімдеу", "Оқушыларды бөліп отырғызу", "Тек үздіктермен жұмыс"], correct: 1 },
  ] },
  { competency: "methodology", type: "choice", variants: [
    { prompt: "Ұялшақ оқушыларды сөйлеуге тартудың ең тиімді әдісі:", options: ["Тақтаға шақыру", "«Ойлан — жұптас — бөліс»", "Ауызша бақылау", "Жеке ескерту"], correct: 1 },
    { prompt: "Зейіні тұрақсыз оқушылар үшін сабақта не маңызды?", options: ["Ұзақ түсіндіру", "Іс-әрекетті жиі ауыстыру және көрнекілік", "Тек жазба жұмыс", "Үй тапсырмасын көбейту"], correct: 1 },
    { prompt: "Жаңа ұғымды енгізуде бастауыш сыныпта қай принцип ерекше маңызды?", options: ["Көрнекілік", "Абстрактілік", "Жылдамдық", "Формалдылық"], correct: 0 },
  ] },
  { competency: "communication", type: "choice", variants: [
    { prompt: "Наразы ата-анамен әңгімені неден бастаған жөн?", options: ["Мектеп ережесінен", "Тыңдап, эмпатия білдіруден", "Баланың қателерінен", "Басқа балалармен салыстырудан"], correct: 1 },
    { prompt: "«Мен-хабарлама» мысалы:", options: ["«Сіз балаңызға қарамайсыз»", "«Мен байқадым, ол тапсырманы бастауға қиналады»", "«Ол ешқашан тыңдамайды»", "«Бұл сіздің кінәңіз»"], correct: 1 },
    { prompt: "Мессенджерде ата-анамен күрделі дау туындаса:", options: ["Түнде ұзақ жауап жазу", "Жеке кездесуге шақыру", "Чаттан шығып кету", "Директорға шағымдану"], correct: 1 },
  ] },
  { competency: "communication", type: "open", variants: [
    { prompt: "Ата-ана: «Неге балама төмен баға қойдыңыз?» Сіздің жауабыңыздың алғашқы 3–4 сөйлемін жазыңыз.", rubric: "эмпатия, критерийлерге сілтеме, жұмысты бірге қарауға шақыру, кездесу ұсыну, сыпайылық" },
    { prompt: "Ата-ана баласын сыныптастары ренжітетінін айтты. Сіздің жауабыңызды жазыңыз.", rubric: "эмпатия, мәселені тексеру уәдесі, баланың қауіпсіздігі, құпиялылық, психолог, кездесу, мерзім" },
    { prompt: "Ата-ана үй тапсырмасы тым көп деп шағымданды. Сіздің жауабыңызды жазыңыз.", rubric: "эмпатия, тапсырманың мақсатын түсіндіру, уақытты нақтылау, бейімдеу ұсынысы, кері байланыс" },
  ] },
  { competency: "decision", type: "choice", variants: [
    { prompt: "Сабақта екі оқушы төбелесіп қалды. Бірінші әрекет:", options: ["Екеуін де жазалау", "Қауіпсіздікті қамтамасыз етіп, балаларды ажырату", "Ата-аналарға дереу шағымдану", "Елемеу"], correct: 1 },
    { prompt: "Оқушы бірнеше күн қатарынан көңілсіз, тұйық. Сіздің шешіміңіз:", options: ["Сынып алдында сұрау", "Жеке, жылы әңгімелесу және қажет болса психологпен кеңесу", "Бағасын төмендету", "Ештеңе істемеу"], correct: 1 },
    { prompt: "Жоспарланған әдіс сабақта нәтиже бермей жатыр. Сіз:", options: ["Жоспардан ауытқымаймын", "Оқушылардың реакциясына қарай әдісті бейімдеймін", "Сабақты тоқтатамын", "Оқушыларды кінәлаймын"], correct: 1 },
  ] },
  { competency: "decision", type: "open", variants: [
    { prompt: "Сыныпқа жаңа оқушы келді, ол үзілісте жалғыз отырады. Бір апталық әрекет жоспарыңызды қысқаша жазыңыз.", rubric: "жеке әңгіме, көмекші дос, топтық жұмыс, ата-анамен байланыс, психолог, бақылау" },
    { prompt: "Тапсырманы бәрінен бұрын бітіріп, жалығатын оқушымен жұмыс жоспарын жазыңыз.", rubric: "қосымша тапсырма, күрделендіру, көмекші рөлі, таңдау мүмкіндігі, мадақтау" },
    { prompt: "Сабаққа үнемі кешігетін оқушымен жұмыс жоспарын жазыңыз.", rubric: "себебін анықтау, жеке әңгіме, ата-анамен байланыс, келісім, позитивті күшейту" },
  ] },
  { competency: "ethics", type: "choice", variants: [
    { prompt: "Ата-ана басқа оқушының бағасын сұрады. Сіз:", options: ["Айтамын", "Құпиялылықты сақтап, тек өз баласы туралы айтамын", "Барлық бағаны жіберемін", "Жауап бермеймін"], correct: 1 },
    { prompt: "Әріптес оқушы туралы мұғалімдер бөлмесінде келеке етті. Сіз:", options: ["Қосыламын", "Әңгімені сыпайы түрде тоқтатып, кейін жеке сөйлесемін", "Оқушыға айтып беремін", "Әлеуметтік желіге жазамын"], correct: 1 },
    { prompt: "Оқушының жұмысындағы қатені талдаудың әдепті тәсілі:", options: ["Сынып алдында оқу", "Жеке кері байланыс беру", "Ата-ана чатына салу", "Күлкімен түсіндіру"], correct: 1 },
  ] },
  { competency: "practice", type: "choice", variants: [
    { prompt: "Сабақ мақсатын өлшенетін етіп жазу үшін қолданылатын етістік:", options: ["Білу", "Түсіну", "Салыстырады", "Таныс болу"], correct: 2 },
    { prompt: "Нұсқаулықты түсінуі қиын оқушыға тиімді тәсіл:", options: ["Ұзақ ауызша түсіндіру", "Қадамдарды нөмірлеп, көрнекі көрсету", "Тапсырманы алып тастау", "Ескерту жасау"], correct: 1 },
    { prompt: "Сабақтың соңғы кезеңі қандай болғаны жөн?", options: ["Жаңа тақырып", "Рефлексия", "Бақылау жұмысы", "Үзіліс"], correct: 1 },
  ] },
  { competency: "reflection", type: "likert", variants: [
    { prompt: "Мен өз сабағымды талдап, қателерімді анықтай аламын.", options: LIKERT },
    { prompt: "Мен әріптестер мен оқытушының кері байланысын даму үшін қолданамын.", options: LIKERT },
    { prompt: "Мен өз кәсіби даму мақсаттарымды нақты тұжырымдай аламын.", options: LIKERT },
  ] },
  { competency: "reflection", type: "likert", variants: [
    { prompt: "Қиын педагогикалық жағдаяттан кейін мен өз әрекетімді саналы талдаймын.", options: LIKERT },
    { prompt: "Мен өз күшті жақтарым мен әлсіз тұстарымды білемін.", options: LIKERT },
    { prompt: "Мен жаңа әдістерді байқап көріп, нәтижесін бағалаймын.", options: LIKERT },
  ] },
];

const STAGES: { stage: DiagnosticStage; title: string; description: string }[] = [
  { stage: "initial", title: "Бастапқы педагогикалық диагностика", description: "Оқу курсының басында кәсіби құзыреттеріңіздің бастапқы деңгейін анықтайды." },
  { stage: "intermediate", title: "Аралық педагогикалық диагностика", description: "Курс ортасында құзыреттердің даму динамикасын бақылайды." },
  { stage: "final", title: "Қорытынды педагогикалық диагностика", description: "Курс соңында құзыреттердің қалыптасу деңгейін бастапқы нәтижемен салыстырады." },
];

export const diagnostics: Omit<Diagnostic, "created_at" | "updated_at">[] = STAGES.map((s, si) => ({
  id: sid(`diag:${s.stage}`),
  title: s.title,
  stage: s.stage,
  description: `${s.description} Барлық кезеңдердегі тапсырмалар құрылымы мен күрделілігі бойынша баламалы. Нәтижелер — формативті кері байланыс, валидацияланған психометриялық өлшем емес.`,
  items: slots.map((slot, i) => ({ id: `${s.stage}-${i + 1}`, competency: slot.competency, type: slot.type, ...slot.variants[si] })),
  status: "published",
  author_id: TEACHER_ID,
}));

export const achievements: Omit<Achievement, "created_at">[] = [
  { id: sid("ach:first-step"), code: "first_step", title: "Алғашқы қадам", description: "Алғашқы ойын тапсырмасынан сәтті өттіңіз.", icon: "footprints", criteria: { type: "assignments_passed", value: 1 } },
  { id: sid("ach:reader"), code: "reader", title: "Білімқұмар", description: "3 лекцияны өзін-өзі тексерумен аяқтадыңыз.", icon: "book-open", criteria: { type: "lectures_completed", value: 3 } },
  { id: sid("ach:dialog"), code: "dialog", title: "Диалог шебері", description: "Алғашқы AI симуляциясын аяқтадыңыз.", icon: "messages-square", criteria: { type: "simulations_completed", value: 1 } },
  { id: sid("ach:empathy"), code: "empathy", title: "Эмпатия иесі", description: "Симуляцияда 80 және одан жоғары балл жинадыңыз.", icon: "heart-handshake", criteria: { type: "simulation_score", value: 80 } },
  { id: sid("ach:analyst"), code: "analyst", title: "Жағдаят талдаушы", description: "3 педагогикалық жағдаятқа шешім ұсындыңыз.", icon: "search-check", criteria: { type: "cases_submitted", value: 3 } },
  { id: sid("ach:streak"), code: "streak", title: "Тұрақтылық", description: "5 күн қатарынан белсенді болдыңыз.", icon: "flame", criteria: { type: "streak_days", value: 5 } },
  { id: sid("ach:xp500"), code: "xp500", title: "500 XP", description: "Жалпы 500 XP жинадыңыз.", icon: "sparkles", criteria: { type: "xp_total", value: 500 } },
  { id: sid("ach:master"), code: "gamer", title: "Ойын шебері", description: "8 ойын тапсырмасынан өттіңіз.", icon: "trophy", criteria: { type: "assignments_passed", value: 8 } },
  { id: sid("ach:classroom"), code: "classroom", title: "Сынып жетекшісі", description: "Виртуалды сыныпта алғашқы сабақты өткіздіңіз.", icon: "school", criteria: { type: "classroom_completed", value: 1 } },
  { id: sid("ach:self-aware"), code: "self_aware", title: "Өзін-өзі тану", description: "Педагогикалық диагностикадан өттіңіз.", icon: "radar", criteria: { type: "diagnostics_completed", value: 1 } },
];
