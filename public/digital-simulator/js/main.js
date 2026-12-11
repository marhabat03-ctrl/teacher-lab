/* ==========================================================================
 * Негізгі логика: локациялар (виртуалды тур), өтулер, квест, HUD, суреттер
 * ========================================================================== */
window.KA = window.KA || {};

(function () {
  const $ = (s) => document.querySelector(s);
  const CFG = KA.config;
  /* «?only=<id>» — тек бір бөлмені ашу (мысалы, ?only=meeting — оқу аудиториясы).
   * Басқа бөлмелерге өтетін порталдар жасырылады. */
  const ONLY = new URLSearchParams(location.search).get("only");
  const onlyScene = ONLY && CFG.scenes.find((s) => s.id === ONLY);
  if (onlyScene) {
    CFG.scenes = [Object.assign({}, onlyScene, { portals: [] })];
    CFG.firstScene = onlyScene.id;
    document.body.classList.add("single-room");
    const lead = document.querySelector(".intro-card .lead");
    if (lead) lead.textContent = `Виртуалды тур: ${onlyScene.icon} ${onlyScene.name}. Нүктелерді басып, бөлмедегі цифрлық технологияларды зерттеңіз.`;
  }
  const SCENES = CFG.scenes;
  const byId = (id) => SCENES.find((s) => s.id === id);
  const TOTAL = SCENES.reduce((n, s) => n + s.spots.length, 0);

  if (!window.THREE) {
    document.body.innerHTML = '<p class="noscript">Three.js жүктелмеді. «vendor/three.min.js» файлы орнында екенін тексеріңіз.</p>';
    return;
  }

  /* ---------------- Рендерер және сахна ---------------- */
  const canvas = $("#scene");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch (e) {
    document.body.insertAdjacentHTML("beforeend", '<p class="noscript">Браузеріңіз WebGL қолдамайды. Chrome, Edge, Firefox немесе Safari-дің соңғы нұсқасын пайдаланыңыз.</p>');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#070d19");
  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 200);

  const world = KA.World(scene);          // 3D модель аудитория
  world.setVisible(false);
  const photo = KA.Photo.PhotoRoom(scene); // фото-локациялар
  const controls = KA.Controls(camera, canvas);
  controls.onStep = (run) => KA.Audio.step(run);
  const hotspots = KA.Hotspots(camera, $("#hotspotLayer"), {
    onSpot: (it) => openSpot(it.cfg.id),
    onPortal: (it) => usePortal(it),
  });

  /* ---------------- VR (Meta Quest 3) ---------------- */
  const vr = KA.XR(renderer, scene, camera, {
    isBusy: () => app.busy,
    isVisited: (it) => app.visited.has(it.cfg.id),
    sceneTitle: () => (app.scene ? `${app.scene.icon} ${app.scene.name}` : ""),
    toggleEra: () => setEra(app.mixTarget < 0.5),
    onSpot: (it) => {
      KA.Audio.open();
      if (app.mixTarget < 0.5) setEra(true);
      markVisited(it.cfg.id);
    },
    onPortal: (it) => { KA.Audio.click(); goTo(it.cfg.to, { pushHistory: true, from: app.scene.id }); },
    onExit: () => resize(),
  });
  KA.vr = vr;
  function startOf() {
    const st = controls.state;
    return { x: st.pos.x, y: st.pos.y, z: st.pos.z, yaw: st.yaw, pitch: 0 };
  }

  const app = {
    scene: null, imageAspect: 16 / 9, busy: false,
    history: [],
    mix: 1, mixTarget: 1,
    visited: new Set(), seenScenes: new Set(),
    certShown: false, current: null, started: false,
  };
  KA.app = { setLightTint: (c) => world.setTint(c) };

  /* ---------------- Көру бұрышы ---------------- */
  function resize() {
    if (renderer.xr.isPresenting) return;
    const w = window.innerWidth, h = window.innerHeight, sa = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = sa;
    const sc = app.scene;
    if (sc && sc.type !== "model") {
      // Көру бұрышы: суретті барынша толық, бірақ тым жақын емес көрсету
      const tv = Math.tan(THREE.MathUtils.degToRad(sc.fov) / 2);
      const th = tv * app.imageAspect;
      const cover = Math.min(tv, th / sa) * 0.94;          // сурет экранды толық жабады
      const fit = Math.pow(cover, 0.6) * Math.pow(tv * 0.92, 0.4); // тік суретте сәл кеңірек
      camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan(fit)), 30, 90);
    } else {
      camera.fov = sa < 1 ? 82 : 70;
    }
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  /* ---------------- Суреттерді жүктеу ---------------- */
  const imageCache = {};
  let embeddedPromise = null;
  function loadEmbedded() {
    // file:// арқылы ашқанда браузер суретті WebGL-ге бермейді — сондықтан
    // суреттердің base64 нұсқасы бар js/images-embedded.js файлын қосамыз.
    if (KA.embedded) return Promise.resolve(true); // бір файлдық нұсқада суреттер ішінде
    if (!embeddedPromise) embeddedPromise = new Promise((res) => {
      const s = document.createElement("script");
      s.src = "js/images-embedded.js";
      s.onload = () => res(true); s.onerror = () => res(false);
      document.head.appendChild(s);
    });
    return embeddedPromise;
  }
  async function getImage(sc) {
    if (imageCache[sc.id]) return imageCache[sc.id];
    let r = { ok: false };
    if (location.protocol !== "file:") r = await KA.Photo.loadImageCanvas("images/" + sc.image, 15000);
    if (!r.ok && (await loadEmbedded()) && KA.embedded && KA.embedded[sc.id]) r = await KA.Photo.loadImageCanvas(KA.embedded[sc.id], 15000);
    if (!r.ok) return null;
    imageCache[sc.id] = r.canvas;
    return r.canvas;
  }
  /* Нақты «қазіргі кез» (ДО) фотосы: images/before/<сурет>.jpg */
  async function getBeforeImage(sc) {
    if (!sc.before) return null;
    const key = sc.id + ":before";
    if (key in imageCache) return imageCache[key];
    const file = sc.before.image || "before/" + sc.image;
    const stem = file.replace(/\.[^.]+$/, "");
    let r = { ok: false };
    if (location.protocol !== "file:") r = await KA.Photo.loadImageCanvas("images/" + file, 15000);
    if (!r.ok && (await loadEmbedded()) && KA.embedded && KA.embedded[stem]) r = await KA.Photo.loadImageCanvas(KA.embedded[stem], 15000);
    imageCache[key] = r.ok ? r.canvas : null;
    return imageCache[key];
  }
  function preloadAll() { SCENES.filter((s) => s.type !== "model").reduce((p, s) => p.then(() => getImage(s)), Promise.resolve()); }

  /* ---------------- Локацияға өту ---------------- */
  const fade = $("#fade");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function goTo(id, opts) {
    opts = opts || {};
    const sc = byId(id);
    if (!sc || app.busy) return;
    app.busy = true;
    controls.setEnabled(false);
    $("#fadeTitle").textContent = `${sc.icon} ${sc.name}`;
    $("#fadeSub").textContent = sc.floor;
    fade.classList.add("on");
    if (!opts.instant) { KA.Audio.toggle(true); await wait(450); }

    let ok = true;
    if (sc.type === "model") {
      photo.setVisible(false);
      world.setVisible(true);
      document.body.classList.remove("has-before");
      controls.setStart(sc.start, true);
      controls.setWorld(world.bounds, world.colliders);
      app.scene = sc;
      hotspots.build(sc, (s) => new THREE.Vector3().fromArray(s.pos), app.visited);
      vr.setScene(startOf(), world.bounds, hotspots.items());
    } else {
      const img = await getImage(sc);
      if (!img) {
        ok = false;
        KA.UI.toast(`«${sc.image}» суреті жүктелмеді. «📁 Суретті ауыстыру» арқылы таңдаңыз.`, 5000);
      } else {
        const beforeImg = await getBeforeImage(sc);
        const r = photo.setScene(sc, img, beforeImg);
        document.body.classList.toggle("has-before", !!beforeImg);
        app.imageAspect = r.aspect;
        world.setVisible(false);
        photo.setVisible(true);
        controls.setStart(r.start, true);
        controls.setWorld(r.bounds, []);
        app.scene = sc;
        hotspots.build(sc, (s) => photo.uvToWorld(s.uv[0], s.uv[1]), app.visited);
        vr.setScene(r.start, r.bounds, hotspots.items());
      }
    }
    if (ok) {
      if (opts.pushHistory && opts.from) app.history.push(opts.from);
      app.seenScenes.add(sc.id);
      resize();
      updateLocationUI();
    }
    await wait(opts.instant ? 50 : 250);
    fade.classList.remove("on");
    app.busy = false;
    if (app.started) controls.setEnabled(true);
  }

  function updateLocationUI() {
    const sc = app.scene;
    const n = sc.spots.filter((s) => app.visited.has(s.id)).length;
    $("#locName").textContent = `${sc.icon} ${sc.name}`;
    $("#locSub").textContent = `${sc.floor} · ${n}/${sc.spots.length}`;
    $("#btnBack").disabled = app.history.length === 0;
    renderMap();
  }

  function renderMap() {
    const list = $("#mapList");
    list.innerHTML = SCENES.map((s, i) => {
      const n = s.spots.filter((x) => app.visited.has(x.id)).length;
      const done = n === s.spots.length;
      const cur = app.scene && app.scene.id === s.id;
      return `<button class="map-item${cur ? " current" : ""}${done ? " done" : ""}" data-id="${s.id}">
        <span class="mi-n">${i + 1}</span><span class="mi-t"><b>${s.icon} ${s.name}</b><small>${s.floor}${s.type === "model" ? " · 3D модель" : ""}</small></span>
        <span class="mi-p">${done ? "✓" : `${n}/${s.spots.length}`}</span></button>`;
    }).join("");
    list.querySelectorAll(".map-item").forEach((b) => (b.onclick = () => {
      $("#mapPanel").hidden = true;
      if (app.scene && b.dataset.id === app.scene.id) return;
      goTo(b.dataset.id, { pushHistory: true, from: app.scene && app.scene.id });
    }));
  }
  $("#btnMap").onclick = (e) => { e.stopPropagation(); KA.Audio.click(); $("#mapPanel").hidden = !$("#mapPanel").hidden; };
  $("#mapClose").onclick = () => { $("#mapPanel").hidden = true; };
  $("#btnBack").onclick = () => { if (app.history.length && !app.current) { KA.Audio.click(); goTo(app.history.pop()); } };

  /* ---------------- Порталдар ---------------- */
  async function usePortal(it) {
    if (app.busy || app.current) return;
    controls.setEnabled(false);
    // Порталға қарай бірнеше қадам жүру, сосын келесі локацияға өту
    const p = controls.state.pos, w = it.world;
    const dir = new THREE.Vector3(w.x - p.x, 0, w.z - p.z);
    const len = dir.length();
    dir.normalize().multiplyScalar(Math.min(len * 0.45, 3));
    const b = app.scene.type === "model" ? world.bounds : photo.bounds;
    const to = [THREE.MathUtils.clamp(p.x + dir.x, b.minX, b.maxX), p.y, THREE.MathUtils.clamp(p.z + dir.z, b.minZ, b.maxZ)];
    await controls.flyTo(to, w.toArray(), 0.8);
    await goTo(it.cfg.to, { pushHistory: true, from: app.scene.id });
  }

  /* ---------------- Қазіргі кез ↔ Цифрлық ---------------- */
  function applyMix(m) {
    app.mix = m;
    world.setMix(m);
    photo.setMix(m);
    $("#mixSlider").value = Math.round(m * 100);
    $("#btnBefore").classList.toggle("active", m < 0.5);
    $("#btnAfter").classList.toggle("active", m >= 0.5);
    document.body.classList.toggle("era-before", m < 0.5);
  }
  function setEra(digital) {
    const target = digital ? 1 : 0;
    if (app.mixTarget === target && Math.abs(app.mix - target) < 0.01) return;
    app.mixTarget = target;
    KA.Audio.toggle(digital);
    const sweep = $("#scanSweep");
    sweep.classList.remove("run", "rev"); void sweep.offsetWidth;
    sweep.classList.add("run"); if (!digital) sweep.classList.add("rev");
    KA.UI.toast(digital ? "Цифрлық университет — болашақ" : "Қазіргі кез — цифрландыруға дейінгі күй", 1800);
  }
  $("#btnBefore").onclick = () => setEra(false);
  $("#btnAfter").onclick = () => setEra(true);
  $("#mixSlider").addEventListener("input", (e) => { const v = e.target.value / 100; app.mixTarget = v; applyMix(v); });

  /* ---------------- Технологияны ашу / квест ---------------- */
  /* Нысанға жақындау нүктесі және қарау нүктесі */
  function viewFor(it) {
    if (app.scene.type === "model") return { pos: it.cfg.view, look: it.world.toArray() };
    // Фото-локацияда: аздап жақындап, нысанға жартылай бұрылу — сурет шегінен шықпау үшін
    const st = photo.start, b = photo.bounds, w = it.world;
    const base = new THREE.Vector3(st.x, st.y, st.z);
    const fwd = new THREE.Vector3(-Math.sin(st.yaw) * Math.cos(st.pitch), Math.sin(st.pitch), -Math.cos(st.yaw) * Math.cos(st.pitch));
    const toSpot = w.clone().sub(base);
    const dist = toSpot.length();
    const look = base.clone().add(fwd.multiplyScalar(dist).lerp(toSpot, 0.55));
    const step = new THREE.Vector3(toSpot.x, 0, toSpot.z);
    if (step.lengthSq() > 0.01) step.normalize().multiplyScalar(Math.min(dist * 0.2, 1.0));
    const pos = [THREE.MathUtils.clamp(st.x + step.x, b.minX, b.maxX), st.y, THREE.MathUtils.clamp(st.z + step.z, b.minZ, b.maxZ)];
    return { pos, look: look.toArray() };
  }

  function nextTarget(fromId) {
    const sc = app.scene, ids = sc.spots.map((s) => s.id);
    const start = ids.indexOf(fromId);
    for (let k = 1; k <= ids.length; k++) { const id = ids[(start + k) % ids.length]; if (!app.visited.has(id)) return { type: "spot", id }; }
    if (app.visited.size === TOTAL) return { type: "cert" };
    const portal = (sc.portals || []).find((p) => byId(p.to).spots.some((s) => !app.visited.has(s.id)));
    if (portal) return { type: "scene", id: portal.to };
    const any = SCENES.find((s) => s.spots.some((x) => !app.visited.has(x.id)));
    return { type: "scene", id: any.id };
  }

  async function openSpot(id) {
    if (app.current || app.busy) return;
    const it = hotspots.get(id);
    if (!it) return;
    app.current = id;
    controls.setEnabled(false);
    $("#prompt").hidden = true;
    if (app.mixTarget < 0.5) setEra(true); // технология цифрлық режимде көрінеді
    const view = viewFor(it);
    await controls.flyTo(view.pos, view.look, 0.9);
    if (app.current !== id) return;
    KA.Audio.open();
    markVisited(id);
    const sc = app.scene;
    const nt = nextTarget(id);
    const label = nt.type === "spot" ? "Келесі нысанға өту →" : nt.type === "cert" ? "Сертификатты алу 🏅" : `Келесі локация: ${byId(nt.id).name} →`;
    const n = sc.spots.filter((s) => app.visited.has(s.id)).length;
    KA.UI.openInfo(id, `${sc.icon} ${sc.name} · ${n} / ${sc.spots.length}`, label, {
      onClose: () => closeSpot(),
      onNext: () => {
        closeSpot(true);
        if (nt.type === "spot") setTimeout(() => openSpot(nt.id), 120);
        else if (nt.type === "cert") showCertificate();
        else goTo(nt.id, { pushHistory: true, from: sc.id });
      },
    });
  }

  function markVisited(id) {
    if (app.visited.has(id)) return;
    app.visited.add(id);
    hotspots.markVisited(id);
    KA.UI.setProgress(app.visited.size, TOTAL);
    updateLocationUI();
  }

  function closeSpot(skipCert) {
    KA.UI.closeInfo();
    KA.Audio.close();
    app.current = null;
    controls.setEnabled(true);
    if (!skipCert && app.visited.size === TOTAL && !app.certShown) showCertificate();
  }

  function showCertificate() {
    app.certShown = true;
    controls.setEnabled(false);
    KA.Audio.success();
    KA.UI.openCertificate({
      onClose: () => controls.setEnabled(true),
      onRestart: () => {
        app.visited.clear(); app.certShown = false; app.history = [];
        KA.UI.setProgress(0, TOTAL);
        goTo(CFG.firstScene);
        KA.UI.toast("Тур қайта басталды!");
      },
    });
  }

  /* ---------------- Суретті ауыстыру (резервтік) ---------------- */
  const menu = $("#uploadMenu");
  $("#btnUpload").onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; $("#uploadLoc").textContent = app.scene ? app.scene.name : ""; };
  document.addEventListener("click", (e) => {
    if (!menu.hidden && !menu.contains(e.target)) menu.hidden = true;
    const mp = $("#mapPanel");
    if (!mp.hidden && !mp.contains(e.target) && e.target !== $("#btnMap")) mp.hidden = true;
  });
  $("#uploadInput").addEventListener("change", async (e) => {
    const inp = e.target, f = inp.files && inp.files[0];
    inp.value = "";
    if (!f || !app.scene) return;
    if (app.scene.type === "model") { KA.UI.toast("Бұл локация — 3D модель, суретті ауыстыру фото-локацияларда ғана"); return; }
    const url = URL.createObjectURL(f);
    const r = await KA.Photo.loadImageCanvas(url);
    URL.revokeObjectURL(url);
    if (!r.ok) { KA.UI.toast("Суретті оқу мүмкін болмады"); return; }
    menu.hidden = true;
    imageCache[app.scene.id] = r.canvas;
    goTo(app.scene.id, { instant: true });
    KA.UI.toast("Сурет ауыстырылды (тек осы браузерде)");
  });

  /* ---------------- HUD батырмалары ---------------- */
  document.querySelectorAll("[data-act]").forEach((b) => {
    const act = b.dataset.act;
    const down = (e) => { e.preventDefault(); KA.Audio.unlock(); controls.press(act, true); b.classList.add("pressed"); };
    const up = () => { controls.press(act, false); b.classList.remove("pressed"); };
    b.addEventListener("pointerdown", down);
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => b.addEventListener(ev, up));
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  });
  const runBtn = $("[data-toggle=run]");
  runBtn.onclick = () => { const on = !runBtn.classList.contains("on"); runBtn.classList.toggle("on", on); controls.press("run", on); KA.Audio.click(); };
  $("#btnReset").onclick = () => { KA.Audio.click(); if (!app.current && !app.busy) controls.reset(); };
  $("#btnInteract").onclick = () => activateNearest();

  function activateNearest() {
    const n = hotspots.nearest();
    if (!n) return false;
    if (n.kind === "portal") usePortal(n); else openSpot(n.cfg.id);
    return true;
  }

  function setSound(on) {
    KA.Audio.setEnabled(on);
    $("#btnSound").textContent = on ? "🔊" : "🔇";
    $("#btnSound").title = on ? "Дыбысты өшіру (M)" : "Дыбысты қосу (M)";
  }
  $("#btnSound").onclick = () => { KA.Audio.unlock(); setSound(!KA.Audio.enabled); };

  const help = $("#helpModal");
  const openHelp = () => { help.classList.add("open"); controls.setEnabled(false); };
  const closeHelp = () => { help.classList.remove("open"); if (!app.current) controls.setEnabled(true); };
  $("#btnHelp").onclick = openHelp;
  help.querySelectorAll("[data-close-help]").forEach((b) => (b.onclick = closeHelp));
  help.onclick = (e) => { if (e.target === help) closeHelp(); };

  $("#btnFull").onclick = () => {
    const d = document;
    if (!d.fullscreenElement) (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen || (() => {})).call(d.documentElement);
    else (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  };

  /* ---------------- Пернетақта ---------------- */
  window.addEventListener("keydown", (e) => {
    if (/INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== "range") return;
    if (!app.started) { if (e.code === "Enter") start(); return; }
    if (e.code === "Escape") {
      if (help.classList.contains("open")) closeHelp();
      else if ($("#certModal").classList.contains("open")) { $("#certModal").classList.remove("open"); controls.setEnabled(true); }
      else if (app.current) closeSpot();
      else $("#mapPanel").hidden = true;
      return;
    }
    if (KA.UI.isOpen() || app.busy) return;
    if (e.code === "KeyE" || e.code === "Enter") { if (activateNearest()) e.preventDefault(); }
    else if (e.code === "KeyT") setEra(app.mixTarget < 0.5);
    else if (e.code === "KeyR") controls.reset();
    else if (e.code === "KeyM") { KA.Audio.unlock(); setSound(!KA.Audio.enabled); }
    else if (e.code === "KeyH") openHelp();
    else if (e.code === "KeyQ") { e.preventDefault(); $("#mapPanel").hidden = !$("#mapPanel").hidden; }
    else if (e.code === "Backspace") $("#btnBack").click();
  });
  window.addEventListener("pointerdown", () => KA.Audio.unlock(), { once: true });

  /* ---------------- Alt + шерту: координат (баптау құралы) ---------------- */
  const ray = new THREE.Raycaster();
  controls.onDragEnd = (e, wasClick) => {
    if (!wasClick || !e.altKey || !app.scene) return;
    const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const model = app.scene.type === "model";
    const hit = ray.intersectObjects(model ? world.group.children.filter((o) => o.visible) : [photo.mesh], false)[0];
    if (!hit) return;
    const p = hit.point;
    let msg = `pos: [${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}]`;
    if (!model) { const uv = photo.worldToUv(p); msg = `${app.scene.id} · uv: [${uv[0].toFixed(3)}, ${uv[1].toFixed(3)}]`; }
    console.log("[KA] " + msg);
    KA.UI.toast(msg, 5000);
  };

  /* ---------------- Бастау: кіріспе видео → симулятор ---------------- */
  const video = $("#introVideo");
  let hasVideo = false;
  video.addEventListener("loadeddata", () => { hasVideo = true; }, { once: true });
  video.src = CFG.video;

  function enterSim() {
    $("#videoLayer").hidden = true;
    video.pause();
    $("#intro").classList.add("gone");
    document.body.classList.add("running");
    app.started = true;
    if (!app.busy) controls.setEnabled(true);
    setTimeout(() => KA.UI.toast(onlyScene ? "Жарқыраған нүктелерді басып, бөлмедегі технологияларды зерттеңіз!" : "Жарқыраған нүктелерді басып технологияларды зерттеңіз, ➜ белгілері арқылы келесі бөлмеге өтіңіз!", 4200), 500);
    preloadAll();
  }
  function start() {
    if (app.started) return;
    KA.Audio.unlock();
    KA.Audio.open();
    if (hasVideo) {
      $("#intro").classList.add("gone");
      $("#videoLayer").hidden = false;
      video.currentTime = 0;
      video.onended = enterSim;
      video.play().catch(enterSim);
    } else enterSim();
  }
  $("#btnStart").onclick = start;
  /* VR батырмалары: тек WebXR қолдайтын құрылғыда (Meta Quest Browser) көрінеді */
  async function startVR() {
    KA.Audio.unlock();
    if (!app.started) enterSim();
    if (app.current) closeSpot(true);
    const ok = await vr.enter();
    if (!ok) KA.UI.toast("VR режимін ашу мүмкін болмады. Сайтты Meta Quest Browser-де https:// арқылы ашыңыз.", 5000);
  }
  vr.supported().then((ok) => {
    if (!ok) return;
    $("#btnVRStart").hidden = false;
    $("#btnVR").hidden = false;
  });
  $("#btnVRStart").onclick = startVR;
  $("#btnVR").onclick = startVR;
  $("#btnSkip").onclick = enterSim;

  /* ---------------- Негізгі цикл ---------------- */
  applyMix(1);
  KA.UI.setProgress(0, TOTAL);
  goTo(CFG.firstScene, { instant: true });
  const clock = new THREE.Clock();
  let lastNear = null;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (Math.abs(app.mix - app.mixTarget) > 0.001) {
      const step = dt * 0.8 * Math.sign(app.mixTarget - app.mix);
      applyMix(Math.abs(app.mixTarget - app.mix) < Math.abs(step) ? app.mixTarget : app.mix + step);
    }
    if (renderer.xr.isPresenting) vr.update(dt); else controls.update(dt);
    if (world.group.visible) world.update(t, dt);
    photo.update(t);
    hotspots.update();

    const near = app.started && !app.current && !app.busy && !KA.UI.isOpen() ? hotspots.nearest() : null;
    if (near !== lastNear) {
      lastNear = near;
      const p = $("#prompt");
      p.hidden = !near;
      if (near) p.innerHTML = near.kind === "portal"
        ? `<kbd>E</kbd> ➜ ${near.target.icon} «${near.target.name}» бөлмесіне өту`
        : `<kbd>E</kbd> ${near.info.icon} «${near.info.short}» — ашу`;
      $("#btnInteract").disabled = !near;
    }
    renderer.render(scene, camera);
  }
  renderer.setAnimationLoop(frame); // VR кезінде көзілдіріктің кадр жиілігімен
})();
