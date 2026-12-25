(function () {
  var ditherModes = ['BAYER 8X8', 'HALFTONE', 'BITMAP'];
  var currentDitherMode = 0;

  function initMonochromeRain() {
    var canvas = document.getElementById('rain-layer');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var w = 0;
    var h = 0;
    var dpr = 1;
    var layers = [[], [], []];

    function buildDrops() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.floor(window.innerWidth * dpr);
      h = Math.floor(window.innerHeight * dpr);
      canvas.width = w;
      canvas.height = h;

      layers = [[], [], []];
      var total = Math.min(110, Math.max(48, Math.floor(window.innerWidth / 15)));
      for (var i = 0; i < total; i++) {
        var l = i % 3;
        var speed = (l === 0 ? 4.2 : (l === 1 ? 7.2 : 11.2)) * dpr;
        var len = (l === 0 ? 16 : (l === 1 ? 26 : 38)) * dpr;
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

    var alphas = [0.08, 0.13, 0.21];

    function drawRain() {
      requestAnimationFrame(drawRain);
      ctx.clearRect(0, 0, w, h);

      var isHalftone = currentDitherMode === 1;
      for (var l = 0; l < 3; l++) {
        var arr = layers[l];
        ctx.strokeStyle = 'rgba(255,255,255,' + alphas[l] + ')';
        ctx.lineWidth = l === 2 ? Math.max(1, dpr) : Math.max(0.8, dpr * 0.75);
        if (isHalftone) {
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
          d.y += d.speed;
          d.x -= d.drift;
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

  function initHeroWordmark() {
    var canvas = document.getElementById('hero-particles');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var logicalW = 0;
    var logicalH = 0;
    var dpr = 1;
    var cachedOff = null;
    var particles = [];
    var rafId = null;
    var startedAt = 0;

    function renderWordmarkCanvas() {
      var rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      logicalW = Math.floor(rect.width * dpr);
      logicalH = Math.floor(rect.height * dpr);
      canvas.width = logicalW;
      canvas.height = logicalH;

      var off = document.createElement('canvas');
      off.width = logicalW;
      off.height = logicalH;
      var octx = off.getContext('2d');
      var text = 'MINTSUKICHI';
      var isCompact = rect.width < 560;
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
      octx.fillText(text, Math.floor(logicalW * 0.5), Math.floor(logicalH * 0.52));
      cachedOff = off;
    }

    function drawStatic() {
      if (!cachedOff) return;
      ctx.clearRect(0, 0, logicalW, logicalH);
      ctx.drawImage(cachedOff, 0, 0);
    }

    function startEntrance() {
      renderWordmarkCanvas();
      if (!cachedOff) return;

      var offCtx = cachedOff.getContext('2d');
      var data = offCtx.getImageData(0, 0, logicalW, logicalH).data;
      var step = logicalW >= 1800 ? 4 : (logicalW >= 900 ? 3 : 2);
      particles = [];

      for (var y = 0; y < logicalH; y += step) {
        for (var x = 0; x < logicalW; x += step) {
          if (data[(y * logicalW + x) * 4 + 3] > 100) {
            particles.push({
              tx: x,
              ty: y,
              sx: x + (Math.random() - 0.5) * logicalW * 0.14,
              sy: y - Math.random() * logicalH * 0.75,
              s: step
            });
          }
        }
      }

      startedAt = performance.now();
      var duration = 680;

      function tick(now) {
        var t = (now - startedAt) / duration;
        if (t >= 1) {
          drawStatic();
          particles = [];
          rafId = null;
          return;
        }
        var ease = 1 - Math.pow(1 - t, 3);
        ctx.clearRect(0, 0, logicalW, logicalH);
        ctx.fillStyle = '#ffffff';
        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          var px = p.sx + (p.tx - p.sx) * ease;
          var py = p.sy + (p.ty - p.sy) * ease;
          ctx.fillRect(px, py, p.s, p.s);
        }
        rafId = requestAnimationFrame(tick);
      }

      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tick);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(startEntrance);
    } else {
      startEntrance();
    }

    var lastW = window.innerWidth;
    var rTimer = null;
    window.addEventListener('resize', function () {
      if (Math.abs(window.innerWidth - lastW) < 4) return;
      lastW = window.innerWidth;
      clearTimeout(rTimer);
      rTimer = setTimeout(function () {
        if (rafId) cancelAnimationFrame(rafId);
        renderWordmarkCanvas();
        drawStatic();
      }, 150);
    }, { passive: true });
  }

  function initNavigation() {
    var navBtns = document.querySelectorAll('[data-scroll-target]');
    navBtns.forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var id = btn.getAttribute('data-scroll-target');
        var target = document.getElementById(id);
        if (target) {
          target.scrollIntoView({ behavior: 'auto', block: 'start' });
        }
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
  }

  function initMatrixToggle() {
    var btn = document.getElementById('matrix-toggle-btn');
    var label = document.getElementById('matrix-toggle-label');
    if (!btn) return;
    btn.addEventListener('click', function () {
      currentDitherMode = (currentDitherMode + 1) % ditherModes.length;
      if (label) label.textContent = ditherModes[currentDitherMode];
      document.body.classList.remove('mode-halftone', 'mode-bitmap');
      if (currentDitherMode === 1) document.body.classList.add('mode-halftone');
      if (currentDitherMode === 2) document.body.classList.add('mode-bitmap');
    });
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

  initMonochromeRain();
  initHeroWordmark();
  initNavigation();
  initMatrixToggle();
  initCopyMailButton();
})();
