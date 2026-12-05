/* Portfolio canvas effects: dependency-free (no libraries). Each effect pauses when off-screen / tab hidden,
   caps pixel-ratio, scales particle counts by device, and renders a single still frame for reduced-motion. */
(function () {
  'use strict';
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = innerWidth, COARSE = matchMedia('(pointer:coarse)').matches;
  var tier = W < 640 ? 0 : W < 1024 ? 1 : 2;
  var LIME = [214, 243, 107], MINT = [63, 167, 122];
  var mouse = { x: -9999, y: -9999, on: false };
  addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; }, { passive: true });
  document.addEventListener('pointerleave', function () { mouse.on = false; });

  function setup(canvas) {
    var ctx = canvas.getContext('2d'), o = { canvas: canvas, ctx: ctx, w: 0, h: 0, dpr: 1 };
    o.resize = function () {
      var dpr = Math.min(devicePixelRatio || 1, tier === 0 ? 1.5 : 1.75);
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return false;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); o.w = w; o.h = h; o.dpr = dpr; return true;
    };
    o.mouse = function () { var r = canvas.getBoundingClientRect(); return { x: mouse.x - r.left, y: mouse.y - r.top, on: mouse.on }; };
    return o;
  }
  // run a draw loop only while visible
  function loop(el, o, frame, init) {
    var vis = false, raf = 0, t0 = performance.now(), ready = false;
    function tick(t) { if (!vis || document.hidden) { raf = 0; return; } frame((t - t0) / 1000); raf = requestAnimationFrame(tick); }
    function start() { if (!raf && !RM) raf = requestAnimationFrame(tick); }
    function ensure() { if (!ready) { ready = o.resize(); if (ready && init) init(); } return ready; }
    new IntersectionObserver(function (en) {
      vis = en[0].isIntersecting;
      if (vis && ensure()) { if (RM) frame(0); else start(); }
    }, { rootMargin: '120px' }).observe(el);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && vis) start(); });
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (o.resize() && init) { init(); if (RM) frame(0); } }, 150); });
    return { redraw: function () { if (ensure()) frame(0); } };
  }
  var mix = function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  /* ---------- 3D particle sphere (hero + contact orb) ---------- */
  function sphere(canvas, opt) {
    opt = opt || {};
    var o = setup(canvas), ctx = o.ctx, P = [], N, cx, cy, R, yaw = 0, pitch = .25, ty = 0, tp = 0;
    function init() {
      N = Math.round((opt.count || [1100, 1900, 2800])[tier]);
      P = []; var ga = Math.PI * (3 - Math.sqrt(5));
      for (var i = 0; i < N; i++) {
        var y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = ga * i;
        P.push({ x: Math.cos(th) * r, y: y, z: Math.sin(th) * r, dx: 0, dy: 0, ph: Math.random() * 6.28, sz: .6 + Math.random() * .9 });
      }
      layout();
    }
    function layout() {
      var f = opt.layout ? opt.layout(o.w, o.h) : { cx: o.w / 2, cy: o.h / 2, R: Math.min(o.w, o.h) * .36 };
      cx = f.cx; cy = f.cy; R = f.R;
    }
    var api = loop(canvas, o, function (t) {
      layout();
      var m = o.mouse(), mx = m.x - cx, my = m.y - cy, active = m.on && !COARSE;
      var md = Math.hypot(mx, my);
      ty = active ? clamp(mx / o.w, -.5, .5) * .7 : 0; tp = active ? clamp(my / o.h, -.5, .5) * -.45 : 0;
      yaw += (opt.speed || .0035);
      pitch += ((.25 + tp) - pitch) * .04;
      var cyw = Math.cos(yaw + ty * .6), syw = Math.sin(yaw + ty * .6), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var pulse = opt.pulse ? 1 + Math.sin(t * 1.6) * .03 : 1;
      if (opt.trail !== false && !RM) { ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,' + (opt.fade || .34) + ')'; ctx.fillRect(0, 0, o.w, o.h); }
      else ctx.clearRect(0, 0, o.w, o.h);
      ctx.globalCompositeOperation = 'lighter';
      var buckets = [[], [], [], []], rad = Math.min(170, R * .75), push = opt.attract ? -1 : 1;
      for (var i = 0; i < N; i++) {
        var p = P[i];
        var x1 = p.x * cyw - p.z * syw, z1 = p.x * syw + p.z * cyw;
        var y2 = p.y * cp - z1 * sp, z2 = p.y * sp + z1 * cp;
        var wob = 1 + Math.sin(t * 1.1 + p.ph) * .012;
        var sc = 480 / (480 + z2 * R * .55);
        var sx = cx + x1 * R * pulse * wob * sc, sy = cy + y2 * R * pulse * wob * sc;
        // mouse interaction: spring displacement in screen space
        var tx = 0, ty2 = 0;
        if (active) {
          var ddx = sx - m.x, ddy = sy - m.y, d = Math.hypot(ddx, ddy);
          if (d < rad && d > 0.1) { var f = Math.pow(1 - d / rad, 2) * (opt.force || 46); tx = ddx / d * f * push; ty2 = ddy / d * f * push; }
        }
        p.dx += (tx - p.dx) * .09; p.dy += (ty2 - p.dy) * .09;
        var depth = (z2 + 1) / 2;                      // 0 back .. 1 front
        var b = depth > .75 ? 3 : depth > .5 ? 2 : depth > .25 ? 1 : 0;
        buckets[b].push(sx + p.dx, sy + p.dy, (.7 + depth * 1.9) * p.sz * (tier === 0 ? .9 : 1));
      }
      var cols = [mix(MINT, LIME, .0), mix(MINT, LIME, .3), mix(MINT, LIME, .65), LIME], al = [.28, .45, .7, .95];
      for (var k = 0; k < 4; k++) {
        var c = cols[k], arr = buckets[k]; ctx.fillStyle = 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + al[k] + ')';
        for (var j = 0; j < arr.length; j += 3) ctx.fillRect(arr[j] - arr[j + 2] / 2, arr[j + 1] - arr[j + 2] / 2, arr[j + 2], arr[j + 2]);
      }
      // soft core glow for depth
      var g = ctx.createRadialGradient(cx, cy, R * .1, cx, cy, R * 1.25);
      g.addColorStop(0, 'rgba(63,167,122,.16)'); g.addColorStop(1, 'rgba(63,167,122,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - R * 1.3, cy - R * 1.3, R * 2.6, R * 2.6);
      ctx.globalCompositeOperation = 'source-over';
    }, init);
    return api;
  }

  /* ---------- Code-to-Creation (scroll driven) ---------- */
  function codeAssembly(canvas, section, onStep) {
    var o = setup(canvas), ctx = o.ctx, T = [], V = [], E = [], prog = 0, shown = 0, last = -1;
    var words = ['<div>', 'const', '=>', 'useState', '{ }', 'async', 'fetch()', 'import', 'return', '</>', 'git push', 'props', 'API', 'await', 'map()', 'export', 'class', '[ ]', 'npm run', 'deploy', 'JSON', 'if ()', 'useEffect', '.env'];
    function init() {
      // icosahedron + inner octahedron-ish nodes => the "digital object"
      var t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
      V = v.map(function (a) { var l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; });
      E = []; for (var i = 0; i < 12; i++) for (var j = i + 1; j < 12; j++) { var d = Math.hypot(V[i][0] - V[j][0], V[i][1] - V[j][1], V[i][2] - V[j][2]); if (d < 1.12) E.push([i, j]); }
      var per = tier === 0 ? 3 : 5; T = [];
      E.forEach(function (e, k) {
        for (var s = 0; s < per; s++) {
          var u = (s + .5) / per;
          T.push({ a: e[0], b: e[1], u: u, txt: words[(k * per + s) % words.length], fx: Math.random(), fy: Math.random(), fz: Math.random() * 2 - 1, ph: Math.random() * 6.28, dl: Math.random() * .35 });
        }
      });
    }
    function frameFn(t) {
      var r = section.getBoundingClientRect(), vh = innerHeight, total = r.height - vh;
      var target = clamp(-r.top / Math.max(1, total), 0, 1); prog = RM ? target : prog + (target - prog) * .1;
      var step = prog < .34 ? 0 : prog < .72 ? 1 : 2; if (step !== last) { last = step; onStep && onStep(step); }
      var w = o.w, h = o.h, cx = w / 2, cy = h / 2, R = Math.min(w, h) * .4, ang = t * .5 + prog * 3.2;
      ctx.clearRect(0, 0, w, h);
      var ca = Math.cos(ang), sa = Math.sin(ang), cb = Math.cos(.5), sb = Math.sin(.5);
      function rot(p) { var x = p[0] * ca - p[2] * sa, z = p[0] * sa + p[2] * ca, y = p[1] * cb - z * sb; z = p[1] * sb + z * cb; return [x, y, z]; }
      var rv = V.map(rot), asm = ease(clamp((prog - .08) / .62, 0, 1));
      // edges appear once assembled
      var ea = clamp((prog - .55) / .3, 0, 1);
      if (ea > 0) {
        ctx.lineWidth = 1; ctx.globalCompositeOperation = 'lighter';
        E.forEach(function (e) {
          var a = rv[e[0]], b = rv[e[1]], d = ((a[2] + b[2]) / 2 + 1) / 2;
          ctx.strokeStyle = 'rgba(214,243,107,' + (ea * (.1 + d * .45)) + ')';
          ctx.beginPath(); ctx.moveTo(cx + a[0] * R, cy + a[1] * R); ctx.lineTo(cx + b[0] * R, cy + b[1] * R); ctx.stroke();
        });
        rv.forEach(function (p) { var d = (p[2] + 1) / 2; ctx.fillStyle = 'rgba(214,243,107,' + ea * (.4 + d * .6) + ')'; ctx.beginPath(); ctx.arc(cx + p[0] * R, cy + p[1] * R, 2 + d * 3, 0, 6.283); ctx.fill(); });
        var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.2); g.addColorStop(0, 'rgba(214,243,107,' + ea * .14 + ')'); g.addColorStop(1, 'rgba(214,243,107,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.font = (tier === 0 ? 11 : 13) + 'px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      T.forEach(function (k) {
        var A = rv[k.a], B = rv[k.b], tp = [A[0] + (B[0] - A[0]) * k.u, A[1] + (B[1] - A[1]) * k.u, A[2] + (B[2] - A[2]) * k.u];
        var tx = cx + tp[0] * R, ty = cy + tp[1] * R, d = (tp[2] + 1) / 2;
        var fx = w * (.06 + k.fx * .88) + Math.sin(t * .6 + k.ph) * 14, fy = h * (.06 + k.fy * .88) + Math.cos(t * .5 + k.ph) * 14;
        var q = ease(clamp((asm - k.dl) / (1 - k.dl * 1.2), 0, 1));
        var x = fx + (tx - fx) * q, y = fy + (ty - fy) * q;
        var txtA = (1 - q) * (.35 + k.fz * .1 + .2), dotA = q * (.35 + d * .65);
        if (txtA > .02) { ctx.fillStyle = 'rgba(190,225,205,' + txtA + ')'; ctx.fillText(k.txt, x, y); }
        if (dotA > .02) { ctx.fillStyle = 'rgba(214,243,107,' + dotA + ')'; ctx.beginPath(); ctx.arc(x, y, 1.4 + d * 2, 0, 6.283); ctx.fill(); }
      });
    }
    var api = loop(section, o, frameFn, init);
    if (RM) addEventListener('scroll', function () { frameFn(0); }, { passive: true });
    return api;
  }

  /* ---------- Interconnected particle network (expertise) ---------- */
  function network(canvas, host) {
    var o = setup(canvas), ctx = o.ctx, N = [], labels = ['React', 'Node.js', 'APIs', 'Git', 'Vercel', 'UI', 'Data', 'Teaching'];
    function init() {
      var n = [28, 46, 64][tier]; N = [];
      for (var i = 0; i < n; i++) N.push({ x: Math.random() * o.w, y: Math.random() * o.h, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, r: 1.4 + Math.random() * 1.6, l: i < labels.length ? labels[i] : null, ph: Math.random() * 6.28 });
    }
    return loop(host, o, function (t) {
      var ctx = o.ctx, w = o.w, h = o.h, m = o.mouse(), md = tier === 0 ? 110 : 150;
      ctx.clearRect(0, 0, w, h);
      var i, j, a, b;
      for (i = 0; i < N.length; i++) {
        a = N[i]; a.x += a.vx; a.y += a.vy; if (a.x < 0 || a.x > w) a.vx *= -1; if (a.y < 0 || a.y > h) a.vy *= -1;
        if (m.on && !COARSE) { var dx = m.x - a.x, dy = m.y - a.y, d = Math.hypot(dx, dy); if (d < 220 && d > 1) { a.x += dx / d * (1 - d / 220) * 1.3; a.y += dy / d * (1 - d / 220) * 1.3; } }
      }
      ctx.lineWidth = 1;
      for (i = 0; i < N.length; i++) {
        a = N[i];
        for (j = i + 1; j < N.length; j++) { b = N[j]; var d2 = (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y); if (d2 < md * md) { ctx.strokeStyle = 'rgba(63,167,122,' + (1 - Math.sqrt(d2) / md) * .45 + ')'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } }
        if (m.on && !COARSE) { var dm = Math.hypot(a.x - m.x, a.y - m.y); if (dm < 190) { ctx.strokeStyle = 'rgba(214,243,107,' + (1 - dm / 190) * .7 + ')'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(m.x, m.y); ctx.stroke(); } }
      }
      for (i = 0; i < N.length; i++) {
        a = N[i]; var hot = m.on && Math.hypot(a.x - m.x, a.y - m.y) < 150;
        ctx.fillStyle = a.l ? 'rgba(214,243,107,.95)' : hot ? 'rgba(214,243,107,.9)' : 'rgba(120,200,160,.6)';
        ctx.beginPath(); ctx.arc(a.x, a.y, a.l ? 3.6 + Math.sin(t * 2 + a.ph) * .6 : a.r, 0, 6.283); ctx.fill();
        if (a.l) { ctx.font = '600 12px Inter,system-ui,sans-serif'; ctx.fillStyle = 'rgba(223,245,154,.85)'; ctx.fillText(a.l, a.x + 8, a.y - 8); }
      }
    }, init);
  }

  window.PFX = {
    reduced: RM, coarse: COARSE, tier: tier,
    hero: function (c) {
      return sphere(c, { count: [1100, 1900, 2900], layout: function (w, h) { var wide = w > 960; return { cx: wide ? w * .70 : w / 2, cy: wide ? h * .5 : Math.min(h * .27, 250), R: wide ? Math.min(h * .36, w * .24) : Math.min(w * .36, 150) }; } });
    },
    orb: function (c) { return sphere(c, { count: [900, 1400, 1900], speed: .004, attract: true, pulse: true, force: 40, fade: .25 }); },
    code: codeAssembly, network: network
  };
})();
