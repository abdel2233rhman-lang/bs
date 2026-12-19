/* album.js : ألبوم الصور وقلب الصفحات وعارض الصور */
(function () {
  var BB = window.BB = window.BB || {};
  var C, book, leaves = [], cur = 0, total = 0;
  var prevBtn, nextBtn, count;
  var photoKeys = [], lbIndex = 0, lbOpener = null;
  var lb = {};

  function num(n) { try { return n.toLocaleString('ar-EG'); } catch (e) { return String(n); } }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function photoBtn(key, cls, tape) {
    var p = C.album.photos[key];
    var b = el('button', 'ph ' + (cls || ''));
    b.type = 'button';
    b.setAttribute('data-key', key);
    b.setAttribute('aria-label', 'كبّر الصورة: ' + p.alt);
    b.innerHTML = (tape ? '<span class="tape" aria-hidden="true"></span>' : '') +
      '<span class="in"><img src="' + esc(p.src) + '" width="' + p.w + '" height="' + p.h + '" alt="" loading="lazy" decoding="async"></span>' +
      '<span class="cap">' + esc(p.caption || '') + '</span>';
    return b;
  }

  function flower(style) {
    return '<svg class="pg-deco" style="' + style + '" viewBox="0 0 120 120" aria-hidden="true"><use href="#flower"/></svg>';
  }

  function buildCover() {
    var pg = el('div', 'pg cover');
    pg.innerHTML = '<span class="cover-ribbon" aria-hidden="true"></span><div class="cover-in">' +
      '<svg viewBox="0 0 120 120" aria-hidden="true"><use href="#flower"/></svg>' +
      '<h3>' + esc(C.album.title) + '</h3><p>' + esc(C.album.cover || '') + '</p></div>';
    return pg;
  }

  function buildPage(def, n) {
    var pg = el('div', 'pg pg-' + def.layout);
    var k = def.photos || [];
    if (def.title) pg.appendChild(el('h3', 'pg-title', esc(def.title)));
    if (def.layout === 'big') {
      pg.appendChild(photoBtn(k[0], '', true));
      pg.insertAdjacentHTML('beforeend', flower('right:-5%;top:-3%;width:30%;rotate:15deg'));
    } else if (def.layout === 'tilt') {
      pg.appendChild(photoBtn(k[0], '', true));
      pg.insertAdjacentHTML('beforeend', flower('left:-6%;bottom:-2%;width:32%;rotate:-18deg'));
    } else if (def.layout === 'tall') {
      pg.appendChild(photoBtn(k[0], '', true));
      pg.insertAdjacentHTML('beforeend', flower('left:-5%;bottom:-2%;width:28%;rotate:-14deg'));
    } else if (def.layout === 'tilt2') {
      pg.appendChild(photoBtn(k[0], '', true));
      pg.insertAdjacentHTML('beforeend', flower('right:-5%;bottom:-3%;width:30%;rotate:25deg'));
    } else if (def.layout === 'wide') {
      pg.appendChild(photoBtn(k[0], '', true));
      pg.insertAdjacentHTML('beforeend', flower('left:-5%;top:-3%;width:28%;rotate:-20deg'));
    } else if (def.layout === 'duo') {
      pg.appendChild(photoBtn(k[0], 'a', true));
      pg.appendChild(photoBtn(k[1], 'b', true));
      pg.insertAdjacentHTML('beforeend', flower('left:-5%;top:-3%;width:26%;rotate:-16deg'));
    } else if (def.layout === 'now') {
      pg.appendChild(photoBtn(k[0], '', true));
      pg.insertAdjacentHTML('beforeend', flower('right:-4%;bottom:2%;width:26%;rotate:20deg'));
    } else if (def.layout === 'collage') {
      pg.appendChild(photoBtn(k[0], 'a', true));
      pg.appendChild(photoBtn(k[1], 'b', true));
      pg.appendChild(photoBtn(k[2], 'c', true));
      pg.insertAdjacentHTML('beforeend', flower('left:-6%;top:-5%;width:30%;rotate:-14deg'));
    }
    pg.appendChild(el('span', 'pg-num', num(n)));
    return pg;
  }

  function render() {
    leaves.forEach(function (lf, i) {
      var turned = i < cur;
      lf.classList.toggle('turned', turned);
      var hidden = i !== cur;
      lf.setAttribute('aria-hidden', hidden ? 'true' : 'false');
      if (hidden) lf.setAttribute('inert', ''); else lf.removeAttribute('inert');
    });
    prevBtn.disabled = cur === 0;
    nextBtn.disabled = cur === total - 1;
    count.textContent = cur === 0 ? 'الغلاف' : 'صفحة ' + num(cur) + ' من ' + num(total - 1);
  }

  function go(d) {
    var n = Math.max(0, Math.min(total - 1, cur + d));
    if (n === cur) return;
    cur = n; render();
  }

  /* ---------- lightbox ---------- */
  function lbShow(i) {
    lbIndex = Math.max(0, Math.min(photoKeys.length - 1, i));
    var p = C.album.photos[photoKeys[lbIndex]];
    lb.img.src = p.src; lb.img.alt = p.alt; lb.cap.textContent = p.caption || '';
    lb.prev.disabled = lbIndex === 0; lb.next.disabled = lbIndex === photoKeys.length - 1;
  }
  function lbOpen(key, opener) {
    lbOpener = opener || null;
    lb.root.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    lbShow(Math.max(0, photoKeys.indexOf(key)));
    lb.close.focus();
  }
  function lbClose() {
    lb.root.hidden = true;
    document.documentElement.style.overflow = '';
    if (lbOpener && lbOpener.focus) lbOpener.focus();
  }

  function initLightbox() {
    lb.root = document.getElementById('lightbox'); lb.img = document.getElementById('lbImg'); lb.cap = document.getElementById('lbCap');
    lb.close = document.getElementById('lbClose'); lb.prev = document.getElementById('lbPrev'); lb.next = document.getElementById('lbNext');
    lb.close.addEventListener('click', lbClose);
    lb.root.addEventListener('click', function (e) { if (e.target === lb.root || e.target.classList.contains('lb-fig')) lbClose(); });
    // الصورة اللي بعدها في اتجاه القراءة العربي = يسار
    lb.next.addEventListener('click', function () { lbShow(lbIndex + 1); });
    lb.prev.addEventListener('click', function () { lbShow(lbIndex - 1); });
    document.addEventListener('keydown', function (e) {
      if (lb.root.hidden) return;
      if (e.key === 'Escape') { lbClose(); }
      else if (e.key === 'ArrowLeft') { lbShow(lbIndex + 1); }
      else if (e.key === 'ArrowRight') { lbShow(lbIndex - 1); }
      else if (e.key === 'Tab') {
        var f = [lb.close, lb.prev, lb.next].filter(function (b) { return !b.disabled; });
        var i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
  }

  function init() {
    C = BB.content;
    book = document.getElementById('book');
    prevBtn = document.getElementById('albPrev'); nextBtn = document.getElementById('albNext'); count = document.getElementById('albCount');
    photoKeys = Object.keys(C.album.photos);

    var sides = [buildCover()];
    C.album.pages.forEach(function (d, i) { sides.push(buildPage(d, i + 1)); });
    total = sides.length;
    sides.forEach(function (pg, i) {
      var lf = el('div', 'leaf'); lf.style.setProperty('--z', total - i);
      lf.appendChild(pg); book.appendChild(lf); leaves.push(lf);
    });

    prevBtn.addEventListener('click', function () { go(-1); });
    nextBtn.addEventListener('click', function () { go(1); });
    // الكتاب عربي: الصفحة الجاية = سحب لليمين أو سهم الشمال
    var sx = 0, sy = 0, down = false;
    book.addEventListener('pointerdown', function (e) { down = true; sx = e.clientX; sy = e.clientY; });
    book.addEventListener('pointerup', function (e) {
      if (!down) return; down = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { go(dx > 0 ? 1 : -1); e.preventDefault(); }
    });
    book.addEventListener('pointercancel', function () { down = false; });
    // لو السحب قلّب الصفحة منفتحش الصورة بالغلط
    book.addEventListener('click', function (e) {
      var ph = e.target.closest && e.target.closest('.ph');
      if (!ph) { if (cur === 0 && e.target.closest('.cover')) go(1); return; }
      if (Math.abs(e.clientX - sx) > 12) return;
      lbOpen(ph.getAttribute('data-key'), ph);
    });
    document.getElementById('scene3').addEventListener('keydown', function (e) {
      if (!lb.root.hidden) return;
      if (e.key === 'ArrowLeft') go(1); else if (e.key === 'ArrowRight') go(-1);
    });

    initLightbox();
    render();
  }

  BB.album = { init: init, reset: function () { cur = 0; render(); }, go: go };
})();
