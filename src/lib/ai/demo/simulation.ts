import type { BotKind, SimulationMessage, SimulationScenario } from "@/types/db";
import type { SimReply } from "../schemas";
import { analyze, type Signals } from "./signals";
import { normalize } from "@/lib/scoring/grade";
import { proposedTime, scenarioLines, type LineCategory } from "./scenario-lines";

/**
 * DEMO-mode conversational engine. It is rule-based (not an LLM): it reads signals
 * from every teacher message (empathy, facts, plan, meeting, blame...) and keeps a
 * "satisfaction" state across the whole conversation, choosing an in-character reply.
 */

type Category =
  | "hurt" | "comparison" | "resolve" | "vague" | "ask_when" | "ask_plan" | "ask_facts"
  | "answer_question" | "pressure" | "soften";

type Kind = Exclude<BotKind, "assistant">;

const T: Record<Kind, Record<Category, string[]>> = {
  parent: {
    hurt: [
      "Кешіріңіз, бірақ сіз мені кінәлап тұрғандай естіледі. Мен балама жауапсыз қарайтын ата-ана емеспін.",
      "Мұндай жауапты күтпеп едім. Мұғалім ретінде сіз бізге көмектесуіңіз керек емес пе?",
      "Сіздің сөзіңіз мені ренжітті. Онда мен бұл мәселені мектеп директорымен талқылауға мәжбүрмін.",
    ],
    comparison: [
      "Менің баламды басқа балалармен салыстырмаңызшы. Мен тек өз балам туралы сұрап отырмын.",
      "Басқа оқушылардың жағдайы маған қатысты емес қой. Менің балама нақты не болып жатыр?",
    ],
    resolve: [
      "Жарайды, енді түсінікті болды. Уақыт бөліп, нақты жоспар ұсынғаныңызға рахмет. Келісілген уақытта міндетті түрде келемін.",
      "Рахмет сізге! Мен де үйде айтқаныңыздай жұмыс істеймін. Нәтижесін бірге бақылайық.",
    ],
    vague: [
      "Түсінбедім... Нақтырақ айтып бере аласыз ба?",
      "Бұл жауап мені тыныштандырмады. Не болғанын толығырақ түсіндірсеңіз екен.",
      "Иә, бірақ бұл менің сұрағыма жауап емес қой.",
    ],
    ask_when: [
      "Ұсынысыңыз жақсы екен. Ал мұны қашан бастаймыз? Мен қашан келсем болады?",
      "Келісемін. Тек нақты күні мен уақытын айтсаңыз, жұмысқа сұранып келейін.",
    ],
    ask_plan: [
      "Түсіндім. Ал енді не істейміз? Баламның бағасы жақсаруы үшін нақты не ұсынасыз?",
      "Жарайды, себебін ұқтым. Бірақ мен үйде қалай көмектесе аламын? Сіз сабақта не істейсіз?",
    ],
    ask_facts: [
      "Түсінгеніңізге рахмет. Бірақ нақты қай тапсырмадан қате жіберді? Қандай критерий бойынша бағаланды?",
      "Иә, мен шынымен алаңдап отырмын. Оның жұмысын көруге бола ма? Қай жерде қиналғанын білгім келеді.",
    ],
    answer_question: [
      "Үйде ол кешке дейін сабақ оқиды, бірақ соңғы кезде тез шаршайтын болды. Сабақ туралы сұрасам, «бәрі жақсы» дейді.",
      "Негізі ол оқуды жақсы көреді. Бірақ бір рет «мұғалім маған көп сұрақ қоймайды» деп айтқан еді.",
      "Біз үйде бірге дайындалдық, мысалдарды шығарды. Сондықтан бағасы мені таң қалдырды.",
    ],
    pressure: [
      "Мен әлі де түсінбей отырмын. Балам үйде жақсы дайындалған еді, ал сабақта не болып жатыр?",
      "Сонда сіз оған жеткілікті көңіл бөлесіз бе? Маған нақты жауап керек.",
      "Бұл жағдай қайталанса, мен шынымен алаңдаймын. Сіз не істеуді ойлап отырсыз?",
    ],
    soften: [
      "Иә, сіздің сөзіңізде жөн бар. Әрі қарай не істейтінімізді айтыңызшы.",
      "Түсіндіргеніңізге рахмет, біраз көңілім орнына түсті. Тағы не білуім керек?",
    ],
  },
  student: {
    hurt: [
      "(басын төмен салып) ...Мен енді ештеңе айтпаймын.",
      "(көзіне жас алып) Сіз мені жақсы көрмейсіз...",
      "(қабағын түйіп) Мен бәрібір істей алмаймын ғой.",
    ],
    comparison: [
      "(ренжіп) Мен Айгерім емеспін ғой...",
      "Олар бәрін біледі, ал мен білмеймін... (үнсіз қалады)",
    ],
    resolve: [
      "(жымиып) Жарайды, мен байқап көремін! Ертең сізге көрсетемін.",
      "Рахмет, апай! Енді түсіндім. Мен қолымды көтеремін.",
    ],
    vague: [
      "(иығын қиқаң еткізеді) Білмеймін...",
      "Ммм... Не істеу керек?",
      "(үнсіз қарап тұр)",
    ],
    ask_when: [
      "Ал оны қашан жасаймыз? Қазір бе?",
      "Мен бірге отырсам бола ма? Үзілісте ме?",
    ],
    ask_plan: [
      "Сонда мен не істеуім керек?",
      "Апай, маған көмектесесіз бе?",
    ],
    ask_facts: [
      "(сәл жылы шырай танытып) Иә... маған қиын болды.",
      "Мен шынымен тырыстым ғой...",
    ],
    answer_question: [
      "Мен... ұяламын. Қате айтып қойсам, бәрі күледі.",
      "Маған сурет салу ұнайды. Ал есеп ұнамайды, ол қиын.",
      "Үйде апам көмектеседі. Бірақ ол бүгін жұмыста болды.",
    ],
    pressure: [
      "(терезеге қарап отыр) Маған бұл қызық емес...",
      "Неге мен ғана? Басқалар да сөйлесіп отыр ғой!",
      "Мен істегім келмейді...",
    ],
    soften: [
      "(сәл жақындап) Ал сіз маған көрсетесіз бе?",
      "Жарайды... Біреуін ғана жасап көрейін.",
    ],
  },
  colleague: {
    hurt: [
      "Әріптес ретінде маған бұлай сөйлеуіңіз орынсыз деп ойлаймын.",
      "Мен он бес жыл мектепте жұмыс істеймін. Менің тәжірибемді бұлай жоққа шығармаңыз.",
    ],
    comparison: [
      "Басқа мұғалімдерді талқылаудың қажеті жоқ. Өз сыныбымыз туралы сөйлесейік.",
    ],
    resolve: [
      "Жақсы, келістік. Ашық сөйлескеніңізге рахмет. Нәтижесін бірге талқылайық.",
      "Бұл ұтымды ұсыныс екен. Әріптестікпен жұмыс істеген дұрыс қой.",
    ],
    vague: [
      "Нақтырақ айтыңызшы, сіз нені ұсынып отырсыз?",
      "Жалпы сөз жеткіліксіз. Тәжірибеде бұл қалай көрінеді?",
    ],
    ask_when: [
      "Келістік. Қашан бірге отырып жоспарлаймыз? Әдістемелік бірлестікке дейін үлгеруіміз керек.",
      "Жарайды. Сонда қай сабақта байқап көреміз?",
    ],
    ask_plan: [
      "Дәлеліңізді түсіндім. Ал оны біздің сыныптарда қалай енгізуді ұсынасыз?",
      "Қызық екен. Бірақ нақты қадамдарыңыз қандай?",
    ],
    ask_facts: [
      "Пікіріңізді түсінемін. Бірақ оның тиімді екеніне қандай дәлел бар?",
      "Жақсы, ал нәтижесін қалай бағалаймыз?",
    ],
    answer_question: [
      "Мен дәстүрлі әдіспен жұмыс істеймін, себебі балалар тәртіпке үйренеді. Топтық жұмыста шу көп болады.",
      "Өткен жылы бір рет байқап көрдім, бірақ уақыт жетпей қалды.",
    ],
    pressure: [
      "Мен бәрібір өз әдісімді дұрыс деп санаймын. Неге өзгертуім керек?",
      "Жаңа әдістер көп, бірақ бәрі тиімді емес қой.",
    ],
    soften: [
      "Мүмкін, сіз дұрыс шығарсыз. Әрі қарай айтыңызшы.",
      "Бұл ойланарлық екен. Тағы не ұсынасыз?",
    ],
  },
  administration: {
    hurt: [
      "Әкімшілікпен сөйлескенде кәсіби әдеп сақтағаныңыз жөн.",
      "Бұл жауап маған жеткіліксіз. Сіз өз жауапкершілігіңізді түсінесіз бе?",
    ],
    comparison: [
      "Басқа мұғалімдер туралы емес, сіздің сыныбыңыз туралы сөйлесіп отырмыз.",
    ],
    resolve: [
      "Жақсы. Ұсынған жоспарыңызды қабылдаймын. Келісілген мерзімде есеп беріңіз.",
      "Түсінікті. Сындарлы көзқарасыңызға рахмет. Нәтижесін бақылауда ұстаймын.",
    ],
    vague: [
      "Маған нақты ақпарат керек: не болды, қандай шара қолдандыңыз?",
      "Жалпы сөзбен шектелмеңіз. Фактілерді айтыңыз.",
    ],
    ask_when: [
      "Жоспарыңыз жақсы. Мерзімін нақтылайық: қашанға дейін орындайсыз?",
      "Келісемін. Есепті қашан ұсынасыз?",
    ],
    ask_plan: [
      "Себебін түсіндім. Енді жағдайды түзету үшін қандай шара қолданасыз?",
      "Жарайды. Ал алдағы уақытта мұндай жағдайдың алдын қалай аласыз?",
    ],
    ask_facts: [
      "Түсінемін. Бірақ нақты көрсеткіштер қандай? Деректеріңіз бар ма?",
      "Сабақтың нәтижесін қандай критерийлер бойынша бағаладыңыз?",
    ],
    answer_question: [
      "Ата-аналардан шағым түсті, сондықтан мен жағдайды анықтауым керек.",
      "Бұл талап барлық мұғалімдерге қойылады. Құжаттама уақытында тапсырылуы тиіс.",
    ],
    pressure: [
      "Мен әлі нақты жауап естіген жоқпын. Жағдайды қалай түзетесіз?",
      "Бұл мәселе мектеп беделіне әсер етеді. Шешім қажет.",
    ],
    soften: [
      "Жақсы, сіздің ұстанымыңыз түсінікті. Әрі қарай не ұсынасыз?",
      "Иә, бұл дұрыс бағыт. Жалғастырыңыз.",
    ],
  },
};

