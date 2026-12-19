/* envelope.js : الظرف والجواب (فتح الظرف، خروج الجواب، الكتابة بخط اليد، التوقيع) */
(function () {
  var BB = window.BB = window.BB || {};
  var env, seal, sheet, lines, sig, next, hint, timers = [], busy = false;

  function later(fn, ms) { timers.push(setTimeout(fn, BB.reduceMotion ? Math.min(ms, 60) : ms)); }
  function clear() { timers.forEach(clearTimeout); timers = []; }

  function open() {
    if (busy || env.dataset.state !== 'closed') return;
    busy = true;
    env.dataset.state = 'open';
    var n = BB.content.letter.lines.length;
    later(function () {                       // الجواب طلع من الظرف: نكبّره
      env.dataset.state = 'read';
      sheet.classList.add('show');
      sheet.setAttribute('aria-hidden', 'false');
    }, 2100);
    later(function () {                       // بعد ما الكتابة تخلص نظهر زرار الكمّل
      next.hidden = false; next.classList.add('next-after'); busy = false;
    }, 2100 + (n * 850) + 3400);
  }

  function reset() {
    clear(); busy = false;
    env.dataset.state = 'closed';
    sheet.classList.remove('show');
    sheet.setAttribute('aria-hidden', 'true');
    next.hidden = true; next.classList.remove('next-after');
  }

  function init() {
    var L = BB.content.letter;
    env = document.getElementById('env'); seal = document.getElementById('envSeal');
    sheet = document.getElementById('sheet'); lines = document.getElementById('sheetLines');
    sig = document.getElementById('sheetSig'); next = document.getElementById('letterNext'); hint = document.getElementById('envHint');
    hint.textContent = L.hint;
    document.querySelector('#letterNext span').textContent = L.next;

    lines.innerHTML = '';
    L.lines.forEach(function (t, i) {
      var p = document.createElement('p'); p.className = 'l'; p.style.setProperty('--i', i); p.textContent = t; lines.appendChild(p);
    });
    sig.textContent = '— ' + L.signature;
    sig.style.setProperty('--n', L.lines.length);

    seal.addEventListener('click', function (e) { e.stopPropagation(); open(); });
    env.addEventListener('click', open);
  }

  BB.envelope = { init: init, reset: reset };
})();
