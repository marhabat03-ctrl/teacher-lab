/* ==========================================================================
 * VR режимі (WebXR): Meta Quest 3 және басқа VR көзілдіріктері.
 *  · Бас қозғалысы — нақты бас бұру (6DoF);
 *  · Сол стик — жүру, оң стик — 30°-қа бұрылу;
 *  · Триггер — нүктені / порталды таңдау, ақпарат тақтасын жабу;
 *  · A / X — «Қазіргі кез ↔ Цифрлық университет».
 * ========================================================================== */
window.KA = window.KA || {};

KA.XR = function (renderer, scene, camera, api) {
  const xr = renderer.xr;
  xr.enabled = true;
  xr.setReferenceSpaceType("local"); // бастапқы бас орны = суреттің түсірілген нүктесі

  // Камера «риг» ішінде: VR-да оны жылжытып, бөлмеде жүреміз
  const rig = new THREE.Group();
  scene.add(rig);
  rig.add(camera);

  let session = null, start = null, bounds = null, items = [], markers = [];
  let hovered = null, panel = null, panelFor = null, hint = null, needAlign = 0;
  const prevBtn = {}; let turnLatch = false;

  /* ---------------- Canvas мәтін құралдары ---------------- */
  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/), lines = []; let cur = "";
    words.forEach((w) => { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    return lines;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function texFrom(cv) { const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
  const FONT = "Inter, 'Segoe UI', Roboto, Arial, sans-serif";

  /* ---------------- Маркерлер (нүктелер мен порталдар) ---------------- */
  function markerCanvas(it, idx, visited) {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256;
    const c = cv.getContext("2d");
    if (it.kind === "portal") {
      c.font = `600 40px ${FONT}`;
      const label = `➜ ${it.target.icon} ${it.cfg.label}`;
      const lines = wrap(c, label, 440).slice(0, 2);
      const h = 40 + lines.length * 50;
      roundRect(c, 8, 128 - h / 2, 496, h, h / 2 > 40 ? 40 : h / 2);
      c.fillStyle = "rgba(6,22,40,0.82)"; c.fill();
      c.lineWidth = 6; c.strokeStyle = "#35e0ff"; c.stroke();
      c.fillStyle = "#e9fbff"; c.textAlign = "center"; c.textBaseline = "middle";
      lines.forEach((l, i) => c.fillText(l, 256, 128 - (lines.length - 1) * 25 + i * 50));
    } else {
      c.beginPath(); c.arc(256, 70, 54, 0, Math.PI * 2);
      c.fillStyle = visited ? "rgba(40,200,140,0.92)" : "rgba(20,170,230,0.92)"; c.fill();
      c.lineWidth = 8; c.strokeStyle = "#ffffff"; c.stroke();
      c.fillStyle = "#fff"; c.font = `700 56px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(visited ? "✓" : String(idx + 1), 256, 72);
      c.font = `600 34px ${FONT}`;
      const lines = wrap(c, `${it.info.icon} ${it.info.short}`, 470).slice(0, 2);
      const h = 18 + lines.length * 42;
      roundRect(c, 16, 138, 480, h, 18); c.fillStyle = "rgba(6,22,40,0.78)"; c.fill();
      c.fillStyle = "#e9fbff";
      lines.forEach((l, i) => c.fillText(l, 256, 138 + 30 + i * 42));
    }
    return cv;
  }
  function clearMarkers() {
    markers.forEach((m) => {
      scene.remove(m.sprite); m.sprite.material.map.dispose(); m.sprite.material.dispose();
      scene.remove(m.line); m.line.geometry.dispose(); m.line.material.dispose();
    });
    markers = []; hovered = null;
  }
  function buildMarkers() {
    clearMarkers();
    let n = 0;
    items.forEach((it) => {
      const idx = it.kind === "spot" ? n++ : 0;
      const mat = new THREE.SpriteMaterial({ map: texFrom(markerCanvas(it, idx, api.isVisited(it))), depthTest: false, transparent: true });
      const sprite = new THREE.Sprite(mat);
      sprite.renderOrder = 10;
      sprite.position.copy(it.world);
      sprite.visible = !!session;
      scene.add(sprite);
      // Жақындатылған белгіден нақты нысанға дейінгі жіңішке сызық
      const lg = new THREE.BufferGeometry().setFromPoints([sprite.position.clone(), it.world.clone()]);
      const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: it.kind === "portal" ? 0x9ff3ff : 0x35e0ff, transparent: true, opacity: 0.35, depthTest: false }));
      line.renderOrder = 9; line.visible = !!session; line.frustumCulled = false;
      scene.add(line);
      markers.push({ it, idx, sprite, line, target: it.world.clone(), touch: {} });
    });
  }
  function refreshMarker(it) {
    const m = markers.find((x) => x.it === it); if (!m) return;
    m.sprite.material.map.dispose();
    m.sprite.material.map = texFrom(markerCanvas(it, m.idx, true));
  }

  /* ---------------- Ақпарат тақтасы ---------------- */
  function closePanel() {
    if (!panel) return;
    scene.remove(panel); panel.material.map.dispose(); panel.material.dispose(); panel.geometry.dispose();
    panel = null; panelFor = null;
  }
  function openPanel(it) {
    closePanel();
    const info = it.info;
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 1280;
    const c = cv.getContext("2d");
    roundRect(c, 6, 6, 1012, 1268, 48); c.fillStyle = "rgba(7,16,32,0.94)"; c.fill();
    c.lineWidth = 6; c.strokeStyle = "#35e0ff"; c.stroke();
    let y = 90; c.textBaseline = "alphabetic"; c.fillStyle = "#7fe9ff"; c.font = `600 34px ${FONT}`;
    c.fillText(`${api.sceneTitle()}`, 60, y); y += 70;
    c.fillStyle = "#ffffff"; c.font = `700 54px ${FONT}`;
    wrap(c, `${info.icon} ${info.title}`, 900).forEach((l) => { c.fillText(l, 60, y); y += 64; });
    y += 20; c.fillStyle = "#7fe9ff"; c.font = `700 36px ${FONT}`; c.fillText("Негізгі мәні", 60, y); y += 54;
    c.fillStyle = "#dfeaf5"; c.font = `400 36px ${FONT}`;
    wrap(c, info.meaning, 900).forEach((l) => { c.fillText(l, 60, y); y += 48; });
    y += 24; c.fillStyle = "#7fe9ff"; c.font = `700 36px ${FONT}`; c.fillText("Атқаратын қызметтері", 60, y); y += 54;
    c.font = `400 34px ${FONT}`; c.fillStyle = "#dfeaf5";
    (info.functions || []).forEach((f) => {
      wrap(c, f, 860).forEach((l, i) => { if (y < 1150) c.fillText((i ? "   " : "•  ") + l, 60, y); y += 46; });
      y += 8;
    });
    c.fillStyle = "#35e0ff"; c.font = `600 34px ${FONT}`; c.textAlign = "center";
    c.fillText("Белгіге қайта тигізіңіз немесе триггерді басыңыз — жабу", 512, 1225);
    const mat = new THREE.MeshBasicMaterial({ map: texFrom(cv), transparent: true, depthTest: false, side: THREE.DoubleSide });
    panel = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), mat);
    panel.renderOrder = 20;
    // Көз алдына, 1.1 м қашықтықта
    const head = new THREE.Vector3(), q = new THREE.Quaternion(), fwd = new THREE.Vector3(0, 0, -1);
    camera.getWorldPosition(head); camera.getWorldQuaternion(q);
    fwd.applyQuaternion(q); fwd.y = 0; fwd.normalize();
    panel.position.copy(head).addScaledVector(fwd, 0.9); panel.position.y = head.y + 0.02;
    panel.lookAt(head.x, panel.position.y, head.z);
    scene.add(panel); panelFor = it;
  }

  /* ---------------- Сол қолдағы нұсқаулық ---------------- */
  function makeHint() {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 300;
    const c = cv.getContext("2d");
    roundRect(c, 4, 4, 504, 292, 28); c.fillStyle = "rgba(7,16,32,0.9)"; c.fill();
    c.lineWidth = 4; c.strokeStyle = "#35e0ff"; c.stroke();
    c.fillStyle = "#fff"; c.font = `700 32px ${FONT}`; c.fillText("Басқару", 28, 50);
    c.font = `400 27px ${FONT}`; c.fillStyle = "#dfeaf5";
    ["Белгіге тигізу — ашу / өту", "Сол стик — жүру · Оң стик — бұрылу", "Триггер — алыстан таңдау", "A / X — Қазіргі кез ↔ Цифрлық", "B / Y — бастапқы нүкте"]
      .forEach((t, i) => c.fillText(t, 28, 100 + i * 40));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.094), new THREE.MeshBasicMaterial({ map: texFrom(cv), transparent: true, depthTest: false }));
    m.renderOrder = 30; m.position.set(0, 0.06, -0.06); m.rotation.x = -0.9;
    return m;
  }

  /* ---------------- Контроллерлер ---------------- */
  const ctrls = [0, 1].map((i) => {
    const g = xr.getController(i);
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x35e0ff, transparent: true, opacity: 0.85, depthTest: false }));
    line.scale.z = 4; line.renderOrder = 40; g.add(line);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }));
    dot.renderOrder = 41; g.add(dot);
    g.userData = { line, dot, hand: "" };
    g.addEventListener("connected", (e) => {
      g.userData.hand = e.data.handedness;
      if (e.data.handedness === "left" && !hint) { hint = makeHint(); g.add(hint); }
    });
    g.addEventListener("disconnected", () => { if (hint && hint.parent === g) { g.remove(hint); hint = null; } });
    g.addEventListener("select", () => onSelect(g));
    rig.add(g);
    return g;
  });

  const tmpO = new THREE.Vector3(), tmpD = new THREE.Vector3(), tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
  function rayOf(g) {
    g.getWorldPosition(tmpO); g.getWorldQuaternion(tmpQ);
    tmpD.set(0, 0, -1).applyQuaternion(tmpQ).normalize();
    return { o: tmpO.clone(), d: tmpD.clone() };
  }
  function pick(g) {
    const r = rayOf(g); let best = null, bestA = 0.09; // ≈ 5°
    markers.forEach((m) => {
      tmpV.copy(m.sprite.position).sub(r.o);
      const dist = tmpV.length();
      const a = Math.acos(THREE.MathUtils.clamp(tmpV.normalize().dot(r.d), -1, 1));
      const tol = Math.max(bestA, Math.atan(m.sprite.scale.y * 0.45 / dist));
      if (a < tol && (!best || a < best.a)) best = { m, a };
    });
    return best && best.m;
  }
  /* Контроллерді белгіге тигізу — ашу / өту */
  let touchCool = 0;
  function haptic(hand) {
    (session.inputSources || []).forEach((src) => {
      const h = src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0];
      if (src.handedness === hand && h && h.pulse) h.pulse(0.6, 60);
    });
  }
  function touchCheck() {
    if (api.isBusy()) return;
    const now = performance.now(), p = new THREE.Vector3();
    ctrls.forEach((g, ci) => {
      g.getWorldPosition(p);
      markers.forEach((m) => {
        const inside = p.distanceTo(m.sprite.position) < (m.it.kind === "portal" ? 0.11 : 0.1);
        if (inside && !m.touch[ci] && now > touchCool) {
          touchCool = now + 900;
          haptic(g.userData.hand);
          activate(m);
        }
        m.touch[ci] = inside;
      });
    });
  }
  function activate(m) {
    if (m.it.kind === "portal") { closePanel(); api.onPortal(m.it); return; }
    if (panel && panelFor === m.it) { closePanel(); return; }
    api.onSpot(m.it); refreshMarker(m.it); openPanel(m.it);
  }

  function onSelect(g) {
    if (!session || api.isBusy()) return;
    if (panel) { closePanel(); return; }
    const m = pick(g);
    if (m) activate(m);
  }

  /* ---------------- Бөлмеге орналастыру ---------------- */
  // Қазіргі бас орнын локацияның бастапқы нүктесіне (сурет түсірілген жерге) сәйкестендіру
  function align() {
    if (!start) return;
    const hp = camera.position; // XR-да — бастың «local» кеңістіктегі орны
    const e = new THREE.Euler().setFromQuaternion(camera.quaternion, "YXZ");
    const yaw = start.yaw - e.y;
    rig.rotation.set(0, yaw, 0);
    const off = new THREE.Vector3(hp.x, hp.y, hp.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    rig.position.set(start.x - off.x, start.y - off.y, start.z - off.z);
    needAlign = 0;
    rig.updateMatrixWorld(true);
    layoutNear(true);
  }
  function headWorld(out) { return camera.getWorldPosition(out); }

  /* ---------------- Белгілерді қол жететін жерге жинау ----------------
   * Тар бөлмеде (кіші Guardian шекарасы) жүрмей-ақ белгілерге қол созып тигізуге болады:
   * әр белгі өз нысанының бағытында, айналаңызда 45–50 см қашықтықта, кеуде биіктігінде тұрады. */
  const NEAR = { spot: 0.45, portal: 0.5, gap: 0.55 };
  let anchor = null;
  function layoutNear(snap) {
    const head = headWorld(new THREE.Vector3());
    anchor = head.clone();
    const list = markers.map((m) => {
      const dx = m.it.world.x - head.x, dz = m.it.world.z - head.z;
      const hd = Math.max(0.3, Math.hypot(dx, dz));
      return { m, az: Math.atan2(dx, dz), elev: Math.atan2(m.it.world.y - head.y, hd) };
    }).sort((a, b) => a.az - b.az);
    // Бір-біріне тым жақын бағыттарды ажырату (кемінде ~31°)
    for (let pass = 0; pass < 12; pass++) {
      for (let i = 1; i < list.length; i++) {
        const d = list[i].az - list[i - 1].az;
        if (d < NEAR.gap) { const push = (NEAR.gap - d) / 2; list[i - 1].az -= push; list[i].az += push; }
      }
    }
    list.forEach(({ m, az, elev }) => {
      const portal = m.it.kind === "portal";
      const r = portal ? NEAR.portal : NEAR.spot;
      const y = head.y + (portal ? -0.5 : -0.25 + THREE.MathUtils.clamp(elev * 0.3, -0.15, 0.18));
      m.target.set(head.x + Math.sin(az) * r, y, head.z + Math.cos(az) * r);
      if (snap) m.sprite.position.copy(m.target);
    });
  }

  /* ---------------- Сыртқы API ---------------- */
  function setScene(st, b, its) {
    start = st; bounds = b; items = its || [];
    closePanel();
    buildMarkers();
    if (session) needAlign = 1;
  }

  function update(dt) {
    if (!session) return;
    if (needAlign) { needAlign--; if (needAlign === 0) align(); }
    const head = headWorld(new THREE.Vector3());
    // Стикпен жүрсеңіз, белгілер сізбен бірге жылжиды (еңкейгенде — орнында қалады)
    if (anchor && Math.hypot(head.x - anchor.x, head.z - anchor.z) > 0.45) layoutNear(false);
    const kLerp = Math.min(1, dt * 6);
    markers.forEach((m) => {
      m.sprite.position.lerp(m.target, kLerp);
      const k = (m === hovered ? 1.15 : 1) * (m.it.kind === "portal" ? 0.1 : 0.11);
      m.sprite.scale.set(k * 2, k, 1);
      const a = m.line.geometry.attributes.position;
      a.setXYZ(0, m.sprite.position.x, m.sprite.position.y - k * 0.2, m.sprite.position.z); a.needsUpdate = true;
    });
    touchCheck();
    // Сәулелер және ховер
    hovered = null;
    ctrls.forEach((g) => {
      const m = panel ? null : pick(g);
      if (m) hovered = m;
      g.userData.line.material.color.setHex(m ? 0xffffff : 0x35e0ff);
      const len = m ? g.getWorldPosition(tmpV).distanceTo(m.sprite.position) : 4;
      g.userData.line.scale.z = len;
      g.userData.dot.position.set(0, 0, -len);
    });
    // Геймпад: стиктер мен батырмалар
    (session.inputSources || []).forEach((src) => {
      const gp = src.gamepad; if (!gp) return;
      const hand = src.handedness;
      const ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0] || 0;
      const ay = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1] || 0;
      if (hand === "left" && !api.isBusy() && !panel) move(ax, ay, dt);
      if (hand === "right") {
        if (Math.abs(ax) > 0.7 && !turnLatch) { turnLatch = true; snapTurn(ax > 0 ? -Math.PI / 6 : Math.PI / 6); }
        else if (Math.abs(ax) < 0.3) turnLatch = false;
      }
      const b4 = gp.buttons[4] && gp.buttons[4].pressed, b5 = gp.buttons[5] && gp.buttons[5].pressed;
      const k4 = hand + "4", k5 = hand + "5";
      if (b4 && !prevBtn[k4]) api.toggleEra();
      if (b5 && !prevBtn[k5]) { closePanel(); needAlign = 1; }
      prevBtn[k4] = b4; prevBtn[k5] = b5;
    });
  }

  function move(ax, ay, dt) {
    if (Math.abs(ax) < 0.15 && Math.abs(ay) < 0.15) return;
    const q = new THREE.Quaternion(); camera.getWorldQuaternion(q);
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(q); f.y = 0; f.normalize();
    const r = new THREE.Vector3(-f.z, 0, f.x);
    const speed = 1.6;
    const step = new THREE.Vector3().addScaledVector(f, -ay * speed * dt).addScaledVector(r, ax * speed * dt);
    const head = headWorld(new THREE.Vector3());
    const nx = bounds ? THREE.MathUtils.clamp(head.x + step.x, bounds.minX, bounds.maxX) : head.x + step.x;
    const nz = bounds ? THREE.MathUtils.clamp(head.z + step.z, bounds.minZ, bounds.maxZ) : head.z + step.z;
    rig.position.x += nx - head.x; rig.position.z += nz - head.z;
  }
  function snapTurn(a) {
    const head = headWorld(new THREE.Vector3());
    rig.position.sub(head).applyAxisAngle(new THREE.Vector3(0, 1, 0), a).add(head);
    rig.rotation.y += a;
  }

  async function enter() {
    if (session || !navigator.xr) return false;
    try {
      session = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "bounded-floor"] });
    } catch (e) { session = null; return false; }
    try { await xr.setSession(session); }
    catch (e) { console.warn("[KA] XR:", e); try { session.end(); } catch (_) {} session = null; return false; }
    document.body.classList.add("in-vr");
    markers.forEach((m) => { m.sprite.visible = true; m.line.visible = true; });
    needAlign = 3; // алғашқы кадрларда бас орны әлі жаңармаған
    session.addEventListener("end", () => {
      session = null; closePanel();
      document.body.classList.remove("in-vr");
      markers.forEach((m) => { m.sprite.visible = false; m.line.visible = false; });
      rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0);
      if (api.onExit) api.onExit();
    });
    return true;
  }

  async function supported() {
    try { return !!(navigator.xr && (await navigator.xr.isSessionSupported("immersive-vr"))); } catch (e) { return false; }
  }

  return { _markers: () => markers, _rig: rig, enter, supported, setScene, update, closePanel, get presenting() { return !!session; } };
};
