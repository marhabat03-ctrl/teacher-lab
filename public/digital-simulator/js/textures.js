/* ==========================================================================
 * Процедуралық текстуралар (Canvas 2D → THREE.CanvasTexture)
 * Сыртқы сурет қажет емес: экрандар, портреттер, тақта — бәрі кодпен салынады.
 * ========================================================================== */
window.KA = window.KA || {};

KA.textures = (function () {
  const FONT = '"Segoe UI", "Inter", "Roboto", "Helvetica Neue", Arial, sans-serif';

  function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  function tex(c) {
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function glowText(ctx, text, x, y, size, color, blur, weight) {
    ctx.font = `${weight || 700} ${size}px ${FONT}`;
    ctx.shadowColor = color; ctx.shadowBlur = blur || 0;
    ctx.fillStyle = color; ctx.fillText(text, x, y);
    ctx.shadowBlur = 0;
  }
  /* Қошқар мүйіз нақышы (стильдендірілген) */
  function ornament(ctx, cx, cy, s, color, lw) {
    ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = color; ctx.lineWidth = lw || 2;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(s * 0.2, -s * 0.6, s * 0.9, -s * 0.5, s * 0.7, -s * 0.15);
      ctx.bezierCurveTo(s * 0.55, s * 0.1, s * 0.3, -s * 0.05, s * 0.42, -s * 0.25);
      ctx.stroke();
    }
    ctx.restore();
  }

  function smartBoard() {
    const c = canvas(2048, 1024), x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 2048, 1024);
    g.addColorStop(0, "#04122b"); g.addColorStop(1, "#0a2350");
    x.fillStyle = g; x.fillRect(0, 0, 2048, 1024);
    // тор
    x.strokeStyle = "rgba(0,212,255,0.07)"; x.lineWidth = 1;
    for (let i = 0; i < 2048; i += 48) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 1024); x.stroke(); }
    for (let j = 0; j < 1024; j += 48) { x.beginPath(); x.moveTo(0, j); x.lineTo(2048, j); x.stroke(); }
    glowText(x, "AI ҚОЛДАУШЫ", 90, 130, 92, "#00d4ff", 30, 800);
    x.font = `500 38px ${FONT}`; x.fillStyle = "rgba(255,255,255,0.75)";
    x.fillText("Қорқыт Ата атындағы Қызылорда университеті · Зияткерлік оқу жүйесі", 94, 190);
    // 4 модуль
    const mods = [["Түсіндіру", "3D визуализация"], ["Сұрақтар", "Лезде жауап"], ["Тапсырмалар", "Бейімделген кейс"], ["Ресурстар", "Электронды кітапхана"]];
    mods.forEach((m, i) => {
      const bx = 90 + (i % 2) * 470, by = 260 + Math.floor(i / 2) * 330;
      rr(x, bx, by, 430, 290, 26);
      x.fillStyle = "rgba(0,212,255,0.08)"; x.fill();
      x.strokeStyle = "rgba(0,212,255,0.6)"; x.lineWidth = 3; x.stroke();
      x.fillStyle = "#00d4ff"; x.beginPath(); x.arc(bx + 70, by + 80, 34, 0, Math.PI * 2); x.fill();
      glowText(x, String(i + 1), bx + 58, by + 95, 44, "#04122b", 0, 800);
      glowText(x, m[0], bx + 40, by + 185, 52, "#ffffff", 12, 700);
      x.font = `400 32px ${FONT}`; x.fillStyle = "rgba(160,220,255,0.85)"; x.fillText(m[1], bx + 40, by + 240);
    });
    // ДНҚ спиралі (3D модель белгісі)
    const cx = 1500, cy = 560;
    for (let i = 0; i < 46; i++) {
      const t = i / 45, yy = cy - 360 + t * 720, ph = t * Math.PI * 4;
      const a = Math.sin(ph) * 190, b = Math.sin(ph + Math.PI) * 190, z = Math.cos(ph);
      x.strokeStyle = `rgba(120,230,255,${0.25 + 0.25 * (z + 1)})`; x.lineWidth = 3;
      x.beginPath(); x.moveTo(cx + a, yy); x.lineTo(cx + b, yy); x.stroke();
      x.fillStyle = "#00d4ff"; x.shadowColor = "#00d4ff"; x.shadowBlur = 16;
      x.beginPath(); x.arc(cx + a, yy, 9 + 3 * z, 0, 7); x.fill();
      x.fillStyle = "#7cf0ff"; x.beginPath(); x.arc(cx + b, yy, 9 - 3 * z, 0, 7); x.fill();
      x.shadowBlur = 0;
    }
    x.font = `600 34px ${FONT}`; x.fillStyle = "rgba(255,255,255,0.85)";
    x.fillText("Тақырып: ДНҚ құрылымы — 3D модель", 1230, 980);
    ornament(x, 1950, 90, 50, "rgba(0,212,255,0.5)", 3);
    return tex(c);
  }

  function chalkboard() {
    const c = canvas(2048, 1024), x = c.getContext("2d");
    x.fillStyle = "#1f3b2c"; x.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 2500; i++) { // бор дақтары
      x.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`;
      x.fillRect(Math.random() * 2048, Math.random() * 1024, Math.random() * 40, Math.random() * 6);
    }
    x.fillStyle = "rgba(240,240,225,0.88)";
    x.font = `italic 600 80px "Comic Sans MS", "Segoe Print", cursive`;
    x.fillText("Сынып жұмысы", 120, 170);
    x.font = `italic 500 58px "Comic Sans MS", "Segoe Print", cursive`;
    x.fillText("Тақырып: Фотосинтез", 120, 300);
    x.fillText("6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂", 120, 420);
    x.fillText("Үй тапсырмасы: §12, 3-сұрақ", 120, 560);
    x.strokeStyle = "rgba(240,240,225,0.7)"; x.lineWidth = 6;
    x.beginPath(); x.arc(1600, 420, 180, 0, Math.PI * 2); x.stroke();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.beginPath(); x.moveTo(1600 + Math.cos(a) * 210, 420 + Math.sin(a) * 210); x.lineTo(1600 + Math.cos(a) * 290, 420 + Math.sin(a) * 290); x.stroke(); }
    x.font = `italic 500 46px "Comic Sans MS", cursive`; x.fillText("Күн", 1555, 437);
    x.fillText("03.12", 1760, 900);
    return tex(c);
  }

  function portrait(fig, digital) {
    const c = canvas(512, 680), x = c.getContext("2d");
    if (digital) {
      const g = x.createLinearGradient(0, 0, 0, 680);
      g.addColorStop(0, "#081a36"); g.addColorStop(1, "#02060f");
      x.fillStyle = g; x.fillRect(0, 0, 512, 680);
      x.strokeStyle = fig.color; x.lineWidth = 10; x.shadowColor = fig.color; x.shadowBlur = 30;
      rr(x, 14, 14, 484, 652, 22); x.stroke(); x.shadowBlur = 0;
    } else {
      x.fillStyle = "#d8c9a8"; x.fillRect(0, 0, 512, 680);
      x.strokeStyle = "#6b5634"; x.lineWidth = 18; x.strokeRect(9, 9, 494, 662);
    }
    // стильдендірілген силуэт (бейне)
    const col = digital ? fig.color : "#5c4a2e";
    const rg = x.createRadialGradient(256, 250, 10, 256, 250, 200);
    rg.addColorStop(0, digital ? "rgba(0,212,255,0.35)" : "rgba(92,74,46,0.25)"); rg.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = rg; x.fillRect(0, 0, 512, 520);
    x.fillStyle = col; x.globalAlpha = digital ? 0.9 : 0.75;
    x.beginPath(); x.ellipse(256, 220, 78, 96, 0, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.moveTo(96, 500); x.quadraticCurveTo(256, 300, 416, 500); x.lineTo(416, 520); x.lineTo(96, 520); x.fill();
    x.globalAlpha = 1;
    if (digital) {
      x.strokeStyle = "rgba(0,212,255,0.35)"; x.lineWidth = 1;
      for (let y = 100; y < 520; y += 8) { x.beginPath(); x.moveTo(60, y); x.lineTo(452, y); x.stroke(); }
    }
    x.textAlign = "center";
    if (digital) {
      glowText(x, fig.name, 256, 585, fig.name.length > 14 ? 38 : 46, "#ffffff", 14, 700);
      x.font = `500 30px ${FONT}`; x.fillStyle = fig.color; x.fillText(fig.years, 256, 630);
    } else {
      x.font = `700 ${fig.name.length > 14 ? 36 : 44}px Georgia, serif`; x.fillStyle = "#3c2f1b"; x.fillText(fig.name, 256, 590);
      x.font = `400 28px Georgia, serif`; x.fillText(fig.years, 256, 632);
    }
    return tex(c);
  }

  function navDisplay(now) {
    const c = canvas(640, 1280), x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 1280);
    g.addColorStop(0, "#061632"); g.addColorStop(1, "#020814");
    x.fillStyle = g; x.fillRect(0, 0, 640, 1280);
    const d = now || new Date();
    const hh = String(d.getHours()).padStart(2, "0"), mm = String(d.getMinutes()).padStart(2, "0");
    glowText(x, `${hh}:${mm}`, 40, 120, 104, "#00d4ff", 26, 800);
    x.font = `500 30px ${FONT}`; x.fillStyle = "#cfe8ff";
    x.fillText("Қызылорда · ☀ +4°C · жел 3 м/с", 44, 175);
    const sect = (t, y) => { glowText(x, t, 40, y, 38, "#7cf0ff", 10, 700); x.fillStyle = "rgba(0,212,255,0.4)"; x.fillRect(40, y + 14, 560, 2); };
    sect("Сабақ кестесі", 260);
    [["09:00", "Педагогика", "201"], ["10:50", "AI негіздері", "305"], ["13:30", "Қазақ әдебиеті", "112"]].forEach((r, i) => {
      x.font = `600 32px ${FONT}`; x.fillStyle = "#fff"; x.fillText(r[0], 44, 320 + i * 56);
      x.font = `400 32px ${FONT}`; x.fillText(r[1], 170, 320 + i * 56);
      x.fillStyle = "#00d4ff"; x.fillText(r[2], 530, 320 + i * 56);
    });
    sect("Бос аудиториялар", 530);
    ["103", "104", "105"].forEach((r, i) => {
      rr(x, 44 + i * 190, 570, 170, 90, 16); x.fillStyle = "rgba(0,255,170,0.12)"; x.fill();
      x.strokeStyle = "#00ffaa"; x.lineWidth = 3; x.stroke();
      x.font = `700 40px ${FONT}`; x.fillStyle = "#00ffaa"; x.fillText(r, 88 + i * 190, 630);
    });
    sect("Жүктеме", 740);
    const t = d.getMinutes() + d.getSeconds() / 60;
    [["Асхана", 0.55 + 0.25 * Math.sin(t / 3)], ["Коворкинг", 0.35 + 0.2 * Math.cos(t / 4)], ["Кітапхана", 0.5]].forEach((r, i) => {
      const y = 800 + i * 80;
      x.font = `500 30px ${FONT}`; x.fillStyle = "#fff"; x.fillText(r[0], 44, y);
      rr(x, 250, y - 26, 340, 30, 15); x.fillStyle = "rgba(255,255,255,0.1)"; x.fill();
      rr(x, 250, y - 26, 340 * r[1], 30, 15); x.fillStyle = r[1] > 0.7 ? "#ff8a5c" : "#00d4ff"; x.fill();
    });
    sect("Навигация", 1060);
    x.font = `500 32px ${FONT}`; x.fillStyle = "#fff";
    x.fillText("↑ Кітапхана — 2-қабат", 44, 1120);
    x.fillText("→ Коворкинг — 1-қабат, 120", 44, 1170);
    x.fillText("← Асхана — 1-қабат", 44, 1220);
    return c;
  }

  function noticeBoard() {
    const c = canvas(640, 1280), x = c.getContext("2d");
    x.fillStyle = "#a07a4f"; x.fillRect(0, 0, 640, 1280);
    for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(60,40,20,${Math.random() * 0.25})`; x.fillRect(Math.random() * 640, Math.random() * 1280, 3, 3); }
    const paper = (px, py, w, h, lines, rot) => {
      x.save(); x.translate(px, py); x.rotate(rot);
      x.fillStyle = "#f2ecd9"; x.fillRect(0, 0, w, h);
      x.fillStyle = "#c0392b"; x.beginPath(); x.arc(w / 2, 14, 9, 0, 7); x.fill();
      x.fillStyle = "#333"; x.font = `600 30px Georgia, serif`; x.fillText(lines[0], 22, 64);
      x.font = `400 24px Georgia, serif`; lines.slice(1).forEach((l, i) => x.fillText(l, 22, 104 + i * 34));
      x.restore();
    };
    paper(40, 60, 540, 420, ["Сабақ кестесі", "Дс: Педагогика — 201", "Сс: Әдебиет — 112", "Ср: Информатика — 305", "Бс: Тарих — 210", "Жм: Дене шынықтыру"], -0.02);
    paper(60, 540, 500, 300, ["Хабарландыру!", "Кураторлық сағат", "жұма, 14:00", "Аудитория 104"], 0.03);
    paper(90, 900, 460, 300, ["Кітапхана", "Жұмыс уақыты:", "09:00 – 18:00"], -0.04);
    return c;
  }

  function deskScreen(i) {
    const c = canvas(512, 256), x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, "#04203f"); g.addColorStop(1, "#08345e");
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    glowText(x, `Студент · ${String(i + 1).padStart(2, "0")}`, 24, 50, 30, "#00d4ff", 10, 700);
    const labels = ["Зертхана", "Жоба", "Конспект", "Көмекші"];
    labels.forEach((l, k) => {
      rr(x, 24 + k * 120, 90, 104, 110, 14); x.fillStyle = "rgba(0,212,255,0.12)"; x.fill();
      x.strokeStyle = "rgba(0,212,255,0.6)"; x.lineWidth = 2; x.stroke();
      x.font = `500 19px ${FONT}`; x.fillStyle = "#fff"; x.fillText(l, 34 + k * 120, 185);
      x.fillStyle = "#00d4ff"; x.beginPath(); x.arc(76 + k * 120, 132, 18, 0, 7); x.fill();
    });
    x.fillStyle = "rgba(0,212,255,0.8)"; x.fillRect(24, 225, 300 + (i * 37) % 160, 8);
    return tex(c);
  }

  function motivation() {
    const c = canvas(2048, 256), x = c.getContext("2d");
    x.textAlign = "center";
    glowText(x, "Жаңа білім – Жаңа мүмкіндіктер – Жақсы болашақ", 1024, 150, 78, "#7cf0ff", 36, 700);
    x.fillStyle = "rgba(0,212,255,0.6)"; x.fillRect(224, 196, 1600, 3);
    return tex(c);
  }

  function signage(text, sub) {
    const c = canvas(1024, 256), x = c.getContext("2d");
    x.textAlign = "center";
    glowText(x, text, 512, 120, 72, "#ffffff", 22, 800);
    if (sub) { x.font = `500 38px ${FONT}`; x.fillStyle = "#7cf0ff"; x.fillText(sub, 512, 190); }
    return tex(c);
  }

  function ornamentStrip() {
    const c = canvas(1024, 128), x = c.getContext("2d");
    for (let i = 0; i < 8; i++) ornament(x, 64 + i * 128, 64, 52, "rgba(0,212,255,0.9)", 4);
    const t = tex(c); t.wrapS = THREE.RepeatWrapping; return t;
  }

  function floor() {
    const c = canvas(1024, 1024), x = c.getContext("2d");
    x.fillStyle = "#e9eef3"; x.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 40; i++) { // мәрмәр тамырлары
      x.strokeStyle = `rgba(120,130,150,${0.05 + Math.random() * 0.08})`; x.lineWidth = 1 + Math.random() * 2;
      x.beginPath(); let px = Math.random() * 1024, py = Math.random() * 1024; x.moveTo(px, py);
      for (let k = 0; k < 6; k++) { px += (Math.random() - 0.5) * 220; py += (Math.random() - 0.3) * 160; x.lineTo(px, py); }
      x.stroke();
    }
    x.strokeStyle = "rgba(90,100,120,0.25)"; x.lineWidth = 3;
    for (let i = 0; i <= 1024; i += 256) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 1024); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(1024, i); x.stroke(); }
    const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 5); return t;
  }

  return { tex, smartBoard, chalkboard, portrait, navDisplay, noticeBoard, deskScreen, motivation, signage, ornamentStrip, floor };
})();
