# «ҚОРҚЫТ АТА УНИВЕРСИТЕТІ — БҮГІНГІ КҮННЕН БОЛАШАҚҚА»

**Жанры:** қысқаметражды көркем-деректі фильм (AI-гибрид)
**Ұзақтығы:** ≈ 4 мин 45 сек
**Формат:** 16:9, 4K (3840×2160), 24 fps
**Кейіпкерлер:** екі студент қыз, **А** және **Б** (аттарыңызды өзіңіз қойыңыз)
**Негізгі идея:** екі құрбы күнделікті сабаққа келеді де, бір кеңістіктен екіншісіне өткен сайын университеттің бүгінгі келбеті 2040–2060 жылдардағы цифрлық, бірақ шынайы жүзеге асатын болашағына айналып отырады. Біз фантастика емес, **ертеңгі күннің нақты университетін** көрсетеміз.

Бастапқы «ДО» суреттері: `do-photos/01…09`. Кеңістіктердің реті университеттің шынайы навигациясымен сәйкес.

---

## 0. Өндіріс алдындағы маңызды ескертпелер

### 0.1. Жүзді, дауысты және табиғи қимылды сақтаудың ең сенімді жолы (режиссер кеңесі)

Бүгінгі AI-видео құралдары бет-әлпетті 100% сақтай алмайды, ал дауысты мүлде «білмейді». Сондықтан фильмді **гибрид әдіспен** түсіруді ұсынамын:

1. **ДО кадрларын өздеріңіз нақты түсіресіздер** — телефонмен (4K, 24/30 fps), университеттің дәл осы 9 нүктесінде. Сонда беттеріңіз, қимылдарыңыз, киімдеріңіз және **өз дауыстарыңыз** 100% шынайы болады.
2. **ПОСЛЕ кадрлары** — сол видеоның өзін AI арқылы өзгерту (video-to-video): кеңістік цифрлық нұсқаға ауысады, ал сіздер өзгеріссіз қаласыздар. Бұл үшін Runway (Aleph / Gen-4 References), Kling (Elements / video-to-video), Luma (Modify Video), Google Veo (ingredients-to-video) сияқты құралдар қолайлы.
3. Егер кейбір кадрды толық AI-мен жасау керек болса — екеуіңіздің фотоларыңызды **reference / character image** ретінде жүктеңіз (төмендегі «Кейіпкер паспорты» мәтінімен бірге) және әр кадрда сол референстерді қайталап беріңіз.
4. **Дауыс:** диалогты тыныш бөлмеде петличка-микрофонға (немесе телефонға, 20 см қашықтықта) жазыңыз. AI-кадрларда ерін қозғалысын өз жазбаларыңызбен синхрондаңыз (Kling Lip Sync, Hedra, HeyGen сияқты lip-sync құралдары — **дыбыс файлы ретінде өз жазбаңызды** беріңіз, дауыс клондамаңыз).
5. Бірақ көп кадрда кейіпкерлер камераға арқасымен немесе бүйірінен жүреді — мұндай кадрлардағы диалогты **закадровый** (voice-over) етіп беру қимылды табиғи етеді және lip-sync қатесін болдырмайды. Сценарийде бұл **(ЗК)** белгісімен көрсетілген.

### 0.2. Этика
* Құрбыңыздың өз бет-әлпеті мен дауысын пайдалануға **келісімі** болуы керек.
* `03-hall.jpg` суретінде бөгде адамдар бар — ПОСЛЕ кадрларында олардың орнына бет-әлпеті анық емес жалпы студенттер (extras) қойыңыз немесе бұлдыратыңыз.
* Жеке фотоларыңыз жобаның `public/` папкасына салынбады (ол сайтта ашық тұрады).

### 0.3. Кейіпкер паспорты (әр промптқа қосылатын мәтін)

Әр AI-промптта `[GIRL_A]` және `[GIRL_B]` деген жерге төмендегі мәтінді қойыңыз және фотоны reference ретінде тіркеңіз.

| | **А** (1-фото: қысқа шаш) | **Б** (2-фото: ұзын шаш) |
|---|---|---|
| Сыртқы келбеті | қою қоңыр, иекке дейінгі түзу каре, ортадан қақ бөлінген; көзге айқын стрелка, ұзын кірпік | ұзын қою шаш, артқа жиналған (half-up), табиғи макияж, кішкене інжу сырғалар |
| Киімі (барлық кадрда бірдей) | қара пиджак-жилет (жеңсіз), ақ блузка — қоңыр-бежевый ромб өрнекті, мойнында жұмсақ бант | ашық сұр-бежевый твид пиджак, тік жаға, матамен қапталған түймелер; қара шалбар; қызыл маникюр |
| Мінезі | қызығушы, көп сұрайды, әзілқой | байсалды, түсіндіріп береді, армандағыш |
| Аксессуар | иықта кішкене қара сөмке | қолында ноутбук / папка |

```
[GIRL_A] = young Kazakh woman around 20, straight dark-brown chin-length bob with a center part,
sharp winged eyeliner, long lashes, soft mauve lips; black tailored sleeveless vest over a white
silky blouse with a small brown-and-beige diamond print and a soft pussy-bow collar; small black
shoulder bag. Keep the face EXACTLY as in reference image A, no beautification, no changes.

[GIRL_B] = young Kazakh woman in her early 20s, long dark hair pulled back in a sleek half-up style,
natural makeup, small pearl stud earrings, light grey-beige textured tweed jacket with a band
collar and fabric-covered buttons, black trousers, red manicure, carries a slim laptop.
Keep the face EXACTLY as in reference image B, no beautification, no changes.
```

### 0.4. Барлық промптқа ортақ стиль-блок

```
[STYLE] = photorealistic cinematic short film, shot on ARRI Alexa 35, 35mm anamorphic lens,
natural soft daylight + practical lights, shallow depth of field, subtle film grain, realistic
skin texture, natural human motion and micro-expressions, no robotic movement, consistent
characters, 4K, 24fps, color grade: warm neutral for "present", clean cool-teal with warm
gold accents for "future". Architecture, doors, windows, walls and room layout must match
the reference photo exactly. Realistic near-future technology (2040s), NOT sci-fi, no spaceships,
no floating cities. Subtle Kazakh national ornament (oyu-ornek) integrated into modern design.
```

**Негативті промпт (барлығына):**
```
distorted face, changed face, extra fingers, warped hands, plastic skin, cartoon, CGI look,
sci-fi spaceship interior, neon cyberpunk, floating text gibberish, wrong architecture,
duplicate people, flickering, morphing body, robotic gait
```

---

## 1. Сахналар бойынша жалпы жоспар

