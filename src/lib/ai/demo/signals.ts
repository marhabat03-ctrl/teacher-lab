import { normalize } from "@/lib/scoring/grade";
import { wordCount } from "@/lib/utils";

/**
 * Rule-based analysis of a teacher's message (Kazakh). Used only in DEMO mode,
 * when no Claude API key is configured. It is transparent and deterministic.
 */
export interface Signals {
  words: number;
  greeting: boolean;
  empathy: boolean;
  gratitude: boolean;
  apology: boolean;
  question: boolean;
  plan: boolean;
  meeting: boolean;
  facts: boolean;
  reasoning: boolean;
  praise: boolean;
  followUp: boolean;
  blame: boolean;
  rude: boolean;
  comparison: boolean;
  specialist: boolean;
}

const has = (text: string, words: string[]) => words.some((w) => text.includes(w));

export function analyze(raw: string): Signals {
  const t = normalize(raw);
  return {
    words: wordCount(raw),
    greeting: has(t, ["сәлем", "сәлеметсіз", "қайырлы", "армысыз", "құрметті"]),
    empathy: has(t, ["түсінемін", "түсініп тұрмын", "алаңда", "уайым", "мазала", "өкінішті", "сезім", "ренжу", "ренжіге", "қиын болды", "қобалжу", "мазасыз", "көңіл бөлдіңіз", "орынды"]),
    gratitude: has(t, ["рахмет", "алғыс", "ризамын"]),
    apology: has(t, ["кешіріңіз", "кешірім"]),
    question: raw.includes("?") || has(t, ["айтып беріңізші", "қалай ойлайсыз", "не деп ойлайсың", "не ойлайсыз"]),
    plan: has(t, ["ұсынамын", "ұсынам", "жоспар", "қосымша сабақ", "қосымша жұмыс", "бірге", "келісейік", "апта сайын", "күн сайын", "қадам", "көмектесемін", "көмектесейін", "қолдау", "жеке жұмыс", "жаттығу", "кесте", "бақылап отырамын", "тапсырма беремін", "жұмыс жүргізем"]),
    meeting: has(t, ["кездесейік", "кездесу", "келіңіз", "ертең", "сағат", "дүйсенбі", "сейсенбі", "сәрсенбі", "бейсенбі", "жұма", "сенбі", "үзілісте", "сабақтан кейін", "жиналыс"]),
    facts: has(t, ["критерий", "дескриптор", "бағалау", "балл", "ұпай", "нәтиже", "жұмысын", "қате жіберді", "байқадым", "дәптер", "тапсырманы", "тоқсан", "журнал", "бақылау жұмыс", "портфолио"]),
    reasoning: has(t, ["себебі", "өйткені", "сондықтан", "мысалы", "дәлел", "себеп"]),
    praise: has(t, ["жақсы", "қабілетті", "тырысады", "белсенді", "мықты", "жарайсың", "керемет", "ақылды", "талапты", "жетістіг"]),
    followUp: has(t, ["хабарласамын", "хабарлап отырам", "байланыста", "хабар беремін", "қайта сөйлесейік", "нәтижесін айтам"]),
    blame: has(t, ["кінәлі", "өзі кінә", "тәрбиелеңіз", "үйде қарамайсыз", "менің шаруам емес", "менің ісім емес", "жалқау", "сіз кінә", "балаңыз нашар", "бала нашар", "өзіңіз қарамай"]),
    rude: has(t, ["ақымақ", "миы жоқ", "тыныш отыр", "жағыңды жап", "жабыл", "сөйлеме", "мазамды алма", "уақытым жоқ"]),
    comparison: has(t, ["басқа балалар", "басқа оқушылар", "басқалардан", "ал ана бала", "сыныптастарына қарағанда"]),
    specialist: has(t, ["психолог", "логопед", "дефектолог", "әлеуметтік педагог", "тьютор", "ппк", "мамандар"]),
  };
}

export function sumSignals(list: Signals[]) {
  const count = (k: keyof Signals) => list.filter((s) => s[k] === true).length;
  return {
    turns: list.length,
    avgWords: list.length ? list.reduce((s, x) => s + x.words, 0) / list.length : 0,
    greeting: count("greeting"), empathy: count("empathy"), gratitude: count("gratitude"), apology: count("apology"),
    question: count("question"), plan: count("plan"), meeting: count("meeting"), facts: count("facts"),
    reasoning: count("reasoning"), praise: count("praise"), followUp: count("followUp"), blame: count("blame"),
    rude: count("rude"), comparison: count("comparison"), specialist: count("specialist"),
    short: list.filter((s) => s.words < 7).length,
  };
}
