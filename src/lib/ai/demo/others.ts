import type { CaseStudy, ClassroomPupil, ClassroomScenario, ClassroomTurn, DiagnosticItem, KeyTerm } from "@/types/db";
import { normalize } from "@/lib/scoring/grade";
import { wordCount } from "@/lib/utils";
import type { CaseAnalysisOutput, ClassroomFeedbackOutput, ClassroomReactionOutput, OpenScoresOutput } from "../schemas";

/* ───────────────────────── Shared helpers ───────────────────────── */

const STOP = new Set(["және", "мен", "бен", "пен", "да", "де", "та", "те", "бұл", "ол", "сол", "үшін", "оның", "бір", "емес", "болып", "болады", "керек", "қажет", "мүмкін", "арқылы", "немесе", "сияқты", "туралы", "бойынша", "кейін", "әр", "жоқ", "бар"]);

function keywords(text: string): string[] {
  return [...new Set(normalize(text).split(" ").filter((w) => w.length > 4 && !STOP.has(w)).map((w) => w.slice(0, 6)))];
}

function overlap(answer: string, reference: string): number {
  const ref = keywords(reference);
  if (!ref.length) return 0.5;
  const ans = new Set(keywords(answer));
  return ref.filter((k) => ans.has(k)).length / ref.length;
}

const has = (t: string, words: string[]) => words.some((w) => t.includes(w));

/* ───────────────────────── Assistant ───────────────────────── */