function personaStart(persona: string): number {
  const p = persona.toLowerCase();
  if (p.includes("сабырлы") || p.includes("тез меңгер")) return 1;
  if (p.includes("қақтығыс") || p.includes("тәртібін бұз") || p.includes("бас тарт")) return -3;
  if (p.includes("эмоция")) return -2;
  if (p.includes("талапшыл") || p.includes("күмән") || p.includes("ұялшақ")) return -1;
  return 0;
}

function delta(s: Signals, first: boolean): number {
  let d = 0;
  if (s.empathy) d += 2;
  if (s.plan) d += 2;
  if (s.facts) d += 1;
  if (s.question) d += 1;
  if (s.meeting) d += 1.5;
  if (s.praise) d += 1;
  if (s.followUp) d += 1;
  if (s.specialist) d += 1;
  if (s.reasoning) d += 0.5;
  if (s.apology) d += 0.5;
  if (first && s.greeting) d += 0.5;
  if (s.blame) d -= 3;
  if (s.rude) d -= 4;
  if (s.comparison) d -= 2;
  if (s.words < 7 && !s.plan && !s.meeting && !s.facts && !s.empathy && !s.specialist) d -= 1;
  return d;
}

export interface DemoState {
  satisfaction: number;
  planGiven: boolean;
  timeGiven: boolean;
  factsGiven: boolean;
}

