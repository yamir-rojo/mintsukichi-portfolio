(function () {
  var BAYER8 = [
    [0, 48, 12, 60, 3, 51, 15, 63],
    [32, 16, 44, 28, 35, 19, 47, 31],
    [8, 56, 4, 52, 11, 59, 7, 55],
    [40, 24, 36, 20, 43, 27, 39, 23],
    [2, 50, 14, 62, 1, 49, 13, 61],
    [34, 18, 46, 30, 33, 17, 45, 29],
    [10, 58, 6, 54, 9, 57, 5, 53],
    [42, 26, 38, 22, 41, 25, 37, 21]
  ];

  var ditherModes = ['BAYER 8X8', 'HALFTONE', 'BITMAP'];
  var currentDitherMode = 0;

  var pointer = {
    x: window.innerWidth * 0.5,
    y: window.innerHeight * 0.4,
    active: false,
    lastMoveAt: 0
  };

  var pointerListeners = [];
  window.addEventListener('pointermove', function (e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
    pointer.lastMoveAt = performance.now();
    for (var i = 0; i < pointerListeners.length; i++) {
      pointerListeners[i](e);
    }
  }, { passive: true });

  function initMonochromeRain() {
    var canvas = document.getElementById('rain-layer');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var w = 0;
    var h = 0;
    var dpr = 1;
    var layers = [[], [], []];
    var alphas = [0.08, 0.13, 0.21];

    function buildDrops() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.floor(window.innerWidth * dpr);
      h = Math.floor(window.innerHeight * dpr);
      canvas.width = w;
      canvas.height = h;
      layers = [[], [], []];
      var total = Math.min(115, Math.max(48, Math.floor(window.innerWidth / 14)));
      for (var i = 0; i < total; i++) {
        var l = i % 3;
        var speed = (l === 0 ? 2.6 : (l === 1 ? 4.4 : 6.8)) * dpr;
        var len = (l === 0 ? 16 : (l === 1 ? 26 : 40)) * dpr;
        layers[l].push({
          x: Math.random() * (w + 180 * dpr),
          y: Math.random() * h,
          len: len,
          dx: len * 0.16,
          speed: speed,
          drift: speed * 0.16
        });
      }
    }

    buildDrops();
    var rTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(rTimer);
      rTimer = setTimeout(buildDrops, 180);
    }, { passive: true });

    var lastRainNow = performance.now();
    function drawRain(now) {
      requestAnimationFrame(drawRain);
      var dt = Math.min(40, Math.max(4, now - lastRainNow));
      lastRainNow = now;
      var k = dt / 16.6667;
      ctx.clearRect(0, 0, w, h);
      for (var l = 0; l < 3; l++) {
        var arr = layers[l];
        ctx.strokeStyle = 'rgba(255,255,255,' + alphas[l] + ')';
        ctx.lineWidth = l === 2 ? Math.max(1, dpr) : Math.max(0.8, dpr * 0.75);
        if (currentDitherMode === 1) {
          ctx.setLineDash([2 * dpr, 4 * dpr]);
        } else if (currentDitherMode === 0) {
          ctx.setLineDash([6 * dpr, 3 * dpr]);
        } else {
          ctx.setLineDash([]);
        }
        ctx.beginPath();
        for (var i = 0; i < arr.length; i++) {
          var d = arr[i];
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.dx, d.y + d.len);
          d.y += d.speed * k;
          d.x -= d.drift * k;
          if (d.y > h + d.len) {
            d.y = -d.len - Math.random() * 60 * dpr;
            d.x = Math.random() * (w + 180 * dpr);
          } else if (d.x < -20 * dpr) {
            d.x = w + Math.random() * 120 * dpr;
          }
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    requestAnimationFrame(drawRain);
  }

  function initHeroDitherParticles() {
    var canvas = document.getElementById('hero-particles');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var particles = [];
    var embers = [];
    var cachedOff = null;
    var cachedRect = { left: 0, top: 0, width: 0, height: 0, bottom: 0 };
    var logicalW = 0;
    var logicalH = 0;
    var dpr = 1;
    var startTime = 0;
    var allSettled = false;

    function updateRect() {
      var r = canvas.getBoundingClientRect();
      cachedRect.left = r.left;
      cachedRect.top = r.top;
      cachedRect.width = r.width;
      cachedRect.height = r.height;
      cachedRect.bottom = r.bottom;
    }

    function build(animateEntrance) {
      updateRect();
      if (cachedRect.width < 10 || cachedRect.height < 10) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      logicalW = Math.floor(cachedRect.width * dpr);
      logicalH = Math.floor(cachedRect.height * dpr);
      canvas.width = logicalW;
      canvas.height = logicalH;
      ctx.imageSmoothingEnabled = false;

      var off = document.createElement('canvas');
      off.width = logicalW;
      off.height = logicalH;
      var octx = off.getContext('2d');
      var text = 'MINTSUKICHI';
      var isCompact = cachedRect.width < 560;
      var fontSize = Math.floor(Math.min(logicalW * (isCompact ? 0.135 : 0.124), logicalH * 0.68));
      octx.font = '700 ' + fontSize + 'px "Cinzel", "Cormorant Garamond", Georgia, serif';
      var measured = octx.measureText(text).width;
      var maxW = logicalW * (isCompact ? 0.96 : 0.94);
      if (measured > maxW) {
        fontSize = Math.floor(fontSize * maxW / Math.max(measured, 1));
        octx.font = '700 ' + fontSize + 'px "Cinzel", "Cormorant Garamond", Georgia, serif';
      }

      octx.fillStyle = '#ffffff';
      octx.textBaseline = 'middle';
      octx.textAlign = 'center';
      var cx = Math.floor(logicalW * 0.5);
      var cy = Math.floor(logicalH * 0.52);
      octx.fillText(text, cx, cy);

      var data = octx.getImageData(0, 0, logicalW, logicalH).data;
      var step = logicalW >= 1800 ? 4 : (logicalW >= 950 ? 3 : 2);
      var next = [];

      var pixOff = document.createElement('canvas');
      pixOff.width = logicalW;
      pixOff.height = logicalH;
      var pctx = pixOff.getContext('2d');
      pctx.imageSmoothingEnabled = false;
      pctx.fillStyle = '#ffffff';

      for (var y = 0; y < logicalH; y += step) {
        for (var x = 0; x < logicalW; x += step) {
          if (data[(y * logicalW + x) * 4 + 3] > 95) {
            pctx.fillRect(x, y, step, step);
            var ang = Math.random() * Math.PI * 2;
            var dist = (0.28 + Math.random() * 0.8) * logicalH;
            next.push({
              tx: x,
              ty: y,
              x: animateEntrance ? (x + Math.cos(ang) * dist * 0.32 + (Math.random() - 0.5) * logicalW * 0.14) : x,
              y: animateEntrance ? (y - Math.abs(Math.sin(ang)) * dist * 1.0 - Math.random() * logicalH * 0.55) : y,
              vx: 0,
              vy: 0,
              s: step
            });
          }
        }
      }
      cachedOff = pixOff;
      particles = next;
      allSettled = !animateEntrance;
      startTime = performance.now();

      embers = [];
      for (var e = 0; e < 26; e++) {
        embers.push({
          x: Math.random() * logicalW,
          y: cy + (Math.random() - 0.5) * fontSize,
          vx: (Math.random() - 0.5) * 0.25 * dpr,
          vy: -(0.18 + Math.random() * 0.36) * dpr,
          s: Math.max(1, Math.round(step * 0.65)),
          life: Math.random()
        });
      }
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { build(true); });
    } else {
      build(true);
    }

    window.addEventListener('scroll', updateRect, { passive: true });
    var lastW = window.innerWidth;
    var rTimer = null;
    window.addEventListener('resize', function () {
      updateRect();
      if (Math.abs(window.innerWidth - lastW) < 4) return;
      lastW = window.innerWidth;
      clearTimeout(rTimer);
      rTimer = setTimeout(function () { build(false); }, 140);
    }, { passive: true });

    var lastHeroNow = performance.now();
    function render(now) {
      requestAnimationFrame(render);
      var dt = Math.min(40, Math.max(4, now - lastHeroNow));
      lastHeroNow = now;
      var k = dt / 16.6667;
      if (!particles.length || !cachedOff) return;
      if (cachedRect.bottom < -100 || cachedRect.top > window.innerHeight + 100) return;

      var elapsed = (now - startTime) * 0.001;
      var mx = (pointer.x - cachedRect.left) * dpr;
      var my = (pointer.y - cachedRect.top) * dpr;
      var pointerNear = pointer.active && (now - pointer.lastMoveAt < 260) &&
        mx >= -50 * dpr && mx <= logicalW + 50 * dpr &&
        my >= -50 * dpr && my <= logicalH + 50 * dpr;

      ctx.clearRect(0, 0, logicalW, logicalH);

      if (allSettled && !pointerNear && elapsed > 2.4) {
        ctx.drawImage(cachedOff, 0, 0);
      } else {
        var rRad = Math.max(52 * dpr, logicalW * 0.054);
        var rRad2 = rRad * rRad;
        var moving = false;
        var damp = Math.pow(0.78, k);

        ctx.fillStyle = '#ffffff';
        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          var localT = elapsed - ((p.tx / Math.max(logicalW, 1)) * 0.58);
          if (localT < 0) {
            moving = true;
            continue;
          }

          var dx = p.tx - p.x;
          var dy = p.ty - p.y;
          var spring = Math.min(0.14, 0.042 + localT * 0.055) * k;
          p.vx = (p.vx + dx * spring) * damp;
          p.vy = (p.vy + dy * spring) * damp;

          if (pointerNear) {
            var pdx = p.x - mx;
            var pdy = p.y - my;
            var d2 = pdx * pdx + pdy * pdy;
            if (d2 < rRad2 && d2 > 0.01) {
              var d = Math.sqrt(d2);
              var f = (1 - d / rRad) * 4.6 * dpr * k;
              var qa = Math.round(Math.atan2(pdy, pdx) * 4 / Math.PI) * (Math.PI / 4);
              p.vx += Math.cos(qa) * f;
              p.vy += Math.sin(qa) * f;
              moving = true;
            }
          }

          p.x += p.vx * k;
          p.y += p.vy * k;

          if (Math.abs(p.x - p.tx) < 0.4 && Math.abs(p.y - p.ty) < 0.4 && Math.abs(p.vx) < 0.18 && Math.abs(p.vy) < 0.18) {
            p.x = p.tx;
            p.y = p.ty;
            p.vx = 0;
            p.vy = 0;
          } else {
            moving = true;
          }

          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
        }
        allSettled = !moving;
      }

      ctx.fillStyle = '#ffffff';
      for (var m = 0; m < embers.length; m++) {
        var em = embers[m];
        em.x += em.vx * k;
        em.y += em.vy * k;
        em.life -= 0.0065 * k;
        if (em.life <= 0) {
          var seed = particles[(Math.random() * particles.length) | 0];
          em.x = seed ? seed.tx : Math.random() * logicalW;
          em.y = seed ? seed.ty : logicalH * 0.5;
          em.life = 1.0;
        }
        var bx = Math.abs(Math.round(em.x)) & 7;
        var by = Math.abs(Math.round(em.y)) & 7;
        if (em.life * 0.85 > (BAYER8[by][bx] + 0.5) / 64) {
          ctx.fillRect(Math.round(em.x), Math.round(em.y), em.s, em.s);
        }
      }
    }

    requestAnimationFrame(render);
  }

  function initInteractiveButtons() {
    var btns = document.querySelectorAll('.gif-btn');
    var activeCtrls = [];

    function drawMiniCross(ctx, x, y) {
      ctx.fillRect(x - 2, y, 5, 1);
      ctx.fillRect(x, y - 2, 1, 5);
    }

    function drawMiniX(ctx, x, y) {
      ctx.fillRect(x - 2, y - 2, 1, 1);
      ctx.fillRect(x - 1, y - 1, 1, 1);
      ctx.fillRect(x, y, 1, 1);
      ctx.fillRect(x + 1, y + 1, 1, 1);
      ctx.fillRect(x + 2, y + 2, 1, 1);
      ctx.fillRect(x + 2, y - 2, 1, 1);
      ctx.fillRect(x + 1, y - 1, 1, 1);
      ctx.fillRect(x - 1, y + 1, 1, 1);
      ctx.fillRect(x - 2, y + 2, 1, 1);
    }

    var rafRunning = false;
    var lastBtnNow = performance.now();

    function tick(now) {
      var dt = Math.min(40, Math.max(4, now - lastBtnNow));
      lastBtnNow = now;
      var k = dt / 16.6667;
      var anyAlive = false;
      for (var i = 0; i < activeCtrls.length; i++) {
        var c = activeCtrls[i];
        if (!c.hovered && c.sparks.length === 0) {
          if (c.dirty) {
            c.ctx.clearRect(0, 0, c.size, c.size);
            c.dirty = false;
          }
          continue;
        }
        anyAlive = true;
        c.dirty = true;
        var ctx = c.ctx;
        ctx.clearRect(0, 0, c.size, c.size);
        ctx.fillStyle = '#ffffff';

        var half = c.size * 0.5;
        if (c.hovered) {
          var a = now * 0.0022;
          var r = half - 7;
          drawMiniCross(ctx, Math.round(half + Math.cos(a) * r), Math.round(half + Math.sin(a) * r));
          drawMiniX(ctx, Math.round(half + Math.cos(a + Math.PI) * r), Math.round(half + Math.sin(a + Math.PI) * r));
        }

        for (var s = c.sparks.length - 1; s >= 0; s--) {
          var sk = c.sparks[s];
          sk.x += sk.vx * k;
          sk.y += sk.vy * k;
          sk.life -= 0.028 * k;
          if (sk.life <= 0) {
            c.sparks.splice(s, 1);
            continue;
          }
          var px = Math.round(sk.x);
          var py = Math.round(sk.y);
          if (sk.cross && sk.life > 0.45) {
            drawMiniCross(ctx, px, py);
          } else {
            ctx.fillRect(px, py, 2, 2);
          }
        }
      }

      if (anyAlive) {
        requestAnimationFrame(tick);
      } else {
        rafRunning = false;
      }
    }

    function ensureLoop() {
      if (!rafRunning) {
        rafRunning = true;
        lastBtnNow = performance.now();
        requestAnimationFrame(tick);
      }
    }

    btns.forEach(function (btn) {
      var wrap = btn.querySelector('.gif-visual-wrap');
      if (!wrap) return;
      var cvs = document.createElement('canvas');
      cvs.className = 'gif-spark-canvas';
      cvs.width = 96;
      cvs.height = 96;
      wrap.appendChild(cvs);
      var ctx = cvs.getContext('2d');
      ctx.imageSmoothingEnabled = false;

      var ctrl = { ctx: ctx, size: 96, hovered: false, sparks: [], dirty: false };
      activeCtrls.push(ctrl);

      function burst(count) {
        for (var k = 0; k < count; k++) {
          var ang = (k / count) * Math.PI * 2 + Math.random() * 0.45;
          var spd = 1.0 + Math.random() * 2.2;
          ctrl.sparks.push({
            x: 48,
            y: 48,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 1.0,
            cross: Math.random() > 0.45
          });
        }
        ensureLoop();
      }

      btn.addEventListener('pointerenter', function () {
        ctrl.hovered = true;
        burst(10);
      });
      btn.addEventListener('pointerleave', function () {
        ctrl.hovered = false;
        ensureLoop();
      });
      btn.addEventListener('click', function () {
        burst(16);
      });
    });
  }

  function initSculptureOrnaments() {
    var stages = document.querySelectorAll('[data-ornaments]');
    var items = [];

    stages.forEach(function (stage) {
      var canvas = stage.querySelector('.sculpture-ornament-canvas');
      if (!canvas) return;
      var size = 240;
      canvas.width = size;
      canvas.height = size;
      var ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      items.push({
        stage: stage,
        ctx: ctx,
        size: size,
        visible: false,
        phase: Math.random() * Math.PI * 2
      });
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        for (var i = 0; i < items.length; i++) {
          if (items[i].stage === entry.target) {
            items[i].visible = entry.isIntersecting;
          }
        }
      });
    }, { threshold: 0.05 });

    items.forEach(function (it) { observer.observe(it.stage); });

    function drawHalftoneCircle(ctx, cx, cy, r, phase) {
      for (var y = Math.floor(cy - r); y <= cy + r; y += 3) {
        for (var x = Math.floor(cx - r); x <= cx + r; x += 3) {
          var dx = x - cx;
          var dy = y - cy;
          if (dx * dx + dy * dy <= r * r) {
            if (((x + y) % 6 === 0) || Math.sin(y * 0.28 + phase) > 0.45) {
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
      }
    }

    function drawX(ctx, cx, cy, arm) {
      for (var i = -arm; i <= arm; i++) {
        ctx.fillRect(cx + i, cy + i, 2, 2);
        ctx.fillRect(cx + i, cy - i, 2, 2);
      }
    }

    function drawPlus(ctx, cx, cy, arm) {
      ctx.fillRect(cx - arm, cy, arm * 2 + 1, 2);
      ctx.fillRect(cx, cy - arm, 2, arm * 2 + 1);
    }

    function drawZigZag(ctx, sx, sy, len) {
      for (var i = 0; i < len; i++) {
        var zy = (i % 8 < 4) ? (i % 4) : (4 - (i % 4));
        ctx.fillRect(sx + i, sy + zy, 1, 1);
      }
    }

    function tick(now) {
      requestAnimationFrame(tick);
      var t = now * 0.001;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it.visible) continue;
        var ctx = it.ctx;
        var sz = it.size;
        ctx.clearRect(0, 0, sz, sz);
        ctx.fillStyle = '#ffffff';
        var dA = Math.round(Math.sin(t * 0.55 + it.phase) * 4);
        var dB = Math.round(Math.cos(t * 0.65 + it.phase) * 4);
        drawHalftoneCircle(ctx, 28, 36 + dA, 15, t * 1.25);
        drawHalftoneCircle(ctx, sz - 28, sz - 42 - dA, 18, -t * 1.05);
        drawX(ctx, sz - 26 + dB, 32, 4);
        drawPlus(ctx, 24 - dB, sz - 34, 4);
        drawZigZag(ctx, 10, 68 + dA, 20);
        drawZigZag(ctx, sz - 36, sz - 20 + dB, 22);
      }
    }

    requestAnimationFrame(tick);
  }

  function initCursorDitherTrail() {
    var canvas = document.getElementById('cursor-dither-layer');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var dpr = 1;
    var drops = [];
    var rafRunning = false;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.imageSmoothingEnabled = false;
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    var lastTrailNow = performance.now();
    function tick(now) {
      var dt = Math.min(40, Math.max(4, now - lastTrailNow));
      lastTrailNow = now;
      var k = dt / 16.6667;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#ffffff';

      if (pointer.active) {
        var cx = Math.round(pointer.x * dpr);
        var cy = Math.round(pointer.y * dpr);
        var s = dpr >= 1.5 ? 2 : 1;
        ctx.fillRect(cx - 5 * s, cy, 3 * s, s);
        ctx.fillRect(cx + 3 * s, cy, 3 * s, s);
        ctx.fillRect(cx, cy - 5 * s, s, 3 * s);
        ctx.fillRect(cx, cy + 3 * s, s, 3 * s);
      }

      for (var i = drops.length - 1; i >= 0; i--) {
        var d = drops[i];
        d.x += d.vx * k;
        d.y += d.vy * k;
        d.life -= 0.022 * k;
        if (d.life <= 0) {
          drops.splice(i, 1);
          continue;
        }
        var bx = Math.abs(d.x) & 7;
        var by = Math.abs(d.y) & 7;
        if (d.life > (BAYER8[by][bx] + 0.5) / 64) {
          ctx.fillRect(d.x, d.y, d.size, d.size);
        }
      }

      if (drops.length > 0 || (performance.now() - pointer.lastMoveAt < 250)) {
        requestAnimationFrame(tick);
      } else {
        rafRunning = false;
      }
    }

    pointerListeners.push(function (e) {
      if (drops.length < 36) {
        drops.push({
          x: Math.round(e.clientX * dpr + (Math.random() - 0.5) * 6 * dpr),
          y: Math.round(e.clientY * dpr + (Math.random() - 0.5) * 6 * dpr),
          vx: Math.round((Math.random() - 0.5) * 1.6 * dpr),
          vy: Math.round((Math.random() - 0.5) * 1.6 * dpr),
          life: 0.85,
          size: dpr >= 1.5 ? 2 : 1
        });
      }
      if (!rafRunning) {
        rafRunning = true;
        lastTrailNow = performance.now();
        requestAnimationFrame(tick);
      }
    });
  }

  function initPixelDissolveTransitions() {
    var overlay = document.getElementById('pixel-dissolve-layer');
    if (!overlay) return;
    var ctx = overlay.getContext('2d');
    var active = null;

    function resize() {
      var scale = 7;
      overlay.width = Math.ceil(window.innerWidth / scale);
      overlay.height = Math.ceil(window.innerHeight / scale);
      ctx.imageSmoothingEnabled = false;
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    function tick(now) {
      if (!active) return;
      var p = (now - active.start) / active.duration;
      if (p >= 0.48 && !active.switched) {
        active.switched = true;
        if (active.cb) active.cb();
      }
      if (p >= 1) {
        ctx.clearRect(0, 0, overlay.width, overlay.height);
        active = null;
        return;
      }
      var density = p < 0.5 ? (p * 2) : ((1 - p) * 2);
      var w = overlay.width;
      var h = overlay.height;
      ctx.clearRect(0, 0, w, h);
      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          var b = (BAYER8[y & 7][x & 7] + 0.5) / 64;
          if (density > b) {
            ctx.fillStyle = Math.abs(density - b) < 0.08 ? '#ffffff' : '#000000';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
      requestAnimationFrame(tick);
    }

    function trigger(cb) {
      active = { start: performance.now(), duration: 680, switched: false, cb: cb };
      requestAnimationFrame(tick);
    }

    var navBtns = document.querySelectorAll('[data-scroll-target]');
    navBtns.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var id = btn.getAttribute('data-scroll-target');
        var target = document.getElementById(id);
        if (!target) return;
        trigger(function () {
          target.scrollIntoView({ behavior: 'auto', block: 'start' });
        });
      });
    });

    var chapters = ['inicio', 'obra', 'oficio', 'origen', 'contacto'];
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var activeId = entry.target.id;
        navBtns.forEach(function (btn) {
          if (btn.getAttribute('data-scroll-target') === activeId) {
            btn.classList.add('is-active');
          } else {
            btn.classList.remove('is-active');
          }
        });
      });
    }, { rootMargin: '-35% 0px -45% 0px', threshold: 0 });
    chapters.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    var matrixBtn = document.getElementById('matrix-toggle-btn');
    var matrixLabel = document.getElementById('matrix-toggle-label');
    if (matrixBtn) {
      matrixBtn.addEventListener('click', function () {
        trigger(function () {
          currentDitherMode = (currentDitherMode + 1) % ditherModes.length;
          if (matrixLabel) matrixLabel.textContent = ditherModes[currentDitherMode];
          document.body.classList.remove('mode-halftone', 'mode-bitmap');
          if (currentDitherMode === 1) document.body.classList.add('mode-halftone');
          if (currentDitherMode === 2) document.body.classList.add('mode-bitmap');
        });
      });
    }
  }

  function initCopyMailButton() {
    var copyBtn = document.getElementById('copy-mail-btn');
    var copyLabel = document.getElementById('copy-mail-label');
    if (!copyBtn || !copyLabel) return;
    copyBtn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText('rojoyamir.g@gmail.com').catch(function () {});
      }
      copyLabel.textContent = 'COPIADO';
      setTimeout(function () {
        copyLabel.textContent = 'COPIAR CORREO';
      }, 2000);
    });
  }

  function initShatterTexts() {
    var selector = '.identity-name, .identity-role, .identity-coords, .chapter-index, .monument-heading, .serif-statement, .mono-fragment, .mono-whisper, .mail-monument, .gif-label';
    var targets = document.querySelectorAll(selector);
    var activeItems = [];
    var rafRunning = false;

    function buildParticlesForElement(el) {
      var rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) return null;

      var pad = 26;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.ceil((rect.width + pad * 2) * dpr);
      var h = Math.ceil((rect.height + pad * 2) * dpr);

      var off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      var octx = off.getContext('2d');
      var cs = window.getComputedStyle(el);
      var fontSize = parseFloat(cs.fontSize) || 16;
      octx.font = cs.fontWeight + ' ' + (fontSize * dpr) + 'px ' + cs.fontFamily;
      octx.fillStyle = '#ffffff';
      octx.textBaseline = 'alphabetic';
      octx.textAlign = 'left';

      // Extract exact rendered character positions with DOM Range so wrapping matches 100%
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
      var range = document.createRange();
      var textNode;
      var isUpper = cs.textTransform === 'uppercase';
      while ((textNode = walker.nextNode())) {
        var str = textNode.nodeValue;
        for (var i = 0; i < str.length; i++) {
          var ch = str[i];
          if (ch === ' ' || ch === '\n' || ch === '\t' || ch === '\r') continue;
          range.setStart(textNode, i);
          range.setEnd(textNode, i + 1);
          var cr = range.getBoundingClientRect();
          if (cr.width === 0 || cr.height === 0) continue;
          var drawCh = isUpper ? ch.toUpperCase() : ch;
          var dx = (cr.left - rect.left + pad) * dpr;
          var dy = (cr.top - rect.top + pad + cr.height * 0.78) * dpr;
          octx.fillText(drawCh, dx, dy);
        }
      }

      var data = octx.getImageData(0, 0, w, h).data;
      var step = fontSize >= 48 ? 3 : (fontSize >= 24 ? 2 : (dpr >= 1.5 ? 2 : 1));
      var pts = [];
      for (var y = 0; y < h; y += step) {
        for (var x = 0; x < w; x += step) {
          if (data[(y * w + x) * 4 + 3] > 90) {
            pts.push({ tx: x, ty: y, x: x, y: y, vx: 0, vy: 0, s: step });
          }
        }
      }
      if (!pts.length) return null;

      var cvs = document.createElement('canvas');
      cvs.className = 'shatter-canvas';
      cvs.width = w;
      cvs.height = h;
      cvs.style.width = (rect.width + pad * 2) + 'px';
      cvs.style.height = (rect.height + pad * 2) + 'px';
      cvs.style.left = (rect.left + window.scrollX - pad) + 'px';
      cvs.style.top = (rect.top + window.scrollY - pad) + 'px';
      if (cs.position === 'fixed' || el.closest('.floating-sigils, .matrix-corner-trigger')) {
        cvs.style.position = 'fixed';
        cvs.style.left = (rect.left - pad) + 'px';
        cvs.style.top = (rect.top - pad) + 'px';
      }
      document.body.appendChild(cvs);

      return {
        el: el,
        cvs: cvs,
        ctx: cvs.getContext('2d'),
        pts: pts,
        pad: pad,
        dpr: dpr,
        w: w,
        h: h,
        hovered: true,
        color: cs.color || '#ffffff',
        rRad: Math.max(24 * dpr, Math.min(48 * dpr, fontSize * dpr * 1.15))
      };
    }

    var lastShatterNow = performance.now();
    function tick(now) {
      var dt = Math.min(40, Math.max(4, now - lastShatterNow));
      lastShatterNow = now;
      var k = dt / 16.6667;
      var damp = Math.pow(0.80, k);
      var anyAlive = false;
      for (var kIdx = activeItems.length - 1; kIdx >= 0; kIdx--) {
        var it = activeItems[kIdx];
        var rect = it.cvs.getBoundingClientRect();
        var mx = (pointer.x - rect.left) * it.dpr;
        var my = (pointer.y - rect.top) * it.dpr;
        var pointerNear = it.hovered && (now - pointer.lastMoveAt < 320);
        var r2 = it.rRad * it.rRad;
        var moving = false;

        var ctx = it.ctx;
        ctx.clearRect(0, 0, it.w, it.h);
        ctx.fillStyle = it.color;

        var pts = it.pts;
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          if (pointerNear) {
            var pdx = p.x - mx;
            var pdy = p.y - my;
            var d2 = pdx * pdx + pdy * pdy;
            if (d2 < r2 && d2 > 0.01) {
              var d = Math.sqrt(d2);
              var f = (1 - d / it.rRad) * 3.8 * it.dpr * k;
              var qa = Math.round(Math.atan2(pdy, pdx) * 4 / Math.PI) * (Math.PI / 4);
              p.vx += Math.cos(qa) * f;
              p.vy += Math.sin(qa) * f;
              moving = true;
            }
          }

          var dx = p.tx - p.x;
          var dy = p.ty - p.y;
          p.vx = (p.vx + dx * 0.095 * k) * damp;
          p.vy = (p.vy + dy * 0.095 * k) * damp;
          p.x += p.vx * k;
          p.y += p.vy * k;

          if (Math.abs(p.x - p.tx) < 0.35 && Math.abs(p.y - p.ty) < 0.35 && Math.abs(p.vx) < 0.16 && Math.abs(p.vy) < 0.16) {
            p.x = p.tx;
            p.y = p.ty;
            p.vx = 0;
            p.vy = 0;
          } else {
            moving = true;
          }

          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
        }

        if (!it.hovered && !moving) {
          it.el.classList.remove('shatter-active');
          if (it.cvs.parentNode) it.cvs.parentNode.removeChild(it.cvs);
          it.el._shatterItem = null;
          activeItems.splice(kIdx, 1);
        } else {
          anyAlive = true;
        }
      }

      if (anyAlive) {
        requestAnimationFrame(tick);
      } else {
        rafRunning = false;
      }
    }

    function ensureLoop() {
      if (!rafRunning) {
        rafRunning = true;
        lastShatterNow = performance.now();
        requestAnimationFrame(tick);
      }
    }

    targets.forEach(function (el) {
      el.addEventListener('pointerenter', function () {
        if (el._shatterItem) {
          el._shatterItem.hovered = true;
          ensureLoop();
          return;
        }
        var item = buildParticlesForElement(el);
        if (!item) return;
        el._shatterItem = item;
        el.classList.add('shatter-active');
        activeItems.push(item);
        ensureLoop();
      });

      el.addEventListener('pointerleave', function () {
        if (el._shatterItem) {
          el._shatterItem.hovered = false;
          ensureLoop();
        }
      });
    });
  }

  initMonochromeRain();
  initHeroDitherParticles();
  initShatterTexts();
  initInteractiveButtons();
  initSculptureOrnaments();
  initCursorDitherTrail();
  initPixelDissolveTransitions();
  initCopyMailButton();
})();