const TOPICS: { keys: string[]; answer: string }[] = [
  {
    keys: ["сабақ жоспар", "қмж", "қысқа мерзімді", "жоспар құр"],
    answer: `**Қысқа мерзімді сабақ жоспарының құрылымы** (Жалпы педагогикалық ұсыныс):
- **Оқу мақсаттары** — оқу бағдарламасындағы мақсаттарды нақты көрсету.
- **Сабақ мақсаты** — барлық оқушылар / көпшілігі / кейбірі не істей алады.
- **Бағалау критерийлері мен дескрипторлар** — оқушы мақсатқа жеткенін қалай көрсетеді.
- **Сабақ барысы:** басы (ынталандыру, топқа бөлу, мақсатты айқындау) → ортасы (жаңа білім, практикалық тапсырмалар, саралау) → соңы (қорытынды, рефлексия).
- **Саралау** — қолдауды қажет ететін және қабілетті оқушыларға арналған тапсырмалар.
- **Қалыптастырушы бағалау** — «бас бармақ», «бағдаршам», «екі жұлдыз, бір тілек».

Ресми талаптарға қатысты: жоспардың нақты форматы мен міндетті бөлімдері Қазақстан Республикасы Оқу-ағарту министрлігінің қолданыстағы нормативтік құжаттарымен және мектептің талаптарымен анықталады — оларды ресми дереккөзден тексеріңіз.`,
  },
  {
    keys: ["ата-ана", "ата ана", "ата-аналар", "атаана"],
    answer: `**Ата-аналармен тиімді қарым-қатынас** (Жалпы педагогикалық ұсыныс):
- Әңгімені **эмпатиямен** бастаңыз: «Сіздің алаңдауыңыз түсінікті».
- **Фактілерге** сүйеніңіз: жұмыс үлгілері, критерийлер, бақылау нәтижелері.
- Баланың **күшті жақтарын** атап өтіңіз, содан кейін өсу аймағын көрсетіңіз.
- **«Мен-хабарлама»** қолданыңыз: «Мен байқадым...», «Менің ұсынысым...».
- Әңгімені **бірлескен жоспармен** және нақты мерзіммен аяқтаңыз.
- Басқа оқушылар туралы ақпаратты ешқашан талқыламаңыз — құпиялылықты сақтаңыз.`,
  },
  {
    keys: ["инклюзив", "ерекше білім", "ебқ", "мүмкіндігі шектеулі"],
    answer: `**Инклюзивті оқыту стратегиялары** (Жалпы педагогикалық ұсыныс):
- **Әмбебап оқыту дизайны:** ақпаратты бірнеше тәсілмен беру (көрнекі, ауызша, практикалық).
- **Саралау:** тапсырма көлемін, уақытын және қолдау деңгейін бейімдеу.
- **Құрылымдалған нұсқаулық:** қадамдарды нөмірлеу, визуалды кесте қолдану.
- **Жұппен жұмыс** және сыныптастардың қолдауы.
- **Мамандармен ынтымақтастық:** психолог, логопед, дефектолог, тьютор.

Ресми талаптарға қатысты: ерекше білім беру қажеттіліктерін анықтау және жеке оқу жоспарын әзірлеу тәртібі нормативтік құжаттармен реттеледі — өзекті нұсқасын ресми дереккөзден тексеріңіз.`,
  },
  {
    keys: ["әдіс", "стратегия", "белсенді оқыту", "интерактив"],
    answer: `**Бастауыш сыныпқа арналған белсенді оқыту әдістері** (Жалпы педагогикалық ұсыныс):
- **«Ойлан — жұптас — бөліс»** — әр оқушының сөйлеуіне мүмкіндік береді.
- **«Джигсо»** — топ мүшелері мәтіннің әр бөлігін оқып, бір-біріне түсіндіреді.
- **Дидактикалық ойындар** — «Кім жылдам?», «Сөз құрау», ұлттық ойын элементтері.
- **Кластер, Венн диаграммасы** — ойды жүйелеу.
- **«Екі жұлдыз, бір тілек»** — өзара бағалау.
Әдісті таңдағанда оқу мақсатын, сынып ерекшелігін және уақытты ескеріңіз.`,
  },
  {
    keys: ["бағалау", "қалыптастырушы", "жиынтық", "кері байланыс"],
    answer: `**Қалыптастырушы бағалау** — оқу барысында оқушының үлгерімін анықтап, оқытуды түзетуге бағытталған үздіксіз үдеріс. Оның мақсаты — баға қою емес, **кері байланыс беру**.
Тәсілдер (Жалпы педагогикалық ұсыныс):
- **Бағдаршам** (жасыл — түсіндім, сары — сұрағым бар, қызыл — көмек керек);
- **Бас бармақ**, **«Аяқталмаған сөйлем»**, **шығу парақшасы**;
- **Дескриптор** бойынша өзін-өзі және өзара бағалау.

Ресми талаптарға қатысты: жиынтық бағалаудың тәртібі мен балл жүйесі нормативтік құжаттармен бекітіледі — өзекті ережелерді ресми дереккөзден тексеріңіз.`,
  },
  {
    keys: ["тәртіп", "сыныпты басқару", "шу", "тәртіп бұз"],
    answer: `**Сыныпты басқару** (Жалпы педагогикалық ұсыныс):
- Жыл басында оқушылармен бірге **сынып ережелерін** құрыңыз.
- **Позитивті күшейту:** жақсы мінез-құлықты байқап, мадақтаңыз.
- Сабақтың **анық құрылымы** және ауысымдарға арналған белгілер (қоңырау, қол көтеру).
- Тәртіп бұзушылыққа **тыныш, жеке** реакция: көзбен байланыс, жақындау, қысқа ескерту.
- Мінез-құлықтың **себебін** анықтау: зерігу, тапсырманың қиындығы, жанұядағы жағдай.`,
  },
  {
    keys: ["ойын", "ұлттық", "дәстүр", "асық", "мақал"],
    answer: `**Ұлттық мұраны сабақта қолдану** (Жалпы педагогикалық ұсыныс):
- **Ұлттық ойындар:** «Асық ату» — санау мен геометрия; «Ақсүйек» — топтық жұмыс пен ереже сақтау; «Орамал тастамақ» — сергіту сәті.
- **Мақал-мәтелдер:** сабақтың мақсатын ашу, тәрбиелік әңгіме, рефлексия («Білім — таусылмас кен»).
- **Ертегілер мен жұмбақтар:** тіл дамыту, логикалық ойлау.
Ұлттық материал сабақ мақсатына қызмет етуі керек, жай безендіру болмауы тиіс.`,
  },
];

