import type { ActivityType, BotKind, CompetencyKey, ContentStatus, Difficulty, DiagnosticStage, QuestionType, Role } from "@/types/db";

export const ROLE_LABELS: Record<Role, string> = {
  student: "Студент",
  teacher: "Оқытушы",
  admin: "Әкімші",
};

export const STATUS_LABELS: Record<ContentStatus, string> = {
  draft: "Жоба",
  published: "Жарияланған",
  archived: "Мұрағатта",
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: "Жеңіл",
  medium: "Орташа",
  hard: "Күрделі",
};

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  quiz: "Тест",
  matching: "Сәйкестендіру",
  ordering: "Ретке келтіру",
  find_mistake: "Қатені тап",
  puzzle: "Педагогикалық жұмбақ",
  crossword: "Сөзжұмбақ",
  timed_quiz: "Уақытпен тест",
  lesson_builder: "Сабақ құрастыру",
  scenario: "Жағдаяттық сынақ",
  reflection: "Рефлексия",
};

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  single_choice: "Бір дұрыс жауап",
  multi_choice: "Бірнеше дұрыс жауап",
  matching: "Сәйкестендіру",
  ordering: "Ретке келтіру",
  find_mistake: "Қатені табу",
  fill_blank: "Бос орынды толтыру",
  crossword: "Сөзжұмбақ",
  lesson_builder: "Сабақ кезеңдері",
  scenario_choice: "Жағдаяттық таңдау",
  reflection: "Рефлексия (еркін жауап)",
};

export const BOT_KIND_LABELS: Record<BotKind, string> = {
  parent: "Ата-ана симуляторы",
  student: "Оқушы симуляторы",
  colleague: "Әріптес мұғалім симуляторы",
  administration: "Мектеп әкімшілігі симуляторы",
  assistant: "AI педагог-ассистент",
};

export const BOT_KIND_SHORT: Record<BotKind, string> = {
  parent: "Ата-ана",
  student: "Оқушы",
  colleague: "Әріптес",
  administration: "Әкімшілік",
  assistant: "Ассистент",
};

export const PARENT_PERSONAS = [
  "Сабырлы ата-ана",
  "Талапшыл ата-ана",
  "Эмоцияға берілгіш ата-ана",
  "Күмәнданушы ата-ана",
  "Қақтығысқа бейім ата-ана",
];

export const STUDENT_PROFILES = [
  "Ұялшақ оқушы",
  "Өте белсенді оқушы",
  "Оқуда қиындығы бар оқушы",
  "Қатысудан бас тартатын оқушы",
  "Сабақ тәртібін бұзатын оқушы",
  "Қарым-қатынасқа түсуі қиын оқушы",
  "Тез меңгеретін оқушы",
];

export const SIMULATION_CATEGORIES = [
  "Оқу үлгерімі",
  "Төмен баға",
  "Оқушы мінез-құлқы",
  "Партада отыру тәртібі",
  "Үй тапсырмасы бойынша келіспеушілік",
  "Ата-ана шағымы",
  "Ата-аналар жиналысы",
  "Қарым-қатынас қақтығысы",
  "Буллинг туралы шағым",
  "Ерекше білім беру қажеттілігі",
  "Сабаққа қатысу",
  "Оқыту әдістері бойынша келіспеушілік",
  "Тәжірибе алмасу",
  "Мұғалімдер бөлмесіндегі қақтығыс",
  "Әдістемелік талқылау",
  "Бірлескен сабақ жоспарлау",
  "Сабақ нәтижесін түсіндіру",
  "Әкімшілік талабы",
  "Құжаттама",
  "Кәсіби міндеттер",
];

export const CASE_CATEGORIES = [
  "Сыныпты басқару",
  "Бала психологиясы",
  "Ата-анамен қарым-қатынас",
  "Инклюзивті білім беру",
  "Оқушы мотивациясы",
  "Қақтығысты шешу",
  "Білім беруді бағалау",
  "Адамгершілік тәрбиесі",
  "Мұғалімнің кәсіби этикасы",
];