| № | Сахна | Кеңістік / фото | Уақыты | Ұзақтығы | ДО → ПОСЛЕ ауысу эффекті |
|---|---|---|---|---|---|
| 1 | Кіріспе | 01-facade | 0:00–0:32 | 32 с | Таң шапағы «уақыт толқыны» болып фасад бойымен жүреді |
| 2 | Университетке кіру | 02-vestibule | 0:32–0:54 | 22 с | Есік ашылғанда жарық жарқылы (light bloom) |
| 3 | Face ID және холл | 03-hall | 0:54–1:26 | 32 с | Face ID сканер сәулесі бүкіл холлды жолақпен «сканерлеп» өзгертеді |
| 4 | Гардероб | 04-wardrobe | 1:26–1:52 | 26 с | RFID толқыны — шеңбер-толқын ілгіштерден тарайды |
| 5 | Дәретхана | 05-wc | 1:52–2:14 | 22 с | Су тамшысы — тамшыдан тараған толқын кеңістікті ауыстырады |
| 6 | Көшірме орталығы | 06-copycenter | 2:14–2:40 | 26 с | Камера алдынан ұшып өткен парақ (wipe) |
| 7 | Дәліз және баспалдақ | 03-hall (сол жақ дәліз) + 07-stairs | 2:40–3:10 | 30 с | Баспалдақ бойымен жоғары жүгірген LED жарық толқыны |
| 8 | Оқу қабатының дәлізі | 08-floor-corridor | 3:10–3:34 | 24 с | Есіктердегі панельдер кезекпен жанады (domino light) |
| 9 | Дәрісхана | 09-classroom | 3:34–4:18 | 44 с | Ою-өрнек қабырғалар бойымен «өсіп», кеңістікті ауыстырады |
| 10 | Қорытынды | 01-facade (болашақ), әуеден | 4:18–4:45 | 27 с | Камера жоғары көтеріліп, бүкіл кампусты көрсетеді; титрлар |

**Жалпы:** ≈ 4:45. Диалог көлемі: А ≈ 50%, Б ≈ 50%.

---

## 2. Толық сценарий: кадрлар, диалог, камера, промпттар

> Белгілер: **(ЗК)** — закадровый дауыс; **(синх)** — кадрда ерін қозғалысымен; **ДО** — қазіргі көрініс; **ПОСЛЕ** — болашақ.
> «AI-промпт» бағанындағы код (P1.1, P1.2…) — кестенің астындағы толық промпт.

### САХНА 1. КІРІСПЕ — университет алдында (0:00–0:32)

**Музыка:** тыныш эмбиент, алыстан қобыздың ұзақ созылған бір ноты (Қорқыт ата лейтмотиві). Құстар, жапырақ сыбдыры, алыстағы көше.

| Уақыты | Орын | Кадр сипаттамасы | Диалог | Камера қозғалысы | AI-промпт |
|---|---|---|---|---|---|
| 0:00–0:05 | Фасад, ДО | Қара экраннан ашылу. Күзгі таң. Ағаш жапырақтары арасынан университеттің ескі бес қабатты ғимараты көрінеді. Титр: «Қызылорда. Бүгін.» | — | Жапырақтар арасынан баяу dolly-in, төмен бұрыштан | P1.1 |
| 0:05–0:13 | Фасад алдындағы асфальт, ДО | А мен Б кадрға екі жақтан кіріп, кездеседі, құшақтасады. Б ноутбукты қолтығына қысады. | **А** (синх): Сәлем! Кешіктім бе? **Б** (синх): Жоқ, дәл уақытында. Бірақ тағы кезекте тұрамыз ғой… | Steadicam, орта план, кейіпкерлердің айналасымен жартылай шеңбер | P1.2 |
| 0:13–0:20 | Фасад, ДО | Екеуі маңдайшаға қарап тұр. А басын көтеріп, ескі терезелерге қарайды. | **А** (синх): Білесің бе, бұл ғимарат біздің әжелерімізді де оқытқан. **Б** (синх): Ал біздің балаларымызды қалай оқытады екен? Елестетіп көрші… | Over-the-shoulder (Б-ның иығынан), сосын фасадқа tilt-up | P1.3 |
| 0:20–0:32 | Фасад, ДО → ПОСЛЕ | **Ауысу:** таң шапағының жарығы фасадтың сол жағынан оңға қарай толқын болып жүреді; ол өткен жерде фасад болашақ нұсқасына айналады: жаңартылған вентфасад, ақылды LED маңдайша, ою-өрнекті жарық жолағы, жасыл фитоқабырға, күн панельдері бар шатыр. Ғимараттың пішіні, терезе саны, есік орны өзгермейді. Титр: «Қызылорда. 2050.» | **А** (ЗК, таңғала): …Мына мұндай ма? | Wide plan, тұрақты штатив (locked-off) — ауысу анық көрінуі үшін; соңында баяу push-in | P1.4 |

**P1.1**
```
[STYLE] Early autumn morning in Kyzylorda. Slow dolly-in through yellow-green tree leaves revealing
the existing five-storey Soviet-era university building with white-beige facade, old wooden
windows, and a grey entrance canopy with blue Kazakh and Russian lettering "Қорқыт Ата атындағы
Қызылорда университеті" and a round logo, dark brown glass entrance pavilion. Match reference
photo 01-facade exactly. Soft golden morning light, light haze, empty asphalt yard. No people.
Duration 5s.
```
**P1.2**
```
[STYLE] Same courtyard in front of the university entrance as reference 01-facade, present day.
[GIRL_A] walks in from the left, [GIRL_B] from the right, they meet in the middle of the asphalt
yard, smile and hug warmly, natural friendly body language, [GIRL_B] tucks a laptop under her arm.
Steadicam medium shot slowly arcing around them. Morning sun backlight on hair. Duration 8s.
```
**P1.3**
```
[STYLE] Over-the-shoulder shot from behind [GIRL_B] looking at [GIRL_A], both standing in front of
the university entrance from reference 01-facade. [GIRL_A] looks up at the old windows with a
thoughtful half-smile, then the camera tilts up along the old facade. Natural talking, relaxed
gestures. Duration 7s.
```
**P1.4** (start frame = 01-facade ДО, end frame = AI-да жасалған фасад ПОСЛЕ)
```
[STYLE] Locked-off wide shot of the university building from reference 01-facade, the two girls
seen from behind, small in frame, looking at the building. A soft wave of warm sunrise light sweeps
across the facade from left to right; wherever it passes, the building transforms into its
realistic 2050 renovation: clean light-stone ventilated facade, the same window grid with modern
energy-efficient frames, entrance canopy becomes a slim illuminated LED sign with the same text and
logo, a thin golden line of Kazakh ornament glowing along the canopy, vertical green living wall
panels between windows, discreet solar panels on the roof edge, glass entrance pavilion modernized
with smart glass. Building shape, number of floors, windows and door position remain identical.
Trees stay. Ends with a slow push-in. Duration 12s.
```

---

### САХНА 2. УНИВЕРСИТЕТКЕ КІРУ — кіреберіс-вестибюль (0:32–0:54)

**Дыбыс:** есіктің сықыры (ДО) → жұмсақ пневматикалық есік үні (ПОСЛЕ). Музыкаға жеңіл электронды пульс қосылады.

| Уақыты | Орын | Кадр сипаттамасы | Диалог | Камера қозғалысы | AI-промпт |
|---|---|---|---|---|---|
| 0:32–0:38 | Кіреберіс есігі, ДО | А ескі қоңыр есікті итеріп ашады, Б артынан кіреді. Ішінде ұзын шыны дәліз, плитка, қабырға жанында орауы ашылмаған TEKPLAST құбырлары жатыр. | **Б** (синх, күліп): Әлі жөндеу аяқталмапты-ау. | Камера ішкі жақта, есікке қарап тұрады; кейіпкерлер камераға қарай кіреді (reverse) | P2.1 |
| 0:38–0:46 | Вестибюль, ДО → ПОСЛЕ | **Ауысу:** А шыны есікті ашқан сәтте сыртынан ақ жарық лап етіп кіреді (light bloom); жарық басылғанда — вестибюль жаңарған: жылтыр ақ плитка, төбеде біртұтас жарық панелі, құбырлар жоқ, оң жақ терезелер — smart glass, сол жақ терезе-кассаның орнында — интеллектуалды қауіпсіздік посты (экран, камера). | **А** (ЗК): Қарашы… бәрі бір сәтте өзгеріп кетті. | Кейіпкерлердің артынан Steadicam, бел биіктігінде | P2.2 |
| 0:46–0:54 | Вестибюль, ПОСЛЕ | Екеуі дәліз бойымен жүреді. Төбедегі жарық олардың қадамымен бірге «ілесіп» жанады. Қабырғадағы жұқа экранда: «Қош келдіңіз! Сабақ 09:00, 301-аудитория». Бұрыштағы шағын камера-сенсор ақырын жасыл жанады. | **Б** (ЗК): Интеллектуалды қауіпсіздік. Камера бөгде затты, түтінді, тіпті біреудің құлап қалғанын бірден байқайды. **А** (ЗК): Ал күзетші? **Б** (ЗК): Күзетші бар, бірақ енді ол бәрін бір экраннан көреді. | Tracking shot алдынан, артқа жүру (lead), сосын сенсорға rack focus | P2.3 |

