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

  function sampleDitherThreshold(x, y, frameShift) {
    var fs = frameShift || 0;
    if (currentDitherMode === 0) {
      return (BAYER8[(y + (fs & 1)) & 7][(x + ((fs >> 1) & 1)) & 7] + 0.5) / 64;
    } else if (currentDitherMode === 1) {
      var rx = (x * 0.7071 - y * 0.7071) / 3.4;
      var ry = (x * 0.7071 + y * 0.7071) / 3.4;
      var fx = rx - Math.floor(rx) - 0.5;
      var fy = ry - Math.floor(ry) - 0.5;
      return Math.min(0.98, Math.max(0.02, Math.sqrt(fx * fx + fy * fy) * 1.38));
    } else {
      var line = ((y + fs) % 3) / 3.0;
      var b = (BAYER8[y & 7][x & 7] + 0.5) / 64;
      return line * 0.62 + b * 0.38;
    }
  }

  var pointer = {
    x: window.innerWidth * 0.5,
    y: window.innerHeight * 0.4,
    vx: 0,
    vy: 0,
    active: false,
    lastMoveAt: 0
  };

  window.addEventListener('pointermove', function (e) {
    pointer.vx = e.clientX - pointer.x;
    pointer.vy = e.clientY - pointer.y;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
    pointer.lastMoveAt = performance.now();
  }, { passive: true });

  var assets = window.MINTSUKICHI_ASSETS || {};
  var loadedImages = {};

  function loadAssetImage(key, field, fallbackUrl, cb) {
    var cacheKey = key + ':' + field;
    if (loadedImages[cacheKey]) {
      cb(loadedImages[cacheKey]);
      return;
    }
    var img = new Image();
    img.onload = function () {
      loadedImages[cacheKey] = img;
      cb(img);
    };
    if (assets[key] && assets[key][field]) {
      img.src = assets[key][field];
    } else if (fallbackUrl) {
      img.src = fallbackUrl;
    }
  }

  function initHeroDitherParticles() {
    var canvas = document.getElementById('hero-particles');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var particles = [];
    var embers = [];
    var dpr = 2;
    var logicalW = 0;
    var logicalH = 0;
    var startTime = performance.now();

    var cachedOffscreen = null;
    var cachedRect = { left: 0, top: 0, width: 0, height: 0, bottom: 0 };
    var allSettled = false;

    function updateHeroRect() {
      var r = canvas.getBoundingClientRect();
      cachedRect.left = r.left;
      cachedRect.top = r.top;
      cachedRect.width = r.width;
      cachedRect.height = r.height;
      cachedRect.bottom = r.bottom;
    }

    function buildParticles(animateEntrance) {
      var rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      cachedRect.left = rect.left;
      cachedRect.top = rect.top;
      cachedRect.width = rect.width;
      cachedRect.height = rect.height;
      cachedRect.bottom = rect.bottom;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      logicalW = Math.floor(rect.width * dpr);
      logicalH = Math.floor(rect.height * dpr);
      canvas.width = logicalW;
      canvas.height = logicalH;
      ctx.imageSmoothingEnabled = false;

      var off = document.createElement('canvas');
      off.width = logicalW;
      off.height = logicalH;
      var octx = off.getContext('2d');
      octx.clearRect(0, 0, logicalW, logicalH);

      var text = 'MINTSUKICHI';
      var isCompact = rect.width < 560;
      var step = logicalW >= 1800 ? 2 : 1;
      var fontSize = Math.floor(Math.min(logicalW * (isCompact ? 0.135 : 0.122), logicalH * 0.68));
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
      var centerX = Math.floor(logicalW * 0.5);
      var centerY = Math.floor(logicalH * 0.52);
      octx.fillText(text, centerX, centerY);

      cachedOffscreen = off;

      var imgData = octx.getImageData(0, 0, logicalW, logicalH).data;
      var nextParticles = [];

      for (var y = 0; y < logicalH; y += step) {
        for (var x = 0; x < logicalW; x += step) {
          var idx = (y * logicalW + x) * 4;
          var alpha = imgData[idx + 3];
          if (alpha > 90) {
            var scatterAngle = Math.random() * Math.PI * 2;
            var scatterDist = (0.3 + Math.random() * 0.85) * logicalH;
            var sx = animateEntrance
              ? (x + Math.cos(scatterAngle) * scatterDist * 0.35 + (Math.random() - 0.5) * logicalW * 0.18)
              : x;
            var sy = animateEntrance
              ? (y - Math.abs(Math.sin(scatterAngle)) * scatterDist * 1.1 - Math.random() * logicalH * 0.65)
              : y;
            nextParticles.push({
              tx: x,
              ty: y,
              x: sx,
              y: sy,
              vx: 0,
              vy: 0,
              size: step
            });
          }
        }
      }
      particles = nextParticles;
      allSettled = !animateEntrance;

      embers = [];
      for (var e = 0; e < 32; e++) {
        embers.push({
          x: Math.random() * logicalW,
          y: centerY + (Math.random() - 0.5) * fontSize,
          vy: -(0.3 + Math.random() * 0.7) * dpr,
          vx: (Math.random() - 0.5) * 0.4 * dpr,
          size: Math.max(1, step),
          life: Math.random()
        });
      }
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        startTime = performance.now();
        buildParticles(true);
      });
    }
    buildParticles(true);

    window.addEventListener('scroll', updateHeroRect, { passive: true });
    var resizeTimer = null;
    var lastWidth = window.innerWidth;
    window.addEventListener('resize', function () {
      updateHeroRect();
      if (Math.abs(window.innerWidth - lastWidth) < 4) return;
      lastWidth = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        buildParticles(false);
      }, 100);
    });

    function renderHero(now) {
      requestAnimationFrame(renderHero);
      if (!particles.length) return;
      if (cachedRect.bottom < -120 || cachedRect.top > window.innerHeight + 120) return;

      var elapsed = (now - startTime) * 0.001;
      var mx = (pointer.x - cachedRect.left) * dpr;
      var my = (pointer.y - cachedRect.top) * dpr;
      var pointerFresh = pointer.active && (now - pointer.lastMoveAt < 260) &&
        mx >= -60 * dpr && mx <= logicalW + 60 * dpr &&
        my >= -60 * dpr && my <= logicalH + 60 * dpr;

      ctx.clearRect(0, 0, logicalW, logicalH);

      if (allSettled && !pointerFresh && cachedOffscreen && elapsed > 1.4) {
        ctx.drawImage(cachedOffscreen, 0, 0);
      } else {
        var repulseRadius = Math.max(46 * dpr, logicalW * 0.048);
        var repulseR2 = repulseRadius * repulseRadius;
        var moving = false;

        ctx.fillStyle = '#ffffff';
        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          var localT = elapsed - ((p.tx / Math.max(logicalW, 1)) * 0.42);
          if (localT < -0.15) { moving = true; continue; }

          if (localT < 0) {
            moving = true;
            if ((i & 3) === 0) {
              ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
            }
            continue;
          }

          var dx = p.tx - p.x;
          var dy = p.ty - p.y;
          var spring = Math.min(0.32, 0.1 + localT * 0.16);
          p.vx = (p.vx + dx * spring) * 0.7;
          p.vy = (p.vy + dy * spring) * 0.7;

          if (pointerFresh) {
            var pdx = p.x - mx;
            var pdy = p.y - my;
            var d2 = pdx * pdx + pdy * pdy;
            if (d2 < repulseR2 && d2 > 0.01) {
              var d = Math.sqrt(d2);
              var force = (1 - d / repulseRadius) * 5.6 * dpr;
              var quantAngle = Math.round(Math.atan2(pdy, pdx) * 4 / Math.PI) * (Math.PI / 4);
              p.vx += Math.cos(quantAngle) * force;
              p.vy += Math.sin(quantAngle) * force;
              moving = true;
            }
          }

          p.x += p.vx;
          p.y += p.vy;

          if (Math.abs(p.x - p.tx) < 0.45 && Math.abs(p.y - p.ty) < 0.45 && Math.abs(p.vx) < 0.2 && Math.abs(p.vy) < 0.2) {
            p.x = p.tx;
            p.y = p.ty;
            p.vx = 0;
            p.vy = 0;
          } else {
            moving = true;
          }

          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
        allSettled = !moving;
      }

      ctx.fillStyle = '#ffffff';
      for (var m = 0; m < embers.length; m++) {
        var em = embers[m];
        em.x += em.vx;
        em.y += em.vy;
        em.life -= 0.012;
        if (em.life <= 0) {
          var seedP = particles[(Math.random() * particles.length) | 0];
          em.x = seedP ? seedP.tx : Math.random() * logicalW;
          em.y = seedP ? seedP.ty : logicalH * 0.5;
          em.life = 1.0;
        }
        var bx = Math.abs(Math.round(em.x)) & 7;
        var by = Math.abs(Math.round(em.y)) & 7;
        if (em.life * 0.85 > (BAYER8[by][bx] + 0.5) / 64) {
          ctx.fillRect(Math.round(em.x), Math.round(em.y), em.size, em.size);
        }
      }
    }

    requestAnimationFrame(renderHero);
  }

  function initGifButtons() {
    var buttons = document.querySelectorAll('.gif-btn[data-emblem]');
    var controllers = [];

    buttons.forEach(function (btn) {
      var key = btn.getAttribute('data-emblem');
      var fallbackImg = btn.querySelector('.gif-fallback-img');
      if (fallbackImg && assets[key] && assets[key].gif) {
        fallbackImg.src = assets[key].gif;
      }

      var liveCanvas = document.createElement('canvas');
      liveCanvas.className = 'gif-live-canvas';
      liveCanvas.width = 96;
      liveCanvas.height = 96;
      var wrap = btn.querySelector('.gif-visual-wrap');
      if (!wrap) return;
      wrap.appendChild(liveCanvas);

      var lctx = liveCanvas.getContext('2d');
      lctx.imageSmoothingEnabled = false;

      var ctrl = {
        btn: btn,
        key: key,
        canvas: liveCanvas,
        ctx: lctx,
        lumGrid: null,
        gridSize: 72,
        hovered: false,
        burst: 0,
        phase: Math.random() * Math.PI * 2,
        sparks: [],
        lastStepTime: 0,
        frameIdx: Math.floor(Math.random() * 16)
      };

      if (key === 'eclipse') {
        ctrl.lumGrid = 'procedural-eclipse';
        btn.classList.add('has-live-canvas');
      } else {
        loadAssetImage(key, 'png', fallbackImg ? fallbackImg.getAttribute('src') : '', function (img) {
          var gs = ctrl.gridSize;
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
            glyph: Math.random() > 0.5 ? 'cross' : 'dot'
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
        spawnSparks(18);
      });

      controllers.push(ctrl);
    });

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

    function renderButtons(now) {
      requestAnimationFrame(renderButtons);

      for (var c = 0; c < controllers.length; c++) {
        var ctrl = controllers[c];
        if (!ctrl.lumGrid) continue;

        var stepInterval = ctrl.hovered ? 42 : 84;
        var needRedraw = (now - ctrl.lastStepTime >= stepInterval) || ctrl.sparks.length > 0 || ctrl.burst > 0.02;
        if (!needRedraw) continue;

        if (now - ctrl.lastStepTime >= stepInterval) {
          ctrl.frameIdx = (ctrl.frameIdx + 1) % 24;
          ctrl.lastStepTime = now;
        }

        ctrl.burst *= 0.88;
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

            var bThreshold = sampleDitherThreshold(x, y, ctrl.frameIdx);
            if (lum > bThreshold) {
              ctx.fillRect(pad + x, pad + y, 1, 1);
            }
          }
        }

        if (ctrl.hovered) {
          var orbitA = now * 0.0035;
          var ox1 = Math.round(48 + Math.cos(orbitA) * 41);
          var oy1 = Math.round(48 + Math.sin(orbitA) * 41);
          var ox2 = Math.round(48 + Math.cos(orbitA + Math.PI) * 41);
          var oy2 = Math.round(48 + Math.sin(orbitA + Math.PI) * 41);
          drawMiniCross(ctx, ox1, oy1);
          drawMiniX(ctx, ox2, oy2);
        }

        for (var sp = ctrl.sparks.length - 1; sp >= 0; sp--) {
          var sk = ctrl.sparks[sp];
          sk.x += sk.vx;
          sk.y += sk.vy;
          sk.life -= 0.055;
          if (sk.life <= 0) {
            ctrl.sparks.splice(sp, 1);
            continue;
          }
          var px = Math.round(sk.x);
          var py = Math.round(sk.y);
          if (sk.glyph === 'cross' && sk.life > 0.45) {
            drawMiniCross(ctx, px, py);
          } else {
            ctx.fillRect(px, py, 2, 2);
          }
        }
      }
    }

    requestAnimationFrame(renderButtons);
  }

  function initSculptureCanvases() {
    var stages = document.querySelectorAll('.sculpture-canvas[data-sculpture]');
    var items = [];

    stages.forEach(function (canvas) {
      var key = canvas.getAttribute('data-sculpture');
      var ctx = canvas.getContext('2d');
      var size = 320;
      canvas.width = size;
      canvas.height = size;
      ctx.imageSmoothingEnabled = false;

      var state = {
        canvas: canvas,
        ctx: ctx,
        key: key,
        size: size,
        srcData: null,
        outImgData: ctx.createImageData(size, size),
        baseCanvas: document.createElement('canvas'),
        baseRenderedMode: -1,
        baseRenderedReveal: -1,
        isVisible: false,
        reveal: 0,
        targetReveal: 0,
        phase: Math.random() * Math.PI * 2,
        hovered: false
      };
      state.baseCanvas.width = size;
      state.baseCanvas.height = size;
      state.baseCtx = state.baseCanvas.getContext('2d');
      state.baseCtx.imageSmoothingEnabled = false;

      canvas.parentElement.addEventListener('pointerenter', function () {
        state.hovered = true;
      });
      canvas.parentElement.addEventListener('pointerleave', function () {
        state.hovered = false;
      });

      loadAssetImage(key, 'png', 'assets/sculpture_' + key + '.png', function (img) {
        var off = document.createElement('canvas');
        off.width = size;
        off.height = size;
        var octx = off.getContext('2d');
        octx.imageSmoothingEnabled = false;
        octx.clearRect(0, 0, size, size);
        var pad = Math.floor(size * 0.07);
        octx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
        state.srcData = octx.getImageData(0, 0, size, size);
        state.baseRenderedMode = -1;
      });

      items.push(state);
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        items.forEach(function (st) {
          if (st.canvas === entry.target) {
            st.isVisible = entry.isIntersecting;
            st.targetReveal = entry.isIntersecting ? 1 : 0.12;
          }
        });
      });
    }, { threshold: 0.05 });

    items.forEach(function (st) {
      observer.observe(st.canvas);
    });

    function drawHalftoneCircle(ctx, cx, cy, radius, phaseOffset) {
      var r0 = Math.max(0, Math.floor(cx - radius));
      var r1 = Math.floor(cx + radius);
      var y0 = Math.max(0, Math.floor(cy - radius));
      var y1 = Math.floor(cy + radius);
      for (var y = y0; y <= y1; y += 3) {
        for (var x = r0; x <= r1; x += 3) {
          var dx = x - cx;
          var dy = y - cy;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d <= radius) {
            var wave = Math.sin(y * 0.25 + phaseOffset);
            if (((x + y) % 6 === 0) || wave > 0.45) {
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
      }
    }

    function drawBitmapZigZag(ctx, sx, sy, len) {
      for (var i = 0; i < len; i++) {
        var zy = (i % 8 < 4) ? (i % 4) : (4 - (i % 4));
        ctx.fillRect(sx + i, sy + zy, 1, 1);
      }
    }

    function drawBoldX(ctx, cx, cy, arm) {
      for (var i = -arm; i <= arm; i++) {
        ctx.fillRect(cx + i, cy + i, 2, 2);
        ctx.fillRect(cx + i, cy - i, 2, 2);
      }
    }

    function drawBoldPlus(ctx, cx, cy, arm) {
      ctx.fillRect(cx - arm, cy, arm * 2 + 1, 2);
      ctx.fillRect(cx, cy - arm, 2, arm * 2 + 1);
    }

    function renderSculptures(now) {
      requestAnimationFrame(renderSculptures);
      var t = now * 0.001;

      for (var i = 0; i < items.length; i++) {
        var st = items[i];
        if (!st.srcData || !st.isVisible) continue;

        st.reveal += (st.targetReveal - st.reveal) * 0.08;
        if (st.targetReveal === 1 && st.reveal > 0.992) st.reveal = 1;

        var ctx = st.ctx;
        var sz = st.size;
        var floatY = Math.round(Math.sin(t * 1.35 + st.phase) * 3);
        var needRebuild = (st.baseRenderedMode !== currentDitherMode) ||
                          (Math.abs(st.baseRenderedReveal - st.reveal) > 0.006);

        if (needRebuild) {
          var out = st.outImgData;
          var src = st.srcData.data;
          var dst = out.data;
          dst.fill(0);

          for (var y = 0; y < sz; y++) {
            for (var x = 0; x < sz; x++) {
              var sIdx = (y * sz + x) * 4;
              if (src[sIdx + 3] === 0) continue;

              var bVal = (BAYER8[y & 7][x & 7] + 0.5) / 64;
              if (st.reveal <= bVal) continue;

              var isWhite = src[sIdx] > 128;
              if (currentDitherMode === 1 && isWhite) {
                if (((x + y) % 3) === 1 && bVal > 0.62) isWhite = false;
              } else if (currentDitherMode === 2 && isWhite) {
                if ((y % 3) === 2 && bVal > 0.48) isWhite = false;
              }

              var c = isWhite ? 255 : 0;
              dst[sIdx] = c;
              dst[sIdx + 1] = c;
              dst[sIdx + 2] = c;
              dst[sIdx + 3] = 255;
            }
          }
          st.baseCtx.putImageData(out, 0, 0);
          st.baseRenderedMode = currentDitherMode;
          st.baseRenderedReveal = st.reveal;
        }

        ctx.clearRect(0, 0, sz, sz);
        ctx.drawImage(st.baseCanvas, 0, floatY);

        if (st.hovered && pointer.active && (now - pointer.lastMoveAt < 250)) {
          var rect = st.canvas.getBoundingClientRect();
          var mx = Math.round(((pointer.x - rect.left) / Math.max(rect.width, 1)) * sz);
          var my = Math.round(((pointer.y - rect.top) / Math.max(rect.height, 1)) * sz);
          var r = Math.floor(sz * 0.16);
          ctx.save();
          ctx.globalCompositeOperation = 'difference';
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(mx - r, my - r, r * 2, r * 2);
          ctx.restore();
        }

        if (st.reveal > 0.45) {
          ctx.fillStyle = '#ffffff';
          var driftA = Math.round(Math.sin(t * 0.9 + st.phase) * 5);
          var driftB = Math.round(Math.cos(t * 1.1 + st.phase) * 5);
          drawHalftoneCircle(ctx, 44, 54 + driftA, 22, t * 2.2);
          drawHalftoneCircle(ctx, sz - 42, sz - 66 - driftA, 26, -t * 1.8);
          drawBoldX(ctx, sz - 36 + driftB, 46, 5);
          drawBoldPlus(ctx, 34 - driftB, sz - 52, 5);
          drawBitmapZigZag(ctx, 18, 96 + driftA, 26);
          drawBitmapZigZag(ctx, sz - 52, sz - 34 + driftB, 28);
        }
      }
    }

    requestAnimationFrame(renderSculptures);
  }

  function initPixelDissolveTransitions() {
    var overlay = document.getElementById('pixel-dissolve-layer');
    if (!overlay) return;
    var ctx = overlay.getContext('2d');
    var activeTransition = null;

    function resizeOverlay() {
      var scale = 6;
      overlay.width = Math.ceil(window.innerWidth / scale);
      overlay.height = Math.ceil(window.innerHeight / scale);
      ctx.imageSmoothingEnabled = false;
    }

    window.addEventListener('resize', resizeOverlay);
    resizeOverlay();

    function triggerPixelTransition(onMidpoint) {
      activeTransition = {
        start: performance.now(),
        duration: 560,
        switched: false,
        onMidpoint: onMidpoint
      };
    }

    function renderOverlay(now) {
      requestAnimationFrame(renderOverlay);
      if (!activeTransition) return;

      var progress = (now - activeTransition.start) / activeTransition.duration;
      if (progress >= 0.48 && !activeTransition.switched) {
        activeTransition.switched = true;
        if (activeTransition.onMidpoint) activeTransition.onMidpoint();
      }

      if (progress >= 1) {
        ctx.clearRect(0, 0, overlay.width, overlay.height);
        activeTransition = null;
        return;
      }

      var density = progress < 0.5 ? (progress * 2) : ((1 - progress) * 2);
      var w = overlay.width;
      var h = overlay.height;
      ctx.clearRect(0, 0, w, h);

      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          var b = (BAYER8[y & 7][x & 7] + 0.5) / 64;
          if (density > b) {
            var edgeSpark = Math.abs(density - b) < 0.075;
            ctx.fillStyle = edgeSpark ? '#ffffff' : '#000000';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }

    requestAnimationFrame(renderOverlay);

    var navBtns = document.querySelectorAll('[data-scroll-target]');
    navBtns.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var id = btn.getAttribute('data-scroll-target');
        var target = document.getElementById(id);
        if (!target) return;
        triggerPixelTransition(function () {
          target.scrollIntoView({ behavior: 'instant', block: 'start' });
        });
      });
    });

    var matrixBtn = document.getElementById('matrix-toggle-btn');
    var matrixLabel = document.getElementById('matrix-toggle-label');
    if (matrixBtn) {
      matrixBtn.addEventListener('click', function () {
        currentDitherMode = (currentDitherMode + 1) % ditherModes.length;
        if (matrixLabel) matrixLabel.textContent = ditherModes[currentDitherMode];
        triggerPixelTransition(function () {});
      });
    }
  }

  function initBitmapTextScrambleAndParallax() {
    var glyphs = '░▒▓█×+·:';
    var dissolveNodes = document.querySelectorAll('[data-dissolve]');

    function scrambleNode(el) {
      if (el.dataset.scrambled === '1') return;
      el.dataset.scrambled = '1';
      el.classList.add('is-revealed');

      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
      var textNodes = [];
      var n;
      while ((n = walker.nextNode())) {
        if (n.nodeValue.trim().length > 0) {
          textNodes.push({ node: n, finalStr: n.nodeValue });
        }
      }

      var step = 0;
      var totalSteps = 14;
      var timer = setInterval(function () {
        step++;
        var ratio = step / totalSteps;
        for (var i = 0; i < textNodes.length; i++) {
          var orig = textNodes[i].finalStr;
          if (step >= totalSteps) {
            textNodes[i].node.nodeValue = orig;
          } else {
            var out = '';
            for (var c = 0; c < orig.length; c++) {
              var ch = orig[c];
              if (ch === ' ' || ch === '\n' || c / orig.length < ratio) {
                out += ch;
              } else {
                out += glyphs[(c + step) % glyphs.length];
              }
            }
            textNodes[i].node.nodeValue = out;
          }
        }
        if (step >= totalSteps) clearInterval(timer);
      }, 28);
    }

    var textObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          scrambleNode(entry.target);
        }
      });
    }, { threshold: 0.2 });

    dissolveNodes.forEach(function (el) {
      textObserver.observe(el);
    });

    var chapters = ['inicio', 'obra', 'oficio', 'origen', 'contacto'];
    var parallaxData = [];
    var sectionOffsets = [];
    var navTriggers = document.querySelectorAll('[data-scroll-target]');
    var lastActiveId = '';
    var smoothY = window.scrollY;

    function measureLayout() {
      var scrollY = window.scrollY;
      parallaxData = [];
      var pNodes = document.querySelectorAll('[data-parallax]');
      for (var i = 0; i < pNodes.length; i++) {
        var el = pNodes[i];
        var prevT = el.style.transform;
        el.style.transform = 'translate3d(0,0,0)';
        var r = el.getBoundingClientRect();
        el.style.transform = prevT;
        parallaxData.push({
          el: el,
          speed: parseFloat(el.getAttribute('data-parallax')) || 0,
          centerDocY: r.top + scrollY + r.height * 0.5,
          lastShift: -99999
        });
      }

      sectionOffsets = [];
      for (var k = 0; k < chapters.length; k++) {
        var sec = document.getElementById(chapters[k]);
        if (sec) {
          sectionOffsets.push({
            id: chapters[k],
            topDocY: sec.offsetTop
          });
        }
      }
    }

    measureLayout();
    window.addEventListener('resize', measureLayout, { passive: true });
    window.addEventListener('load', measureLayout, { passive: true });

    function updateParallax() {
      requestAnimationFrame(updateParallax);
      var targetY = window.scrollY;
      var delta = targetY - smoothY;
      if (Math.abs(delta) < 0.25 && lastActiveId !== '') return;

      smoothY += delta * 0.16;
      if (Math.abs(targetY - smoothY) < 0.25) smoothY = targetY;

      var vh = window.innerHeight;
      var viewCenter = smoothY + vh * 0.5;

      for (var i = 0; i < parallaxData.length; i++) {
        var item = parallaxData[i];
        var shift = Math.round((item.centerDocY - viewCenter) * (-item.speed));
        if (shift !== item.lastShift) {
          item.lastShift = shift;
          item.el.style.transform = 'translate3d(0,' + shift + 'px,0)';
        }
      }

      var activeId = 'inicio';
      var nearBottom = (vh + targetY) >= (document.documentElement.scrollHeight - 48);
      if (nearBottom) {
        activeId = 'contacto';
      } else {
        for (var s = 0; s < sectionOffsets.length; s++) {
          if (sectionOffsets[s].topDocY - targetY <= vh * 0.52) {
            activeId = sectionOffsets[s].id;
          }
        }
      }
      if (activeId !== lastActiveId) {
        lastActiveId = activeId;
        for (var b = 0; b < navTriggers.length; b++) {
          var tid = navTriggers[b].getAttribute('data-scroll-target');
          if (tid === activeId) {
            navTriggers[b].classList.add('is-active');
          } else {
            navTriggers[b].classList.remove('is-active');
          }
        }
      }
    }

    requestAnimationFrame(updateParallax);
  }

  function initCursorDitherTrail() {
    var canvas = document.getElementById('cursor-dither-layer');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var dpr = 1;
    var drops = [];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.imageSmoothingEnabled = false;
    }
    window.addEventListener('resize', resize);
    resize();

    window.addEventListener('pointermove', function (e) {
      if (drops.length < 28) {
        drops.push({
          x: Math.round(e.clientX * dpr + (Math.random() - 0.5) * 8 * dpr),
          y: Math.round(e.clientY * dpr + (Math.random() - 0.5) * 8 * dpr),
          vx: Math.round((Math.random() - 0.5) * 1.4 * dpr),
          vy: Math.round((Math.random() - 0.5) * 1.4 * dpr),
          life: 0.75,
          size: dpr >= 1.5 ? 2 : 1
        });
      }
    }, { passive: true });

    function drawTrail() {
      requestAnimationFrame(drawTrail);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!pointer.active) return;

      ctx.fillStyle = '#ffffff';
      var cx = Math.round(pointer.x * dpr);
      var cy = Math.round(pointer.y * dpr);
      var s = dpr >= 1.5 ? 2 : 1;
      ctx.fillRect(cx - 5 * s, cy, 3 * s, s);
      ctx.fillRect(cx + 3 * s, cy, 3 * s, s);
      ctx.fillRect(cx, cy - 5 * s, s, 3 * s);
      ctx.fillRect(cx, cy + 3 * s, s, 3 * s);

      for (var i = drops.length - 1; i >= 0; i--) {
        var d = drops[i];
        d.x += d.vx;
        d.y += d.vy;
        d.life -= 0.04;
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
    }

    requestAnimationFrame(drawTrail);
  }

  function initCopyMailButton() {
    var copyBtn = document.getElementById('copy-mail-btn');
    var copyLabel = document.getElementById('copy-mail-label');
    if (!copyBtn || !copyLabel) return;

    copyBtn.addEventListener('click', function () {
      var email = 'rojoyamir.g@gmail.com';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).catch(function () {});
      }
      copyLabel.textContent = 'COPIADO';
      setTimeout(function () {
        copyLabel.textContent = 'COPIAR CORREO';
      }, 2200);
    });
  }

  function clampVal(v, mn, mx) {
    return v < mn ? mn : (v > mx ? mx : v);
  }

  function initMonochromeRain() {
    var canvas = document.getElementById('rain-layer');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var w = 0;
    var h = 0;
    var drops = [];
    var dpr = 1;

    function buildDrops() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.floor(window.innerWidth * dpr);
      h = Math.floor(window.innerHeight * dpr);
      canvas.width = w;
      canvas.height = h;
      ctx.imageSmoothingEnabled = false;

      var count = Math.min(220, Math.max(80, Math.floor(window.innerWidth / 8)));
      drops = [];
      for (var i = 0; i < count; i++) {
        var layer = i % 3;
        var speed = (layer === 0 ? 5.5 : (layer === 1 ? 9.5 : 14.5)) * dpr;
        var len = (layer === 0 ? 18 : (layer === 1 ? 30 : 48)) * dpr;
        drops.push({
          x: Math.random() * (w + 180 * dpr),
          y: Math.random() * h,
          len: len,
          speed: speed,
          drift: speed * 0.16,
          layer: layer,
          size: layer === 2 ? Math.max(1, Math.round(1.5 * dpr)) : Math.max(1, Math.round(dpr))
        });
      }
    }

    buildDrops();
    var rTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(rTimer);
      rTimer = setTimeout(buildDrops, 150);
    }, { passive: true });

    function drawRain() {
      requestAnimationFrame(drawRain);
      ctx.clearRect(0, 0, w, h);

      var mode = currentDitherMode;
      for (var i = 0; i < drops.length; i++) {
        var d = drops[i];
        var alpha = d.layer === 0 ? 0.22 : (d.layer === 1 ? 0.38 : 0.62);
        ctx.fillStyle = 'rgba(255,255,255,' + alpha + ')';

        var sx = Math.round(d.x);
        var sy = Math.round(d.y);

        if (mode === 1) {
          var stepY = Math.max(3, Math.round(4.5 * dpr));
          var segs = Math.max(3, Math.floor(d.len / stepY));
          for (var s = 0; s < segs; s++) {
            var t = s / segs;
            ctx.fillRect(Math.round(sx - t * d.len * 0.16), Math.round(sy + t * d.len), d.size, d.size);
          }
        } else {
          var strokeW = d.size;
          var segCount = mode === 0 ? 2 : 1;
          for (var k = 0; k < segCount; k++) {
            var segLen = Math.round(d.len / (mode === 0 ? 2.4 : 1));
            var t0 = k * (1 / segCount);
            var px0 = sx - t0 * d.len * 0.16;
            var py0 = sy + t0 * d.len;
            var steps = Math.max(2, Math.floor(segLen / Math.max(2, strokeW * 1.5)));
            for (var p = 0; p < steps; p++) {
              var pt = p / steps;
              ctx.fillRect(
                Math.round(px0 - pt * segLen * 0.16),
                Math.round(py0 + pt * segLen),
                strokeW,
                Math.ceil(segLen / steps) + 1
              );
            }
          }
        }

        d.y += d.speed;
        d.x -= d.drift;

        if (d.y > h + d.len) {
          d.y = -d.len - Math.random() * 80 * dpr;
          d.x = Math.random() * (w + 200 * dpr);
        } else if (d.x < -20 * dpr) {
          d.x = w + Math.random() * 140 * dpr;
        }
      }
    }

    requestAnimationFrame(drawRain);
  }

  initMonochromeRain();
  initHeroDitherParticles();
  initGifButtons();
  initSculptureCanvases();
  initPixelDissolveTransitions();
  initBitmapTextScrambleAndParallax();
  initCursorDitherTrail();
  initCopyMailButton();
})();