export function demoAssistantReply(question: string, glossary: KeyTerm[]): string {
  const t = normalize(question);
  const label = "_Демо-режим: жауап дайын әдістемелік материалдар негізінде берілді (AI қосылмаған)._";
  const terms = glossary.filter((g) => t.includes(normalize(g.term)) || normalize(g.term).split(" ").some((w) => w.length > 5 && t.includes(w)));
  if (terms.length) {
    return `${terms.slice(0, 3).map((g) => `**${g.term}** — ${g.definition}`).join("\n\n")}\n\n${label}`;
  }
  const topic = TOPICS.find((x) => x.keys.some((k) => t.includes(k)));
  if (topic) return `${topic.answer}\n\n${label}`;
  return `Сұрағыңызды нақтылап көріңіз. Демо-режимде мен мына тақырыптар бойынша көмектесе аламын:
- педагогикалық терминдер (мысалы: «дидактика», «саралау», «рефлексия»);
- қысқа мерзімді сабақ жоспары;
- оқыту әдістері мен стратегиялар;
- қалыптастырушы бағалау;
- ата-аналармен қарым-қатынас;
- инклюзивті оқыту;
- сыныпты басқару;
- ұлттық мұраны сабақта қолдану.

${label}`;
}

/* ───────────────────────── Case analysis ───────────────────────── */

export function demoAnalyzeCase(c: CaseStudy, answer: string): CaseAnalysisOutput {
  const words = wordCount(answer);
  const volume = Math.min(1, words / 150);
  const t = normalize(answer);
  const structure = has(t, ["біріншіден", "екіншіден", "1", "алдымен", "содан кейін", "қорытынды"]) ? 0.1 : 0;
  const scores = c.rubric.map((r) => {
    const ov = overlap(answer, `${r.description} ${c.suggested_solution}`);
    const ratio = Math.min(1, 0.15 + volume * 0.35 + ov * 1.2 + structure);
    const score = Math.round(r.max_score * ratio);
    return {
      criterion: r.criterion,
      score,
      comment: ratio > 0.75 ? "Критерий жақсы ашылған." : ratio > 0.45 ? "Критерий ішінара ашылған, дәлелдер мен нақты қадамдарды толықтыру қажет." : "Критерий жеткіліксіз ашылған.",
    };
  });
  const total = scores.reduce((s, x) => s + x.score, 0);
  const max = c.rubric.reduce((s, r) => s + r.max_score, 0) || 1;
  const pct = total / max;
  const strengths: string[] = [];
  const improvements: string[] = [];
  if (words >= 120) strengths.push("Жауап толық әрі көлемді жазылған."); else improvements.push("Жауапты кеңейтіңіз: әр қадамды дәлелдеп жазыңыз (кемінде 120–150 сөз).");
  if (structure) strengths.push("Жауаптың құрылымы логикалық реттілікпен берілген."); else improvements.push("Шешімді қадамдарға бөліп жазыңыз: алдымен..., содан кейін..., қорытындысында...");
  if (has(t, ["ата-ана", "ата ана"])) strengths.push("Ата-анамен ынтымақтастық ескерілген.");
  if (has(t, ["психолог", "логопед", "әріптес", "әкімшілік"])) strengths.push("Мамандар мен әріптестерді тарту қарастырылған."); else improvements.push("Қажет болса, мектеп психологын немесе басқа мамандарды тартуды қарастырыңыз.");
  if (has(t, ["себебі", "өйткені", "сондықтан"])) strengths.push("Шешімдер себеп-салдарлық байланыспен дәлелденген."); else improvements.push("Неліктен дәл осы шешімді таңдағаныңызды дәлелдеңіз (себебі..., өйткені...).");
  return {
    scores,
    summary: `Демо-талдау: жауап рубрика критерийлерімен ${Math.round(pct * 100)}% сәйкес келеді. Бағалау кілт сөздердің сәйкестігі, жауаптың көлемі мен құрылымы бойынша автоматты түрде жүргізілді. Ұсынылған шешіммен салыстырып, өз жауабыңызды талдаңыз.`,
    strengths: strengths.length ? strengths : ["Жауап жіберілді — енді ұсынылған шешіммен салыстырып көріңіз."],
    improvements,
  };
}

/* ───────────────────────── Virtual classroom ───────────────────────── */