export function demoState(scenario: SimulationScenario, userMessages: string[]): DemoState {
  const st: DemoState = { satisfaction: personaStart(scenario.persona), planGiven: false, timeGiven: false, factsGiven: false };
  userMessages.forEach((m, i) => {
    const s = analyze(m);
    // Small talk ("Сәлеметсіз бе", "Қалайсыз?", "Иә") neither helps nor hurts.
    st.satisfaction += detectMove(m, s) ? (i === 0 && s.greeting ? 0.5 : 0) : delta(s, i === 0);
    st.planGiven ||= s.plan || s.specialist;
    st.timeGiven ||= s.meeting || s.followUp;
    st.factsGiven ||= s.facts || s.reasoning;
  });
  return st;
}

/* ── Conversational moves that are not yet a professional answer ─────────────
   A bare greeting, "how are you", a short "yes / I agree", a thank-you or a
   goodbye is answered in kind, instead of being treated as a vague reply. */

const GREET: Record<Kind, string[]> = {
  parent: ["Сәлеметсіз бе. Иә, сізбен сөйлескім келіп отыр еді — жағдайды жоғарыда жаздым ғой. Не айтасыз?", "Сәлеметсіз бе. Уақыт бөлгеніңізге рахмет. Мен шынымен алаңдап отырмын, түсіндіріп берсеңіз екен."],
  student: ["(ақырын) Сәлеметсіз бе, апай...", "(орнынан тұрып) Сәлеметсіз бе."],
  colleague: ["Сәлеметсіз бе, әріптес. Иә, сөйлесейік — өз пікіріңізді айтыңызшы.", "Сәлеметсіз бе. Жақсы, уақытым бар. Не ұсынбақсыз?"],
  administration: ["Сәлеметсіз бе. Өтінішімді алған боларсыз. Жағдайды түсіндіріңіз.", "Сәлеметсіз бе. Отырыңыз. Неден бастайық — не болғанын айтыңыз."],
};
const GREET_PREFIX: Record<Kind, string> = { parent: "Сәлеметсіз бе. ", student: "Сәлеметсіз бе, апай. ", colleague: "Сәлеметсіз бе. ", administration: "Сәлеметсіз бе. " };
const MOOD_Q: Record<Kind, string[]> = {
  parent: ["Рахмет, жаман емес... Бірақ баламның жағдайы мазалап жүр, сондықтан келдім ғой.", "Жақсы, рахмет. Тек осы мәселе көңілімді алаңдатып тұр."],
  student: ["(иығын қиқаң еткізіп) Жақсы...", "Жаман емес. Бірақ бүгін көңілім жоқ..."],
  colleague: ["Рахмет, жақсы. Жұмыс көп, бірақ сөйлесуге уақыт табамыз.", "Жақсы, рахмет. Ал сіз қалайсыз? Жарайды, ісімізге көшейік."],
  administration: ["Рахмет, жақсы. Енді мәселеге көшейік.", "Жақсы. Уақыт тығыз, сондықтан тікелей мәселеге көшейік."],
};
const THANKS_BYE: Record<Kind, { ok: string[]; open: string[] }> = {
  parent: { ok: ["Сізге де рахмет! Келісілген уақытта кездесеміз. Сау болыңыз."], open: ["Рахмет, бірақ біз әлі нақты бір шешімге келмедік қой. Не істейтінімізді келісіп алайықшы."] },
  student: { ok: ["(жымиып) Рахмет, апай! Сау болыңыз!"], open: ["(басын изеп) ...Сау болыңыз. (бірақ әлі не істерін білмей тұр)"] },
  colleague: { ok: ["Сізге де рахмет. Келістік, нәтижесін бірге талқылаймыз."], open: ["Рахмет. Бірақ ортақ шешімге әлі келген жоқпыз — тағы ойланып көрейік."] },
  administration: { ok: ["Жақсы. Келісілген мерзімде есеп беріңіз. Сау болыңыз."], open: ["Әзірге әңгімені аяқтауға ерте. Маған нақты шара мен мерзім керек."] },
};

