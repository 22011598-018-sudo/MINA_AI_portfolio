/* Portfolio page: data (defaults + saved from /api/portfolio), rendering, interactions, and the admin editor. */
(function () {
  'use strict';
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var safeUrl = function (u) { return /^(https?:\/\/|mailto:|tel:|img\/|contact\.html|#)/i.test(u || '') ? u : ''; };

  /* ================= DEFAULT CONTENT (editable from the admin editor) ================= */
  var TD = 'img/portfolio/tradesdash-';
  var DEFAULTS = window.PF_DATA;
  var TECHCOL = { react: '#61dafb', javascript: '#f7df1e', 'node.js': '#8cc84b', node: '#8cc84b', mongodb: '#47a248', 'git & github': '#f1f1f1', github: '#f1f1f1', git: '#f05133', vercel: '#ffffff', 'rest apis': '#d6f36b', 'html & css': '#ff7a45', 'google meet': '#34a853' };
  var techCol = function (n) { return TECHCOL[(n || '').toLowerCase()] || '#d6f36b'; };
  var mono = function (n) { var w = (n || '?').replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean); return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2)); };

  var D = clone(DEFAULTS), TOKEN = null;
  function merge(saved) { if (!saved) return; var o = clone(DEFAULTS); Object.keys(saved).forEach(function (k) { if (saved[k] != null && typeof saved[k] === 'object') o[k] = Array.isArray(saved[k]) ? saved[k] : Object.assign({}, o[k], saved[k]); }); D = o; }
  function loadData() { return Promise.resolve(); }
  function loadDataOld() {
    var ctl = ('AbortController' in window) ? new AbortController() : null, to = setTimeout(function () { ctl && ctl.abort(); }, 4000);
    return fetch('/api/portfolio?t=' + Date.now(), ctl ? { signal: ctl.signal } : {}).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.data) merge(j.data); }).catch(function () { }).then(function () { clearTimeout(to); });
  }

  /* ================= RENDER ================= */
  function avatar(src, name) { var a = h('div', { class: 'av' }); if (src) a.appendChild(h('img', { src: src, alt: name || '', loading: 'lazy' })); else a.textContent = (name || '?').trim()[0] || '?'; return a; }
  function renderHero() {
    var p = D.profile, nm = (p.name || '').split(' '), last = nm.pop(), first = nm.join(' ');
    var el = $('#hero-copy'); el.textContent = '';
    el.appendChild(h('div', { class: 'pf-badge' }, [h('b'), p.company]));
    var h1 = h('h1'); if (first) h1.appendChild(document.createTextNode(first + ' ')); h1.appendChild(h('em', { text: last || '' })); el.appendChild(h1);
    el.appendChild(h('div', { class: 'pf-role', text: p.role || '' }));
    el.appendChild(h('p', { text: p.headline || '' }));
    el.appendChild(h('div', { class: 'row' }, [h('a', { class: 'pf-btn pri', href: '#projects', text: 'View projects' }), h('a', { class: 'pf-btn', href: '#contact', text: 'Get in touch' })]));
  }
  function renderAbout() { var b = $('#about-bio'); b.textContent = ''; if (D.profile.bio) D.profile.bio.split(/\n\n/).forEach(function (t) { b.appendChild(h('p', { text: t })); }); }
  function renderProgram() {
    var g = D.program, p = D.profile, root = $('#program-mount'); root.textContent = '';
    var stats = h('div', { class: 'pg-stats' }); (g.stats || []).forEach(function (s) { stats.appendChild(h('div', { class: 'pg-stat' }, [h('b', { text: s.value }), h('span', { text: s.label })])); });
    var main = h('div', { class: 'pg-main', 'data-reveal': '' }, [h('small', { text: g.duration || '' }), h('h3', { text: g.title || '' }), h('div', { class: 'pg-inst', text: g.institution || '' }), h('p', { text: g.summary || '' }), stats]);
    var people = h('div', { class: 'pg-people' }, [
      h('div', { class: 'person', 'data-reveal': '' }, [avatar(p.photo, p.name), h('div', null, [h('h4', { text: p.name }), h('small', { text: p.role + (p.company ? ' · ' + p.company : '') }), h('p', { text: p.programRole })])])
    ]);
    root.appendChild(h('div', { class: 'pg-wrap' }, [main, people]));
  }
  function artBlock(title) {
    var a = h('div', { class: 'pj-art' }, [h('i', { style: 'width:70%;aspect-ratio:1' }), h('i', { style: 'width:46%;aspect-ratio:1' }), h('i', { style: 'width:24%;aspect-ratio:1' }), h('b', { text: mono(title).toUpperCase() })]); return a;
  }
  var CAT = 'All';
  function renderProjects() {
    var g = $('#project-grid'); g.textContent = '';
    D.projects.forEach(function (p, i) {
      if (CAT !== 'All' && p.cat !== CAT) return;
      var cover = h('div', { class: 'pj-cover' });
      if (p.images && p.images[0]) { var ci = h('img', { src: p.images[0].src, alt: p.title + (p.images[0].ill ? ' illustrative preview' : ' screenshot'), loading: 'lazy' }); ci.addEventListener('load', function () { if (ci.naturalHeight > ci.naturalWidth) { ci.classList.add('portrait'); cover.classList.add('phone'); } }); cover.appendChild(ci); if (p.images[0].ill) cover.appendChild(h('span', { class: 'ill-badge', text: 'Illustrative preview' })); else cover.appendChild(h('span', { class: 'ill-badge real', text: p.images.length + (p.images.length > 1 ? ' screenshots' : ' screenshot') })); } else cover.appendChild(artBlock(p.title));
      var chips = h('div', { class: 'pj-chips' }); (p.stack || []).slice(0, 5).forEach(function (s) { chips.appendChild(h('em', { text: s })); });
      var card = h('button', { class: 'pj-card', type: 'button', 'data-reveal': '', 'aria-label': 'Open project ' + p.title }, [cover, h('div', { class: 'pj-body' }, [h('div', { class: 'pj-meta' }, [h('span', { text: p.year || '' }), h('span', { text: 'Project ' + String(i + 1).padStart(2, '0') })]), h('h3', { text: p.title }), h('p', { text: p.tagline }), chips, h('span', { class: 'pj-open', text: 'View showcase' })])]);
      card.addEventListener('click', function () { openProject(i, card); }); g.appendChild(card);
      if (FINE && !RM) { card.addEventListener('pointermove', function (e) { var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; card.style.transform = 'perspective(900px) rotateY(' + (x * 9).toFixed(2) + 'deg) rotateX(' + (-y * 9).toFixed(2) + 'deg) translateY(-8px)'; card.style.setProperty('--gx', (x + .5) * 100 + '%'); card.style.setProperty('--gy', (y + .5) * 100 + '%'); }); card.addEventListener('pointerleave', function () { card.style.transform = ''; }); }
    });
  }
  function renderTimeline() {
    var t = $('#timeline'); $$('.tl-i', t).forEach(function (n) { n.remove(); });
    D.timeline.forEach(function (x, i) { t.appendChild(h('div', { class: 'tl-i', 'data-reveal': '' }, [h('span', { class: 'tl-n', text: String(i + 1).padStart(2, '0') }), h('small', { text: x.tag }), h('h3', { text: x.title }), h('p', { text: x.text })])); });
  }
  function renderVoices() {
    var r = $('#voices-mount'); r.textContent = '';
    if (!D.testimonials.length) { r.appendChild(h('div', { class: 'vo-empty', 'data-reveal': '' }, [h('b', { text: 'Coming soon. ' }), 'The interns are putting their experience of the programme into words. Their feedback will appear here.'])); return; }
    var g = h('div', { class: 'vo-grid' }); D.testimonials.forEach(function (v) { var kids = [];
      if (v.text) kids.push(h('p', { text: '“' + v.text + '”' }));
      if (v.shot) { var sb = h('button', { class: 'vo-shot', type: 'button', 'aria-label': 'View original message from ' + v.name }, [h('img', { src: v.shot, alt: 'Original feedback message from ' + v.name, loading: 'lazy' }), h('span', { text: 'Original message · tap to enlarge' })]); sb.addEventListener('click', function () { lightbox(v.shot, 'Original feedback from ' + v.name); }); kids.push(sb); }
      kids.push(h('footer', null, [avatar(v.photo, v.name), h('div', null, [h('b', { text: v.name }), h('span', { text: v.role })])]));
      g.appendChild(h('div', { class: 'vo', 'data-reveal': '' }, kids)); }); r.appendChild(g);
  }
  function lightbox(src, alt) {
    var ov = h('div', { class: 'pj-ov show', role: 'dialog', 'aria-modal': 'true', style: 'display:grid;place-items:center;padding:20px' }), x = h('button', { class: 'pj-x', type: 'button', 'aria-label': 'Close', text: '✕' });
    ov.appendChild(h('img', { src: src, alt: alt, style: 'max-width:min(900px,94vw);max-height:84vh;border-radius:16px;background:#fff;box-shadow:0 30px 90px rgba(0,0,0,.6)' })); ov.appendChild(x);
    function close() { document.removeEventListener('keydown', key); ov.remove(); document.body.classList.remove('pj-lock'); }
    function key(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', key); x.addEventListener('click', close); ov.addEventListener('click', function (e) { if (e.target !== ov.querySelector('img')) close(); });
    document.body.appendChild(ov); document.body.classList.add('pj-lock'); x.focus();
  }
  function renderContact() {
    var c = D.contact, r = $('#contact-links'); r.textContent = '';
    r.appendChild(h('a', { class: 'pf-btn pri', href: 'mailto:manahilaamir2012@gmail.com', 'data-mag': '', text: 'Email me' }));
    if (false) r.appendChild(h('a', { class: 'pf-btn', href: 'mailto:' + c.email, 'data-mag': '', text: c.email }));
    [['LinkedIn', c.linkedin], ['GitHub', c.github], ['WhatsApp', c.whatsapp]].forEach(function (x) { if (safeUrl(x[1])) r.appendChild(h('a', { class: 'pf-btn', href: x[1], target: '_blank', rel: 'noopener', 'data-mag': '', text: x[0] })); });
  }
  /* 3D tech cube */
  var cube = { rx: -22, ry: 30, vx: 0, vy: .22, drag: false, to: null };
  function renderTech() {
    var c = $('#cube'), list = $('#tech-list'); c.textContent = ''; list.textContent = '';
    var faces = D.tech.slice(0, 6), tr = ['rotateY(0deg)', 'rotateY(90deg)', 'rotateY(180deg)', 'rotateY(-90deg)', 'rotateX(90deg)', 'rotateX(-90deg)'];
    faces.forEach(function (t, i) { var f = h('div', { class: 'cf' }, [h('span', { class: 'ti', style: '--c:' + techCol(t.name), text: mono(t.name) }), h('b', { text: t.name }), h('small', { text: t.note })]); f.style.transform = tr[i] + ' translateZ(calc(var(--s)/2))'; c.appendChild(f); });
    $$('.tech-note').forEach(function (n) { n.remove(); }); var note = h('div', { class: 'tech-note' }); list.parentNode.appendChild(note);
    D.tech.forEach(function (t, i) {
      var b = h('button', { type: 'button' }, [h('span', { class: 'ti', style: '--c:' + techCol(t.name), text: mono(t.name) }), t.name]);
      b.addEventListener('click', function () { $$('button', list).forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); note.textContent = ''; note.appendChild(h('b', { text: t.name + ': ' })); note.appendChild(document.createTextNode(t.note || '')); if (i < 6) faceTo(i); });
      list.appendChild(b);
    });
  }
  var FACE = [[0, 0], [0, -90], [0, -180], [0, 90], [-90, 0], [90, 0]];
  function faceTo(i) { cube.tx = FACE[i][0]; cube.ty = FACE[i][1]; cube.go = true; }
  function initCube() {
    var st = $('#cube-stage'), c = $('#cube'), vis = false, lx, ly;
    function paint() { c.style.transform = 'rotateX(' + cube.rx + 'deg) rotateY(' + cube.ry + 'deg)'; }
    function norm(a, t) { var d = ((t - a) % 360 + 540) % 360 - 180; return a + d; }
    function tick() {
      if (!vis) return requestAnimationFrame(tick);
      if (cube.go && !cube.drag) { cube.rx += (norm(cube.rx, cube.tx) - cube.rx) * .09; cube.ry += (norm(cube.ry, cube.ty) - cube.ry) * .09; if (Math.abs(norm(cube.rx, cube.tx) - cube.rx) + Math.abs(norm(cube.ry, cube.ty) - cube.ry) < .3) { cube.go = false; cube.rest = performance.now(); } }
      else if (!cube.drag) { if (!cube.rest || performance.now() - cube.rest > 2500) { cube.ry += cube.vy; cube.rx += (-22 - cube.rx) * .01; } }
      else { cube.rx += cube.vx; cube.ry += cube.vy; cube.vx = cube.vy = 0; }
      paint(); requestAnimationFrame(tick);
    }
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(st);
    st.addEventListener('pointerdown', function (e) { cube.drag = true; cube.go = false; lx = e.clientX; ly = e.clientY; st.setPointerCapture(e.pointerId); });
    st.addEventListener('pointermove', function (e) { if (!cube.drag) return; cube.vy = (e.clientX - lx) * .45; cube.vx = -(e.clientY - ly) * .45; lx = e.clientX; ly = e.clientY; });
    var up = function () { cube.drag = false; cube.vy = .22; cube.rest = performance.now(); }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    paint(); if (!RM) requestAnimationFrame(tick);
  }

  /* ================= PROJECT SHOWCASE (expand / FLIP + image distortion) ================= */
  var filt = null;
  function ensureFilter() {
    if (filt) return filt;
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('width', 0); s.setAttribute('height', 0); s.style.position = 'absolute'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<filter id="pj-distort" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.008 0.03" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
    document.body.appendChild(s); filt = s.querySelector('feDisplacementMap'); return filt;
  }
  function reveal(img) {
    if (RM) { img.style.clipPath = 'none'; return; }
    var f = ensureFilter(), t0 = performance.now(), dur = 1000;
    img.classList.remove('rev'); void img.offsetWidth; img.style.clipPath = ''; img.classList.add('rev'); img.style.filter = 'url(#pj-distort)';
    (function step(t) { var k = Math.min(1, (t - t0) / dur), sc = (1 - k) * (1 - k) * 90; f.setAttribute('scale', sc.toFixed(1)); if (k < 1) requestAnimationFrame(step); else { img.style.filter = ''; f.setAttribute('scale', 0); } })(t0);
  }
  var openState = null;
  function openProject(i, card) {
    if (openState) return; var p = D.projects[i], r = card.getBoundingClientRect();
    var ov = h('div', { class: 'pj-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': p.title }), panel = h('div', { class: 'pj-panel' });
    var final = innerWidth < 700 ? { left: '10px', top: '10px', width: (innerWidth - 20) + 'px', height: (innerHeight - 20) + 'px' } : { left: '4vw', top: '4vh', width: '92vw', height: '92vh' };
    Object.assign(panel.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '28px' });
    var stage = h('div', { class: 'pj-stage' }), cap = h('div', { class: 'pj-cap' }), thumbs = h('div', { class: 'pj-thumbs' }), main = null;
    var media = h('div', { class: 'pj-media' });
    if (p.images && p.images.length) {
      main = h('img', { alt: '' }); stage.appendChild(main);
      var show = function (k, first) { main.src = p.images[k].src; main.alt = p.images[k].caption || p.title; cap.textContent = (p.images[k].ill ? 'Illustrative preview, not a real screenshot. ' : '') + (p.images[k].caption || ''); $$('button', thumbs).forEach(function (b, j) { b.classList.toggle('on', j === k); }); if (main.complete && !first) reveal(main); else main.onload = function () { reveal(main); }; };
      p.images.forEach(function (im, k) { var b = h('button', { type: 'button', 'aria-label': 'Screenshot ' + (k + 1) }, [h('img', { src: im.src, alt: '' })]); b.addEventListener('click', function () { show(k); }); thumbs.appendChild(b); });
      media.appendChild(stage); media.appendChild(cap); if (p.images.length > 1) media.appendChild(thumbs);
      openState = { show: show };
    } else { stage.appendChild(artBlock(p.title)); media.appendChild(stage); openState = {}; }
    var info = h('div', { class: 'pj-info' }, [h('div', { class: 'pj-meta' }, [h('span', { text: p.year || '' })]), h('h3', { text: p.title }), h('div', { class: 'ptg', text: p.tagline }), h('div', { class: 'role', text: p.role }), h('div', { class: 'pj-chips', style: 'margin:0 0 12px' }, [h('em', { text: 'Category: ' + (p.cat || 'Project') })]), h('p', { class: 'd', text: p.description })]);
    if (p.stack && p.stack.length) { var ch = h('div', { class: 'pj-chips' }); p.stack.forEach(function (s) { ch.appendChild(h('em', { text: s })); }); info.appendChild(h('h5', { text: 'Technology stack' })); info.appendChild(ch); }
    var ls = h('div', { class: 'pj-links' }); (p.links || []).forEach(function (l) { if (safeUrl(l.url)) ls.appendChild(h('a', { class: 'pf-btn pri', href: l.url, target: '_blank', rel: 'noopener', text: l.label || 'Open' })); }); if (ls.children.length) info.appendChild(ls);
    var inner = h('div', { class: 'pj-in' }, [media, info]), x = h('button', { class: 'pj-x', type: 'button', 'aria-label': 'Close project', text: '✕' });
    panel.appendChild(inner); panel.appendChild(x); ov.appendChild(panel); document.body.appendChild(ov); document.body.classList.add('pj-lock'); card.style.visibility = 'hidden';
    var dur = RM ? 1 : 700, ease = 'cubic-bezier(.77,0,.18,1)';
    requestAnimationFrame(function () {
      ov.classList.add('show');
      var a = panel.animate([{ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '28px' }, Object.assign({ borderRadius: '22px' }, final)], { duration: dur, easing: ease, fill: 'forwards' });
      a.onfinish = function () { Object.assign(panel.style, final, { borderRadius: '22px' }); a.cancel(); inner.classList.add('show'); if (main) { openState.show(0, true); } x.focus(); };
    });
    function close() {
      document.removeEventListener('keydown', key); inner.classList.remove('show'); ov.classList.remove('show');
      var nr = card.getBoundingClientRect(), cs = getComputedStyle(panel);
      var a = panel.animate([{ left: cs.left, top: cs.top, width: cs.width, height: cs.height }, { left: nr.left + 'px', top: nr.top + 'px', width: nr.width + 'px', height: nr.height + 'px', borderRadius: '28px' }], { duration: RM ? 1 : 560, easing: ease, fill: 'forwards' });
      a.onfinish = function () { ov.remove(); card.style.visibility = ''; document.body.classList.remove('pj-lock'); openState = null; card.focus({ preventScroll: true }); };
    }
    function key(e) { if (e.key === 'Escape') close(); else if (e.key === 'Tab') { var f = $$('button,a[href]', ov); if (!f.length) return; var fi = f[0], la = f[f.length - 1]; if (e.shiftKey && document.activeElement === fi) { e.preventDefault(); la.focus(); } else if (!e.shiftKey && document.activeElement === la) { e.preventDefault(); fi.focus(); } } }
    document.addEventListener('keydown', key); x.addEventListener('click', close); ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
  }

  /* ================= INTERACTIONS ================= */
  function reveals() {
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('pf-in'); io.unobserve(e.target); } }); }, { threshold: .15, rootMargin: '0px 0px -6% 0px' });
    $$('[data-reveal]').forEach(function (n, i) { n.style.transitionDelay = (i % 4) * 90 + 'ms'; io.observe(n); });
  }
  function timelineProgress() {
    var tl = $('#timeline'), line = $('.tl-line b', tl), tick = 0;
    function upd() { tick = 0; var r = tl.getBoundingClientRect(), p = Math.max(0, Math.min(1, (innerHeight * .6 - r.top) / r.height)); line.style.setProperty('--p', p.toFixed(3)); line.parentNode.style.setProperty('--p', p.toFixed(3)); }
    addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(upd); }, { passive: true }); addEventListener('resize', upd); upd();
  }
  function cursor() {
    if (!FINE || RM) return;
    var cur = $('.pf-cur'), tr = $('.pf-trail'), dots = [], N = 8, pos = { x: innerWidth / 2, y: innerHeight / 2 }, tgt = { x: pos.x, y: pos.y }, seen = false;
    for (var i = 0; i < N; i++) { var d = h('b'); var s = 26 - i * 2.4; d.style.cssText = 'width:' + s + 'px;height:' + s + 'px;margin:' + (-s / 2) + 'px 0 0 ' + (-s / 2) + 'px;opacity:' + (1 - i / N); tr.appendChild(d); dots.push({ e: d, x: pos.x, y: pos.y }); }
    document.body.classList.add('pf-cursor');
    var mags = $$('[data-mag]');
    addEventListener('pointermove', function (e) {
      tgt.x = e.clientX; tgt.y = e.clientY; seen = true;
      var hot = e.target.closest && e.target.closest('a,button,.pj-card,.cube-stage'); cur.classList.toggle('big', !!hot);
      mags.forEach(function (m) { var r = m.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy), R = Math.max(r.width, r.height) * .9; if (d < R) { m.style.transform = 'translate(' + dx * .3 + 'px,' + dy * .3 + 'px)'; m.style.transition = 'transform .15s'; } else if (m.style.transform) { m.style.transform = ''; m.style.transition = 'transform .5s cubic-bezier(.2,.9,.2,1.4)'; } });
    }, { passive: true });
    (function loop() {
      pos.x += (tgt.x - pos.x) * .22; pos.y += (tgt.y - pos.y) * .22; cur.style.transform = 'translate3d(' + pos.x + 'px,' + pos.y + 'px,0)';
      var px = pos.x, py = pos.y; dots.forEach(function (d) { d.x += (px - d.x) * .35; d.y += (py - d.y) * .35; d.e.style.transform = 'translate3d(' + d.x + 'px,' + d.y + 'px,0)'; px = d.x; py = d.y; });
      requestAnimationFrame(loop);
    })();
  }
  function heroCards() {
    var hero = $('.pf-hero'); if (RM || !FINE) return; var cards = $$('.gcard');
    hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5; cards.forEach(function (c) { var d = parseFloat(c.dataset.d) || 1; c.style.setProperty('--x', (nx * -34 * d).toFixed(1) + 'px'); c.style.setProperty('--y', (ny * -26 * d).toFixed(1) + 'px'); c.style.setProperty('--ry', (nx * 16 * d).toFixed(1) + 'deg'); c.style.setProperty('--rx', (ny * -12 * d).toFixed(1) + 'deg'); }); });
    hero.addEventListener('pointerleave', function () { cards.forEach(function (c) { ['--x', '--y', '--rx', '--ry'].forEach(function (k) { c.style.removeProperty(k); }); }); });
  }
  function effects() {
    if (!window.PFX) return;
    PFX.hero($('#pf-sphere')); PFX.network($('#pf-net'), $('#pf-expertise') || $('.pf-expertise')); PFX.orb($('#pf-orb'));
    var steps = $$('#code-steps li');
    PFX.code($('#pf-code'), $('.pf-about'), function (s) { steps.forEach(function (li, i) { li.classList.toggle('on', i === s); }); });
  }

  /* ================= ADMIN EDITOR ================= */
  function toast(msg, bad) { var t = h('div', { class: 'pe-toast' + (bad ? ' bad' : ''), text: msg }); document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2800); }
  function resizeImage(file, max, cb) {
    var rd = new FileReader(); rd.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); var q = .85, u = c.toDataURL('image/jpeg', q); while (u.length > 420000 && q > .4) { q -= .1; u = c.toDataURL('image/jpeg', q); } cb(u.length <= 440000 ? u : null); }; im.onerror = function () { cb(null); }; im.src = rd.result; }; rd.readAsDataURL(file);
  }
  function startEditor() {
    var W = clone(D), tab = 'profile', pane;
    var drawer = h('div', { class: 'pe', role: 'dialog', 'aria-label': 'Portfolio editor' }), body = h('div', { class: 'pe-body' }), tabs = h('div', { class: 'pe-tabs' });
    var TABS = [['profile', 'Profile'], ['program', 'Internship'], ['projects', 'Projects'], ['timeline', 'Journey'], ['tech', 'Technologies'], ['testimonials', 'Student voices'], ['contact', 'Contact']];
    function field(label, obj, key, o) {
      o = o || {}; var inp = o.area ? h('textarea') : h('input', { type: 'text' }); inp.value = obj[key] || ''; inp.addEventListener('input', function () { obj[key] = inp.value; });
      return h('div', null, [h('label', { text: label }), inp]);
    }
    function photo(label, obj, key, max) {
      var im = h('img', { src: obj[key] || '', alt: '' }); if (!obj[key]) im.style.visibility = 'hidden';
      var f = h('input', { type: 'file', accept: 'image/*' }); f.addEventListener('change', function () { if (!f.files[0]) return; resizeImage(f.files[0], max || 700, function (u) { if (!u) return toast('Image too large or unreadable', true); obj[key] = u; im.src = u; im.style.visibility = 'visible'; }); });
      var rm = h('button', { class: 'pe-mini del', type: 'button', text: 'Remove', onclick: function () { obj[key] = ''; im.style.visibility = 'hidden'; } });
      return h('div', null, [h('label', { text: label }), h('div', { class: 'pe-img' }, [im, f, rm])]);
    }
    function list(arr, mk, blank, title, max) {
      var box = h('div'); (function draw() {
        box.textContent = '';
        arr.forEach(function (it, i) {
          var row = h('div', { class: 'pe-row' }, [h('b', { text: title(it, i) }), h('span', null, [
            h('button', { class: 'pe-mini', type: 'button', text: '↑', onclick: function () { if (i) { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); draw(); } } }), ' ',
            h('button', { class: 'pe-mini', type: 'button', text: '↓', onclick: function () { if (i < arr.length - 1) { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); draw(); } } }), ' ',
            h('button', { class: 'pe-mini del', type: 'button', text: 'Delete', onclick: function () { if (confirm('Delete this item?')) { arr.splice(i, 1); draw(); } } })])]);
          box.appendChild(h('div', { class: 'pe-item' }, [row].concat(mk(it, i, draw))));
        });
        if (!max || arr.length < max) box.appendChild(h('button', { class: 'pe-add', type: 'button', text: '+ Add', onclick: function () { arr.push(clone(blank)); draw(); } }));
      })(); return box;
    }
    var panes = {
      profile: function () { var p = W.profile; return [field('Name', p, 'name'), field('Role / title', p, 'role'), field('Company', p, 'company'), field('Headline (hero text)', p, 'headline', { area: 1 }), field('About / bio', p, 'bio', { area: 1 }), field('Your role in the internship', p, 'programRole', { area: 1 }), photo('Photo', p, 'photo', 700)]; },
      program: function () { var g = W.program; return [field('Title', g, 'title'), field('Institution', g, 'institution'), field('Duration', g, 'duration'), field('Summary', g, 'summary', { area: 1 }), h('h4', { text: 'Highlights (numbers)' }), list(g.stats, function (s) { return [field('Value', s, 'value'), field('Label', s, 'label')]; }, { value: '', label: '' }, function (s) { return (s.value || '') + ' ' + (s.label || ''); }, 6)]; },
      projects: function () {
        return [list(W.projects, function (p) {
          var st = h('input', { type: 'text' }); st.value = (p.stack || []).join(', '); st.addEventListener('input', function () { p.stack = st.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean); });
          return [field('Title', p, 'title'), field('Tagline', p, 'tagline'), field('Year', p, 'year'), field('Your role / credit', p, 'role'), field('Description', p, 'description', { area: 1 }), h('div', null, [h('label', { text: 'Tech stack (comma separated)' }), st]),
          h('h4', { text: 'Links' }), list(p.links, function (l) { return [field('Button label', l, 'label'), field('URL (https://...)', l, 'url')]; }, { label: 'Open live project', url: '' }, function (l) { return l.label || 'Link'; }, 6),
          h('h4', { text: 'Screenshots' }), list(p.images, function (im) { return [photo('Image', im, 'src', 1280), field('Caption', im, 'caption')]; }, { src: '', caption: '' }, function (im, i) { return 'Screenshot ' + (i + 1); }, 12)];
        }, { title: 'New project', tagline: '', year: '', role: '', description: '', stack: [], links: [], images: [] }, function (p) { return p.title || 'Project'; }, 12)];
      },
      timeline: function () { return [list(W.timeline, function (t) { return [field('Label', t, 'tag'), field('Title', t, 'title'), field('Text', t, 'text', { area: 1 })]; }, { tag: '', title: '', text: '' }, function (t) { return t.title || 'Milestone'; }, 12)]; },
      tech: function () { return [h('label', { text: 'The first 6 technologies appear on the 3D cube.' }), list(W.tech, function (t) { return [field('Name', t, 'name'), field('Short note', t, 'note')]; }, { name: '', note: '' }, function (t) { return t.name || 'Technology'; }, 24)]; },
      testimonials: function () { return [h('label', { text: 'Add what students say. Upload a screenshot of their WhatsApp message so visitors can see it is genuine feedback; also type the text.' }), list(W.testimonials, function (t) { return [field('Student name', t, 'name'), field('Role (e.g. Intern, Wisdom College)', t, 'role'), field('Their words (typed)', t, 'text', { area: 1 }), photo('Screenshot of their original message (optional, shows as proof of genuine feedback)', t, 'shot', 1100), photo('Their photo (optional)', t, 'photo', 300)]; }, { name: '', role: 'Intern, Wisdom College', text: '', photo: '', shot: '' }, function (t) { return t.name || 'Student'; }, 20)]; },
      contact: function () { var c = W.contact; return [field('Email', c, 'email'), field('LinkedIn URL', c, 'linkedin'), field('GitHub URL', c, 'github'), field('WhatsApp link (https://wa.me/...)', c, 'whatsapp')]; }
    };
    function draw() { body.textContent = ''; panes[tab]().forEach(function (n) { body.appendChild(n); }); $$('button', tabs).forEach(function (b) { b.classList.toggle('on', b.dataset.t === tab); }); }
    TABS.forEach(function (t) { tabs.appendChild(h('button', { type: 'button', 'data-t': t[0], text: t[1], onclick: function () { tab = t[0]; draw(); body.scrollTop = 0; } })); });
    function api(method, data) { return fetch('/api/portfolio', { method: method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN }, body: data ? JSON.stringify({ data: data }) : undefined }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Failed (' + r.status + ')'); return j; }); }); }
    var save = h('button', { class: 'pri', type: 'button', text: 'Save portfolio', onclick: function () { save.disabled = true; save.textContent = 'Saving…'; api('POST', W).then(function () { D = clone(W); renderAll(); toast('Portfolio saved'); }).catch(function (e) { toast(e.message, true); }).then(function () { save.disabled = false; save.textContent = 'Save portfolio'; }); } });
    var reset = h('button', { type: 'button', text: 'Reset to default', onclick: function () { if (confirm('Reset the whole portfolio to the built-in default content?')) api('DELETE').then(function () { D = clone(DEFAULTS); W = clone(D); renderAll(); draw(); toast('Reset to default'); }).catch(function (e) { toast(e.message, true); }); } });
    var close = h('button', { class: 'pe-mini', type: 'button', text: 'Close ✕', onclick: function () { drawer.classList.remove('show'); fab.style.display = ''; } });
    drawer.appendChild(h('div', { class: 'pe-h' }, [h('b', { text: 'Portfolio editor' }), close])); drawer.appendChild(tabs); drawer.appendChild(body); drawer.appendChild(h('div', { class: 'pe-foot' }, [reset, save]));
    var fab = h('button', { class: 'pe-fab', type: 'button', text: '✎ Edit portfolio', onclick: function () { W = clone(D); draw(); drawer.classList.add('show'); fab.style.display = 'none'; } });
    document.body.appendChild(drawer); document.body.appendChild(fab);
    if (/[?&]pedit=1/.test(location.search)) fab.click();
  }
  function maybeEditor() {
    try { TOKEN = localStorage.getItem('sub_admin_token') || localStorage.getItem('adminToken') || localStorage.getItem('token'); } catch (e) { }
    var want = /[?&]pedit=1/.test(location.search);
    if (!TOKEN) { if (want) location.href = 'admin.html?next=portfolio-data'; return; }
    fetch('/api/login', { headers: { Authorization: 'Bearer ' + TOKEN } }).then(function (r) { if (r.ok) startEditor(); else if (want) location.href = 'admin.html?next=portfolio-data'; }).catch(function () { });
  }

  function extras() {
    var st = $('#stats'); D.stats.forEach(function (s) { st.appendChild(h('div', { class: 'pg-stat', 'data-reveal': '' }, [h('b', { text: s[0] }), h('span', { text: s[1] })])); });
    var rc = $('#recog'); D.recognition.forEach(function (t) { rc.appendChild(h('li', { 'data-reveal': '', text: t })); });
    var sk = $('#skills-mount'); D.skills.forEach(function (g, i) { var tg = h('div', { class: 'pf-tags' }); g[1].split(',').forEach(function (t) { tg.appendChild(h('em', { text: t })); }); sk.appendChild(h('article', { class: 'pf-ex', 'data-reveal': '' }, [h('span', { class: 'pf-ex-n', text: String(i + 1).padStart(2, '0') }), h('h3', { text: g[0] }), tg])); });
    var ed = $('#edu-mount'), col = function (t, items) { return h('div', { class: 'edu-col', 'data-reveal': '' }, [h('h3', { text: t })].concat(items)); };
    ed.appendChild(h('div', { class: 'edu-grid' }, [
      col('Education', D.education.map(function (e) { return h('div', { class: 'edu-i' }, [h('small', { text: e[0] }), h('b', { text: e[1] }), h('span', { text: e[2] }), h('p', { text: e[3] })]); })),
      col('Certifications', D.certs.map(function (c) { return h('div', { class: 'edu-i' }, [h('span', { text: c })]); })),
      col('Leadership & activities', D.lead.map(function (c) { return h('div', { class: 'edu-i' }, [h('span', { text: c })]); }))]));
    var fl = $('#filters'); ['All', 'FYP', 'Mobile', 'Desktop', 'Web', 'Internship'].forEach(function (c) { var b = h('button', { type: 'button', class: c === 'All' ? 'on' : '', text: c }); b.addEventListener('click', function () { CAT = c; $$('button', fl).forEach(function (x) { x.classList.toggle('on', x === b); }); renderProjects(); reveals(); }); fl.appendChild(b); });
    reveals();
  }
  window.PF_API = {
    data: function () { return D; },
    filter: function (c) { CAT = c || 'All'; var fl = $('#filters'); if (fl) $$('button', fl).forEach(function (x) { x.classList.toggle('on', x.textContent === CAT); }); renderProjects(); reveals(); $('#projects').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); setTimeout(function () { $$('.pj-card').forEach(function (c) { c.classList.add('pulse'); setTimeout(function () { c.classList.remove('pulse'); }, 1800); }); }, 500); },
    open: function (title) { var t = (title || '').toLowerCase(), i = -1; D.projects.forEach(function (p, k) { if (i < 0 && p.title.toLowerCase() === t) i = k; }); if (i < 0) D.projects.forEach(function (p, k) { if (i < 0 && p.title.toLowerCase().indexOf(t) >= 0) i = k; }); if (i < 0) return false; CAT = 'All'; renderProjects(); reveals(); var card = $$('.pj-card')[i]; $('#projects').scrollIntoView({ behavior: 'auto' }); setTimeout(function () { openProject(i, card); }, 350); return true; },
    goto: function (id) { var e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); }
  };
  function renderAll() { renderHero(); renderAbout(); renderProgram(); renderProjects(); renderTech(); renderTimeline(); renderVoices(); renderContact(); reveals(); cursor_rebind(); }
  var cursorBound = false; function cursor_rebind() { if (!cursorBound) { cursorBound = true; cursor(); } }

  function boot() { renderAll(); initCube(); timelineProgress(); heroCards(); effects(); extras(); }
  var go = function () { loadData().then(boot); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