**P2.1**
```
[STYLE] Interior of the entrance vestibule from reference 02-vestibule, present day: long glass
corridor, white walls, grey glossy ceiling panels, light tile floor, dark brown window frames,
wrapped white plastic pipes labeled TEKPLAST lying along the left wall, an open wooden door in the
middle. Camera faces the entrance door; [GIRL_A] pushes the old brown door open and enters,
[GIRL_B] follows, laughing softly. Natural daylight. Duration 6s.
```
**P2.2**
```
[STYLE] Same vestibule as reference 02-vestibule, same camera axis. Following [GIRL_A] and [GIRL_B]
from behind at waist height. As [GIRL_A] opens the inner glass door, a soft bloom of white daylight
floods the frame; as it fades, the corridor has become its realistic 2045 version: same geometry
and window grid, renovated glossy white tile floor, seamless warm-white LED ceiling, construction
pipes removed, right-side windows are clear smart glass, the old cashier window on the left is now
a sleek security desk with a slim monitor and a small dome camera, thin golden oyu-ornek line along
the wall. Duration 8s.
```
**P2.3**
```
[STYLE] Leading tracking shot moving backwards in front of [GIRL_A] and [GIRL_B] walking through the
renovated vestibule (future version of reference 02-vestibule). Ceiling light segments brighten
softly as they pass. A thin wall display reads in Kazakh "Қош келдіңіз! Сабақ 09:00, 301" in clean
typography. Rack focus to a small ceiling sensor glowing soft green. The girls talk naturally while
walking. Duration 8s.
```

---

### САХНА 3. FACE ID ЖӘНЕ ХОЛЛ (0:54–1:26)

**Дыбыс:** турникеттің металл сылдыры (ДО) → жұмсақ «дзинь» және тыныш сканер үні (ПОСЛЕ). Холлдың эхосы, алыстағы студенттер күлкісі.

| Уақыты | Орын | Кадр сипаттамасы | Диалог | Камера қозғалысы | AI-промпт |
|---|---|---|---|---|---|
| 0:54–1:02 | Холл, ДО | Мәрмәр тәрізді ақ еден, металл қоршаулар, екі турникет, «ПАРАСЫЗ БОЛАШАҚҚА БІРГЕ!» жазуы, оң жақта түрлі түсті өнер қабырғасы. А сөмкесінен студенттік билетін іздейді. | **А** (синх): Тағы билетімді үйде ұмытып кетіппін… **Б** (синх, күліп): Әр күн осы. | Кең план, кіреберіс нүктесінен (фото бұрышы), сосын А-ға баяу zoom | P3.1 |
| 1:02–1:12 | Турникет, ДО → ПОСЛЕ | **Ауысу:** А турникет экранына қарайды. Экраннан көгілдір сканер жолағы шығып, А-ның бетінен өтеді де, **бүкіл холл бойымен жалғасып**, кеңістікті сол жолақпен «сканерлеп» ауыстырады: турникеттер — жұқа шыны Face ID қақпаларына, металл қоршаулар — жарық жолақты төмен бөгеттерге. | (Сканер үні) **Экран жазуы:** «Қош келдіңіз, [А аты]!» **А** (синх, таңданып): Билетсіз-ақ? | Close-up А бетіне (экран жағынан), сосын camera whip-pan холлға | P3.2 |
| 1:12–1:19 | Холл, ПОСЛЕ | Екеуі Face ID қақпасынан өтеді. Холлдың ортасында тік интерактивті ақпарат панелі; Б оған қолын тигізеді — экранда 3D карта: «Тура — гардероб, оң жақта — дәретхана, сол жақта — көшірме орталығы». Холл қабырғалары бұрынғыдай: сағат, жазу, өнер қабырғасы — енді жарықтандырылған. | **Б** (синх): Бет — ең сенімді құпиясөз. Кезек жоқ, билет жоқ. **А** (синх): Ал мынау не? **Б** (синх): Цифрлық навигация. Бірінші курстар енді адаспайды. | Орта план, панель жанында; панельге over-the-shoulder | P3.3 |
| 1:19–1:26 | Холл, ПОСЛЕ | Панель экранында Қорқыт ата қобызының стильденген белгісі және «Бүгін: 3 іс-шара» жазуы. А күліп, тура гардеробқа қарай бағыт көрсетеді. Еденде нәзік жарық жолақ гардеробқа қарай жанады. | **А** (синх): Ендеше бағыт — гардероб! | Crane-up: кейіпкерлер жүріп кетеді, камера жоғарыдан еденге түскен жарық жолды көрсетеді | P3.4 |

**P3.1**
```
[STYLE] Lobby hall from reference 03-hall, present day: white marble-pattern floor tiles, stainless
steel railings and two tripod turnstiles, wall clock and blue slogan "ПАРАСЫЗ БОЛАШАҚҚА БІРГЕ!",
gold-framed mirror, colorful art mural on the right, grey sofas. Replace all real bystanders with
generic background students in soft focus. [GIRL_A] searches her bag for a student card,
[GIRL_B] laughs beside her. Wide shot from the entrance, slow zoom towards [GIRL_A]. Duration 8s.
```
**P3.2**
```
[STYLE] Close-up of [GIRL_A]'s face lit by a small turnstile screen. A thin horizontal cyan scanning
line passes over her face (realistic face recognition, not hologram), screen shows green check and
"Қош келдіңіз!". Whip-pan to the hall: the same scanning line continues across the whole hall,
and behind it the space transforms into its 2045 version: tripod turnstiles become slim glass
speed-gates with face recognition cameras, steel railings become low white barriers with soft LED
edges, same walls, same clock, same slogan, same mural now gently backlit. Architecture identical
to reference 03-hall. Duration 10s.
```
**P3.3**
```
[STYLE] Future version of the lobby hall (reference 03-hall layout). [GIRL_A] and [GIRL_B] pass
through glass face-ID gates. In the center stands a slim vertical interactive information kiosk
with subtle Kazakh ornament frame; [GIRL_B] touches it and a clear 3D floor map appears with Kazakh
labels "Гардероб", "Дәретхана", "Көшірме орталығы". Medium shot, then over-the-shoulder on the screen.
Natural conversation. Duration 7s.
```
**P3.4**
```
[STYLE] Future lobby hall. Kiosk screen shows a stylized kobyz icon and "Бүгін: 3 іс-шара".
[GIRL_A] smiles and points straight ahead; a soft white light path lights up in the floor leading
towards the wardrobe. Crane-up shot as both girls walk away along the light path. Duration 7s.
```

