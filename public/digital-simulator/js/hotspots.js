/* ==========================================================================
 * Интерактивті нүктелер: технологиялар (Hotspots) және локация порталдары.
 * 3D нүкте әр кадрда экранға проекцияланып, жарқыраған HTML батырмаға айналады.
 * ========================================================================== */
window.KA = window.KA || {};

KA.Hotspots = function (camera, layer, handlers) {
  let items = [];
  let nearest = null;
  const v = new THREE.Vector3(), camDir = new THREE.Vector3();

  function makeEl(kind, html, label) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = kind === "portal" ? "hotspot portal" : "hotspot";
    el.setAttribute("aria-label", label);
    el.innerHTML = html;
    el.addEventListener("pointerdown", (e) => e.stopPropagation());
    el.addEventListener("mouseenter", () => KA.Audio.hover());
    layer.appendChild(el);
    return el;
  }

  /* Локация ауысқанда маркерлерді қайта құру.
   * toWorld(spot) — spot-тың 3D нүктесін қайтарады (uv немесе pos бойынша). */
  function build(scene, toWorld, visited) {
    layer.innerHTML = "";
    items = [];
    nearest = null;
    scene.spots.forEach((s, i) => {
      const info = KA.content.hotspots[s.id];
      const el = makeEl("spot",
        `<span class="hs-ring"></span><span class="hs-ring hs-ring2"></span><span class="hs-dot">${i + 1}</span><span class="hs-label">${info.icon} ${info.short}</span>`,
        info.title);
      const it = { kind: "spot", cfg: s, info, el, world: toWorld(s), dist: Infinity };
      if (visited.has(s.id)) el.classList.add("visited");
      el.addEventListener("click", (e) => { e.stopPropagation(); handlers.onSpot(it); });
      items.push(it);
    });
    (scene.portals || []).forEach((p) => {
      const target = KA.config.scenes.find((s) => s.id === p.to);
      const el = makeEl("portal",
        `<span class="pt-arrow">➜</span><span class="pt-label">${target.icon} ${p.label}</span>`,
        `${p.label} — ${target.name}`);
      const it = { kind: "portal", cfg: p, target, el, world: toWorld(p), dist: Infinity };
      el.addEventListener("click", (e) => { e.stopPropagation(); handlers.onPortal(it); });
      items.push(it);
    });
  }

  function update() {
    const w = layer.clientWidth, h = layer.clientHeight;
    camera.getWorldDirection(camDir);
    nearest = null;
    let best = Infinity;
    items.forEach((it) => {
      v.copy(it.world).sub(camera.position);
      it.dist = v.length();
      const facing = v.normalize().dot(camDir);
      v.copy(it.world).project(camera);
      const on = facing > 0.05 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      if (!on) { it.el.style.opacity = "0"; it.el.style.pointerEvents = "none"; it.el.classList.remove("near"); return; }
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      const s = THREE.MathUtils.clamp(5 / Math.max(it.dist, 0.5), 0.75, 1.25);
      it.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${s.toFixed(3)})`;
      it.el.style.opacity = "1"; it.el.style.pointerEvents = "auto";
      it.el.style.zIndex = String(1000 - Math.round(it.dist * 10));
      // Ең жақын әрі экран ортасына жақын нысан — E пернесімен ашылады
      const center = Math.hypot(v.x, v.y);
      const score = center + it.dist * 0.01;
      if (center < 0.35 && score < best) { best = score; nearest = it; }
    });
    items.forEach((it) => it.el.classList.toggle("near", it === nearest));
  }

  return {
    build, update,
    nearest: () => nearest,
    items: () => items.slice(),
    spots: () => items.filter((i) => i.kind === "spot"),
    get: (id) => items.find((i) => i.kind === "spot" && i.cfg.id === id),
    markVisited(id) { const it = items.find((i) => i.kind === "spot" && i.cfg.id === id); if (it) it.el.classList.add("visited"); },
  };
};
