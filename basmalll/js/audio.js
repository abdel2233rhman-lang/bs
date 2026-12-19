/* audio.js : الأغنية في الخلفية. بتشتغل بس لما المستخدم يدوس (مفيش autoplay). */
(function () {
  var BB = window.BB = window.BB || {};
  var song, btn, vol, ducked = false, userPaused = false, wantResume = false, fadeRaf = 0;
  var DUCK = 0.12;

  function level() { return (+vol.value || 0) / 100; }
  function target() { return level() * (ducked ? DUCK : 1); }

  function paint() {
    var on = !song.paused;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'إيقاف الأغنية' : 'تشغيل الأغنية');
  }

  function fadeTo(to, ms) {
    cancelAnimationFrame(fadeRaf);
    var from = song.volume, t0 = performance.now();
    if (!ms || BB.reduceMotion) { song.volume = to; return; }
    (function step(t) {
      var k = Math.min(1, (t - t0) / ms);
      song.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k < 1) fadeRaf = requestAnimationFrame(step);
    })(t0);
  }

  function start() {
    userPaused = false;
    song.volume = target();
    var p = song.play();
    if (p && p.then) p.then(function () { wantResume = true; paint(); }).catch(function () { paint(); });
  }
  function pause() { song.pause(); userPaused = true; wantResume = false; paint(); }
  function toggle() { if (song.paused) start(); else pause(); }
  function duck(on) { ducked = !!on; if (!song.paused) fadeTo(target(), on ? 600 : 900); }

  function init() {
    song = document.getElementById('song');
    btn = document.getElementById('audioToggle');
    vol = document.getElementById('audioVol');
    try { var v = localStorage.getItem('bb-vol'); if (v !== null) vol.value = v; } catch (e) {}
    song.volume = target();

    btn.addEventListener('click', toggle);
    vol.addEventListener('input', function () {
      song.volume = target();
      try { localStorage.setItem('bb-vol', vol.value); } catch (e) {}
    });
    song.addEventListener('play', paint);
    song.addEventListener('pause', paint);
    song.addEventListener('error', function () { btn.disabled = true; btn.setAttribute('aria-label', 'الأغنية مش متاحة'); });

    // لو التبويب اتخبى نوقف الأغنية ونكمل لما يرجع
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (!song.paused) { song.pause(); wantResume = true; } }
      else if (wantResume && !userPaused) { song.play().then(paint).catch(paint); }
    });
    paint();
  }

  BB.audio = { init: init, start: start, pause: pause, toggle: toggle, duck: duck, isPlaying: function () { return !song.paused; } };
})();
