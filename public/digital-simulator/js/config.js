/* ==========================================================================
 * Қорқыт Ата Цифрлық Университеті — виртуалды тур баптаулары
 *
 * Әр локация (scene) — университеттің бір суреті. Сурет сол сурет түсірілген
 * нүктеден жуық бөлме «қорабына» проекцияланады (2.5D / camera projection),
 * сондықтан сурет ішінде жүріп, жан-жаққа бұрылғанда тереңдік сезіледі.
 *
 *  image  — images/ папкасындағы файл
 *  fov    — суреттің тік көру бұрышы (градус)
 *  vp     — суреттегі негізгі «жоғалу нүктесі» [u, v] (0..1, сол-жоғарғы бұрыштан):
 *           бөлменің тереңдік осі суретте осы нүктеге қарай кетеді
 *  room   — бөлменің жуық өлшемі, метр [ені, биіктігі, тереңдігі]
 *  cam    — сурет түсірілген нүкте [x, y, z] (бөлме ортасы — 0, еден — y=0)
 *  walk   — жүруге рұқсат етілген аймақ [солға/оңға, алға, артқа] (метр)
 *  spots  — нысандар: id (мазмұны content.js-те) және суреттегі орны uv
 *  portals— басқа локацияға өту: to (локация id), uv, label
 *
 * Hotspot орнын дәлдеу: симуляторда Alt + шерту → экранға uv шығады.
 * ========================================================================== */
window.KA = window.KA || {};