---

### САХНА 4. ГАРДЕРОБ (1:26–1:52)

**Дыбыс:** ілгіштердің сылдыры (ДО) → жұмсақ механикалық жүріс, RFID «бип» (ПОСЛЕ).

| Уақыты | Орын | Кадр сипаттамасы | Диалог | Камера қозғалысы | AI-промпт |
|---|---|---|---|---|---|
| 1:26–1:33 | Гардероб, ДО | Үлкен бөлме, төбеден салбырап тұрған ұзын ағаш ілгіштер (нөмірлері 150, 200, 250, 300…), бірнеше пальто, терезе алдында ағаш орындықтар. Б пальтосын іліп, нөмірін іздейді. | **Б** (синх): Әр қыста осы: нөмірлік жоғалады, пальто ауысып кетеді. | Төменгі бұрыштан, ілгіштер қатарын бойлай баяу slide (slider) | P4.1 |
| 1:33–1:42 | Гардероб, ДО → ПОСЛЕ | **Ауысу:** А ілгішке қолын созғанда, ілгіштен көгілдір шеңбер-толқын (RFID сигнал) тарайды; толқын өткен жерде ағаш ілгіштер — жарықты белгісі бар автоматты конвейерлі ілгіш жүйесіне, қабырға — фитоқабырғаға, орындықтар — заманауи отырғыштарға айналады. Терезелер мен еден орны сол қалпында. | **А** (ЗК): Ал болашақта — RFID. | Close-up қолға → wide, камера артқа шегінеді (pull-back) | P4.2 |
| 1:42–1:52 | Гардероб, ПОСЛЕ | А пальтосын шағын терминалдағы ілгішке іледі, терминал «бип» етеді; конвейер пальтоны ақырын ішке алып кетеді. Б смартфон-браслетін терминалға тигізгенде, оның пальтосы конвейермен алдына келеді. | **А** (синх): Пальтоға кішкентай чип тігіледі. Ілдің — жүйе өзі сақтайды. **Б** (синх): Ал алғың келсе — студенттік картаңды не телефоныңды тигізесің, бар болғаны үш секунд. Кезек те, нөмірлік те жоқ! | Орта план екеуіне, конвейерге tilt-up | P4.3 |

**P4.1**
```
[STYLE] Cloakroom from reference 04-wardrobe, present day: large room with long wooden hanger bars
suspended from the ceiling on black rods, brass hooks with painted numbers (150, 200, 250, 300),
a few coats hanging, grey tile floor, white walls, windows with white blinds, wooden benches, round
ceiling lamps. [GIRL_B] hangs her coat and looks for her number tag. Low-angle slider shot along
the hanger bars. Duration 7s.
```
**P4.2**
```
[STYLE] Close-up of [GIRL_A]'s hand reaching to a hanger; a soft circular cyan ripple (RFID signal
visualization, subtle) spreads from the hand across the room; behind the ripple the cloakroom
becomes its realistic 2045 version: the ceiling hanger bars turn into a clean automated overhead
garment conveyor with small LED number markers, a green living plant wall on the left, modern
upholstered benches with oak finish, small self-service terminals; same windows, same room shape
and floor plan as reference 04-wardrobe. Camera pulls back to wide. Duration 9s.
```
**P4.3**
```
[STYLE] Future automated cloakroom. [GIRL_A] hangs her coat on a hook at a sleek terminal, the
terminal beeps with a green light, the conveyor gently carries the coat away. [GIRL_B] taps her
phone on the terminal and her coat arrives on the conveyor in front of her; she takes it with a
pleased smile. Medium two-shot, tilt-up to the conveyor. Natural movements. Duration 10s.
```

---

### САХНА 5. ДӘРЕТХАНА (1:52–2:14)

**Дыбыс:** тамшылаған кран (ДО) → тыныштық, ауа үні, жұмсақ сенсор сигналы (ПОСЛЕ).

| Уақыты | Орын | Кадр сипаттамасы | Диалог | Камера қозғалысы | AI-промпт |
|---|---|---|---|---|---|
| 1:52–1:58 | Дәретхана, ДО | Бежевый плитка, ашық құбырлар, вертикальді жалюзи, екі раковина. Ескі краннан су тамшылайды. А кранды бұрап жабады. | **А** (синх): Мына кран бір күнде қанша су ысырап етеді екен? | Close-up тамшыға (макро), сосын А-ға rack focus | P5.1 |
| 1:58–2:06 | Дәретхана, ДО → ПОСЛЕ | **Ауысу:** раковинаға түскен тамшыдан шеңбер толқын тарап, бүкіл бөлмені ауыстырады: құбырлар қабырғаға жасырылған, сенсорлы шүмектер, ақылды айна, автоматты жарық, жалюзи — smart glass терезе. Ұлттық өрнекті бордюр сақталған. | **Б** (ЗК): Енді шүмек тек қолыңды тосқанда ғана ашылады. | Жоғарыдан (top-down) тамшыға, сосын бүкіл бөлмеге crane-out | P5.2 |
| 2:06–2:14 | Дәретхана, ПОСЛЕ | А қолын тосады — су ағады, қолын алады — тоқтайды. Айнада кішкене жазу: «Бүгін үнемделді: 1 240 л». Б кіргенде жарық өзі жанады. | **А** (синх): Ал айнадағы сан не? **Б** (синх): Бүгін бүкіл университет үнемдеген су. Экология — ұранда емес, күнделікті әдетте. | Айна арқылы рефлексия кадры, екеуі айнада | P5.3 |

**P5.1**
```
[STYLE] Washroom from reference 05-wc, present day: beige tiled walls with a Kazakh ornament border,
exposed white heating pipes under the window, vertical green-white blinds, two white sinks on dark
grey cabinets, mirror with dark cabinets, ceiling lamp. Macro close-up of a water drop falling from
an old faucet, rack focus to [GIRL_A] who turns the tap off with a sigh. Duration 6s.
```
**P5.2**
```
[STYLE] Top-down shot of a water drop hitting the sink; a circular ripple expands and transforms the
washroom into its realistic 2045 version: pipes hidden in clean wall panels, touchless sensor faucets,
a smart mirror with subtle backlight, motion-activated warm lighting, the window with smart glass
instead of blinds, the same Kazakh ornament border tile kept and refreshed. Same room layout and
window position as reference 05-wc. Crane out to a wide shot. Duration 8s.
```
**P5.3**
```
[STYLE] Mirror reflection shot in the future washroom: [GIRL_A] holds her hands under a touchless
faucet, water flows and stops when she pulls away. Small clean text in the smart mirror corner:
"Бүгін үнемделді: 1 240 л". [GIRL_B] enters and the lights gently brighten. Both talk naturally
in the mirror reflection. Duration 8s.
```

---

### САХНА 6. КӨШІРМЕ ОРТАЛЫҒЫ (2:14–2:40)

> Ескерту: бұрынғы материалдарда бұл кеңістік «Кітапхана» деп қате аталған. Дұрысы — **КӨШІРМЕ ОРТАЛЫҒЫ** (копицентр).

**Дыбыс:** ескі принтердің ызыңы (ДО) → тыныш лазерлік басып шығару, QR «бип» (ПОСЛЕ).

