/* ==========================================================================
 * Интерактивті нүктелер (Hotspots): 3D нүкте → экрандағы жарқыраған батырма
 * ========================================================================== */
window.KA = window.KA || {};

KA.Hotspots = function (camera, layer, onOpen) {
  const items = KA.config.hotspots.map((h, i) => {
    const info = KA.content.hotspots[h.id];
    const el = document.createElement("button");
    el.className = "hotspot";
    el.type = "button";
    el.setAttribute("aria-label", info.title);
    el.innerHTML = `<span class="hs-ring"></span><span class="hs-ring hs-ring2"></span><span class="hs-dot">${i + 1}</span><span class="hs-label">${info.icon} ${info.short}</span>`;
    el.addEventListener("click", (e) => { e.stopPropagation(); onOpen(h.id); });
    el.addEventListener("pointerdown", (e) => e.stopPropagation());
    el.addEventListener("mouseenter", () => KA.Audio.hover());
    layer.appendChild(el);
    return { cfg: h, info, el, world: new THREE.Vector3().fromArray(h.pos), visited: false, dist: Infinity, onScreen: false };
  });

  const v = new THREE.Vector3(), camDir = new THREE.Vector3();
  let nearest = null;

  function usePhoto(photo) {
    items.forEach((it) => { it.world.copy(photo ? photo.uvToWorld(it.cfg.uv[0], it.cfg.uv[1]) : new THREE.Vector3().fromArray(it.cfg.pos)); });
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
      const on = facing > 0.05 && v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15;
      it.onScreen = on;
      if (!on) { it.el.style.opacity = "0"; it.el.style.pointerEvents = "none"; it.el.classList.remove("near"); return; }
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      const s = THREE.MathUtils.clamp(4.5 / Math.max(it.dist, 0.5), 0.6, 1.35);
      it.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s.toFixed(3)})`;
      it.el.style.opacity = "1"; it.el.style.pointerEvents = "auto";
      it.el.style.zIndex = String(1000 - Math.round(it.dist * 10));
      const score = it.dist * (2 - facing);
      if (it.dist < KA.config.interactDistance && facing > 0.75 && score < best) { best = score; nearest = it; }
    });
    items.forEach((it) => it.el.classList.toggle("near", it === nearest));
  }

  return {
    items, usePhoto, update,
    nearest: () => nearest,
    get: (id) => items.find((i) => i.cfg.id === id),
    markVisited(id) { const it = items.find((i) => i.cfg.id === id); if (it) { it.visited = true; it.el.classList.add("visited"); } },
    resetVisited() { items.forEach((it) => { it.visited = false; it.el.classList.remove("visited"); }); },
    setHidden(hidden) { layer.classList.toggle("hidden", hidden); },
  };
};
