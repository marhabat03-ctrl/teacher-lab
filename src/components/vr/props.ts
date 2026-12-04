import * as THREE from "three";
import { Kit, metreUV, roundRect, wrapText } from "./kit";
import { leafTexture } from "./textures";

/**
 * Furniture and fittings with real-world dimensions (metres). Every builder returns a
 * group whose origin is on the floor at the object's footprint centre, front = +z.
 * Small parts are separate meshes; SchoolWorld bakes them into a few draw calls.
 */

export const PAL = {
  emerald: "#183B31",
  ivory: "#F2EDE2",
  gold: "#B6975B",
  graphite: "#292B29",
  wine: "#542C36",
};

export function materials(k: Kit) {
  return {
    laminate: k.pbr({ tex: "laminate" }),
    oak: k.pbr({ tex: "veneer" }),
    oakDark: k.pbr({ tex: "veneer", color: "#9C7B5E" }),
    whiteLam: k.pbr({ color: "#F0EEE9", rough: 0.42 }),
    steel: k.pbr({ color: "#3A3E41", rough: 0.42, metal: 0.55 }),
    steelLight: k.pbr({ color: "#C9CCCF", rough: 0.4, metal: 0.6 }),
    chrome: k.pbr({ tex: "brushed", color: "#E2E4E6", metal: 1, rough: 0.55 }),
    alu: k.pbr({ tex: "brushed", color: "#B9BDC1", metal: 0.9, rough: 0.6 }),
    darkAlu: k.pbr({ color: "#2E3133", rough: 0.38, metal: 0.7 }),
    black: k.pbr({ color: "#17181A", rough: 0.32, metal: 0.1 }),
    rubber: k.pbr({ color: "#202122", rough: 0.92 }),
    paper: k.pbr({ color: "#FAF8F3", rough: 0.85 }),
    glass: k.pbr({ color: "#B7CCD2", rough: 0.04, metal: 0, transparent: true, opacity: 0.16, env: 1.6 }),
    frosted: k.pbr({ color: "#E7EDEE", rough: 0.35, transparent: true, opacity: 0.86, env: 1.2 }),
    paint: k.pbr({ color: "#F4F2ED", rough: 0.6 }),
    stone: k.pbr({ tex: "concrete", color: "#E8E3DA", rough: 0.5 }),
    fabricDark: k.pbr({ tex: "fabric", color: "#3A3F44", rough: 1 }),
    ledPanel: k.pbr({ color: "#FFFFFF", emissive: "#FFF8EC", emissiveIntensity: 2.2, rough: 0.6 }),
  };
}
export type Mats = ReturnType<typeof materials>;

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ── classroom furniture ────────────────────────────────────────────────────

/** Double pupil desk 1.2 × 0.5 m, top at 0.60 m. Pupils sit on the +z side. */
export function studentDesk(k: Kit, M: Mats): THREE.Group {
  const g = new THREE.Group();
  const topY = 0.6;
  g.add(k.rbox(1.2, 0.024, 0.5, 0.006, M.laminate, 0, topY - 0.012, 0));
  // dark ABS edge band
  g.add(k.rbox(1.204, 0.012, 0.504, 0.004, M.black, 0, topY - 0.02, 0));
  for (const sx of [-1, 1]) {
    const x = sx * 0.54;
    g.add(k.rbox(0.05, topY - 0.06, 0.03, 0.008, M.steel, x, (topY - 0.05) / 2 + 0.02, -0.02));
    g.add(k.rbox(0.045, 0.03, 0.46, 0.01, M.steel, x, 0.018, -0.02));
    g.add(k.rbox(0.04, 0.03, 0.42, 0.008, M.steel, x, topY - 0.045, -0.02));
    for (const z of [-0.23, 0.19]) g.add(k.cyl(0.013, 0.013, 0.012, M.rubber, x, 0.006, z, 10));
    // bag hook
    g.add(k.tube(v3(sx * 0.585, 0.5, 0.08), v3(sx * 0.62, 0.48, 0.08), 0.005, M.chrome, 6));
  }
  // stretcher, modesty panel, book tray
  g.add(k.tube(v3(-0.53, 0.22, -0.05), v3(0.53, 0.22, -0.05), 0.012, M.steel));
  g.add(k.rbox(1.06, 0.26, 0.012, 0.004, M.steelLight, 0, 0.42, -0.2));
  g.add(k.rbox(1.04, 0.01, 0.32, 0.004, M.steel, 0, 0.5, -0.06));
  return g;
}