| Уақыты | Орын | Кадр сипаттамасы | Диалог | Камера қозғалысы | AI-промпт |
|---|---|---|---|---|---|
| 2:14–2:20 | Көшірме орталығы, ДО | Холлдың сол жағы. Ақ пластик-шыны қалқа, «КСЕРОКОПИЯ» қағазы, баға парақшасы, ішінде сөрелер. Терезе жабық, адам жоқ. Б флешкасын ұстап тұр. | **Б** (синх): Курстық жұмысты басып шығаруым керек еді… Тағы жабық. | Бүйірден (фото бұрышы), баяу push-in «КСЕРОКОПИЯ» жазуына | P6.1 |
| 2:20–2:27 | Көшірме орталығы, ДО → ПОСЛЕ | **Ауысу:** камера алдынан ақ парақ ұшып өтеді (wipe); парақ өткенде көшірме орталығы жаңарған: сол қалқа пішіні, бірақ жұқа ақ алюминий рамалар, шыныда цифрлық кезек табло, сырт жағында өзіне-өзі қызмет көрсету терминалы, ішінде қазіргі заманғы басып шығару құрылғылары. | **А** (ЗК): Ал болашақта ол ешқашан «жабық» болмайды. | Парақпен бірге whip-pan, сосын тұрақты кадр | P6.2 |
| 2:27–2:40 | Көшірме орталығы, ПОСЛЕ | Б телефонында файлды таңдайды, терминалдағы QR-ды сканерлейді. Таблода: «Кезек: 1. Дайын болады: 40 сек». Принтер құжатты басып шығарады, Б алып, А-ға көрсетеді. Қабырғада: «Kaspi QR / Halyk QR арқылы төлем». | **Б** (синх): Файлды телефоннан жіберемін, QR арқылы төлеймін, электронды кезек өзі шақырады. **А** (синх): Сабақ арасындағы он минутта бәрі дайын. **Б** (синх): Әрі қағазды тек керегінше басамыз — артық шығын жоқ. | Close-up телефон экранына → орта план; құжатты алғанда slow motion | P6.3 |

**P6.1**
```
[STYLE] Copy center booth from reference 06-copycenter, present day: white PVC-and-glass partition
with tall windows, a printed "КСЕРОКОПИЯ" sign with a printer image, a paper price list, shelves
with notebooks inside, marble-pattern floor, closed and empty. [GIRL_B] stands holding a USB stick,
disappointed. Side angle, slow push-in to the sign. Duration 6s.
```
**P6.2**
```
[STYLE] A white sheet of paper flies across the lens as a wipe transition; after it the copy center
(same partition shape and position as reference 06-copycenter) appears in its 2045 version: slim
white aluminum frames, clean glass with an integrated digital queue display, a self-service
print terminal with QR code outside, modern quiet printers inside, warm lighting, small Kazakh
ornament detail on the frame. Whip-pan then locked-off shot. Duration 7s.
```
**P6.3**
```
[STYLE] [GIRL_B] selects a document on her phone and scans a QR code on the terminal; the display
shows "Кезек: 1 · Дайын: 40 сек"; a printer outputs the pages, she picks them up in slow motion and
shows them to [GIRL_A], both smile. A small wall sign "QR арқылы төлем". Close-up on phone screen,
then medium two-shot. Duration 13s.
```

---

### САХНА 7. ДӘЛІЗ ЖӘНЕ БАСПАЛДАҚ (2:40–3:10)

Маршрут: холлдан тура дәлізге → дәліз бойында көшірме орталығы қалады → оңға бұрылып баспалдаққа.

**Дыбыс:** аяқ дыбысының эхосы, баспалдақтағы терезеден құс үні. ПОСЛЕ: әр қадамда жұмсақ «жарық» дыбысы (синтезатор арпеджиосы музыкамен бірге).

| Уақыты | Орын | Кадр сипаттамасы | Диалог | Камера қозғалысы | AI-промпт |
|---|---|---|---|---|---|
| 2:40–2:48 | Бірінші қабат дәлізі, ПОСЛЕ | Екеуі көшірме орталығының жанынан өтіп, дәлізбен жүреді. Қабырғадағы интерактивті бағыттағыш: «→ Баспалдақ · 3-қабат · 301». Бағыттағыш олар жақындағанда жанады. | **А** (синх): Бұрын 301-ді табу үшін үш адамнан сұрайтынмын. **Б** (синх): Енді әр бұрышта бағыттағыш, кесте де осында. | Кейіпкерлердің артынан, оңға бұрылыста camera орап өтеді | P7.1 |
| 2:48–2:56 | Баспалдақ, ДО | Ақ қабырғалар, қызыл-көк түске боялған баспалдақ, қызыл тұтқа, терезеден күн сәулесі. Екеуі көтеріле бастайды. | **Б** (ЗК): Бұл баспалдақты бәрі біледі — қызыл-көк, күн сәулесі… | Төменгі алаңнан жоғары қарай (фото бұрышы), static | P7.2 |
| 2:56–3:04 | Баспалдақ, ДО → ПОСЛЕ | **Ауысу:** А бірінші сатыға аяқ басқанда, сатылардың шетімен LED жарық толқыны жоғары қарай жүгіреді; ол өткен жерде баспалдақ жаңарады: сатылар — сырғымайтын жабын (сол қызыл-көк түс жұмсақ реңкте сақталған), әр сатының шетінде жарық жолақ, тұтқада жарық, қабырғада қабат көрсеткіші «2 → 3», төбеде қозғалыс сенсоры. Терезелер, батарея, баспалдақ пішіні — сол қалпы. | (Тыныш) | Жоғары қарай crane-up, кейіпкерлермен бірге | P7.3 |
| 3:04–3:10 | Баспалдақ, ПОСЛЕ | Екеуі көтеріліп барады. Жарық олардың алдында ғана жанып, артында сөнеді. | **А** (синх): Біз жүргенде ғана жанады ма? **Б** (синх): Иә, сенсор. Түнде де қауіпсіз, электр де үнемделеді. Ал біреу құлап қалса — күзет бірден біледі. | Жоғарғы алаңнан төмен қарай (top shot) | P7.4 |

**P7.1**
```
[STYLE] Ground floor corridor leading from the future lobby (same white marble-pattern floor as
reference 03-hall and 06-copycenter). [GIRL_A] and [GIRL_B] walk past the renovated copy center;
an interactive wall wayfinding panel lights up as they approach, showing "→ Баспалдақ · 3-қабат ·
301" and today's schedule. Camera follows from behind and arcs around the right turn. Duration 8s.
```
**P7.2**
```
[STYLE] Staircase from reference 07-stairs, present day: white painted walls, stairs painted red in
the middle and blue on the sides, red handrail, white radiator under a bright window with blue sky,
light tile landing. [GIRL_A] and [GIRL_B] begin to climb, seen from the lower landing. Static shot,
natural light. Duration 8s.
```
**P7.3**
```
[STYLE] As [GIRL_A] steps on the first stair, a soft LED light wave runs up along the stair edges;
behind it the staircase becomes its realistic 2045 version: same shape, same window and radiator,
steps covered with modern anti-slip surface keeping a refined red-and-blue color scheme, a thin
light line on every step nosing, illuminated handrail, a minimal floor indicator "2 → 3" on the
wall, small motion sensors on the ceiling. Crane-up following the girls. Duration 8s.
```
**P7.4**
```
[STYLE] Top-down shot from the upper landing of the future staircase: lights on the steps turn on
just in front of [GIRL_A] and [GIRL_B] as they climb and fade behind them. They talk naturally,
slightly out of breath and smiling. Duration 6s.
```

---