export const RESOURCE_CATEGORIES = [
  "Дидактикалық ойындар",
  "Оқыту әдістері",
  "Қысқа мерзімді сабақ жоспарлары",
  "Тәрбие жұмыстары",
  "Қалыптастырушы бағалау",
  "Рефлексия әдістері",
  "Инклюзивті білім беру",
  "Ата-аналармен жұмыс",
  "Бастауыш сынып тапсырмалары",
  "Ұлттық тәрбие және мұра",
];

export const HERITAGE_CATEGORIES = [
  "Қазақтың ұлттық ойындары",
  "Мақал-мәтелдер",
  "Ауыз әдебиеті",
  "Қазақ әдебиеті",
  "Дәстүрлі құндылықтар",
  "Бастауыш білім берудегі ұлттық мұра",
  "Қолөнер",
  "Ұлттық тәрбие әдістері",
];

export const COMPETENCIES: { key: CompetencyKey; label: string; short: string }[] = [
  { key: "theory", label: "Теориялық педагогикалық білім", short: "Теория" },
  { key: "methodology", label: "Әдістемелік құзыреттілік", short: "Әдістеме" },
  { key: "communication", label: "Коммуникативтік құзыреттілік", short: "Коммуникация" },
  { key: "decision", label: "Педагогикалық шешім қабылдау", short: "Шешім" },
  { key: "ethics", label: "Кәсіби этика", short: "Этика" },
  { key: "practice", label: "Практикалық оқыту дағдылары", short: "Практика" },
  { key: "reflection", label: "Рефлексия және өзін-өзі бағалау", short: "Рефлексия" },
];

export const STAGE_LABELS: Record<DiagnosticStage, string> = {
  initial: "Бастапқы диагностика",
  intermediate: "Аралық диагностика",
  final: "Қорытынды диагностика",
};

/** Default 7-criterion rubric for simulation evaluation (scored 1–5). */
export const DEFAULT_SIM_CRITERIA = [
  { key: "communication", label: "Коммуникативтік дағды", description: "Сыпайы, анық, тыңдаушыға бағытталған сөйлеу; сұрақ қою және белсенді тыңдау." },
  { key: "ethics", label: "Кәсіби этика", description: "Құпиялықты сақтау, басқа оқушыларды талқыламау, құрметпен қарау." },
  { key: "knowledge", label: "Педагогикалық білім", description: "Жас ерекшелігін, бағалау критерийлерін, әдістерді дұрыс қолдану." },
  { key: "emotional", label: "Эмоцияны басқару", description: "Сабырлылық, эмпатия, айыптаудан аулақ болу." },
  { key: "problem_solving", label: "Мәселені шешу", description: "Мәселенің себебін анықтау, нақты қадамдар ұсыну." },
  { key: "argumentation", label: "Дәлелдеу", description: "Пікірді фактілермен, нақты мысалдармен негіздеу." },
  { key: "decision", label: "Сындарлы шешім қабылдау", description: "Келісілген, орындалатын, мерзімі бар шешімге жету." },
];

export const CLASSROOM_PROFILE_LABELS: Record<string, string> = {
  active: "Белсенді оқушы",
  shy: "Ұялшақ оқушы",
  distracted: "Зейіні тұрақсыз оқушы",
  fast: "Тез меңгеретін оқушы",
  needs_explanation: "Қосымша түсіндіруді қажет ететін оқушы",
  instruction_difficulty: "Нұсқаулықты түсінуі қиын оқушы",
};

export const TEACHING_METHODS = [
  "Түсіндіру",
  "Әңгіме-сұхбат",
  "Көрнекілік (сурет, кесте)",
  "Жұппен жұмыс",
  "Топтық жұмыс",
  "Дидактикалық ойын",
  "Практикалық жаттығу",
  "Проблемалық сұрақ",
  "Ойын-сергіту",
  "Қалыптастырушы бағалау",
  "Рефлексия",
  "Ұлттық ойын элементтері",
];

export const DISCLAIMER_AI_SCORES =
  "Назар аударыңыз: AI берген бағалар — оқу мақсатындағы кері байланыс. Олар ғылыми валидацияланған өлшем құралы емес және оқытушының бағасын алмастырмайды.";