export interface InstructionFeatures {
  steps: boolean; visual: boolean; game: boolean; pair: boolean; group: boolean; question: boolean;
  praise: boolean; extension: boolean; explanation: boolean; harsh: boolean; long: boolean; short: boolean; movement: boolean; name: boolean;
}

export function instructionFeatures(text: string, pupils: ClassroomPupil[] = []): InstructionFeatures {
  const t = normalize(text);
  const words = wordCount(text);
  return {
    steps: has(t, ["алдымен", "содан кейін", "соңында", "бірінші", "екінші", "1 ", "2 ", "қадам"]) || /\d[.)]/.test(text),
    visual: has(t, ["сурет", "кесте", "тақта", "көрсет", "слайд", "карточка", "қарандар", "қараңдар", "үлгі"]),
    game: has(t, ["ойын", "жарыс", "жұмбақ", "асық", "викторина"]),
    pair: has(t, ["жұппен", "жұпта", "жұптас", "көршің", "көршіңмен"]),
    group: has(t, ["топпен", "топта", "топқа", "топтық"]),
    question: text.includes("?"),
    praise: has(t, ["жарайсың", "керемет", "жақсы", "тамаша", "өте дұрыс", "рахмет", "мықты"]),
    extension: has(t, ["қосымша", "күрделі", "қиындау", "өз мысал", "өздерің ойлап"]),
    explanation: has(t, ["мысалы", "түсіндір", "яғни", "қайталайық", "тағы бір рет", "бірге орындайық"]),
    harsh: has(t, ["тыныш отыр", "жаза", "неге тыңдамайсың", "ұрсамын", "ақымақ", "сөйлеме", "шығып кет"]),
    long: words > 70,
    short: words < 6,
    movement: has(t, ["тұрыңдар", "сергіту", "қозғал", "орындарыңнан", "қол шапалақ"]),
    name: pupils.some((p) => t.includes(normalize(p.name.split(" ")[0]))),
  };
}

const PUPIL_LINES: Record<ClassroomPupil["profile"], { up: string[]; down: string[] }> = {
  active: {
    up: ["(қолын жоғары көтереді) Мен білемін! Мен айтайыншы!", "Апай, мен бітірдім! Тағы не істейміз?", "(орнынан көтеріліп) Маған ұнады, тағы да ойнайық!"],
    down: ["Апай, бұл түсінікті ғой, неге қайталаймыз?", "(партасын тықылдатып) Қашан ойнаймыз?", "Мен айтқым келеді, неге мені сұрамайсыз?"],
  },
  shy: {
    up: ["(ақырын) Мен... көршіммен бірге жасап көрейін.", "(сәл жымиып, дәптеріне жазады)", "(жұбына сыбырлап) Мен мұны білемін сияқты..."],
    down: ["(басын төмен салып үнсіз отыр)", "(қолын көтеруге батылы бармай, қайта түсіреді)", "(ақырын) Мен қате айтып қоямын ба деп қорқамын..."],
  },
  distracted: {
    up: ["(суретке қызыға қарап) О, мынау не?", "(ойынға қосылып) Мен де ойнаймын!", "(орнынан тұрып, қимылды қайталайды) Тағы жасайықшы!"],
    down: ["(терезеге қарап отыр)", "(қарындашпен ойнап отыр) Ә? Не дедіңіз?", "(көршісімен сөйлесіп кетті)"],
  },
  fast: {
    up: ["Мен тапсырманы бітірдім, қиынырақ тапсырма бар ма?", "Апай, мен өз мысалымды ойлап таптым!", "Мен басқаларға көмектесейін бе?"],
    down: ["(жалығып) Бұл өте оңай ғой...", "Мен бұны бұрыннан білемін.", "(тапсырманы тез бітіріп, зеріге бастайды)"],
  },
  needs_explanation: {
    up: ["Аа, енді түсіндім! Мысалмен оңай екен.", "(дәптеріне үлгіні қарап жазып жатыр)", "Тағы бір мысал айтып беріңізші, мен жасап көрейін."],
    down: ["Апай, мен түсінбедім...", "(шатасып) Қайсысын бірінші жасау керек?", "Бұл қалай болады? Тағы бір рет түсіндіріңізші."],
  },
  instruction_difficulty: {
    up: ["(тақтадағы қадамдарға қарап) Бірінші... бұны жасаймыз ба? Иә!", "(көршісінің дәптеріне қарап, бастайды)", "Енді не істейтінімді білемін!"],
    down: ["(не істерін білмей, айналасына қарайды)", "Апай, не істеу керек? Мен ұмытып қалдым.", "(тапсырманың орнына сурет сала бастады)"],
  },
};