let SHELL: THREE.BufferGeometry | null = null;
function chairShell(): THREE.BufferGeometry {
  if (SHELL) return SHELL;
  const ctrl = [
    [0.17, 0.328],
    [0.12, 0.346],
    [0.02, 0.343],
    [-0.09, 0.338],
    [-0.15, 0.356],
    [-0.178, 0.41],
    [-0.192, 0.5],
    [-0.202, 0.6],
    [-0.21, 0.66],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const cl = new THREE.SplineCurve(ctrl).getPoints(36);
  const t = 0.011;
  const a: THREE.Vector2[] = [];
  const b: THREE.Vector2[] = [];
  cl.forEach((p, i) => {
    const p0 = cl[Math.max(0, i - 1)];
    const p1 = cl[Math.min(cl.length - 1, i + 1)];
    const d = p1.clone().sub(p0).normalize();
    const n = new THREE.Vector2(-d.y, d.x);
    a.push(p.clone().addScaledVector(n, t / 2));
    b.push(p.clone().addScaledVector(n, -t / 2));
  });
  const shape = new THREE.Shape([...a, ...b.reverse()]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.006, bevelSegments: 3, curveSegments: 4, steps: 2 });
  geo.rotateY(-Math.PI / 2);
  geo.translate(0.18, 0, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y > 0.42) p.setX(i, p.getX(i) * (1 - (y - 0.42) * 0.35));
  }
  geo.computeVertexNormals();
  SHELL = metreUV(geo);
  return SHELL;
}

/** Child's polypropylene shell chair, seat at 0.34 m. Front = +z. */
export function studentChair(k: Kit, M: Mats, color: string): THREE.Group {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(chairShell(), k.pbr({ color, rough: 0.42 }));
  shell.castShadow = shell.receiveShadow = true;
  g.add(shell);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(k.tube(v3(sx * 0.14, 0.33, sz * 0.13 - 0.01), v3(sx * 0.165, 0.008, sz * 0.165 - 0.01), 0.0105, M.chrome, 10));
      g.add(k.cyl(0.013, 0.013, 0.01, M.rubber, sx * 0.165, 0.005, sz * 0.165 - 0.01, 10));
    }
    g.add(k.tube(v3(sx * 0.15, 0.2, -0.15), v3(sx * 0.15, 0.2, 0.13), 0.008, M.chrome, 8));
  }
  return g;
}

/** Teacher's desk 1.5 × 0.75 m with a drawer pedestal. Returns handles for interaction. */
export function teacherDesk(k: Kit, M: Mats) {
  const g = new THREE.Group();
  const H = 0.75;
  g.add(k.rbox(1.5, 0.03, 0.75, 0.006, M.oak, 0, H - 0.015, 0));
  // side panel + pedestal (teacher sits on -z side, so drawers face -z)
  g.add(k.rbox(0.025, H - 0.03, 0.7, 0.004, M.oak, 0.72, (H - 0.03) / 2, 0));
  g.add(k.rbox(0.45, H - 0.06, 0.68, 0.006, M.whiteLam, -0.5, (H - 0.06) / 2 + 0.02, 0));
  for (let i = 0; i < 3; i++) {
    const y = 0.13 + i * 0.205;
    g.add(k.rbox(0.43, 0.19, 0.012, 0.004, M.oak, -0.5, y + 0.01, -0.345));
    g.add(k.rbox(0.16, 0.012, 0.025, 0.005, M.chrome, -0.5, y + 0.07, -0.36));
  }
  g.add(k.rbox(1.42, 0.42, 0.018, 0.004, M.whiteLam, 0, 0.47, 0.33));
  return { group: g, topY: H };
}

/** 24" monitor with a canvas screen and a keyboard + mouse in front of it. */
export function monitor(k: Kit, M: Mats, screen: THREE.Texture, opts: { allInOne?: boolean } = {}) {
  const g = new THREE.Group();
  const w = 0.54;
  const h = 0.32;
  g.add(k.rbox(w + 0.016, h + (opts.allInOne ? 0.05 : 0.016), 0.022, 0.006, M.black, 0, 0.12 + h / 2 - (opts.allInOne ? 0.017 : 0), 0));
  const scr = new THREE.Mesh(k.track(new THREE.PlaneGeometry(w, h)), k.basic("#FFFFFF", { map: screen, toneMapped: false }));
  scr.position.set(0, 0.12 + h / 2, 0.012);
  g.add(scr);
  g.add(k.rbox(0.05, 0.13, 0.02, 0.006, M.alu, 0, 0.07, -0.03));
  g.add(k.rbox(0.2, 0.008, 0.15, 0.004, M.alu, 0, 0.004, -0.02));
  // keyboard + mouse
  g.add(k.rbox(0.42, 0.016, 0.13, 0.004, M.black, 0, 0.008, 0.2));
  const keys = k.rbox(0.39, 0.004, 0.105, 0.0015, k.pbr({ color: "#2A2C2F", rough: 0.6 }), 0, 0.018, 0.2);
  keys.castShadow = false;
  g.add(keys);
  g.add(k.rbox(0.06, 0.022, 0.1, 0.012, M.black, 0.3, 0.011, 0.21));
  return { group: g, screen: scr };
}