### САХНА 8. ОҚУ ҚАБАТЫНЫҢ ДӘЛІЗІ (3:10–3:34)

**Дыбыс:** ұзын дәліздің тыныштығы, алыстан дәріс дауысы (ДО). ПОСЛЕ: есік панельдерінің жұмсақ «чиме» үні.

| Уақыты | Орын | Кадр сипаттамасы | Диалог | Камера қозғалысы | AI-промпт |
|---|---|---|---|---|---|
| 3:10–3:16 | Қабат дәлізі, ДО | Ұзын ақ дәліз, жарықшақ плитка, қызыл плинтус, ақ есіктер, соңында терезе. Екеуі баспалдақтан шығады. | **А** (синх): Ал бұл дәліз ешқашан өзгермейтін сияқты. | Фото бұрышымен симметриялы центрлік кадр, баяу dolly-in | P8.1 |
| 3:16–3:23 | Қабат дәлізі, ДО → ПОСЛЕ | **Ауысу:** терезе жақтан бастап, есіктердің жанындағы панельдер кезекпен (домино сияқты) жанады; әр панель жанғанда сол аймақ жаңарады: тегіс еден, біркелкі жарық, қабырғада ою-өрнекті жұқа сызық, есіктер заманауи. Дәліз ұзындығы, есіктердің орны, терезе — сол қалпы. | **Б** (ЗК): …Өзгереді. | Тұрақты симметриялы кадр | P8.2 |
| 3:23–3:34 | Қабат дәлізі, ПОСЛЕ | Екеуі есік жанындағы панельге тоқтайды. Панельде: «301 · Педагогика · 09:00–10:20 · Бос орын: 4 · Ауа сапасы: жақсы». | **А** (синх): Аудиторияның ішінде не болып жатқанын кірмей-ақ білуге болады екен. **Б** (синх): Кесте, бос орын, тіпті ауа сапасы. Сабақ ауысса — телефонға хабар келеді. | Панельге over-the-shoulder, сосын екеуінің беттеріне | P8.3 |

**P8.1**
```
[STYLE] Upper floor corridor from reference 08-floor-corridor, present day: long narrow white
corridor, grey tile floor with some cracked and mismatched beige tiles, brown-red skirting, white
panel doors on both sides, square LED ceiling panels, window at the far end. [GIRL_A] and [GIRL_B]
step in from the stairs. Symmetrical one-point perspective, slow dolly-in. Duration 6s.
```
**P8.2**
```
[STYLE] Locked-off symmetrical shot of the same corridor. Starting from the far window, small door
displays next to each door light up one after another like dominoes; each lit section transforms
into the realistic 2045 version: seamless light-grey floor, even warm ceiling light, a thin golden
Kazakh ornament line along both walls, modern doors with digital room plates. Same corridor length,
door positions and end window as reference 08-floor-corridor. Duration 7s.
```
**P8.3**
```
[STYLE] [GIRL_A] and [GIRL_B] stop at a sleek door display next to room 301 showing in Kazakh:
"301 · Педагогика · 09:00–10:20 · Бос орын: 4 · Ауа сапасы: жақсы". Over-the-shoulder on the
display, then cut to their faces in medium close-up, natural conversation. Duration 11s.
```

---

### САХНА 9. ДӘРІСХАНА (3:34–4:18) — фильмнің шарықтау шегі

**Музыка:** қобыз лейтмотиві оркестрлік және электронды толық нұсқада ашылады.
**Дыбыс:** орындық сықыры (ДО) → голограмма жұмсақ үні, AI-көмекшінің нәзік дауысы.

| Уақыты | Орын | Кадр сипаттамасы | Диалог | Камера қозғалысы | AI-промпт |
|---|---|---|---|---|---|
| 3:34–3:42 | Дәрісхана, ДО | Ұзын үстелдер, қара орындықтар, сол қабырғада «Қазақ зиялылары» портреттері, ортада «ҰЛАҒАТТЫ ТӘРБИЕНІ ҰЛЫҚТАУШЫ» стенді — Хадиша Ермахашқызы Нұғманованың портреті, ақ сөрелер. Екеуі кіріп, орындарына отырады. | **Б** (синх): Міне, біздің аудитория. **А** (синх): Зиялыларымыз бізге қабырғадан қарап отыр… | Есік жақтан кең план (фото бұрышы), баяу dolly-in | P9.1 |
| 3:42–3:52 | Дәрісхана, ДО → ПОСЛЕ | **Ауысу (басты ауысу):** А портрет қабырғасына қолын тигізеді. Сол жерден алтын ою-өрнек сызығы өсіп шығып, қабырғалар, төбе, үстелдер бойымен тарайды — өрнек өткен жерде аудитория жаңарады: портреттер — сол тұлғалар бейнеленген интерактивті сенсорлы панель, орталық стенд — үлкен интерактивті дисплей (сол портрет пен өмірбаян сақталған), үстелдер — кіріктірілген экранды ақылды үстелдер, терезелер — smart glass. | (Музыка ғана) | Close-up қолға → camera 180° orbit бүкіл аудитория бойымен | P9.2 |
| 3:52–4:02 | Дәрісхана, ПОСЛЕ | Зиялылар панеліне А қолын тигізеді — Абай Құнанбайұлының портреті жанданып, өмірбаяны мен цитатасы шығады. Б ноутбугын үстелге қояды, үстел экраны оны таниды. | **А** (синх): Енді олар тек сурет емес — әрқайсысының өмірін, еңбегін осы жерден ашып оқуға болады. **Б** (синх): Мұра цифрлық түрде сақталады. Келешек ұрпақ та көреді. | Орта план панель жанында, сосын Б-ға cut | P9.3 |
| 4:02–4:10 | Дәрісхана, ПОСЛЕ | Үстел ортасында шынайы көлемдік (голографиялық) модель — Қорқыт ата кесенесі баяу айналады. Б-ның экранында жасанды интеллект көмекшісі: «Сіздің өткен апталық тест нәтижеңіз бойынша 3 тақырыпты қайталау ұсынылады». А AR-көзілдірікті киіп көреді. | **Б** (синх): AI-көмекші әрқайсымыздың әлсіз тұсымызды көрсетеді. **А** (синх, AR-көзілдірікпен): Ал мен кесененің ішіне кіріп тұрғандаймын! **Б** (синх): Тарихты оқу емес — көру, сезіну. | Голограмма айналасында баяу orbit; А-ның POV (AR қабаты жеңіл) | P9.4 |
| 4:10–4:18 | Дәрісхана, ПОСЛЕ | Екеуі отырып, бір-біріне қарайды. Терезеден күн сәулесі түсіп тұр. Орталық стендте Х. Нұғманованың портреті өзгеріссіз, тек нәзік жарықтандырылған. | **А** (синх, ақырын): Бірақ бәрібір басты нәрсе — ұстаз бен студент қой. **Б** (синх): Иә. Технология — құрал. Ұлағат — сол күйі. | Екеуіне медленный push-in, екеуінің профилі, артта портрет фокуста емес | P9.5 |

