import {
  CASE_CATEGORIES, HERITAGE_CATEGORIES, PARENT_PERSONAS, RESOURCE_CATEGORIES, SIMULATION_CATEGORIES, STUDENT_PROFILES,
} from "@/lib/constants";
import type { TableName } from "@/types/db";

/* Declarative content definitions shared by the admin form (client) and the save action (server). */

export type SubField =
  | { name: string; label: string; type: "text" | "textarea"; required?: boolean; maxLength?: number }
  | { name: string; label: string; type: "number"; min?: number; max?: number; required?: boolean }
  | { name: string; label: string; type: "lines"; required?: boolean }
  | { name: string; label: string; type: "select"; options: { value: string; label: string }[]; required?: boolean };

export type FieldDef =
  | { name: string; label: string; type: "text" | "url"; required?: boolean; maxLength?: number; hint?: string; full?: boolean }
  | { name: string; label: string; type: "textarea" | "markdown"; required?: boolean; maxLength?: number; hint?: string; rows?: number }
  | { name: string; label: string; type: "number"; required?: boolean; min?: number; max?: number; step?: number; hint?: string }
  | { name: string; label: string; type: "select"; required?: boolean; options?: { value: string; label: string }[]; optionsFrom?: string; hint?: string; allowCustom?: boolean }
  | { name: string; label: string; type: "lines"; required?: boolean; hint?: string; rows?: number }
  | { name: string; label: string; type: "multiselect"; optionsFrom: string; hint?: string }
  | { name: string; label: string; type: "objectList"; fields: SubField[]; hint?: string; itemLabel: string; min?: number };

export interface EntityDef {
  key: string;
  table: TableName;
  label: string;
  plural: string;
  path: string; // admin path
  publicPath?: (id: string) => string;
  titleField: string;
  fields: FieldDef[];
  defaults: Record<string, unknown>;
  hasStatus: boolean;
  ownerField: "author_id" | "owner_id";
  courseScoped?: boolean;
}

const opts = (arr: string[]) => arr.map((v) => ({ value: v, label: v }));
const DIFF = [{ value: "easy", label: "Жеңіл" }, { value: "medium", label: "Орташа" }, { value: "hard", label: "Күрделі" }];