type Move = "greeting" | "mood" | "agree" | "thanksBye" | null;

function detectMove(raw: string, s: Signals): Move {
  const t = normalize(raw);
  const has = (w: string[]) => w.some((x) => t.includes(x));
  const substantive = s.plan || s.meeting || s.facts || s.empathy || s.blame || s.rude || s.comparison || s.specialist || s.reasoning;
  if (substantive || s.words > 12) return null;
  if (has(["сау болыңыз", "сау бол", "көріскенше", "кездескенше"]) || (s.gratitude && s.words <= 6)) return "thanksBye";
  if (has(["қалайсыз", "қалайсың", "жағдайыңыз", "халіңіз", "жақсы ма"]) && s.words <= 8) return "mood";
  if (s.greeting && s.words <= 6 && !s.question) return "greeting";
  if (s.words <= 4 && has(["иә", "келісемін", "жарайды", "әрине", "дұрыс", "солай", "ия", "жақсы"])) return "agree";
  return null;
}

export function demoSimulationReply(kind: BotKind, scenario: SimulationScenario, history: Pick<SimulationMessage, "role" | "content">[]): SimReply {
  const k: Kind = kind === "assistant" ? "parent" : kind;
  const userMsgs = history.filter((m) => m.role === "user").map((m) => m.content);
  const last = analyze(userMsgs[userMsgs.length - 1] ?? "");
  const st = demoState(scenario, userMsgs);
  const turn = userMsgs.length;

  const resolved = turn >= 2 && st.satisfaction >= 5 && st.planGiven && st.timeGiven && !last.blame && !last.rude;
  const previous = new Set(history.filter((m) => m.role === "bot").map((m) => m.content));
  const pickFresh = (options: string[]) => { const f = options.filter((o) => !previous.has(o)); const pool = f.length ? f : options; return pool[turn % pool.length]; };
  const baseMood: SimReply["mood"] = st.satisfaction < 0 ? "tense" : st.satisfaction < 3 ? "neutral" : "calm";

  const move = detectMove(userMsgs[userMsgs.length - 1] ?? "", last);
  if (move === "greeting") return { reply: pickFresh(GREET[k]), resolved: false, mood: baseMood };
  if (move === "mood") return { reply: (last.greeting ? GREET_PREFIX[k] : "") + pickFresh(MOOD_Q[k]), resolved: false, mood: baseMood };
  if (move === "thanksBye") {
    const done = st.planGiven && st.timeGiven && st.satisfaction >= 3;
    return { reply: pickFresh(done ? THANKS_BYE[k].ok : THANKS_BYE[k].open), resolved: done, mood: done ? "satisfied" : baseMood };
  }
  // This scenario's own lines first (a bullying complaint must not talk about grades).
  const lines = (c: Category) => scenarioLines(scenario, c as LineCategory) ?? T[k][c];
  if (move === "agree") {
    const options = !st.planGiven ? lines("ask_plan") : !st.timeGiven ? lines("ask_when") : lines("soften");
    return { reply: pickFresh(options), resolved: false, mood: baseMood };
  }

  let cat: Category;
  if (last.rude || last.blame) cat = "hurt";
  else if (last.comparison) cat = "comparison";
  else if (resolved) cat = "resolve";
  else if (last.apology && last.words < 7) cat = "soften";
  else if (last.words < 7 && !last.plan && !last.meeting && !last.question && !last.empathy) cat = "vague";
  else if (st.planGiven && !st.timeGiven) cat = "ask_when";
  else if (st.factsGiven && !st.planGiven) cat = "ask_plan";
  else if (last.empathy && !st.factsGiven) cat = "ask_facts";
  else if (last.question) cat = "answer_question";
  else cat = st.satisfaction < 2 ? "pressure" : "soften";

  // Avoid repeating the bot's own previous message; greet back on a first message that opens with a greeting.
  let reply = pickFresh(lines(cat));
  // Repeat back the time the teacher just proposed, so the agreement sounds concrete.
  const time = proposedTime(userMsgs[userMsgs.length - 1] ?? "");
  if (time && (cat === "resolve" || cat === "soften" || cat === "answer_question")) {
    const t = time.charAt(0).toUpperCase() + time.slice(1);
    reply = (k === "student" ? `(басын изеп) ${t}... жарайды. ` : `${t} — маған ыңғайлы. `) + reply;
  }
  if (turn === 1 && last.greeting && cat !== "hurt" && !/^\(?\s*сәлем/i.test(reply)) reply = GREET_PREFIX[k] + reply;

  const mood: SimReply["mood"] = resolved ? "satisfied" : cat === "hurt" ? "upset" : baseMood;
  return { reply, resolved, mood };
}