**P9.1**
```
[STYLE] Classroom from reference 09-classroom, present day: two rows of long tables (light oak and
dark brown) with black-grey chairs, square LED ceiling panels, the left wall with a row of portrait
banners "ҚАЗАҚ ЗИЯЛЫЛАРЫ", central memorial stand with golden letters "ҰЛАҒАТТЫ ТӘРБИЕНІ ҰЛЫҚТАУШЫ",
a portrait, a photo collage and a biography board framed by golden Kazakh ornament, white
bookshelves on both sides, two windows on the right. [GIRL_A] and [GIRL_B] enter and sit down.
Wide shot from the door, slow dolly-in. Duration 8s.
```
**P9.2**
```
[STYLE] Close-up of [GIRL_A]'s hand touching the portrait wall; a thin golden Kazakh oyu-ornek line
grows from her fingertips and spreads across walls, ceiling and tables; wherever the ornament
passes the classroom becomes its realistic 2050 version: the portrait banners become a seamless
interactive touch display wall showing the same historical figures, the central memorial stand
becomes a large interactive display keeping the same portrait, title and biography with the golden
ornament frame, tables become smart desks with integrated screens, windows become smart glass,
same room size, same window and shelf positions as reference 09-classroom. Slow 180-degree camera
orbit. Duration 10s.
```
**P9.3**
```
[STYLE] Future classroom. [GIRL_A] touches the interactive portrait wall; the portrait of a 19th
century Kazakh poet comes alive subtly (gentle parallax, not cartoon) with a short biography panel
in Kazakh. [GIRL_B] places her laptop on a smart desk which recognizes it with a soft glow.
Medium shots, natural conversation. Duration 10s.
```
**P9.4**
```
[STYLE] A realistic volumetric light-field 3D model of the Korkyt Ata memorial complex slowly
rotates above the center of the smart desk (subtle, physically plausible, not sci-fi). [GIRL_B]'s
screen shows an AI assistant panel in Kazakh recommending three topics to review. [GIRL_A] puts on
slim AR glasses and looks around in amazement; brief POV with a light AR overlay of the memorial
in the room. Slow orbit around the hologram. Duration 8s.
```
**P9.5**
```
[STYLE] Quiet moment: [GIRL_A] and [GIRL_B] sit side by side in the future classroom, warm sunlight
from the window, they look at each other and talk softly. The central memorial portrait stays in
soft-focus background, gently lit. Slow push-in, profile two-shot. Emotional, natural. Duration 8s.
```

---

### САХНА 10. ҚОРЫТЫНДЫ (4:18–4:45)

**Музыка:** финалдық кульминация, соңында тек қобыз ноты қалып, тынады.

| Уақыты | Орын | Кадр сипаттамасы | Диалог | Камера қозғалысы | AI-промпт |
|---|---|---|---|---|---|
| 4:18–4:27 | Фасад, ПОСЛЕ, кешкі алтын сағат | Екеуі болашақ ғимараттан шығады. Маңдайшадағы LED жазу, ою-өрнекті жарық жолағы жанып тұр. | **А** (синх): Бүгін біз бір күнде болашақты аралап шықтық. **Б** (синх): Ал оны салатын — біз. Біздің ұрпақ. | Steadicam, екеуінің алдынан, артқа жүріп | P10.1 |
| 4:27–4:37 | Фасад → кампус, әуеден | Камера жоғары көтеріледі: ғимараттың шатырындағы күн панельдері, жасыл аула, Қызылорда қаласы, алыста Сырдария. Кадрда ДО және ПОСЛЕ қатар: экран ортасынан бөлініп, сол жақта бүгінгі ғимарат, оң жақта болашақ ғимарат (split screen), сосын толық ПОСЛЕ. | **А** (ЗК): Цифрлық университет — бұл уақыт, сапа және қамқорлық. **Б** (ЗК): Ал оның жүрегі — Қорқыт атадан қалған ұлағат. | Дрон, вертикаль көтеріліп, кейін жайлап айналу | P10.2 |
| 4:37–4:45 | Титрлар | Қара фонда алтын ою-өрнек жиегі. Титр: **«ҚОРҚЫТ АТА УНИВЕРСИТЕТІ — БҮГІНГІ КҮННЕН БОЛАШАҚҚА»**. Төменде: «Сценарий, рөлдерде: [А аты], [Б аты]». | **Екеуі бірге** (ЗК): Болашақ — бүгіннен басталады! | Статикалық, баяу fade-out | — (монтаж бағдарламасында) |

**P10.1**
```
[STYLE] Golden hour evening. [GIRL_A] and [GIRL_B] walk out of the renovated future university
entrance (future version of reference 01-facade): illuminated LED canopy with the university name
and logo, glowing thin gold Kazakh ornament line, living green wall panels, warm interior light
through glass. Steadicam leading shot walking backwards in front of them; they talk and laugh
naturally. Duration 9s.
```
**P10.2**
```
[STYLE] Drone shot rising vertically from the two girls in front of the future university building,
revealing solar panels on the roof, a green landscaped courtyard, the city of Kyzylorda at golden
hour and the Syr Darya river in the distance. Midway, a vertical split-screen divides the frame:
left half shows the present-day building, right half the 2050 renovation, then the right side
expands to full frame. Slow orbit. Duration 10s.
```

---

## 3. Музыка мен дыбыс жоспары

| Уақыты | Музыка | Негізгі дыбыс эффектілері |
|---|---|---|
| 0:00–0:20 | Эмбиент пад + қобыздың ұзақ ноты (Қорқыт ата лейтмотиві) | Құстар, жапырақ, алыстағы көлік, қадамдар |
| 0:20–0:54 | Жеңіл электронды пульс қосылады (90 BPM), домбыра пиццикатосы | Уақыт толқыны «whoosh», есік сықыры → пневматикалық есік |
| 0:54–2:40 | Ритм тұрақты, әр ауысуда жеңіл «riser» | Сканер үні, RFID «бип», конвейер, тамшы, принтер, QR «бип» |
| 2:40–3:34 | Синтезатор арпеджиосы, баспалдақта көтеріледі | Аяқ дыбысының эхосы, LED «шыңғыр», есік панельдерінің чиме үні |
| 3:34–4:18 | Кульминация: қобыз + ішекті оркестр + электроника | Ою-өрнек өскендегі нәзік жарқылдау, голограмма үні |
| 4:18–4:45 | Финал, сосын тек қобыз ноты қалып тынады | Кешкі қала, жел, соңғы «тыныштық» |

**Музыка көзі:** авторлық құқығы бос (royalty-free) трек немесе AI-музыка (Suno / Udio / Stable Audio) — промпт:
```
cinematic inspirational score, 4:45 long, starts with solo Kazakh kobyz long drone and ambient pad,
gradually adds soft dombyra plucks and modern electronic pulse at 90 BPM, builds with strings and
synth arpeggio, emotional climax at 3:40, ends with a solo kobyz note fading out. No vocals.
```
**Дыбыс деңгейлері:** диалог −12 dB, музыка диалог кезінде −24…−20 dB, диалогсыз кезде −16 dB, SFX −18 dB.

---

## 4. Монтаж реті (таймлайн)

