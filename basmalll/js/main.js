/* main.js : التشغيل، الافتتاحية، المشهد 2 والتلفزيون والختام، والجسيمات والـ parallax */
(function () {
  var BB = window.BB = window.BB || {};
  var C = BB.content;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  BB.reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var root = document.documentElement;

  /* ---------------- hero: handwriting letters + birds ---------------- */
  function writeLetters() {
    $$('[data-write]').forEach(function (d) {
      var txt = d.getAttribute('data-write'), h = '';
      for (var i = 0; i < txt.length; i++) h += '<i style="--i:' + i + '">' + txt[i] + '</i>';
      d.innerHTML = h;
    });
    var BIRD = '<g fill="url(#pewter)" stroke="#575346" stroke-width="1"><g class="wing b" style="transform-origin:52px 42px"><path d="M40 40C42 22 58 8 86 4 78 16 72 28 70 42Z" opacity=".75"/></g><path d="M8 44C26 36 50 36 66 42c10-3 20-1 26 3l14-2-14 7c-10 6-26 8-42 6C34 54 18 50 8 44Z"/><g class="wing" style="transform-origin:50px 44px"><path d="M30 42C34 20 54 4 84 0 74 14 68 30 66 46Z"/><path d="M42 40C50 26 60 16 76 8" fill="none" opacity=".6"/></g><circle cx="94" cy="44" r="1.6" fill="#232119" stroke="none"/></g>';
    $$('[data-bird]').forEach(function (e) { e.innerHTML = BIRD; });
  }

  /* ---------------- fill text from content.js ---------------- */
  function fillContent() {
    document.title = 'عيد ميلاد ' + C.name;
    $('#heroSub').textContent = C.hero.sub;
    $('#openLabel').textContent = C.hero.open;
    var m = C.firstMemory;
    $('#memTitle').textContent = m.title;
    var img = $('#memImg'); img.src = m.photo.src; img.width = m.photo.w; img.height = m.photo.h; img.alt = m.photo.alt;
    $('#memCap').textContent = m.photo.caption;
    $('#memNext span').textContent = m.next;
    $('#albContinue span').textContent = C.album.next;
    $('#tvTitle').textContent = C.tv.title;
    $('#tvNext span').textContent = C.tv.next;
    var f = C.finale;
    $('#finTitle').textContent = f.title;
    $('#finLines').innerHTML = f.lines.map(function (l) { return '<p>' + l + '</p>'; }).join('');
    $('#finSig').textContent = '— ' + f.signature;
    $('#replayLabel').textContent = f.replay;
    var els = $$('.finale-copy>*'); els.forEach(function (e, i) { e.style.setProperty('--k', i); });
  }

  /* ---------------- reveal on scroll ---------------- */
  function initReveal() {
    var pre = $$('.pre');
    if (!('IntersectionObserver' in window) || BB.reduceMotion) { pre.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    pre.forEach(function (e) { e.classList.add(e.classList.contains('deco') || e.id === 'memPolaroid' ? 'pre' : 'pre'); io.observe(e); });
    $$('.eyebrow,#memNext').forEach(function (e) { e.classList.add('up'); });
    var fin = $('.finale-copy');
    new IntersectionObserver(function (es) { es.forEach(function (e) { fin.classList.toggle('in', e.isIntersecting); }); }, { threshold: .35 }).observe(fin);
  }

  /* ---------------- parallax ---------------- */
  function initParallax() {
    if (BB.reduceMotion) return;
    var items = $$('[data-p]').map(function (e) { return { e: e, p: parseFloat(e.getAttribute('data-p')), s: e.closest('.scene') }; });
    var tick = false;
    function run() {
      tick = false; var vh = innerHeight;
      items.forEach(function (it) {
        var r = it.s.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
        it.e.style.setProperty('--py', ((r.top + r.height / 2 - vh / 2) * it.p).toFixed(1) + 'px');
      });
    }
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
    addEventListener('resize', run); run();
  }

  /* ---------------- golden dust ---------------- */
  function initDust(id) {
    var cv = document.getElementById(id); if (!cv || BB.reduceMotion) return;
    var ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 1.5), W = 0, H = 0, ps = [], on = false, raf = 0, last = 0;
    var spr = document.createElement('canvas'); spr.width = spr.height = 32;
    var g = spr.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,236,170,1)'); gr.addColorStop(.35, 'rgba(214,180,119,.55)'); gr.addColorStop(1, 'rgba(214,180,119,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    function size() { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function seed() {
      var n = innerWidth < 600 ? 18 : 34; ps = [];
      for (var i = 0; i < n; i++) ps.push({ x: Math.random() * W, y: Math.random() * H, r: 3 + Math.random() * 7, vy: 6 + Math.random() * 14, vx: (Math.random() - .5) * 8, ph: Math.random() * 6.28, sp: .6 + Math.random() * 1.4 });
    }
    function loop(t) {
      raf = requestAnimationFrame(loop); var dt = Math.min(.05, (t - last) / 1000); last = t;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i]; p.y -= p.vy * dt; p.x += p.vx * dt + Math.sin(t / 1400 * p.sp + p.ph) * .15;
        if (p.y < -12) { p.y = H + 12; p.x = Math.random() * W; }
        ctx.globalAlpha = .25 + .55 * (.5 + .5 * Math.sin(t / 700 * p.sp + p.ph));
        ctx.drawImage(spr, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
    }
    size(); seed();
    addEventListener('resize', function () { size(); seed(); });
    new IntersectionObserver(function (es) {
      var v = es[0].isIntersecting;
      if (v && !on) { on = true; last = performance.now(); raf = requestAnimationFrame(loop); }
      else if (!v && on) { on = false; cancelAnimationFrame(raf); }
    }).observe(cv);
  }

  /* ---------------- TV ---------------- */
  function fmt(s) { if (!isFinite(s)) return '0:00'; var m = Math.floor(s / 60), x = Math.floor(s % 60); return m + ':' + (x < 10 ? '0' : '') + x; }
  function initTV() {
    var tv = $('#tv'), crt = $('#crt'), play = $('#play'), seek = $('#seek'), big = $('#bigPlay'), time = $('#tvTime'), vol = $('#tvVol'), mute = $('#vmute');
    var clips = C.tv.clips, ci = 0, chBox = $('#tvCh'), chBtns = [];
    function num(n) { try { return n.toLocaleString('ar-EG'); } catch (e) { return String(n); } }
    function loadClip(i, autoplay) {
      ci = i; tv.poster = clips[i].poster; tv.src = clips[i].src; tv.preload = 'metadata';
      seek.value = 0; time.textContent = fmt(0); big.disabled = false; big.setAttribute('aria-label', 'شغّل الفيديو');
      chBtns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      if (autoplay) { var p = tv.play(); if (p && p.catch) p.catch(function () {}); }
    }
    clips.forEach(function (c, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = num(i + 1);
      b.setAttribute('aria-label', c.label); b.title = c.label;
      b.addEventListener('click', function () { if (i !== ci) loadClip(i, !tv.paused || crt.classList.contains('playing')); });
      chBox.appendChild(b); chBtns.push(b);
    });
    if (clips.length < 2) chBox.hidden = true;
    loadClip(0, false);
    function paint() {
      $('#icoPlay').hidden = !tv.paused; $('#icoPause').hidden = tv.paused;
      play.setAttribute('aria-label', tv.paused ? 'تشغيل الفيديو' : 'إيقاف الفيديو');
      crt.classList.toggle('playing', !tv.paused);
    }
    function toggle() { if (tv.paused) { var p = tv.play(); if (p && p.catch) p.catch(function () {}); } else tv.pause(); }
    play.addEventListener('click', toggle); big.addEventListener('click', toggle); tv.addEventListener('click', toggle);
    tv.addEventListener('play', function () { paint(); BB.audio.duck(true); });
    tv.addEventListener('pause', function () { paint(); BB.audio.duck(false); });
    tv.addEventListener('ended', function () {
      paint(); BB.audio.duck(false);
      if (ci < clips.length - 1) loadClip(ci + 1, true);
    });
    tv.addEventListener('timeupdate', function () {
      if (tv.duration && !seek.matches(':active')) seek.value = Math.round(tv.currentTime / tv.duration * 1000);
      time.textContent = fmt(tv.currentTime);
    });
    tv.addEventListener('loadedmetadata', function () { time.textContent = fmt(0); });
    seek.addEventListener('input', function () { if (tv.duration) tv.currentTime = seek.value / 1000 * tv.duration; });
    function paintMute() { $('#wave').style.display = (tv.muted || tv.volume === 0) ? 'none' : ''; mute.setAttribute('aria-label', tv.muted ? 'شغّل صوت الفيديو' : 'كتم صوت الفيديو'); }
    mute.addEventListener('click', function () { tv.muted = !tv.muted; paintMute(); });
    vol.addEventListener('input', function () { tv.volume = vol.value / 100; tv.muted = tv.volume === 0; paintMute(); });
    $('#fs').addEventListener('click', function () {
      var f = crt.requestFullscreen || crt.webkitRequestFullscreen;
      if (document.fullscreenElement) { document.exitFullscreen(); }
      else if (f) { f.call(crt); }
      else if (tv.webkitEnterFullscreen) { tv.webkitEnterFullscreen(); }
    });
    tv.addEventListener('error', function () { big.disabled = true; big.setAttribute('aria-label', 'الفيديو مش متاح'); });
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting && !tv.paused) tv.pause(); }); }, { threshold: .1 }).observe(crt);
    paint(); paintMute();
    BB.tvReset = function () { tv.pause(); if (ci !== 0) loadClip(0, false); else { try { tv.currentTime = 0; } catch (e) {} } seek.value = 0; paint(); };
  }

  /* ---------------- replay ---------------- */
  function replay() {
    BB.album.reset(); BB.envelope.reset(); BB.cake.reset(); BB.tvReset();
    $('.finale-copy').classList.remove('in');
    root.classList.remove('ready');
    BB.nav.goTo(0);
    setTimeout(function () { void root.offsetWidth; root.classList.add('ready'); }, BB.reduceMotion ? 0 : 900);
  }

  /* ---------------- boot ---------------- */
  function hideLoader() {
    var l = $('#loader'); if (!l || l.classList.contains('done')) return;
    l.classList.add('done'); root.classList.add('ready');
    setTimeout(function () { l.remove(); }, 1000);
  }

  function boot() {
    fillContent(); writeLetters();
    BB.audio.init(); BB.nav.init(); BB.album.init(); BB.envelope.init(); BB.cake.init();
    initReveal(); initParallax(); initDust('dust1'); initDust('dust7'); initTV();

    $('#openGift').addEventListener('click', function () { BB.audio.start(); BB.nav.goTo(1); });
    $('#replay').addEventListener('click', replay);

    var done = false, minWait = new Promise(function (r) { setTimeout(r, 700); });
    var fonts = (document.fonts && document.fonts.ready) ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 2500); })]) : Promise.resolve();
    var loaded = new Promise(function (r) { if (document.readyState === 'complete') r(); else addEventListener('load', r); });
    Promise.all([minWait, fonts, loaded]).then(hideLoader);
    setTimeout(hideLoader, 4500);
  }

  /* التشغيل بقى بيتأجل: gate.js هو اللي بينادي BB.startGift() بعد الباسورد (وبعد الموعد لو مش وضع المطور).
     قبل كده مفيش ولا صورة ولا فيديو ولا أغنية بتتحمّل. */
  var started = false;
  BB.startGift = function () { if (started) return; started = true; boot(); };
})();
