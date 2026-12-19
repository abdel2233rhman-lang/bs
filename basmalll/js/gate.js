/* gate.js : شاشة الدخول (باسورد) ← العد التنازلي ← لحظة فتح الهدية ← الموقع الأصلي.
   مهم: ده "قفل شكلي" بس. الملفات كلها على GitHub Pages ينفع أي حد متمرس يقراها
   (شوف README، قسم الحماية). الباسوردات هنا متخزنة كـ hash مش نص صريح، لكن ده مش حماية حقيقية. */
(function () {
  var BB = window.BB = window.BB || {};
  var root = document.documentElement;

  /* =================== الإعدادات (عدّل هنا بس) =================== */
  var CONFIG = {
    /* موعد فتح الهدية: 1 يناير 2027 الساعة 12:00 منتصف الليل بتوقيت مصر (UTC+2 في الشتا) */
    unlockAt: '2027-01-01T00:00:00+02:00',
    tz: 'Africa/Cairo',
    salt: 'basmalll::',
    /* SHA-256 لـ salt + الباسورد (بعد trim وتحويل لحروف صغيرة). الباسورد الأساسي: boosy | المطور: 1111 */
    userHash: '0713edaf1e95eef974a4d4cf7bfb1aaa197fa4d697254490b7325533eec85b7f',
    devHash: 'e736c9670c1d9e1c626fa12aa91f560de1195807bb219433e3fdec5bbf83fbfb',
    wrongMsg: 'الباسورد مش صح، جربي تاني ❤️'
  };
  var TARGET = new Date(CONFIG.unlockAt).getTime();

  var $ = function (s) { return document.getElementById(s); };
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* =================== SHA-256 (JS صرف، بيشتغل حتى من file://) =================== */
  var K = [], H0 = [];
  (function () {
    var primes = [], n = 2;
    while (primes.length < 64) {
      var p = true; for (var d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; }
      if (p) primes.push(n); n++;
    }
    for (var i = 0; i < 64; i++) {
      K[i] = ((Math.pow(primes[i], 1 / 3) % 1) * 4294967296) | 0;
      if (i < 8) H0[i] = ((Math.sqrt(primes[i]) % 1) * 4294967296) | 0;
    }
  })();
  function ror(x, n) { return (x >>> n) | (x << (32 - n)); }
  function sha256(str) {
    var s = unescape(encodeURIComponent(str)), l = s.length, words = [], i;
    var total = (((l + 8) >> 6) + 1) * 16;
    for (i = 0; i < total; i++) words[i] = 0;
    for (i = 0; i < l; i++) words[i >> 2] |= s.charCodeAt(i) << (24 - (i % 4) * 8);
    words[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
    words[total - 1] = l * 8;
    var h = H0.slice();
    for (var b = 0; b < total; b += 16) {
      var w = new Array(64), a = h[0], bb = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (i = 0; i < 64; i++) {
        if (i < 16) w[i] = words[b + i] | 0;
        else {
          var s0 = ror(w[i - 15], 7) ^ ror(w[i - 15], 18) ^ (w[i - 15] >>> 3);
          var s1 = ror(w[i - 2], 17) ^ ror(w[i - 2], 19) ^ (w[i - 2] >>> 10);
          w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
        }
        var S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25), ch = (e & f) ^ (~e & g), t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
        var S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22), mj = (a & bb) ^ (a & c) ^ (bb & c), t2 = (S0 + mj) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + bb) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
      h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
    }
    return h.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }

  /* تنضيف اللي بتكتبه: مسافات، حروف كبيرة، أرقام عربي/فارسي، علامات اتجاه مخفية */
  function normalize(v) {
    return String(v || '')
      .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
      .replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x660); })
      .replace(/[\u06f0-\u06f9]/g, function (c) { return String(c.charCodeAt(0) - 0x6f0); })
      .trim().toLowerCase();
  }
  function check(v) {
    var h = sha256(CONFIG.salt + normalize(v));
    return h === CONFIG.devHash ? 'dev' : (h === CONFIG.userHash ? 'user' : null);
  }

  /* =================== الوقت: مزامنة مع السيرفر بدل ساعة الجهاز =================== */
  var offset = 0, synced = false, syncPromise = Promise.resolve();
  function now() { return Date.now() + offset; }
  function syncTime() {
    if (!window.fetch || location.protocol === 'file:') return Promise.resolve();
    var t0 = Date.now(), ctl = window.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 4000);
    return fetch(location.pathname + '?_t=' + t0, { method: 'HEAD', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        var t1 = Date.now(), d = r.headers.get('Date'), s = d ? Date.parse(d) : NaN;
        if (isNaN(s)) return;
        /* الـ Date header بيتقرب للثانية، فنضيف نص ثانية ونوزّع زمن الطلب نصه نصه */
        offset = (s + 500) - (t0 + t1) / 2; synced = true;
      })
      .catch(function () { /* مفيش نت أو file:// : نكمل بساعة الجهاز */ })
      .then(function () { clearTimeout(to); });
  }

  var cairoFmt = null;
  try { cairoFmt = new Intl.DateTimeFormat('en-GB', { timeZone: CONFIG.tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }); } catch (e) {}
  function cairoClock(ms) { try { return cairoFmt ? cairoFmt.format(new Date(ms)) : ''; } catch (e) { return ''; } }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* =================== عناصر الصفحة =================== */
  var gate, panels = {}, input, err, form, eye, devBar, numEls, clockEl, openBtn, envR, envP;
  var stage = 'password', entered = false, tickTimer = 0, zeroing = false, revealTimers = [], bursts = 0;

  function show(name) {
    stage = name;
    gate.setAttribute('data-stage', name);
    Object.keys(panels).forEach(function (k) {
      var p = panels[k], on = k === name;
      p.hidden = !on;
      if (on) { p.classList.remove('enter'); void p.offsetWidth; p.classList.add('enter'); }
    });
  }

  /* =================== شاشة الباسورد =================== */
  function showError() {
    err.textContent = CONFIG.wrongMsg; err.classList.add('show');
    input.setAttribute('aria-invalid', 'true');
    input.classList.remove('g-shake'); void input.offsetWidth; input.classList.add('g-shake');
    input.value = ''; input.focus();
  }
  function clearError() { err.classList.remove('show'); input.removeAttribute('aria-invalid'); }

  function onSubmit(e) {
    e.preventDefault();
    if (!normalize(input.value)) { showError(); return; }
    var who = check(input.value);
    if (who === 'dev') { enter(true); return; }
    if (who === 'user') { input.value = ''; syncPromise.then(afterUser); return; }
    showError();
  }
  function afterUser() { if (now() >= TARGET) toReveal(); else toCountdown(); }

  /* =================== العد التنازلي =================== */
  function setNum(el, v) {
    var s = pad(v); if (el.textContent === s) return;
    el.textContent = s;
    if (!reduce && el.animate && stage === 'countdown') el.animate(
      [{ transform: 'translateY(-38%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' });
  }
  function render(diff) {
    if (diff < 0) diff = 0;
    var s = Math.floor(diff / 1000);
    setNum(numEls.d, Math.floor(s / 86400)); setNum(numEls.h, Math.floor(s % 86400 / 3600));
    setNum(numEls.m, Math.floor(s % 3600 / 60)); setNum(numEls.s, s % 60);
    clockEl.textContent = cairoClock(now());
  }
  function tick() {
    clearTimeout(tickTimer);
    if (stage !== 'countdown' || entered) return;
    var diff = TARGET - now();
    render(diff);
    if (diff <= 0) {
      if (zeroing) return; zeroing = true;
      panels.countdown.classList.add('g-zero');
      /* قبل ما نفتح: نتأكد من السيرفر تاني إن الموعد وصل فعلا */
      syncTime().then(function () {
        if (TARGET - now() > 0) { zeroing = false; panels.countdown.classList.remove('g-zero'); tick(); }
        else setTimeout(function () { if (stage === 'countdown') toReveal(); }, reduce ? 300 : 1600);
      });
      return;
    }
    /* نصحى عند بداية الثانية الجاية بتوقيت الموقع المتزامن */
    var wait = 1000 - (now() % 1000) + 8;
    tickTimer = setTimeout(tick, wait);
  }
  function toCountdown() {
    show('countdown'); zeroing = false; panels.countdown.classList.remove('g-zero');
    tick();
  }

  /* =================== لحظة فتح الهدية =================== */
  function later(fn, ms) { revealTimers.push(setTimeout(fn, reduce ? Math.min(ms, 120) : ms)); }
  function toReveal() {
    clearTimeout(tickTimer);
    show('reveal');
    var p = panels.reveal;
    p.classList.remove('show-title', 'show-btn'); envR.classList.remove('is-open'); envR.classList.add('glow');
    confetti.burst(reduce ? 40 : 170);
    later(function () { envR.classList.remove('glow'); envR.classList.add('is-open'); }, 700);
    later(function () { confetti.burst(90); }, 1500);
    later(function () { p.classList.add('show-title'); }, 2500);
    later(function () { p.classList.add('show-btn'); if (!entered) try { openBtn.focus({ preventScroll: true }); } catch (e) {} }, 3500);
    /* رشّات صغيرة متكررة طول ما هي على الشاشة دي */
    (function loop() { revealTimers.push(setTimeout(function () { if (stage !== 'reveal' || entered) return; confetti.burst(36); loop(); }, 4200)); })();
  }

  /* =================== الدخول للهدية =================== */
  function enter(dev) {
    if (entered) return; entered = true;
    BB.dev = !!dev;
    clearTimeout(tickTimer); revealTimers.forEach(clearTimeout); revealTimers = [];
    root.classList.remove('locked');
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
    window.scrollTo(0, 0);
    if (dev) { devBar.hidden = false; root.setAttribute('data-dev', '1'); }
    if (typeof BB.startGift === 'function') BB.startGift();
    gate.classList.add('leaving');
    setTimeout(function () { particles.stop(); confetti.stop(); gate.hidden = true; }, 950);
  }
  /* الخروج من المعاينة: إعادة تحميل الصفحة ترجعنا لشاشة الدخول (مفيش حاجة متخزنة) */
  function exitPreview() { location.reload(); }

  /* =================== ذرات ذهبية + بتلات ورد (خلفية) =================== */
  var particles = (function () {
    var cv, ctx, dpr, W = 0, H = 0, gold = [], petals = [], on = false, raf = 0, last = 0, spr;
    function size() { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function seed() {
      var small = innerWidth < 600; gold = []; petals = [];
      for (var i = 0; i < (small ? 26 : 48); i++) gold.push({ x: Math.random() * W, y: Math.random() * H, r: 3 + Math.random() * 7, vy: 6 + Math.random() * 14, vx: (Math.random() - .5) * 8, ph: Math.random() * 6.28, sp: .6 + Math.random() * 1.4 });
      for (var j = 0; j < (small ? 7 : 12); j++) petals.push({ x: Math.random() * W, y: Math.random() * H, s: 7 + Math.random() * 7, vy: 14 + Math.random() * 18, ph: Math.random() * 6.28, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 1.6, c: Math.random() < .5 ? '#a8324a' : '#d6586b' });
    }
    function loop(t) {
      raf = requestAnimationFrame(loop); var dt = Math.min(.05, (t - last) / 1000); last = t;
      ctx.clearRect(0, 0, W, H); var i, p;
      for (i = 0; i < gold.length; i++) {
        p = gold[i]; p.y -= p.vy * dt; p.x += p.vx * dt + Math.sin(t / 1400 * p.sp + p.ph) * .15;
        if (p.y < -12) { p.y = H + 12; p.x = Math.random() * W; }
        ctx.globalAlpha = .25 + .55 * (.5 + .5 * Math.sin(t / 700 * p.sp + p.ph));
        ctx.drawImage(spr, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      for (i = 0; i < petals.length; i++) {
        p = petals[i]; p.y += p.vy * dt; p.x += Math.sin(t / 1800 + p.ph) * 16 * dt; p.rot += p.vr * dt;
        if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, .55 + .45 * Math.abs(Math.sin(t / 900 + p.ph)));
        ctx.globalAlpha = .55; ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * .58, 0, 0, 6.283); ctx.fill(); ctx.restore();
      }
    }
    function start() { if (on) return; on = true; last = performance.now(); raf = requestAnimationFrame(loop); }
    function stop() { on = false; cancelAnimationFrame(raf); }
    function init() {
      cv = $('gDust'); if (!cv || !cv.getContext) return;
      ctx = cv.getContext('2d'); dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      spr = document.createElement('canvas'); spr.width = spr.height = 32;
      var g = spr.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,236,170,1)'); gr.addColorStop(.35, 'rgba(214,180,119,.55)'); gr.addColorStop(1, 'rgba(214,180,119,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
      size(); seed();
      addEventListener('resize', function () { if (entered) return; size(); seed(); });
      document.addEventListener('visibilitychange', function () { if (entered) return; if (document.hidden) stop(); else if (!reduce) start(); });
      if (reduce) { /* صورة ثابتة بدل الحركة */ ctx.globalAlpha = .6; for (var i = 0; i < gold.length; i++) ctx.drawImage(spr, gold[i].x, gold[i].y, gold[i].r * 2, gold[i].r * 2); }
      else start();
    }
    return { init: init, stop: stop };
  })();

  /* =================== قصاصات ورق وقلوب ونجوم ذهبية =================== */
  var confetti = (function () {
    var cv, ctx, dpr, W = 0, H = 0, ps = [], raf = 0, last = 0, running = false;
    var COLORS = ['#D6B477', '#ecd28e', '#F5EBDD', '#8a1426', '#d6414f', '#f08a94', '#b88d3f'];
    function size() { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function burst(n) {
      if (!cv) return;
      size();
      for (var i = 0; i < n; i++) {
        var from = i % 3, x, y, ang, sp;
        if (from === 0) { x = W * .08; y = H * .95; ang = -rnd(55, 80) * Math.PI / 180; sp = rnd(700, 1250); }
        else if (from === 1) { x = W * .92; y = H * .95; ang = -rnd(100, 125) * Math.PI / 180; sp = rnd(700, 1250); }
        else { x = rnd(0, W); y = -20; ang = rnd(70, 110) * Math.PI / 180; sp = rnd(80, 260); }
        var kind = Math.random(); kind = kind < .5 ? 0 : (kind < .78 ? 1 : 2);   // 0 ورق، 1 قلب، 2 نجمة
        ps.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, w: rnd(6, 12), h: rnd(9, 17), s: rnd(7, 13),
          rot: rnd(0, 6.28), vr: rnd(-7, 7), fl: rnd(0, 6.28), vf: rnd(4, 9), c: COLORS[(Math.random() * COLORS.length) | 0],
          kind: kind, life: 0, max: rnd(3.6, 5.6) });
      }
      if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
    }
    function heart(s) { ctx.beginPath(); ctx.moveTo(0, s * .45); ctx.bezierCurveTo(-s * 1.1, -s * .25, -s * .5, -s * 1.05, 0, -s * .4); ctx.bezierCurveTo(s * .5, -s * 1.05, s * 1.1, -s * .25, 0, s * .45); ctx.fill(); }
    function star(s) { ctx.beginPath(); for (var i = 0; i < 10; i++) { var r = i % 2 ? s * .45 : s, a = -Math.PI / 2 + i * Math.PI / 5; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); }
    function loop(t) {
      var dt = Math.min(.05, (t - last) / 1000); last = t;
      ctx.clearRect(0, 0, W, H);
      for (var i = ps.length - 1; i >= 0; i--) {
        var p = ps[i]; p.life += dt;
        p.vy += 900 * dt; p.vx *= 1 - Math.min(.9, 1.1 * dt); p.vy *= 1 - Math.min(.9, .55 * dt);
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.fl += p.vf * dt;
        if (p.life > p.max || p.y > H + 30) { ps.splice(i, 1); continue; }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = Math.min(1, (p.max - p.life) * 1.5); ctx.fillStyle = p.c;
        if (p.kind === 0) { ctx.scale(1, Math.cos(p.fl)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        else if (p.kind === 1) heart(p.s); else star(p.s);
        ctx.restore();
      }
      if (ps.length) raf = requestAnimationFrame(loop); else { running = false; ctx.clearRect(0, 0, W, H); }
    }
    function stop() { running = false; ps = []; cancelAnimationFrame(raf); if (ctx) ctx.clearRect(0, 0, W, H); }
    function init() { cv = $('gConfetti'); if (!cv || !cv.getContext) return; ctx = cv.getContext('2d'); dpr = Math.min(window.devicePixelRatio || 1, 1.5); }
    return { init: init, burst: burst, stop: stop, count: function () { return ps.length; } };
  })();

  /* =================== تشغيل =================== */
  function init() {
    gate = $('gate'); if (!gate) return;
    panels = { password: $('gPass'), countdown: $('gCount'), reveal: $('gReveal') };
    input = $('gInput'); err = $('gErr'); form = $('gForm'); eye = $('gEye'); devBar = $('devBar');
    clockEl = $('gClock'); openBtn = $('gOpen'); envR = $('gEnvR');
    numEls = { d: $('gD'), h: $('gH'), m: $('gM'), s: $('gS') };

    form.addEventListener('submit', onSubmit);
    input.addEventListener('input', clearError);
    eye.addEventListener('click', function () {
      var vis = input.type === 'text'; input.type = vis ? 'password' : 'text';
      eye.setAttribute('aria-pressed', vis ? 'false' : 'true'); eye.setAttribute('aria-label', vis ? 'إظهار كلمة المرور' : 'إخفاء كلمة المرور');
    });
    openBtn.addEventListener('click', function () { enter(false); });
    $('devExit').addEventListener('click', exitPreview);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && stage === 'countdown') tick(); });
    setInterval(function () { if (!entered && stage === 'countdown') syncTime(); }, 300000);   // إعادة مزامنة كل 5 دقايق

    particles.init(); confetti.init();
    syncPromise = syncTime();
    show('password');
    if (window.matchMedia && matchMedia('(pointer:fine)').matches) setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (e) {} }, 400);
  }

  BB.gate = { sha256: sha256, check: check, now: now, target: TARGET, isSynced: function () { return synced; }, stage: function () { return stage; }, confettiCount: confetti.count };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
