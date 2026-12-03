/* ==========================================================================
 * Интерфейс: ақпараттық терезе (glassmorphism), интерактивті виджеттер,
 * квест прогресі және қорытынды сертификат
 * ========================================================================== */
window.KA = window.KA || {};

KA.UI = (function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let timers = [];
  const clearTimers = () => { timers.forEach((t) => { clearInterval(t); clearTimeout(t); }); timers = []; };

  function toast(msg, ms) {
    const t = $("#toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), ms || 2600);
  }

  /* Мәтінді «AI жазып жатыр» эффектісімен шығару */
  function typeText(el, text) {
    el.textContent = ""; el.classList.add("typing");
    let i = 0;
    const t = setInterval(() => {
      i += 2; el.textContent = text.slice(0, i);
      if (i >= text.length) { clearInterval(t); el.classList.remove("typing"); }
    }, 18);
    timers.push(t);
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) { toast("Бұл браузерде дыбыстау қолжетімсіз"); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices();
    const v = voices.find((x) => /^kk/i.test(x.lang)) || voices.find((x) => /^ru/i.test(x.lang));
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "kk-KZ";
    u.rate = 0.95;
    speechSynthesis.speak(u);
  }

  /* ---------------- Виджеттер ---------------- */
  const widgets = {
    figures(root) {
      const F = KA.content.figures;
      root.innerHTML = `
        <h4>🤖 AI-аватармен сұхбат</h4>
        <div class="chips fig-tabs">${F.map((f, i) => `<button class="chip${i ? "" : " active"}" data-i="${i}">${esc(f.name)}</button>`).join("")}</div>
        <div class="fig-card"></div>`;
      const card = $(".fig-card", root);
      const show = (i) => {
        const f = F[i];
        card.innerHTML = `
          <div class="fig-head"><div class="avatar" style="--c:${f.color}">${esc(f.name[0])}</div>
            <div><b>${esc(f.name)}</b><small>${esc(f.years)}</small></div>
            <button class="mini" data-speak>🔊 Тыңдау</button></div>
          <p>${esc(f.bio)}</p>
          <p class="sub">Негізгі еңбектері:</p>
          <ul>${f.works.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>
          <p class="sub">AI-аватарға сұрақ қойыңыз:</p>
          <div class="chips">${f.qa.map((q, k) => `<button class="chip q" data-k="${k}">${esc(q[0])}</button>`).join("")}</div>
          <div class="ai-answer" hidden><span class="ai-badge">AI · ${esc(f.name)}</span><p></p></div>`;
        $("[data-speak]", card).onclick = () => speak(`${f.name}. ${f.bio}`);
        card.querySelectorAll(".q").forEach((b) => (b.onclick = () => {
          KA.Audio.click();
          const box = $(".ai-answer", card); box.hidden = false;
          typeText($("p", box), f.qa[+b.dataset.k][1]);
        }));
      };
      root.querySelectorAll(".fig-tabs .chip").forEach((b) => (b.onclick = () => {
        root.querySelectorAll(".fig-tabs .chip").forEach((x) => x.classList.remove("active"));
        b.classList.add("active"); KA.Audio.click(); show(+b.dataset.i);
      }));
      show(0);
    },

    board(root) {
      const M = KA.content.boardModules;
      root.innerHTML = `<h4>🖥 Модульдер</h4>
        <div class="chips">${M.map((m, i) => `<button class="chip${i ? "" : " active"}" data-i="${i}">${i + 1}. ${esc(m.label)}</button>`).join("")}</div>
        <div class="mod-body"></div>`;
      const body = $(".mod-body", root);
      const show = (i) => {
        const m = M[i];
        body.innerHTML = `<p>${esc(m.text)}</p><button class="btn-sm" data-run>▶ Іске қосу</button>
          <div class="progress" hidden><i></i></div><div class="ok" hidden></div>`;
        $("[data-run]", body).onclick = () => {
          KA.Audio.click();
          const p = $(".progress", body), ok = $(".ok", body); p.hidden = false; ok.hidden = true;
          let v = 0; const bar = $("i", p);
          const t = setInterval(() => { v += 7; bar.style.width = Math.min(v, 100) + "%"; if (v >= 100) { clearInterval(t); ok.hidden = false; ok.textContent = m.demo; KA.Audio.open(); } }, 40);
          timers.push(t);
        };
      };
      root.querySelectorAll(".chip").forEach((b) => (b.onclick = () => {
        root.querySelectorAll(".chip").forEach((x) => x.classList.remove("active"));
        b.classList.add("active"); KA.Audio.click(); show(+b.dataset.i);
      }));
      show(0);
    },

    desk(root) {
      const acts = [
        ["☁ Конспектіні бұлтқа сақтау", "Конспект бұлтқа сақталды: «Педагогика — 3-дәріс.pdf» ✓"],
        ["📡 Жобаны ортақ экранға шығару", "Топтық жоба бас смарт-тақтаға шығарылды ✓"],
        ["🧪 Зертханалық жұмысты модельдеу", "Виртуалды зертхана іске қосылды: «Ом заңы» тәжірибесі ✓"],
        ["🎙 Дауыстық көмекші", "Көмекші: «Сәлем! Бүгінгі тапсырманың мерзімі — жұма, 18:00.»"],
      ];
      root.innerHTML = `<h4>🖐 Үстел экранын сынап көріңіз</h4>
        <div class="desk-grid">${acts.map((a, i) => `<button class="tile" data-i="${i}">${esc(a[0])}</button>`).join("")}</div>
        <div class="progress" hidden><i></i></div><div class="ok" hidden></div>`;
      root.querySelectorAll(".tile").forEach((b) => (b.onclick = () => {
        KA.Audio.click();
        const p = $(".progress", root), ok = $(".ok", root), bar = $("i", p);
        p.hidden = false; ok.hidden = true; let v = 0;
        const t = setInterval(() => { v += 9; bar.style.width = Math.min(v, 100) + "%"; if (v >= 100) { clearInterval(t); ok.hidden = false; ok.textContent = acts[+b.dataset.i][1]; } }, 40);
        timers.push(t);
      }));
    },

    nav(root) {
      root.innerHTML = `<h4>🛰 Кампус — тікелей эфир <small class="demo">демо-деректер</small></h4>
        <div class="nav-grid">
          <div class="nav-clock"><b data-clock>--:--:--</b><small>Қызылорда · ☀ +4°C</small></div>
          <div><p class="sub">Бос аудиториялар</p><div class="rooms"><span>103</span><span>104</span><span>105</span></div></div>
        </div>
        <p class="sub">Жүктеме</p>
        <div class="loads">${["Асхана", "Коворкинг", "Кітапхана"].map((n) => `<div class="load"><span>${n}</span><div class="bar"><i></i></div><em></em></div>`).join("")}</div>
        <p class="sub">Маршрут</p>
        <div class="route"><span>📍 Сіз осындасыз</span><span>→</span><span>Дәліз</span><span>→</span><span>🏛 Кабинет 104</span><small>≈ 1 мин</small></div>`;
      const tick = () => {
        const d = new Date();
        $("[data-clock]", root).textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
        const s = d.getSeconds() / 60;
        root.querySelectorAll(".load").forEach((l, i) => {
          const v = Math.round(100 * [0.55 + 0.25 * Math.sin(s * 6.28), 0.35 + 0.2 * Math.cos(s * 6.28), 0.5][i]);
          $("i", l).style.width = v + "%"; $("i", l).classList.toggle("hot", v > 70); $("em", l).textContent = v + "%";
        });
      };
      tick(); timers.push(setInterval(tick, 1000));
    },

    faceid(root) {
      root.innerHTML = `<h4>🙂 Face ID арқылы кіруді сынап көріңіз</h4>
        <div class="scan"><div class="scan-face">🙂<i></i></div><div class="scan-info"><b data-st>Камераға қараңыз…</b><small data-sub>Турникет күтуде</small></div></div>
        <button class="btn-sm" data-go>▶ Сканерлеу</button>`;
      $("[data-go]", root).onclick = () => {
        KA.Audio.click();
        const box = $(".scan", root), st = $("[data-st]", root), sub = $("[data-sub]", root);
        box.classList.remove("ok"); box.classList.add("run"); st.textContent = "Тануда…"; sub.textContent = "Бет-әлпет үлгісі салыстырылуда";
        timers.push(setTimeout(() => {
          box.classList.remove("run"); box.classList.add("ok"); KA.Audio.open();
          const t = new Date();
          st.textContent = "Кіруге рұқсат ✓"; sub.textContent = `Студент · 0,8 с · қатысу ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")} тіркелді`;
        }, 1600));
      };
    },

    rfid(root) {
      root.innerHTML = `<h4>🧥 Киімді тапсыру</h4>
        <div class="desk-grid"><button class="tile" data-a="in">📥 Киімді тапсыру</button><button class="tile" data-a="out">📤 Киімді алу</button></div>
        <div class="progress" hidden><i></i></div><div class="ok" hidden></div>`;
      let num = null;
      root.querySelectorAll(".tile").forEach((b) => (b.onclick = () => {
        KA.Audio.click();
        const p = $(".progress", root), ok = $(".ok", root), bar = $("i", p);
        p.hidden = false; ok.hidden = true; let v = 0;
        const t = setInterval(() => {
          v += 10; bar.style.width = Math.min(v, 100) + "%";
          if (v >= 100) {
            clearInterval(t); ok.hidden = false;
            if (b.dataset.a === "in") { num = 100 + Math.floor(Math.random() * 400); ok.textContent = `Киімді тапсыру расталды ✓ Ілгіш №${num} · RFID белгісі студенттік картаға байланды`; }
            else ok.textContent = num ? `Ілгіш №${num} жарықпен белгіленді — киіміңізді алыңыз ✓` : "Сізде тапсырылған киім жоқ";
          }
        }, 35);
        timers.push(t);
      }));
    },

    light(root) {
      const L = KA.content.lightModes;
      root.innerHTML = `<h4>💡 Бейімделгіш жарықтандыру</h4>
        <div class="chips">${L.map((l) => `<button class="chip" data-id="${l.id}" style="--c:${l.color}"><i class="sw"></i>${esc(l.label)}</button>`).join("")}</div>
        <p class="light-desc sub">Режимді таңдаңыз — аудиториядағы жарық бірден өзгереді.</p>
        <blockquote>Жаңа білім – Жаңа мүмкіндіктер – Жақсы болашақ</blockquote>`;
      root.querySelectorAll(".chip").forEach((b) => (b.onclick = () => {
        const l = L.find((x) => x.id === b.dataset.id);
        root.querySelectorAll(".chip").forEach((x) => x.classList.remove("active")); b.classList.add("active");
        $(".light-desc", root).textContent = l.desc;
        KA.Audio.click(); KA.app.setLightTint(l.color);
      }));
    },
  };

  /* ---------------- Ақпараттық терезе ---------------- */
  function openInfo(id, kicker, nextLabel, handlers) {
    clearTimers();
    const info = KA.content.hotspots[id];
    const m = $("#infoModal");
    m.innerHTML = `
      <div class="modal-card glass" role="dialog" aria-modal="true" aria-labelledby="infoTitle">
        <button class="x" data-close aria-label="Жабу">✕</button>
        <div class="kicker">${esc(kicker)}</div>
        <h2 id="infoTitle"><span class="ico">${info.icon}</span>${esc(info.title)}</h2>
        <section><h3>Негізгі мәні</h3><p>${esc(info.meaning)}</p></section>
        <section><h3>Атқаратын қызметтері</h3><ul class="fn">${info.functions.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>
        <section class="widget"></section>
        <div class="modal-foot">
          <button class="btn ghost" data-close>Жабу</button>
          <button class="btn primary" data-next>${esc(nextLabel)}</button>
        </div>
      </div>`;
    const wEl = $(".widget", m);
    if (info.widget && widgets[info.widget]) widgets[info.widget](wEl); else wEl.remove();
    m.querySelectorAll("[data-close]").forEach((b) => (b.onclick = () => handlers.onClose()));
    $("[data-next]", m).onclick = () => handlers.onNext();
    m.onclick = (e) => { if (e.target === m) handlers.onClose(); };
    m.classList.add("open");
    setTimeout(() => { const b = $("[data-next]", m); if (b) b.focus({ preventScroll: true }); }, 50);
  }
  function closeInfo() {
    clearTimers();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    $("#infoModal").classList.remove("open");
  }

  /* ---------------- Сертификат ---------------- */
  function openCertificate(handlers) {
    const m = $("#certModal");
    const now = new Date(), MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
    const d = `${now.getFullYear()} ж. ${now.getDate()} ${MONTHS[now.getMonth()]}`;
    m.innerHTML = `
      <div class="modal-card glass cert" role="dialog" aria-modal="true">
        <div class="confetti" aria-hidden="true">${Array.from({ length: 40 }, (_, i) => `<i style="--x:${(i * 37) % 100};--d:${(i % 7) * 0.15}s;--h:${(i * 47) % 360}"></i>`).join("")}</div>
        <div class="cert-inner">
          <div class="seal">🏅</div>
          <div class="kicker">Цифрлық сертификат</div>
          <h2>Құттықтаймыз!</h2>
          <p class="lead">Сіз Қорқыт Ата цифрлық университетінің барлық инновациялық шешімдерімен таныстыңыз.</p>
          <p class="sub">${KA.config.scenes.length} локация · ${KA.config.scenes.reduce((n, s) => n + s.spots.length, 0)} цифрлық технология</p>
          <label class="name-row">Аты-жөніңіз: <input id="certName" maxlength="60" placeholder="Мысалы: Айгерім Серікқызы"></label>
          <ol class="cert-list">${KA.config.scenes.map((s) => `<li>✓ ${s.icon} ${esc(s.name)} — ${s.spots.length} технология</li>`).join("")}</ol>
          <div class="cert-meta"><span>Қорқыт Ата атындағы Қызылорда университеті</span><span>${esc(d)}</span></div>
        </div>
        <div class="modal-foot">
          <button class="btn ghost" data-restart>Қайта бастау</button>
          <button class="btn ghost" data-print>🖨 Басып шығару</button>
          <button class="btn primary" data-close>Симуляторға оралу</button>
        </div>
      </div>`;
    $("[data-close]", m).onclick = () => { m.classList.remove("open"); handlers.onClose(); };
    $("[data-restart]", m).onclick = () => { m.classList.remove("open"); handlers.onRestart(); };
    $("[data-print]", m).onclick = () => window.print();
    m.classList.add("open");
  }

  function setProgress(n, total) {
    $("#progressText").textContent = `${n} / ${total}`;
    $("#progressBar").style.width = (100 * n / total) + "%";
    $("#progress").classList.toggle("done", n === total);
  }

  return { toast, openInfo, closeInfo, openCertificate, setProgress, isOpen: () => !!document.querySelector(".modal.open") };
})();
