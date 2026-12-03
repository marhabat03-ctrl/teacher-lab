import type { Assignment, AssignmentQuestion } from "@/types/db";
import { sid } from "./ids";
import { C, L } from "./lectures";
import { TEACHER_ID, TEACHER2_ID } from "./users";

type Q = Omit<AssignmentQuestion, "id" | "assignment_id" | "position" | "created_at">;
type A = Omit<Assignment, "created_at" | "updated_at"> & { questions: Q[] };

export const A_IDS = {
  categories: sid("asg:categories"),
  principles: sid("asg:principles-match"),
  lessonOrder: sid("asg:lesson-order"),
  mistake: sid("asg:find-mistake"),
  puzzle: sid("asg:puzzle"),
  crossword: sid("asg:crossword"),
  timed: sid("asg:timed-psychology"),
  builder: sid("asg:lesson-builder"),
  scenario: sid("asg:scenario-parent"),
  reflection: sid("asg:reflection"),
  inclusive: sid("asg:inclusive-quiz"),
  heritage: sid("asg:heritage-match"),
  arqan: sid("asg:game-arqan"),
  asyq: sid("asg:game-asyq"),
  memory: sid("asg:game-memory"),
  sort: sid("asg:game-sort"),
  word: sid("asg:game-word"),
  altybakan: sid("asg:game-altybakan"),
  aksuiek: sid("asg:game-aksuiek"),
  arqanStats: sid("asg:game-arqan-correlation"),
};

/** Interactive game assignments (added in content version 2). */
export const GAME_ASSIGNMENT_IDS = ["arqan", "asyq", "memory", "sort", "word"] as const;
/** Animated national games «Алтыбақан» and «Ақсүйек» (added in content version 3). */
export const SCENE_GAME_ASSIGNMENT_IDS = ["altybakan", "aksuiek"] as const;
/** «Арқан тартыс» on correlation and dependency modelling (added in content version 4). */
export const STATS_GAME_ASSIGNMENT_IDS = ["arqanStats"] as const;

const common = { status: "published" as const, pass_threshold: 0.6, time_limit_seconds: null };

