import * as THREE from "three";
import { XRControllerModelFactory } from "three/examples/jsm/webxr/XRControllerModelFactory.js";
import { XRHandModelFactory } from "three/examples/jsm/webxr/XRHandModelFactory.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { SchoolAudio } from "./audio";
import { loadAssets } from "./assets";
import { roundRect, wrapText } from "./kit";
import { TextureLibrary, yieldToBrowser, type TexName } from "./textures";
import { SchoolWorld, type Door, type Interactable } from "./world";
import { VR_STEPS, VR_STUDENT_NAME } from "@/lib/vr/scenario";
import type { DialogView, EngineCallbacks, EngineHandle, QualityTier, ZoneId } from "./types";

/**
 * VR school engine: renderer + WebXR session, three input modes
 *   desktop  — drag to look, WASD / arrows, click to walk or use objects, E = use
 *   mobile   — drag to look, on-screen joystick, tap to walk or use objects
 *   VR       — Meta Quest controllers or hands: point + trigger/pinch to use objects,
 *              touch objects directly with the index fingertip (hand tracking),
 *              point at the floor + trigger/pinch to teleport, thumbstick to snap-turn
 * and the first pedagogical situation (dialogue with Әлия).
 */

const EYE = 1.62;
const SPEED = 1.9;
const TELEPORT_MAX = 12;
/** Direction towards the sun (morning, from the south-west). */
const SUN_DIR = new THREE.Vector3(-28, 30, 22).normalize();

interface TierSpec { pixelRatio: number; shadows: number; ao: boolean; texture: number }
const TIERS: Record<QualityTier, TierSpec> = {
  high: { pixelRatio: 1.5, shadows: 2048, ao: true, texture: 1024 },
  medium: { pixelRatio: 1.25, shadows: 1024, ao: false, texture: 512 },
  low: { pixelRatio: 1, shadows: 0, ao: false, texture: 512 },
};
/** Lighting per zone: exposure, environment strength, sun, sky fill and the two interior fill lights. */
const LIGHTING: Record<ZoneId, { exposure: number; env: number; sun: number; hemi: number; fill: number }> = {
  yard: { exposure: 1.0, env: 1.0, sun: 3.2, hemi: 0.55, fill: 0 },
  corridor: { exposure: 1.0, env: 0.6, sun: 3.2, hemi: 0.25, fill: 6 },
  classroom: { exposure: 0.95, env: 0.5, sun: 3.2, hemi: 0.25, fill: 4 },
};
const TEXTURES: TexName[] = ["grass", "paving", "concrete", "facade", "plaster", "fabric", "porcelain", "ceiling", "panel", "veneer", "parquet", "laminate", "brushed", "knit", "hair", "leather"];

const defaultTier = (): QualityTier => {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (coarse) return mem >= 6 ? "medium" : "low";
  return mem >= 4 ? "high" : "medium";
};

interface PanelButton { rect: [number, number, number, number]; action: () => void; mesh?: THREE.Mesh }

