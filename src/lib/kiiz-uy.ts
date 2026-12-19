/*
 * «Киіз үй тігу және дастарқан жаю» тест ойыны: деректер және тест мәтінін талдау.
 *
 * Мұғалім тестті Word-тан сол күйінде қоя алады:
 *   1. Сұрақ?
 *   A) …   B) …   C) …   D) …
 *   Жауабы: B            ← немесе нұсқаның басына/соңына * не + белгісі,
 *                          немесе соңында «Дұрыс жауаптар кілті» кестесі (1 B 2 D …)
 * Нұсқа әріптері латынша (A B C D), орысша/қазақша ұқсас (А В С Д) немесе
 * әліпби ретімен (А Б В Г Д) болуы мүмкін.
 */

export interface TestQuestion {
  q: string;
  options: string[];
  /** Index into options; -1 when the answer could not be found. */
  correct: number;
}

export interface TestDeck {
  title: string;
  questions: TestQuestion[];
}

/** The 20 parts that are added one by one: 10 for the yurt, then 10 for the dastarkhan. */
export const YURT_PARTS = ["Кереге", "Есік", "Шаңырақ", "Уықтар", "Туырлық", "Үзік", "Түндік", "Басқұр", "Сырмақ", "Ошақ түтіні"] as const;
export const DASTARKHAN_PARTS = ["Дастарқан", "Таба нан", "Бауырсақ", "Құрт", "Ірімшік", "Мейіз бен кәмпит", "Жент", "Шай", "Қымыз", "Ет (бас табақ)"] as const;
export const ALL_PARTS = [...YURT_PARTS, ...DASTARKHAN_PARTS];
export const PART_COUNT = ALL_PARTS.length;

/** How many of the 20 parts are standing after `solved` of `total` questions. */
export function partsBuilt(solved: number, total: number): number {
  if (total <= 0) return 0;
  if (solved >= total) return PART_COUNT;
  return Math.min(PART_COUNT, Math.floor((solved / total) * PART_COUNT));
}

// Cyrillic look-alikes → Latin so «С)» and «C)» are the same label.
const LOOKALIKE: Record<string, string> = { А: "A", В: "B", С: "C", Е: "E", Д: "D" };
function normLabel(ch: string): string {
  const u = ch.toUpperCase();
  return LOOKALIKE[u] ?? u;
}

const OPTION = /^\s*([*+]?)\s*([A-Fa-fАБВГДЕабвгде])\s*[).]\s*(.*)$/u;
const QUESTION = /^\s*(\d{1,3})\s*[.)]\s*(.+)$/u;
const ANSWER = /^\s*(?:дұрыс\s+)?(?:жауабы|жауап|ответ)\s*[:：\-–—]\s*([A-Fa-fАБВГДЕабвгде])(?![\p{L}])/iu;
const KEY_START = /^\s*(?:дұрыс\s+жауаптар|жауаптар\s+кілті|жауап\s+кілті|кілт|ответы|ключ)/imu;
const KEY_PAIR = /(\d{1,3})\s*[.):\-–—]?\s*([A-Fa-fАБВГДЕабвгде])(?![\p{L}])/gu;
const MARK = /^\s*[*+]\s*|\s*[*+]\s*$/u;

interface Draft {
  num: number;
  q: string;
  labels: string[];
  options: string[];
  correct: number;
  answerLabel?: string;
}