export const ENTITIES: Record<string, EntityDef> = {
  courses: {
    key: "courses", table: "courses", label: "Пән", plural: "Пәндер (курстар)", path: "/admin/content/courses", publicPath: (id) => `/lectures/course/${id}`,
    titleField: "title", hasStatus: true, ownerField: "owner_id",
    defaults: { color: "#203D32", position: 10 },
    fields: [
      { name: "title", label: "Пән атауы", type: "text", required: true, maxLength: 150 },
      { name: "description", label: "Сипаттама", type: "textarea", required: true, maxLength: 600, rows: 3 },
      { name: "color", label: "Түсі (HEX)", type: "text", required: true, maxLength: 7, hint: "Мысалы: #203D32" },
      { name: "position", label: "Реттік нөмірі", type: "number", min: 0, max: 999 },
    ],
  },
  lectures: {
    key: "lectures", table: "lectures", label: "Лекция", plural: "Лекциялар", path: "/admin/content/lectures", publicPath: (id) => `/lectures/${id}`,
    titleField: "title", hasStatus: true, ownerField: "author_id", courseScoped: true,
    defaults: { xp_reward: 20, duration_minutes: 40, position: 1, objectives: [], key_terms: [], additional_reading: [], self_check: [], related_case_ids: [] },
    fields: [
      { name: "course_id", label: "Пән", type: "select", required: true, optionsFrom: "courses" },
      { name: "title", label: "Лекция тақырыбы", type: "text", required: true, maxLength: 200 },
      { name: "summary", label: "Қысқаша сипаттама", type: "textarea", required: true, maxLength: 500, rows: 2 },
      { name: "objectives", label: "Оқу мақсаттары", type: "lines", hint: "Әр мақсат — жаңа жолда." },
      { name: "content", label: "Лекция мазмұны", type: "markdown", required: true, maxLength: 60000, rows: 18, hint: "Пішімдеу: ## Тақырыпша, ### Кіші тақырыпша, - тізім, 1. нөмірлі тізім, **қалың**, _курсив_, > дәйексөз." },
      { name: "video_url", label: "Бейне сілтемесі (YouTube/Vimeo)", type: "url", maxLength: 500 },
      { name: "key_terms", label: "Негізгі терминдер", type: "objectList", itemLabel: "Термин", fields: [{ name: "term", label: "Термин", type: "text", required: true, maxLength: 120 }, { name: "definition", label: "Анықтамасы", type: "textarea", required: true, maxLength: 600 }] },
      { name: "additional_reading", label: "Қосымша әдебиет", type: "lines", hint: "Әр дереккөз — жаңа жолда." },
      { name: "self_check", label: "Өзін-өзі тексеру сұрақтары", type: "objectList", itemLabel: "Сұрақ", hint: "Лекция барлық сұраққа дұрыс жауап берілгенде ғана аяқталады.", fields: [
        { name: "question", label: "Сұрақ", type: "text", required: true, maxLength: 300 },
        { name: "options", label: "Жауап нұсқалары (әрқайсысы жаңа жолда)", type: "lines", required: true },
        { name: "correct", label: "Дұрыс жауап нөмірі (1-ден бастап)", type: "number", min: 1, max: 10, required: true },
      ] },
      { name: "related_case_ids", label: "Байланысты педагогикалық жағдаяттар", type: "multiselect", optionsFrom: "cases" },
      { name: "xp_reward", label: "XP (өзін-өзі тексеруден кейін)", type: "number", min: 0, max: 200 },
      { name: "duration_minutes", label: "Ұзақтығы (мин)", type: "number", min: 5, max: 240 },
      { name: "position", label: "Пәндегі реттік нөмірі", type: "number", min: 0, max: 999 },
    ],
  },
  assignments: {
    key: "assignments", table: "assignments", label: "Тапсырма", plural: "Геймификация тапсырмалары", path: "/admin/content/assignments", publicPath: (id) => `/gamification/${id}`,
    titleField: "title", hasStatus: true, ownerField: "author_id", courseScoped: true,
    defaults: { xp_reward: 50, pass_threshold: 0.6, difficulty: "medium", activity_type: "quiz" },
    fields: [
      { name: "title", label: "Атауы", type: "text", required: true, maxLength: 200 },
      { name: "activity_type", label: "Тапсырма түрі", type: "select", required: true, optionsFrom: "activityTypes" },
      { name: "course_id", label: "Пән", type: "select", optionsFrom: "courses" },
      { name: "lecture_id", label: "Байланысты лекция", type: "select", optionsFrom: "lectures" },
      { name: "description", label: "Қысқаша сипаттама", type: "textarea", required: true, maxLength: 500, rows: 2 },
      { name: "instructions", label: "Нұсқаулық", type: "textarea", required: true, maxLength: 1500, rows: 3 },
      { name: "difficulty", label: "Күрделілігі", type: "select", required: true, options: DIFF },
      { name: "xp_reward", label: "Ең көп XP", type: "number", min: 0, max: 500 },
      { name: "time_limit_seconds", label: "Уақыт шегі (секунд, міндетті емес)", type: "number", min: 30, max: 7200 },
      { name: "pass_threshold", label: "Өту шегі (0–1)", type: "number", min: 0.1, max: 1, step: 0.05 },
    ],
  },
  cases: {
    key: "cases", table: "case_studies", label: "Жағдаят", plural: "Педагогикалық жағдаяттар", path: "/admin/content/cases", publicPath: (id) => `/case-studies/${id}`,
    titleField: "title", hasStatus: true, ownerField: "author_id",
    defaults: { difficulty: "medium", rubric: [
      { criterion: "Мәселені анықтау", description: "Негізгі мәселені және себептерін дұрыс анықтайды.", max_score: 5 },
      { criterion: "Теориялық негіздеме", description: "Шешімді педагогикалық ұғымдармен негіздейді.", max_score: 5 },
      { criterion: "Шешімнің нақтылығы", description: "Нақты, орындалатын қадамдар ұсынады.", max_score: 5 },
      { criterion: "Этика және баланың мүддесі", description: "Баланың қадір-қасиеті мен құпиялылықты сақтайды.", max_score: 5 },
    ] },
    fields: [
      { name: "title", label: "Атауы", type: "text", required: true, maxLength: 200 },
      { name: "category", label: "Санат", type: "select", required: true, options: opts(CASE_CATEGORIES) },
      { name: "difficulty", label: "Күрделілігі", type: "select", required: true, options: DIFF },
      { name: "situation", label: "Жағдаят сипаттамасы", type: "textarea", required: true, maxLength: 4000, rows: 6 },
      { name: "problem", label: "Педагогикалық мәселе", type: "textarea", required: true, maxLength: 1500, rows: 3 },
      { name: "task", label: "Студентке тапсырма", type: "textarea", required: true, maxLength: 1500, rows: 3 },
      { name: "rubric", label: "Бағалау рубрикасы", type: "objectList", itemLabel: "Критерий", min: 1, fields: [
        { name: "criterion", label: "Критерий", type: "text", required: true, maxLength: 120 },
        { name: "description", label: "Сипаттамасы", type: "textarea", required: true, maxLength: 500 },
        { name: "max_score", label: "Ең жоғары балл", type: "number", min: 1, max: 20, required: true },
      ] },
      { name: "suggested_solution", label: "Ұсынылатын шешім (жауаптан кейін көрсетіледі)", type: "textarea", required: true, maxLength: 6000, rows: 6 },
    ],
  },
  bots: {
    key: "bots", table: "simulation_bots", label: "Бот", plural: "Симуляция боттары", path: "/admin/content/bots",
    titleField: "name", hasStatus: true, ownerField: "author_id",
    defaults: { kind: "parent", avatar_color: "#B69A63" },
    fields: [
      { name: "name", label: "Бот атауы", type: "text", required: true, maxLength: 100 },
      { name: "kind", label: "Бот рөлінің түрі", type: "select", required: true, optionsFrom: "botKinds" },
      { name: "role_description", label: "Бот рөлі", type: "textarea", required: true, maxLength: 1000, rows: 2 },
      { name: "personality", label: "Мінезі (тұлғалық ерекшеліктері)", type: "textarea", required: true, maxLength: 1000, rows: 2 },
      { name: "system_prompt", label: "Жүйелік нұсқаулық (AI-ға арналған)", type: "textarea", required: true, maxLength: 4000, rows: 6, hint: "Кейіпкер қалай сөйлейтінін, неге әрекет ететінін сипаттаңыз. Бұл мәтін тек серверде қолданылады." },
      { name: "avatar_color", label: "Аватар түсі (HEX)", type: "text", required: true, maxLength: 7 },
    ],
  },
  scenarios: {
    key: "scenarios", table: "simulation_scenarios", label: "Сценарий", plural: "AI симуляция сценарийлері", path: "/admin/content/scenarios",
    titleField: "title", hasStatus: true, ownerField: "author_id",
    defaults: { difficulty: "medium", max_turns: 10, learning_outcomes: [], criteria: [] },
    fields: [
      { name: "bot_id", label: "Бот", type: "select", required: true, optionsFrom: "bots" },
      { name: "title", label: "Сценарий атауы", type: "text", required: true, maxLength: 200 },
      { name: "description", label: "Сценарий сипаттамасы", type: "textarea", required: true, maxLength: 2000, rows: 3 },
      { name: "category", label: "Санат", type: "select", required: true, options: opts(SIMULATION_CATEGORIES), allowCustom: true },
      { name: "persona", label: "Тұлға түрі", type: "select", required: true, options: opts([...PARENT_PERSONAS, ...STUDENT_PROFILES, "Дәстүрлі әдісті жақтаушы әріптес", "Ренжіген әріптес", "Ынтымақтастыққа ашық әріптес", "Талапшыл орынбасар", "Ресми орынбасар", "Шағымды тексеруші орынбасар"]), allowCustom: true },
      { name: "persona_traits", label: "Тұлғаның ерекшеліктері", type: "textarea", required: true, maxLength: 1500, rows: 2 },
      { name: "difficulty", label: "Күрделілігі", type: "select", required: true, options: DIFF },
      { name: "initial_message", label: "Алғашқы хабарлама", type: "textarea", required: true, maxLength: 1500, rows: 3 },
      { name: "rules", label: "Сөйлесу ережелері", type: "textarea", required: true, maxLength: 3000, rows: 4 },
      { name: "max_turns", label: "Хабарламалардың ең көп саны", type: "number", min: 2, max: 30 },
      { name: "criteria", label: "Бағалау критерийлері (бос қалдырсаңыз — 7 стандартты критерий)", type: "objectList", itemLabel: "Критерий", fields: [
        { name: "key", label: "Кілті (латынша, мысалы: empathy)", type: "text", required: true, maxLength: 40 },
        { name: "label", label: "Атауы", type: "text", required: true, maxLength: 100 },
        { name: "description", label: "Сипаттамасы", type: "textarea", required: true, maxLength: 500 },
      ] },
      { name: "learning_outcomes", label: "Күтілетін оқу нәтижелері", type: "lines", hint: "Әрқайсысы жаңа жолда." },
      { name: "feedback_instructions", label: "Кері байланыс нұсқаулығы (бағалаушыға)", type: "textarea", maxLength: 2000, rows: 3 },
    ],
  },
  resources: {
    key: "resources", table: "methodology_resources", label: "Ресурс", plural: "Әдістемелік ресурстар", path: "/admin/content/resources", publicPath: (id) => `/methodology?open=${id}`,
    titleField: "title", hasStatus: true, ownerField: "author_id",
    defaults: { tags: [], grade_level: "1–4 сынып" },
    fields: [
      { name: "title", label: "Атауы", type: "text", required: true, maxLength: 200 },
      { name: "category", label: "Санат", type: "select", required: true, options: opts(RESOURCE_CATEGORIES) },
      { name: "description", label: "Қысқаша сипаттама", type: "textarea", required: true, maxLength: 600, rows: 2 },
      { name: "content", label: "Мазмұны (алдын ала қарау)", type: "markdown", required: true, maxLength: 30000, rows: 12 },
      { name: "grade_level", label: "Сынып", type: "text", required: true, maxLength: 50 },
      { name: "tags", label: "Тегтер", type: "lines", hint: "Әр тег — жаңа жолда." },
    ],
  },
  heritage: {
    key: "heritage", table: "heritage_materials", label: "Материал", plural: "Ұлттық мұра материалдары", path: "/admin/content/heritage", publicPath: (id) => `/heritage#${id}`,
    titleField: "title", hasStatus: true, ownerField: "author_id",
    defaults: { lecture_ids: [], age_group: "7–10 жас" },
    fields: [
      { name: "title", label: "Атауы", type: "text", required: true, maxLength: 200 },
      { name: "category", label: "Санат", type: "select", required: true, options: opts(HERITAGE_CATEGORIES) },
      { name: "summary", label: "Қысқаша мазмұны", type: "textarea", required: true, maxLength: 500, rows: 2 },
      { name: "content", label: "Толық мазмұны", type: "textarea", required: true, maxLength: 6000, rows: 6 },
      { name: "pedagogical_use", label: "Сабақта қолдану жолдары", type: "textarea", required: true, maxLength: 3000, rows: 4 },
      { name: "age_group", label: "Жас тобы", type: "text", required: true, maxLength: 50 },
      { name: "lecture_ids", label: "Байланысты лекциялар", type: "multiselect", optionsFrom: "lectures" },
    ],
  },
  classroom: {
    key: "classroom", table: "classroom_scenarios", label: "Сынып сценарийі", plural: "Виртуалды сынып сценарийлері", path: "/admin/content/classroom",
    titleField: "title", hasStatus: true, ownerField: "author_id",
    defaults: { max_turns: 8, pupils: [], suggested_objectives: [] },
    fields: [
      { name: "title", label: "Атауы", type: "text", required: true, maxLength: 200 },
      { name: "subject", label: "Пән", type: "text", required: true, maxLength: 100 },
      { name: "grade", label: "Сынып", type: "text", required: true, maxLength: 30 },
      { name: "topic", label: "Ұсынылатын тақырып", type: "text", required: true, maxLength: 200 },
      { name: "description", label: "Сипаттама", type: "textarea", required: true, maxLength: 1500, rows: 3 },
      { name: "suggested_objectives", label: "Ұсынылатын мақсаттар", type: "lines" },
      { name: "pupils", label: "Виртуалды оқушылар", type: "objectList", itemLabel: "Оқушы", min: 2, fields: [
        { name: "id", label: "Идентификатор (p1, p2...)", type: "text", required: true, maxLength: 10 },
        { name: "name", label: "Аты", type: "text", required: true, maxLength: 60 },
        { name: "profile", label: "Профилі", type: "select", required: true, options: [
          { value: "active", label: "Белсенді" }, { value: "shy", label: "Ұялшақ" }, { value: "distracted", label: "Зейіні тұрақсыз" },
          { value: "fast", label: "Тез меңгеретін" }, { value: "needs_explanation", label: "Қосымша түсіндіруді қажет етеді" }, { value: "instruction_difficulty", label: "Нұсқаулықты түсінуі қиын" },
        ] },
        { name: "note", label: "Ерекшелігі", type: "text", maxLength: 200 },
      ] },
      { name: "max_turns", label: "Нұсқаулықтардың ең көп саны", type: "number", min: 2, max: 20 },
    ],
  },
  diagnostics: {
    key: "diagnostics", table: "diagnostics", label: "Диагностика", plural: "Диагностикалар", path: "/admin/content/diagnostics", publicPath: () => `/diagnostics`,
    titleField: "title", hasStatus: true, ownerField: "author_id",
    defaults: { stage: "initial", items: [] },
    fields: [
      { name: "title", label: "Атауы", type: "text", required: true, maxLength: 200 },
      { name: "stage", label: "Кезең", type: "select", required: true, options: [{ value: "initial", label: "Бастапқы" }, { value: "intermediate", label: "Аралық" }, { value: "final", label: "Қорытынды" }] },
      { name: "description", label: "Сипаттама", type: "textarea", required: true, maxLength: 1500, rows: 3 },
      { name: "items", label: "Тапсырмалар", type: "objectList", itemLabel: "Тапсырма", min: 1, hint: "Салыстыру дұрыс болуы үшін барлық кезеңдерде құрылымы бірдей (құзырет пен тапсырма түрі бойынша) баламалы тапсырмалар қолданыңыз.", fields: [
        { name: "id", label: "Идентификатор", type: "text", required: true, maxLength: 30 },
        { name: "competency", label: "Құзырет", type: "select", required: true, options: [
          { value: "theory", label: "Теория" }, { value: "methodology", label: "Әдістеме" }, { value: "communication", label: "Коммуникация" },
          { value: "decision", label: "Шешім қабылдау" }, { value: "ethics", label: "Этика" }, { value: "practice", label: "Практика" }, { value: "reflection", label: "Рефлексия" },
        ] },
        { name: "type", label: "Түрі", type: "select", required: true, options: [{ value: "choice", label: "Таңдау" }, { value: "likert", label: "Өзін-өзі бағалау (1–5)" }, { value: "open", label: "Ашық жауап" }] },
        { name: "prompt", label: "Тапсырма мәтіні", type: "textarea", required: true, maxLength: 800 },
        { name: "options", label: "Нұсқалар (таңдау/шкала үшін, әрқайсысы жаңа жолда)", type: "lines" },
        { name: "correct", label: "Дұрыс нұсқа нөмірі (таңдау үшін, 1-ден)", type: "number", min: 1, max: 10 },
        { name: "rubric", label: "Ашық жауапқа рубрика (кілт аспектілер)", type: "text", maxLength: 500 },
      ] },
    ],
  },
};

export type EntityKey = keyof typeof ENTITIES;