KA.config = {
  video: "transition.mp4",       // кіріспе видео (міндетті емес)
  firstScene: "facade",

  /* «Қазіргі кез» режимі — суретке CSS сүзгі қолдану арқылы имитация */
  beforeCssFilter: "grayscale(0.8) sepia(0.35) brightness(0.7) contrast(0.88) saturate(0.75)",

  move: { walk: 2.0, run: 4.0, turn: 1.8, radius: 0.32, bobAmp: 0.03, bobFreq: 1.85 },

  scenes: [
    {
      id: "facade", name: "Бас кіреберіс", floor: "Сыртқы аумақ", icon: "🏛",
      image: "facade.jpg", fov: 56, vp: [0.52, 0.64],
      before: { fov: 69, vp: [0.5, 0.66] }, // нақты ДО фотосы: images/before/facade.jpg
      room: [34, 24, 30], cam: [0, 1.65, 11], walk: [4, 9, 1],
      spots: [
        { id: "facade.sign", uv: [0.27, 0.47] },
        { id: "facade.logo", uv: [0.52, 0.46] },
        { id: "facade.light", uv: [0.61, 0.63] },
      ],
      portals: [{ to: "corridor", uv: [0.52, 0.74], label: "Ішке кіру" }],
    },
    {
      id: "corridor", name: "Кіреберіс дәлізі", floor: "1-қабат", icon: "🚪",
      image: "corridor.jpg", fov: 74, vp: [0.68, 0.44],
      before: { fov: 98, vp: [0.62, 0.47] }, // нақты ДО фотосы: images/before/corridor.jpg
      room: [5, 3.3, 22], cam: [-0.3, 1.6, 9.5], walk: [1.2, 9, 0.5],
      spots: [
        { id: "corridor.logo", uv: [0.24, 0.40] },
        { id: "corridor.office", uv: [0.06, 0.42] },
        { id: "corridor.led", uv: [0.85, 0.85] },
      ],
      portals: [
        { to: "lobby", uv: [0.48, 0.47], label: "Холлға (Face ID)" },
        { to: "facade", uv: [0.18, 0.72], label: "Сыртқа" },
      ],
    },
    {
      id: "lobby", name: "Цифрлық холл", floor: "1-қабат", icon: "🛂",
      image: "lobby.jpg", fov: 58, vp: [0.45, 0.45],
      before: { fov: 82, vp: [0.48, 0.47] }, // нақты ДО фотосы: images/before/lobby.jpg
      room: [22, 5.2, 24], cam: [0, 1.65, 10], walk: [4, 8, 1],
      spots: [
        { id: "lobby.dome", uv: [0.40, 0.10] },
        { id: "lobby.screen", uv: [0.21, 0.37] },
        { id: "lobby.turnstile", uv: [0.55, 0.60] },
        { id: "lobby.holo", uv: [0.76, 0.38] },
        { id: "lobby.kiosk", uv: [0.89, 0.55] },
      ],
      portals: [
        { to: "wardrobe", uv: [0.41, 0.42], label: "Тура — Smart гардероб" },
        { to: "library", uv: [0.12, 0.40], label: "Сол жақта — Көшірме орталығы" },
        { to: "corridor", uv: [0.245, 0.83], label: "Кіреберіс дәлізіне" },
      ],
    },
    {
      id: "wardrobe", name: "Smart гардероб", floor: "1-қабат", icon: "🧥",
      image: "wardrobe.jpg", fov: 58, vp: [0.5, 0.47],
      before: { fov: 96, vp: [0.45, 0.47] }, // нақты ДО фотосы: images/before/wardrobe.jpg
      room: [16, 4.4, 14], cam: [0, 1.65, 5.5], walk: [3, 6, 0.5],
      spots: [
        { id: "wardrobe.kiosk", uv: [0.075, 0.60] },
        { id: "wardrobe.rfid", uv: [0.37, 0.42] },
        { id: "wardrobe.eco", uv: [0.92, 0.44] },
        { id: "wardrobe.green", uv: [0.03, 0.30] },
      ],
      portals: [
        { to: "wc", uv: [0.80, 0.64], label: "Оң жақта — Дәретхана" },
        { to: "lobby", uv: [0.22, 0.90], label: "Холлға" },
      ],
    },
    {
      id: "wc", name: "Санитарлық бөлме", floor: "1-қабат", icon: "🚻",
      image: "wc.jpg", fov: 74, vp: [0.38, 0.49],
      before: { fov: 94, vp: [0.38, 0.50] }, // нақты ДО фотосы: images/before/wc.jpg
      room: [5, 3, 6], cam: [-0.3, 1.6, 2.3], walk: [1.0, 2.5, 0.3],
      spots: [
        { id: "wc.mirror", uv: [0.84, 0.37] },
        { id: "wc.faucet", uv: [0.74, 0.56] },
        { id: "wc.blinds", uv: [0.33, 0.33] },
      ],
      portals: [{ to: "wardrobe", uv: [0.30, 0.68], label: "Гардеробқа" }],
    },
    {
      id: "library", name: "Көшірме орталығы", floor: "1-қабат", icon: "🖨",
      image: "library.jpg", fov: 74, vp: [0.14, 0.50],
      before: { fov: 70, vp: [0.05, 0.44] }, // нақты ДО фотосы: images/before/library.jpg
      room: [6, 3.3, 14], cam: [0.6, 1.6, 5], walk: [1.2, 5, 0.5],
      spots: [
        { id: "library.sign", uv: [0.83, 0.405] },
        { id: "library.door", uv: [0.41, 0.52] },
        { id: "library.awards", uv: [0.80, 0.19] },
      ],
      portals: [
        { to: "stairs", uv: [0.045, 0.43], label: "Дәлізбен оңға — баспалдақ" },
        { to: "lobby", uv: [0.18, 0.72], label: "Холлға" },
      ],
    },
    {
      id: "stairs", name: "Смарт баспалдақ", floor: "1–3-қабат", icon: "🪜",
      image: "stairs.jpg", fov: 76, vp: [0.55, 0.47],
      before: { fov: 70, vp: [0.52, 0.42] }, // нақты ДО фотосы: images/before/stairs.jpg
      room: [5, 7, 9], cam: [-0.4, 1.6, 3.4], walk: [1.0, 3, 0.4],
      spots: [
        { id: "stairs.brand", uv: [0.18, 0.27] },
        { id: "stairs.sign", uv: [0.125, 0.612] },
        { id: "stairs.map", uv: [0.92, 0.24] },
        { id: "stairs.access", uv: [0.96, 0.42] },
        { id: "stairs.tactile", uv: [0.16, 0.89] },
      ],
      portals: [
        { to: "floor", uv: [0.62, 0.50], label: "Жоғары — Оқу қабатының дәлізі" },
        { to: "auditorium", uv: [0.62, 0.36], label: "Цифрлық аудитория 301" },
        { to: "library", uv: [0.42, 0.72], label: "Төмен — Көшірме орталығы" },
      ],
    },
    {
      id: "floor", name: "Оқу қабатының дәлізі", floor: "2-қабат", icon: "🏫",
      image: "floor.jpg", fov: 70, vp: [0.50, 0.49],
      before: { fov: 70, vp: [0.60, 0.43] }, // нақты ДО фотосы: images/before/floor.jpg
      room: [3.4, 3.2, 26], cam: [0, 1.6, 11], walk: [0.8, 10, 0.5],
      spots: [
        { id: "floor.door", uv: [0.04, 0.36] },
        { id: "floor.screen", uv: [0.30, 0.40] },
        { id: "floor.climate", uv: [0.52, 0.33] },
        { id: "floor.green", uv: [0.65, 0.42] },
        { id: "floor.path", uv: [0.50, 0.66] },
      ],
      portals: [
        { to: "meeting", uv: [0.72, 0.52], label: "Оқу аудиториясы" },
        { to: "stairs", uv: [0.18, 0.68], label: "Баспалдаққа" },
      ],
    },
    {
      id: "meeting", name: "Оқу аудиториясы", floor: "2-қабат", icon: "🎓",
      image: "meeting.jpg", fov: 56, vp: [0.45, 0.43],
      before: { fov: 62, vp: [0.44, 0.47] }, // нақты ДО фотосы: images/before/meeting.jpg
      room: [16, 3.5, 14], cam: [0, 1.6, 5.5], walk: [3, 6, 0.5],
      spots: [
        { id: "meeting.honor", uv: [0.20, 0.42] },
        { id: "meeting.display", uv: [0.91, 0.50] },
        { id: "meeting.motto", uv: [0.69, 0.40] },
        { id: "meeting.blinds", uv: [0.57, 0.31] },
      ],
      portals: [{ to: "floor", uv: [0.25, 0.82], label: "Дәлізге" }],
    },
    {
      /* Толық 3D модель (сурет емес): болашақтың цифрлық аудиториясы */
      id: "auditorium", name: "Цифрлық аудитория 301", floor: "3-қабат", icon: "🖥", type: "model",
      start: { x: 0, y: 1.62, z: 5.6, yaw: 0, pitch: -0.04 },
      spots: [
        { id: "aud.wall", pos: [-5.85, 2.15, -2.2], view: [-3.4, 1.62, 0.6] },
        { id: "aud.board", pos: [0, 2.05, -7.85], view: [0, 1.62, -3.9] },
        { id: "aud.desks", pos: [-1.7, 0.95, 0.2], view: [-0.05, 1.62, 2.4] },
        { id: "aud.nav", pos: [5.85, 1.75, -3.6], view: [3.4, 1.62, -2.4] },
        { id: "aud.brain", pos: [-5.35, 1.3, 3.2], view: [-3.3, 1.55, 4.6] },
      ],
      portals: [{ to: "stairs", pos: [0, 1.4, 7.9], label: "Баспалдаққа" }],
    },
  ],

  /* 3D модель аудиториясының өлшемі (world.js) */
  room: { width: 12, depth: 16, height: 3.6 },
};