export function parseTests(text: string): TestQuestion[] {
  const src = text.replace(/\r/g, "").replace(/\u00a0/g, " ");
  let body = src;
  const key = new Map<number, string>();
  const km = KEY_START.exec(src);
  if (km) {
    body = src.slice(0, km.index);
    for (const m of src.slice(km.index).matchAll(KEY_PAIR)) key.set(Number(m[1]), normLabel(m[2]));
  }

  const drafts: Draft[] = [];
  let cur: Draft | null = null;
  for (const raw of body.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const ans = ANSWER.exec(line);
    if (ans && cur) {
      cur.answerLabel = normLabel(ans[1]);
      continue;
    }
    const opt = OPTION.exec(line);
    if (opt && cur) {
      let t = opt[3].trim();
      if (opt[1] || MARK.test(t)) {
        t = t.replace(MARK, "").trim();
        cur.correct = cur.options.length;
      }
      cur.labels.push(normLabel(opt[2]));
      cur.options.push(t);
      continue;
    }
    const qm = QUESTION.exec(line);
    if (qm && (!cur || cur.options.length > 0)) {
      cur = { num: Number(qm[1]), q: qm[2].trim(), labels: [], options: [], correct: -1 };
      drafts.push(cur);
      continue;
    }
    // continuation of the previous line
    if (cur) {
      if (cur.options.length) cur.options[cur.options.length - 1] += " " + line;
      else cur.q += " " + line;
    }
  }

  return drafts
    .filter((d) => d.options.length >= 2)
    .map((d) => {
      let correct = d.correct;
      const label = d.answerLabel ?? key.get(d.num);
      if (correct < 0 && label) correct = d.labels.indexOf(label);
      return { q: d.q, options: d.options.slice(0, 6), correct: correct < d.options.length ? correct : -1 };
    });
}

const LETTERS = ["A", "B", "C", "D", "E", "F"];
export const optionLetter = (i: number) => LETTERS[i] ?? String(i + 1);

export function deckToText(deck: TestDeck): string {
  return deck.questions
    .map((t, i) => [`${i + 1}. ${t.q}`, ...t.options.map((o, j) => `${optionLetter(j)}) ${o}`), t.correct >= 0 ? `Жауабы: ${optionLetter(t.correct)}` : ""].filter(Boolean).join("\n"))
    .join("\n\n");
}

