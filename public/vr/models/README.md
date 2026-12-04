# VR мектепке арналған GLB модельдер

Бұл қалтада әзірге **бірде-бір GLB модель жоқ**. VR мектеп қазір процедуралық
(кодпен жасалған) модельдерді көрсетеді. Нақты модель қосу үшін файлды осы қалтаға
салып, `manifest.json` ішінде жолын көрсетіңіз. Жол `null` болса, процедуралық
нұсқа қолданыла береді.

## Кейіпкерлер (`characters.girl`, `characters.boy`)

```json
"girl": {
  "url": "/vr/models/student_girl.glb",
  "height": 1.28,
  "clips": { "Sitting": "Sitting Idle", "SittingRaisingHand": "Raise Hand Seated" }
}
```

- Формат: glTF 2.0 бинарлы (`.glb`), алдыңғы жағы +Z, өлшемі метрмен (height қойсаңыз автоматты масштабталады).
- Скелет: гуманоид (Mixamo атаулары ұсынылады: `mixamorigHips`, `mixamorigHead` …).
- Анимациялар GLB ішінде немесе `animations` тізіміндегі бөлек GLB файлдарында (сол скелетпен) болуы керек.
- Қажетті клип атаулары (`clips` арқылы басқа атауға байлауға болады):
  `Idle`, `Walking`, `Talking`, `RaisingHand`, `LookingAround`, `Sitting`,
  `SittingIdle`, `SittingWriting`, `SittingRaisingHand`, `SittingTalking`, `SittingHeadDown`.
  Табылмаған клиптің орнына жақын клип (мысалы `Sitting`, `Idle`) ойнатылады.
- Ұсынылатын көлем: бір кейіпкер ≤ 15 000 үшбұрыш, текстуралар ≤ 2048 px (Quest 3 үшін), Meshopt сығуы (gltfpack) қолдау табады; Draco сығуын қолданбаңыз.

## Жиһаз (`props`)

`studentDesk`, `studentChair`, `teacherDesk`, `teacherChair`, `bookshelf`, `computer`, `plant`, `locker`.
Мәні — GLB жолы (мысалы `"/vr/models/desk.glb"`). Модель процедуралық нысанның
өлшеміне автоматты сыйдырылады (биіктігі бойынша), табаны еденде, алды +Z.

## Лицензия

Тек пайдалануға құқығыңыз бар модельдерді қосыңыз (өз модельдеріңіз, сатып алынған
немесе лицензиясы рұқсат беретін). Лицензия талап етсе, авторын осы файлға жазыңыз.
