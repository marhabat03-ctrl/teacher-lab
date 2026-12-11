import type { SceneSpec } from "../lib/procedural/panorama";

/**
 * Локациялар тізімі. Жаңа орын қосу үшін осы массивке бір нысан қосыңыз
 * және оның панорамасын /public/panoramas/ ішіне салыңыз (README.md қараңыз).
 */
export type LocationId = "home" | "burabay" | "okzhetpes" | "zhumbaktas" | "zhekebatyr" | "abylai";

export interface TourLocation {
  id: LocationId;
  name: string;
  short: string; // мәзірдегі қысқа сипаттама
  description: string; // локация туралы анықтама
  poem: string; // поэмамен байланысы
  /** Мұғалім поэмадан үзінді қоса алады; бос болса көрсетілмейді. */
  excerpt?: string;
  /** Файл жолдары public/ папкасына қатысты. Файл жоқ болса, демо иллюстрация мен синтезделген дыбыс қолданылады. */
  media: { panorama: string; thumbnail: string; audio: string };
  /** Нақты фото жоқ кездегі демонстрациялық иллюстрацияның параметрлері. */
  demo: SceneSpec;
  /** Синтезделген фондық дыбыстың түрі (аудиофайл жоқ болса). */
  ambience: { wind: number; water: number; birds: number };
}

const media = (id: LocationId) => ({
  panorama: `panoramas/${id}.jpg`,
  thumbnail: `thumbnails/${id}.jpg`,
  audio: `audio/${id}.mp3`,
});

const daySky = { zenith: "#1f5fa8", mid: "#5d9bd5", horizon: "#cfe4f2" };

export const HOME: TourLocation = {
  id: "home",
  name: "Көкшетау",
  short: "Басты көрініс",
  description:
    "Көкшетау қыраты — Солтүстік Қазақстандағы таулы-орманды өңір. Мұнда қарағайлы ормандар, көгілдір көлдер мен жартасты таулар бір-бірімен ұштасып жатыр.",
  poem: "Сәкен Сейфуллин «Көкшетау» поэмасында осы өңірдің табиғатын, оның көлдері мен тауларын және олармен байланысты халық аңыздарын жырлайды.",
  media: media("home"),
  ambience: { wind: 0.5, water: 0.25, birds: 0.6 },
  demo: {
    seed: 11,
    sky: daySky,
    sun: { u: 0.32, e: 38, color: "#fff6dc", size: 1 },
    clouds: 16,
    ranges: [
      { base: 1.2, amp: 2.5, seed: 1, top: "#8fb0c8", bottom: "#b5cddd" },
      { base: 0.8, amp: 4.5, seed: 2, top: "#4e6f72", bottom: "#7b9a98", peaks: [{ u: 0.52, h: 9, w: 0.06, jag: 0.5 }], forest: 0.35, rock: 0.35 },
      { base: 0.2, amp: 2.4, seed: 3, top: "#203f2c", bottom: "#2f5a3c", forest: 0.95 },
    ],
    water: { from: 0.27, to: 0.78, nearE: 34, deep: "#11405a", shallow: "#5fa7c4" },
    ground: { top: "#4d6b37", bottom: "#2f4424", flowers: 0.6 },
    nearForest: { density: 0.75, height: [12, 30], color: "#1b3524" },
  },
};

