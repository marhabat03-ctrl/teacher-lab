import type { EvaluationCriterion, SimulationMessage } from "@/types/db";
import type { SimEvaluationOutput } from "../schemas";
import { analyze, sumSignals } from "./signals";

/** DEMO-mode transparent rubric scoring of a whole simulation transcript. */
export function demoEvaluateSimulation(
  criteria: EvaluationCriterion[],
  messages: Pick<SimulationMessage, "role" | "content">[],
  resolved: boolean,
): SimEvaluationOutput {
  const teacher = messages.filter((m) => m.role === "user").map((m) => m.content);
  const sig = teacher.map(analyze);
  const s = sumSignals(sig);
  const n = Math.max(1, s.turns);
  const clamp = (v: number) => Math.max(1, Math.min(5, Math.round(v)));
  const negative = s.blame + s.rude + s.comparison;

  const base: Record<string, number> = {
    communication: clamp(2 + (s.greeting ? 0.5 : 0) + Math.min(1.5, s.question * 0.75) + (s.avgWords >= 15 ? 1 : 0) - s.rude - s.short * 0.5),
    ethics: clamp(5 - s.blame * 1.5 - s.rude * 2 - s.comparison * 1.5),
    knowledge: clamp(1.5 + Math.min(2, s.facts) + (s.specialist ? 1 : 0) + Math.min(1, s.reasoning * 0.5)),
    emotional: clamp(2 + Math.min(2, s.empathy) + (s.apology ? 0.5 : 0) + (s.gratitude ? 0.5 : 0) - s.rude * 2 - s.blame),
    problem_solving: clamp(1.5 + Math.min(2.5, s.plan * 1.25) + (s.specialist ? 0.5 : 0) + (s.question ? 0.5 : 0)),
    argumentation: clamp(1.5 + Math.min(2, s.reasoning) + Math.min(1.5, s.facts * 0.75)),
    decision: clamp(1 + (s.plan ? 1.5 : 0) + (s.meeting || s.followUp ? 1.5 : 0) + (resolved ? 1 : 0)),
  };

  const justification: Record<string, string> = {
    communication: `Сұрақтар саны: ${s.question}; хабарламаның орташа ұзындығы: ${Math.round(s.avgWords)} сөз; амандасу: ${s.greeting ? "бар" : "жоқ"}.`,
    ethics: negative ? `Кінәлау/дөрекілік/салыстыру белгілері ${negative} рет анықталды.` : "Этикаға қайшы сөз тіркестері анықталған жоқ.",
    knowledge: `Нақты фактілерге (бағалау критерийі, жұмыс нәтижесі) ${s.facts} рет сілтеме жасалды; маман тарту: ${s.specialist ? "иә" : "жоқ"}.`,
    emotional: `Эмпатия білдіру: ${s.empathy} рет; кешірім/алғыс: ${s.apology + s.gratitude}.`,
    problem_solving: `Нақты қадамдар/жоспар ұсынылған хабарламалар: ${s.plan}.`,
    argumentation: `Себеп-салдар байланыстары («себебі», «өйткені», «мысалы»): ${s.reasoning}.`,
    decision: `Кездесу/мерзім келісілді: ${s.meeting || s.followUp ? "иә" : "жоқ"}; жағдай шешілді: ${resolved ? "иә" : "жоқ"}.`,
  };

  const scores = criteria.map((c) => ({
    key: c.key,
    score: base[c.key] ?? clamp(2 + (s.plan ? 1 : 0) + (s.empathy ? 1 : 0) - negative),
    justification: justification[c.key] ?? "Жалпы диалог көрсеткіштері негізінде бағаланды.",
  }));

  const strengths: string[] = [];
  if (s.greeting) strengths.push("Әңгімені сыпайы амандасудан бастадыңыз — бұл сенім орнатуға көмектеседі.");
  if (s.empathy) strengths.push("Әңгімелесушінің сезімін мойындап, эмпатия таныттыңыз.");
  if (s.facts) strengths.push("Пікіріңізді нақты фактілермен (жұмыс нәтижесі, бағалау критерийлері) негіздедіңіз.");
  if (s.plan) strengths.push("Мәселені шешудің нақты қадамдарын ұсындыңыз.");
  if (s.meeting || s.followUp) strengths.push("Келесі қадамды уақытпен бекітіп, кері байланысты жалғастыруға уәде бердіңіз.");
  if (s.question) strengths.push("Ашық сұрақтар қойып, мәселенің себебін анықтауға тырыстыңыз.");
  if (!strengths.length) strengths.push("Симуляцияны аяқтадыңыз — бұл тәжірибе жинаудың алғашқы қадамы.");

  const mistakes: string[] = [];
  if (s.blame) mistakes.push("Кінәлау тонындағы сөздер қолданылды — бұл әңгімелесушіні қорғаныс позициясына итермелейді.");
  if (s.rude) mistakes.push("Дөрекі немесе менсінбеу тонындағы сөздер кәсіби этикаға қайшы.");
  if (s.comparison) mistakes.push("Баланы басқа оқушылармен салыстыру — құпиялылық пен этика талаптарын бұзады.");
  if (!s.empathy) mistakes.push("Әңгімелесушінің алаңдаушылығы ашық мойындалмады.");
  if (!s.facts) mistakes.push("Нақты дәлелдер (жұмыс үлгісі, критерийлер, бақылау нәтижелері) жеткіліксіз болды.");
  if (!s.plan) mistakes.push("Мәселені шешудің нақты жоспары ұсынылмады.");
  if (!(s.meeting || s.followUp)) mistakes.push("Келісімнің мерзімі мен келесі байланыс уақыты бекітілмеді.");
  if (s.short > n / 2) mistakes.push("Жауаптардың көбі тым қысқа болды — бұл немқұрайлылық ретінде қабылдануы мүмкін.");

  const weakest = teacher
    .map((t, i) => ({ t, i, w: (sig[i].empathy ? 1 : 0) + (sig[i].plan ? 1 : 0) + (sig[i].facts ? 1 : 0) - (sig[i].blame || sig[i].rude ? 3 : 0) - (sig[i].words < 7 ? 1 : 0) }))
    .sort((a, b) => a.w - b.w)
    .slice(0, Math.min(2, teacher.length));
  const alternatives = weakest.map(({ t, i }) => ({
    original: t,
    improved: improve(sig[i]),
  }));

  const recommendations: string[] = [];
  if (!s.empathy) recommendations.push("«Сіздің алаңдауыңыз түсінікті...» сияқты эмпатиялық тіркестермен бастап, әңгімелесушінің сезімін мойындаңыз.");
  if (!s.facts) recommendations.push("Әңгімеге дейін оқушының жұмыс үлгілерін, бағалау критерийлері мен дескрипторларын дайындап алыңыз.");
  if (!s.plan) recommendations.push("Әр әңгімені 2–3 нақты қадамнан тұратын бірлескен жоспармен аяқтаңыз.");
  if (!(s.meeting || s.followUp)) recommendations.push("Келісілген әрекеттің мерзімін және келесі кері байланыс уақытын белгілеңіз.");
  if (negative) recommendations.push("«Мен-хабарлама» техникасын жаттықтырыңыз: кінәлаудың орнына өз байқауыңыз бен ұсынысыңызды айтыңыз.");
  recommendations.push("«Ата-аналармен педагогикалық жұмыс» лекциясын қайталап, осы сценарийді басқа тұлға түрімен қайта өтіп көріңіз.");

  const avg = scores.reduce((a, b) => a + b.score, 0) / Math.max(1, scores.length);
  const summary = avg >= 4
    ? "Жалпы алғанда диалог сәтті өтті: сіз сенімді, этикалық және нәтижеге бағытталған қарым-қатынас көрсеттіңіз."
    : avg >= 3
      ? "Диалогта жақсы бастамалар бар, бірақ кейбір құзыреттерді (дәлелдеу, нақты жоспар, келісім) күшейту қажет."
      : "Диалог әзірге тиімді болмады: эмпатия, нақты фактілер және бірлескен шешім жеткіліксіз. Төмендегі ұсыныстарды ескеріп, қайта байқап көріңіз.";

  return { scores, summary, strengths, mistakes, alternatives, recommendations };
}

function improve(s: ReturnType<typeof analyze>): string {
  const parts: string[] = [];
  parts.push(s.empathy ? "" : "Сіздің алаңдауыңызды толық түсінемін, бала үшін уайымдауыңыз орынды.");
  parts.push(s.facts ? "" : "Жұмысты бірге қарап шығайық: бағалау критерийлері бойынша есептерді шешу бөлімінде қиындық байқалды.");
  parts.push(s.plan ? "" : "Ұсынысым: аптасына екі рет сабақтан кейін 15 минут қосымша жаттығу жасаймыз, ал үйде қысқа тапсырмаларды бірге қайталасаңыз.");
  parts.push(s.meeting ? "" : "Ертең сағат 15:00-де кездесіп, жоспарды нақтылайық па?");
  const text = parts.filter(Boolean).join(" ");
  return text || "Сіздің ойыңызды тыңдағым келеді. Бірлесіп шешім табайық: нақты қадамдар мен мерзімді келісіп алайық.";
}