/** Swivel office chair. Front = +z. */
export function officeChair(k: Kit, M: Mats): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = k.rbox(0.04, 0.03, 0.3, 0.01, M.black, 0, 0.07, 0);
    arm.matrixAutoUpdate = true;
    arm.position.set(Math.sin(a) * 0.15, 0.07, Math.cos(a) * 0.15);
    arm.rotation.y = a;
    arm.rotation.x = 0.12;
    g.add(arm);
    g.add(k.cyl(0.025, 0.025, 0.03, M.rubber, Math.sin(a) * 0.3, 0.025, Math.cos(a) * 0.3, 10));
  }
  g.add(k.cyl(0.03, 0.035, 0.3, M.chrome, 0, 0.24, 0));
  g.add(k.rbox(0.5, 0.08, 0.48, 0.03, M.fabricDark, 0, 0.46, 0.02, 3));
  g.add(k.rbox(0.42, 0.04, 0.3, 0.01, M.black, 0, 0.405, 0.02));
  const back = k.rbox(0.46, 0.5, 0.06, 0.03, M.fabricDark, 0, 0.82, -0.24, 3);
  back.matrixAutoUpdate = true;
  back.rotation.x = -0.12;
  g.add(back);
  g.add(k.rbox(0.06, 0.25, 0.03, 0.01, M.black, 0, 0.6, -0.25));
  for (const sx of [-1, 1]) {
    g.add(k.rbox(0.03, 0.2, 0.03, 0.008, M.black, sx * 0.25, 0.58, 0));
    g.add(k.rbox(0.06, 0.03, 0.24, 0.012, M.black, sx * 0.25, 0.69, 0.02));
  }
  g.traverse((o) => o.updateMatrix());
  return g;
}

/** Open shelving unit with books, binders and storage boxes. */
export function bookshelf(k: Kit, M: Mats, w: number, h: number, seed = 1): THREE.Group {
  const g = new THREE.Group();
  const d = 0.36;
  const shelves = Math.round(h / 0.36);
  g.add(k.rbox(0.025, h, d, 0.004, M.whiteLam, -w / 2 + 0.0125, h / 2, 0), k.rbox(0.025, h, d, 0.004, M.whiteLam, w / 2 - 0.0125, h / 2, 0));
  g.add(k.rbox(w, 0.01, 0.01, 0.002, M.whiteLam, 0, h - 0.005, -d / 2 + 0.005));
  g.add(k.box(w - 0.05, h, 0.008, M.whiteLam, 0, h / 2, -d / 2 + 0.004));
  const cols = Math.max(1, Math.round(w / 0.8));
  for (let c = 1; c < cols; c++) g.add(k.rbox(0.022, h - 0.05, d - 0.01, 0.004, M.whiteLam, -w / 2 + (c * w) / cols, h / 2, 0));
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const bookMats = ["#7A2E3A", "#1F4A3F", "#2D4157", "#B88A4A", "#8F4C38", "#3E5E52", "#C9B48F", "#4B3F63", "#A33B2F", "#E2D4B5"].map((c) => k.pbr({ color: c, rough: 0.7 }));
  const boxMats = ["#C7D1C6", "#E9D9B6", "#5C7A70"].map((c) => k.pbr({ color: c, rough: 0.6 }));
  for (let i = 0; i <= shelves; i++) {
    const y = 0.06 + i * ((h - 0.08) / shelves);
    g.add(k.rbox(w - 0.05, 0.022, d - 0.02, 0.004, M.oak, 0, y, 0));
    if (i === shelves) break;
    const top = 0.06 + (i + 1) * ((h - 0.08) / shelves) - 0.03;
    const space = top - y - 0.02;
    for (let c = 0; c < cols; c++) {
      const x0 = -w / 2 + (c * w) / cols + 0.03;
      const x1 = -w / 2 + ((c + 1) * w) / cols - 0.03;
      let x = x0;
      const kind = rnd();
      if (kind < 0.22) {
        // storage boxes
        const bw = Math.min(0.32, x1 - x0);
        g.add(k.rbox(bw, Math.min(0.22, space), 0.3, 0.01, boxMats[Math.floor(rnd() * 3)], x0 + bw / 2, y + 0.011 + Math.min(0.22, space) / 2, 0.01));
        x += bw + 0.03;
      }
      while (x < x1 - 0.03) {
        const bw = 0.018 + rnd() * 0.03;
        const bh = Math.min(space - 0.01, 0.17 + rnd() * 0.12);
        const bd = 0.17 + rnd() * 0.08;
        if (rnd() < 0.08 && x + bh < x1) {
          // a book lying flat
          g.add(k.rbox(bh, bw, bd, 0.003, bookMats[Math.floor(rnd() * bookMats.length)], x + bh / 2, y + 0.011 + bw / 2, 0.02));
          x += bh + 0.01;
          continue;
        }
        const book = k.rbox(bw, bh, bd, 0.003, bookMats[Math.floor(rnd() * bookMats.length)], x + bw / 2, y + 0.011 + bh / 2, 0.02 + (d - bd) / 2 - 0.02);
        if (rnd() < 0.1) {
          book.matrixAutoUpdate = true;
          book.rotation.z = -0.18;
          book.position.x += 0.02;
          book.updateMatrix();
          x += 0.05;
        }
        g.add(book);
        x += bw + 0.002;
        if (rnd() < 0.06) x += 0.06;
      }
    }
  }
  return g;
}

