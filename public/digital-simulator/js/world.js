/* ==========================================================================
 * 3D модель режимі: аудиторияның процедуралық кеңістігі
 * setMix(0) — қазіргі кез, setMix(1) — цифрлық университет
 * ========================================================================== */
window.KA = window.KA || {};

KA.World = function (scene) {
  const T = KA.textures, C = KA.config.room;
  const W = C.width, D = C.depth, H = C.height, hw = W / 2, hd = D / 2;
  const group = new THREE.Group();
  scene.add(group);

  const fadeBefore = [], fadeAfter = []; // { mat, obj, base }
  const colliders = [];                    // { minX, maxX, minZ, maxZ }
  const lerpColors = [];                   // { target: THREE.Color, a, b }
  const animated = [];                     // (t, dt, mix) => void

  function std(opts) { return new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.8, metalness: 0.05 }, opts)); }
  function fadeMat(mat, list, obj) {
    mat.transparent = true;
    list.push({ mat, obj, base: mat.opacity == null ? 1 : mat.opacity });
    return mat;
  }
  function plane(w, h, mat, pos, rotY) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(pos[0], pos[1], pos[2]);
    if (rotY) m.rotation.y = rotY;
    group.add(m);
    return m;
  }
  function box(w, h, d, mat, pos) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(pos[0], pos[1], pos[2]);
    group.add(m);
    return m;
  }
  function addCollider(cx, cz, sx, sz) { colliders.push({ minX: cx - sx / 2, maxX: cx + sx / 2, minZ: cz - sz / 2, maxZ: cz + sz / 2 }); }
  function beforeOnly(mesh) { fadeMat(mesh.material, fadeBefore, mesh); return mesh; }
  function afterOnly(mesh) { fadeMat(mesh.material, fadeAfter, mesh); return mesh; }

  /* ---------- Қабырғалар, еден, төбе ---------- */
  const floorTex = T.floor();
  const floorMat = std({ map: floorTex, roughness: 0.35, metalness: 0.1 });
  lerpColors.push({ target: floorMat.color, a: new THREE.Color("#9c8a6e"), b: new THREE.Color("#e2e8ef") });
  const floor = plane(W, D, floorMat, [0, 0, 0]); floor.rotation.x = -Math.PI / 2;

  const ceilMat = std({ color: "#f2f2f2", roughness: 1 });
  lerpColors.push({ target: ceilMat.color, a: new THREE.Color("#b9b4a6"), b: new THREE.Color("#e6ecf3") });
  const ceil = plane(W, D, ceilMat, [0, H, 0]); ceil.rotation.x = Math.PI / 2;

  const wallMat = std({ color: "#eeeeee", roughness: 0.92 });
  lerpColors.push({ target: wallMat.color, a: new THREE.Color("#b5aa8e"), b: new THREE.Color("#d9e2ec") });
  plane(W, H, wallMat, [0, H / 2, -hd]);                 // алдыңғы
  plane(W, H, wallMat, [0, H / 2, hd], Math.PI);         // артқы
  plane(D, H, wallMat, [-hw, H / 2, 0], Math.PI / 2);    // сол
  plane(D, H, wallMat, [hw, H / 2, 0], -Math.PI / 2);    // оң

  // Плинтус (цифрлық режимде жарқырайды)
  const skirtMat = std({ color: "#333", emissive: new THREE.Color("#00d4ff"), emissiveIntensity: 0 });
  animated.push((t, dt, mix) => { skirtMat.emissiveIntensity = mix * 1.4; });
  box(0.02, 0.08, D, skirtMat, [-hw + 0.01, 0.04, 0]);
  box(0.02, 0.08, D, skirtMat, [hw - 0.01, 0.04, 0]);
  box(W, 0.08, 0.02, skirtMat, [0, 0.04, -hd + 0.01]);

  /* ---------- Төбедегі жарық ---------- */
  for (let z = -6; z <= 6; z += 3) {
    for (const x of [-3, 3]) {
      const p = beforeOnly(box(1.2, 0.04, 0.3, std({ color: "#fffbe8", emissive: new THREE.Color("#fff3c4"), emissiveIntensity: 0.9 }), [x, H - 0.03, z]));
      p.userData.kind = "lamp";
    }
  }
  const ledMat = new THREE.MeshBasicMaterial({ color: "#bff4ff" });
  [[-4.2, 0], [0, 0], [4.2, 0]].forEach(([x]) => afterOnly(box(0.05, 0.03, D - 1.2, ledMat.clone(), [x, H - 0.02, 0])));
  [-5, -1.5, 2, 5.5].forEach((z) => afterOnly(box(W - 1.2, 0.03, 0.05, ledMat.clone(), [0, H - 0.02, z])));
  // Нақыш жолағы (сол қабырға жоғарғы жағы)
  const strip = T.ornamentStrip(); strip.repeat.set(4, 1);
  afterOnly(plane(D - 2, 0.32, new THREE.MeshBasicMaterial({ map: strip, transparent: true }), [-hw + 0.02, H - 0.3, 0], Math.PI / 2));

  /* ---------- Тақта (алдыңғы қабырға) ---------- */
  box(5.4, 2.5, 0.08, std({ color: "#2b2b2b", metalness: 0.4, roughness: 0.4 }), [0, 2.05, -hd + 0.04]);
  beforeOnly(plane(5.2, 2.3, std({ map: T.chalkboard(), roughness: 0.95 }), [0, 2.05, -hd + 0.09]));
  const boardTex = T.smartBoard();
  afterOnly(plane(5.2, 2.3, new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false }), [0, 2.05, -hd + 0.1]));
  afterOnly(plane(5.8, 0.45, new THREE.MeshBasicMaterial({ map: T.signage("ЦИФРЛЫҚ АУДИТОРИЯ", "Білім · Инновация · Болашақ"), transparent: true }), [0, 3.35, -hd + 0.05]));
  // Оқытушы үстелі
  const wood = std({ color: "#8a6a48", roughness: 0.7 });
  lerpColors.push({ target: wood.color, a: new THREE.Color("#7a5a3a"), b: new THREE.Color("#d9c3a2") });
  box(1.8, 0.78, 0.8, wood, [-3.2, 0.39, -6.4]); addCollider(-3.2, -6.4, 1.8, 0.8);
  afterOnly(plane(1.6, 0.6, new THREE.MeshBasicMaterial({ map: T.deskScreen(99) }), [-3.2, 0.785, -6.4])).rotation.x = -Math.PI / 2;

  /* ---------- «Қазақ зиялылары» қабырғасы (сол) ---------- */
  afterOnly(plane(6.4, 0.5, new THREE.MeshBasicMaterial({ map: T.signage("ҚАЗАҚ ЗИЯЛЫЛАРЫ", "AI-интерактивті қабырға"), transparent: true }), [-hw + 0.03, 3.05, -2.2], Math.PI / 2));
  KA.content.figures.forEach((f, i) => {
    const z = -5.0 + i * 1.4;
    beforeOnly(plane(0.85, 1.13, std({ map: T.portrait(f, false) }), [-hw + 0.03, 2.05, z], Math.PI / 2));
    afterOnly(plane(1.0, 1.33, new THREE.MeshBasicMaterial({ map: T.portrait(f, true), toneMapped: false }), [-hw + 0.04, 2.1, z], Math.PI / 2));
  });

  /* ---------- AI-ми голограммасы + мотивациялық проекция ---------- */
  afterOnly(plane(3.8, 2.3, new THREE.MeshBasicMaterial({ color: "#06101f" }), [-hw + 0.02, 1.25, 3.2], Math.PI / 2));
  const nicheGlow = std({ color: "#06101f", emissive: new THREE.Color("#00d4ff"), emissiveIntensity: 1.2 });
  afterOnly(box(0.03, 0.03, 3.8, nicheGlow, [-hw + 0.03, 2.4, 3.2])); afterOnly(box(0.03, 0.03, 3.8, nicheGlow.clone(), [-hw + 0.03, 0.1, 3.2]));
  afterOnly(plane(3.6, 0.45, new THREE.MeshBasicMaterial({ map: T.motivation(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), [-hw + 0.035, 2.12, 3.2], Math.PI / 2));
  const holo = new THREE.Group(); holo.position.set(-5.35, 1.3, 3.2); group.add(holo);
  const pts = [];
  for (let i = 0; i < 2600; i++) {
    const side = i % 2 ? 1 : -1;
    let u = Math.random() * Math.PI * 2, v = Math.acos(2 * Math.random() - 1);
    const r = 0.32 * (0.85 + 0.15 * Math.sin(u * 6) * Math.sin(v * 5));
    let x = r * Math.sin(v) * Math.cos(u) * 0.9, y = r * Math.cos(v) * 0.75, z = r * Math.sin(v) * Math.sin(u) * 1.15;
    x = Math.abs(x) * side + side * 0.03;
    pts.push(x, y, z);
  }
  const holoGeo = new THREE.BufferGeometry(); holoGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const holoMat = new THREE.PointsMaterial({ color: "#00d4ff", size: 0.022, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  fadeAfter.push({ mat: holoMat, obj: null, base: 0.9 });
  const brain = new THREE.Points(holoGeo, holoMat); holo.add(brain);
  const ringMat = new THREE.MeshBasicMaterial({ color: "#00d4ff", transparent: true, opacity: 0.5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  fadeAfter.push({ mat: ringMat, obj: null, base: 0.5 });
  const rings = [0.45, 0.55].map((r, i) => { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.012, 64), ringMat); m.rotation.x = Math.PI / 2 + i * 0.4; holo.add(m); return m; });
  const beamMat = new THREE.MeshBasicMaterial({ color: "#00d4ff", transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  fadeAfter.push({ mat: beamMat, obj: null, base: 0.12 });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.12, 0.95, 32, 1, true), beamMat); beam.position.y = -0.62; holo.add(beam);
  afterOnly(box(0.36, 0.1, 0.36, std({ color: "#1a2333", metalness: 0.7, roughness: 0.3, emissive: new THREE.Color("#00d4ff"), emissiveIntensity: 0.5 }), [-5.35, 0.05, 3.2]));
  addCollider(-5.35, 3.2, 0.9, 0.9);
  animated.push((t) => { holo.rotation.y = t * 0.35; brain.position.y = Math.sin(t * 1.3) * 0.03; rings[0].rotation.z = t * 0.8; rings[1].rotation.z = -t * 0.6; });

  /* ---------- Терезелер және навигация (оң қабырға) ---------- */
  const glassMat = new THREE.MeshBasicMaterial({ color: "#cfe7ff" });
  lerpColors.push({ target: glassMat.color, a: new THREE.Color("#a9b3b8"), b: new THREE.Color("#d8f1ff") });
  const frameMat = std({ color: "#ddd" });
  lerpColors.push({ target: frameMat.color, a: new THREE.Color("#e8e2d0"), b: new THREE.Color("#2a3140") });
  [-0.2, 2.6, 5.4].forEach((z) => {
    plane(2.0, 1.9, glassMat, [hw - 0.02, 1.85, z], -Math.PI / 2);
    box(0.06, 2.0, 0.08, frameMat, [hw - 0.03, 1.85, z]);
    box(0.06, 0.08, 2.1, frameMat, [hw - 0.03, 1.85, z]);
    box(0.06, 0.08, 2.1, frameMat, [hw - 0.03, 2.85, z]);
    box(0.06, 0.08, 2.1, frameMat, [hw - 0.03, 0.85, z]);
  });
  const navCanvas = T.navDisplay(new Date());
  const navTex = T.tex(navCanvas);
  box(0.08, 2.2, 1.18, std({ color: "#111", metalness: 0.5, roughness: 0.3 }), [hw - 0.05, 1.75, -3.6]);
  afterOnly(plane(1.05, 2.1, new THREE.MeshBasicMaterial({ map: navTex, toneMapped: false }), [hw - 0.1, 1.75, -3.6], -Math.PI / 2));
  beforeOnly(plane(1.05, 2.1, std({ map: T.tex(T.noticeBoard()) }), [hw - 0.11, 1.75, -3.6], -Math.PI / 2));
  let navT = 0;
  animated.push((t, dt) => { navT += dt; if (navT > 5) { navT = 0; const c = T.navDisplay(new Date()); navCanvas.getContext("2d").drawImage(c, 0, 0); navTex.needsUpdate = true; } });

  /* ---------- Студенттік үстелдер (екі қатар) ---------- */
  const deskTop = std({ color: "#c9a77c", roughness: 0.6 });
  lerpColors.push({ target: deskTop.color, a: new THREE.Color("#8d6b45"), b: new THREE.Color("#d6dde6") });
  const metal = std({ color: "#555", metalness: 0.6, roughness: 0.4 });
  const seat = std({ color: "#3b4252" });
  lerpColors.push({ target: seat.color, a: new THREE.Color("#4b3a2a"), b: new THREE.Color("#1d2433") });
  let deskIdx = 0;
  for (const x of [-1.7, 1.7]) {
    for (let z = -4; z <= 3.2; z += 1.8) {
      box(1.5, 0.05, 0.75, deskTop, [x, 0.75, z]);
      [[-0.68, -0.32], [0.68, -0.32], [-0.68, 0.32], [0.68, 0.32]].forEach(([dx, dz]) => box(0.04, 0.73, 0.04, metal, [x + dx, 0.37, z + dz]));
      const scr = afterOnly(plane(1.1, 0.5, new THREE.MeshBasicMaterial({ map: T.deskScreen(deskIdx++), toneMapped: false }), [x, 0.778, z]));
      scr.rotation.x = -Math.PI / 2;
      // орындық
      box(0.5, 0.05, 0.45, seat, [x - 0.35, 0.46, z + 0.65]); box(0.5, 0.05, 0.45, seat, [x + 0.35, 0.46, z + 0.65]);
      box(0.5, 0.45, 0.04, seat, [x - 0.35, 0.7, z + 0.88]); box(0.5, 0.45, 0.04, seat, [x + 0.35, 0.7, z + 0.88]);
      addCollider(x, z + 0.25, 1.6, 1.45);
    }
  }

  /* ---------- Жарық ---------- */
  const hemi = new THREE.HemisphereLight("#ffffff", "#444444", 0.6); scene.add(hemi);
  const amb = new THREE.AmbientLight("#ffffff", 0.35); scene.add(amb);
  const sun = new THREE.DirectionalLight("#fff4dd", 0.5); sun.position.set(8, 6, 2); scene.add(sun);
  const accent = new THREE.PointLight("#00d4ff", 0, 14); accent.position.set(-3, 2.6, 0); scene.add(accent);
  const boardLight = new THREE.PointLight("#3fa9ff", 0, 9); boardLight.position.set(0, 2, -6.5); scene.add(boardLight);
  const tint = new THREE.Color("#bfe9ff"), tintTarget = new THREE.Color("#bfe9ff");
  const hemiA = new THREE.Color("#f3e2bd"), hemiB = new THREE.Color("#ffffff");

  /* ---------- Араластыру ---------- */
  let mix = 1;
  function setMix(m) {
    mix = m;
    fadeBefore.forEach((f) => { f.mat.opacity = f.base * (1 - m); if (f.obj) f.obj.visible = m < 0.995; });
    fadeAfter.forEach((f) => { f.mat.opacity = f.base * m; if (f.obj) f.obj.visible = m > 0.005; });
    holo.visible = m > 0.005;
    holo.scale.setScalar(0.4 + 0.6 * m);
    lerpColors.forEach((l) => l.target.copy(l.a).lerp(l.b, m));
    hemi.color.copy(hemiA).lerp(hemiB, m).lerp(tint, 0.35 * m);
    hemi.intensity = 0.42 + 0.12 * m;
    amb.intensity = 0.22 + 0.06 * m;
    accent.intensity = 0.9 * m; accent.color.copy(tint);
    boardLight.intensity = 1.2 * m;
  }

  function update(t, dt) {
    if (!tint.equals(tintTarget)) { tint.lerp(tintTarget, Math.min(1, dt * 2.5)); setMix(mix); }
    animated.forEach((fn) => fn(t, dt, mix));
  }
  function setTint(hex) { tintTarget.set(hex); }

  setMix(1);
  return {
    group, colliders, setMix, update, setTint,
    bounds: { minX: -hw + 0.35, maxX: hw - 0.35, minZ: -hd + 0.6, maxZ: hd - 0.35 },
    setVisible(v) { group.visible = v; hemi.visible = amb.visible = sun.visible = accent.visible = boardLight.visible = v; },
  };
};
