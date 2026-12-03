/* ==========================================================================
 * Қосымшаның негізгі логикасы: сахна, режимдер, квест, HUD, файлдар
 * ========================================================================== */
window.KA = window.KA || {};

(function () {
  const $ = (s) => document.querySelector(s);
  const CFG = KA.config;
  const TOTAL = CFG.hotspots.length;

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
  const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 100);

  const world = KA.World(scene);
  const photo = KA.Photo.PhotoRoom(scene);
  const controls = KA.Controls(camera, canvas);
  const hotspots = KA.Hotspots(camera, $("#hotspotLayer"), (id) => openHotspot(id));
  controls.setWorld(world.bounds, world.colliders);
  controls.onStep = (run) => KA.Audio.step(run);

  const app = {
    mode: "model",          // "model" | "photo"
    mix: 1, mixTarget: 1,   // 0 — қазіргі кез, 1 — цифрлық
    visited: new Set(),
    certShown: false,
    current: null,
    images: { digital: null, before: null },
    started: false,
  };
  KA.app = { setLightTint: (c) => world.setTint(c) };

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Фото режимінде камера суреттің көру бұрышына сәйкес (сурет экранды толтырады)
    camera.fov = app.mode === "photo" ? CFG.photo.fov * 0.92 : (w < h ? 82 : 70);
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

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
    KA.UI.toast(digital ? "Цифрлық университет — 2030+" : "Қазіргі кез — аудиторияның бүгінгі күйі", 1800);
  }
  $("#btnBefore").onclick = () => setEra(false);
  $("#btnAfter").onclick = () => setEra(true);
  $("#mixSlider").addEventListener("input", (e) => { const v = e.target.value / 100; app.mixTarget = v; applyMix(v); });

  /* ---------------- Режимдер: 3D модель / Фото 2.5D ---------------- */
  function setMode(mode) {
    if (mode === "photo" && !app.images.digital) mode = "model";
    app.mode = mode;
    const isPhoto = mode === "photo";
    world.setVisible(!isPhoto);
    photo.setVisible(isPhoto);
    if (isPhoto) {
      const pc = CFG.photo.camera, t = CFG.photo.target;
      const dx = t.x - pc.x, dy = t.y - pc.y, dz = t.z - pc.z;
      controls.setStart({ x: pc.x, y: pc.y, z: pc.z, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) }, true);
      controls.setWorld(photo.bounds, []);
      hotspots.usePhoto(photo);
    } else {
      controls.setStart(CFG.start, true);
      controls.setWorld(world.bounds, world.colliders);
      hotspots.usePhoto(null);
    }
    resize();
    const b = $("#btnMode");
    b.hidden = !app.images.digital;
    b.querySelector("span").textContent = isPhoto ? "Фото 2.5D" : "3D модель";
  }
  $("#btnMode").onclick = () => { KA.Audio.click(); setMode(app.mode === "photo" ? "model" : "photo"); KA.UI.toast(app.mode === "photo" ? "Фото-проекция (2.5D) режимі" : "Толық 3D модель режимі"); };

  function useImages(digitalCanvas, beforeCanvas) {
    if (digitalCanvas) app.images.digital = digitalCanvas;
    if (beforeCanvas) app.images.before = beforeCanvas;
    if (!app.images.digital) return;
    photo.setImages(app.images.digital, app.images.before);
    setMode("photo");
  }

  /* ---------------- Файлдарды тексеру ---------------- */
  const status = {};
  function renderStatus() {
    const row = (name, s) => {
      const map = {
        ok: ["ok", "табылды"], missing: ["warn", "жоқ"], cors: ["err", "браузер бұғаттады (CORS)"],
        timeout: ["warn", "жауап жоқ"], wait: ["wait", "тексерілуде…"], filter: ["ok", "жоқ → CSS сүзгі имитациясы"],
        uploaded: ["ok", "жүктелді"], novideo: ["warn", "жоқ → бірден симуляторға"],
      };
      const [cls, txt] = map[s] || ["wait", s];
      return `<span class="fs ${cls}"><code>${name}</code> ${txt}</span>`;
    };
    let html = row(CFG.files.digital, status.digital || "wait") + row(CFG.files.before, status.before || "wait") + row(CFG.files.video, status.video || "wait");
    if (status.digital === "cors") html += `<p class="hint">Файлдан тікелей ашқанда браузер суретті WebGL-ге бермейді. Жоғарғы панельдегі <b>📁 Суретті жүктеу</b> батырмасымен таңдаңыз немесе жобаны локалды сервер арқылы ашыңыз. Әзірге толық 3D модель жұмыс істейді.</p>`;
    else if (status.digital === "missing") html += `<p class="hint">digital.png табылмады — симулятор кіріктірілген 3D модельмен жұмыс істейді. Өз суретіңізді <b>📁 Суретті жүктеу</b> арқылы қосуға болады.</p>`;
    $("#fileStatus").innerHTML = html;
  }
  renderStatus();

  (async function probe() {
    const d = await KA.Photo.loadImageCanvas(CFG.files.digital);
    status.digital = d.ok ? "ok" : d.reason;
    let b = { ok: false };
    if (d.ok) {
      b = await KA.Photo.loadImageCanvas(CFG.files.before);
      status.before = b.ok ? "ok" : (b.reason === "missing" ? "filter" : b.reason);
      useImages(d.canvas, b.ok ? b.canvas : null);
    } else {
      status.before = "—";
    }
    renderStatus();
    if (status.digital === "cors" && app.started) KA.UI.toast("Суретті «📁 Суретті жүктеу» батырмасы арқылы таңдаңыз", 4000);
  })();

  const video = $("#introVideo");
  let hasVideo = false;
  video.addEventListener("loadeddata", () => { hasVideo = true; status.video = "ok"; renderStatus(); }, { once: true });
  video.addEventListener("error", () => { status.video = "novideo"; renderStatus(); }, { once: true });
  video.src = CFG.files.video;
  setTimeout(() => { if (!status.video) { status.video = "novideo"; renderStatus(); } }, 4000);

  /* ---------------- Суретті жүктеу (резервтік) ---------------- */
  const menu = $("#uploadMenu");
  $("#btnUpload").onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; };
  document.addEventListener("click", (e) => { if (!menu.hidden && !menu.contains(e.target)) menu.hidden = true; });
  menu.querySelectorAll("input[type=file]").forEach((inp) => inp.addEventListener("change", async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    const r = await KA.Photo.loadImageCanvas(url);
    URL.revokeObjectURL(url);
    inp.value = "";
    if (!r.ok) { KA.UI.toast("Суретті оқу мүмкін болмады"); return; }
    menu.hidden = true;
    if (inp.dataset.kind === "digital") { status.digital = "uploaded"; useImages(r.canvas, null); KA.UI.toast("Цифрлық сурет жүктелді — фото-проекция режимі қосылды"); }
    else {
      status.before = "uploaded";
      app.images.before = r.canvas;
      if (app.images.digital) { useImages(null, r.canvas); KA.UI.toast("«Қазіргі күй» суреті жүктелді"); }
      else KA.UI.toast("Алдымен цифрлық аудитория суретін (digital.png) жүктеңіз");
    }
    renderStatus();
  }));

  /* ---------------- Hotspot ашу / квест ---------------- */
  function viewFor(it) {
    if (app.mode === "model") return it.cfg.view;
    const s = controls.state.pos, w = it.world;
    const dir = new THREE.Vector3(s.x - w.x, 0, s.z - w.z);
    if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
    dir.normalize().multiplyScalar(2.6);
    const b = photo.bounds;
    return [THREE.MathUtils.clamp(w.x + dir.x, b.minX, b.maxX), 1.6, THREE.MathUtils.clamp(w.z + dir.z, b.minZ, b.maxZ)];
  }

  async function openHotspot(id) {
    if (app.current) return;
    const it = hotspots.get(id);
    if (!it) return;
    app.current = id;
    controls.setEnabled(false);
    $("#prompt").hidden = true;
    if (app.mixTarget < 0.5) setEra(true); // технология цифрлық режимде көрінеді
    await controls.flyTo(viewFor(it), it.world.toArray(), 1.0);
    if (app.current !== id) return;
    KA.Audio.open();
    if (!app.visited.has(id)) {
      app.visited.add(id);
      hotspots.markVisited(id);
      KA.UI.setProgress(app.visited.size, TOTAL);
      if (app.visited.size < TOTAL) KA.UI.toast(`Жаңа технология зерттелді! ${app.visited.size} / ${TOTAL}`, 1800);
    }
    const index = CFG.hotspots.findIndex((h) => h.id === id);
    KA.UI.openInfo(id, index, TOTAL, { onClose: closeHotspot, onNext: () => nextHotspot(id) });
  }

  function closeHotspot(skipCert) {
    KA.UI.closeInfo();
    KA.Audio.close();
    app.current = null;
    controls.setEnabled(true);
    if (!skipCert && app.visited.size === TOTAL && !app.certShown) showCertificate();
  }

  function nextHotspot(fromId) {
    const order = CFG.hotspots.map((h) => h.id);
    const start = order.indexOf(fromId);
    let next = null;
    for (let k = 1; k <= order.length; k++) { const id = order[(start + k) % order.length]; if (!app.visited.has(id)) { next = id; break; } }
    if (!next && !app.certShown) { closeHotspot(); return; }
    if (!next) next = order[(start + 1) % order.length];
    closeHotspot(true);
    setTimeout(() => openHotspot(next), 120);
  }

  function showCertificate() {
    app.certShown = true;
    controls.setEnabled(false);
    KA.Audio.success();
    KA.UI.openCertificate({
      onClose: () => controls.setEnabled(true),
      onRestart: () => {
        app.visited.clear(); app.certShown = false;
        hotspots.resetVisited(); KA.UI.setProgress(0, TOTAL);
        controls.setEnabled(true); controls.reset();
        KA.UI.toast("Квест қайта басталды!");
      },
    });
  }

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
  $("#btnReset").onclick = () => { KA.Audio.click(); if (!app.current) controls.reset(); };
  $("#btnInteract").onclick = () => { const n = hotspots.nearest(); if (n) openHotspot(n.cfg.id); };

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
      else if (app.current) closeHotspot();
      return;
    }
    if (KA.UI.isOpen()) return;
    if (e.code === "KeyE" || e.code === "Enter") { const n = hotspots.nearest(); if (n) { e.preventDefault(); openHotspot(n.cfg.id); } }
    else if (e.code === "KeyT") setEra(app.mixTarget < 0.5);
    else if (e.code === "KeyR") controls.reset();
    else if (e.code === "KeyM") { KA.Audio.unlock(); setSound(!KA.Audio.enabled); }
    else if (e.code === "KeyH") openHelp();
  });
  window.addEventListener("pointerdown", () => KA.Audio.unlock(), { once: true });

  /* ---------------- Alt + шерту: координат (баптау құралы) ---------------- */
  const ray = new THREE.Raycaster();
  controls.onDragEnd = (e, wasClick) => {
    if (!wasClick || !e.altKey) return;
    const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const targets = app.mode === "photo" ? [photo.mesh] : world.group.children.filter((o) => o.visible);
    const hit = ray.intersectObjects(targets, false)[0];
    if (!hit) return;
    const p = hit.point;
    let msg = `pos: [${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}]`;
    if (app.mode === "photo") { const uv = photo.worldToUv(p); msg = `uv: [${uv[0].toFixed(3)}, ${uv[1].toFixed(3)}] · ` + msg; }
    console.log("[KA] " + msg);
    KA.UI.toast(msg, 5000);
  };

  /* ---------------- Бастау: кіріспе видео → симулятор ---------------- */
  function enterSim() {
    $("#videoLayer").hidden = true;
    video.pause();
    $("#intro").classList.add("gone");
    document.body.classList.add("running");
    app.started = true;
    controls.setEnabled(true);
    controls.reset();
    setTimeout(() => KA.UI.toast("Жарқыраған нүктелерді тауып, 5 цифрлық технологияны зерттеңіз!", 3500), 600);
    if (status.digital === "cors") setTimeout(() => KA.UI.toast("digital.png браузерде бұғатталды — «📁 Суретті жүктеу» арқылы таңдаңыз", 4500), 4300);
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
  $("#btnSkip").onclick = enterSim;
  controls.setEnabled(false);

  /* ---------------- Негізгі цикл ---------------- */
  applyMix(1);
  KA.UI.setProgress(0, TOTAL);
  const clock = new THREE.Clock();
  let lastNear = null;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (Math.abs(app.mix - app.mixTarget) > 0.001) {
      const step = dt * 0.8 * Math.sign(app.mixTarget - app.mix);
      applyMix(Math.abs(app.mixTarget - app.mix) < Math.abs(step) ? app.mixTarget : app.mix + step);
    }
    if (!app.started) { controls.state.yaw = Math.sin(t * 0.15) * 0.35; } // кіріспеде камера баяу қарап тұрады
    controls.update(dt);
    world.update(t, dt);
    photo.update(t);
    hotspots.update();

    const near = app.started && !app.current && !KA.UI.isOpen() ? hotspots.nearest() : null;
    if (near !== lastNear) {
      lastNear = near;
      const p = $("#prompt");
      p.hidden = !near;
      if (near) p.innerHTML = `<kbd>E</kbd> ${near.info.icon} «${near.info.short}» — ашу`;
      $("#btnInteract").disabled = !near;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