/** Interactive flat panel (86") with side whiteboards and a control strip. */
export function smartBoard(k: Kit, M: Mats, screenTex: THREE.Texture) {
  const g = new THREE.Group();
  const W = 1.92;
  const H = 1.1;
  const cy = 1.5;
  g.add(k.rbox(W + 0.06, H + 0.06, 0.07, 0.01, M.black, 0, cy, 0.035));
  const screen = new THREE.Mesh(k.track(new THREE.PlaneGeometry(W, H)), k.basic("#FFFFFF", { map: screenTex, toneMapped: false }));
  screen.position.set(0, cy, 0.0712);
  g.add(screen);
  // glass cover reflection
  const cover = new THREE.Mesh(k.track(new THREE.PlaneGeometry(W, H)), k.pbr({ color: "#000000", rough: 0.05, transparent: true, opacity: 0.12, env: 1.4 }));
  cover.position.set(0, cy, 0.0718);
  g.add(cover);
  g.add(k.rbox(0.16, 0.025, 0.04, 0.006, M.darkAlu, 0, cy + H / 2 + 0.045, 0.06));
  // whiteboards
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 + 0.62);
    g.add(k.rbox(1.08, 1.18, 0.03, 0.008, M.alu, x, cy, 0.015));
    const wb = k.box(1.04, 1.14, 0.004, k.pbr({ color: "#F7F7F5", rough: 0.12, env: 1.2 }), x, cy, 0.032);
    g.add(wb);
    g.add(k.rbox(0.9, 0.025, 0.06, 0.006, M.alu, x, cy - 0.6, 0.05));
    ["#1F4A3F", "#7A2E3A", "#2D4157"].forEach((c, i) => g.add(k.rbox(0.13, 0.018, 0.018, 0.008, k.pbr({ color: c, rough: 0.4 }), x - 0.2 + i * 0.16, cy - 0.576, 0.05)));
  }
  // marker scribbles on the left whiteboard
  const scribble = k.canvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(31,74,63,0.9)";
    ctx.fillStyle = "rgba(31,74,63,0.9)";
    ctx.lineWidth = 6;
    ctx.font = '500 54px "Noto Sans", Arial';
    ctx.fillText("04.12 · Бейсенбі", 40, 90);
    ctx.fillStyle = "rgba(122,46,58,0.9)";
    ctx.font = '600 64px "Noto Sans", Arial';
    ctx.fillText("2 + 2 + 2 = 2 × 3", 40, 230);
    ctx.fillStyle = "rgba(45,65,87,0.9)";
    ctx.font = '500 48px "Noto Sans", Arial';
    ctx.fillText("Үй тапсырмасы:", 40, 360);
    ctx.fillText("№ 4, 5 (32-бет)", 40, 430);
  });
  const sc = new THREE.Mesh(k.track(new THREE.PlaneGeometry(1.0, 1.0)), k.track(new THREE.MeshStandardMaterial({ map: scribble, transparent: true, roughness: 0.3, depthWrite: false })));
  sc.position.set(-(W / 2 + 0.62), cy, 0.035);
  g.add(sc);
  // control strip under the screen (buttons are added by the world, they are interactive)
  g.add(k.rbox(1.0, 0.06, 0.12, 0.01, M.darkAlu, 0, cy - H / 2 - 0.06, 0.06));
  return { group: g, screen, controlY: cy - H / 2 - 0.06 };
}

/** Wall clock that shows the real time; returns hand pivots to update. */
export function wallClock(k: Kit, M: Mats, r = 0.17) {
  const g = new THREE.Group();
  const face = k.canvasTexture(256, 256, (ctx, w) => {
    ctx.fillStyle = "#FBFAF6";
    ctx.beginPath();
    ctx.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#222";
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const big = i % 5 === 0;
      ctx.save();
      ctx.translate(w / 2 + Math.sin(a) * w * 0.43, w / 2 - Math.cos(a) * w * 0.43);
      ctx.rotate(a);
      ctx.fillRect(-(big ? 3 : 1), -(big ? 10 : 4), big ? 6 : 2, big ? 20 : 8);
      ctx.restore();
    }
    ctx.font = '600 28px "Noto Sans", Arial';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillText(String(i), w / 2 + Math.sin(a) * w * 0.33, w / 2 - Math.cos(a) * w * 0.33);
    }
  });
  g.add(k.mesh(new THREE.CylinderGeometry(r + 0.015, r + 0.015, 0.045, 40).rotateX(Math.PI / 2), M.darkAlu, 0, 0, 0.022));
  const f = new THREE.Mesh(k.track(new THREE.CircleGeometry(r, 40)), k.track(new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 })));
  f.position.z = 0.046;
  g.add(f);
  const hand = (len: number, wid: number, z: number, color: string) => {
    const p = new THREE.Group();
    p.position.z = z;
    const m = new THREE.Mesh(k.track(new THREE.BoxGeometry(wid, len, 0.003).translate(0, len / 2 - 0.015, 0)), k.pbr({ color, rough: 0.5 }));
    p.add(m);
    g.add(p);
    return p;
  };
  const hours = hand(r * 0.55, 0.012, 0.05, "#1b1b1b");
  const minutes = hand(r * 0.8, 0.008, 0.053, "#1b1b1b");
  const seconds = hand(r * 0.85, 0.003, 0.056, "#A33B2F");
  g.add(new THREE.Mesh(k.track(new THREE.CircleGeometry(r, 40)), k.pbr({ color: "#FFFFFF", rough: 0.02, transparent: true, opacity: 0.08, env: 1.5 })).translateZ(0.06));
  const update = () => {
    const d = new Date();
    const s = d.getSeconds() + d.getMilliseconds() / 1000;
    const m = d.getMinutes() + s / 60;
    const h = (d.getHours() % 12) + m / 60;
    seconds.rotation.z = -(s / 60) * Math.PI * 2;
    minutes.rotation.z = -(m / 60) * Math.PI * 2;
    hours.rotation.z = -(h / 12) * Math.PI * 2;
  };
  update();
  return { group: g, update, dynamic: [hours, minutes, seconds] };
}

