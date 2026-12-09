/* =====================================================================
   Page behaviour: title block clock, frame tracking, rulers, layers,
   the before/after instrument, evidence sheets and scroll motion.
   No network requests, no storage beyond the intro flag, no innerHTML.
   ===================================================================== */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var OUT = 'cubic-bezier(.3,.7,.2,1)', IN = 'cubic-bezier(.55,0,.8,.2)';
  var afterIntro = function (fn) {
    if (root.classList.contains('intro')) document.addEventListener('intro:done', fn, { once: true }); else fn();
  };

  /* ---------- 1 · title block: Amaravati time ---------- */
  (function clock() {
    var t = $('#tbTime'); if (!t) return;
    var tick = function () {
      try { t.textContent = new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }).toLowerCase() + ' IST'; } catch (e) {}
    };
    tick(); setInterval(tick, 15000);
  })();

  /* ---------- 2 · which frame am I on ---------- */
  (function frames() {
    var out = $('#tbFrame'), links = $$('.findex a');
    var secs = $$('[data-frame]');
    if (!('IntersectionObserver' in window) || !secs.length) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var f = e.target.dataset.frame;
        if (out) out.textContent = f + ' / 06';
        links.forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id ? 'true' : 'false'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { io.observe(s); });
  })();

  /* ---------- 3 · rulers with a live cursor readout ---------- */
  (function rulers() {
    var R = $('#rulers'); if (!R || !fine) return;
    var rx = $('.ru-x', R), ry = $('.ru-y', R), sheet = $('.sheet');
    var zero = 0;
    function layout() {
      if (getComputedStyle(R).display === 'none') return;
      $$('.ru-t', R).forEach(function (n) { n.remove(); });
      zero = sheet.getBoundingClientRect().left;
      rx.style.setProperty('--zx', (zero % 10) + 'px');
      for (var v = -Math.floor(zero / 100) * 100; zero + v <= innerWidth; v += 100) {
        var s = document.createElement('span'); s.className = 'ru-t'; s.textContent = String(v); s.style.left = (zero + v) + 'px'; rx.appendChild(s);
      }
      for (var y = 100; y <= innerHeight; y += 100) {
        var t = document.createElement('span'); t.className = 'ru-t'; t.textContent = String(y); t.style.top = y + 'px'; ry.appendChild(t);
      }
    }
    var raf = 0, X = 0, Y = 0;
    addEventListener('pointermove', function (e) {
      X = e.clientX; Y = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0; R.classList.add('on');
        R.style.setProperty('--mx', X + 'px'); R.style.setProperty('--my', Y + 'px');
        $('.ru-val', rx).textContent = String(Math.round(X - zero));
        $('.ru-val', ry).textContent = String(Math.round(Y));
      });
    }, { passive: true });
    document.addEventListener('pointerleave', function () { R.classList.remove('on'); });
    addEventListener('resize', layout);
    if (document.fonts) document.fonts.ready.then(layout);
    layout();
  })();

  /* ---------- 4 · layers: a sheet opens out of whatever you clicked ---------- */
  var Layers = (function () {
    var current = null, opener = null, busy = false;
    var panel = function (d) { return $('.lp', d); };
    function fromRect(d, trig) {
      var p = panel(d), pr = p.getBoundingClientRect();
      var tr = trig && trig.isConnected && trig.getBoundingClientRect ? trig.getBoundingClientRect() : null;
      if (!tr || !tr.width || tr.bottom < 0 || tr.top > innerHeight) tr = { left: pr.left + pr.width * .3, top: pr.top + pr.height * .3, width: pr.width * .4, height: pr.height * .4 };
      return 'translate(' + (tr.left - pr.left) + 'px,' + (tr.top - pr.top) + 'px) scale(' + Math.max(.05, tr.width / pr.width) + ',' + Math.max(.05, tr.height / pr.height) + ')';
    }
    var bd = null;
    function kids(d) {
      var out = [];
      $$('.lp-scroll > *', d).forEach(function (k) {
        if (k.classList.contains('lp-grid') || k.tagName === 'ARTICLE') out.push.apply(out, [].slice.call(k.children)); else out.push(k);
      });
      var tb = $('.lp-tb', d); if (tb) out.push(tb);
      return out;
    }
    function backdrop(d, from, to, fill) {
      if (bd) { try { bd.cancel(); } catch (e) {} bd = null; }
      try { bd = d.animate([{ opacity: from }, { opacity: to }], { duration: 320, pseudoElement: '::backdrop', fill: fill || 'none' }); } catch (e) { bd = null; }
    }
    function open(id, trig, swap) {
      var d = document.getElementById(id);
      if (!d || d.tagName !== 'DIALOG' || typeof d.showModal !== 'function') return false;
      if (current === d) return true;
      if (current) { current.close(); current = null; swap = true; }
      if (!swap) opener = trig || document.activeElement;
      d.showModal(); current = d; root.classList.add('modal-open');
      var sc = $('.lp-scroll', d);
      if (sc) { sc.scrollTop = 0; sc.setAttribute('tabindex', '-1'); sc.focus({ preventScroll: true }); }
      try { history.replaceState(null, '', '#' + id); } catch (e) {}
      if (!reduce) {
        var p = panel(d);
        p.animate([{ transformOrigin: '0 0', transform: fromRect(d, swap ? null : trig), opacity: .35, borderRadius: '6px' }, { transformOrigin: '0 0', transform: 'none', opacity: 1, borderRadius: '8px' }], { duration: 520, easing: OUT });
        kids(d).forEach(function (k, i) { k.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 180 + i * 45, easing: OUT, fill: 'backwards' }); });
        backdrop(d, 0, 1);
      }
      return true;
    }
    function close(then) {
      var d = current; if (!d || busy) return;
      var done = function () {
        busy = false; d.close(); current = null; root.classList.remove('modal-open');
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        if (typeof then === 'function') then();
        else if (opener && opener.isConnected && typeof opener.focus === 'function') opener.focus({ preventScroll: true });
        opener = null;
      };
      if (reduce) return done();
      busy = true;
      var p = panel(d);
      kids(d).forEach(function (k) { k.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: IN, fill: 'forwards' }); });
      backdrop(d, 1, 0, 'forwards');
      var a = p.animate([{ transformOrigin: '0 0', transform: 'none', opacity: 1 }, { transformOrigin: '0 0', transform: fromRect(d, opener), opacity: 0 }], { duration: 380, delay: 60, easing: IN, fill: 'forwards' });
      var clean = function () {
        try { d.getAnimations({ subtree: true }).forEach(function (x) { x.cancel(); }); } catch (e) {}
        if (bd) { try { bd.cancel(); } catch (e) {} bd = null; }
        done();
      };
      a.finished.then(clean, clean);
    }
    // wiring
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-open]');
      if (t) { var inLayer = !!t.closest('dialog.layer'); if (open(t.dataset.open, t, inLayer)) e.preventDefault(); return; }
      var c = e.target.closest('[data-close]');
      if (c && current) {
        e.preventDefault();
        var href = c.getAttribute('href');
        close(href && href.charAt(0) === '#' ? function () { var dst = document.getElementById(href.slice(1)); if (dst) { dst.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); dst.setAttribute('tabindex', '-1'); dst.focus({ preventScroll: true }); } } : null);
      }
    });
    $$('dialog.layer').forEach(function (d) {
      d.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
      d.addEventListener('click', function (e) { if (e.target === d) close(); });
    });
    function fromHash() {
      var id = decodeURIComponent((location.hash || '').slice(1));
      if (!id || !/^[a-z0-9-]{2,40}$/.test(id)) return;
      var d = document.getElementById(id);
      if (d && d.tagName === 'DIALOG') open(id, null, false);
    }
    afterIntro(fromHash);
    addEventListener('hashchange', fromHash);
    return { open: open, close: close };
  })();

  /* ---------- 5 · the before/after instrument ---------- */
  (function instrument() {
    var cmp = $('#cmp'), r = $('#cmpR'); if (!cmp || !r) return;
    var rdS = $('#rdSplit'), rdV = $('#rdShow'), segs = $$('[data-split]');
    function set(v) {
      v = Math.max(0, Math.min(100, v));
      cmp.style.setProperty('--split', v + '%');
      r.value = String(Math.round(v));
      r.setAttribute('aria-valuetext', Math.round(v) + ' percent of the frame shows 28 January 2025');
      if (rdS) rdS.textContent = Math.round(v) + ' %';
      if (rdV) rdV.textContent = v >= 99.5 ? '2025 only' : v <= .5 ? '2026 only' : 'both';
      segs.forEach(function (b) { b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.split - v) < .5)); });
    }
    r.addEventListener('input', function () { set(+r.value); });
    var tw = 0;
    segs.forEach(function (b) {
      b.addEventListener('click', function () {
        var to = +b.dataset.split, from = +r.value;
        cancelAnimationFrame(tw);
        if (reduce) return set(to);
        var t0 = performance.now(), D = 560;
        var step = function (now) { var t = Math.min(1, (now - t0) / D), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; set(from + (to - from) * e); if (t < 1) tw = requestAnimationFrame(step); };
        tw = requestAnimationFrame(step);
      });
    });
    set(50);
  })();

  /* ---------- 5b · phones get a tighter crop of drawings that carry small type ---------- */
  (function crops() {
    var mq = matchMedia('(max-width: 760px)');
    var svgs = $$('svg[data-vb-phone]');
    svgs.forEach(function (s) { s.dataset.vbDesk = s.getAttribute('viewBox'); });
    var apply = function () { svgs.forEach(function (s) { s.setAttribute('viewBox', mq.matches ? s.dataset.vbPhone : s.dataset.vbDesk); }); };
    apply(); if (mq.addEventListener) mq.addEventListener('change', apply);
  })();

  /* ---------- 6 · E-03: strike through what is not claimed ---------- */
  function strikes() {
    $$('text[data-strike]').forEach(function (t) {
      if (t.nextSibling && t.nextSibling.classList && t.nextSibling.classList.contains('strike')) return;
      try {
        var b = t.getBBox(); if (!b.width) return;
        var l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        l.setAttribute('class', 'strike'); l.setAttribute('x1', String(b.x - 2)); l.setAttribute('x2', String(b.x + b.width + 2));
        var y = b.y + b.height * .56; l.setAttribute('y1', String(y)); l.setAttribute('y2', String(y));
        t.parentNode.insertBefore(l, t.nextSibling);
      } catch (e) {}
    });
  }
  if (document.fonts) document.fonts.ready.then(strikes); else strikes();

  /* ---------- 7 · counters ---------- */
  function count(svg) {
    $$('[data-count]', svg).forEach(function (t) {
      var n = +t.dataset.count; if (reduce || !n) { t.textContent = String(n); return; }
      var t0 = performance.now(), D = 900 + n * 6;
      var step = function (now) { var k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); t.textContent = String(Math.round(n * e)); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  function replay(svg) {
    if (!svg) return;
    svg.classList.remove('in'); void svg.getBoundingClientRect(); svg.classList.add('in'); count(svg);
  }

  /* ---------- 8 · evidence sheets: one place, three sheets ---------- */
  var Sheets = (function () {
    var plates = $('#plates'); if (!plates) return null;
    var sheets = $$('.sh', plates), mq = matchMedia('(min-width: 900px)');
    var top = 0, track = null, step = 0, on = false, xf = null;
    var body = function (s) { return $('.sheet-body', s); };
    function setTop(i, animate) {
      if (i === top && sheets[i].classList.contains('top')) return;
      var from = sheets[top], to = sheets[i];
      var swap = function () {
        sheets.forEach(function (s) { s.classList.remove('top'); }); to.classList.add('top'); top = i;
        $$('.tab', plates).forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); });
        replay($('svg.dw', to));
      };
      if (!animate || reduce || !on) { swap(); return; }
      if (xf) xf.cancel();
      xf = body(from).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: IN });
      xf.finished.then(function () {
        swap();
        body(to).animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: OUT });
      }, function () {});
    }
    sheets.forEach(function (s, i) { $('.tab', s).addEventListener('click', function () { setTop(i, true); }); });
    function tabs() {
      var x = 0;
      sheets.forEach(function (s) { var t = $('.tab', s); s.style.setProperty('--tabx', x + 'px'); x += t.offsetWidth + 8; });
    }
    function size() {
      if (!track) return;
      var h = plates.offsetHeight, fits = h < innerHeight - 48;
      var st = fits ? Math.round((innerHeight - h) / 2) : 0;
      plates.style.setProperty('--stick-top', st + 'px');
      track.style.height = fits ? (h + Math.round(innerHeight * 1.5)) + 'px' : '';
      plates.classList.toggle('stick', fits);
      track.dataset.fits = fits ? '1' : '';
    }
    function onScroll() {
      if (!track || !track.dataset.fits) return;
      var r = track.getBoundingClientRect(), st = parseFloat(plates.style.getPropertyValue('--stick-top')) || 0;
      var dist = track.offsetHeight - plates.offsetHeight;
      var p = Math.max(0, Math.min(1, (st - r.top) / Math.max(1, dist)));
      var n = p < 1 / 3 ? 0 : p < 2 / 3 ? 1 : 2;
      if (n !== step) { step = n; setTop(n, true); }
    }
    function enable() {
      if (on) return; on = true;
      plates.classList.add('stacked', 'vc');
      track = document.createElement('div'); track.className = 'vc-track';
      plates.parentNode.insertBefore(track, plates); track.appendChild(plates);
      $$('.tab', plates).forEach(function (t, k) { t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', String(k === top)); });
      tabs(); size(); onScroll();
    }
    function disable() {
      if (!on) return; on = false;
      plates.classList.remove('stacked', 'vc', 'stick');
      if (track) { track.parentNode.insertBefore(plates, track); track.remove(); track = null; }
      $$('.tab', plates).forEach(function (t) { t.removeAttribute('role'); t.removeAttribute('aria-selected'); });
    }
    function apply() { mq.matches ? enable() : disable(); }
    apply();
    if (mq.addEventListener) mq.addEventListener('change', apply);
    addEventListener('resize', function () { if (on) { tabs(); size(); } });
    addEventListener('scroll', function () { if (on) requestAnimationFrame(onScroll); }, { passive: true });
    if (document.fonts) document.fonts.ready.then(function () { if (on) { tabs(); size(); } });
    return { isOn: function () { return on; }, topSvg: function () { return $('svg.dw', sheets[top]); } };
  })();

  /* ---------- 9 · scroll motion (one vocabulary: rise, type, draw, stick) ---------- */
  (function motion() {
    if (reduce || !('IntersectionObserver' in window)) {
      $$('[data-count]').forEach(function (t) { t.textContent = t.dataset.count; });
      return;
    }
    root.classList.add('mo');
    $$('[data-count]').forEach(function (t) { t.textContent = '0'; });
    // frame labels type themselves out; screen readers get the plain text
    $$('.frame:not(.hero) .ftag').forEach(function (l) {
      var txt = l.textContent; l.textContent = '';
      var sr = document.createElement('span'); sr.className = 'vh'; sr.textContent = txt; l.appendChild(sr);
      var vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true'); l.appendChild(vis);
      [].slice.call(txt).forEach(function (ch, i) { var s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; s.style.setProperty('--i', i); vis.appendChild(s); });
    });
    // headings rise from behind a mask
    $$('.frame:not(.hero) .fh').forEach(function (h) {
      var ln = document.createElement('span'); ln.className = 'ln'; var inner = document.createElement('span');
      while (h.firstChild) inner.appendChild(h.firstChild);
      ln.appendChild(inner); h.appendChild(ln);
    });
    $$('#pinb .pr').forEach(function (p, i) { p.style.setProperty('--k', i); });
    $$('#pinb .sc, #pinb .doodles path').forEach(function (p, i) { p.style.setProperty('--k', i % 5); });
    $$('#board4 .card').forEach(function (c, i) { c.style.setProperty('--k', i); });
    $$('#redlines li').forEach(function (c, i) { c.style.setProperty('--k', i); });
    $$('#map g[data-k]').forEach(function (g) { g.style.setProperty('--k', g.dataset.k); });
    $$('svg.dw .team').forEach(function (t) { t.style.setProperty('--k', t.dataset.k || 0); });
    $$('svg.dw [data-k]').forEach(function (t) { if (!t.classList.contains('team')) t.style.setProperty('--k', t.dataset.k); });

    var once = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target; t.classList.add('in'); once.unobserve(t);
        if (t.id === 'plates') { replay(Sheets && Sheets.isOn() ? Sheets.topSvg() : null); }
        if (t.matches('svg.dw')) count(t);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .01 });
    afterIntro(function () {
      $$('[data-reveal], .frame:not(.hero), .frame:not(.hero) .ftag, .frame:not(.hero) .fh, #pinb, #board4, #redlines, #map, #plates').forEach(function (n) { once.observe(n); });
      // on phones every sheet is listed, so each drawing plays as it arrives
      $$('#plates svg.dw').forEach(function (s) { if (!(Sheets && Sheets.isOn())) once.observe(s); });
    });
  })();

  /* ---------- 10 · the hero layers lean towards the pointer (critically damped) ---------- */
  (function lean() {
    var st = $('.stack'), hero = $('.hero'); if (!st || !hero || reduce || !fine) return;
    var k = 90, c = 2 * Math.sqrt(k), x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, raf = 0, last = 0;
    var frame = function (now) {
      var dt = Math.min(.032, (now - (last || now)) / 1000) || .016; last = now;
      vx += (-k * (x - tx) - c * vx) * dt; vy += (-k * (y - ty) - c * vy) * dt; x += vx * dt; y += vy * dt;
      st.style.setProperty('--tx', (y * -5).toFixed(2) + 'deg'); st.style.setProperty('--ty', (x * 7).toFixed(2) + 'deg');
      if (Math.abs(x - tx) + Math.abs(y - ty) + Math.abs(vx) + Math.abs(vy) > .001) raf = requestAnimationFrame(frame); else { raf = 0; last = 0; }
    };
    var kick = function () { if (!raf) raf = requestAnimationFrame(frame); };
    hero.addEventListener('pointermove', function (e) {
      var r = st.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (innerHeight / 2)));
      kick();
    });
    hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
  })();

  /* ---------- 11 · revision strip: where today sits ---------- */
  (function today() {
    var m = $('#revToday'); if (!m) return;
    try {
      var d = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      // the strip is evenly spaced, so today sits proportionally between the two revisions around it
      var t = Date.parse(d + 'T00:00:00Z');
      var stops = [['2026-11-26', 10], ['2026-11-27', 30], ['2026-12-04', 50], ['2026-12-05', 70], ['2026-12-11', 90]].map(function (x) { return [Date.parse(x[0] + 'T00:00:00Z'), x[1]]; });
      for (var i = 0; i < stops.length - 1; i++) {
        var a = stops[i], b = stops[i + 1];
        if (t > a[0] && t < b[0]) { m.style.left = (a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0])) + '%'; m.classList.add('on'); break; }
      }
    } catch (e) {}
  })();

  /* ---------- 12 · replay the drawing ---------- */
  (function replayIntro() {
    var b = $('#replay'), sl = $('#replaySl'); if (!b || reduce) return;
    b.hidden = false; if (sl) sl.hidden = false;
    b.addEventListener('click', function () {
      try { sessionStorage.removeItem('ss-intro'); } catch (e) {}
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      window.scrollTo(0, 0); location.reload();
    });
  })();
})();
