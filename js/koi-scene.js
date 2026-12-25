(function () {
  var canvas = document.getElementById('koi-webgl');
  if (!canvas || typeof THREE === 'undefined') return;

  var isMobile = window.innerWidth < 768;
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: false,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
      depth: false,
      stencil: false
    });
  } catch (err) {
    return;
  }

  renderer.setClearColor(0x000000, 0);

  var scene = new THREE.Scene();
  var camera = new THREE.OrthographicCamera(0, 1, 1, 0, -200, 200);
  camera.position.z = 100;

  var vw = window.innerWidth;
  var vh = window.innerHeight;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  function updateSize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    isMobile = vw < 768;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(vw, vh, false);
    camera.left = 0;
    camera.right = vw;
    camera.top = 0;
    camera.bottom = vh;
    camera.updateProjectionMatrix();
  }
  updateSize();

  // ---- Shared GLSL Bayer 8x8 + Noise helpers ----
  var glslNoise = [
    'float bayer2(vec2 a) {',
    '  a = floor(a);',
    '  return fract(a.x * 0.5 + a.y * a.y * 0.75);',
    '}',
    'float bayer8(vec2 a) {',
    '  return (bayer2(0.25 * a) * 0.25 + bayer2(0.5 * a)) * 0.25 + bayer2(a);',
    '}',
    'float hash21(vec2 p) {',
    '  vec3 p3 = fract(vec3(p.xyx) * 0.1031);',
    '  p3 += dot(p3, p3.yzx + 33.33);',
    '  return fract((p3.x + p3.y) * p3.z);',
    '}',
    'float vnoise(vec2 p) {',
    '  vec2 i = floor(p);',
    '  vec2 f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),',
    '             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);',
    '}',
    'float fbm3(vec2 p) {',
    '  float v = 0.0; float a = 0.5;',
    '  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);',
    '  for (int i = 0; i < 3; i++) {',
    '    v += a * vnoise(p);',
    '    p = rot * p * 2.05 + vec2(11.3, 27.1);',
    '    a *= 0.5;',
    '  }',
    '  return v;',
    '}'
  ].join('\n');

  // ---- Koi Body & Tail Custom Shader ----
  var bodyVert = [
    'attribute float aSide;',
    'attribute float aAlong;',
    'varying vec2 vUv;',
    'varying float vSide;',
    'varying float vAlong;',
    'void main() {',
    '  vUv = uv;',
    '  vSide = aSide;',
    '  vAlong = aAlong;',
    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
    '}'
  ].join('\n');

  var bodyFrag = [
    'precision highp float;',
    'varying vec2 vUv;',
    'varying float vSide;',
    'varying float vAlong;',
    'uniform float uTime;',
    'uniform float uSeed;',
    'uniform float uVariety;',
    'uniform float uLifeAlpha;',
    'uniform float uDepthFade;',
    'uniform float uTurnGlint;',
    'uniform float uDitherScale;',
    'uniform float uTexLoaded;',
    'uniform sampler2D uRefTex;',
    glslNoise,
    'void main() {',
    '  float s = vAlong;',
    '  float side = vSide;',
    '  float absSide = abs(side);',
    '  vec2 pixCoord = floor(gl_FragCoord.xy / max(uDitherScale, 1.0));',
    '  float bayer = bayer8(pixCoord);',
    '',
    '  // Tail fork & flowing butterfly caudal silhouette (s > 0.72)',
    '  float isTail = smoothstep(0.71, 0.75, s);',
    '  float tailT = clamp((s - 0.72) / 0.28, 0.0, 1.0);',
    '  float forkCut = pow(tailT, 1.55) * 0.62;',
    '  if (s > 0.74 && absSide < forkCut) discard;',
    '  float tipNoise = (vnoise(vec2(side * 11.0 + uSeed, uSeed * 3.1)) - 0.5) * 0.045;',
    '  if (s > 0.96 + tipNoise) discard;',
    '',
    '  // Smooth cylindrical dorsal body shading (bright crown, crisp dark flank)',
    '  float dorsal = sqrt(max(0.0, 1.0 - absSide * absSide * 0.92));',
    '  float bodyLum = mix(0.24, 1.0, dorsal);',
    '  bodyLum *= mix(1.0, 0.82, smoothstep(0.0, 0.14, 0.14 - s));',
    '  bodyLum *= (1.0 - smoothstep(0.68, 0.79, s) * 0.18);',
    '',
    '  // Subtle glossy dorsal ridge highlight',
    '  float ridge = exp(-pow(absSide * 3.8, 2.0)) * (1.0 - isTail) * 0.26;',
    '  bodyLum = clamp(bodyLum + ridge, 0.0, 1.0);',
    '',
    '  // Overlapping individual diamond Koi scale lattice (torus/torso: 0.18 < s < 0.78)',
    '  vec2 scCoord = vec2(s * 24.0, side * 5.8);',
    '  float rowIdx = floor(scCoord.x);',
    '  float stagger = mod(rowIdx, 2.0) * 0.5;',
    '  vec2 scCell = vec2(rowIdx, floor(scCoord.y + stagger));',
    '  vec2 scLocal = vec2(fract(scCoord.x) - 0.5, fract(scCoord.y + stagger) - 0.5);',
    '  float scDist = length(vec2(scLocal.x * 1.15, scLocal.y * 0.95));',
    '  float scaleZone = smoothstep(0.16, 0.23, s) * (1.0 - smoothstep(0.73, 0.79, s));',
    '  float scaleRim = smoothstep(0.32, 0.50, scDist) * scaleZone;',
    '  float scaleCenterShade = (1.0 - smoothstep(0.0, 0.48, scDist)) * 0.16 * scaleZone;',
    '  bodyLum = clamp(bodyLum - scaleRim * 0.34 + scaleCenterShade, 0.0, 1.0);',
    '',
    '  // Discrete per-scale UV so pigments appear EXCLUSIVELY on individual scales!',
    '  vec2 cellS = vec2((scCell.x + 0.5) / 24.0, (scCell.y + 0.5 - stagger) / 5.8);',
    '  float nPatch = fbm3(cellS * vec2(3.6, 2.2) + vec2(uSeed * 5.7, uSeed * 2.3));',
    '  float nDetail = hash21(scCell + vec2(uSeed * 13.7, uSeed * 7.1));',
    '  float headSpot = exp(-pow((s - 0.11) * 9.5, 2.0) - pow(side * 2.4, 2.0));',
    '  float midSpot = exp(-pow((s - 0.42 - 0.06 * sin(uSeed * 4.0)) * 6.2, 2.0) - pow((side - 0.12 * cos(uSeed * 3.0)) * 1.9, 2.0));',
    '  float tailSpot = exp(-pow((s - 0.67) * 8.0, 2.0) - pow((side + 0.1 * sin(uSeed * 2.0)) * 2.2, 2.0));',
    '  float patternVal = nPatch * 0.72 + max(headSpot, max(midSpot * 0.95, tailSpot * 0.90)) * 0.65;',
    '',
    '  // Determine whether THIS discrete scale carries vermilion red, orange, or gold',
    '  bool isColored = false;',
    '  vec3 pigCol = vec3(1.0);',
    '',
    '  // Occasional individual colored head crown spot (Tancho / Kohaku) quantized cleanly',
    '  vec2 headCell = floor(vec2(s * 24.0, side * 5.8));',
    '  float headNoise = fbm3(headCell * 0.18 + vec2(uSeed * 3.3, 1.9));',
    '  bool isHeadPatch = (s > 0.04 && s < 0.19 && headSpot > (0.50 - uVariety * 0.06) && headNoise > 0.34);',
    '',
    '  if (scaleZone > 0.42 && scDist < 0.47) {',
    '    if (uVariety < 0.34) {',
    '      // Classic Kohaku: predominantly white + rich vermilion red & rare orange edge scales',
    '      if (patternVal > 0.70 && nDetail > 0.14) {',
    '        isColored = true;',
    '        pigCol = (nDetail > 0.74) ? vec3(1.0, 0.40, 0.08) : vec3(0.94, 0.13, 0.10);',
    '      }',
    '    } else if (uVariety < 0.67) {',
    '      // Autumn Sanke: vermilion + orange + discrete metallic gold scales',
    '      if (patternVal > 0.68 && nDetail > 0.16) {',
    '        isColored = true;',
    '        if (nDetail > 0.78) pigCol = vec3(0.96, 0.72, 0.18);',
    '        else if (nDetail > 0.52) pigCol = vec3(1.0, 0.42, 0.10);',
    '        else pigCol = vec3(0.92, 0.13, 0.11);',
    '      }',
    '    } else {',
    '      // Yamabuki / Gold-flecked Kohaku: white with antique gold & orange/red accent scales',
    '      if (patternVal > 0.71 && nDetail > 0.20) {',
    '        isColored = true;',
    '        if (nDetail > 0.56) pigCol = vec3(0.97, 0.74, 0.18);',
    '        else if (nDetail > 0.36) pigCol = vec3(1.0, 0.44, 0.12);',
    '        else pigCol = vec3(0.92, 0.14, 0.11);',
    '      }',
    '    }',
    '  } else if (isHeadPatch && hash21(headCell + uSeed * 9.0) > 0.10) {',
    '    isColored = true;',
    '    pigCol = (uVariety > 0.70) ? vec3(1.0, 0.42, 0.10) : vec3(0.94, 0.13, 0.10);',
    '  }',
    '',
    '  // Crisp dark eyes on head sides (s ~ 0.115, |side| ~ 0.72)',
    '  float eyeDist = length(vec2((s - 0.115) * 18.0, (absSide - 0.66) * 2.5));',
    '  if (eyeDist < 0.42 && s < 0.20) {',
    '    float glint = step(length(vec2((s - 0.108) * 24.0, (absSide - 0.68) * 3.4)), 0.16);',
    '    if (glint > 0.5) {',
    '      gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);',
    '      return;',
    '    }',
    '    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);',
    '    return;',
    '  }',
    '',
    '  // Translucent flowing butterfly caudal tail rays',
    '  if (isTail > 0.01) {',
    '    float rays = 0.5 + 0.5 * sin((side / max(tailT * 0.55 + 0.35, 0.2)) * 34.0);',
    '    float tailAlpha = mix(1.0, (0.28 + 0.48 * rays) * (1.0 - tailT * 0.48), isTail);',
    '    float edgeW = tailAlpha * uLifeAlpha * uDepthFade;',
    '    if (edgeW < bayer) discard;',
    '    float tLum = mix(bodyLum, 0.62 + 0.38 * rays, isTail);',
    '    if (tLum * uDepthFade > bayer) {',
    '      gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);',
    '    } else {',
    '      discard;',
    '    }',
    '    return;',
    '  }',
    '',
    '  // Progressive Bayer 8x8 silhouette dissolve (fade in/out from #000000 abyss)',
    '  float silAlpha = uLifeAlpha * uDepthFade;',
    '  if (silAlpha <= bayer) discard;',
    '',
    '  // Specular glint on colored scales exclusively when turning!',
    '  float glintPulse = 0.0;',
    '  if (isColored && uTurnGlint > 0.05) {',
    '    float sparkle = sin(uTime * 5.0 + scCell.x * 3.1 + scCell.y * 5.7 + uSeed * 11.0);',
    '    if (sparkle > 0.68) glintPulse = uTurnGlint * 0.55;',
    '  }',
    '',
    '  // Crisp 1-bit Bayer 8x8 dithering: zero antialiasing, zero halos',
    '  float litThreshold = bayer;',
    '  float shade = bodyLum * uDepthFade;',
    '  if (isColored) {',
    '    if (shade + glintPulse > litThreshold * 0.86) {',
    '      vec3 finalCol = mix(pigCol, vec3(1.0, 0.90, 0.62), glintPulse);',
    '      gl_FragColor = vec4(finalCol, 1.0);',
    '    } else {',
    '      // Pure dark interior shadow on unlit dither dots so fish body stays grounded',
    '      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);',
    '    }',
    '  } else {',
    '    if (shade > litThreshold) {',
    '      gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);',
    '    } else {',
    '      // Solid #000000 shadow pixel keeps koi crisp over rain behind it',
    '      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);',
    '    }',
    '  }',
    '}'
  ].join('\n');

  // ---- Translucent Butterfly Fin Custom Shader ----
  var finVert = [
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
    '}'
  ].join('\n');

  var finFrag = [
    'precision highp float;',
    'varying vec2 vUv;',
    'uniform float uLifeAlpha;',
    'uniform float uDepthFade;',
    'uniform float uDitherScale;',
    'uniform float uSeed;',
    'uniform float uVariety;',
    glslNoise,
    'void main() {',
    '  vec2 pixCoord = floor(gl_FragCoord.xy / max(uDitherScale, 1.0));',
    '  float bayer = bayer8(pixCoord);',
    '  float r = length(vUv * vec2(1.0, 1.05));',
    '  float ang = atan(vUv.y, max(vUv.x, 0.001));',
    '  float edgeShape = 0.92 + 0.08 * sin(ang * 5.0 + uSeed * 4.0);',
    '  if (vUv.x < 0.0 || r > edgeShape) discard;',
    '  float ray = 0.5 + 0.5 * sin(ang * 32.0);',
    '  float fadeOut = (1.0 - smoothstep(0.15, edgeShape, r));',
    '  float finLum = (0.28 + 0.56 * ray) * (0.35 + 0.65 * fadeOut) * uLifeAlpha * uDepthFade;',
    '  // Delicate base tip accent on select butterfly fins',
    '  if (finLum > bayer) {',
    '    if (r < 0.24 && ray > 0.72 && uVariety > 0.52) {',
    '      gl_FragColor = vec4(1.0, 0.44, 0.14, 1.0);',
    '    } else {',
    '      gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);',
    '    }',
    '  } else {',
    '    discard;',
    '  }',
    '}'
  ].join('\n');

  // ---- Expanding Bayer-Dithered Water Ripple Shader ----
  var rippleFrag = [
    'precision highp float;',
    'varying vec2 vUv;',
    'uniform float uProgress;',
    'uniform float uDitherScale;',
    glslNoise,
    'void main() {',
    '  vec2 p = vUv * 2.0 - 1.0;',
    '  float d = length(p);',
    '  float r = mix(0.08, 0.95, uProgress);',
    '  float ring = exp(-pow((d - r) * 12.0, 2.0));',
    '  float fade = (1.0 - uProgress) * (1.0 - uProgress) * 0.72;',
    '  vec2 pixCoord = floor(gl_FragCoord.xy / max(uDitherScale, 1.0));',
    '  if (ring * fade > bayer8(pixCoord)) {',
    '    gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);',
    '  } else {',
    '    discard;',
    '  }',
    '}'
  ].join('\n');

  // ---- Optional Nano Banana Reference Texture hook (loaded lazily if present) ----
  var sharedRefTex = null;
  var texLoaded = 0;

  // ---- Anatomical half-width profile (s: 0 = snout, 1 = tail tip) ----
  function koiHalfWidth(s) {
    if (s < 0.08) {
      return 0.04 + Math.sin((s / 0.08) * Math.PI * 0.5) * 0.42;
    } else if (s < 0.24) {
      return 0.46 + Math.sin(((s - 0.08) / 0.16) * Math.PI * 0.5) * 0.52;
    } else if (s < 0.44) {
      return 0.98 + Math.sin(((s - 0.24) / 0.20) * Math.PI) * 0.06;
    } else if (s < 0.72) {
      var t = (s - 0.44) / 0.28;
      return 0.98 * Math.pow(1 - t, 1.35) + 0.14;
    } else {
      var tt = (s - 0.72) / 0.28;
      return 0.14 + Math.pow(tt, 0.82) * 1.32;
    }
  }

  // ---- Build reusable articulated body geometry (SPINE_SEGS x 2 vertices) ----
  var SPINE_SEGS = 44;
  function createBodyGeometry() {
    var vertCount = (SPINE_SEGS + 1) * 2;
    var positions = new Float32Array(vertCount * 3);
    var sides = new Float32Array(vertCount);
    var alongs = new Float32Array(vertCount);
    var uvs = new Float32Array(vertCount * 2);
    var indices = [];

    for (var i = 0; i <= SPINE_SEGS; i++) {
      var s = i / SPINE_SEGS;
      for (var k = 0; k < 2; k++) {
        var idx = i * 2 + k;
        var side = k === 0 ? -1 : 1;
        sides[idx] = side;
        alongs[idx] = s;
        uvs[idx * 2] = s;
        uvs[idx * 2 + 1] = k;
      }
      if (i < SPINE_SEGS) {
        var a = i * 2;
        var b = a + 1;
        var c = a + 2;
        var d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSide', new THREE.BufferAttribute(sides, 1));
    geo.setAttribute('aAlong', new THREE.BufferAttribute(alongs, 1));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  // ---- Delicate sweeping fan mesh for Butterfly Pectoral & Pelvic fins ----
  function createFinGeometry(length, width, sweepBack, segs) {
    var positions = [];
    var uvs = [];
    var indices = [];
    for (var i = 0; i <= segs; i++) {
      var u = i / segs;
      for (var j = 0; j <= segs; j++) {
        var v = j / segs;
        var fanAngle = (v - 0.5) * 1.15;
        var rad = u * length * (0.72 + 0.28 * Math.sin(v * Math.PI));
        var fx = Math.cos(fanAngle) * rad;
        var fy = Math.sin(fanAngle) * rad * (width / Math.max(length, 1)) - Math.pow(u, 1.4) * sweepBack;
        positions.push(fx, fy, 0);
        uvs.push(u, v * 2 - 1);
      }
    }
    var row = segs + 1;
    for (var i2 = 0; i2 < segs; i2++) {
      for (var j2 = 0; j2 < segs; j2++) {
        var a = i2 * row + j2;
        var b = a + 1;
        var c = a + row;
        var d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  // ---- Water Ripple Pool ----
  var ripples = [];
  var rippleGeo = new THREE.PlaneGeometry(1, 1);
  var MAX_RIPPLES = isMobile ? 10 : 18;
  for (var rp = 0; rp < MAX_RIPPLES; rp++) {
    var rMat = new THREE.ShaderMaterial({
      vertexShader: finVert,
      fragmentShader: rippleFrag,
      uniforms: {
        uProgress: { value: 1.0 },
        uDitherScale: { value: 2.0 }
      },
      transparent: true,
      depthWrite: false
    });
    var rMesh = new THREE.Mesh(rippleGeo, rMat);
    rMesh.visible = false;
    rMesh.position.z = -40;
    scene.add(rMesh);
    ripples.push({ mesh: rMesh, mat: rMat, active: false, age: 0, maxAge: 2.0, startSize: 18, endSize: 96 });
  }

  function spawnRipple(x, y, baseSize) {
    for (var i = 0; i < ripples.length; i++) {
      var r = ripples[i];
      if (!r.active) {
        r.active = true;
        r.age = 0;
        r.maxAge = 2.0 + Math.random() * 1.1;
        r.startSize = baseSize * 0.28;
        r.endSize = baseSize * (1.25 + Math.random() * 0.55);
        r.mesh.position.set(x, y, -40);
        r.mesh.visible = true;
        r.mat.uniforms.uProgress.value = 0;
        r.mat.uniforms.uDitherScale.value = Math.max(1.0, Math.round(dpr));
        return;
      }
    }
  }

  // ---- Trailing Wake Particle System (Bayer 1-bit specks) ----
  var MAX_WAKES = isMobile ? 140 : 280;
  var wakePos = new Float32Array(MAX_WAKES * 3);
  var wakeCol = new Float32Array(MAX_WAKES * 3);
  var wakeLife = new Float32Array(MAX_WAKES);
  var wakeVel = [];
  for (var wi = 0; wi < MAX_WAKES; wi++) {
    wakePos[wi * 3 + 2] = -999;
    wakeLife[wi] = 0;
    wakeVel.push({ x: 0, y: 0 });
  }
  var wakeCursor = 0;
  var wakeGeo = new THREE.BufferGeometry();
  wakeGeo.setAttribute('position', new THREE.BufferAttribute(wakePos, 3));
  wakeGeo.setAttribute('color', new THREE.BufferAttribute(wakeCol, 3));
  var wakeMat = new THREE.PointsMaterial({
    size: 2.2,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  });
  var wakePoints = new THREE.Points(wakeGeo, wakeMat);
  wakePoints.position.z = -35;
  scene.add(wakePoints);

  function spawnWake(x, y, vx, vy, tint) {
    var idx = wakeCursor;
    wakeCursor = (wakeCursor + 1) % MAX_WAKES;
    wakePos[idx * 3] = x;
    wakePos[idx * 3 + 1] = y;
    wakePos[idx * 3 + 2] = 0;
    wakeCol[idx * 3] = tint[0];
    wakeCol[idx * 3 + 1] = tint[1];
    wakeCol[idx * 3 + 2] = tint[2];
    wakeVel[idx].x = vx;
    wakeVel[idx].y = vy;
    wakeLife[idx] = 1.0;
  }

  // ---- Koi Agent Factory (8 desktop / 5 mobile for a lively pond) ----
  var KOI_COUNT = isMobile ? 5 : 8;
  var kois = [];
  var sharedPecGeo = createFinGeometry(1.0, 0.72, 0.28, 7);
  var sharedPelGeo = createFinGeometry(0.58, 0.42, 0.20, 5);

  function resetKoi(koi, initialSpawn) {
    var pad = koi.length * 1.15;
    if (initialSpawn) {
      koi.x = vw * (0.08 + Math.random() * 0.84);
      koi.y = vh * (0.08 + Math.random() * 0.84);
      var aimX = vw * (0.28 + Math.random() * 0.44);
      var aimY = vh * (0.22 + Math.random() * 0.56);
      koi.angle = Math.atan2(aimY - koi.y, aimX - koi.x) + (Math.random() - 0.5) * 0.8;
    } else {
      var edge = Math.floor(Math.random() * 4);
      if (edge === 0) {
        koi.x = -pad;
        koi.y = vh * (0.12 + Math.random() * 0.76);
      } else if (edge === 1) {
        koi.x = vw + pad;
        koi.y = vh * (0.12 + Math.random() * 0.76);
      } else if (edge === 2) {
        koi.x = vw * (0.12 + Math.random() * 0.76);
        koi.y = -pad;
      } else {
        koi.x = vw * (0.12 + Math.random() * 0.76);
        koi.y = vh + pad;
      }
      // Aim directly toward a random point in the center region so koi cruise through the middle
      var targetX = vw * (0.26 + Math.random() * 0.48);
      var targetY = vh * (0.22 + Math.random() * 0.56);
      koi.angle = Math.atan2(targetY - koi.y, targetX - koi.x) + (Math.random() - 0.5) * 0.35;
    }

    koi.life = 10;
    koi.maxLife = 999999;
    koi.reenterGrace = initialSpawn ? 0 : 2.8;
    var segLen = koi.length / SPINE_SEGS;
    for (var i = 0; i <= SPINE_SEGS; i++) {
      koi.spine[i].x = koi.x - Math.cos(koi.angle) * i * segLen;
      koi.spine[i].y = koi.y - Math.sin(koi.angle) * i * segLen;
    }
  }

  for (var ki = 0; ki < KOI_COUNT; ki++) {
    var depthT = ki / Math.max(KOI_COUNT - 1, 1);
    var baseLen = (isMobile ? 148 : 205) + (ki % 3) * (isMobile ? 30 : 54);
    var halfW = baseLen * 0.116;
    var speed = 26 + (1 - depthT * 0.35) * 18 + Math.random() * 8;
    var seed = ki * 7.31 + Math.random() * 12.0;
    var variety = (ki % 3) * 0.34 + 0.15;

    var bodyGeo = createBodyGeometry();
    var bodyMat = new THREE.ShaderMaterial({
      vertexShader: bodyVert,
      fragmentShader: bodyFrag,
      uniforms: {
        uTime: { value: 0 },
        uSeed: { value: seed },
        uVariety: { value: variety },
        uLifeAlpha: { value: 0 },
        uDepthFade: { value: 0.58 + (1 - depthT * 0.35) * 0.24 },
        uTurnGlint: { value: 0 },
        uDitherScale: { value: Math.max(1.0, Math.round(dpr)) },
        uTexLoaded: { value: 0 },
        uRefTex: { value: null }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    var bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.z = -depthT * 10;
    scene.add(bodyMesh);

    // Two delicate curved snout whiskers (barbels)
    var barbelGeo = new THREE.BufferGeometry();
    var barbelPos = new Float32Array(2 * 6 * 3);
    barbelGeo.setAttribute('position', new THREE.BufferAttribute(barbelPos, 3));
    var barbelMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.75,
      depthWrite: false
    });
    var barbels = new THREE.LineSegments(barbelGeo, barbelMat);
    barbels.position.z = -depthT * 10 + 0.2;
    scene.add(barbels);

    var finMat = new THREE.ShaderMaterial({
      vertexShader: finVert,
      fragmentShader: finFrag,
      uniforms: {
        uLifeAlpha: { value: 0 },
        uDepthFade: { value: 0.58 + (1 - depthT * 0.35) * 0.24 },
        uDitherScale: { value: Math.max(1.0, Math.round(dpr)) },
        uSeed: { value: seed },
        uVariety: { value: variety }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    var pecL = new THREE.Mesh(sharedPecGeo, finMat);
    var pecR = new THREE.Mesh(sharedPecGeo, finMat);
    var pelL = new THREE.Mesh(sharedPelGeo, finMat);
    var pelR = new THREE.Mesh(sharedPelGeo, finMat);
    var finScale = halfW * 2.75;
    pecL.scale.set(finScale, finScale, 1);
    pecR.scale.set(finScale, -finScale, 1);
    pelL.scale.set(finScale * 0.72, finScale * 0.72, 1);
    pelR.scale.set(finScale * 0.72, -finScale * 0.72, 1);
    pecL.position.z = -depthT * 10 - 0.5;
    pecR.position.z = -depthT * 10 - 0.5;
    pelL.position.z = -depthT * 10 - 0.6;
    pelR.position.z = -depthT * 10 - 0.6;
    scene.add(pecL, pecR, pelL, pelR);

    var spine = [];
    for (var s = 0; s <= SPINE_SEGS; s++) {
      spine.push({ x: 0, y: 0 });
    }

    var koi = {
      x: 0, y: 0, angle: 0, angVel: 0,
      speed: speed,
      length: baseLen,
      halfW: halfW,
      depth: depthT,
      swimPhase: Math.random() * Math.PI * 2,
      wanderSeed: Math.random() * 100,
      rippleTimer: Math.random() * 1.6,
      wakeTimer: 0,
      life: 0,
      maxLife: 20,
      spine: spine,
      bodyGeo: bodyGeo,
      bodyMat: bodyMat,
      finMat: finMat,
      pecL: pecL, pecR: pecR,
      pelL: pelL, pelR: pelR,
      barbels: barbels,
      barbelMat: barbelMat,
      variety: variety
    };
    resetKoi(koi, true);
    kois.push(koi);
  }

  // ---- Pointer & Scroll Interaction ----
  var mouse = { x: -9999, y: -9999, active: false, lastAt: 0 };
  window.addEventListener('pointermove', function (e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
    mouse.lastAt = performance.now();
  }, { passive: true });

  var lastScrollY = window.scrollY;
  var scrollVel = 0;
  var scrollParallaxOffset = 0;
  window.addEventListener('scroll', function () {
    var cur = window.scrollY;
    var dy = cur - lastScrollY;
    lastScrollY = cur;
    scrollVel += dy * 0.08;
    scrollParallaxOffset = cur;
  }, { passive: true });

  window.addEventListener('resize', function () {
    updateSize();
    var ds = Math.max(1.0, Math.round(dpr));
    for (var i = 0; i < kois.length; i++) {
      kois[i].bodyMat.uniforms.uDitherScale.value = ds;
      kois[i].finMat.uniforms.uDitherScale.value = ds;
    }
  }, { passive: true });

  // ---- Main 60FPS Animation Loop (dt normalized) ----
  var lastNow = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    var dt = Math.min(0.05, Math.max(0.004, (now - lastNow) * 0.001));
    lastNow = now;
    var elapsed = now * 0.001;

    // Decay scroll impulse smoothly
    var scrollPush = Math.max(-1.8, Math.min(1.8, scrollVel));
    scrollVel *= Math.pow(0.08, dt);

    var pointerFresh = mouse.active && (now - mouse.lastAt < 2500);

    for (var ki = 0; ki < kois.length; ki++) {
      var k = kois[ki];
      if (k.reenterGrace > 0) k.reenterGrace -= dt;

      // Never fade or vanish on screen — only respawn once completely outside the viewport!
      var lifeAlpha = 1.0;
      var outPad = k.length * 1.3;
      if (k.reenterGrace <= 0 && (k.x < -outPad || k.x > vw + outPad || k.y < -outPad || k.y > vh + outPad)) {
        resetKoi(k, false);
      }

      // Organic curving steering
      var wander = Math.sin(elapsed * 0.42 + k.wanderSeed) * 0.58 +
                   Math.cos(elapsed * 0.21 + k.wanderSeed * 1.7) * 0.40;
      var steer = wander;

      // Gentle nudge toward the middle so koi naturally cruise across the center (still allowed to exit freely)
      var centerX = vw * 0.5;
      var centerY = vh * 0.5;
      var dxC = centerX - k.x;
      var dyC = centerY - k.y;
      var distFromCenter = Math.sqrt(dxC * dxC + dyC * dyC);
      var maxDim = Math.max(vw, vh) * 0.42;
      if (distFromCenter > maxDim * 0.65 && k.reenterGrace <= 0) {
        var toCenter = Math.atan2(dyC, dxC);
        var diff = Math.atan2(Math.sin(toCenter - k.angle), Math.cos(toCenter - k.angle));
        steer += diff * 0.55;
      }

      // Gentle cursor evasion steering (swims away gracefully without panicking)
      if (pointerFresh) {
        var dxm = k.x - mouse.x;
        var dym = k.y - mouse.y;
        var distM = Math.sqrt(dxm * dxm + dym * dym);
        if (distM < 210 && distM > 1) {
          var awayAngle = Math.atan2(dym, dxm);
          var diffM = Math.atan2(Math.sin(awayAngle - k.angle), Math.cos(awayAngle - k.angle));
          var strength = (1 - distM / 210) * 1.85;
          steer += diffM * strength;
        }
      }

      // Subtle scroll direction shift
      if (Math.abs(scrollPush) > 0.02) {
        steer += scrollPush * (k.depth > 0.4 ? -0.25 : 0.25);
      }

      k.angVel += (steer - k.angVel) * Math.min(1, dt * 2.2);
      k.angle += k.angVel * dt * 0.85;

      var curSpeed = k.speed * (1.0 + Math.min(0.45, Math.abs(k.angVel) * 0.22));
      k.x += Math.cos(k.angle) * curSpeed * dt;
      k.y += Math.sin(k.angle) * curSpeed * dt + scrollPush * (k.depth * 14.0) * dt;

      // Update spine chain (anatomical follow-the-leader kinematic constraint!)
      var segLen = k.length / SPINE_SEGS;
      k.spine[0].x = k.x;
      k.spine[0].y = k.y;
      for (var s = 1; s <= SPINE_SEGS; s++) {
        var prev = k.spine[s - 1];
        var cur = k.spine[s];
        var dxs = cur.x - prev.x;
        var dys = cur.y - prev.y;
        var dist = Math.sqrt(dxs * dxs + dys * dys) || 0.0001;
        cur.x = prev.x + (dxs / dist) * segLen;
        cur.y = prev.y + (dys / dist) * segLen;
      }

      // Travelling anatomical swimming wave
      k.swimPhase += dt * (2.6 + (curSpeed / 40) * 1.5);
      var posArr = k.bodyGeo.attributes.position.array;

      for (var i = 0; i <= SPINE_SEGS; i++) {
        var sf = i / SPINE_SEGS;
        var sp = k.spine[i];
        var nxPt = i < SPINE_SEGS ? k.spine[i + 1] : sp;
        var pvPt = i > 0 ? k.spine[i - 1] : sp;
        var tx = pvPt.x - nxPt.x;
        var ty = pvPt.y - nxPt.y;
        var tLen = Math.sqrt(tx * tx + ty * ty) || 1;
        tx /= tLen;
        ty /= tLen;
        var px = -ty;
        var py = tx;

        // Lateral body & tail undulation (subtle head, sweeping tail)
        var waveAmp = k.halfW * (0.04 + Math.pow(sf, 1.65) * 0.68);
        var waveOff = Math.sin(k.swimPhase - sf * 6.8) * waveAmp;
        var cx = sp.x + px * waveOff;
        var cy = sp.y + py * waveOff;
        var hw = k.halfW * koiHalfWidth(sf);

        var vi = i * 2 * 3;
        posArr[vi] = cx - px * hw;
        posArr[vi + 1] = cy - py * hw;
        posArr[vi + 2] = 0;

        posArr[vi + 3] = cx + px * hw;
        posArr[vi + 4] = cy + py * hw;
        posArr[vi + 5] = 0;

        // Delicate curved whiskers (barbels) trailing near snout
        if (i === 2) {
          var bArr = k.barbels.geometry.attributes.position.array;
          var bLen = k.halfW * 0.85;
          var bIdx = 0;
          for (var sideSign = -1; sideSign <= 1; sideSign += 2) {
            var bx0 = cx + px * hw * 0.65 * sideSign;
            var by0 = cy + py * hw * 0.65 * sideSign;
            var prevX = bx0;
            var prevY = by0;
            for (var bs = 1; bs <= 3; bs++) {
              var bt = bs / 3;
              var sway = Math.sin(k.swimPhase * 1.4 - bt * 2.2 + sideSign) * bLen * 0.16 * bt;
              var nxB = bx0 + tx * (bLen * 0.42 * bt) + px * (sideSign * bLen * 0.58 * bt + sway);
              var nyB = by0 + ty * (bLen * 0.42 * bt) + py * (sideSign * bLen * 0.58 * bt + sway);
              bArr[bIdx++] = prevX; bArr[bIdx++] = prevY; bArr[bIdx++] = 0;
              bArr[bIdx++] = nxB; bArr[bIdx++] = nyB; bArr[bIdx++] = 0;
              prevX = nxB; prevY = nyB;
            }
          }
          k.barbels.geometry.attributes.position.needsUpdate = true;
          k.barbelMat.opacity = 0.72 * lifeAlpha * (0.72 + (1 - k.depth * 0.35) * 0.28);
        }

        // Anchor sweeping butterfly pectoral fins at gill plate (s ~ 0.25)
        if (i === Math.round(SPINE_SEGS * 0.25)) {
          var baseAng = Math.atan2(ty, tx);
          var flap = Math.sin(k.swimPhase - 1.2) * 0.26;
          var anchorOff = hw * 0.72;
          k.pecL.position.x = cx - px * anchorOff;
          k.pecL.position.y = cy - py * anchorOff;
          k.pecL.rotation.z = baseAng - Math.PI * 0.60 + flap;

          k.pecR.position.x = cx + px * anchorOff;
          k.pecR.position.y = cy + py * anchorOff;
          k.pecR.rotation.z = baseAng + Math.PI * 0.60 - flap;
        }

        // Anchor pelvic fins at mid-torso (s ~ 0.50)
        if (i === Math.round(SPINE_SEGS * 0.50)) {
          var pBaseAng = Math.atan2(ty, tx);
          var pFlap = Math.sin(k.swimPhase - 2.6) * 0.20;
          var pOff = hw * 0.64;
          k.pelL.position.x = cx - px * pOff;
          k.pelL.position.y = cy - py * pOff;
          k.pelL.rotation.z = pBaseAng - Math.PI * 0.68 + pFlap;

          k.pelR.position.x = cx + px * pOff;
          k.pelR.position.y = cy + py * pOff;
          k.pelR.rotation.z = pBaseAng + Math.PI * 0.68 - pFlap;
        }
      }
      k.bodyGeo.attributes.position.needsUpdate = true;

      // Uniforms: turn glint lights up colored scales discreetly when turning!
      var turnGlint = Math.min(1.0, Math.abs(k.angVel) * 0.9);
      k.bodyMat.uniforms.uTime.value = elapsed;
      k.bodyMat.uniforms.uLifeAlpha.value = lifeAlpha;
      k.bodyMat.uniforms.uTurnGlint.value = turnGlint;
      k.finMat.uniforms.uLifeAlpha.value = lifeAlpha;

      // Spawn subtle Bayer water ripples near tail/body
      k.rippleTimer -= dt;
      if (k.rippleTimer <= 0 && lifeAlpha > 0.35) {
        var rPt = k.spine[Math.round(SPINE_SEGS * 0.35)];
        spawnRipple(rPt.x, rPt.y, k.length * 0.78);
        k.rippleTimer = 1.3 + Math.random() * 1.4;
      }

      // Spawn delicate wake specks behind caudal tail tip
      k.wakeTimer -= dt;
      if (k.wakeTimer <= 0 && lifeAlpha > 0.3) {
        var tail = k.spine[SPINE_SEGS];
        var tint = [0.85, 0.85, 0.85];
        if (Math.random() > 0.84) {
          tint = k.variety > 0.67 ? [0.96, 0.72, 0.18] : [0.92, 0.18, 0.14];
        }
        spawnWake(
          tail.x + (Math.random() - 0.5) * 14,
          tail.y + (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
          tint
        );
        k.wakeTimer = isMobile ? 0.18 : 0.11;
      }
    }

    // Update water ripples
    for (var ri = 0; ri < ripples.length; ri++) {
      var rp = ripples[ri];
      if (!rp.active) continue;
      rp.age += dt;
      if (rp.age >= rp.maxAge) {
        rp.active = false;
        rp.mesh.visible = false;
        continue;
      }
      var prog = rp.age / rp.maxAge;
      var sz = rp.startSize + (rp.endSize - rp.startSize) * (1 - Math.pow(1 - prog, 2));
      rp.mesh.scale.set(sz, sz, 1);
      rp.mat.uniforms.uProgress.value = prog;
    }

    // Update wake particles & fade opacity cleanly via color luminance decay
    for (var wi = 0; wi < MAX_WAKES; wi++) {
      if (wakeLife[wi] <= 0) continue;
      var prevL = wakeLife[wi];
      wakeLife[wi] -= dt * 0.52;
      if (wakeLife[wi] <= 0) {
        wakePos[wi * 3 + 2] = -999;
        continue;
      }
      var ratio = wakeLife[wi] / Math.max(prevL, 0.001);
      wakeCol[wi * 3] *= ratio;
      wakeCol[wi * 3 + 1] *= ratio;
      wakeCol[wi * 3 + 2] *= ratio;
      wakePos[wi * 3] += wakeVel[wi].x * dt;
      wakePos[wi * 3 + 1] += wakeVel[wi].y * dt;
      wakeVel[wi].x *= Math.pow(0.4, dt);
      wakeVel[wi].y *= Math.pow(0.4, dt);
    }
    wakeGeo.attributes.position.needsUpdate = true;
    wakeGeo.attributes.color.needsUpdate = true;

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