/** Panel radiator under a window. */
export function radiator(k: Kit, M: Mats, w: number): THREE.Group {
  const g = new THREE.Group();
  g.add(k.rbox(w, 0.5, 0.06, 0.012, M.paint, 0, 0.42, 0));
  const fins = Math.floor(w / 0.05);
  for (let i = 0; i < fins; i++) {
    const fin = k.box(0.012, 0.44, 0.012, M.paint, -w / 2 + 0.03 + i * ((w - 0.06) / (fins - 1)), 0.42, 0.034);
    fin.castShadow = false;
    g.add(fin);
  }
  g.add(k.cyl(0.012, 0.012, 0.17, M.chrome, w / 2 - 0.04, 0.085, 0));
  g.add(k.rbox(0.03, 0.06, 0.03, 0.01, M.paint, w / 2 + 0.01, 0.66, 0.01));
  return g;
}

/** Ceiling LED panel (0.6 × 0.6 or 0.6 × 1.2), facing down. */
export function ledPanel(k: Kit, M: Mats, w = 0.6, d = 0.6): THREE.Group {
  const g = new THREE.Group();
  g.add(k.box(w + 0.03, 0.02, d + 0.03, M.alu, 0, -0.01, 0));
  const p = k.box(w, 0.004, d, M.ledPanel, 0, -0.022, 0);
  p.castShadow = false;
  g.add(p);
  g.traverse((o) => ((o as THREE.Mesh).castShadow = false));
  return g;
}

/** Potted plant with leaf cards. */
export function plant(k: Kit, M: Mats, size = 1, potColor = "#E9E4DA"): THREE.Group {
  const g = new THREE.Group();
  const pot = k.mesh(metreUV(new THREE.CylinderGeometry(0.15 * size, 0.11 * size, 0.3 * size, 24)), k.pbr({ color: potColor, rough: 0.5 }), 0, 0.15 * size, 0);
  g.add(pot);
  g.add(k.cyl(0.14 * size, 0.14 * size, 0.01, k.pbr({ color: "#3B2B20", rough: 1 }), 0, 0.29 * size, 0, 16));
  g.add(leafCluster(k, 0.5 * size, 0.65 * size, 26, "#2F5A2C", "#6F9A4B", 0.33 * size));
  return g;
}

let LEAF_MATS: { kit: Kit; m: Map<string, THREE.MeshStandardMaterial> } | null = null;
function leafMat(k: Kit, dark: string, light: string) {
  if (!LEAF_MATS || LEAF_MATS.kit !== k) LEAF_MATS = { kit: k, m: new Map() };
  const key = dark + light;
  let m = LEAF_MATS.m.get(key);
  if (!m) {
    m = k.track(new THREE.MeshStandardMaterial({ map: k.track(leafTexture(dark, light)), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 }));
    LEAF_MATS.m.set(key, m);
  }
  return m;
}

/** Bushy cluster of crossed leaf cards around a centre. */
export function leafCluster(k: Kit, radius: number, height: number, cards: number, dark: string, light: string, y0: number, seed = 3): THREE.Mesh {
  const m = new THREE.Mesh(k.track(leafClusterGeo(radius, height, cards, y0, seed)), leafMat(k, dark, light));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Geometry of a leaf cluster (normals point away from the cluster centre for soft volumetric shading). */
export function leafClusterGeo(radius: number, height: number, cards: number, y0: number, seed = 3): THREE.BufferGeometry {
  const geos: THREE.BufferGeometry[] = [];
  let s = seed * 7 + 1;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < cards; i++) {
    const size = radius * (0.7 + rnd() * 0.6);
    const pg = new THREE.PlaneGeometry(size, size);
    pg.rotateX(-Math.PI / 2 + (rnd() - 0.5) * 1.6);
    pg.rotateY(rnd() * Math.PI * 2);
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * radius * 0.6;
    pg.translate(Math.cos(a) * r, y0 + rnd() * height, Math.sin(a) * r);
    geos.push(pg);
  }
  const merged = mergeAll(geos);
  const p = merged.attributes.position;
  const n = merged.attributes.normal;
  const c = new THREE.Vector3(0, y0 + height / 2, 0);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).sub(c).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return merged;
}

function mergeAll(geos: THREE.BufferGeometry[]) {
  const total = geos.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  const idx: number[] = [];
  let o = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    uv.set(g.attributes.uv.array as Float32Array, o * 2);
    const ia = g.index!.array;
    for (let j = 0; j < ia.length; j++) idx.push(ia[j] + o);
    o += g.attributes.position.count;
    g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  m.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  m.setIndex(idx);
  return m;
}

