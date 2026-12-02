import type { BotKind, SimulationMessage, SimulationScenario } from "@/types/db";
import type { SimReply } from "../schemas";
import { analyze, type Signals } from "./signals";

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
  if (s.words < 7) d -= 1;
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
    st.satisfaction += delta(s, i === 0);
    st.planGiven ||= s.plan || s.specialist;
    st.timeGiven ||= s.meeting || s.followUp;
    st.factsGiven ||= s.facts || s.reasoning;
  });
  return st;
}

export function demoSimulationReply(kind: BotKind, scenario: SimulationScenario, history: Pick<SimulationMessage, "role" | "content">[]): SimReply {
  const k: Kind = kind === "assistant" ? "parent" : kind;
  const userMsgs = history.filter((m) => m.role === "user").map((m) => m.content);
  const last = analyze(userMsgs[userMsgs.length - 1] ?? "");
  const st = demoState(scenario, userMsgs);
  const turn = userMsgs.length;

  const resolved = turn >= 2 && st.satisfaction >= 5 && st.planGiven && st.timeGiven && !last.blame && !last.rude;
  let cat: Category;
  if (last.rude || last.blame) cat = "hurt";
  else if (last.comparison) cat = "comparison";
  else if (resolved) cat = "resolve";
  else if (last.words < 7 && !last.plan && !last.meeting) cat = "vague";
  else if (st.planGiven && !st.timeGiven) cat = "ask_when";
  else if (st.factsGiven && !st.planGiven) cat = "ask_plan";
  else if (last.empathy && !st.factsGiven) cat = "ask_facts";
  else if (last.question) cat = "answer_question";
  else cat = st.satisfaction < 2 ? "pressure" : "soften";

  const options = T[k][cat];
  // Avoid repeating the bot's own previous message.
  const previous = new Set(history.filter((m) => m.role === "bot").map((m) => m.content));
  const fresh = options.filter((o) => !previous.has(o));
  const pool = fresh.length ? fresh : options;
  const reply = pool[turn % pool.length];

  const mood: SimReply["mood"] = resolved ? "satisfied" : cat === "hurt" ? "upset" : st.satisfaction < 0 ? "tense" : st.satisfaction < 3 ? "neutral" : "calm";
  return { reply, resolved, mood };
}
