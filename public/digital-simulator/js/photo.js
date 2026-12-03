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
    uniform mat4 uPhotoMat;
    varying vec3 vWorld;

    vec3 oldLook(vec3 c) {               // CSS сүзгісінің шейдерлік баламасы
      float g = dot(c, vec3(0.299, 0.587, 0.114));
      vec3 sep = vec3(g * 1.07, g * 0.95, g * 0.78);
      return mix(c, sep, 0.75) * 0.72;
    }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

    void main() {
      vec4 p = uPhotoMat * vec4(vWorld, 1.0);
      vec3 fallback = vec3(0.027, 0.05, 0.1);
      vec3 g = abs(fract(vWorld) - 0.5);
      float grid = smoothstep(0.48, 0.5, max(g.x, max(g.y, g.z)));
      fallback += vec3(0.0, 0.83, 1.0) * grid * 0.08;
      if (p.w <= 0.0) { gl_FragColor = vec4(fallback, 1.0); return; }
      vec2 uv = p.xy / p.w * 0.5 + 0.5;
      vec2 e = smoothstep(vec2(0.0), vec2(0.02), uv) * smoothstep(vec2(0.0), vec2(0.02), 1.0 - uv);
      float inside = e.x * e.y;
      vec2 cuv = clamp(uv, 0.001, 0.999);
      vec3 d = texture2D(uDigital, cuv).rgb;
      vec3 b = uShaderFilter > 0.5 ? oldLook(d) : texture2D(uBefore, cuv).rgb;

      // Сканерлеу толқыны: сол жақтан оңға қарай «цифрландыру»
      float edge = uMix * 1.2 - 0.1;
      float n = (hash(floor(uv * vec2(60.0, 90.0)) + floor(uTime * 8.0)) - 0.5) * 0.03;
      float k = 1.0 - smoothstep(edge - 0.04, edge, uv.x + n);
      vec3 col = mix(b, d, k);
      float inTransit = step(0.001, uMix) * step(uMix, 0.999);
      col += vec3(0.0, 0.83, 1.0) * exp(-abs(uv.x + n - edge) * 55.0) * 0.9 * inTransit;

      // Сурет шегінен тыс: шеткі пиксельдерді күңгірттеп жалғастыру
      vec2 o2 = max(-uv, uv - 1.0);
      float outside = max(max(o2.x, o2.y), 0.0);
      vec3 ext = mix(col * 0.5, fallback, smoothstep(0.0, 0.45, outside));
      gl_FragColor = vec4(mix(ext, col, inside), 1.0);
    }`;

  /* Бір локацияның фото-бөлмесі. setScene() әр локацияға қайта бапталады. */
  function PhotoRoom(scene) {
    const photoCam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 200);
    photoCam.rotation.order = "YXZ";
    const uniforms = {
      uDigital: { value: null }, uBefore: { value: null }, uShaderFilter: { value: 1 },
      uMix: { value: 1 }, uTime: { value: 0 }, uPhotoMat: { value: new THREE.Matrix4() },
    };
    const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    mesh.visible = false;
    scene.add(mesh);
    let R = { w: 10, h: 3, d: 10 }, cfg = null, start = null, bounds = null;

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
      const aspect = canvas.width / canvas.height;
      uniforms.uDigital.value = makeTex(canvas);
      const before = beforeCanvas || cssFiltered(canvas, KA.config.beforeCssFilter);
      uniforms.uShaderFilter.value = before ? 0 : 1;
      uniforms.uBefore.value = before ? makeTex(before) : uniforms.uDigital.value;

      const o = orient(sc, aspect);
      photoCam.fov = sc.fov; photoCam.aspect = aspect;
      photoCam.position.set(sc.cam[0], sc.cam[1], sc.cam[2]);
      photoCam.rotation.set(o.pitch, o.yaw, 0);
      photoCam.updateMatrixWorld(true);
      photoCam.updateProjectionMatrix();
      uniforms.uPhotoMat.value.multiplyMatrices(photoCam.projectionMatrix, photoCam.matrixWorldInverse);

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
      return [(v.x / v.w) * 0.5 + 0.5, 1 - ((v.y / v.w) * 0.5 + 0.5)];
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