function profileDelta(p: ClassroomPupil["profile"], f: InstructionFeatures): number {
  let d = 0;
  if (f.harsh) d -= 15;
  if (f.long) d -= 6;
  if (f.short) d -= 4;
  if (f.praise) d += 4;
  if (f.question) d += 2;
  switch (p) {
    case "active": d += (f.game ? 8 : 0) + (f.group ? 6 : 0) + (f.question ? 4 : 0) - (f.long ? 4 : 0); break;
    case "shy": d += (f.pair ? 12 : 0) + (f.praise ? 6 : 0) + (f.name ? 4 : 0) - (f.harsh ? 10 : 0) - (f.group && !f.pair ? 2 : 0); break;
    case "distracted": d += (f.visual ? 10 : 0) + (f.game ? 10 : 0) + (f.movement ? 12 : 0) - (f.long ? 8 : 0); break;
    case "fast": d += (f.extension ? 15 : 0) + (f.question ? 4 : 0) - (!f.extension && f.explanation ? 4 : 0); break;
    case "needs_explanation": d += (f.explanation ? 14 : 0) + (f.visual ? 6 : 0) + (f.steps ? 4 : 0); break;
    case "instruction_difficulty": d += (f.steps ? 15 : 0) + (f.visual ? 6 : 0) - (f.long ? 8 : 0); break;
  }
  return d;
}

export function demoClassroomReaction(s: ClassroomScenario, engagement: Record<string, number>, instruction: string, turn: number): ClassroomReactionOutput {
  const f = instructionFeatures(instruction, s.pupils);
  const changes = s.pupils.map((p) => {
    const d = profileDelta(p.profile, f);
    const value = Math.max(0, Math.min(100, Math.round((engagement[p.id] ?? 60) + d)));
    return { p, d, value };
  });
  // Pupils with the strongest reaction speak; always at least 3.
  const speakers = [...changes].sort((a, b) => Math.abs(b.d) - Math.abs(a.d) || ((a.p.id + turn).length % 2) - 0.5).slice(0, Math.min(4, s.pupils.length));
  const reactions = speakers.map(({ p, d, value }, i) => {
    const lines = d >= 0 ? PUPIL_LINES[p.profile].up : PUPIL_LINES[p.profile].down;
    return { pupil_id: p.id, content: lines[(turn + i) % lines.length], engagement: value };
  });
  const avgDelta = changes.reduce((a, b) => a + b.d, 0) / Math.max(1, changes.length);
  const narrator = f.harsh
    ? "Сыныпта жайсыз үнсіздік орнады, бірнеше оқушы басын төмен салды."
    : avgDelta > 6
      ? "Сыныптағы көңіл-күй көтеріліп, оқушылар тапсырмаға белсенді кірісті."
      : avgDelta > 0
        ? "Оқушылардың көбі жұмысқа кірісті, бірақ кейбіреуі әлі де көмекті қажет етеді."
        : "Сыныпта шу көбейіп, бірнеше оқушының назары басқа нәрсеге ауды.";
  return { narrator, reactions };
}

