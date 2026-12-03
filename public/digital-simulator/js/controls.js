/* ==========================================================================
 * Бірінші тұлғадан басқару: пернетақта, тінтуір (drag / pointer lock),
 * сенсорлық HUD батырмалары, head-bobbing, соқтығысу, камераны ұшыру (flyTo)
 * ========================================================================== */
window.KA = window.KA || {};

KA.Controls = function (camera, dom) {
  const M = KA.config.move;
  let S = Object.assign({ x: 0, y: 1.6, z: 0, yaw: 0, pitch: 0 }, KA.config.start);
  camera.rotation.order = "YXZ";

  const state = {
    pos: new THREE.Vector3(S.x, S.y, S.z), yaw: S.yaw, pitch: S.pitch,
    vel: new THREE.Vector3(), bob: 0, stepPhase: 0,
  };
  const keys = new Set();      // пернетақта
  const virt = new Set();      // экрандағы батырмалар
  let bounds = { minX: -5, maxX: 5, minZ: -7, maxZ: 7 }, colliders = [];
  let enabled = true, tween = null;
  const api = { onStep: null, onDragEnd: null, enabled: true };

  const KEYMAP = {
    KeyW: "fwd", ArrowUp: "fwd", KeyS: "back", ArrowDown: "back",
    KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
    ShiftLeft: "run", ShiftRight: "run",
  };
  const has = (a) => keys.has(a) || virt.has(a);
  const isTyping = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);

  window.addEventListener("keydown", (e) => {
    if (isTyping(e)) return;
    const a = KEYMAP[e.code];
    if (a) { keys.add(a); if (enabled && e.code.startsWith("Arrow")) e.preventDefault(); }
  });
  window.addEventListener("keyup", (e) => { const a = KEYMAP[e.code]; if (a) keys.delete(a); });
  window.addEventListener("blur", () => { keys.clear(); virt.clear(); });

  /* ---- Тінтуір / саусақпен қарау ---- */
  let drag = null;
  dom.addEventListener("pointerdown", (e) => {
    if (!enabled) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
    dom.setPointerCapture(e.pointerId);
  });
  dom.addEventListener("pointermove", (e) => {
    if (document.pointerLockElement === dom) { look(e.movementX, e.movementY, 0.0025); return; }
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 6) drag.moved = true;
    look(dx, dy, e.pointerType === "touch" ? 0.006 : 0.0042);
  });
  const endDrag = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const wasClick = !drag.moved;
    drag = null;
    if (api.onDragEnd) api.onDragEnd(e, wasClick);
  };
  dom.addEventListener("pointerup", endDrag);
  dom.addEventListener("pointercancel", endDrag);
  dom.addEventListener("dblclick", () => { if (enabled && dom.requestPointerLock && matchMedia("(pointer: fine)").matches) dom.requestPointerLock(); });

  function look(dx, dy, s) {
    if (!enabled || tween) return;
    state.yaw -= dx * s;
    state.pitch = THREE.MathUtils.clamp(state.pitch - dy * s, -1.2, 1.2);
  }

  function collide(p) {
    const r = M.radius;
    p.x = THREE.MathUtils.clamp(p.x, bounds.minX, bounds.maxX);
    p.z = THREE.MathUtils.clamp(p.z, bounds.minZ, bounds.maxZ);
    for (const c of colliders) {
      const minX = c.minX - r, maxX = c.maxX + r, minZ = c.minZ - r, maxZ = c.maxZ + r;
      if (p.x > minX && p.x < maxX && p.z > minZ && p.z < maxZ) {
        const pen = [p.x - minX, maxX - p.x, p.z - minZ, maxZ - p.z];
        const i = pen.indexOf(Math.min(...pen));
        if (i === 0) p.x = minX; else if (i === 1) p.x = maxX; else if (i === 2) p.z = minZ; else p.z = maxZ;
      }
    }
  }

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function angleTo(from, to) { let d = (to - from) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return from + d; }

  api.flyTo = function (pos, lookAt, dur) {
    return new Promise((resolve) => {
      const to = new THREE.Vector3().fromArray(pos);
      const dir = new THREE.Vector3().fromArray(lookAt).sub(to);
      const yaw = Math.atan2(-dir.x, -dir.z);
      const pitch = Math.atan2(dir.y, Math.hypot(dir.x, dir.z));
      tween = {
        t: 0, dur: dur || 1.1, resolve,
        from: { pos: state.pos.clone(), yaw: state.yaw, pitch: state.pitch },
        to: { pos: to, yaw: angleTo(state.yaw, yaw), pitch: THREE.MathUtils.clamp(pitch, -1.2, 1.2) },
      };
    });
  };
  api.reset = function () {
    return api.flyTo([S.x, S.y, S.z], [S.x - Math.sin(S.yaw), S.y + Math.sin(S.pitch), S.z - Math.cos(S.yaw)], 1.0);
  };
  api.setStart = function (s, jump) { S = Object.assign({}, s); if (jump) { state.pos.set(S.x, S.y, S.z); state.yaw = S.yaw; state.pitch = S.pitch; state.vel.set(0, 0, 0); } };
  api.setWorld = function (b, cols) { bounds = b; colliders = cols || []; collide(state.pos); };
  api.press = function (action, down) { if (down) virt.add(action); else virt.delete(action); };
  api.setEnabled = function (v) { enabled = v; api.enabled = v; if (!v) { keys.clear(); virt.clear(); drag = null; if (document.pointerLockElement) document.exitPointerLock(); } };
  api.state = state;

  api.update = function (dt) {
    if (tween) {
      tween.t += dt / tween.dur;
      const k = ease(Math.min(1, tween.t));
      state.pos.lerpVectors(tween.from.pos, tween.to.pos, k);
      state.yaw = tween.from.yaw + (tween.to.yaw - tween.from.yaw) * k;
      state.pitch = tween.from.pitch + (tween.to.pitch - tween.from.pitch) * k;
      state.bob *= 0.9;
      if (tween.t >= 1) { const r = tween.resolve; tween = null; r(); }
    } else if (enabled) {
      if (has("turnL")) state.yaw += M.turn * dt;
      if (has("turnR")) state.yaw -= M.turn * dt;
      if (has("lookU")) state.pitch = Math.min(1.2, state.pitch + M.turn * 0.6 * dt);
      if (has("lookD")) state.pitch = Math.max(-1.2, state.pitch - M.turn * 0.6 * dt);

      const f = (has("fwd") ? 1 : 0) - (has("back") ? 1 : 0);
      const s = (has("right") ? 1 : 0) - (has("left") ? 1 : 0);
      const run = has("run");
      const speed = run ? M.run : M.walk;
      const wish = new THREE.Vector3(
        -Math.sin(state.yaw) * f + Math.cos(state.yaw) * s, 0,
        -Math.cos(state.yaw) * f - Math.sin(state.yaw) * s
      );
      if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed);
      state.vel.lerp(wish, Math.min(1, dt * 10));
      const before = state.pos.clone();
      state.pos.addScaledVector(state.vel, dt);
      collide(state.pos);
      const moved = before.distanceTo(state.pos);
      if (moved > 0.0005) {
        state.bob += moved * M.bobFreq * Math.PI;
        state.stepPhase += moved;
        const stride = run ? 0.85 : 0.7;
        if (state.stepPhase > stride) { state.stepPhase = 0; if (api.onStep) api.onStep(run); }
      } else {
        state.bob += (Math.round(state.bob / Math.PI) * Math.PI - state.bob) * Math.min(1, dt * 6);
      }
    }
    const bobY = Math.abs(Math.sin(state.bob)) * M.bobAmp * 1.6 - M.bobAmp * 0.8;
    const bobX = Math.sin(state.bob) * M.bobAmp * 0.5;
    camera.position.set(
      state.pos.x + Math.cos(state.yaw) * bobX, state.pos.y + bobY, state.pos.z - Math.sin(state.yaw) * bobX
    );
    camera.rotation.set(state.pitch, state.yaw, Math.sin(state.bob) * 0.004);
  };

  api.isMoving = () => state.vel.lengthSq() > 0.01;
  api.isFlying = () => !!tween;
  return api;
};