export async function createEngine(container: HTMLElement, cb: EngineCallbacks): Promise<EngineHandle> {
  cb.onProgress(0.05, "Қаріптер жүктелуде");
  await Promise.race([
    Promise.all(['600 40px "Noto Sans"', '500 40px "Noto Sans"', '400 40px "Noto Sans"', '600 40px "Noto Serif"'].map((f) => document.fonts.load(f, "ӘҒҚҢӨҰҮҺІ"))),
    new Promise((r) => setTimeout(r, 2000)),
  ]).catch(() => undefined);

  cb.onProgress(0.12, "3D қозғалтқыш іске қосылуда");
  let tier: QualityTier = defaultTier();
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, TIERS[tier].pixelRatio));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.info.autoReset = false; // the AO composer renders several passes per frame
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType("local-floor");
  renderer.xr.setFoveation(1);
  renderer.domElement.style.display = "block";
  renderer.domElement.style.touchAction = "none";
  renderer.domElement.setAttribute("aria-label", "3D виртуалды мектеп");
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#BFD9EE");
  const camera = new THREE.PerspectiveCamera(68, container.clientWidth / Math.max(1, container.clientHeight), 0.05, 600);
  camera.position.set(0, EYE, 0);
  const rig = new THREE.Group();
  // start in the classroom aisle just in front of Әлия's desk, facing her (≈1.4 m away)
  const START_YAW = 2.48;
  rig.position.set(-8.45, 0, -6.25);
  rig.rotation.y = START_YAW;
  rig.add(camera);
  scene.add(rig);

  // ── light: one shadow-casting sun, sky fill, image-based lighting, two interior fills ──
  const hemi = new THREE.HemisphereLight("#DCE9F7", "#8C7F69", LIGHTING.yard.hemi);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#FFEBD0", LIGHTING.yard.sun);
  sun.castShadow = TIERS[tier].shadows > 0;
  sun.shadow.mapSize.set(TIERS[tier].shadows || 512, TIERS[tier].shadows || 512);
  const SH = 12;
  Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 1, far: 90 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const fills = [0, 1].map(() => {
    const l = new THREE.PointLight("#FFF3E2", 0, 9, 2);
    scene.add(l);
    return l;
  });
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const skyEnv = pmrem.fromScene(skyEnvScene(), 0.02).texture;
  pmrem.dispose();
  scene.environment = skyEnv;

  const audio = new SchoolAudio(camera);
  let infoTimer = 0;
  const info = (text: string) => {
    cb.onHint(text);
    infoTimer = 6;
    if (inXR) showFloatLabel(text, 6);
  };

  cb.onProgress(0.18, "Материалдар (PBR текстуралар)");
  const tex = new TextureLibrary(TIERS[tier].texture, renderer.capabilities.getMaxAnisotropy() >= 8 ? 8 : 4);
  await tex.preload(TEXTURES, (i, n) => cb.onProgress(0.18 + (0.37 * i) / n, "Материалдар (PBR текстуралар)"));

  cb.onProgress(0.56, "3D модельдер (GLB)");
  const assets = await loadAssets((l) => cb.onProgress(0.58, l));

  // ── scenario state ──
  let scenarioRaised = false;
  let scenarioDone = false;
  let classroomTime = 0;
  let dialogOpen = false;
  let step = 0;
  let answers: string[] = [];
  let phase: "ask" | "answer" | "result" = "ask";
  let result: DialogView["result"] = null;

  const world = new SchoolWorld(
    {
      audio,
      info,
      onBoardChange: (on) => {
        const looks = on ? (["Idle", "Writing", "LookingAround", "Writing", "Idle"] as const) : (["Writing", "LookingAround", "Writing", "Talking", "Idle"] as const);
        world.seated.forEach((s, i) => {
          if (s === world.alia && (scenarioRaised || dialogOpen)) return;
          if (i > 0) s.setUpper(looks[(i - 1) % looks.length]);
        });
        info(on ? "Интерактивті тақта қосылды. «▶» батырмасымен слайдтарды ауыстырыңыз." : "Тақта өшірілді.");
      },
      onTalk: () => openDialog(),
      onDoorOpened: (door) => walkThrough(door),
    },
    assets,
    tex,
  );
  scene.add(world.root);

  cb.onProgress(0.62, "Мектеп ғимараты салынуда");
  world.buildYard();
  audio.ambient("wind", 0.12);
  await yieldToBrowser();
  cb.onProgress(0.75, "Дәліз бен сынып салынуда");
  world.ensureCorridor();
  await yieldToBrowser();
  cb.onProgress(0.8, "Сынып салынуда");
  world.ensureClassroom();
  await yieldToBrowser();

  // post-processing: ground-truth ambient occlusion (high tier, flat screen only)
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 1, 1);
  gtao.blendIntensity = 0.85;
  gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 12 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  // only opaque, visible meshes write to the AO G-buffer (no decals, glass, hitboxes or sprites)
  const aoHidden: THREE.Object3D[] = [];
  const gtaoAny = gtao as unknown as { overrideVisibility(): void; restoreVisibility(): void };
  gtaoAny.overrideVisibility = () => {
    scene.traverseVisible((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if ((o as THREE.Line).isLine || (o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite || (m && !Array.isArray(m) && (m.transparent || !m.visible || !m.depthWrite))) aoHidden.push(o);
    });
    for (const o of aoHidden) o.visible = false;
  };
  gtaoAny.restoreVisibility = () => {
    for (const o of aoHidden) o.visible = true;
    aoHidden.length = 0;
  };
  composer.addPass(gtao);
  composer.addPass(new OutputPass());

  // Compile every shader now, behind the loading screen: otherwise the first frame (and the first
  // look into the classroom) freezes the page while the GPU driver compiles them.
  cb.onProgress(0.86, "Шейдерлер дайындалуда");
  for (const g of Object.values(world.groups)) g.visible = true;
  await renderer.compileAsync(scene, camera).catch(() => undefined);
  await yieldToBrowser();
  const warm = (env: THREE.Texture) => {
    scene.environment = env;
    if (TIERS[tier].ao) composer.render(0.016);
    else renderer.render(scene, camera);
  };
  warm(roomEnv);
  await yieldToBrowser();
  warm(skyEnv);
  world.groups.classroom.visible = false;

  // ── pointer, hover and labels ──────────────────────────────────────────
  const raycaster = new THREE.Raycaster();
  raycaster.far = 40;
  const owner = new Map<THREE.Object3D, Interactable>();
  let ownerCount = -1;
  const ownerOf = (o: THREE.Object3D | null): Interactable | null => {
    if (ownerCount !== world.interactables.length) {
      owner.clear();
      for (const it of world.interactables) for (const t of it.targets) owner.set(t, it);
      ownerCount = world.interactables.length;
    }
    for (let p = o; p; p = p.parent) {
      const it = owner.get(p);
      if (it) return it;
    }
    return null;
  };
  const visibleDeep = (o: THREE.Object3D) => {
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  };
  const panelButtons: PanelButton[] = [];
  const rayTargets = () => {
    const list: THREE.Object3D[] = [];
    for (const b of panelButtons) if (b.mesh) list.push(b.mesh);
    for (const it of world.interactables) for (const t of it.targets) list.push(t);
    list.push(...world.floors, ...world.solids);
    return list;
  };

  const feet = () => {
    const v = new THREE.Vector3();
    camera.getWorldPosition(v);
    v.y = 0;
    return v;
  };

  type Hit = { kind: "panel"; button: PanelButton; point: THREE.Vector3; distance: number } | { kind: "item"; item: Interactable; point: THREE.Vector3; distance: number; inRange: boolean } | { kind: "floor"; point: THREE.Vector3; distance: number; valid: boolean } | { kind: "none"; distance: number };

  const pick = (): Hit => {
    const hits = raycaster.intersectObjects(rayTargets(), true);
    for (const h of hits) {
      if (!visibleDeep(h.object)) continue;
      const btn = panelButtons.find((b) => b.mesh === h.object);
      if (btn) return { kind: "panel", button: btn, point: h.point, distance: h.distance };
      const item = ownerOf(h.object);
      if (item) {
        if (item.enabled && !item.enabled()) continue;
        const f = feet();
        const d = Math.hypot(h.point.x - f.x, h.point.z - f.z);
        return { kind: "item", item, point: h.point, distance: h.distance, inRange: d <= item.range };
      }
      if (world.floors.includes(h.object)) {
        const valid = h.distance <= TELEPORT_MAX && world.canStand(h.point.x, h.point.z);
        return { kind: "floor", point: h.point, distance: h.distance, valid };
      }
      return { kind: "none", distance: h.distance };
    }
    return { kind: "none", distance: 6 };
  };

  // gold hover marker
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.055, 4), new THREE.MeshBasicMaterial({ color: "#E1CEA4", depthTest: false, transparent: true }));
  marker.renderOrder = 20;
  marker.visible = false;
  scene.add(marker);
  // teleport reticle
  const reticle = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#B6975B", transparent: true, opacity: 0.85, depthWrite: false }));
  reticle.visible = false;
  scene.add(reticle);
  // floating label (used in VR for hover names and info)
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 1024;
  labelCanvas.height = 192;
  const labelTex = new THREE.CanvasTexture(labelCanvas);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.17), new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, depthTest: false }));
  label.renderOrder = 21;
  label.visible = false;
  scene.add(label);
  let labelText = "";
  let labelTimer = 0;
  const drawLabel = (text: string) => {
    if (text === labelText) return;
    labelText = text;
    const ctx = labelCanvas.getContext("2d")!;
    ctx.clearRect(0, 0, 1024, 192);
    ctx.fillStyle = "rgba(24,59,49,0.92)";
    roundRect(ctx, 4, 4, 1016, 184, 40);
    ctx.fill();
    ctx.strokeStyle = "#B6975B";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#F2EDE2";
    ctx.font = '500 40px "Noto Sans", Arial';
    ctx.textAlign = "center";
    const lines: string[] = [];
    let line = "";
    for (const w of text.split(" ")) {
      const t = line ? `${line} ${w}` : w;
      if (ctx.measureText(t).width > 950 && line) {
        lines.push(line);
        line = w;
      } else line = t;
    }
    lines.push(line);
    const shown = lines.slice(0, 3);
    const lh = 48;
    shown.forEach((l, i) => ctx.fillText(l, 512, 96 - ((shown.length - 1) * lh) / 2 + i * lh + 14));
    labelTex.needsUpdate = true;
  };
  function showFloatLabel(text: string, seconds: number) {
    drawLabel(text);
    labelTimer = seconds;
    const head = new THREE.Vector3();
    const dir = new THREE.Vector3();
    camera.getWorldPosition(head);
    camera.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();
    label.position.copy(head).addScaledVector(dir, 1.1);
    label.position.y = head.y - 0.35;
    label.lookAt(head);
    label.visible = true;
  }

  // ── desktop / mobile input ────────────────────────────────────────────
  const el = renderer.domElement;
  const pointer = new THREE.Vector2();
  let yaw = START_YAW;
  let pitch = -0.3; // look down a little at Әлия on start
  let down: { x: number; y: number; id: number; moved: boolean } | null = null;
  let autoWalk: THREE.Vector3 | null = null;
  const keys = new Set<string>();
  const joy = { x: 0, y: 0 };
  let hover: Hit = { kind: "none", distance: 0 };
  let inXR = false;
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  const setPointer = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  const updateHover = () => {
    raycaster.setFromCamera(pointer, camera);
    hover = pick();
    const it = hover.kind === "item" ? hover.item : null;
    el.style.cursor = it || (hover.kind === "floor" && hover.valid) ? "pointer" : down ? "grabbing" : "grab";
    if (infoTimer <= 0) cb.onHint(it ? (hover.kind === "item" && hover.inRange ? it.label() : `${it.label()} · жақынырақ келіңіз`) : null);
    marker.visible = !!it;
    if (hover.kind === "item") placeMarker(hover.point);
  };
  const placeMarker = (p: THREE.Vector3) => {
    marker.position.copy(p);
    marker.quaternion.copy(camera.getWorldQuaternion(new THREE.Quaternion()));
  };
  const activate = (h: Hit) => {
    if (h.kind === "panel") {
      audio.uiSound("click", 0.4);
      h.button.action();
    } else if (h.kind === "item") {
      if (h.inRange) {
        audio.uiSound("click", 0.35);
        h.item.onSelect();
      } else {
        info(`${h.item.label()}: жақынырақ келіңіз.`);
        const f = feet();
        const dir = new THREE.Vector3(h.point.x - f.x, 0, h.point.z - f.z);
        const dist = dir.length();
        dir.normalize();
        const t = f.clone().addScaledVector(dir, Math.max(0, dist - h.item.range * 0.7));
        if (world.canStand(t.x, t.z)) autoWalk = t;
      }
    } else if (h.kind === "floor" && h.valid) {
      autoWalk = h.point.clone();
      autoWalk.y = 0;
    }
  };

  const onDown = (e: PointerEvent) => {
    void audio.resume();
    if (inXR) return;
    down = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
    el.setPointerCapture(e.pointerId);
    setPointer(e);
  };
  const onMove = (e: PointerEvent) => {
    if (inXR) return;
    if (down && e.pointerId === down.id) {
      const dx = e.clientX - down.x;
      const dy = e.clientY - down.y;
      if (!down.moved && Math.hypot(dx, dy) > 6) down.moved = true;
      if (down.moved) {
        const k = coarse ? 0.006 : 0.0042;
        yaw -= dx * k;
        pitch = Math.max(-1.2, Math.min(1.2, pitch - dy * k));
        down.x = e.clientX;
        down.y = e.clientY;
      }
      return;
    }
    if (e.pointerType === "mouse") {
      setPointer(e);
      updateHover();
    }
  };
  const onUp = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    const wasClick = !down.moved;
    down = null;
    if (wasClick && !inXR) {
      setPointer(e);
      updateHover();
      activate(hover);
    }
  };
  const onKey = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest?.("input,textarea,select,[role=dialog]")) return;
    const k = e.key.toLowerCase();
    // Enter on a focused HUD button belongs to that button
    if (k === "enter" && target?.closest?.("button")) return;
    if (e.type === "keydown") {
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(k)) {
        keys.add(k);
        autoWalk = null;
        doorWalk = null;
        e.preventDefault();
      }
      if ((k === "e" || k === "enter") && !dialogOpen) interactCenter();
    } else keys.delete(k);
  };
  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);

  function interactCenter() {
    pointer.set(0, 0);
    raycaster.setFromCamera(pointer, camera);
    const h = pick();
    if (h.kind === "item" || h.kind === "panel") activate(h);
    else info("Алдыңызда әрекет ететін зат жоқ. Нысанды экран ортасына келтіріңіз.");
  }

  const tryMove = (dx: number, dz: number) => {
    const p = rig.position;
    if (world.canStand(p.x + dx, p.z + dz)) {
      p.x += dx;
      p.z += dz;
      return true;
    }
    if (world.canStand(p.x + dx, p.z)) {
      p.x += dx;
      return true;
    }
    if (world.canStand(p.x, p.z + dz)) {
      p.z += dz;
      return true;
    }
    return false;
  };

  // ── XR controllers & hands ────────────────────────────────────────────
  const controllerFactory = new XRControllerModelFactory();
  const handFactory = new XRHandModelFactory();
  const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);
  const controllers = [0, 1].map((i) => {
    const c = renderer.xr.getController(i);
    const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: "#E1CEA4", transparent: true, opacity: 0.85 }));
    line.scale.z = 3;
    c.add(line);
    const state = { controller: c, line, source: null as XRInputSource | null, hit: { kind: "none", distance: 3 } as Hit, turnReady: true };
    c.addEventListener("connected", (e) => {
      state.source = (e as unknown as { data: XRInputSource }).data;
      line.visible = state.source.targetRayMode === "tracked-pointer";
    });
    c.addEventListener("disconnected", () => {
      state.source = null;
    });
    c.addEventListener("selectend", () => {
      const h = state.hit;
      if (h.kind === "floor" && h.valid) teleport(h.point);
      else activate(h);
    });
    rig.add(c);
    const grip = renderer.xr.getControllerGrip(i);
    grip.add(controllerFactory.createControllerModel(grip));
    rig.add(grip);
    const hand = renderer.xr.getHand(i);
    hand.add(handFactory.createHandModel(hand, "spheres", { primitive: "sphere" }));
    rig.add(hand);
    return state;
  });
  const tmpMat = new THREE.Matrix4();
  let movedOnce = false;

  // ── direct touch: the index fingertip presses panel buttons and objects ──
  // A press fires when the fingertip enters a button or object; the finger must then
  // move away from everything before it can press again (no double presses when the
  // dialog redraws under the finger).
  type TouchState = { touching: boolean };
  const hands = [0, 1].map((i) => ({ hand: renderer.xr.getHand(i), state: { touching: false } as TouchState }));
  const tipPos = new THREE.Vector3();
  const tmpLocal = new THREE.Vector3();
  const touchBox = new THREE.Box3();
  const TOUCH_PAD = 0.015;
  const RELEASE_PAD = 0.045;
  let touchCooldown = 0;

  function touchedAt(p: THREE.Vector3, pad: number): Hit | null {
    if (panel.visible) {
      for (const b of panelButtons) {
        if (!b.mesh) continue;
        tmpLocal.copy(p);
        b.mesh.worldToLocal(tmpLocal);
        const g = (b.mesh.geometry as THREE.PlaneGeometry).parameters;
        if (Math.abs(tmpLocal.z) < 0.03 + pad && Math.abs(tmpLocal.x) <= g.width / 2 + pad && Math.abs(tmpLocal.y) <= g.height / 2 + pad) {
          return { kind: "panel", button: b, point: p.clone(), distance: 0 };
        }
      }
    }
    for (const it of world.interactables) {
      if (it.enabled && !it.enabled()) continue;
      for (const t of it.targets) {
        if (!visibleDeep(t)) continue;
        touchBox.setFromObject(t);
        if (touchBox.isEmpty()) continue;
        touchBox.expandByScalar(pad);
        if (touchBox.containsPoint(p)) return { kind: "item", item: it, point: p.clone(), distance: 0, inRange: true };
      }
    }
    return null;
  }

  /** One fingertip sample; returns what was pressed (for tests), if anything. */
  function fingerTouch(st: TouchState, p: THREE.Vector3): Hit | null {
    if (st.touching) {
      if (!touchedAt(p, RELEASE_PAD)) st.touching = false;
      return null;
    }
    const hit = touchedAt(p, TOUCH_PAD);
    if (!hit) return null;
    st.touching = true;
    if (touchCooldown > 0) return null;
    touchCooldown = 0.5;
    if (hit.kind === "item") {
      placeMarker(hit.point);
      marker.visible = true;
    }
    activate(hit);
    return hit;
  }

  function updateTouch(dt: number) {
    touchCooldown -= dt;
    for (const h of hands) {
      const tip = (h.hand as unknown as { joints?: Record<string, THREE.Object3D> }).joints?.["index-finger-tip"];
      if (!tip || !tip.visible) {
        h.state.touching = false;
        continue;
      }
      tip.getWorldPosition(tipPos);
      fingerTouch(h.state, tipPos);
    }
  }

  /** VR walking: collisions are checked at the head position (the rig origin can be anywhere in the play area). */
  function xrMove(dx: number, dz: number) {
    const h = new THREE.Vector3();
    camera.getWorldPosition(h);
    if (world.canStand(h.x + dx, h.z + dz)) {
      rig.position.x += dx;
      rig.position.z += dz;
    } else if (world.canStand(h.x + dx, h.z)) rig.position.x += dx;
    else if (world.canStand(h.x, h.z + dz)) rig.position.z += dz;
  }
  function teleport(p: THREE.Vector3) {
    const head = new THREE.Vector3();
    camera.getWorldPosition(head);
    rig.position.x += p.x - head.x;
    rig.position.z += p.z - head.z;
    audio.uiSound("click", 0.25);
  }
  function snapTurn(dir: number) {
    const head = new THREE.Vector3();
    camera.getWorldPosition(head);
    const a = (-dir * Math.PI) / 6;
    const off = rig.position.clone().sub(head);
    off.applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
    rig.position.copy(head).add(off);
    rig.position.y = 0;
    rig.rotation.y += a;
  }

  renderer.xr.addEventListener("sessionstart", () => {
    inXR = true;
    // desktop eye height/pitch are replaced by the headset pose
    camera.position.set(0, 0, 0);
    camera.rotation.set(0, 0, 0);
    reticle.visible = false;
    doorWalk = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    cb.onXrChange(true);
    window.setTimeout(() => inXR && showFloatLabel("Шекара ішінде жаяу жүре аласыз. Алыс жүру: джойстикті алға итеріңіз немесе бүйір (grip) батырманы басып тұрыңыз. Оң джойстик — бұрылу.", 10), 1200);
    if (dialogOpen) {
      cb.onDialog(null);
      drawPanel(true);
    }
    void audio.resume();
  });
  renderer.xr.addEventListener("sessionend", () => {
    inXR = false;
    camera.position.set(0, EYE, 0);
    pitch = 0;
    renderer.shadowMap.autoUpdate = true;
    label.visible = false;
    reticle.visible = false;
    panel.visible = false;
    clearPanelButtons();
    cb.onXrChange(false);
    if (dialogOpen) cb.onDialog(view());
    resize();
  });

  // ── dialogue (Әлия) ───────────────────────────────────────────────────
  const panel = new THREE.Group();
  panel.visible = false;
  scene.add(panel);
  const PW = 1.2;
  const PH = 0.9;
  const CW = 1200;
  const CH = 900;
  const panelCanvas = document.createElement("canvas");
  panelCanvas.width = CW;
  panelCanvas.height = CH;
  const panelTex = new THREE.CanvasTexture(panelCanvas);
  panelTex.colorSpace = THREE.SRGBColorSpace;
  const panelMesh = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: panelTex, transparent: true }));
  panel.add(panelMesh);
  const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  let hoveredButton: PanelButton | null = null;

  function view(): DialogView {
    const s = VR_STEPS[step];
    const picked = phase === "answer" ? s.choices.find((c) => c.id === answers[step]) : null;
    return {
      speaker: VR_STUDENT_NAME,
      stepIndex: step,
      stepCount: VR_STEPS.length,
      line: s.line,
      choices: phase === "ask" ? s.choices.map((c) => ({ id: c.id, text: c.text })) : null,
      answer: picked ? { text: picked.text, reaction: picked.reaction, feedback: picked.feedback, quality: picked.quality } : null,
      result: phase === "result" ? result : null,
    };
  }
  function emit() {
    if (inXR) drawPanel(false);
    else cb.onDialog(dialogOpen ? view() : null);
  }

  function clearPanelButtons() {
    for (const b of panelButtons) {
      b.mesh?.geometry.dispose();
      b.mesh?.removeFromParent();
    }
    panelButtons.length = 0;
  }

  function drawPanel(place: boolean) {
    const v = view();
    const ctx = panelCanvas.getContext("2d")!;
    ctx.clearRect(0, 0, CW, CH);
    ctx.fillStyle = "rgba(251,248,241,0.97)";
    roundRect(ctx, 6, 6, CW - 12, CH - 12, 36);
    ctx.fill();
    ctx.strokeStyle = "#B6975B";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = "#183B31";
    roundRect(ctx, 6, 6, CW - 12, 96, 36);
    ctx.fill();
    ctx.fillRect(6, 60, CW - 12, 46);
    ctx.fillStyle = "#F2EDE2";
    ctx.font = '600 40px "Noto Sans", Arial';
    ctx.textAlign = "left";
    ctx.fillText(`${v.speaker} · ${v.stepIndex + 1}/${v.stepCount}-қадам`, 44, 70);
    const buttons: PanelButton[] = [];
    buttons.push({ rect: [CW - 110, 20, 80, 70], action: () => closeDialog() });
    ctx.textAlign = "center";
    ctx.fillText("✕", CW - 70, 70);
    ctx.textAlign = "left";
    let y = 170;
    const btn = (text: string, action: () => void, tone: "primary" | "plain") => {
      const h = 104;
      const rect: [number, number, number, number] = [44, y, CW - 88, h];
      const hov = hoveredButton && hoveredButton.rect[1] === y;
      ctx.fillStyle = tone === "primary" ? (hov ? "#2C5A4B" : "#183B31") : hov ? "#F0E6D0" : "#FFFFFF";
      roundRect(ctx, rect[0], rect[1], rect[2], rect[3], 22);
      ctx.fill();
      ctx.strokeStyle = hov ? "#B6975B" : "#D7CDB7";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = tone === "primary" ? "#F2EDE2" : "#292B29";
      ctx.font = '500 32px "Noto Sans", Arial';
      wrapText(ctx, text, 74, y + (text.length > 58 ? 44 : 62), CW - 150, 38, 2);
      buttons.push({ rect, action });
      y += h + 18;
    };
    if (v.result) {
      ctx.fillStyle = "#183B31";
      ctx.font = '600 52px "Noto Serif", Georgia';
      if (v.result.saving) ctx.fillText("Нәтиже сақталуда...", 44, y + 40);
      else if (v.result.error) {
        ctx.fillText("Нәтиже сақталмады", 44, y + 40);
        ctx.font = '400 32px "Noto Sans", Arial';
        ctx.fillStyle = "#292B29";
        wrapText(ctx, v.result.error, 44, y + 100, CW - 88, 42, 3);
      } else {
        ctx.fillText(`Нәтиже: ${v.result.total}/100`, 44, y + 40);
        ctx.font = '500 34px "Noto Sans", Arial';
        ctx.fillStyle = "#976E2E";
        ctx.fillText(v.result.xp ? `+${v.result.xp} XP` : "XP бұрын есептелген", 44, y + 100);
        ctx.fillStyle = "#292B29";
        ctx.font = '400 30px "Noto Sans", Arial';
        wrapText(ctx, "Толық талдау сайттағы AI Situation Lab → «Менің симуляцияларым» бөлімінде сақталды.", 44, y + 160, CW - 88, 40, 3);
      }
      y += 300;
      if (!v.result.saving) {
        btn("Қайта бастау", () => restartScenario(), "plain");
        btn("Жабу", () => closeDialog(), "primary");
      }
    } else {
      ctx.fillStyle = "#292B29";
      ctx.font = '500 36px "Noto Sans", Arial';
      y = wrapText(ctx, `«${v.line}»`, 44, y, CW - 88, 46, 4) + 14;
      if (v.choices) {
        ctx.fillStyle = "#6B706C";
        ctx.font = '500 28px "Noto Sans", Arial';
        ctx.fillText("Жауабыңызды таңдаңыз:", 44, y);
        y += 22;
        for (const c of v.choices) btn(c.text, () => choose(c.id), "plain");
      } else if (v.answer) {
        ctx.fillStyle = "#542C36";
        ctx.font = '500 30px "Noto Sans", Arial';
        y = wrapText(ctx, `${v.speaker}: ${v.answer.reaction}`, 44, y, CW - 88, 40, 3) + 12;
        const tone = v.answer.quality === "good" ? "#E5EFE7" : v.answer.quality === "ok" ? "#F6EDD8" : "#F6E3E3";
        ctx.fillStyle = tone;
        roundRect(ctx, 44, y - 6, CW - 88, 170, 20);
        ctx.fill();
        ctx.fillStyle = "#292B29";
        ctx.font = '400 29px "Noto Sans", Arial';
        wrapText(ctx, v.answer.feedback, 70, y + 40, CW - 140, 38, 4);
        y += 190;
        btn(step < VR_STEPS.length - 1 ? "Келесі →" : "Нәтижені көру →", () => next(), "primary");
      }
    }
    panelTex.needsUpdate = true;

    clearPanelButtons();
    for (const b of buttons) {
      const [rx, ry, rw, rh] = b.rect;
      const m = new THREE.Mesh(new THREE.PlaneGeometry((rw / CW) * PW, (rh / CH) * PH), hitMat);
      m.position.set(((rx + rw / 2) / CW) * PW - PW / 2, PH / 2 - ((ry + rh / 2) / CH) * PH, 0.002);
      panel.add(m);
      b.mesh = m;
      panelButtons.push(b);
    }
    if (place || !panel.visible) {
      const head = new THREE.Vector3();
      const dir = new THREE.Vector3();
      camera.getWorldPosition(head);
      camera.getWorldDirection(dir);
      dir.y = 0;
      dir.normalize();
      panel.position.copy(head).addScaledVector(dir, 0.95);
      panel.position.y = head.y - 0.12;
      panel.lookAt(head.x, panel.position.y, head.z);
    }
    panel.visible = true;
  }

  function openDialog() {
    if (dialogOpen) return;
    dialogOpen = true;
    step = 0;
    answers = [];
    phase = "ask";
    result = null;
    if (world.talkButton) world.talkButton.visible = false;
    world.alia?.setUpper("Talking");
    audio.uiSound("click", 0.4);
    if (inXR) drawPanel(true);
    else cb.onDialog(view());
  }
  function choose(id: string) {
    if (!dialogOpen || phase !== "ask") return;
    const c = VR_STEPS[step].choices.find((x) => x.id === id);
    if (!c) return;
    answers[step] = id;
    phase = "answer";
    audio.uiSound(c.quality === "good" ? "good" : "soft", 0.5);
    world.alia?.setUpper(c.quality === "good" ? "Talking" : c.quality === "bad" ? "HeadDown" : "Idle");
    emit();
  }
  function next() {
    if (!dialogOpen || phase !== "answer") return;
    if (step < VR_STEPS.length - 1) {
      step++;
      phase = "ask";
      world.alia?.setUpper("Talking");
      emit();
      return;
    }
    phase = "result";
    result = { saving: true };
    emit();
    const chosen = [...answers];
    void cb.saveResult(chosen).then(
      (r) => {
        scenarioDone = true;
        result = r.ok ? { saving: false, total: r.total, xp: r.xp, sessionId: r.sessionId } : { saving: false, error: r.error ?? "Белгісіз қате." };
        if (r.ok && (r.total ?? 0) >= 70) {
          audio.uiSound("good", 0.5);
          world.alia?.setUpper("Cheer");
          window.setTimeout(() => world.alia?.upperName === "Cheer" && world.alia.setUpper("Writing"), 2600);
        } else world.alia?.setUpper("Writing");
        if (dialogOpen && phase === "result") emit();
      },
      () => {
        result = { saving: false, error: "Желі қатесі: нәтиже сақталмады." };
        if (dialogOpen) emit();
      },
    );
  }
  function closeDialog() {
    if (!dialogOpen) return;
    dialogOpen = false;
    panel.visible = false;
    clearPanelButtons();
    cb.onDialog(null);
    if (!scenarioDone) {
      // unfinished: Әлия keeps her hand up
      scenarioRaised = true;
      world.alia?.setUpper("RaisingHand");
      if (world.talkButton) world.talkButton.visible = true;
    } else if (world.alia?.upperName !== "Cheer") world.alia?.setUpper("Writing");
  }
  function restartScenario() {
    dialogOpen = false;
    panel.visible = false;
    clearPanelButtons();
    cb.onDialog(null);
    scenarioDone = false;
    scenarioRaised = true;
    world.alia?.setUpper("RaisingHand");
    if (world.talkButton) world.talkButton.visible = true;
    info("Әлия қайтадан қолын көтерді. Оған жақындап, «Сөйлесу» батырмасын басыңыз.");
  }

  // ── zones ──────────────────────────────────────────────────────────────
  let zone: ZoneId | null = null;
  let bellRung = false;
  const applyZone = (z: ZoneId) => {
    world.groups.yard.visible = z !== "classroom" && (z === "yard" || world.mainDoor.open);
    world.groups.corridor.visible = world.built.corridor;
    world.groups.classroom.visible = world.built.classroom && (z === "classroom" || !!world.classDoor?.open);
  };
  // ── walking through a door the player just opened (flat screen only) ─────
  let doorWalk: { door: Door; stage: 0 | 1 | 2; yawTo: number } | null = null;
  function walkThrough(door: Door) {
    if (inXR || !door.passage) return;
    const [a, b] = door.passage;
    const p = rig.position;
    // only from the outside, and only when standing close to the door
    if (Math.hypot(p.x - a.x, p.z - a.z) > Math.hypot(p.x - b.x, p.z - b.z) || Math.hypot(p.x - a.x, p.z - a.z) > 4.5) return;
    const dir = new THREE.Vector3().subVectors(b, a);
    autoWalk = null;
    doorWalk = { door, stage: 0, yawTo: Math.atan2(-dir.x, -dir.z) };
  }
  /** Turn the view smoothly towards a yaw angle. */
  const turnTo = (target: number, dt: number, rate = 3) => {
    let d = target - yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    yaw += d * Math.min(1, dt * rate);
    pitch += (0 - pitch) * Math.min(1, dt * rate);
    return Math.abs(d) < 0.03;
  };

  // ── resize & loop ──────────────────────────────────────────────────────
  function resize() {
    if (inXR) return;
    const w = container.clientWidth;
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h);
    const pr = renderer.getPixelRatio();
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function setQuality(t: QualityTier) {
    tier = t;
    const spec = TIERS[t];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, spec.pixelRatio));
    sun.castShadow = spec.shadows > 0;
    if (spec.shadows && sun.shadow.mapSize.x !== spec.shadows) {
      sun.shadow.mapSize.set(spec.shadows, spec.shadows);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    renderer.shadowMap.needsUpdate = true;
    resize();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);

  const clock = new THREE.Clock();
  let frames = 0;
  let statT = 0;
  let statStart = performance.now();
  let slowSeconds = 0;
  /** Set once the user picks a quality level by hand: no automatic changes after that. */
  let qualityPinned = false;
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const head = new THREE.Vector3();
  const want = new THREE.Vector3();
  const vel = new THREE.Vector3();
  let bobPhase = 0;
  let xrFrame = 0;
  const lit = { ...LIGHTING.yard };
  const snap = new THREE.Vector3();

  renderer.setAnimationLoop(() => {
    const dt = Math.min(0.05, clock.getDelta());
    renderer.info.reset();
    const time = clock.elapsedTime;

    if (!inXR) {
      rig.rotation.y = yaw;
      camera.rotation.set(pitch, 0, 0);
      // keyboard / joystick
      let mx = joy.x;
      let mz = joy.y;
      if (keys.has("w") || keys.has("arrowup")) mz += 1;
      if (keys.has("s") || keys.has("arrowdown")) mz -= 1;
      if (keys.has("d") || keys.has("arrowright")) mx += 1;
      if (keys.has("a") || keys.has("arrowleft")) mx -= 1;
      const len = Math.hypot(mx, mz);
      want.set(0, 0, 0);
      if (len > 0.05) {
        autoWalk = null;
        doorWalk = null;
        const sp = ((keys.has("shift") ? 1.6 : 1) * SPEED * Math.min(1, len)) / len;
        fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        right.set(Math.cos(yaw), 0, -Math.sin(yaw));
        want.set((fwd.x * mz + right.x * mx) * sp, 0, (fwd.z * mz + right.z * mx) * sp);
      } else if (doorWalk) {
        const dw = doorWalk;
        const [a, b] = dw.door.passage!;
        const goal = dw.stage === 0 ? a : b;
        const dx = goal.x - rig.position.x;
        const dz = goal.z - rig.position.z;
        const d = Math.hypot(dx, dz);
        turnTo(dw.yawTo, dt, dw.stage === 2 ? 2.5 : 3.5);
        if (dw.stage === 2) {
          if (turnTo(dw.yawTo, 0)) doorWalk = null;
        } else if (d < 0.12) {
          if (dw.stage === 0) dw.stage = 1;
          else {
            dw.stage = 2;
            // inside: face the room (the classroom's board side is west, the corridor runs north)
            dw.yawTo = dw.door === world.mainDoor ? 0 : Math.PI / 2 - 0.35;
          }
        } else if (dw.stage === 1 && !dw.door.passable) {
          // wait for the door to swing open
        } else {
          const s = Math.min(SPEED * 0.85, d * 3);
          want.set((dx / d) * s, 0, (dz / d) * s);
        }
      } else if (autoWalk) {
        const dx = autoWalk.x - rig.position.x;
        const dz = autoWalk.z - rig.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.08) autoWalk = null;
        else {
          const s = Math.min(SPEED, d * 3);
          want.set((dx / d) * s, 0, (dz / d) * s);
        }
      }
      // smooth acceleration / deceleration
      vel.lerp(want, 1 - Math.exp(-dt * (want.lengthSq() > vel.lengthSq() ? 7 : 10)));
      if (vel.lengthSq() > 1e-5) {
        if (!tryMove(vel.x * dt, vel.z * dt)) {
          vel.multiplyScalar(0.3);
          if (autoWalk) autoWalk = null;
          if (doorWalk && doorWalk.stage !== 2) doorWalk = null;
        }
      }
      // gentle head bob proportional to walking speed
      const speed = Math.hypot(vel.x, vel.z);
      bobPhase += speed * dt * 5.2;
      const bobAmp = Math.min(1, speed / SPEED) * 0.022;
      camera.position.y = EYE + Math.sin(bobPhase) * bobAmp;
      camera.position.x = Math.cos(bobPhase * 0.5) * bobAmp * 0.6;
    } else {
      // VR: controller rays, hover, teleport reticle, snap turn
      reticle.visible = false;
      marker.visible = false;
      let hoverItem: Interactable | null = null;
      let newHovered: PanelButton | null = null;
      for (const st of controllers) {
        if (!st.source) continue;
        tmpMat.identity().extractRotation(st.controller.matrixWorld);
        raycaster.ray.origin.setFromMatrixPosition(st.controller.matrixWorld);
        raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tmpMat);
        const h = pick();
        st.hit = h;
        st.line.scale.z = Math.max(0.05, h.kind === "none" ? 3 : h.distance);
        if (h.kind === "floor" && h.valid) {
          reticle.position.copy(h.point);
          reticle.position.y += 0.01;
          reticle.visible = true;
        }
        if (h.kind === "item") {
          hoverItem = h.item;
          placeMarker(h.point);
          marker.visible = true;
          if (labelTimer <= 0) {
            drawLabel(h.inRange ? h.item.label() : `${h.item.label()} · жақынырақ келіңіз`);
            label.position.copy(h.point).add(new THREE.Vector3(0, 0.25, 0));
            camera.getWorldPosition(head);
            label.lookAt(head);
            label.visible = true;
          }
        }
        if (h.kind === "panel") newHovered = h.button;
        const gp = st.source.gamepad;
        if (gp) {
          // thumbstick: Quest reports it in axes 2/3 (xr-standard); some browsers use 0/1
          const a = gp.axes;
          let ax = a.length >= 4 ? a[2] : 0;
          let ay = a.length >= 4 ? a[3] : 0;
          if (Math.hypot(ax, ay) < 0.1 && a.length >= 2) {
            ax = a[0];
            ay = a[1];
          }
          const isRight = st.source.handedness === "right";
          camera.getWorldDirection(fwd);
          fwd.y = 0;
          fwd.normalize();
          right.set(-fwd.z, 0, fwd.x);
          const sp = SPEED * 0.85 * dt;
          let mf = 0;
          let ms = 0;
          // any stick pushed forward/back walks; the left stick also steps sideways
          if (Math.abs(ay) > 0.2) mf += -ay;
          if (!isRight && Math.abs(ax) > 0.2) ms += ax;
          // right stick left/right: comfortable 30° snap turn
          if (isRight) {
            if (Math.abs(ax) > 0.75 && Math.abs(ax) > Math.abs(ay) && st.turnReady) {
              snapTurn(Math.sign(ax));
              st.turnReady = false;
            } else if (Math.abs(ax) < 0.3) st.turnReady = true;
          }
          if (mf || ms) xrMove((fwd.x * mf + right.x * ms) * sp, (fwd.z * mf + right.z * ms) * sp);
          // grip (side button) held: walk where the controller points
          if (gp.buttons[1]?.pressed) {
            const d = raycaster.ray.direction;
            const len = Math.hypot(d.x, d.z);
            if (len > 0.2) xrMove((d.x / len) * sp, (d.z / len) * sp);
          }
          if ((mf || ms || gp.buttons[1]?.pressed) && !movedOnce) {
            movedOnce = true;
            label.visible = false;
            labelTimer = 0;
          }
        }
      }
      updateTouch(dt);
      if (!hoverItem && labelTimer <= 0) label.visible = false;
      if (newHovered?.rect.join() !== hoveredButton?.rect.join() && panel.visible) {
        hoveredButton = newHovered;
        drawPanel(false);
      }
    }

    if (labelTimer > 0) {
      labelTimer -= dt;
      if (labelTimer <= 0 && inXR) label.visible = false;
    }
    if (infoTimer > 0) {
      infoTimer -= dt;
      if (infoTimer <= 0) cb.onHint(null);
    }

    // zones, lazy building, scenario trigger
    camera.getWorldPosition(head);
    const z = world.zoneAt(head.x, head.z);
    if (head.z < 7) world.ensureCorridor();
    if (z === "corridor" && head.z < -1.2) world.ensureClassroom();
    if (z !== zone) {
      zone = z;
      cb.onZone(z);
      if (z === "classroom" && !scenarioRaised) info("1 «А» сыныбы. Оқушылар сабаққа дайын. Интерактивті тақтаны қосып көріңіз.");
      if (z === "corridor" && !bellRung) {
        bellRung = true;
        audio.play("bell", new THREE.Vector3(0, 2.8, -6), 0.6, scene);
        info("Мектеп дәлізі. 1 «А» сыныбы — сол жақтағы бірінші есік.");
      }
    }
    applyZone(z);
    if (z === "classroom" && !scenarioRaised && !scenarioDone) {
      classroomTime += dt;
      if (classroomTime > 3) {
        scenarioRaised = true;
        world.alia?.setUpper("RaisingHand");
        if (world.talkButton) world.talkButton.visible = true;
        audio.uiSound("soft", 0.4);
        info("Әлия қолын көтерді. Оған жақындап, «Сөйлесу» батырмасын басыңыз.");
      }
    }

    // lighting follows the zone (smoothly), the sun's shadow box follows the player
    const L = LIGHTING[z];
    const kL = 1 - Math.exp(-dt * 3);
    for (const key of ["exposure", "env", "sun", "hemi", "fill"] as const) lit[key] += (L[key] - lit[key]) * kL;
    renderer.toneMappingExposure = lit.exposure;
    scene.environment = z === "yard" ? skyEnv : roomEnv;
    scene.environmentIntensity = lit.env;
    sun.intensity = lit.sun;
    hemi.intensity = lit.hemi;
    world.lightSpots[z].forEach((p, i) => {
      fills[i].position.copy(p);
      fills[i].intensity = lit.fill;
    });
    // snap the shadow box to shadow-map texels to avoid shimmering
    const texel = (SH * 2) / sun.shadow.mapSize.x;
    snap.set(Math.round(head.x / texel) * texel, 0, Math.round(head.z / texel) * texel);
    sun.target.position.copy(snap);
    sun.position.copy(snap).addScaledVector(SUN_DIR, 45);
    if (inXR && ++xrFrame % 4 === 0) renderer.shadowMap.needsUpdate = true;

    // Әлия looks at the teacher when they come close
    if (world.alia && z === "classroom") {
      const near = head.distanceTo(world.alia.root.position) < 3.2;
      world.alia.lookAt(near ? head : null);
    }

    world.update(dt, time, camera);
    if (!inXR && TIERS[tier].ao) composer.render(dt);
    else renderer.render(scene, camera);

    frames++;
    const nowMs = performance.now();
    statT = (nowMs - statStart) / 1000;
    if (statT >= 1) {
      statStart = nowMs;
      const fpsNow = Math.round(frames / statT);
      cb.onStats({ fps: fpsNow, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, tier });
      // automatic quality: a device that cannot keep up gets lighter rendering instead of stuttering
      if (!inXR && !document.hidden && !qualityPinned && time > 6) {
        slowSeconds = fpsNow < 24 ? slowSeconds + 1 : 0;
        if (slowSeconds >= 3 && tier !== "low") {
          slowSeconds = 0;
          const lower: QualityTier = tier === "high" ? "medium" : "low";
          setQuality(lower);
          info(`Құрылғы баяулады — графика сапасы автоматты түрде «${lower === "low" ? "Төмен" : "Орташа"}» деңгейіне ауыстырылды.`);
        }
      }
      frames = 0;
      statT = 0;
    }
  });

  if (process.env.NODE_ENV !== "production") {
    // test hook for automated browser checks (never shipped to production)
    (window as unknown as { __vrTest?: unknown }).__vrTest = {
      goto(x: number, z: number, yawDeg: number) {
        world.ensureCorridor();
        world.ensureClassroom();
        rig.position.set(x, 0, z);
        yaw = (yawDeg * Math.PI) / 180;
        pitch = 0;
      },
      look(pitchDeg: number) {
        pitch = (pitchDeg * Math.PI) / 180;
      },
      probe: () => {
        pointer.set(0, 0);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(rayTargets(), true).slice(0, 4).map((h) => ({ name: h.object.name, d: +h.distance.toFixed(2), vis: visibleDeep(h.object), own: !!ownerOf(h.object) }));
        const h = pick();
        return { kind: h.kind, hits, inRange: h.kind === "item" ? h.inRange : null };
      },
      /** Simulates an index fingertip at a world position (direct-touch tests). */
      touch: (() => {
        const st: TouchState = { touching: false };
        return (x: number, y: number, z: number) => {
          touchCooldown = 0;
          const h = fingerTouch(st, new THREE.Vector3(x, y, z));
          return h ? (h.kind === "item" ? `item:${h.item.label()}` : h.kind) : null;
        };
      })(),
      /** Centre of the first object whose label contains the text. */
      center: (text: string) => {
        const it = world.interactables.find((i) => i.label().includes(text));
        if (!it) return null;
        const c = new THREE.Box3().setFromObject(it.targets[0]).getCenter(new THREE.Vector3());
        return [c.x, c.y, c.z];
      },
      /** Әлия's head orientation (world Euler, degrees) — to verify the glance stays bounded. */
      aliaHead: () => {
        const hb = (world.alia as unknown as { headBone: THREE.Object3D | null } | null)?.headBone;
        if (!hb) return null;
        const e = new THREE.Euler().setFromQuaternion(hb.getWorldQuaternion(new THREE.Quaternion()), "YXZ");
        return [e.x, e.y, e.z].map((v) => Math.round((v * 180) / Math.PI));
      },
      state: () => ({ zone, scenarioRaised, dialogOpen, step, phase, boardOn: world.boardOn, mainDoor: world.mainDoor.open, classDoor: world.classDoor?.open ?? null, pos: [rig.position.x, rig.position.z] }),
    };
  }
  cb.onProgress(1, "Дайын");
  cb.onZone("yard");
  zone = "yard";
  info("Мектеп ауласындасыз. Мектеп есігіне жақындап, оны ашыңыз.");

  return {
    async enterVR() {
      const xr = (navigator as Navigator & { xr?: XRSystem }).xr;
      if (!xr) throw new Error("WebXR қолжетімсіз");
      const session = await xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "bounded-floor", "hand-tracking"] });
      await renderer.xr.setSession(session);
    },
    exitVR() {
      void renderer.xr.getSession()?.end();
    },
    dispose() {
      renderer.setAnimationLoop(null);
      void renderer.xr.getSession()?.end().catch(() => undefined);
      ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      clearPanelButtons();
      audio.dispose();
      world.dispose();
      for (const o of [marker, reticle, label, panelMesh]) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
      labelTex.dispose();
      panelTex.dispose();
      hitMat.dispose();
      lineGeo.dispose();
      composer.dispose();
      gtao.dispose();
      roomEnv.dispose();
      skyEnv.dispose();
      tex.dispose();
      renderer.dispose();
      el.remove();
    },
    choose,
    next,
    closeDialog,
    restartScenario,
    setMove(x, y) {
      joy.x = x;
      joy.y = y;
    },
    interact: () => interactCenter(),
    setMuted: (m) => audio.setMuted(m),
    setQuality(t) {
      qualityPinned = true;
      setQuality(t);
    },
    getQuality: () => tier,
  };
}

/** Small scene used to pre-filter the outdoor image-based lighting (sky, sun, ground). */
function skyEnvScene() {
  const s = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16);
  const col: number[] = [];
  const top = new THREE.Color("#7FB0DE");
  const hor = new THREE.Color("#E8EEF0");
  const ground = new THREE.Color("#6F7A55");
  const v = new THREE.Vector3();
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const c = v.y >= 0 ? hor.clone().lerp(top, Math.pow(v.y, 0.6)) : hor.clone().lerp(ground, Math.min(1, -v.y * 4));
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 12.5, 10.5) }));
  sunDisc.position.copy(SUN_DIR).multiplyScalar(9);
  s.add(sunDisc);
  return s;
}
