/* navigation.js : نقط التنقل وأزرار "كمّل" */
(function () {
  var BB = window.BB = window.BB || {};
  var scenes = [], dots = [], current = 0;

  function goTo(i) {
    i = Math.max(0, Math.min(scenes.length - 1, i));
    scenes[i].scrollIntoView({ behavior: BB.reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function setCurrent(i) {
    current = i;
    dots.forEach(function (d, k) { d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    document.documentElement.setAttribute('data-scene', String(i + 1));
  }

  function init() {
    scenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
    var nav = document.getElementById('dots');
    scenes.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'مشهد ' + (i + 1) + ': ' + (s.getAttribute('data-title') || ''));
      b.addEventListener('click', function () { goTo(i); });
      nav.appendChild(b); dots.push(b);
    });
    setCurrent(0);

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) setCurrent(scenes.indexOf(e.target)); });
      }, { threshold: 0.5 });
      scenes.forEach(function (s) { io.observe(s); });
    }

    document.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-next]');
      if (!b) return;
      var sc = b.closest('.scene');
      goTo(scenes.indexOf(sc) + 1);
    });
  }

  BB.nav = { init: init, goTo: goTo, current: function () { return current; } };
})();