const DEFAULT_TEXT = `1. Кәсіпкерлікті мемлекеттік қолдаудың негізгі мақсаты қандай?
A) Мемлекеттік кәсіпорындардың санын көбейту
B) Кәсіпкерлік белсенділікті арттыру және шағын, орта бизнесті дамыту
C) Импорттық тауарлардың бағасын көтеру
D) Жеке кәсіпорындардың қызметін шектеу
2. Мемлекеттік қолдаудың экономикалық мәніне жатпайтын жауапты көрсетіңіз.
A) Өндіріс көлемін арттыру
B) Бәсекелестікті дамыту
C) Инвестиция тарту
D) Кәсіпкерлік қызметке тыйым салу
3. Мемлекет кәсіпкерлерге несие пайызының белгілі бір бөлігін өтесе, бұл қандай қолдау түрі болып саналады?
A) Кепілдік
B) Грант
C) Субсидия
D) Ақпараттық қолдау
4. Белгілі бір мақсатқа берілетін және қайтаруды талап етпейтін қаржы қалай аталады?
A) Несие
B) Грант
C) Субсидия
D) Инвестиция
5. «Іскер аймақ» бағдарламасының негізгі мақсаты қандай?
A) Ірі шетелдік компанияларды көбейту
B) Мемлекеттік қызметкерлердің санын арттыру
C) Шағын және микробизнесті дамыту, ауылдық жерлерде кәсіпкерлікті қолдау
D) Тек өнеркәсіптік қалаларды дамыту
6. «Іскер аймақ» бағдарламасы аясында несие сомасы қанша теңгеге дейін болуы мүмкін?
A) 50 млн теңгеге дейін
B) 100 млн теңгеге дейін
C) 150 млн теңгеге дейін
D) 200 млн теңгеге дейін
7. «Даму» кәсіпкерлікті дамыту қоры қай жылы құрылған?
A) 1991 жылы
B) 1997 жылы
C) 2005 жылы
D) 2013 жылы
8. «Даму» қорының негізгі қызметтерінің бірі қандай?
A) Кәсіпкерлерге міндетті салық салу
B) Кәсіпорындарды мемлекеттік тіркеу
C) Несие пайызын субсидиялау және кепілдік беру
D) Тауарлардың бөлшек сауда бағасын белгілеу
9. «Бастау Бизнес» жобасының негізгі мақсаты қандай?
A) Кәсіпкерлерге салықтық тексеру жүргізу
B) Азаматтарды кәсіпкерлік негіздеріне оқыту және бизнес ашуға үйрету
C) Кәсіпорындарды жабу тәртібін түсіндіру
D) Шетелдік инвестицияларды бақылау
10. «Бастау Бизнес» жобасы Қазақстанда алғаш рет қай жылы пилоттық негізде басталды?
A) 2013 жылы
B) 2015 жылы
C) 2016 жылы
D) 2020 жылы
11. 2026 жылы жаңа бизнес-идеяларды іске асыруға арналған мемлекеттік грант мөлшері қанша АЕК-ке дейін?
A) 100 АЕК
B) 200 АЕК
C) 300 АЕК
D) 400 АЕК
12. Мемлекеттік грант алуға үміткер азаматқа қойылатын негізгі талаптардың бірі қандай?
A) Міндетті түрде ірі кәсіпорын иесі болуы
B) Белгіленген әлеуметтік санатқа сәйкес келуі және бизнес-жоспар ұсынуы
C) Шетелде кәсіпкерлікпен айналысуы
D) Міндетті түрде бірнеше кәсіпорны болуы
13. «Атамекен» ұлттық кәсіпкерлер палатасы қай жылы құрылды?
A) 1997 жылы
B) 2005 жылы
C) 2010 жылы
D) 2013 жылы
14. Кәсіпкердің несие алуға жеткілікті кепілі болмаса, «Даму» қоры қандай қолдау көрсете алады?
A) Салықтан толық босатады
B) Несие сомасының белгілі бір бөлігіне кепілдік береді
C) Кәсіпорынды мемлекет меншігіне өткізеді
D) Кәсіпкердің барлық қарызын өтейді
15. Қазақстанда кәсіпкерлікті мемлекеттік қолдаудың негізгі құқықтық құжаты қайсысы?
A) Қазақстан Республикасының Еңбек кодексі
B) Қазақстан Республикасының Салық кодексі
C) Қазақстан Республикасының 2015 жылғы 29 қазандағы Кәсіпкерлік кодексі
D) Қазақстан Республикасының Қылмыстық кодексі
16. Кәсіпкерлікке құқықтық қолдау көрсету нені білдіреді?
A) Кәсіпкерге несие беру
B) Кәсіпкерлердің құқықтарын қорғау
C) Құрал-жабдық сатып алу
D) Өнімнің бағасын белгілеу
17. Мемлекеттік қолдаудың инфрақұрылымдық бағытына не жатады?
A) Бизнес орталықтар мен өндірістік аймақтарды дамыту
B) Несие пайызын төмендету
C) Кәсіпкерлерге грант беру
D) Салықтық тексеру жүргізу
18. «Бастау Бизнес» жобасы бойынша оқыту қай платформада жүргізіледі?
A) Egov.kz
B) Damu.kz
C) Skills.enbek.kz
D) Atameken.kz
19. Кәсіпкерлікті мемлекеттік қолдаудың нәтижесінде қандай экономикалық өзгеріс болуы мүмкін?
A) Жұмыссыздықтың артуы
B) Отандық өндірістің төмендеуі
C) Кәсіпорындар санының азаюы
D) Жаңа жұмыс орындарының ашылуы
20. «Атамекен» ұлттық кәсіпкерлер палатасының негізгі қызмет бағыттарының бірі қайсысы?
A) Мемлекеттік бюджет бөлу
B) Кәсіпкерлерге құқықтық және консультациялық көмек көрсету
C) Банктердің пайыздық мөлшерлемесін белгілеу
D) Кәсіпорындарға міндетті түрде несие беру

Дұрыс жауаптар кілті
1 B  2 D  3 C  4 B  5 C  6 D  7 B  8 C  9 B  10 C
11 D  12 B  13 D  14 B  15 C  16 B  17 A  18 C  19 D  20 B`;

export const DEFAULT_TEST_DECK: TestDeck = {
  title: "Кәсіпкерлікті мемлекеттік қолдау",
  questions: parseTests(DEFAULT_TEXT),
};