export function demoClassroomFeedback(
  s: ClassroomScenario, transcript: ClassroomTurn[], engagement: Record<string, number>, objectives: string[], methods: string[],
): ClassroomFeedbackOutput {
  const teacher = transcript.filter((t) => t.role === "teacher").map((t) => instructionFeatures(t.content, s.pupils));
  const any = (k: keyof InstructionFeatures) => teacher.some((f) => f[k]);
  const avgEng = Object.values(engagement).reduce((a, b) => a + b, 0) / Math.max(1, Object.values(engagement).length);
  const low = s.pupils.filter((p) => (engagement[p.id] ?? 0) < 45);
  const strengths: string[] = [];
  const improvements: string[] = [];
  if (any("steps")) strengths.push("Нұсқаулықтарды қадамдарға бөліп бердіңіз — бұл нұсқаулықты түсінуі қиын оқушыларға көмектесті."); else improvements.push("Нұсқаулықты нөмірленген қадамдармен беріңіз (1) ... 2) ... 3) ...).");
  if (any("visual")) strengths.push("Көрнекілікті қолдандыңыз."); else improvements.push("Тақтадағы үлгі, сурет немесе карточка сияқты көрнекі құралдарды қосыңыз.");
  if (any("pair") || any("group")) strengths.push("Жұптық/топтық жұмыс ұйымдастырдыңыз."); else improvements.push("Ұялшақ оқушылар үшін жұппен жұмыс енгізіңіз.");
  if (any("extension")) strengths.push("Тез меңгеретін оқушыларға қосымша тапсырма ұсындыңыз."); else improvements.push("Тез меңгеретін оқушыларға күрделірек қосымша тапсырма дайындаңыз.");
  if (any("praise")) strengths.push("Оқушыларды мадақтап, оң кері байланыс бердіңіз."); else improvements.push("Оқушылардың әрекетін нақты мадақтаңыз: «Жарайсың, сен ... дұрыс таптың».");
  if (any("question")) strengths.push("Сұрақтар арқылы оқушыларды ойлануға жетеледіңіз.");
  if (any("harsh")) improvements.push("Қатаң тыйым сөздер оқушылардың белсенділігін төмендетті — тәртіпті позитивті тәсілдермен басқарыңыз.");
  if (!any("movement") && s.pupils.some((p) => p.profile === "distracted")) improvements.push("Зейіні тұрақсыз оқушылар үшін қысқа сергіту сәтін өткізіңіз.");
  if (low.length) improvements.push(`Белсенділігі төмен қалған оқушылар: ${low.map((p) => p.name).join(", ")}. Оларға жеке назар аударыңыз.`);
  const turns = teacher.length;
  const score = Math.round(Math.max(0, Math.min(100, avgEng * 0.7 + Math.min(turns, 6) * 3 + (any("question") ? 5 : 0) - (any("harsh") ? 10 : 0))));
  return {
    score,
    summary: `Демо-талдау: сабақ ${turns} нұсқаулықтан тұрды. Сыныптың орташа белсенділігі — ${Math.round(avgEng)}%. Бағалау оқушылардың реакциясы мен нұсқаулықтардың ерекшеліктері (қадамдар, көрнекілік, саралау, кері байланыс) бойынша ережеге негізделген.`,
    strengths: strengths.length ? strengths : ["Сабақты соңына дейін өткіздіңіз."],
    improvements,
    objective_alignment: objectives.length
      ? `Белгіленген мақсаттар: ${objectives.join("; ")}. Таңдалған әдістер: ${methods.join(", ")}. ${turns >= 3 ? "Нұсқаулықтар саны мақсатқа жетуге жеткілікті болды; сабақ соңында рефлексия жүргізгеніңізді тексеріңіз." : "Мақсатқа толық жету үшін сабақ кезеңдері жеткіліксіз болды."}`
      : "Оқу мақсаттары көрсетілмеген.",
  };
}

/* ───────────────────────── Diagnostics ───────────────────────── */

export function demoScoreOpen(items: DiagnosticItem[], answers: Record<string, unknown>): OpenScoresOutput {
  return {
    items: items.map((i) => {
      const text = String(answers[i.id] ?? "");
      const words = wordCount(text);
      const ov = overlap(text, i.rubric ?? i.prompt);
      const raw = (Math.min(1, words / 50) * 0.5 + Math.min(1, ov * 2) * 0.5) * 4;
      const score = words < 3 ? 0 : Math.max(1, Math.round(raw));
      return { id: i.id, score, comment: score >= 3 ? "Жауап толық." : score >= 2 ? "Жауап ішінара толық." : "Жауап үстірт немесе қысқа." };
    }),
  };
}
