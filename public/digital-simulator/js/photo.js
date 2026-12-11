/* ==========================================================================
 * Фото-проекция (2.5D): университет суреті сол сурет түсірілген нүктеден
 * бөлменің қабырғаларына, еденіне және төбесіне проекцияланады
 * (camera projection mapping). Сурет ішінде жүріп, жан-жаққа бұрылғанда
 * шынайы тереңдік (параллакс) пайда болады.
 * ========================================================================== */
window.KA = window.KA || {};

KA.Photo = (function () {
  /* Суретті жүктеп, canvas-қа салады. WebGL-ге беруге болатынын тексереді (CORS). */
  function loadImageCanvas(src, timeoutMs) {
    return new Promise((resolve) => {
      const img = new Image();
      let done = false;
      const finish = (r) => { if (!done) { done = true; resolve(r); } };
      const timer = setTimeout(() => finish({ ok: false, reason: "timeout" }), timeoutMs || 6000);
      img.onload = () => {
        clearTimeout(timer);
        const c = document.createElement("canvas");
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0);
        try {
          ctx.getImageData(0, 0, 1, 1); // file:// кезінде мұнда SecurityError шығуы мүмкін
          finish({ ok: true, canvas: c, img });
        } catch (e) {
          finish({ ok: false, reason: "cors" });
        }
      };
      img.onerror = () => { clearTimeout(timer); finish({ ok: false, reason: "missing" }); };
      img.src = src;
    });
  }

  /* CSS сүзгісі арқылы «қазіргі күй» суретін жасау */
  function cssFiltered(srcCanvas, filter) {
    const c = document.createElement("canvas");
    c.width = srcCanvas.width; c.height = srcCanvas.height;
    const ctx = c.getContext("2d");
    if (!("filter" in ctx)) return null;
    ctx.filter = filter;
    if (ctx.filter === "none" || !ctx.filter) return null; // қолдамайды
    ctx.drawImage(srcCanvas, 0, 0);
    return c;
  }

  const VERT = `
    varying vec3 vWorld;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;

  const FRAG = `
    uniform sampler2D uDigital;
    uniform sampler2D uBefore;
    uniform float uShaderFilter;
    uniform float uMix;
    uniform float uTime;
    uniform float uRoomH;
    uniform vec3 uAmbD;
    uniform vec3 uAmbB;
    uniform mat4 uPhotoMat;
    uniform mat4 uBeforeMat;
    varying vec3 vWorld;

    vec3 oldLook(vec3 c) {               // CSS сүзгісінің шейдерлік баламасы
      float g = dot(c, vec3(0.299, 0.587, 0.114));
      vec3 sep = vec3(g * 1.07, g * 0.95, g * 0.78);
      return mix(c, sep, 0.75) * 0.72;
    }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

    // Сурет шегінен шыққанда — шетін айнадай қайталау (созылған жолақ болмайды)
    vec2 mirrorUv(vec2 uv) { return clamp(1.0 - abs(1.0 - abs(uv)), 0.001, 0.999); }

    // Бір суретті бөлмеге проекциялау: шегінен тыс — айналы шағылыс + бұлдыр + орташа түс
    vec3 viewTex(sampler2D tex, vec4 p, vec3 ambient, bool filt) {
      if (p.w <= 0.0) return ambient;
      vec2 uv = p.xy / p.w * 0.5 + 0.5;
      vec2 e = smoothstep(vec2(0.0), vec2(0.03), uv) * smoothstep(vec2(0.0), vec2(0.03), 1.0 - uv);
      float inside = e.x * e.y;
      vec3 col = texture2D(tex, clamp(uv, 0.001, 0.999)).rgb;
      if (inside < 0.999) {
        vec2 o2 = max(-uv, uv - 1.0);
        float outside = max(max(o2.x, o2.y), 0.0);
        vec2 m = mirrorUv(uv);
        float r = 0.006 + outside * 0.22;
        vec3 acc = texture2D(tex, m).rgb;
        for (int i = 1; i < 14; i++) {
          float fi = float(i);
          float ang = fi * 2.39996;
          acc += texture2D(tex, mirrorUv(m + vec2(cos(ang), sin(ang)) * r * sqrt(fi / 13.0))).rgb;
        }
        vec3 ext = acc / 14.0;
        if (filt) ext = oldLook(ext);
        float lum = dot(ext, vec3(0.299, 0.587, 0.114));
        ext = mix(ext, vec3(lum), smoothstep(0.0, 0.6, outside) * 0.25);
        ext *= mix(1.0, 0.85, smoothstep(0.0, 0.5, outside));
        ext = mix(ext, ambient, smoothstep(0.35, 1.1, outside));
        if (filt) col = oldLook(col);
        col = mix(ext, col, inside);
      } else if (filt) col = oldLook(col);
      return col;
    }

    void main() {
      float hy = clamp(vWorld.y / max(uRoomH, 0.1), 0.0, 1.0);
      float shade = 0.78 + 0.3 * hy;      // еден сәл күңгірт, төбе сәл ашық
      bool filt = uShaderFilter > 0.5;
      vec3 ambD = uAmbD * shade;
      vec3 ambB = (filt ? oldLook(uAmbD) : uAmbB) * shade;

      vec4 pD = uPhotoMat * vec4(vWorld, 1.0);
      vec4 pB = uBeforeMat * vec4(vWorld, 1.0);
      // Қазіргі кез: нақты ДО фотосы (өз проекциясымен) немесе цифрлық суреттің сүзгіленген нұсқасы
      vec3 B = vec3(0.0), D = vec3(0.0);
      if (uMix < 0.999) {
        if (filt) B = viewTex(uDigital, pD, ambB, true);
        else B = viewTex(uBefore, pB, ambB, false);
      }
      if (uMix > 0.001) D = viewTex(uDigital, pD, ambD, false);

      // Сканерлеу толқыны: сол жақтан оңға қарай «цифрландыру»
      vec2 uv = pD.w > 0.0 ? pD.xy / pD.w * 0.5 + 0.5 : vec2(0.5);
      float edge = uMix * 1.2 - 0.1;
      float n = (hash(floor(uv * vec2(60.0, 90.0)) + floor(uTime * 8.0)) - 0.5) * 0.03;
      float k = 1.0 - smoothstep(edge - 0.04, edge, uv.x + n);
      if (uMix >= 0.999) k = 1.0;
      if (uMix <= 0.001) k = 0.0;
      vec3 col = mix(B, D, k);
      float inTransit = step(0.001, uMix) * step(uMix, 0.999) * step(0.0, pD.w);
      vec2 ins = step(vec2(0.0), uv) * step(uv, vec2(1.0));
      col += vec3(0.0, 0.83, 1.0) * exp(-abs(uv.x + n - edge) * 55.0) * 0.9 * inTransit * ins.x * ins.y;
      gl_FragColor = vec4(col, 1.0);
    }`;

  /* Бір локацияның фото-бөлмесі. setScene() әр локацияға қайта бапталады. */
  function PhotoRoom(scene) {
    const photoCam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 200);
    photoCam.rotation.order = "YXZ";
    const beforeCam = new THREE.PerspectiveCamera(60, 3 / 4, 0.05, 200); // ДО фотосының камерасы
    beforeCam.rotation.order = "YXZ";
    const uniforms = {
      uDigital: { value: null }, uBefore: { value: null }, uShaderFilter: { value: 1 },
      uMix: { value: 1 }, uTime: { value: 0 }, uPhotoMat: { value: new THREE.Matrix4() },
      uRoomH: { value: 3 }, uBeforeMat: { value: new THREE.Matrix4() }, uAmbD: { value: new THREE.Color(0.5, 0.5, 0.5) }, uAmbB: { value: new THREE.Color(0.4, 0.4, 0.4) },
    };
    const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    mesh.visible = false;
    scene.add(mesh);
    let R = { w: 10, h: 3, d: 10 }, cfg = null, start = null, bounds = null;
    let pad = [0, 0, 0, 0]; // кеңейтілген (outpaint) суреттің қосымша шеттері: [сол, оң, жоғары, төмен]

    /* Суреттің орташа түсі — бөлменің суретке түспеген жақтарына */
    function avgColor(canvas) {
      const c = document.createElement("canvas"); c.width = c.height = 8;
      const ctx = c.getContext("2d"); ctx.drawImage(canvas, 0, 0, 8, 8);
      const d = ctx.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4 * 255;
      return new THREE.Color(r / n, g / n, b / n);
    }
    // Түпнұсқа суреттегі uv ↔ кеңейтілген суреттегі uv
    const toFull = (u, v) => [(pad[0] + u) / (1 + pad[0] + pad[1]), (pad[2] + v) / (1 + pad[2] + pad[3])];
    const toCore = (u, v) => [u * (1 + pad[0] + pad[1]) - pad[0], v * (1 + pad[2] + pad[3]) - pad[2]];

    function makeTex(canvas) {
      const t = new THREE.CanvasTexture(canvas); // кодтаусыз: пиксель мәндері тікелей шығады
      t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
      return t;
    }

    /* Жоғалу нүктесі (vp) бойынша камераның бұрылысын есептеу:
     * бөлменің −z осі суретте vp нүктесіне түсетіндей yaw/pitch табамыз. */
    function orient(sc, aspect) {
      const tv = Math.tan(THREE.MathUtils.degToRad(sc.fov) / 2), th = tv * aspect;
      const dx = (sc.vp[0] * 2 - 1) * th, dy = (1 - sc.vp[1] * 2) * tv;
      const pitch = -Math.atan(dy);
      const yaw = Math.atan(dx / Math.sqrt(1 + dy * dy));
      return { yaw, pitch };
    }

    function setScene(sc, canvas, beforeCanvas) {
      cfg = sc;
      R = { w: sc.room[0], h: sc.room[1], d: sc.room[2] };
      mesh.geometry.dispose();
      mesh.geometry = new THREE.BoxGeometry(R.w, R.h, R.d);
      mesh.position.set(0, R.h / 2, 0);

      if (uniforms.uBefore.value && uniforms.uBefore.value !== uniforms.uDigital.value) uniforms.uBefore.value.dispose();
      if (uniforms.uDigital.value) uniforms.uDigital.value.dispose();
      pad = (sc.pad || [0, 0, 0, 0]).map(Number);
      // Түпнұсқа (кеңейтілмеген) бөліктің арақатынасы — fov және vp соған қатысты
      const aspect = (canvas.width / (1 + pad[0] + pad[1])) / (canvas.height / (1 + pad[2] + pad[3]));
      uniforms.uDigital.value = makeTex(canvas);
      const before = beforeCanvas || cssFiltered(canvas, KA.config.beforeCssFilter);
      uniforms.uShaderFilter.value = before ? 0 : 1;
      uniforms.uBefore.value = before ? makeTex(before) : uniforms.uDigital.value;
      uniforms.uRoomH.value = R.h;
      try {
        uniforms.uAmbD.value = avgColor(canvas);
        uniforms.uAmbB.value = before ? avgColor(before) : uniforms.uAmbD.value;
      } catch (e) { /* file:// — орташа түс есептелмесе, сұр түс қалады */ }

      const o = orient(sc, aspect);
      photoCam.fov = sc.fov; photoCam.aspect = aspect;
      photoCam.position.set(sc.cam[0], sc.cam[1], sc.cam[2]);
      photoCam.rotation.set(o.pitch, o.yaw, 0);
      photoCam.updateMatrixWorld(true);
      photoCam.updateProjectionMatrix();
      if (pad.some((x) => x > 0)) {
        // Асимметриялы фрустум: түпнұсқа бөлік бұрынғы орнында, шеттері кеңейеді
        const nr = photoCam.near, t0 = nr * Math.tan(THREE.MathUtils.degToRad(sc.fov) / 2), r0 = t0 * aspect;
        photoCam.projectionMatrix.makePerspective(
          -r0 * (1 + 2 * pad[0]), r0 * (1 + 2 * pad[1]), t0 * (1 + 2 * pad[2]), -t0 * (1 + 2 * pad[3]), nr, photoCam.far);
        photoCam.projectionMatrixInverse.copy(photoCam.projectionMatrix).invert();
      }
      uniforms.uPhotoMat.value.multiplyMatrices(photoCam.projectionMatrix, photoCam.matrixWorldInverse);

      // Нақты ДО фотосы: өз fov/vp-сымен, сол нүктеден проекцияланады
      if (beforeCanvas && sc.before && sc.before.fov) {
        const ba = beforeCanvas.width / beforeCanvas.height, ob = orient(sc.before, ba);
        beforeCam.fov = sc.before.fov; beforeCam.aspect = ba;
        beforeCam.position.copy(photoCam.position);
        beforeCam.rotation.set(ob.pitch, ob.yaw, 0);
        beforeCam.updateMatrixWorld(true);
        beforeCam.updateProjectionMatrix();
        uniforms.uBeforeMat.value.multiplyMatrices(beforeCam.projectionMatrix, beforeCam.matrixWorldInverse);
      } else {
        uniforms.uBeforeMat.value.copy(uniforms.uPhotoMat.value);
      }

      start = { x: sc.cam[0], y: sc.cam[1], z: sc.cam[2], yaw: o.yaw, pitch: o.pitch };
      const [lat, fwd, back] = sc.walk || [1, 2, 0.3];
      bounds = {
        minX: Math.max(-R.w / 2 + 0.4, sc.cam[0] - lat), maxX: Math.min(R.w / 2 - 0.4, sc.cam[0] + lat),
        minZ: Math.max(-R.d / 2 + 0.6, sc.cam[2] - fwd), maxZ: Math.min(R.d / 2 - 0.4, sc.cam[2] + back),
      };
      return { start, bounds, aspect };
    }

    /* Суреттегі (u,v) нүктесінен бөлме бетіне сәуле жіберіп, 3D нүктесін табу */
    function uvToWorld(u, v) {
      [u, v] = toFull(u, v);
      const ndc = new THREE.Vector3(u * 2 - 1, 1 - v * 2, 0.5).unproject(photoCam);
      const o = photoCam.position.clone(), dir = ndc.sub(o).normalize();
      const hw = R.w / 2, hd = R.d / 2;
      let best = Infinity;
      [[dir.x, hw - o.x], [dir.x, -hw - o.x], [dir.y, R.h - o.y], [dir.y, -o.y], [dir.z, hd - o.z], [dir.z, -hd - o.z]].forEach(([dd, dist]) => {
        if (Math.abs(dd) > 1e-6) { const t = dist / dd; if (t > 0 && t < best) best = t; }
      });
      return o.add(dir.multiplyScalar(best * 0.97));
    }

    function worldToUv(p) {
      const v = new THREE.Vector4(p.x, p.y, p.z, 1).applyMatrix4(uniforms.uPhotoMat.value);
      return toCore((v.x / v.w) * 0.5 + 0.5, 1 - ((v.y / v.w) * 0.5 + 0.5));
    }

    return {
      mesh, setScene, uvToWorld, worldToUv,
      get start() { return start; }, get bounds() { return bounds; }, get scene() { return cfg; },
      setMix(m) { uniforms.uMix.value = m; },
      update(t) { uniforms.uTime.value = t; },
      setVisible(v) { mesh.visible = v; },
    };
  }

  return { loadImageCanvas, cssFiltered, PhotoRoom };
})();