/** School backpack (for chairs / floor). */
export function backpack(k: Kit, color: string): THREE.Group {
  const g = new THREE.Group();
  const m = k.pbr({ tex: "fabric", color, rough: 1 });
  g.add(k.rbox(0.27, 0.34, 0.13, 0.05, m, 0, 0.17, 0, 3));
  g.add(k.rbox(0.2, 0.16, 0.05, 0.03, m, 0, 0.11, 0.08, 3));
  g.add(k.rbox(0.18, 0.012, 0.01, 0.004, k.pbr({ color: "#1E1E1E", rough: 0.5 }), 0, 0.2, 0.106));
  g.add(k.rbox(0.07, 0.02, 0.06, 0.008, k.pbr({ color: "#1E1E1E", rough: 0.6 }), 0, 0.345, -0.02));
  return g;
}

/** Steel locker bank (columns × 2 tiers); returns group + its footprint. */
export function lockers(k: Kit, M: Mats, count: number, colors: string[]): THREE.Group {
  const g = new THREE.Group();
  const w = 0.4;
  const H = 1.8;
  const D = 0.45;
  g.add(k.rbox(count * w + 0.02, 0.08, D - 0.03, 0.005, M.black, 0, 0.04, -0.01));
  g.add(k.box(count * w + 0.02, H - 0.08, D - 0.02, k.pbr({ color: "#5F6763", rough: 0.5, metal: 0.4 }), 0, 0.08 + (H - 0.08) / 2, -0.012));
  const vent = k.pbr({ color: "#1B1D1C", rough: 0.7 });
  for (let i = 0; i < count; i++) {
    const x = -(count * w) / 2 + w / 2 + i * w;
    const mat = k.pbr({ color: colors[i % colors.length], rough: 0.38, metal: 0.45 });
    for (const tier of [0, 1]) {
      const y0 = 0.09 + tier * 0.86;
      g.add(k.rbox(w - 0.012, 0.84, 0.02, 0.004, mat, x, y0 + 0.42, D / 2 - 0.01));
      for (let v = 0; v < 4; v++) {
        const s = k.box(w * 0.5, 0.006, 0.004, vent, x, y0 + 0.7 + v * 0.028, D / 2 + 0.001);
        s.castShadow = false;
        g.add(s);
      }
      g.add(k.rbox(0.025, 0.11, 0.025, 0.006, M.chrome, x + w / 2 - 0.05, y0 + 0.42, D / 2 + 0.012));
      const label = k.box(0.08, 0.035, 0.003, M.paper, x, y0 + 0.62, D / 2 + 0.001);
      label.castShadow = false;
      g.add(label);
    }
  }
  return g;
}

/** Door leaf (0.9 × 2.1 m) inside a pivot at its hinge edge; frame + architraves added to `frameParent`. */
export function doorLeaf(k: Kit, M: Mats, opts: { width: number; height: number; leafMat: THREE.Material; glass: THREE.Material; handleSide: 1 | -1; vision?: "strip" | "full" }) {
  const leaf = new THREE.Group();
  const { width: w, height: h } = opts;
  const t = 0.045;
  if (opts.vision === "full") {
    // aluminium-framed glass door
    leaf.add(k.rbox(0.08, h, t, 0.006, opts.leafMat, 0.04, h / 2, 0));
    leaf.add(k.rbox(0.08, h, t, 0.006, opts.leafMat, w - 0.04, h / 2, 0));
    leaf.add(k.rbox(w, 0.1, t, 0.006, opts.leafMat, w / 2, h - 0.05, 0));
    leaf.add(k.rbox(w, 0.22, t, 0.006, opts.leafMat, w / 2, 0.11, 0));
    const gl = k.box(w - 0.16, h - 0.32, 0.012, opts.glass, w / 2, 0.22 + (h - 0.32) / 2, 0);
    gl.castShadow = false;
    leaf.add(gl);
    // long bar handle on both faces
    for (const sz of [-1, 1]) {
      const hx = w - 0.14;
      leaf.add(k.cyl(0.016, 0.016, 1.1, M.chrome, hx, 1.05, sz * 0.07, 16));
      for (const yy of [0.6, 1.5]) leaf.add(k.tube(v3(hx, yy, sz * 0.02), v3(hx, yy, sz * 0.07), 0.01, M.chrome, 8));
    }
  } else {
    leaf.add(k.rbox(w, h, t, 0.004, opts.leafMat, w / 2, h / 2, 0));
    if (opts.vision === "strip") {
      const gl = k.box(0.16, 1.0, t + 0.004, opts.glass, w - 0.3, 1.35, 0);
      gl.castShadow = false;
      leaf.add(gl);
      leaf.add(k.box(0.2, 1.04, t + 0.002, M.alu, w - 0.3, 1.35, 0));
    }
    leaf.add(k.box(w - 0.04, 0.22, t + 0.003, M.alu, w / 2, 0.13, 0));
    // lever handles both sides
    for (const sz of [-1, 1]) {
      const hx = w - 0.07;
      leaf.add(k.cyl(0.026, 0.026, 0.012, M.chrome, hx, 1.02, sz * (t / 2 + 0.006), 20).rotateX(Math.PI / 2));
      leaf.add(k.tube(v3(hx, 1.02, sz * (t / 2 + 0.01)), v3(hx, 1.02, sz * (t / 2 + 0.05)), 0.009, M.chrome, 10));
      leaf.add(k.tube(v3(hx, 1.02, sz * (t / 2 + 0.05)), v3(hx - 0.13, 1.02, sz * (t / 2 + 0.055)), 0.009, M.chrome, 10));
    }
    for (const y of [0.25, 1.05, 1.85]) leaf.add(k.cyl(0.008, 0.008, 0.1, M.chrome, 0.0, y, 0, 8));
  }
  leaf.traverse((o) => o.updateMatrix());
  return leaf;
}