1. **V1 (негізгі видео):** P1.1 → P1.2 → P1.3 → P1.4 → P2.1 → P2.2 → P2.3 → P3.1 → P3.2 → P3.3 → P3.4 → P4.1 → P4.2 → P4.3 → P5.1 → P5.2 → P5.3 → P6.1 → P6.2 → P6.3 → P7.1 → P7.2 → P7.3 → P7.4 → P8.1 → P8.2 → P8.3 → P9.1 → P9.2 → P9.3 → P9.4 → P9.5 → P10.1 → P10.2 → титрлар.
2. **A1 (диалог):** өз дауыстарыңыздың жазбасы, әр репликаны бөлек файл етіп сақтаңыз (`A_01.wav`, `B_01.wav`…).
3. **A2 (музыка)**, **A3 (SFX)**, **A4 (атмосфера/room tone)**.
4. **Ауысулар:** әр сахнадағы ДО→ПОСЛЕ ауысуы AI-кадрдың өз ішінде болады (start frame = ДО, end frame = ПОСЛЕ). Сахналар арасында — match cut (қозғалыс бағыты бойынша) немесе 6–8 кадрлық cross-dissolve, ешқандай «жұлдыз», «шұңқыр» сияқты шаблон эффектілер қолданбаңыз.
5. **Түс түзету:** ДО — жылы-бейтарап, сәл ақшыл (desaturated −10%); ПОСЛЕ — таза, сәл салқын teal, алтын акценттер. Ауысу сәтінде грейд те біртіндеп өзгереді.
6. **Субтитр:** қазақша (міндетті), қажет болса орысша/ағылшынша нұсқа.
7. **Экспорт:** H.264/H.265, 3840×2160, 24 fps, 40–60 Mbps; әлеуметтік желіге 9:16 нұсқасы бөлек.

---

## 5. Өндіріс тізімі (чек-лист)

- [ ] Әр 9 кеңістіктің ПОСЛЕ кадрын (статикалық сурет) алдымен жасау — ол видеоның **end frame**-і болады. Сурет генераторына: ДО фото + «same room, same camera angle, same architecture, realistic 2045 renovation: …» (әр сахнаның ПОСЛЕ сипаттамасы).
- [ ] Екі кейіпкердің бірнеше бұрыштан түсірілген фотолары (алдынан, 3/4, бүйірінен, толық бой) — reference жинағы.
- [ ] Диалогты жазу (тыныш бөлме, бір микрофон, бір қашықтық).
- [ ] ДО кадрларын нақты түсіру (ұсынылады) немесе AI-мен генерациялау.
- [ ] Әр кадрды 2–4 рет генерациялап, бет-әлпеті ең дәл шыққанын таңдау.
- [ ] Lip-sync (синх кадрлар үшін).
- [ ] Музыка, SFX, түс түзету, субтитр, экспорт.

---

## 6. Толық диалог (дауыс жазуға арналған мәтін)

| № | Кім | Реплика | Сахна |
|---|---|---|---|
| 1 | А | Сәлем! Кешіктім бе? | 1 |
| 2 | Б | Жоқ, дәл уақытында. Бірақ тағы кезекте тұрамыз ғой… | 1 |
| 3 | А | Білесің бе, бұл ғимарат біздің әжелерімізді де оқытқан. | 1 |
| 4 | Б | Ал біздің балаларымызды қалай оқытады екен? Елестетіп көрші… | 1 |
| 5 | А | …Мына мұндай ма? | 1 |
| 6 | Б | Әлі жөндеу аяқталмапты-ау. | 2 |
| 7 | А | Қарашы… бәрі бір сәтте өзгеріп кетті. | 2 |
| 8 | Б | Интеллектуалды қауіпсіздік. Камера бөгде затты, түтінді, тіпті біреудің құлап қалғанын бірден байқайды. | 2 |
| 9 | А | Ал күзетші? | 2 |
| 10 | Б | Күзетші бар, бірақ енді ол бәрін бір экраннан көреді. | 2 |
| 11 | А | Тағы билетімді үйде ұмытып кетіппін… | 3 |
| 12 | Б | Әр күн осы. | 3 |
| 13 | А | Билетсіз-ақ? | 3 |
| 14 | Б | Бет — ең сенімді құпиясөз. Кезек жоқ, билет жоқ. | 3 |
| 15 | А | Ал мынау не? | 3 |
| 16 | Б | Цифрлық навигация. Бірінші курстар енді адаспайды. | 3 |
| 17 | А | Ендеше бағыт — гардероб! | 3 |
| 18 | Б | Әр қыста осы: нөмірлік жоғалады, пальто ауысып кетеді. | 4 |
| 19 | А | Ал болашақта — RFID. | 4 |
| 20 | А | Пальтоға кішкентай чип тігіледі. Ілдің — жүйе өзі сақтайды. | 4 |
| 21 | Б | Ал алғың келсе — студенттік картаңды не телефоныңды тигізесің, бар болғаны үш секунд. Кезек те, нөмірлік те жоқ! | 4 |
| 22 | А | Мына кран бір күнде қанша су ысырап етеді екен? | 5 |
| 23 | Б | Енді шүмек тек қолыңды тосқанда ғана ашылады. | 5 |
| 24 | А | Ал айнадағы сан не? | 5 |
| 25 | Б | Бүгін бүкіл университет үнемдеген су. Экология — ұранда емес, күнделікті әдетте. | 5 |
| 26 | Б | Курстық жұмысты басып шығаруым керек еді… Тағы жабық. | 6 |
| 27 | А | Ал болашақта ол ешқашан «жабық» болмайды. | 6 |
| 28 | Б | Файлды телефоннан жіберемін, QR арқылы төлеймін, электронды кезек өзі шақырады. | 6 |
| 29 | А | Сабақ арасындағы он минутта бәрі дайын. | 6 |
| 30 | Б | Әрі қағазды тек керегінше басамыз — артық шығын жоқ. | 6 |
| 31 | А | Бұрын 301-ді табу үшін үш адамнан сұрайтынмын. | 7 |
| 32 | Б | Енді әр бұрышта бағыттағыш, кесте де осында. | 7 |
| 33 | Б | Бұл баспалдақты бәрі біледі — қызыл-көк, күн сәулесі… | 7 |
| 34 | А | Біз жүргенде ғана жанады ма? | 7 |
| 35 | Б | Иә, сенсор. Түнде де қауіпсіз, электр де үнемделеді. Ал біреу құлап қалса — күзет бірден біледі. | 7 |
| 36 | А | Ал бұл дәліз ешқашан өзгермейтін сияқты. | 8 |
| 37 | Б | …Өзгереді. | 8 |
| 38 | А | Аудиторияның ішінде не болып жатқанын кірмей-ақ білуге болады екен. | 8 |
| 39 | Б | Кесте, бос орын, тіпті ауа сапасы. Сабақ ауысса — телефонға хабар келеді. | 8 |
| 40 | Б | Міне, біздің аудитория. | 9 |
| 41 | А | Зиялыларымыз бізге қабырғадан қарап отыр… | 9 |
| 42 | А | Енді олар тек сурет емес — әрқайсысының өмірін, еңбегін осы жерден ашып оқуға болады. | 9 |
| 43 | Б | Мұра цифрлық түрде сақталады. Келешек ұрпақ та көреді. | 9 |
| 44 | Б | AI-көмекші әрқайсымыздың әлсіз тұсымызды көрсетеді. | 9 |
| 45 | А | Ал мен кесененің ішіне кіріп тұрғандаймын! | 9 |
| 46 | Б | Тарихты оқу емес — көру, сезіну. | 9 |
| 47 | А | Бірақ бәрібір басты нәрсе — ұстаз бен студент қой. | 9 |
| 48 | Б | Иә. Технология — құрал. Ұлағат — сол күйі. | 9 |
| 49 | А | Бүгін біз бір күнде болашақты аралап шықтық. | 10 |
| 50 | Б | Ал оны салатын — біз. Біздің ұрпақ. | 10 |
| 51 | А | Цифрлық университет — бұл уақыт, сапа және қамқорлық. | 10 |
| 52 | Б | Ал оның жүрегі — Қорқыт атадан қалған ұлағат. | 10 |
| 53 | А + Б | Болашақ — бүгіннен басталады! | 10 |