export const assignments: A[] = [
  {
    ...common, id: A_IDS.categories, course_id: C.pedagogy, lecture_id: L.pedagogySubject, author_id: TEACHER_ID,
    title: "Педагогиканың негізгі ұғымдары", activity_type: "quiz", difficulty: "easy", xp_reward: 50,
    description: "Педагогика ғылымының пәні мен категориялары бойынша білімді тексеру.",
    instructions: "Әр сұраққа бір немесе бірнеше дұрыс жауапты таңдаңыз. Барлық сұраққа жауап бергеннен кейін «Тексеру» батырмасын басыңыз.",
    questions: [
      { type: "single_choice", prompt: "Педагогиканың пәні — бұл ...", payload: { options: ["адамның физиологиялық дамуы", "мақсатты түрде ұйымдастырылатын білім беру үдерісі", "қоғамның экономикалық құрылымы", "баланың тұқым қуалаушылығы"] }, answer: { correct: 1 }, explanation: "Педагогиканың пәні — мақсатты ұйымдастырылған білім беру үдерісі, оның мазмұны, формалары мен әдістері.", points: 1 },
      { type: "multi_choice", prompt: "Педагогиканың негізгі категорияларын таңдаңыз (бірнеше жауап).", payload: { options: ["Тәрбие", "Оқыту", "Инфляция", "Білім беру", "Фотосинтез"] }, answer: { correct: [0, 1, 3] }, explanation: "Тәрбие, оқыту, білім беру және даму — педагогиканың негізгі категориялары.", points: 2 },
      { type: "single_choice", prompt: "Баланың даму заңдылықтары туралы білімді педагогика қай ғылымнан алады?", payload: { options: ["Психология", "География", "Химия", "Астрономия"] }, answer: { correct: 0 }, explanation: "Педагогикалық және жас ерекшелік психологиясы — педагогиканың ең жақын серіктесі.", points: 1 },
      { type: "single_choice", prompt: "«Ұстаздық еткен жалықпас, үйретуден балаға» деген жолдардың авторы кім?", payload: { options: ["Ы. Алтынсарин", "Абай Құнанбайұлы", "А. Байтұрсынұлы", "М. Жұмабаев"] }, answer: { correct: 1 }, explanation: "Бұл — Абайдың «Ғылым таппай мақтанба» өлеңінен үзінді.", points: 1 },
    ],
  },
  {
    ...common, id: A_IDS.principles, course_id: C.didactics, lecture_id: L.didacticPrinciples, author_id: TEACHER2_ID,
    title: "Дидактикалық принциптерді сәйкестендір", activity_type: "matching", difficulty: "medium", xp_reward: 60,
    description: "Оқыту принципі мен оны жүзеге асыратын мұғалім әрекетін сәйкестендіріңіз.",
    instructions: "Сол жақтағы әр принципке оң жақтан сәйкес мысалды таңдаңыз.",
    questions: [
      {
        type: "matching", prompt: "Принцип пен мысалды сәйкестендіріңіз.",
        payload: {
          left: ["Көрнекілік", "Беріктік", "Саралау", "Теорияның практикамен байланысы", "Жүйелілік"],
          right: [
            "Көбейтуді асықтарды топтау арқылы көрсету",
            "Өткен тақырыпты әр сабақ басында қысқа жаттығумен қайталау",
            "Тез меңгерген оқушыға мәтінді есеп беру",
            "Дүкенде сатып алу жағдаятында есеп шығару",
            "Жаңа ұғымды бұрын өткен ұғыммен байланыстырып түсіндіру",
          ],
        },
        answer: {}, explanation: "Әр принцип мұғалімнің нақты әрекеті арқылы жүзеге асады.", points: 5,
      },
    ],
  },
  {
    ...common, id: A_IDS.lessonOrder, course_id: C.methods, lecture_id: L.lessonPlanning, author_id: TEACHER2_ID,
    title: "Сабақ кезеңдерін ретке келтір", activity_type: "ordering", difficulty: "easy", xp_reward: 50,
    description: "Бастауыш сынып сабағының кезеңдерін логикалық ретпен орналастырыңыз.",
    instructions: "Карточкаларды жоғары-төмен жылжытып, дұрыс ретті құрыңыз.",
    questions: [
      {
        type: "ordering", prompt: "Сабақ кезеңдерін дұрыс ретпен орналастырыңыз.",
        payload: { items: ["Ұйымдастыру және ынталандыру", "Білімді өзектендіру", "Жаңа білімді меңгерту", "Практикалық жұмыс", "Бекіту және бағалау", "Рефлексия"] },
        answer: {}, explanation: "Сабақ ынталандырудан басталып, рефлексиямен аяқталады.", points: 3,
      },
      {
        type: "ordering", prompt: "Ата-анамен қиын әңгіме жүргізудің қадамдарын ретке келтіріңіз.",
        payload: { items: ["Ата-ананы бөлмей тыңдау", "Эмпатия білдіру", "Нақтылаушы сұрақтар қою", "Фактілерді көрсету", "Бірлескен жоспар құру", "Мерзім мен кері байланысты келісу"] },
        answer: {}, explanation: "Алдымен тыңдау және эмпатия, содан кейін фактілер мен бірлескен шешім.", points: 3,
      },
    ],
  },
  {
    ...common, id: A_IDS.mistake, course_id: C.didactics, lecture_id: L.assessment, author_id: TEACHER2_ID,
    title: "Қатені тап: бағалау мен кері байланыс", activity_type: "find_mistake", difficulty: "medium", xp_reward: 60,
    description: "Мұғалімнің әрекеттеріндегі педагогикалық қатені анықтаңыз.",
    instructions: "Мәтіндегі педагогикалық қате жіберілген фрагментті басып белгілеңіз.",
    questions: [
      {
        type: "find_mistake", prompt: "Мұғалім 3-сыныпта қалыптастырушы бағалау өткізді. Қай әрекет қате?",
        payload: { segments: ["Мұғалім сабақ басында бағалау критерийлерін оқушылармен бірге талқылады.", "Оқушылар жұптасып, дескриптор бойынша бір-бірінің жұмысын тексерді.", "Мұғалім ең әлсіз үш жұмысты бүкіл сыныпқа оқып, қателерін күлкімен түсіндірді.", "Сабақ соңында оқушылар «бағдаршам» арқылы өз түсінігін бағалады."] },
        answer: { indices: [2] }, explanation: "Оқушының жұмысын жария түрде келемеждеу — педагогикалық әдепке қайшы, ол баланың өзін-өзі бағалауын төмендетеді.", points: 2,
      },
      {
        type: "find_mistake", prompt: "Мұғалімнің ата-анаға жазған хабарламасындағы қатені табыңыз.",
        payload: { segments: ["Құрметті Сәуле Маратқызы, сәлеметсіз бе!", "Алмастың соңғы жұмысында қосу есептерінде қиындық байқалды.", "Сыныптағы Айдана мен Ерасыл мұндай қате жібермейді, Алмас олардан әлдеқайда артта қалып отыр.", "Ертең сағат 15:00-де кездесіп, бірге жоспар құрсақ қалай қарайсыз?"] },
        answer: { indices: [2] }, explanation: "Баланы басқа оқушылармен салыстыру және олардың аттарын атау — құпиялылық пен этика талаптарын бұзады.", points: 2,
      },
    ],
  },
  {
    ...common, id: A_IDS.puzzle, course_id: C.upbringing, lecture_id: L.upbringingMethods, author_id: TEACHER_ID,
    title: "Педагогикалық жұмбақ: тәрбие ұғымдары", activity_type: "puzzle", difficulty: "medium", xp_reward: 60,
    description: "Мәтіндегі бос орындарды тиісті педагогикалық терминдермен толтырыңыз.",
    instructions: "Әр бос орынға сөз банкінен немесе өз біліміңізден дұрыс терминді жазыңыз.",
    questions: [
      {
        type: "fill_blank", prompt: "Бос орындарды толтырыңыз.",
        payload: { text: "Баланың жағымды әрекетін қолдап бекітуге бағытталған әдіс — {{1}}. Тәрбие мақсатына жету үшін тәрбиеші мен тәрбиеленушінің өзара әрекеттесу тәсілі — тәрбие {{2}}. Халықтың ғасырлар бойы жинақталған тәрбие тәжірибесі — халық {{3}}.", bank: ["мадақтау", "әдісі", "педагогикасы", "жазалау", "құралы"] },
        answer: { blanks: [["мадақтау"], ["әдісі", "әдіс"], ["педагогикасы", "педагогика"]] }, explanation: "Мадақтау — ынталандыру әдістерінің бірі; халық педагогикасы — этнопедагогиканың негізі.", points: 3,
      },
      {
        type: "fill_blank", prompt: "Мақалды толықтырыңыз.",
        payload: { text: "«Ұяда не көрсең, {{1}} соны ілерсің».", bank: null },
        answer: { blanks: [["ұшқанда"]] }, explanation: "Мақал отбасындағы үлгі-өнегенің баланың мінез-құлқына әсерін көрсетеді.", points: 1,
      },
    ],
  },
  {
    ...common, id: A_IDS.crossword, course_id: C.didactics, lecture_id: L.didacticPrinciples, author_id: TEACHER2_ID,
    title: "Дидактикалық сөзжұмбақ", activity_type: "crossword", difficulty: "hard", xp_reward: 80,
    description: "Дидактика терминдері бойынша сөзжұмбақты шешіңіз.",
    instructions: "Анықтамаларды оқып, торға сөздерді енгізіңіз. Қиылысатын әріптер ортақ.",
    questions: [
      {
        type: "crossword", prompt: "Сөзжұмбақ: дидактика",
        // ДИДАКТИКА →(0,0); ДЕСКРИПТОР ↓(0,0); АЛТЫНСАРИН ↓(0,3); ТЕОРИЯ →(7,0). Intersections verified.
        payload: {
          rows: 10, cols: 10,
          entries: [
            { clue: "Оқыту теориясы", row: 0, col: 0, direction: "across", length: 9 },
            { clue: "Бағалау критерийінің орындалғанын көрсететін нақты әрекет", row: 0, col: 0, direction: "down", length: 10 },
            { clue: "Қазақ даласында алғашқы мектептер ашқан ағартушы (тегі)", row: 0, col: 3, direction: "down", length: 10 },
            { clue: "«... мен практиканың байланысы» — дидактикалық принцип", row: 7, col: 0, direction: "across", length: 6 },
          ],
        },
        answer: { words: ["ДИДАКТИКА", "ДЕСКРИПТОР", "АЛТЫНСАРИН", "ТЕОРИЯ"] },
        explanation: "Дидактика, дескриптор, Алтынсарин, теория — оқыту теориясының түйінді ұғымдары мен тұлғалары.", points: 4,
      },
    ],
  },
  {
    ...common, id: A_IDS.timed, course_id: C.psychology, lecture_id: L.childAge, author_id: TEACHER_ID,
    title: "Жылдам тест: кіші мектеп жасы", activity_type: "timed_quiz", difficulty: "medium", xp_reward: 70, time_limit_seconds: 120,
    description: "Кіші мектеп оқушысының психологиялық ерекшеліктері бойынша уақытпен шектелген тест.",
    instructions: "Тестті орындауға 2 минут беріледі. Уақыт аяқталғанда жауаптар автоматты түрде жіберіледі.",
    questions: [
      { type: "single_choice", prompt: "Кіші мектеп жасы шамамен қай аралықты қамтиды?", payload: { options: ["3–6 жас", "7–10 жас", "11–14 жас", "15–17 жас"] }, answer: { correct: 1 }, explanation: "Кіші мектеп жасы — шамамен 7–10 жас.", points: 1 },
      { type: "single_choice", prompt: "Кіші мектеп оқушысында қандай ес түрі басым?", payload: { options: ["Сөздік-логикалық", "Көрнекі-бейнелі", "Абстрактілі", "Кәсіби"] }, answer: { correct: 1 }, explanation: "Бұл жаста көрнекі-бейнелі ес басым.", points: 1 },
      { type: "single_choice", prompt: "Сабақта іс-әрекетті ауыстырып отыру неге қажет?", payload: { options: ["Бағдарламаны тез өту үшін", "Ерікті зейін әлі толық қалыптаспағандықтан", "Оқушыларды жазалау үшін", "Тексеру жұмысын азайту үшін"] }, answer: { correct: 1 }, explanation: "Кіші оқушы 10–15 минуттан артық шоғырлана алмауы мүмкін.", points: 1 },
      { type: "single_choice", prompt: "Баланың мектепке бейімделуі қиын болғанда мұғалім ең алдымен ...", payload: { options: ["ата-анамен және психологпен бірлесіп жұмыс істейді", "баланы сынып алдында сынайды", "баланы елемейді", "бағасын төмендетеді"] }, answer: { correct: 0 }, explanation: "Бейімделу қиындықтарын командамен шешу тиімді.", points: 1 },
      { type: "multi_choice", prompt: "Бейімделу қиындығының белгілерін таңдаңыз.", payload: { options: ["Жиі шаршау", "Сабаққа барғысы келмеу", "Тұйықталу", "Жоғары оқу мотивациясы"] }, answer: { correct: [0, 1, 2] }, explanation: "Жоғары мотивация — бейімделудің жағымды белгісі.", points: 2 },
    ],
  },
  {
    ...common, id: A_IDS.builder, course_id: C.methods, lecture_id: L.lessonPlanning, author_id: TEACHER2_ID,
    title: "Сабақ құрастырушы: 2-сынып, «Көбейту»", activity_type: "lesson_builder", difficulty: "hard", xp_reward: 80,
    description: "Сабақтың әр кезеңіне ең сәйкес іс-әрекетті таңдап, толық сабақ құрастырыңыз.",
    instructions: "Әр кезеңге карточкалардан бір әрекетті таңдаңыз. Кейбір карточкалар артық — олар сабақ мақсатына сәйкес келмейді.",
    questions: [
      {
        type: "lesson_builder", prompt: "Тақырып: «Көбейтудің мағынасы». Сабақ мақсаты: оқушылар бірдей қосылғыштарды қосуды көбейтумен алмастырады.",
        payload: {
          stages: ["Ынталандыру", "Білімді өзектендіру", "Жаңа білім", "Практикалық жұмыс (саралау)", "Бағалау", "Рефлексия"],
          options: [
            "«Асық ойыны»: үш баладан неше асық бар? — проблемалық сұрақ",
            "Ауызша есеп: 2+2+2, 5+5+5 өрнектерін қосу",
            "Асықтарды топтарға бөліп, қосуды көбейтуге айналдыруды бірге көрсету",
            "Жұппен: деңгейлік карточкалар (А — сурет бойынша, В — өрнек, С — мәтінді есеп)",
            "Дескриптор бойынша өзара бағалау: «Екі жұлдыз, бір тілек»",
            "«Бүгін мен ... үйрендім, ... қиын болды» сөйлемін аяқтау",
          ],
          distractors: ["Оқулықтағы ережені 5 рет көшіріп жазу", "Сыныпқа тек тақтадан бақылау жұмысын беру"],
        },
        answer: {}, explanation: "Әр кезеңдегі әрекет сабақ мақсатына қызмет етеді, ал ережені көшіру мен тек бақылау жұмысы мақсатқа жетуге көмектеспейді.", points: 6,
      },
    ],
  },
  {
    ...common, id: A_IDS.scenario, course_id: C.parents, lecture_id: L.parentCommunication, author_id: TEACHER_ID,
    title: "Жағдаяттық сынақ: наразы ата-ана", activity_type: "scenario", difficulty: "medium", xp_reward: 70,
    description: "Нақты жағдаяттарда ең кәсіби жауапты таңдаңыз. Әр нұсқаға түсініктеме беріледі.",
    instructions: "Жағдаятты мұқият оқып, мұғалім ретінде ең орынды әрекетті таңдаңыз.",
    questions: [
      {
        type: "scenario_choice", prompt: "Ата-ана мессенджерде түнгі сағат 22:00-де ашулы хабарлама жазды: «Неге балама 2 қойдыңыз?! Ертең директорға барамын!» Сіздің әрекетіңіз?",
        payload: {
          options: [
            "Дереу ұзақ хабарлама жазып, бағаның дұрыстығын дәлелдеймін.",
            "Таңертең сыпайы жауап жазып, алаңдауын мойындаймын және жұмысты бірге қарау үшін кездесуге шақырамын.",
            "Хабарламаны мүлдем елемеймін.",
            "Ата-анаға директорға бара берсін деп жазамын.",
          ],
          feedback: [
            "Түнгі ұзақ дау эмоцияны күшейтеді, мессенджерде күрделі мәселені шешу қиын.",
            "Жұмыс уақытында сыпайы жауап, эмпатия және жеке кездесу — ең кәсіби тәсіл.",
            "Елемеу ата-ананың сенімін жоғалтады және шиеленісті арттырады.",
            "Бұл жауап қақтығысты ушықтырады және әдепке жатпайды.",
          ],
        },
        answer: { correct: 1 }, explanation: "", points: 2,
      },
      {
        type: "scenario_choice", prompt: "Ата-ана жиналыста басқа оқушының мінез-құлқы туралы барлығының алдында сұрады. Сіздің жауабыңыз?",
        payload: {
          options: [
            "Сол оқушының барлық қылықтарын айтып беремін.",
            "Басқа баланың жеке мәселелерін көпшілік алдында талқыламайтынымды түсіндіріп, жеке әңгімеге шақырамын.",
            "Сұрақты естімеген болып қаламын.",
            "Сол оқушының ата-анасын жиналыста сынаймын.",
          ],
          feedback: [
            "Құпиялылықты бұзу — кәсіби этикаға қайшы.",
            "Дұрыс: құпиялылықты сақтап, мәселені жеке талқылау керек.",
            "Сұрақты елемеу — ата-ананың алаңдаушылығын арттырады.",
            "Жария сынау — қақтығысқа әкеледі.",
          ],
        },
        answer: { correct: 1 }, explanation: "", points: 2,
      },
    ],
  },
  {
    ...common, id: A_IDS.reflection, course_id: C.pedagogy, lecture_id: L.teacherProfession, author_id: TEACHER_ID, pass_threshold: 0.5,
    title: "Рефлексия: мен қандай мұғалім боламын?", activity_type: "reflection", difficulty: "easy", xp_reward: 50,
    description: "Өз кәсіби құзыреттеріңізді талдап, даму жоспарын жазыңыз.",
    instructions: "Төмендегі сұрақтарға сүйеніп, кемінде 80 сөзден тұратын рефлексивті мәтін жазыңыз. Жауап көлемі мен негізгі аспектілерді қамтуы автоматты түрде тексеріледі, оқытушы қосымша пікір қалдыра алады.",
    questions: [
      {
        type: "reflection", prompt: "Бастауыш сынып мұғалімі ретінде өзіңіздің күшті жақтарыңыз бен дамытуды қажет ететін құзыреттеріңізді сипаттаңыз. Алдағы жарты жылға арналған нақты даму қадамдарын жазыңыз.",
        payload: { min_words: 80, guiding: ["Қандай құзыреттеріңізге сенімдісіз?", "Қандай жағдаяттар сізге қиын?", "Қандай нақты қадамдар жасайсыз?"] },
        answer: { keywords: ["құзырет", "коммуникация", "әдіс", "жоспар", "даму", "оқушы"] }, explanation: "Жақсы рефлексия күшті жақтарды, қиындықтарды және нақты даму қадамдарын қамтиды.", points: 4,
      },
    ],
  },
  {
    ...common, id: A_IDS.inclusive, course_id: C.inclusive, lecture_id: L.inclusiveBasics, author_id: TEACHER_ID,
    title: "Инклюзивті сынып: стратегия таңдау", activity_type: "quiz", difficulty: "medium", xp_reward: 60,
    description: "Ерекше білім беру қажеттіліктері бар оқушыларға қолдау стратегияларын таңдау.",
    instructions: "Әр жағдаятқа ең тиімді стратегияны таңдаңыз.",
    questions: [
      { type: "single_choice", prompt: "Нұсқаулықты есте сақтауы қиын оқушыға қандай қолдау тиімді?", payload: { options: ["Нұсқаулықты тез, бір рет айту", "Қадамдарды нөмірлеп, тақтаға визуалды жазу", "Тапсырманы бермеу", "Сынып алдында ескерту жасау"] }, answer: { correct: 1 }, explanation: "Құрылымдалған визуалды нұсқаулық жұмыс жадына түсетін жүктемені азайтады.", points: 1 },
      { type: "single_choice", prompt: "Зейін тапшылығы бар оқушы үшін қандай орын тиімдірек?", payload: { options: ["Терезенің жанындағы соңғы парта", "Мұғалімге жақын, алаңдататын заттардан алыс орын", "Есіктің жанындағы орын", "Сыныптан тыс бөлек орын"] }, answer: { correct: 1 }, explanation: "Алаңдататын факторлардың аз болуы зейінді шоғырландыруға көмектеседі.", points: 1 },
      { type: "multi_choice", prompt: "Инклюзивті сыныпта мұғалім кімдермен бірлесе жұмыс істейді?", payload: { options: ["Психолог", "Логопед", "Ата-ана", "Тьютор", "Мектеп асханасының жеткізушісі"] }, answer: { correct: [0, 1, 2, 3] }, explanation: "Инклюзия — командалық жұмыс.", points: 2 },
    ],
  },
  {
    ...common, id: A_IDS.heritage, course_id: C.upbringing, lecture_id: L.upbringingMethods, author_id: TEACHER_ID,
    title: "Ұлттық ойын және педагогикалық мақсат", activity_type: "matching", difficulty: "easy", xp_reward: 50,
    description: "Қазақтың ұлттық ойындарын олар дамытатын дағдылармен сәйкестендіріңіз.",
    instructions: "Әр ойынға оның сабақта шеше алатын педагогикалық міндетін таңдаңыз.",
    questions: [
      {
        type: "matching", prompt: "Ойын мен педагогикалық мақсатты сәйкестендіріңіз.",
        payload: {
          left: ["Асық ату", "Ақсүйек", "Орамал тастамақ", "Бес тас", "Тоғызқұмалақ"],
          right: ["Санау, ептілік және көздің мөлшерлеуі", "Ұжымдық жұмыс, ережені сақтау, әділдік", "Сергіту сәті, зейін мен жылдамдық", "Қол моторикасы және шоғырлану", "Логикалық ойлау және стратегия"],
        },
        answer: {}, explanation: "Ұлттық ойындар педагогикалық мақсатпен байланысқанда ғана тиімді оқыту құралына айналады.", points: 5,
      },
    ],
  },  {
    ...common, id: A_IDS.arqan, course_id: C.pedagogy, lecture_id: L.pedagogySubject, author_id: TEACHER_ID,
    title: "Арқан тартыс: педагогика ұғымдары", activity_type: "quiz", difficulty: "easy", xp_reward: 70,
    description: "Командалық ойын: әр дұрыс жауап арқанды сіздің жаққа тартады, қате жауап — қарсыласқа.",
    instructions: "Әр сұраққа 25 секунд беріледі. Дұрыс жауап берсеңіз, команда арқанды өз жағына тартады. Сұрақтардың көбіне дұрыс жауап беріп, жеңіске жетіңіз!",
    questions: [
      { type: "single_choice", prompt: "Оқытудың теориясы қалай аталады?", payload: { game: "arqan", options: ["Дидактика", "Этика", "Логика", "Эстетика"] }, answer: { correct: 0 }, explanation: "Дидактика — оқыту теориясы.", points: 1 },
      { type: "single_choice", prompt: "Кіші мектеп жасындағы жетекші іс-әрекет:", payload: { game: "arqan", options: ["Ойын", "Еңбек", "Оқу іс-әрекеті", "Спорт"] }, answer: { correct: 2 }, explanation: "7–10 жаста жетекші іс-әрекет — оқу.", points: 1 },
      { type: "single_choice", prompt: "«Ұстаздық еткен жалықпас...» деп жазған кім?", payload: { game: "arqan", options: ["Абай", "Ы. Алтынсарин", "М. Әуезов", "Ш. Уәлиханов"] }, answer: { correct: 0 }, explanation: "Бұл — Абайдың сөзі.", points: 1 },
      { type: "single_choice", prompt: "Сабақтың соңғы кезеңі көбіне қалай аталады?", payload: { game: "arqan", options: ["Ынталандыру", "Рефлексия", "Өзектендіру", "Сергіту"] }, answer: { correct: 1 }, explanation: "Сабақ рефлексиямен аяқталады.", points: 1 },
      { type: "single_choice", prompt: "Оқушының жетістігін нақты мадақтау — бұл ...", payload: { game: "arqan", options: ["Жазалау әдісі", "Ынталандыру әдісі", "Бақылау әдісі", "Түсіндіру әдісі"] }, answer: { correct: 1 }, explanation: "Мадақтау — ынталандыру әдісі.", points: 1 },
      { type: "single_choice", prompt: "Критерийдің орындалғанын көрсететін нақты әрекет:", payload: { game: "arqan", options: ["Дескриптор", "Конспект", "Кесте", "Тест"] }, answer: { correct: 0 }, explanation: "Дескриптор — нақты бақыланатын әрекет.", points: 1 },
      { type: "single_choice", prompt: "Қазақ даласында алғашқы мектептер ашқан ағартушы:", payload: { game: "arqan", options: ["Ы. Алтынсарин", "Қ. Сәтбаев", "Ж. Аймауытов", "С. Сейфуллин"] }, answer: { correct: 0 }, explanation: "Ыбырай Алтынсарин — қазақ ағартушысы.", points: 1 },
      { type: "single_choice", prompt: "Оқушылардың қажеттілігіне сай тапсырманы бейімдеу:", payload: { game: "arqan", options: ["Саралау", "Тексеру", "Қайталау", "Жаттау"] }, answer: { correct: 0 }, explanation: "Бұл — саралау.", points: 1 },
    ],
  },
  {
    ...common, id: A_IDS.asyq, course_id: C.didactics, lecture_id: L.didacticPrinciples, author_id: TEACHER2_ID,
    title: "Асық ату: дидактика сұрақтары", activity_type: "quiz", difficulty: "medium", xp_reward: 70,
    description: "Дұрыс жауап берген сайын сақаңыз асықты сызықтан ұшырады. Барлық асықты ұтып алыңыз!",
    instructions: "Әр сұраққа 25 секунд. Дұрыс жауап — асық сіздікі. Үш рет қателессеңіз, өміріңіз таусылады, бірақ ойын соңына дейін жалғасады.",
    questions: [
      { type: "single_choice", prompt: "Ұғымды заттар мен суреттер арқылы беру — қай принцип?", payload: { game: "asyq", options: ["Көрнекілік", "Беріктік", "Ғылымилық", "Жүйелілік"] }, answer: { correct: 0 }, explanation: "Көрнекілік принципі.", points: 1 },
      { type: "single_choice", prompt: "«Ұлы дидактика» еңбегінің авторы:", payload: { game: "asyq", options: ["Я.А. Коменский", "К.Д. Ушинский", "Ж.Ж. Руссо", "Л.С. Выготский"] }, answer: { correct: 0 }, explanation: "Ян Амос Коменский.", points: 1 },
      { type: "single_choice", prompt: "Білімді қайталау және қолдану арқылы бекіту — қай принцип?", payload: { game: "asyq", options: ["Беріктік", "Түсініктілік", "Саналылық", "Көрнекілік"] }, answer: { correct: 0 }, explanation: "Беріктік принципі.", points: 1 },
      { type: "single_choice", prompt: "Асықты санау арқылы көбейтуді түсіндіру — қай пәнде тиімді?", payload: { game: "asyq", options: ["Математика", "Музыка", "Дене шынықтыру", "Ағылшын тілі"] }, answer: { correct: 0 }, explanation: "Математика: асықтарды бірдей топтарға бөлу.", points: 1 },
      { type: "single_choice", prompt: "Асықтың «алшы» жағы түссе, рефлексияда не айтылады?", payload: { game: "asyq", options: ["Бүгін не үйрендім", "Үй тапсырмасы", "Баға", "Сабақ кестесі"] }, answer: { correct: 0 }, explanation: "«Асық иіру» рефлексиясы: алшы — не үйрендім.", points: 1 },
      { type: "single_choice", prompt: "Жаңа білімді бұрынғымен байланыстыру — қай принцип?", payload: { game: "asyq", options: ["Жүйелілік пен бірізділік", "Ғылымилық", "Көрнекілік", "Беріктік"] }, answer: { correct: 0 }, explanation: "Жүйелілік пен бірізділік.", points: 1 },
    ],
  },
  {
    ...common, id: A_IDS.memory, course_id: C.pedagogy, lecture_id: L.teacherProfession, author_id: TEACHER_ID,
    title: "Жұп тап: педагогикалық терминдер", activity_type: "matching", difficulty: "easy", xp_reward: 60,
    description: "Есте сақтау ойыны: оюлы карталарды аударып, термин мен оның анықтамасын жұптаңыз.",
    instructions: "Екі картаны аударыңыз. Термин мен анықтама сәйкес келсе, жұп ашық қалады. Аз қателесіп, барлық жұпты табыңыз!",
    questions: [
      { type: "matching", prompt: "Термин мен анықтаманың жұбын табыңыз.", payload: { mode: "memory", left: ["Дидактика", "Рефлексия", "Саралау", "Эмпатия", "Дескриптор", "Мадақтау"], right: ["Оқыту теориясы", "Өз іс-әрекетін талдау", "Тапсырманы бейімдеу", "Басқаның сезімін түсіну", "Нақты бақыланатын әрекет", "Жақсы әрекетті қолдау"] }, answer: {}, explanation: "Әр терминнің мағынасын лекциялардан қайталаңыз.", points: 6 },
    ],
  },
  {
    ...common, id: A_IDS.sort, course_id: C.didactics, lecture_id: L.assessment, author_id: TEACHER2_ID,
    title: "Топтарға сұрыпта: бағалау түрлері", activity_type: "matching", difficulty: "medium", xp_reward: 60,
    description: "Әр мысалды тиісті себетке салыңыз: қалыптастырушы немесе жиынтық бағалау.",
    instructions: "Карточканы басып таңдаңыз, содан кейін дұрыс себетті басыңыз.",
    questions: [
      { type: "matching", prompt: "Бағалау тәсілдерін түрлеріне қарай сұрыптаңыз.", payload: { mode: "categories", left: ["«Бағдаршам» карточкалары", "Тоқсан соңындағы жазба жұмыс", "«Екі жұлдыз, бір тілек»", "Бөлім бойынша жиынтық тест", "Шығу парақшасы", "Тоқсандық баға қою"], right: ["Қалыптастырушы бағалау", "Жиынтық бағалау", "Қалыптастырушы бағалау", "Жиынтық бағалау", "Қалыптастырушы бағалау", "Жиынтық бағалау"] }, answer: {}, explanation: "Қалыптастырушы бағалау — оқу барысындағы кері байланыс; жиынтық — кезең соңындағы нәтиже.", points: 6 },
    ],
  },
  {
    ...common, id: A_IDS.word, course_id: C.upbringing, lecture_id: L.upbringingMethods, author_id: TEACHER_ID,
    title: "Сөз құрастыр: педагогика сөздігі", activity_type: "puzzle", difficulty: "easy", xp_reward: 50,
    description: "Анықтаманы оқып, асық-әріптерден дұрыс терминді құрастырыңыз.",
    instructions: "Әріптерді ретімен басыңыз. Артық әріптер де бар — абай болыңыз!",
    questions: [
      { type: "fill_blank", prompt: "Сөзді құрастырыңыз", payload: { mode: "word", text: "Оқушыны жақсы әрекеті үшін қолдау, ынталандыру." }, answer: { blanks: [["МАДАҚТАУ"]] }, explanation: "Мадақтау — ынталандыру әдісі.", points: 1 },
      { type: "fill_blank", prompt: "Сөзді құрастырыңыз", payload: { mode: "word", text: "Сабақ соңында оқушының өз жұмысын саналы талдауы." }, answer: { blanks: [["РЕФЛЕКСИЯ"]] }, explanation: "Рефлексия.", points: 1 },
      { type: "fill_blank", prompt: "Сөзді құрастырыңыз", payload: { mode: "word", text: "Адамгершілік қасиеттерді мақсатты қалыптастыру үдерісі." }, answer: { blanks: [["ТӘРБИЕ"]] }, explanation: "Тәрбие.", points: 1 },
      { type: "fill_blank", prompt: "Сөзді құрастырыңыз", payload: { mode: "word", text: "Қазақ балаларының ептілік пен санауды дамытатын көне ойын құралы." }, answer: { blanks: [["АСЫҚ"]] }, explanation: "Асық ату — ұлттық ойын.", points: 1 },
    ],
  },
  {
    ...common, id: A_IDS.altybakan, course_id: C.psychology, lecture_id: L.childAge, author_id: TEACHER_ID,
    title: "Алтыбақан: оқыту мен тәрбие", activity_type: "quiz", difficulty: "easy", xp_reward: 70,
    description: "Анимациялы ұлттық ойын: әр дұрыс жауап алтыбақанды биікке көтереді.",
    instructions: "Әр сұраққа 25 секунд беріледі. Дұрыс жауап берген сайын алтыбақан биіктей түседі, қате жауап оны баяулатады. Алтыбақанды ең биікке жеткізіңіз!",
    questions: [
      { type: "single_choice", prompt: "Оқушының оқуға деген ішкі қызығушылығын арттыру — бұл ...", payload: { game: "altybakan", options: ["Жаттау", "Ішкі мотивация", "Сыртқы бақылау", "Жазалау"] }, answer: { correct: 1 }, explanation: "Ішкі мотивация — оқудың өзіне деген қызығушылық.", points: 1 },
      { type: "single_choice", prompt: "Л.С. Выготскийдің «жақын даму аймағы» нені білдіреді?", payload: { game: "altybakan", options: ["Баланың физикалық өсуі", "Сыныптағы орын", "Үй тапсырмасының көлемі", "Бала ересектің көмегімен орындай алатын деңгей"] }, answer: { correct: 3 }, explanation: "Жақын даму аймағы — көмекпен қол жеткізілетін деңгей.", points: 1 },
      { type: "single_choice", prompt: "Сабақта топтық жұмысты ұйымдастырудың басты мақсаты:", payload: { game: "altybakan", options: ["Ынтымақтастық пен бірлесіп оқу", "Мұғалімнің демалуы", "Бағаны көбейту", "Уақытты созу"] }, answer: { correct: 0 }, explanation: "Топтық жұмыс ынтымақтастыққа үйретеді.", points: 1 },
      { type: "single_choice", prompt: "Ұлттық ойындарды сабақта қолданудың тәрбиелік мәні:", payload: { game: "altybakan", options: ["Сабақ уақытын толтыру", "Оқушыларды жарыстыру ғана", "Ұлттық құндылықтарды сіңіру", "Тек көңіл көтеру"] }, answer: { correct: 2 }, explanation: "Ұлттық ойын — ұлттық құндылықтарды тәрбиелеу құралы.", points: 1 },
      { type: "single_choice", prompt: "«Алтыбақан» ойыны ауыл жастарының қандай қасиетін дамытқан?", payload: { game: "altybakan", options: ["Жалғыз ойнауды", "Бәсекелестікті ғана", "Қарым-қатынас пен өнерге баулу", "Тек күш-қуатты"] }, answer: { correct: 2 }, explanation: "Алтыбақан — ән, өлең, жастардың тілдесу алаңы.", points: 1 },
      { type: "single_choice", prompt: "Оқушының жауабына берілетін нақты әрі жылы кері байланыс:", payload: { game: "altybakan", options: ["Сындарлы кері байланыс", "Сөгіс", "Үнсіздік", "Тек баға қою"] }, answer: { correct: 0 }, explanation: "Сындарлы кері байланыс оқушыны дамытады.", points: 1 },
      { type: "single_choice", prompt: "Сабақ басында оқушыларды жұмысқа жұмылдыру кезеңі:", payload: { game: "altybakan", options: ["Рефлексия", "Үй тапсырмасы", "Қорытынды", "Ұйымдастыру кезеңі"] }, answer: { correct: 3 }, explanation: "Сабақ ұйымдастыру кезеңінен басталады.", points: 1 },
      { type: "single_choice", prompt: "Бастауыш сынып оқушысының назары көбіне қандай болады?", payload: { game: "altybakan", options: ["Мүлде болмайды", "Тұрақсыз, еріксіз зейін басым", "Әрқашан тұрақты", "Тек ерікті"] }, answer: { correct: 1 }, explanation: "Кіші мектеп жасында еріксіз зейін басым.", points: 1 },
    ],
  },
  {
    ...common, id: A_IDS.aksuiek, course_id: C.upbringing, lecture_id: L.upbringingMethods, author_id: TEACHER2_ID,
    title: "Ақсүйек: түнгі іздеу", activity_type: "quiz", difficulty: "medium", xp_reward: 70,
    description: "Анимациялы ұлттық ойын: дұрыс жауаптар шамның жарығын жасырын ақсүйекке жақындатады.",
    instructions: "Әр сұраққа 25 секунд беріледі. Дұрыс жауап шамды ақсүйекке жақындатады, қате жауап жолдан адастырады. Сұрақтардың көбіне дұрыс жауап беріп, ақсүйекті табыңыз!",
    questions: [
      { type: "single_choice", prompt: "Сабақтың мақсатын оқушыға түсінікті тілде жеткізу — бұл ...", payload: { game: "aksuiek", options: ["Сергіту сәті", "Оқу мақсатын айқындау", "Үй тапсырмасы", "Бағалау"] }, answer: { correct: 1 }, explanation: "Оқу мақсаты оқушыға түсінікті болуы керек.", points: 1 },
      { type: "single_choice", prompt: "Ы. Алтынсарин балаларға арнап жазған кітабы:", payload: { game: "aksuiek", options: ["«Абай жолы»", "«Қан мен тер»", "«Көшпенділер»", "«Қазақ хрестоматиясы»"] }, answer: { correct: 3 }, explanation: "«Қазақ хрестоматиясы» — Ыбырайдың оқу кітабы.", points: 1 },
      { type: "single_choice", prompt: "Оқушының жеке ерекшелігін ескеріп оқыту принципі:", payload: { game: "aksuiek", options: ["Жеке тұлғалық тәсіл", "Бірыңғай талап", "Жаппай оқыту", "Тек тест"] }, answer: { correct: 0 }, explanation: "Жеке тұлғалық тәсіл.", points: 1 },
      { type: "single_choice", prompt: "«Ақсүйек» ойыны балаларда қандай қасиетті дамытады?", payload: { game: "aksuiek", options: ["Жалқаулықты", "Үнсіз отыруды", "Зейін, ептілік, командалық рух", "Тек жүгіруді"] }, answer: { correct: 2 }, explanation: "Ақсүйек — түнгі іздеу ойыны: зейін мен ұйымшылдық.", points: 1 },
      { type: "single_choice", prompt: "Ата-анамен тиімді байланыс орнатудың алғышарты:", payload: { game: "aksuiek", options: ["Шағым айту", "Кездеспеу", "Сенім мен құрмет", "Тек ескерту"] }, answer: { correct: 2 }, explanation: "Сенім мен құрмет — серіктестіктің негізі.", points: 1 },
      { type: "single_choice", prompt: "Инклюзивті білім берудің негізгі идеясы:", payload: { game: "aksuiek", options: ["Әр баланың сапалы білім алуға тең құқығы", "Балаларды бөліп оқыту", "Тек дарындыларды оқыту", "Бағдарламаны қысқарту"] }, answer: { correct: 0 }, explanation: "Инклюзия — барлығына тең мүмкіндік.", points: 1 },
      { type: "single_choice", prompt: "Оқушы өз жұмысын критерий бойынша бағалауы:", payload: { game: "aksuiek", options: ["Сыртқы бағалау", "Жиынтық бағалау", "Емтихан", "Өзін-өзі бағалау"] }, answer: { correct: 3 }, explanation: "Өзін-өзі бағалау.", points: 1 },
      { type: "single_choice", prompt: "Тәрбие әдісі ретінде «жеке үлгі» нені білдіреді?", payload: { game: "aksuiek", options: ["Ескерту", "Ересектің өнегелі мінез-құлқы", "Жазалау", "Бұйрық беру"] }, answer: { correct: 1 }, explanation: "Ұстаздың жеке үлгісі — ең әсерлі тәрбие әдісі.", points: 1 },
    ],
  },
  {
    ...common, id: A_IDS.arqanStats, course_id: null, lecture_id: null, author_id: TEACHER_ID,
    title: "Арқан тартыс: корреляция және тәуелділіктерді модельдеу", activity_type: "quiz", difficulty: "medium", xp_reward: 70,
    description: "13.1 Пирсонның сызықтық корреляция коэффициенті. 13.2 Рангтік корреляция, реттік мәліметтер арасындағы байланыс. 13.3 Тәуелділіктерді модельдеу негіздері.",
    instructions: "Әр сұраққа 25 секунд беріледі. Дұрыс жауап берсеңіз, команда арқанды өз жағына тартады. Сұрақтардың көбіне дұрыс жауап беріп, жеңіске жетіңіз!",
    questions: [
      { type: "single_choice", prompt: "Пирсонның сызықтық корреляция коэффициенті (r) қандай аралықта болады?", payload: { game: "arqan", options: ["0-ден 1-ге дейін", "–1-ден +1-ге дейін", "0-ден 100-ге дейін", "–∞-тен +∞-ке дейін"] }, answer: { correct: 1 }, explanation: "r әрқашан –1 мен +1 аралығында болады: –1 — толық кері, +1 — толық тура сызықтық байланыс, 0 — сызықтық байланыс жоқ.", points: 1 },
      { type: "single_choice", prompt: "Екі айнымалы арасында r = –0,85 шықты. Бұл нені білдіреді?", payload: { game: "arqan", options: ["Әлсіз оң байланыс", "Байланыс мүлде жоқ", "Күшті кері (теріс) сызықтық байланыс", "Бір айнымалы екіншісінің себебі екені дәлелденді"] }, answer: { correct: 2 }, explanation: "|r| = 0,85 — күшті байланыс, ал минус таңбасы бір айнымалы өскенде екіншісі кемитінін көрсетеді. Корреляция себеп-салдарды дәлелдемейді.", points: 1 },
      { type: "single_choice", prompt: "Реттік (рангтік) мәліметтер арасындағы байланысты бағалау үшін қай көрсеткіш қолданылады?", payload: { game: "arqan", options: ["Орташа арифметикалық", "Дисперсия", "Вариация коэффициенті", "Спирменнің рангтік корреляция коэффициенті"] }, answer: { correct: 3 }, explanation: "Реттік шкаладағы мәліметтер үшін Спирменнің (немесе Кендаллдың) рангтік корреляция коэффициенті қолданылады.", points: 1 },
      { type: "single_choice", prompt: "Спирмен формуласындағы ρ = 1 – 6Σd² / (n(n² – 1)) d нені білдіреді?", payload: { game: "arqan", options: ["Әр объектінің екі айнымалы бойынша рангтерінің айырмасы", "Стандартты ауытқу", "Іріктеме көлемі", "Айнымалылардың орташа мәні"] }, answer: { correct: 0 }, explanation: "d — бір объектінің екі белгі бойынша алған рангтерінің айырмасы, n — объектілер саны.", points: 1 },
      { type: "single_choice", prompt: "Сызықтық регрессия теңдеуіндегі y = a + bx b коэффициенті нені көрсетеді?", payload: { game: "arqan", options: ["x = 0 болғандағы y мәнін", "x бір бірлікке өзгергенде y-тің орташа өзгерісін", "Байланыстың тығыздығын (r)", "Модельдің қателігін"] }, answer: { correct: 1 }, explanation: "b — регрессия коэффициенті (түзудің көлбеуі): x бір бірлікке артқанда y орта есеппен b-ға өзгереді; a — бос мүше.", points: 1 },
    ],
  },
];