/** Architrave frame around an opening in a wall; the wall's surface plane is at `face` (normal along +z of the group). */
export function doorFrame(k: Kit, M: Mats, w: number, h: number, mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const a = 0.07;
  g.add(k.rbox(a, h + a, 0.025, 0.004, mat, -w / 2 - a / 2, (h + a) / 2, 0.0125));
  g.add(k.rbox(a, h + a, 0.025, 0.004, mat, w / 2 + a / 2, (h + a) / 2, 0.0125));
  g.add(k.rbox(w + 2 * a, a, 0.025, 0.004, mat, 0, h + a / 2, 0.0125));
  // door closer
  g.add(k.rbox(0.3, 0.05, 0.05, 0.01, M.alu, w / 2 - 0.25, h + 0.035, 0.05));
  void M;
  return g;
}

/** Window with aluminium frame, mullion/transom and glass, for an opening w × h; outer face at z = 0, room on +z. */
export function windowUnit(k: Kit, M: Mats, w: number, h: number): THREE.Group {
  const g = new THREE.Group();
  const f = 0.06;
  const d = 0.08;
  const z = -0.12;
  g.add(k.rbox(w, f, d, 0.004, M.darkAlu, 0, f / 2, z), k.rbox(w, f, d, 0.004, M.darkAlu, 0, h - f / 2, z));
  g.add(k.rbox(f, h, d, 0.004, M.darkAlu, -w / 2 + f / 2, h / 2, z), k.rbox(f, h, d, 0.004, M.darkAlu, w / 2 - f / 2, h / 2, z));
  g.add(k.rbox(0.05, h - 2 * f, d * 0.9, 0.004, M.darkAlu, 0, h / 2, z));
  g.add(k.rbox(w - 2 * f, 0.05, d * 0.9, 0.004, M.darkAlu, 0, h * 0.72, z));
  const glass = k.box(w - 0.1, h - 0.1, 0.01, M.glass, 0, h / 2, z);
  glass.castShadow = false;
  glass.receiveShadow = false;
  g.add(glass);
  // opening handle
  g.add(k.rbox(0.025, 0.12, 0.03, 0.006, M.steelLight, -0.08, h * 0.45, z + 0.05));
  return g;
}

/** Roller blind (partly lowered) for a window w wide. */
export function rollerBlind(k: Kit, w: number, drop: number, color = "#E9E2D2"): THREE.Group {
  const g = new THREE.Group();
  const fab = k.pbr({ tex: "fabric", color, rough: 1, side: THREE.DoubleSide });
  g.add(k.cyl(0.035, 0.035, w + 0.04, k.pbr({ color: "#F2F1EE", rough: 0.4 }), 0, 0, 0, 16).rotateZ(Math.PI / 2));
  const cloth = k.box(w, drop, 0.004, fab, 0, -drop / 2, 0.03);
  g.add(cloth);
  g.add(k.rbox(w, 0.025, 0.012, 0.004, k.pbr({ color: "#BEB7A8", rough: 0.5 }), 0, -drop, 0.03));
  g.traverse((o) => o.updateMatrix());
  return g;
}

/** Framed print (poster) with canvas content. */
export function framedPoster(k: Kit, M: Mats, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, frame: THREE.Material = M.oak): THREE.Group {
  const g = new THREE.Group();
  const f = 0.025;
  g.add(k.rbox(w + 2 * f, h + 2 * f, 0.025, 0.004, frame, 0, 0, 0.0125));
  const tex = k.canvasTexture(Math.round(512 * (w / Math.max(w, h))), Math.round(512 * (h / Math.max(w, h))), draw);
  const art = new THREE.Mesh(k.track(new THREE.PlaneGeometry(w, h)), k.track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })));
  art.position.z = 0.0255;
  art.receiveShadow = true;
  g.add(art);
  const gl = new THREE.Mesh(k.track(new THREE.PlaneGeometry(w, h)), k.pbr({ color: "#000000", rough: 0.05, transparent: true, opacity: 0.05, env: 1.3 }));
  gl.position.z = 0.027;
  g.add(gl);
  return g;
}