export const LOCATIONS: TourLocation[] = [
  {
    id: "burabay",
    name: "Бурабай",
    short: "Көгілдір көл мен қарағайлы жағалау",
    description:
      "Бурабай — Көкшетау қыратындағы әйгілі көл, Бурабай мемлекеттік ұлттық табиғи паркінің орталығы. Табиғатының сұлулығы үшін өңірді «Қазақстанның Швейцариясы» деп атайды.",
    poem: "Поэмада көлдің айнадай тұнық суы мен оны қоршаған қарағайлы таулар суреттеледі. Саяхат кезінде осы бейнелерді көзбен көріп, ақынның сөзімен салыстырыңыз.",
    media: media("burabay"),
    ambience: { wind: 0.35, water: 0.8, birds: 0.7 },
    demo: {
      seed: 21,
      sky: { zenith: "#2763a6", mid: "#79acd8", horizon: "#e6eef0", glow: "#ffe2b8" },
      sun: { u: 0.62, e: 16, color: "#fff0cf", size: 1.2 },
      clouds: 20,
      ranges: [
        { base: 1.4, amp: 3, seed: 4, top: "#93b3c9", bottom: "#bed3df" },
        { base: 0.8, amp: 5.5, seed: 5, top: "#58706f", bottom: "#7d9590", peaks: [{ u: 0.42, h: 7, w: 0.035, jag: 0.8 }], forest: 0.45, rock: 0.4 },
        { base: 0.3, amp: 3, seed: 6, top: "#1f3d2b", bottom: "#2d5739", forest: 1 },
      ],
      water: { from: 0.12, to: 0.88, nearE: 48, deep: "#0f3d58", shallow: "#6db3cf" },
      ground: { top: "#7d7a5e", bottom: "#3c4a2b" },
      nearForest: { density: 0.85, height: [14, 34], color: "#1b3524" },
    },
  },
  {
    id: "okzhetpes",
    name: "Оқжетпес",
    short: "Көл жағасындағы жартасты шың",
    description:
      "Оқжетпес — Бурабай көлінің жағасында тік көтерілген жартасты тау. Оның қызғылт-сұр граниттен қаланған шыңы алыстан көзге түседі.",
    poem: "Аңыз бойынша, шыңның басына ешкімнің садағының оғы жетпеген, сондықтан ол «Оқжетпес» аталған. Ақын бұл аңызды поэмасында өз сөзімен баяндайды.",
    media: media("okzhetpes"),
    ambience: { wind: 0.7, water: 0.55, birds: 0.35 },
    demo: {
      seed: 31,
      sky: daySky,
      sun: { u: 0.22, e: 34, color: "#fff6dc", size: 1 },
      clouds: 14,
      ranges: [
        { base: 1.4, amp: 2.5, seed: 7, top: "#97b5c9", bottom: "#c0d4df" },
        { base: 0.8, amp: 4, seed: 8, top: "#57726c", bottom: "#7d968d", forest: 0.5 },
        {
          base: 0.4, amp: 3.5, seed: 9, top: "#a08f84", bottom: "#3f5a40",
          peaks: [{ u: 0.5, h: 21, w: 0.032, jag: 1 }, { u: 0.47, h: 9, w: 0.02, jag: 1 }, { u: 0.55, h: 7, w: 0.025, jag: 1 }],
          rock: 1, forest: 0.4,
        },
      ],
      water: { from: 0.3, to: 0.72, nearE: 28, deep: "#123f57", shallow: "#5aa2bf" },
      ground: { top: "#6f6a55", bottom: "#38452b" },
      nearForest: { density: 0.8, height: [12, 30], color: "#1c3725" },
    },
  },
  {
    id: "zhumbaktas",
    name: "Жұмбақтас",
    short: "Көл ортасындағы жұмбақ тас",
    description:
      "Жұмбақтас — Бурабай көлінің суынан көтерілген жартас. Оған әр қырынан қарағанда әртүрлі бейне көрінеді, сондықтан ол «жұмбақ тас» аталған.",
    poem: "Поэмада Жұмбақтас пен Оқжетпес аңыздары бір-бірімен байланысты. Тасқа әр жақтан қарап, сіз қандай бейне көргеніңізді ойлаңыз.",
    media: media("zhumbaktas"),
    ambience: { wind: 0.3, water: 0.9, birds: 0.45 },
    demo: {
      seed: 41,
      sky: { zenith: "#2a64a3", mid: "#6ea6d2", horizon: "#dbe9f1" },
      sun: { u: 0.78, e: 28, color: "#fff4d8", size: 1 },
      clouds: 18,
      ranges: [
        { base: 1.3, amp: 2.8, seed: 10, top: "#91b1c6", bottom: "#bccfdc" },
        { base: 0.6, amp: 4, seed: 11, top: "#4f6b68", bottom: "#76908a", peaks: [{ u: 0.3, h: 8, w: 0.03, jag: 0.9 }], forest: 0.5, rock: 0.4 },
        { base: 0.2, amp: 2, seed: 12, top: "#213f2d", bottom: "#2e563a", forest: 0.9 },
      ],
      water: { from: 0.18, to: 0.84, nearE: 44, deep: "#0e3a55", shallow: "#66adc9" },
      ground: { top: "#77735a", bottom: "#3a4a2c" },
      nearForest: { density: 0.8, height: [12, 30], color: "#1b3524" },
      props: [{ kind: "sphinx", u: 0.5, size: 9 }],
    },
  },
  {
    id: "zhekebatyr",
    name: "Жеке батыр",
    short: "Жалғыз тұрған биік тау",
    description:
      "Жеке батыр — Бурабай өңіріндегі таулардың бірі. Оның атауы жалғыз өзі жауға қарсы шыққан батыр туралы аңызбен байланыстырылады.",
    poem: "Поэмадағы ерлік пен елге деген сүйіспеншілік туралы ойларды осы тау бейнесімен байланыстырып көріңіз. Неліктен ақын табиғатты батырлықпен қатар суреттейді?",
    media: media("zhekebatyr"),
    ambience: { wind: 0.85, water: 0, birds: 0.6 },
    demo: {
      seed: 51,
      sky: { zenith: "#1d5aa0", mid: "#5d9ad2", horizon: "#d6e7f1" },
      sun: { u: 0.8, e: 30, color: "#fff7e0", size: 1 },
      clouds: 22,
      ranges: [
        { base: 1.2, amp: 2.4, seed: 13, top: "#93b2c7", bottom: "#bfd2de" },
        { base: 0.6, amp: 4, seed: 14, top: "#506d63", bottom: "#78918a", forest: 0.5 },
        {
          base: 0.4, amp: 2.5, seed: 15, top: "#6b6a5e", bottom: "#2c4a33",
          peaks: [{ u: 0.5, h: 15, w: 0.09, jag: 0.6 }], forest: 0.8, rock: 0.5,
        },
      ],
      ground: { top: "#5b7a3b", bottom: "#33492a", flowers: 1 },
      nearForest: { density: 0.6, height: [10, 26], gap: [0.38, 0.62], color: "#1b3524" },
    },
  },
  {
    id: "abylai",
    name: "Абылай алаңы",
    short: "Қарағай ортасындағы тарихи алаң",
    description:
      "Абылай алаңы — Бурабай орманының ішіндегі ашық алаң. Аңыз бойынша Абылай хан осында әскерімен аялдаған; алаңдағы үлкен жалпақ тас «Абылай тағы» деп аталады.",
    poem: "Поэмада Абылай хан заманы мен ел тарихы туралы аңыздар бар. Алаңда тұрып, тарих пен табиғаттың байланысы туралы ойланыңыз.",
    media: media("abylai"),
    ambience: { wind: 0.45, water: 0, birds: 0.9 },
    demo: {
      seed: 61,
      sky: { zenith: "#2f538a", mid: "#86a5c8", horizon: "#f3d3a0", glow: "#ffbf7a" },
      sun: { u: 0.44, e: 9, color: "#ffd9a0", size: 1.4 },
      clouds: 12,
      ranges: [
        { base: 1, amp: 2, seed: 16, top: "#8c9fb4", bottom: "#c8c4bd" },
        { base: 0.4, amp: 3, seed: 17, top: "#2b4532", bottom: "#3b5a40", forest: 0.9 },
      ],
      ground: { top: "#7c8a46", bottom: "#3f5228", flowers: 1.2 },
      nearForest: { density: 0.95, height: [14, 38], gap: [0.4, 0.6], color: "#1a3322" },
      props: [{ kind: "stone", u: 0.5, e: -24, size: 120 }],
    },
  },
];

export const ALL_LOCATIONS: TourLocation[] = [HOME, ...LOCATIONS];
export const locationById = (id: LocationId): TourLocation => ALL_LOCATIONS.find((l) => l.id === id) ?? HOME;
