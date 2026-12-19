/* cake.js : التورتة 3D بـ Three.js (بتتحمّل بس لما المشهد يقرّب)، ومعاها كونفتي ودخان.
   لو WebGL مش شغال بيظهر رسم SVG بنفس التفاعل. */
(function () {
  var BB = window.BB = window.BB || {};
  var SRC = (document.currentScript && document.currentScript.src) || location.href;
  var THREE_URL = new URL('../assets/vendor/three.iife.min.js', SRC).href;
  function loadScript(url) {
    return new Promise(function (ok, bad) {
      if (window.THREE) return ok();
      var s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = bad; document.head.appendChild(s);
    });
  }

  var C, section, view, canvas, fallback, blowBtn, blowLabel, nextBtn, msg, wishBox;
  var T = null, R = {}, started = false, lit = true, ready = false, running = false, raf = 0, visible = false;
  var candles = [], smoke = [], timers = [];

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  /* ======================= confetti (2D canvas) ======================= */
  var conf = (function () {
    var cv, ctx, pieces = [], on = false, w = 0, h = 0, dpr = 1, last = 0, rafId = 0;
    var COLORS = ['#D6B477', '#F5EBDD', '#70243D', '#c9475f', '#8fb0cc', '#ffffff'];
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make(x, y, vx, vy) {
      return { x: x, y: y, vx: vx, vy: vy, w: 6 + Math.random() * 7, h: 9 + Math.random() * 9, r: Math.random() * 6.28, vr: (Math.random() - .5) * .35,
        c: COLORS[(Math.random() * COLORS.length) | 0], round: Math.random() < .25, ph: Math.random() * 6 };
    }
    function burst() {
      if (BB.reduceMotion) return;
      cv = cv || document.getElementById('confetti'); ctx = ctx || cv.getContext('2d'); size();
      var n = w < 600 ? 110 : 180;
      for (var i = 0; i < n; i++) {
        var side = i % 3, x, y, vx, vy, ang = (-Math.PI / 2) + (Math.random() - .5) * 1.2, sp = 520 + Math.random() * 520;
        if (side === 0) { x = w * .5; y = h * .62; vx = Math.cos(ang) * sp; vy = Math.sin(ang) * sp; }
        else if (side === 1) { x = 0; y = h * .6; vx = 260 + Math.random() * 520; vy = -520 - Math.random() * 520; }
        else { x = w; y = h * .6; vx = -260 - Math.random() * 520; vy = -520 - Math.random() * 520; }
        pieces.push(make(x, y, vx, vy));
      }
      if (!on) { on = true; last = performance.now(); rafId = requestAnimationFrame(loop); }
    }
    function loop(t) {
      var dt = Math.min(.04, (t - last) / 1000); last = t;
      ctx.clearRect(0, 0, w, h);
      for (var i = pieces.length - 1; i >= 0; i--) {
        var p = pieces[i];
        p.vy += 900 * dt; p.vx *= (1 - 1.1 * dt); p.vy *= (1 - .9 * dt);
        p.x += p.vx * dt + Math.sin(t / 300 + p.ph) * .7; p.y += p.vy * dt; p.r += p.vr;
        if (p.y > h + 30) { pieces.splice(i, 1); continue; }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
        ctx.globalAlpha = Math.min(1, (h + 30 - p.y) / 120);
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, 6.28); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * .5 + p.ph)) + 2);
        ctx.restore();
      }
      if (pieces.length) rafId = requestAnimationFrame(loop);
      else { on = false; ctx.clearRect(0, 0, w, h); }
    }
    function stop() { pieces = []; cancelAnimationFrame(rafId); on = false; if (ctx) ctx.clearRect(0, 0, w, h); }
    return { burst: burst, stop: stop };
  })();

  /* ======================= three.js scene ======================= */
  function webglOK() {
    try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
    catch (e) { return false; }
  }

  function canvasTex(draw, w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  function build() {
    var w = view.clientWidth, h = view.clientHeight;
    R.renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, innerWidth < 700 ? 1.5 : 2));
    R.renderer.setSize(w, h, false);
    R.renderer.shadowMap.enabled = true; R.renderer.shadowMap.type = T.PCFSoftShadowMap;
    R.renderer.outputColorSpace = T.SRGBColorSpace;
    R.renderer.toneMapping = T.ACESFilmicToneMapping; R.renderer.toneMappingExposure = 1.2;
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); useFallback(); });

    var scene = R.scene = new T.Scene();
    var cam = R.camera = new T.PerspectiveCamera(29, w / h, .1, 60);
    cam.position.set(0, 4.6, 10.6); cam.lookAt(0, 1.2, 0);

    /* lights */
    scene.add(new T.HemisphereLight(0xffe6cc, 0x3b1522, .62));
    var key = new T.DirectionalLight(0xffe2bd, 1.55); key.position.set(4.5, 8, 5.5); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -4; key.shadow.camera.right = 4; key.shadow.camera.top = 5; key.shadow.camera.bottom = -3;
    key.shadow.bias = -.0006; key.shadow.radius = 4; scene.add(key);
    var rim = new T.DirectionalLight(0x8fa6c8, .55); rim.position.set(-6, 3.5, -5); scene.add(rim);
    R.candleLight = new T.PointLight(0xffb45a, 7, 9, 2); R.candleLight.position.set(0, 3.4, 0); scene.add(R.candleLight);

    function mat(c, r, m) { return new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m || 0 }); }
    var noise = canvasTex(function (g, W, H) {
      var d = g.createImageData(W, H);
      for (var i = 0; i < d.data.length; i += 4) { var v = 110 + Math.random() * 90; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      g.putImageData(d, 0, 0);
    }, 128, 128);
    noise.wrapS = noise.wrapT = T.RepeatWrapping; noise.repeat.set(6, 2);
    var cream = new T.MeshStandardMaterial({ color: 0xf5ebdd, roughness: .62, bumpMap: noise, bumpScale: .5 });
    var wine = new T.MeshPhysicalMaterial({ color: 0x70243d, roughness: .28, clearcoat: .9, clearcoatRoughness: .2 });
    var gold = mat(0xd6b477, .3, .9);
    var porcelain = mat(0xf7f0e4, .25, 0);

    /* floor shadow catcher + stand */
    var floor = new T.Mesh(new T.CircleGeometry(7, 48), new T.ShadowMaterial({ opacity: .42 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -.62; floor.receiveShadow = true; scene.add(floor);
    var cake = R.cake = new T.Group(); scene.add(cake);

    var foot = new T.Mesh(new T.CylinderGeometry(.4, .78, .62, 48), gold); foot.position.y = -.3; foot.castShadow = true; cake.add(foot);
    var plate = new T.Mesh(new T.CylinderGeometry(2.45, 2.35, .1, 72), gold); plate.position.y = .05; plate.castShadow = plate.receiveShadow = true; cake.add(plate);
    var inner = new T.Mesh(new T.CylinderGeometry(2.3, 2.3, .03, 72), porcelain); inner.position.y = .11; inner.receiveShadow = true; cake.add(inner);

    var t1 = new T.Mesh(new T.CylinderGeometry(1.75, 1.75, 1.0, 80), cream); t1.position.y = .125 + .5; t1.castShadow = t1.receiveShadow = true; cake.add(t1);
    var t2 = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, .85, 80), cream); t2.position.y = 1.125 + .425; t2.castShadow = t2.receiveShadow = true; cake.add(t2);
    var topY = 1.975;

    /* wine glaze + drips on the top tier */
    var glaze = new T.Mesh(new T.CylinderGeometry(1.17, 1.17, .08, 80), wine); glaze.position.y = topY + .01; glaze.castShadow = true; cake.add(glaze);
    var i, a, len, m;
    for (i = 0; i < 17; i++) {
      a = (i / 17) * Math.PI * 2 + Math.random() * .12; len = .16 + Math.random() * .38;
      m = new T.Mesh(new T.CapsuleGeometry(.075, len, 4, 10), wine);
      m.position.set(Math.cos(a) * 1.155, topY - len / 2 - .01, Math.sin(a) * 1.155); m.castShadow = true; cake.add(m);
    }
    /* piped borders */
    function ring(r, y, n, rad, material) {
      var g = new T.SphereGeometry(rad, 14, 10);
      for (var k = 0; k < n; k++) { var an = (k / n) * Math.PI * 2; var b = new T.Mesh(g, material); b.position.set(Math.cos(an) * r, y, Math.sin(an) * r); b.scale.y = .85; b.castShadow = true; cake.add(b); }
    }
    ring(1.7, 1.15, 46, .105, wine);
    ring(1.74, .2, 48, .11, cream);
    ring(1.12, 1.17, 34, .085, cream);
    ring(1.08, topY + .07, 30, .07, cream);
    /* gold sprinkles */
    var sp = new T.InstancedMesh(new T.BoxGeometry(.05, .016, .014), gold, 110), dm = new T.Object3D();
    for (i = 0; i < 110; i++) {
      a = Math.random() * 6.283; var rr = Math.sqrt(Math.random()) * .98;
      dm.position.set(Math.cos(a) * rr, topY + .062, Math.sin(a) * rr); dm.rotation.set(0, Math.random() * 6.28, 0); dm.updateMatrix(); sp.setMatrixAt(i, dm.matrix);
    }
    cake.add(sp);
    /* satin flowers on the lower tier */
    var petalMat = new T.MeshStandardMaterial({ color: 0xd9ceb9, roughness: .4, metalness: .05 });
    [60, 180, 300].forEach(function (deg) {
      var g = new T.Group(), ang = deg * Math.PI / 180;
      for (var k = 0; k < 6; k++) { var pa = k / 6 * 6.283, p = new T.Mesh(new T.SphereGeometry(.1, 12, 8), petalMat); p.scale.set(1.5, .5, 1); p.position.set(Math.cos(pa) * .13, 0, Math.sin(pa) * .13); p.rotation.y = -pa; p.castShadow = true; g.add(p); }
      var ctr = new T.Mesh(new T.SphereGeometry(.07, 12, 10), gold); ctr.position.y = .03; g.add(ctr);
      g.position.set(Math.cos(ang) * 1.45, 1.17, Math.sin(ang) * 1.45); cake.add(g);
    });

    /* candles + flames */
    var stripes = canvasTex(function (g, W, H) {
      for (var y = -H; y < H * 2; y += 22) {
        g.fillStyle = '#f5ebdd'; g.fillRect(0, 0, W, H);
      }
      g.fillStyle = '#f5ebdd'; g.fillRect(0, 0, W, H);
      g.save(); g.translate(W / 2, H / 2); g.rotate(-.7);
      for (var s = -H; s < H; s += 24) { g.fillStyle = '#70243d'; g.fillRect(-W, s, W * 2, 9); g.fillStyle = '#d6b477'; g.fillRect(-W, s + 9, W * 2, 4); }
      g.restore();
    }, 64, 128);
    stripes.wrapS = stripes.wrapT = T.RepeatWrapping; stripes.repeat.set(1, 1);
    var candleMat = new T.MeshStandardMaterial({ map: stripes, roughness: .5 });
    var flameTex = canvasTex(function (g, W) {
      var gr = g.createRadialGradient(W / 2, W / 2, 2, W / 2, W / 2, W / 2);
      gr.addColorStop(0, 'rgba(255,252,230,1)'); gr.addColorStop(.22, 'rgba(255,214,110,.95)'); gr.addColorStop(.55, 'rgba(255,128,30,.5)'); gr.addColorStop(1, 'rgba(255,90,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, W);
    }, 128, 128);
    var smokeTex = canvasTex(function (g, W) {
      var gr = g.createRadialGradient(W / 2, W / 2, 1, W / 2, W / 2, W / 2);
      gr.addColorStop(0, 'rgba(225,225,225,.55)'); gr.addColorStop(1, 'rgba(225,225,225,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W);
    }, 64, 64);
    R.smokeTex = smokeTex;

    var CH = .62;
    for (i = 0; i < 5; i++) {
      a = -Math.PI / 2 + i * (Math.PI * 2 / 5); var cx = Math.cos(a) * .62, cz = Math.sin(a) * .62;
      var cd = new T.Mesh(new T.CylinderGeometry(.068, .068, CH, 20), candleMat); cd.position.set(cx, topY + .04 + CH / 2, cz); cd.castShadow = true; cake.add(cd);
      var wick = new T.Mesh(new T.CylinderGeometry(.011, .011, .1, 6), mat(0x241a14, .9)); wick.position.set(cx, topY + .04 + CH + .04, cz); cake.add(wick);
      var fg = new T.Group(); fg.position.set(cx, topY + .04 + CH + .09, cz); cake.add(fg);
      var fl = new T.Sprite(new T.SpriteMaterial({ map: flameTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); fl.center.set(.5, .14); fl.scale.set(.24, .46, 1); fg.add(fl);
      var gl = new T.Sprite(new T.SpriteMaterial({ map: flameTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .32, color: 0xffa040 })); gl.scale.set(1.0, 1.0, 1); gl.position.y = .12; fg.add(gl);
      candles.push({ g: fg, flame: fl, glow: gl, lit: 0, target: 1, ph: Math.random() * 6.28, x: cx, z: cz, y: fg.position.y });
    }
    R.sprites = [];
    cake.rotation.y = .6;

    /* interaction: drag to spin (vertical scroll still works on touch) */
    var drag = false, lx = 0;
    canvas.addEventListener('pointerdown', function (e) { drag = true; lx = e.clientX; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
    canvas.addEventListener('pointermove', function (e) { if (!drag) return; cake.rotation.y += (e.clientX - lx) * .012; lx = e.clientX; });
    function end() { drag = false; }
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    R.dragging = function () { return drag; };

    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(view);
    R.intro = 0; R.last = performance.now();
  }

  function resize() {
    if (!R.renderer) return;
    var w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
    R.renderer.setSize(w, h, false); R.camera.aspect = w / h;
    R.camera.position.z = 10.6 + Math.max(0, (1 - w / h)) * 3; R.camera.lookAt(0, 1.2, 0); R.camera.updateProjectionMatrix();
  }

  function spawnSmoke(c) {
    for (var k = 0; k < 9; k++) {
      var s = new T.Sprite(new T.SpriteMaterial({ map: R.smokeTex, transparent: true, depthWrite: false, opacity: 0 }));
      var wp = new T.Vector3(c.x, c.y, c.z); R.cake.localToWorld(wp);
      s.position.copy(wp); s.scale.set(.12, .12, 1); R.scene.add(s);
      smoke.push({ s: s, t: -k * .09, life: 2.4 + Math.random() * .8, vx: (Math.random() - .5) * .16, vz: (Math.random() - .5) * .16, base: .16 + Math.random() * .08 });
    }
  }

  function tick(now) {
    raf = requestAnimationFrame(tick);
    var dt = Math.min(.05, (now - R.last) / 1000); R.last = now; var t = now / 1000;
    var cake = R.cake;
    if (R.intro < 1) {
      R.intro = Math.min(1, R.intro + dt / 2.4);
      var e = 1 - Math.pow(1 - R.intro, 3);
      cake.scale.setScalar(.72 + .28 * e); cake.position.y = -.7 * (1 - e); if (!BB.reduceMotion) cake.rotation.y += (1 - e) * dt * 2.6;
    }
    if (!R.dragging() && !BB.reduceMotion) cake.rotation.y += dt * .22;
    var avg = 0;
    candles.forEach(function (c) {
      c.lit += (c.target - c.lit) * Math.min(1, dt * (c.target ? 6 : 12));
      if (Math.abs(c.target - c.lit) < .002) c.lit = c.target;
      avg += c.lit;
      var f = c.lit, fk = 1 + .08 * Math.sin(t * 13 + c.ph) + .06 * Math.sin(t * 23 + c.ph * 2);
      c.flame.scale.set(.24 * f * (1 + .04 * Math.sin(t * 17 + c.ph)), .46 * f * fk, 1);
      c.flame.position.x = Math.sin(t * 9 + c.ph) * .008;
      c.glow.scale.set(1.0 * f * fk, 1.0 * f * fk, 1); c.glow.material.opacity = .3 * f;
      c.flame.visible = c.glow.visible = f > .01;
    });
    avg /= candles.length;
    R.candleLight.intensity = 7 * avg * (.93 + .07 * Math.sin(t * 15) + .04 * Math.sin(t * 29));
    for (var i = smoke.length - 1; i >= 0; i--) {
      var s = smoke[i]; s.t += dt; if (s.t < 0) continue;
      var k = s.t / s.life;
      if (k >= 1) { R.scene.remove(s.s); s.s.material.dispose(); smoke.splice(i, 1); continue; }
      s.s.position.y += dt * (.55 + k * .3); s.s.position.x += s.vx * dt; s.s.position.z += s.vz * dt;
      var sc = .12 + k * .75; s.s.scale.set(sc, sc, 1);
      s.s.material.opacity = Math.sin(Math.min(1, k * 1.15) * Math.PI) * s.base;
    }
    R.renderer.render(R.scene, R.camera);
  }

  function run(on) {
    if (!R.renderer) return;
    if (on && !running) { running = true; R.last = performance.now(); raf = requestAnimationFrame(tick); }
    else if (!on && running) { running = false; cancelAnimationFrame(raf); }
  }

  /* ======================= fallback (SVG) ======================= */
  function useFallback() {
    run(false); R.renderer = null;
    canvas.hidden = true; fallback.hidden = false;
    var g = document.getElementById('fbCandles');
    if (!g.childNodes.length) {
      var h = '';
      [112, 131, 150, 169, 188].forEach(function (x, i) {
        h += '<rect x="' + (x - 4) + '" y="96" width="8" height="38" rx="2" fill="' + (i % 2 ? '#d6b477' : '#f5ebdd') + '"/><rect x="' + (x - 4) + '" y="108" width="8" height="6" fill="#70243D"/>' +
          '<path class="fb-flame" style="animation-delay:' + (i * .07) + 's" d="M' + x + ' 76c7 8 8 14 0 20-8-6-7-12 0-20Z" fill="#ffb73a"/>';
      });
      g.innerHTML = h;
    }
    if (!ready) enable();
  }

  function enable() { ready = true; blowBtn.disabled = false; }

  /* ======================= state + UI ======================= */
  function setLit(on, instant) {
    lit = on;
    view.classList.toggle('out', !on);
    fallback.classList.toggle('out', !on);
    candles.forEach(function (c, i) {
      var go = function () { c.target = on ? 1 : 0; if (instant) c.lit = c.target; else if (!on && R.renderer) spawnSmoke(c); };
      if (instant) go(); else later(go, i * (on ? 100 : 140));
    });
  }

  function blow() {
    blowBtn.disabled = true;
    setLit(false);
    later(function () {
      wishBox.classList.add('hide');
      document.getElementById('doneTitle').textContent = C.cake.done;
      document.getElementById('doneSub').textContent = C.cake.doneSub;
      msg.hidden = false;
      conf.burst();
      later(function () { conf.burst(); }, 900);
      blowLabel.textContent = C.cake.relight; blowBtn.disabled = false;
      nextBtn.hidden = false;
    }, 5 * 140 + 350);
  }

  function relight() {
    msg.hidden = true; wishBox.classList.remove('hide'); conf.stop();
    setLit(true); blowLabel.textContent = C.cake.blow;
  }

  function reset() {
    timers.forEach(clearTimeout); timers = []; conf.stop();
    setLit(true, true); msg.hidden = true; wishBox.classList.remove('hide');
    blowLabel.textContent = C.cake.blow; nextBtn.hidden = true; blowBtn.disabled = !ready;
    smoke.forEach(function (s) { if (R.scene) R.scene.remove(s.s); }); smoke = [];
  }

  function init3d() {
    if (started) return; started = true;
    if (!webglOK()) { useFallback(); canvas.classList.add('on'); return; }
    loadScript(THREE_URL).then(function () {
      T = window.THREE; build(); resize();
      canvas.classList.add('on');
      if (visible) run(true);
      later(enable, 2200);
    }).catch(function () { useFallback(); });
  }

  function init() {
    C = BB.content;
    section = document.getElementById('scene6'); view = document.getElementById('cakeView'); canvas = document.getElementById('cakeCanvas');
    fallback = document.getElementById('cakeFallback'); blowBtn = document.getElementById('blowBtn'); blowLabel = document.getElementById('blowLabel');
    nextBtn = document.getElementById('cakeNext'); msg = document.getElementById('cakeMsg'); wishBox = document.getElementById('wishBox');
    document.getElementById('wishEn').textContent = C.cake.wishEn; document.getElementById('wishAr').textContent = C.cake.wishAr;
    blowLabel.textContent = C.cake.blow; document.getElementById('cakeNextLabel').textContent = C.cake.next;
    blowBtn.addEventListener('click', function () { if (lit) blow(); else relight(); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { if (es[0].isIntersecting) init3d(); }, { rootMargin: '700px 0px' }).observe(section);
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting; run(visible && !document.hidden);
        if (visible) wishBox.classList.add('in');
      }, { threshold: .15 }).observe(section);
    } else { init3d(); visible = true; wishBox.classList.add('in'); }
    document.addEventListener('visibilitychange', function () { run(visible && !document.hidden); });
    // لو التبويب شغال والمشهد ظاهر قبل ما الموديول يخلص تحميل
    window.addEventListener('resize', resize);
  }

  BB.cake = { init: init, reset: reset, setLit: setLit, state: function () { return { lit: lit, ready: ready, webgl: !!R.renderer }; } };
})();