/** Printed notebook page texture (lined paper with handwriting). */
export function notebookTexture(k: Kit, lines: string[]): THREE.CanvasTexture {
  return k.canvasTexture(256, 320, (ctx, w, h) => {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#BFD3E6";
    ctx.lineWidth = 1.5;
    for (let y = 40; y < h; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "#E7A3A3";
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(30, h);
    ctx.stroke();
    ctx.fillStyle = "#2B4C7E";
    ctx.font = 'italic 500 26px "Noto Sans", Arial';
    lines.forEach((l, i) => ctx.fillText(l, 40, 102 + i * 44));
  });
}

/** Educational app screen for classroom computers. */
export function appScreen(k: Kit, title: string, accent: string): THREE.CanvasTexture {
  return k.canvasTexture(512, 300, (ctx, w, h) => {
    ctx.fillStyle = "#F7F5F0";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 44);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '600 22px "Noto Sans", Arial';
    ctx.fillText(title, 18, 29);
    for (let i = 0; i < 6; i++) {
      const x = 18 + (i % 3) * 164;
      const y = 62 + Math.floor(i / 3) * 112;
      ctx.fillStyle = "#FFFFFF";
      roundRect(ctx, x, y, 150, 98, 12);
      ctx.fill();
      ctx.strokeStyle = "#E3DED3";
      ctx.stroke();
      ctx.fillStyle = i % 2 ? "#B6975B" : accent;
      ctx.beginPath();
      ctx.arc(x + 30, y + 34, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2B2B2B";
      ctx.font = '500 15px "Noto Sans", Arial';
      wrapText(ctx, ["Көбейту", "Ойын", "Тест", "Әліппе", "Логика", "Сурет"][i], x + 56, y + 40, 90, 18, 2);
    }
  });
}

// ── outdoor ───────────────────────────────────────────────────────────────

/** Deciduous tree: tapered trunk and branches (static) + one merged crown mesh (sways). */
export function tree(k: Kit, seed: number, scale = 1) {
  const g = new THREE.Group();
  const bark = k.pbr({ tex: "concrete", color: "#6B5442", rough: 1, tileScale: 0.4 });
  g.add(k.mesh(metreUV(new THREE.CylinderGeometry(0.09 * scale, 0.16 * scale, 2.6 * scale, 10)), bark, 0, 1.3 * scale, 0));
  let s = seed * 13 + 5;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const base = 2.4 * scale;
  const ends: THREE.Vector3[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + rnd();
    const end = v3(Math.cos(a) * 1.1 * scale, base + (0.8 + rnd() * 0.9) * scale, Math.sin(a) * 1.1 * scale);
    g.add(k.tube(v3(0, base - 0.3 * scale, 0), end, 0.05 * scale, bark, 6));
    ends.push(end);
  }
  ends.push(v3(0, base + 1.9 * scale, 0));
  g.add(k.tube(v3(0, base - 0.4 * scale, 0), v3(0, base + 1.9 * scale, 0), 0.07 * scale, bark, 6));
  const geos = ends.map((e, i) => leafClusterGeo(1.35 * scale, 1.0 * scale, 18, 0, seed * 10 + i).translate(e.x, e.y - 0.45 * scale - base, e.z));
  const crownGeo = k.track(mergeAll(geos));
  const crown = new THREE.Mesh(crownGeo, leafMat(k, seed % 2 ? "#3F6A2E" : "#4C7A35", "#8DB05C"));
  crown.castShadow = true;
  crown.receiveShadow = true;
  crown.position.y = base;
  g.add(crown);
  return { group: g, crown };
}

/** Low shrub (planters, hedges). */
export function shrub(k: Kit, r: number, seed: number): THREE.Mesh {
  return leafCluster(k, r, r * 0.8, 16, "#335A2A", "#79A250", 0.05, seed);
}

/** Park bench: concrete plinths + oak slats. Long side along x. */
export function bench(k: Kit, M: Mats, len = 1.8): THREE.Group {
  const g = new THREE.Group();
  const conc = k.pbr({ tex: "concrete", color: "#D9D4CB" });
  for (const sx of [-1, 1]) g.add(k.rbox(0.12, 0.42, 0.45, 0.02, conc, sx * (len / 2 - 0.2), 0.21, 0));
  for (let i = 0; i < 5; i++) g.add(k.rbox(len, 0.04, 0.075, 0.008, M.oak, 0, 0.44, -0.18 + i * 0.09));
  return g;
}

/** Street lamp: slim pole with an LED head. */
export function lampPost(k: Kit, M: Mats): THREE.Group {
  const g = new THREE.Group();
  g.add(k.cyl(0.045, 0.06, 4.2, M.darkAlu, 0, 2.1, 0, 12));
  g.add(k.rbox(0.18, 0.06, 0.5, 0.02, M.darkAlu, 0, 4.2, 0.18));
  const led = k.box(0.12, 0.01, 0.4, k.pbr({ color: "#FFFFFF", emissive: "#FFF2D9", emissiveIntensity: 0.6 }), 0, 4.165, 0.2);
  led.castShadow = false;
  g.add(led);
  g.add(k.cyl(0.12, 0.12, 0.1, conc(k), 0, 0.05, 0, 16));
  return g;
}
const conc = (k: Kit) => k.pbr({ tex: "concrete", color: "#D2CCC2" });
