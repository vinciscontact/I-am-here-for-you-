/* Hero particle brain — thousands of soft dots sampled on a wrinkled
   two-hemisphere brain surface. It breathes at ~6 breaths/min, sways
   gently, and leans toward the cursor like a listener. A faint dust
   layer keeps the air around it alive. */
(function () {
  var canvas = document.getElementById("particle-canvas");
  if (!canvas || typeof THREE === "undefined") return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: false,
    powerPreference: "low-power"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.z = 16;

  function makeSprite() {
    var c = document.createElement("canvas");
    c.width = c.height = 64;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.4, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  var sprite = makeSprite();

  var navy = new THREE.Color("#173B63");
  var forest = new THREE.Color("#23543C");
  var orange = new THREE.Color("#E8913A");

  function pickColor() {
    var p = Math.random();
    return p < 0.46 ? navy : p < 0.92 ? forest : orange;
  }

  /* ----- brain surface sampling -----
     Base ellipsoid (length > width > height), radial wrinkles for the
     gyri, a longitudinal fissure splitting the hemispheres, and a
     flattened underside. */
  function brainPoint(out) {
    var u = Math.random() * 2 - 1;
    var t = Math.random() * Math.PI * 2;
    var sq = Math.sqrt(1 - u * u);
    var dx = sq * Math.cos(t), dy = u, dz = sq * Math.sin(t);

    var x = dx * 3.6, y = dy * 2.5, z = dz * 2.85;

    // layered ripples along the surface read as folds
    var a = Math.atan2(z, x);
    var w = 1
      + 0.055 * Math.sin(6 * a + 3 * dy)
      + 0.045 * Math.sin(9 * dy + 4 * a)
      + 0.030 * Math.sin(12 * dx + 7 * dz);
    x *= w; y *= w; z *= w;

    // longitudinal fissure — push points off the midline, then separate
    var s = z < 0 ? -1 : 1;
    if (Math.abs(z) < 0.24 && y > -0.6) z = s * (0.24 + Math.abs(z) * 0.3);
    z += s * 0.09;

    // flatter base, slightly tucked like the temporal underside
    if (y < -1.65) y = -1.65 + (y + 1.65) * 0.35;

    out[0] = x; out[1] = y; out[2] = z;
  }

  var isMobile = window.innerWidth < 700;
  var BRAIN_COUNT = isMobile ? 1400 : 2600;
  var DUST_COUNT = isMobile ? 300 : 650;

  var bPos = new Float32Array(BRAIN_COUNT * 3);
  var bCol = new Float32Array(BRAIN_COUNT * 3);
  var tmp = [0, 0, 0];
  for (var i = 0; i < BRAIN_COUNT; i++) {
    brainPoint(tmp);
    bPos[i * 3] = tmp[0];
    bPos[i * 3 + 1] = tmp[1];
    bPos[i * 3 + 2] = tmp[2];
    var col = pickColor();
    bCol[i * 3] = col.r; bCol[i * 3 + 1] = col.g; bCol[i * 3 + 2] = col.b;
  }

  var brainGeo = new THREE.BufferGeometry();
  brainGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
  brainGeo.setAttribute("color", new THREE.BufferAttribute(bCol, 3));

  var brain = new THREE.Points(brainGeo, new THREE.PointsMaterial({
    size: 0.13,
    map: sprite,
    vertexColors: true,
    transparent: true,
    opacity: isMobile ? 0.42 : 0.6,
    depthWrite: false
  }));

  var group = new THREE.Group();
  group.add(brain);
  group.scale.setScalar(isMobile ? 0.95 : 1.55);
  if (isMobile) group.position.y = 1.6;   // sit behind the headline, clear of body text
  group.rotation.x = -0.12;     // a gentle three-quarter tilt
  group.rotation.z = 0.05;
  scene.add(group);

  /* ambient dust so the brain floats in living air, not a void */
  var dPos = new Float32Array(DUST_COUNT * 3);
  var dCol = new Float32Array(DUST_COUNT * 3);
  for (var j = 0; j < DUST_COUNT; j++) {
    var r = Math.pow(Math.random(), 0.5);
    var th = Math.random() * Math.PI * 2;
    var ph = Math.acos(2 * Math.random() - 1);
    dPos[j * 3] = r * 13 * Math.sin(ph) * Math.cos(th);
    dPos[j * 3 + 1] = r * 7 * Math.sin(ph) * Math.sin(th);
    dPos[j * 3 + 2] = r * 5 * Math.cos(ph);
    var dc = pickColor();
    dCol[j * 3] = dc.r; dCol[j * 3 + 1] = dc.g; dCol[j * 3 + 2] = dc.b;
  }
  var dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
  dustGeo.setAttribute("color", new THREE.BufferAttribute(dCol, 3));
  var dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    size: 0.11,
    map: sprite,
    vertexColors: true,
    transparent: true,
    opacity: 0.3,
    depthWrite: false
  }));
  scene.add(dust);

  var targetRX = 0, targetRY = 0;
  if (!reduceMotion) {
    window.addEventListener("pointermove", function (e) {
      targetRY = (e.clientX / window.innerWidth - 0.5) * 0.3;
      targetRX = (e.clientY / window.innerHeight - 0.5) * 0.18;
    }, { passive: true });
  }

  function resize() {
    var w = canvas.clientWidth || canvas.parentElement.clientWidth;
    var h = canvas.clientHeight || canvas.parentElement.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    // wide screens use a split composition: copy left, brain right
    if (!isMobile && w >= 960 && camera.aspect > 1.15) {
      var visW = 2 * camera.position.z * Math.tan((camera.fov / 2) * Math.PI / 180) * camera.aspect;
      group.position.x = visW * 0.235;
      group.position.y = 0.4;
    } else {
      group.position.x = 0;
      group.position.y = isMobile ? 1.6 : 0;
    }
  }
  window.addEventListener("resize", resize);
  resize();

  var BREATH = 10; // seconds per cycle — ~6 breaths/min
  var start = performance.now();
  var heroVisible = true;

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;
    }).observe(canvas);
  }

  var baseScale = group.scale.x;
  var swayY = 0, swayX = 0;

  function tick(now) {
    requestAnimationFrame(tick);
    if (!heroVisible) return;

    var t = (now - start) / 1000;

    if (!reduceMotion) {
      var breath = 1 + Math.sin((t / BREATH) * Math.PI * 2) * 0.03;
      group.scale.setScalar(baseScale * breath);

      // slow contemplative sway + lean toward the cursor
      swayY += ((Math.sin(t * 0.12) * 0.38 + targetRY) - swayY) * 0.03;
      swayX += ((Math.sin(t * 0.09) * 0.06 + targetRX) - swayX) * 0.03;
      group.rotation.y = swayY;
      group.rotation.x = -0.12 + swayX;

      dust.rotation.y = t * 0.01;
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
})();
