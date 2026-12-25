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
    var btns = document.querySelectorAll('.gif-btn[data-emblem]');
    var controllers = [];
    var loadedSculpts = {};

    function loadSculpt(key, cb) {
      if (loadedSculpts[key]) {
        cb(loadedSculpts[key]);
        return;
      }
      var img = new Image();
      img.onload = function () {
        var gs = 72;
        var off = document.createElement('canvas');
        off.width = gs;
        off.height = gs;
        var octx = off.getContext('2d');
        octx.fillStyle = '#000000';
        octx.fillRect(0, 0, gs, gs);
        octx.drawImage(img, 0, 0, gs, gs);
        var raw = octx.getImageData(0, 0, gs, gs).data;
        var lum = new Float32Array(gs * gs);
        for (var i = 0; i < gs * gs; i++) {
          var a = raw[i * 4 + 3] / 255;
          lum[i] = (raw[i * 4] / 255) * a;
        }
        var smooth = new Float32Array(gs * gs);
        for (var y = 1; y < gs - 1; y++) {
          for (var x = 1; x < gs - 1; x++) {
            var s = lum[y * gs + x] * 2 +
              lum[y * gs + (x - 1)] + lum[y * gs + (x + 1)] +
              lum[(y - 1) * gs + x] + lum[(y + 1) * gs + x];
            smooth[y * gs + x] = Math.min(1, s / 5.2);
          }
        }
        loadedSculpts[key] = smooth;
        cb(smooth);
      };
      img.src = 'assets/sculpture_' + key + '.png';
    }

    function sampleGrid(grid, gs, fx, fy) {
      var ix = Math.floor(fx);
      var iy = Math.floor(fy);
      if (ix < 0 || iy < 0 || ix >= gs - 1 || iy >= gs - 1) return 0;
      var tx = fx - ix;
      var ty = fy - iy;
      var a = grid[iy * gs + ix] * (1 - tx) + grid[iy * gs + ix + 1] * tx;
      var b = grid[(iy + 1) * gs + ix] * (1 - tx) + grid[(iy + 1) * gs + ix + 1] * tx;
      return a * (1 - ty) + b * ty;
    }

    function sampleThreshold(x, y, frameIdx) {
      if (currentDitherMode === 1) {
        var rx = (x * 0.7071 - y * 0.7071) / 3.4;
        var ry = (x * 0.7071 + y * 0.7071) / 3.4;
        var fx = rx - Math.floor(rx) - 0.5;
        var fy = ry - Math.floor(ry) - 0.5;
        return Math.min(0.98, Math.max(0.02, Math.sqrt(fx * fx + fy * fy) * 1.38));
      } else if (currentDitherMode === 2) {
        var line = ((y + frameIdx) % 3) / 3.0;
        var b = (BAYER8[y & 7][x & 7] + 0.5) / 64;
        return line * 0.62 + b * 0.38;
      }
      return (BAYER8[(y + (frameIdx & 1)) & 7][(x + ((frameIdx >> 1) & 1)) & 7] + 0.5) / 64;
    }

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

    function clampVal(v, mn, mx) {
      return v < mn ? mn : (v > mx ? mx : v);
    }

    btns.forEach(function (btn) {
      var key = btn.getAttribute('data-emblem');
      var wrap = btn.querySelector('.gif-visual-wrap');
      if (!wrap) return;

      var cvs = document.createElement('canvas');
      cvs.className = 'gif-live-canvas';
      cvs.width = 96;
      cvs.height = 96;
      wrap.appendChild(cvs);
      var ctx = cvs.getContext('2d');
      ctx.imageSmoothingEnabled = false;

      var ctrl = {
        btn: btn,
        key: key,
        canvas: cvs,
        ctx: ctx,
        lumGrid: null,
        gridSize: 72,
        hovered: false,
        burst: 0,
        sparks: [],
        lastStepTime: 0,
        frameIdx: Math.floor(Math.random() * 24)
      };

      if (key === 'eclipse') {
        ctrl.lumGrid = 'procedural-eclipse';
        btn.classList.add('has-live-canvas');
      } else {
        loadSculpt(key, function (smooth) {
          ctrl.lumGrid = smooth;
          btn.classList.add('has-live-canvas');
        });
      }

      function spawnSparks(count) {
        for (var s = 0; s < count; s++) {
          var ang = (s / count) * Math.PI * 2 + Math.random() * 0.5;
          var spd = 0.9 + Math.random() * 2.1;
          ctrl.sparks.push({
            x: 48,
            y: 48,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 1.0,
            cross: Math.random() > 0.5
          });
        }
      }

      btn.addEventListener('pointerenter', function () {
        ctrl.hovered = true;
        ctrl.burst = 0.75;
        spawnSparks(10);
      });
      btn.addEventListener('pointerleave', function () {
        ctrl.hovered = false;
      });
      btn.addEventListener('click', function () {
        ctrl.burst = 1.35;
        spawnSparks(16);
      });

      controllers.push(ctrl);
    });

    var lastBtnNow = performance.now();
    function renderButtons(now) {
      requestAnimationFrame(renderButtons);
      var dt = Math.min(40, Math.max(4, now - lastBtnNow));
      lastBtnNow = now;
      var k = dt / 16.6667;

      for (var c = 0; c < controllers.length; c++) {
        var ctrl = controllers[c];
        if (!ctrl.lumGrid) continue;

        var stepInterval = ctrl.hovered ? 56 : 108;
        var needRedraw = (now - ctrl.lastStepTime >= stepInterval) || ctrl.sparks.length > 0 || ctrl.burst > 0.02;
        if (!needRedraw) continue;

        if (now - ctrl.lastStepTime >= stepInterval) {
          ctrl.frameIdx = (ctrl.frameIdx + 1) % 24;
          ctrl.lastStepTime = now;
        }

        ctrl.burst *= Math.pow(0.88, k);
        var ctx = ctrl.ctx;
        var cw = 96;
        var pad = 12;
        var gs = ctrl.gridSize;
        var phase = (ctrl.frameIdx / 24) * Math.PI * 2;
        var tNorm = ctrl.frameIdx / 24;

        ctx.clearRect(0, 0, cw, cw);
        ctx.fillStyle = '#ffffff';

        var rect = ctrl.canvas.getBoundingClientRect();
        var lookX = clampVal((pointer.x - (rect.left + rect.width * 0.5)) / 240, -1, 1);
        var lookY = clampVal((pointer.y - (rect.top + rect.height * 0.5)) / 240, -1, 1);

        for (var y = 0; y < gs; y++) {
          var ny = (y / gs) * 2 - 1;
          for (var x = 0; x < gs; x++) {
            var nx = (x / gs) * 2 - 1;
            var lum = 0;

            if (ctrl.lumGrid === 'procedural-eclipse') {
              var r = Math.sqrt(nx * nx + ny * ny);
              var ang = Math.atan2(ny, nx);
              var spin = ctrl.hovered ? phase * 2 : phase;
              if (r > 0.34 && r < 0.88) {
                var rays = 0.5 + 0.5 * Math.cos(ang * 8 + spin * 2);
                lum = Math.max(0, 1 - Math.abs(r - 0.42) / 0.46) * (0.42 + 0.58 * rays);
              }
              if ((Math.abs(nx) < 0.045 || Math.abs(ny) < 0.045) && r > 0.38 && r < 0.94) {
                lum = Math.max(lum, (1 - r) * 1.45);
              }
              var ox = nx - 0.08 * Math.cos(spin);
              var oy = ny - 0.08 * Math.sin(spin);
              if (r <= 0.36 && Math.sqrt(ox * ox + oy * oy) > 0.29) {
                lum += 0.9;
              }
            } else {
              var sx = x;
              var sy = y;
              var extra = 0;
              var mul = 1;

              if (ctrl.key === 'sword') {
                var absX = Math.abs(nx);
                var amp = ctrl.hovered ? 7.5 : 4.2;
                if (absX > 0.14 && ny < 0.28) {
                  var wf = (absX - 0.14) * 1.35;
                  sy += Math.sin(phase * (ctrl.hovered ? 2 : 1)) * amp * wf;
                  sx -= (nx > 0 ? 1 : -1) * Math.sin(phase) * 2.2 * wf;
                } else {
                  sy += Math.sin(phase) * 1.4;
                }
                var gleam = -0.9 + tNorm * 2.2;
                var dg = Math.abs((ny * 0.85 + nx * 0.2) - gleam);
                if (dg < 0.16 && absX < 0.24) {
                  extra += (1 - dg / 0.16) * (ctrl.hovered ? 0.95 : 0.6);
                }
              } else if (ctrl.key === 'eye') {
                var blink = 0;
                if (ctrl.hovered) {
                  if (tNorm > 0.82) blink = Math.sin(((tNorm - 0.82) / 0.18) * Math.PI);
                } else if (tNorm > 0.74) {
                  blink = Math.sin(((tNorm - 0.74) / 0.26) * Math.PI);
                }
                blink *= blink;
                var open = Math.max(0.07, 1 - blink * 0.95);
                if (Math.abs(ny) < 0.62) {
                  sy = gs * 0.5 + (y - gs * 0.5) / open;
                }
                var ir = Math.sqrt(nx * nx + ny * ny);
                if (ir < 0.38) {
                  var gx = ctrl.hovered ? lookX * 5.2 : Math.sin(phase) * 2.6;
                  var gy = ctrl.hovered ? lookY * 3.4 : 0;
                  sx -= gx * (1 - ir / 0.38);
                  sy -= gy * (1 - ir / 0.38);
                }
              } else if (ctrl.key === 'bust') {
                sy += Math.sin(phase) * 1.4;
                var sweep = Math.cos(phase + (ctrl.hovered ? lookX * 1.5 : 0));
                mul = 0.85 + 0.38 * Math.max(0, nx * sweep + 0.35);
                var rad = Math.sqrt(nx * nx + ny * ny);
                var ba = Math.atan2(ny, nx);
                if (rad > 0.74 && rad < 0.84 && Math.sin(ba * 6 - phase * 2) > 0.35) {
                  extra += ctrl.hovered ? 0.82 : 0.45;
                }
              } else if (ctrl.key === 'skull') {
                var tilt = Math.sin(phase) * (ctrl.hovered ? 0.11 : 0.055);
                var cx = x - gs * 0.5;
                var cy = y - gs * 0.5;
                sx = gs * 0.5 + cx * Math.cos(tilt) - cy * Math.sin(tilt);
                sy = gs * 0.5 + cx * Math.sin(tilt) + cy * Math.cos(tilt);
                if (ny > 0.18) {
                  var chatter = Math.max(0, Math.sin(phase * (ctrl.hovered ? 4 : 2))) * (ctrl.hovered ? 4.8 : 2.5);
                  sy -= chatter * Math.min(1, (ny - 0.18) * 3);
                }
              } else if (ctrl.key === 'knight') {
                sy += Math.sin(phase) * 1.3;
                if (ny > -0.20 && ny < -0.05 && nx > -0.14 && nx < 0.46) {
                  var spX = -0.14 + tNorm * 0.60;
                  var ds = Math.abs(nx - spX) + Math.abs(ny + 0.12) * 3.2;
                  if (ds < 0.11) extra += (1 - ds / 0.11) * 0.95;
                }
                mul = 0.9 + 0.22 * Math.sin(phase - ny * 2.2);
              }

              lum = sampleGrid(ctrl.lumGrid, gs, sx, sy) * mul + extra;
            }

            if (ctrl.burst > 0.05) {
              var rr = Math.sqrt(nx * nx + ny * ny);
              var ringPos = (1.35 - ctrl.burst) * 1.1;
              if (Math.abs(rr - ringPos) < 0.12) {
                lum += 0.65 * ctrl.burst;
              }
            }

            if (lum > sampleThreshold(x, y, ctrl.frameIdx)) {
              ctx.fillRect(pad + x, pad + y, 1, 1);
            }
          }
        }

        if (ctrl.hovered) {
          var orbitA = now * 0.0028;
          drawMiniCross(ctx, Math.round(48 + Math.cos(orbitA) * 41), Math.round(48 + Math.sin(orbitA) * 41));
          drawMiniX(ctx, Math.round(48 + Math.cos(orbitA + Math.PI) * 41), Math.round(48 + Math.sin(orbitA + Math.PI) * 41));
        }

        for (var sp = ctrl.sparks.length - 1; sp >= 0; sp--) {
          var sk = ctrl.sparks[sp];
          sk.x += sk.vx * k;
          sk.y += sk.vy * k;
          sk.life -= 0.032 * k;
          if (sk.life <= 0) {
            ctrl.sparks.splice(sp, 1);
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
    }

    requestAnimationFrame(renderButtons);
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

  function initCvSigils() {
    var canvases = document.querySelectorAll('.cv-sigil-canvas[data-cv-sigil]');
    if (!canvases.length) return;
    var items = [];

    canvases.forEach(function (cvs) {
      var sz = 160;
      cvs.width = sz;
      cvs.height = sz;
      var ctx = cvs.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      items.push({
        cvs: cvs,
        ctx: ctx,
        sz: sz,
        mode: cvs.getAttribute('data-cv-sigil'),
        visible: false,
        phase: Math.random() * Math.PI * 2
      });
    });

    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        for (var i = 0; i < items.length; i++) {
          if (items[i].cvs === entry.target) {
            items[i].visible = entry.isIntersecting;
          }
        }
      });
    }, { threshold: 0.05 });

    items.forEach(function (it) { obs.observe(it.cvs); });

    function tick(now) {
      requestAnimationFrame(tick);
      var t = now * 0.001;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it.visible) continue;
        var ctx = it.ctx;
        var sz = it.sz;
        var half = sz * 0.5;
        ctx.clearRect(0, 0, sz, sz);
        ctx.fillStyle = '#ffffff';

        var step = 2;
        for (var y = 0; y < sz; y += step) {
          var ny = (y / sz) * 2 - 1;
          for (var x = 0; x < sz; x += step) {
            var nx = (x / sz) * 2 - 1;
            var r = Math.sqrt(nx * nx + ny * ny);
            var a = Math.atan2(ny, nx);
            var lum = 0;

            if (it.mode === 'signal') {
              // Animated gothic compass & waveform bars
              if (Math.abs(r - 0.72) < 0.03 && Math.sin(a * 12 + t * 0.65 + it.phase) > -0.1) lum = 0.85;
              if (Math.abs(r - 0.44) < 0.025 && Math.cos(a * 8 - t * 0.9) > 0.05) lum = 0.72;
              if ((Math.abs(nx) < 0.022 || Math.abs(ny) < 0.022) && r < 0.88 && r > 0.14) lum = Math.max(lum, (1 - r) * 0.95);
              var waveY = Math.sin(nx * 6.5 - t * 1.45 + it.phase) * 0.24;
              if (Math.abs(ny - waveY) < 0.035 && r < 0.68) lum = Math.max(lum, 0.9);
            } else {
              // Orbiting celestial seal with rotating diamond ring
              if (Math.abs(r - 0.68) < 0.028 && Math.sin(a * 16 - t * 0.55 + it.phase) > 0.0) lum = 0.82;
              var rotA = a + t * 0.35;
              var diamond = Math.abs(Math.cos(rotA) * r) + Math.abs(Math.sin(rotA) * r);
              if (Math.abs(diamond - 0.52) < 0.032) lum = Math.max(lum, 0.88);
              if (r < 0.16) lum = Math.max(lum, (1 - r / 0.16) * 0.95);
              for (var k = 0; k < 2; k++) {
                var oa = t * 0.7 + k * Math.PI;
                var ox = Math.cos(oa) * 0.68;
                var oy = Math.sin(oa) * 0.68;
                if (Math.abs(nx - ox) + Math.abs(ny - oy) < 0.11) lum = 1.0;
              }
            }

            if (lum > (BAYER8[(y >> 1) & 7][(x >> 1) & 7] + 0.5) / 64) {
              ctx.fillRect(x, y, step, step);
            }
          }
        }
      }
    }

    requestAnimationFrame(tick);
  }

  function initMoonLiveCanvas() {
    var cvs = document.getElementById('moon-live-canvas');
    if (!cvs) return;
    var fallback = cvs.parentElement.querySelector('.moon-fallback-img');
    var sz = 200;
    cvs.width = sz;
    cvs.height = sz;
    var ctx = cvs.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    var imgData = ctx.createImageData(sz, sz);
    var dst = imgData.data;

    function hash2(x, y) {
      var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
      return s - Math.floor(s);
    }

    function snoise(x, y) {
      var ix = Math.floor(x);
      var iy = Math.floor(y);
      var fx = x - ix;
      var fy = y - iy;
      var ux = fx * fx * (3 - 2 * fx);
      var uy = fy * fy * (3 - 2 * fy);
      var a = hash2(ix, iy);
      var b = hash2(ix + 1, iy);
      var c = hash2(ix, iy + 1);
      var d = hash2(ix + 1, iy + 1);
      return (a + (b - a) * ux) + (c - a) * uy + (a - b - c + d) * ux * uy;
    }

    function fbm(x, y) {
      return 0.5 * snoise(x, y) + 0.25 * snoise(x * 2.05, y * 2.05) + 0.125 * snoise(x * 4.2, y * 4.2);
    }

    var visible = true;
    var obs = new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
    }, { threshold: 0.02 });
    obs.observe(cvs);

    var mounted = false;
    var lastFrame = 0;

    function drawMoon(now) {
      requestAnimationFrame(drawMoon);
      if (!visible || (now - lastFrame < 75)) return;
      lastFrame = now;

      if (!mounted) {
        mounted = true;
        if (fallback) fallback.style.opacity = '0';
      }

      var phase = (now * 0.001 * 0.55) % (Math.PI * 2);
      var shadowOffX = Math.cos(phase) * 0.24 + 0.16;
      var shadowOffY = Math.sin(phase) * 0.06 - 0.05;
      var ca2 = Math.cos(-phase * 0.5);
      var sa2 = Math.sin(-phase * 0.5);

      var sinP = Math.sin(phase);
      var oa1 = phase + 0.4;
      var o1x = Math.cos(oa1) * 0.75;
      var o1y = Math.sin(oa1) * 0.75;
      var oa2 = phase + Math.PI + 0.4;
      var o2x = Math.cos(oa2) * 0.75;
      var o2y = Math.sin(oa2) * 0.75;
      var ob1 = -phase * 2 + 1.1;
      var d1x = Math.cos(ob1) * 0.62;
      var d1y = Math.sin(ob1) * 0.62;
      var ob2 = -phase * 2 + Math.PI + 1.1;
      var d2x = Math.cos(ob2) * 0.62;
      var d2y = Math.sin(ob2) * 0.62;

      var moonR = 0.44;
      for (var y = 0; y < sz; y++) {
        var ny = (y / sz) * 2 - 1;
        var rowB = y & 7;
        for (var x = 0; x < sz; x++) {
          var nx = (x / sz) * 2 - 1;
          var r = Math.sqrt(nx * nx + ny * ny);
          var a = Math.atan2(ny, nx);
          var lum = 0;

          if (r < moonR) {
            var z = Math.sqrt(Math.max(0, moonR * moonR - r * r));
            var u = (nx / moonR) * 2.8 + sinP * 0.22;
            var v = (ny / moonR) * 2.8;
            var surface = fbm(u + 4.1, v + 2.3);
            var crater = 0.58 + 0.48 * surface;
            var dx = nx - shadowOffX;
            var dy = ny - shadowOffY;
            var sr = Math.sqrt(dx * dx + dy * dy);
            var lit = (sr - 0.34) / 0.17;
            if (lit < 0) lit = 0;
            if (lit > 1) lit = 1;
            lit = lit * lit * (3 - 2 * lit);
            var sphereShade = Math.max(0.18, z / moonR);
            var rim = (r > moonR - 0.032) ? 0.62 * (0.35 + 0.65 * lit) : 0;
            lum = Math.max(lit * crater * (0.45 + 0.65 * sphereShade), rim);
            if (surface < 0.42 && lit > 0.15) lum *= 0.68;
          }

          if (Math.abs(r - 0.62) < 0.012 && Math.sin(a * 24 - phase * 2) > -0.15) {
            lum = Math.max(lum, 0.75);
          }
          if (Math.abs(r - 0.75) < 0.01 && Math.sin(a * 16 + phase) > 0.05) {
            lum = Math.max(lum, 0.62);
          }

          var rx = nx * ca2 - ny * sa2;
          var ry = nx * sa2 + ny * ca2;
          if (r > moonR + 0.05 && r < 0.86 && (Math.abs(rx) < 0.011 || Math.abs(ry) < 0.011)) {
            var fade = 1 - (r - moonR) / 0.42;
            if (fade > 0) lum = Math.max(lum, fade * 0.85);
          }

          var ex = nx * 0.92 + ny * 0.39;
          var ey = (-nx * 0.39 + ny * 0.92) * 2.55;
          var er = Math.sqrt(ex * ex + ey * ey);
          if (Math.abs(er - 0.68) < 0.016 && (r >= moonR || ey > 0)) {
            lum = Math.max(lum, 0.84);
          }

          var s1x = Math.abs(nx - o1x); var s1y = Math.abs(ny - o1y);
          if (s1x + s1y < 0.055 || (s1x < 0.012 && s1y < 0.11) || (s1y < 0.012 && s1x < 0.11)) lum = 1;
          var s2x = Math.abs(nx - o2x); var s2y = Math.abs(ny - o2y);
          if (s2x + s2y < 0.055 || (s2x < 0.012 && s2y < 0.11) || (s2y < 0.012 && s2x < 0.11)) lum = 1;
          if (Math.abs(nx - d1x) + Math.abs(ny - d1y) < 0.034) lum = 0.95;
          if (Math.abs(nx - d2x) + Math.abs(ny - d2y) < 0.034) lum = 0.95;

          if (r >= moonR && r < 0.56) {
            var glow = 1 - (r - moonR) / 0.12;
            lum = Math.max(lum, glow * glow * 0.28);
          }

          var thr = (BAYER8[rowB][x & 7] + 0.5) / 64;
          var idx = (y * sz + x) * 4;
          if (lum > thr) {
            dst[idx] = 255; dst[idx + 1] = 255; dst[idx + 2] = 255; dst[idx + 3] = 255;
          } else {
            dst[idx] = 0; dst[idx + 1] = 0; dst[idx + 2] = 0; dst[idx + 3] = 0;
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }

    requestAnimationFrame(drawMoon);
  }

  function initEyeSteppedBlink() {
    var cvs = document.getElementById('eye-live-canvas');
    if (!cvs) return;
    var fallback = cvs.parentElement.querySelector('.eye-fallback-img');
    var sz = 280;
    cvs.width = sz;
    cvs.height = sz;
    var ctx = cvs.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    var img = new Image();
    img.onload = function () {
      var off = document.createElement('canvas');
      off.width = sz;
      off.height = sz;
      var octx = off.getContext('2d');
      octx.imageSmoothingEnabled = false;
      octx.clearRect(0, 0, sz, sz);
      octx.drawImage(img, 0, 0, sz, sz);
      var srcData = octx.getImageData(0, 0, sz, sz).data;

      // Pre-render exact 4 stepped blink frames preserving the ORIGINAL eye design intact + extra Bayer 8x8 dithering!
      // Frame openness: 1.0 (open), 0.58 (half-blink), 0.24 (nearly shut), 0.09 (closed slit)
      var openLevels = [1.0, 0.58, 0.24, 0.09];
      var frames = openLevels.map(function (open) {
        var fc = document.createElement('canvas');
        fc.width = sz;
        fc.height = sz;
        var fctx = fc.getContext('2d');
        var out = fctx.createImageData(sz, sz);
        var dst = out.data;
        var halfY = sz * 0.50;

        for (var y = 0; y < sz; y++) {
          var ny = (y - halfY) / (sz * 0.5);
          // Stepped vertical squash around eye centerline keeps exact original lashes, iris & contours intact!
          var sy = Math.round(halfY + (y - halfY) / open);
          if (sy < 0 || sy >= sz) continue;
          var rowB = y & 7;

          for (var x = 0; x < sz; x++) {
            var nx = (x / sz) * 2 - 1;
            var sIdx = (sy * sz + x) * 4;
            var sA = srcData[sIdx + 3];
            if (sA === 0) continue;

            var bVal = (BAYER8[rowB][x & 7] + 0.5) / 64;
            var isWhite = srcData[sIdx] > 128;

            // Subtle extra Bayer 8x8 dithering along outer edge & eyelid crease (preserving crisp original eye!)
            var radial = Math.sqrt(nx * nx + ny * ny * 1.6);
            var keep = true;
            if (radial > 0.72 && (bVal > 0.72)) keep = false;
            if (isWhite && radial > 0.55 && bVal > 0.84) isWhite = false;
            // Subtle crisp dithering grain on blink mid-frames
            if (open < 1.0 && bVal > 0.82 && Math.abs(ny) < 0.28) isWhite = false;
            // Crisp dark eyelid slit line when almost closed
            if (open <= 0.12 && Math.abs(ny) < 0.025 && Math.abs(nx) < 0.56) isWhite = true;

            if (!keep) continue;
            var dIdx = (y * sz + x) * 4;
            if (isWhite) {
              dst[dIdx] = 255; dst[dIdx + 1] = 255; dst[dIdx + 2] = 255; dst[dIdx + 3] = 255;
            } else {
              dst[dIdx] = 0; dst[dIdx + 1] = 0; dst[dIdx + 2] = 0; dst[dIdx + 3] = 255;
            }
          }
        }
        fctx.putImageData(out, 0, 0);
        return fc;
      });

      if (fallback) fallback.style.opacity = '0';

      // Hand-animated low-frame-count stop-motion blink sequence:
      // holds wide open calmly, then blinks in discrete stepped frames [0 -> 1 -> 2 -> 3 -> 2 -> 1 -> 0]
      var seq = [
        { f: 0, ms: 2600 },
        { f: 1, ms: 130 },
        { f: 2, ms: 110 },
        { f: 3, ms: 160 },
        { f: 2, ms: 110 },
        { f: 1, ms: 130 },
        { f: 0, ms: 1400 },
        { f: 1, ms: 130 },
        { f: 3, ms: 150 },
        { f: 1, ms: 130 }
      ];
      var stepIdx = 0;

      function playNext() {
        var step = seq[stepIdx];
        ctx.clearRect(0, 0, sz, sz);
        ctx.drawImage(frames[step.f], 0, 0);
        stepIdx = (stepIdx + 1) % seq.length;
        setTimeout(playNext, step.ms);
      }
      playNext();
    };
    img.src = 'assets/sculpture_eye.png';
  }

  initMonochromeRain();
  initHeroDitherParticles();
  initShatterTexts();
  initInteractiveButtons();
  initSculptureOrnaments();
  initCvSigils();
  initMoonLiveCanvas();
  initEyeSteppedBlink();
  initCursorDitherTrail();
  initPixelDissolveTransitions();
  initCopyMailButton();
})();
