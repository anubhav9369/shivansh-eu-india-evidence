/* =====================================================================
   Intro · the sheet is set out before it is inked.
   1 grid and sheet edges   2 every block is boxed and labelled, in reading order
   3 spacing is measured    4 the type is constructed (metric lines, pen-drawn name)
   5 the name inks in, guides retract into the rulers, the drawing lifts away.
   Plays once per session. Any key, click or scroll skips it.
   ===================================================================== */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('intro')) return;
  window.__introRunning = true;
  try { sessionStorage.setItem('ss-intro', '1'); } catch (e) {}

  var RULE = 'cubic-bezier(.7,0,.2,1)', OUT = 'cubic-bezier(.2,.7,.2,1)', PEN = 'cubic-bezier(.5,0,.25,1)', IN = 'cubic-bezier(.55,0,.8,.2)';
  var BP, L, MODE, done = false, failsafe = 0;
  var timers = [];
  var sleep = function (ms) { return new Promise(function (res) { timers.push(setTimeout(res, ms)); }); };
  var anim = function (el, kf, d, o) { o = o || {}; return el.animate(kf, { duration: d, delay: o.delay || 0, easing: o.easing || OUT, fill: 'both' }); };
  var px = function (v) { return (Math.round(v * 10) / 10) + 'px'; };
  var el = function (tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; (parent || L).appendChild(e); return e; };
  var mk = function (cls, st, label) { var d = el('div', cls); Object.assign(d.style, st); if (label != null) { var b = document.createElement('b'); b.textContent = label; d.appendChild(b); } return d; };
  var rectOf = function (n) { return n.getBoundingClientRect(); };

  function fontOf(cs) { return cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; }
  var cv = document.createElement('canvas').getContext('2d');
  function metrics(node) {
    var cs = getComputedStyle(node); cv.font = fontOf(cs);
    return { cap: cv.measureText('H').actualBoundingBoxAscent, xh: cv.measureText('x').actualBoundingBoxAscent, desc: cv.measureText('gpy').actualBoundingBoxDescent, cs: cs };
  }
  function baselineOf(node) {
    var p = document.createElement('span');
    p.className = 'bl-probe';
    Object.assign(p.style, { display: 'inline-block', width: '0', height: '0', verticalAlign: 'baseline' });
    node.insertBefore(p, node.firstChild);
    var y = p.getBoundingClientRect().top; p.remove(); return y;
  }
  // a faithful copy of a block, placed exactly over it (no ids, no inline styles copied)
  function ghost(node) {
    var r = rectOf(node), cs = getComputedStyle(node), g = node.cloneNode(true);
    var all = [g].concat([].slice.call(g.querySelectorAll('*')));
    var src = [node].concat([].slice.call(node.querySelectorAll('*')));
    all.forEach(function (n, i) {
      n.removeAttribute('id'); n.removeAttribute('style'); n.removeAttribute('data-bp'); n.removeAttribute('data-open');
      if (n.tagName === 'A' || n.tagName === 'BUTTON') n.setAttribute('tabindex', '-1');
      if (i > 0 && src[i]) { var c = getComputedStyle(src[i]); Object.assign(n.style, { fontWeight: c.fontWeight, color: c.color, fontStyle: c.fontStyle }); }
    });
    g.classList.add('ghost');
    Object.assign(g.style, { position: 'absolute', left: px(r.left), top: px(r.top), width: px(r.width), height: px(r.height), margin: '0', boxSizing: 'border-box',
      font: fontOf(cs), lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing, color: cs.color, whiteSpace: cs.whiteSpace, visibility: 'visible' });
    L.appendChild(g); return g;
  }

  function build() {
    window.scrollTo(0, 0);
    root.classList.add('locked');
    BP = document.createElement('div'); BP.id = 'bp'; BP.setAttribute('aria-hidden', 'true');
    L = BP;
    var sheet = document.querySelector('.sheet'), sr = rectOf(sheet);
    var inset = parseFloat(getComputedStyle(root).getPropertyValue('--in')) || 64;
    el('div', 'grid', BP);
    var cols = [sr.left, sr.left + inset, sr.right - inset, sr.right - 1].map(function (x) { var c = el('div', 'col gv', BP); c.style.left = px(x); return c; });
    var tl = el('div', 'tl', BP); tl.textContent = 'Shivansh · evidence trail · v1'; tl.style.left = px(sr.left + inset);
    var tr = el('div', 'tl', BP); tr.textContent = 'Setting out · draft'; tr.style.right = px(innerWidth - sr.right + inset);
    tl.style.top = tr.style.top = '6px';
    var wd = el('div', 'wdim', BP); Object.assign(wd.style, { left: px(sr.left), width: px(sr.width), top: px(innerHeight - 92) });
    var wb = document.createElement('b'); wb.textContent = Math.round(sr.width); wd.appendChild(wb);
    L = el('div', 'layer', BP);
    var skip = el('button', 'skipb', BP); skip.type = 'button'; skip.textContent = 'Skip intro';
    skip.addEventListener('click', function (e) { e.stopPropagation(); finish(true); });
    MODE = el('div', 'mode', BP);
    var b1 = el('b', 'b', MODE); b1.textContent = 'blueprint';
    var sw = el('span', 'sw', MODE); el('i', '', sw);
    var b2 = el('b', 'l', MODE); b2.textContent = 'live';
    document.body.appendChild(BP);

    // 1 · the sheet is set out
    anim(BP.querySelector('.grid'), [{ opacity: 0 }, { opacity: 1 }], 420);
    cols.forEach(function (c, i) { anim(c, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], 620, { delay: 40 + i * 70, easing: RULE }); });
    [tl, tr].forEach(function (t, i) { anim(t, [{ opacity: 0 }, { opacity: 1 }], 360, { delay: 240 + i * 80 }); });
    anim(wd, [{ clipPath: 'inset(-8px 100% -8px 0)' }, { clipPath: 'inset(-8px 0% -8px 0)' }], 620, { delay: 200, easing: RULE });
    anim(skip, [{ opacity: 0 }, { opacity: 1 }], 300, { delay: 500 });
    anim(MODE, [{ opacity: 0 }, { opacity: 1 }], 360, { delay: 380 });
    return { sr: sr, inset: inset, cols: cols };
  }

  async function play() {
    var geo = build();
    try { await Promise.race([document.fonts.ready, sleep(1200)]); } catch (e) {}
    if (done) return;

    var nodes = [].slice.call(document.querySelectorAll('[data-bp]')).filter(function (n) { var r = rectOf(n); return r.height > 0 && r.top < innerHeight - 20; });
    var pieces = nodes.map(function (n) {
      var r = rectOf(n), k = n.dataset.bp;
      var p = mk('pc' + (k === 'media' ? ' media' : ''), { left: px(r.left), top: px(r.top), width: px(r.width), height: px(r.height) }, (n.dataset.l || '').toUpperCase());
      return { n: n, r: r, p: p, k: k };
    });
    // 2 · blocks are drawn in reading order
    pieces.forEach(function (q, i) {
      anim(q.p, [{ opacity: .4, clipPath: 'inset(-18px 100% -2px 0)' }, { opacity: 1, clipPath: 'inset(-18px -60px -2px 0)' }], 360, { delay: 320 + i * 62, easing: RULE });
    });
    // guides at block edges (deduplicated), drawn across the sheet
    var ys = [];
    pieces.forEach(function (q) { [q.r.top, q.r.bottom].forEach(function (y) { if (y < innerHeight - 10 && !ys.some(function (v) { return Math.abs(v - y) < 6; })) ys.push(y); }); });
    ys.sort(function (a, b) { return a - b; });
    var guides = ys.slice(0, 14).map(function (y, i) {
      var g = mk('gh', { top: px(y) });
      anim(g, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], 520, { delay: 520 + i * 36, easing: RULE });
      return g;
    });
    // 3 · spacing redlines: margins and vertical rhythm
    var byCls = function (c) { for (var i = 0; i < pieces.length; i++) if (pieces[i].n.classList.contains(c)) return pieces[i]; return null; };
    var nameQ = byCls('name');
    var dims = [];
    if (nameQ) {
      var y = nameQ.r.top - 26;
      var dl = mk('hd', { left: px(geo.sr.left), width: px(geo.inset), top: px(y) }, Math.round(geo.inset) + 'px');
      var dr = mk('hd', { left: px(geo.sr.right - geo.inset), width: px(geo.inset), top: px(y) }, Math.round(geo.inset) + 'px');
      [dl, dr].forEach(function (d, i) { dims.push(d); anim(d, [{ opacity: 0, clipPath: 'inset(-20px 100% 0 0)' }, { opacity: 1, clipPath: 'inset(-20px -20px 0 0)' }], 420, { delay: 1100 + i * 90, easing: RULE }); });
    }
    var rolePs = pieces.filter(function (q) { return 'ruled' in q.n.dataset; });
    var pairs = [[byCls('tag'), rolePs[0]], [rolePs[rolePs.length - 1], byCls('ctas')], [byCls('ctas'), byCls('legend')]];
    pairs.forEach(function (pr, i) {
      var a = pr[0], b = pr[1]; if (!a || !b) return;
      var top = a.r.bottom, gap = b.r.top - top; if (gap < 6) return;
      var v = mk('vd', { left: px(a.r.left + Math.min(a.r.width, 520) * .7 + i * 18), top: px(top), height: px(gap) }, Math.round(gap) + 'px');
      dims.push(v);
      anim(v, [{ opacity: 0, clipPath: 'inset(0 -80px 100% -4px)' }, { opacity: 1, clipPath: 'inset(0 -80px 0 -4px)' }], 320, { delay: 1300 + i * 110, easing: RULE });
    });
    await sleep(2000); if (done) return;

    // 4 · typography takes over
    var marks = [], ghosts = [], nameSvg = null, nameInk = null;
    pieces.forEach(function (q, i) {
      var n = q.n;
      if (q.k === 'media') { anim(q.p, [{ opacity: 1 }, { opacity: .55 }], 300, { delay: i * 40 }); return; }
      anim(q.p, [{ opacity: 1 }, { opacity: .18 }], 280, { delay: 60 + i * 40 });
      if (n === (nameQ && nameQ.n)) return;
      if ('ruled' in n.dataset) { paraLines(q, 200 + rolePs.indexOf(q) * 200); return; }
      var g = ghost(n); ghosts.push(g);
      if ('type' in n.dataset) {
        var base = baselineOf(n), w = Math.min(q.r.width, textWidth(n));
        var ln = mk('ml base', { left: px(q.r.left - 6), top: px(base), width: px(w + 12) }); marks.push(ln);
        anim(ln, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 320, { delay: 120 + i * 50, easing: RULE });
        anim(g, [{ clipPath: 'inset(-6px 100% -6px 0)' }, { clipPath: 'inset(-6px 0% -6px 0)' }], 520, { delay: 260 + i * 50, easing: PEN });
      } else {
        anim(g, [{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0% 0 0)' }], 640, { delay: 200 + i * 50, easing: PEN });
      }
    });
    function textWidth(n) { var rg = document.createRange(); rg.selectNodeContents(n); return rg.getBoundingClientRect().width; }
    function paraLines(q, t0) {
      var n = q.n, m = metrics(n), lh = parseFloat(m.cs.lineHeight) || 28;
      var rg = document.createRange(); rg.selectNodeContents(n);
      var lines = [];
      [].slice.call(rg.getClientRects()).forEach(function (r) {
        if (r.width < 1) return;
        var ln = null; for (var i = 0; i < lines.length; i++) if (Math.abs(lines[i].t - r.top) < lh * .5) { ln = lines[i]; break; }
        if (ln) { ln.l = Math.min(ln.l, r.left); ln.r = Math.max(ln.r, r.right); ln.b = Math.max(ln.b, r.bottom); }
        else lines.push({ t: r.top, b: r.bottom, l: r.left, r: r.right });
      });
      lines.sort(function (a, b) { return a.t - b.t; });
      var base0 = baselineOf(n), off = base0 - (lines[0] ? lines[0].t : 0);
      lines.forEach(function (ln, li) {
        var d = t0 + li * 130, base = ln.t + off;
        [['ml', base - m.xh], ['ml base', base], ['ml', base + m.desc]].forEach(function (g, j) {
          var l = mk(g[0], { left: px(ln.l - 6), top: px(g[1]), width: px(ln.r - ln.l + 12) }); marks.push(l);
          anim(l, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 420, { delay: d + j * 50, easing: RULE });
        });
        var c = ghost(n); ghosts.push(c);
        var T = Math.max(0, ln.t - q.r.top - 3), B = Math.max(0, q.r.bottom - ln.b - 3), Lf = Math.max(0, ln.l - q.r.left - 2), W = q.r.width;
        anim(c, [{ clipPath: 'inset(' + T + 'px ' + (W - Lf) + 'px ' + B + 'px ' + Lf + 'px)' }, { clipPath: 'inset(' + T + 'px ' + Math.max(0, q.r.right - ln.r - 3) + 'px ' + B + 'px ' + Lf + 'px)' }],
          380 + Math.round((ln.r - ln.l) * 1.1), { delay: d + 260, easing: PEN });
      });
      var lab = mk('mt', { left: px(q.r.right + 18), top: px(base0 - 7) });
      lab.textContent = 'x-height ' + Math.round(m.xh) + ' · desc ' + Math.round(m.desc) + ' · ' + Math.round(parseFloat(m.cs.fontSize)) + '/' + Math.round(lh);
      marks.push(lab); anim(lab, [{ opacity: 0 }, { opacity: 1 }], 240, { delay: t0 + 300 });
    }

    // the name: metric lines → side bearings → pen-drawn outlines
    if (nameQ) {
      var n = nameQ.n, m = metrics(n), base = baselineOf(n), cs = m.cs;
      var x0 = nameQ.r.left - 14, w = Math.min(innerWidth - x0 - 40, textWidth(n) + 220);
      [['cap', base - m.cap, 'cap ' + Math.round(m.cap)], ['x', base - m.xh, 'x-height ' + Math.round(m.xh)], ['base', base, 'baseline'], ['desc', base + m.desc, 'descender ' + Math.round(m.desc)]].forEach(function (g, j) {
        var l = mk('ml' + (g[0] === 'base' ? ' base' : ''), { left: px(x0), top: px(g[1]), width: px(w) }); marks.push(l);
        anim(l, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 520, { delay: j * 70, easing: RULE });
        var t = mk('mt', { left: px(x0 + w + 8), top: px(g[1] - 6) }); t.textContent = g[2]; marks.push(t);
        anim(t, [{ opacity: 0 }, { opacity: 1 }], 240, { delay: 260 + j * 70 });
      });
      var NS = 'http://www.w3.org/2000/svg';
      nameSvg = document.createElementNS(NS, 'svg'); nameSvg.setAttribute('class', 'glyphs');
      nameSvg.setAttribute('width', String(innerWidth)); nameSvg.setAttribute('height', String(innerHeight));
      L.appendChild(nameSvg);
      var walker = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), tn, k = 0;
      while ((tn = walker.nextNode())) {
        for (var i = 0; i < tn.textContent.length; i++) {
          var ch = tn.textContent[i]; if (!ch.trim()) continue;
          var rg = document.createRange(); rg.setStart(tn, i); rg.setEnd(tn, i + 1);
          var cr = rg.getBoundingClientRect();
          var tick = mk('tick', { left: px(cr.left), top: px(base - m.cap - 8), height: px(m.cap + m.desc + 16) }); marks.push(tick);
          anim(tick, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], 260, { delay: 380 + k * 40, easing: RULE });
          var t = document.createElementNS(NS, 'text'); t.textContent = ch;
          t.setAttribute('x', String(cr.left)); t.setAttribute('y', String(base));
          Object.assign(t.style, { font: fontOf(cs), letterSpacing: '0', strokeDasharray: '320', strokeDashoffset: '320' });
          nameSvg.appendChild(t);
          anim(t, [{ strokeDashoffset: 320 }, { strokeDashoffset: 0 }], 900, { delay: 560 + k * 70, easing: PEN });
          k++;
        }
      }
      // the ink copy that will flood in left to right
      nameInk = ghost(n); nameInk.style.clipPath = 'inset(-8px 100% -8px 0)';
    }
    await sleep(2050); if (done) return;

    // 5 · hand-off
    MODE.classList.add('on');
    if (nameInk) await anim(nameInk, [{ clipPath: 'inset(-8px 100% -8px 0)' }, { clipPath: 'inset(-8px 0% -8px 0)' }], 700, { easing: 'cubic-bezier(.65,0,.35,1)' }).finished.catch(function () {});
    if (done) return;
    if (nameSvg) anim(nameSvg, [{ opacity: 1 }, { opacity: 0 }], 200);
    // guides slide home into the rulers; everything else fades
    guides.forEach(function (g, i) { var top = parseFloat(g.style.top) || 0; anim(g, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(' + (9 - top) + 'px)', opacity: 0 }], 560, { delay: i * 22, easing: IN }); });
    geo.cols.forEach(function (c, i) { var left = parseFloat(c.style.left) || 0; anim(c, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(' + (9 - left) + 'px)', opacity: 0 }], 600, { delay: 120 + i * 50, easing: IN }); });
    marks.concat(dims, pieces.map(function (q) { return q.p; })).forEach(function (e) { anim(e, [{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], 380, { easing: IN }); });
    BP.querySelectorAll('.tl,.wdim,.grid').forEach(function (e) { anim(e, [{ opacity: 1 }, { opacity: 0 }], 420); });
    await sleep(480); if (done) return;
    // the real page is now under the drawing; lift the drawing away
    root.classList.remove('intro');
    BP.style.background = 'transparent';
    await anim(BP, [{ opacity: 1 }, { opacity: 0 }], 420, { easing: OUT }).finished.catch(function () {});
    finish(false);
  }

  function finish(skipped) {
    if (done) return; done = true;
    clearTimeout(failsafe); timers.forEach(clearTimeout);
    var end = function () {
      if (BP) BP.remove();
      root.classList.remove('intro', 'locked');
      window.__introRunning = false;
      removeListeners();
      document.dispatchEvent(new CustomEvent('intro:done'));
    };
    if (skipped && BP) {
      root.classList.remove('intro');
      BP.style.background = 'transparent';
      BP.getAnimations({ subtree: true }).forEach(function (a) { try { a.pause(); } catch (e) {} });
      anim(BP, [{ opacity: 1 }, { opacity: 0 }], 220).finished.then(end, end);
    } else end();
  }

  var onKey = function (e) { if (e.key === 'Tab' || e.key === 'Shift') return; finish(true); };
  var onSkip = function () { finish(true); };
  function removeListeners() {
    removeEventListener('keydown', onKey); removeEventListener('wheel', onSkip); removeEventListener('touchmove', onSkip);
    if (BP) BP.removeEventListener('pointerdown', onSkip);
  }
  addEventListener('keydown', onKey);
  addEventListener('wheel', onSkip, { passive: true });
  addEventListener('touchmove', onSkip, { passive: true });

  var go = function () {
    failsafe = setTimeout(function () { finish(true); }, 9000);
    play().catch(function () { finish(true); });
    BP && BP.addEventListener('pointerdown', onSkip);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
