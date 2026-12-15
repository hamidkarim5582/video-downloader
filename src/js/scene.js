/* GrabFlow hero: real-time 3D stage (Three.js, WebGL).
   Glossy play buttons, download arrows, rings, capsules, pearls and video tiles
   float in the stage. They drift away from the cursor, swing with scroll and burst
   outward when a link is submitted (main.js fires a "grab" event on #stage).
   Colours come from the CSS variables, so the palette lives in one place.
   If WebGL or the CDN is unavailable, the CSS fallback shapes stay visible. */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const stage = document.getElementById("stage");
const canvas = document.getElementById("stage-canvas");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (stage && canvas) {
  try {
    init();
  } catch (err) {
    console.warn("3D stage unavailable, showing the fallback shapes.", err);
  }
}

function init() {
  /* ---------- Palette from CSS ---------- */
  const css = getComputedStyle(document.documentElement);
  const cssColor = (name) => new THREE.Color(css.getPropertyValue(name).trim());
  const ORANGE = cssColor("--primary");
  const WHITE = cssColor("--white");
  const BLACK = cssColor("--black");
  const CREAM = WHITE.clone().lerp(ORANGE, 0.08);

  /* ---------- Renderer, scene, camera ---------- */
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const key = new THREE.DirectionalLight(WHITE, 2.4);
  key.position.set(-5, 8, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -14,
    right: 14,
    top: 10,
    bottom: -10,
    near: 1,
    far: 40,
  });
  key.shadow.bias = -0.0005;
  scene.add(key);
  scene.add(new THREE.AmbientLight(WHITE, 0.35));

  const rim = new THREE.DirectionalLight(WHITE, 0.8);
  rim.position.set(7, -4, 5);
  scene.add(rim);

  // Soft shadows fall on an invisible wall behind the objects
  const catcher = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 50),
    new THREE.ShadowMaterial({ opacity: 0.07 })
  );
  catcher.position.z = -3.4;
  catcher.receiveShadow = true;
  scene.add(catcher);

  const group = new THREE.Group();
  scene.add(group);

  /* ---------- Geometry ---------- */
  const roundedShape = (points, radius) => {
    const shape = new THREE.Shape();
    const n = points.length;
    points.forEach((p, i) => {
      const prev = points[(i - 1 + n) % n];
      const next = points[(i + 1) % n];
      const a = p.clone().add(prev.clone().sub(p).setLength(radius));
      const b = p.clone().add(next.clone().sub(p).setLength(radius));
      if (i === 0) shape.moveTo(a.x, a.y);
      else shape.lineTo(a.x, a.y);
      shape.quadraticCurveTo(p.x, p.y, b.x, b.y);
    });
    shape.closePath();
    return shape;
  };

  const extrude = (shape, depth = 0.22) => {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.07,
      bevelSegments: 8,
      curveSegments: 24,
    });
    geo.center();
    return geo;
  };

  const V = (x, y) => new THREE.Vector2(x, y);
  const tri = [0, 1, 2].map((k) => {
    const a = (k * Math.PI * 2) / 3;
    return V(Math.cos(a) * 0.62, Math.sin(a) * 0.62);
  });

  const geo = {
    play: extrude(roundedShape(tri, 0.18)),
    arrow: extrude(
      roundedShape(
        [
          V(-0.15, 0.55),
          V(0.15, 0.55),
          V(0.15, 0.02),
          V(0.42, 0.02),
          V(0, -0.5),
          V(-0.42, 0.02),
          V(-0.15, 0.02),
        ],
        0.05
      )
    ),
    torus: new THREE.TorusGeometry(0.5, 0.18, 32, 96),
    capsule: new THREE.CapsuleGeometry(0.24, 0.6, 12, 32),
    sphere: new THREE.SphereGeometry(0.38, 48, 32),
    tile: new RoundedBoxGeometry(1.25, 0.76, 0.18, 6, 0.09),
    tilePlay: extrude(roundedShape(tri, 0.18), 0.05),
  };

  /* ---------- Materials ---------- */
  const mat = {
    orange: new THREE.MeshPhysicalMaterial({
      color: ORANGE,
      roughness: 0.26,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
    }),
    cream: new THREE.MeshPhysicalMaterial({
      color: CREAM,
      roughness: 0.42,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
    }),
    black: new THREE.MeshPhysicalMaterial({
      color: BLACK,
      roughness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    }),
    pearl: new THREE.MeshPhysicalMaterial({
      color: WHITE,
      roughness: 0.14,
      clearcoat: 1,
      iridescence: 1,
      iridescenceIOR: 1.3,
      iridescenceThicknessRange: [180, 520],
    }),
  };

  const makeMesh = (kind, material) => {
    if (kind === "tile") {
      const g = new THREE.Group();
      const box = new THREE.Mesh(geo.tile, material);
      const icon = new THREE.Mesh(geo.tilePlay, material === mat.black ? mat.orange : mat.cream);
      icon.scale.setScalar(0.42);
      icon.position.z = 0.16;
      g.add(box, icon);
      g.traverse((o) => {
        if (o.isMesh) o.castShadow = true;
      });
      return g;
    }
    const m = new THREE.Mesh(geo[kind], material);
    m.castShadow = true;
    return m;
  };

  /* ---------- Layout ---------- */
  // Small seeded random, so the composition is the same on every visit
  let seed = 7;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const small = stage.clientWidth < 640;
  const pool = [
    ["play", "orange"],
    ["sphere", "pearl"],
    ["arrow", "cream"],
    ["torus", "black"],
    ["capsule", "orange"],
    ["sphere", "black"],
    ["tile", "orange"],
    ["play", "black"],
    ["torus", "pearl"],
    ["capsule", "cream"],
    ["arrow", "orange"],
    ["sphere", "orange"],
    ["play", "orange"],
    ["tile", "black"],
    ["sphere", "pearl"],
    ["capsule", "black"],
    ["torus", "orange"],
    ["arrow", "cream"],
    ["sphere", "pearl"],
    ["play", "cream"],
    ["capsule", "orange"],
    ["sphere", "black"],
    ["torus", "pearl"],
    ["arrow", "black"],
  ];
  const count = small ? 13 : pool.length;

  const items = [];
  const addItem = (kind, material, u, v, z, scale, focal = false) => {
    const obj = makeMesh(kind, mat[material]);
    obj.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    group.add(obj);
    items.push({
      obj,
      u,
      v,
      z,
      scale,
      focal,
      spin: new THREE.Vector3((rand() - 0.5) * 0.6, (rand() - 0.5) * 0.8, (rand() - 0.5) * 0.4),
      phase: rand() * Math.PI * 2,
      amp: 0.08 + rand() * 0.14,
      delay: 0.1 + items.length * 0.045,
      off: new THREE.Vector3(),
    });
  };

  // Focal objects: a big orange play button and a black download arrow
  addItem("play", "orange", small ? 0 : 0.08, 0.05, 1.2, small ? 1.7 : 2.3, true);
  addItem(
    "arrow",
    "black",
    small ? 0.5 : 0.42,
    small ? -0.42 : -0.25,
    0.6,
    small ? 1.1 : 1.5,
    true
  );

  // Everything else on a jittered grid, kept clear of the focal play button
  const cols = small ? 4 : 7;
  const rows = Math.ceil(count / cols);
  for (let i = 0; i < count; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    let u = ((c + 0.5) / cols) * 2 - 1 + (rand() - 0.5) * (1.4 / cols);
    let v = ((r + 0.5) / rows) * 2 - 1 + (rand() - 0.5) * (1.2 / rows);
    if (Math.abs(u - 0.08) < 0.28 && Math.abs(v) < 0.4) u += u < 0.08 ? -0.3 : 0.3;
    u = Math.max(-0.95, Math.min(0.95, u));
    v = Math.max(-0.9, Math.min(0.9, v));
    const [kind, material] = pool[i];
    addItem(kind, material, u, v, -1.8 + rand() * 3, 0.75 + rand() * 0.6);
  }

  /* ---------- Size ---------- */
  let viewW = 1;
  let viewH = 1;
  const resize = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    viewW = viewH * camera.aspect;
    if (reduceMotion) renderStatic();
  };

  /* ---------- Input ---------- */
  const pointer = new THREE.Vector2(0, 0);
  const pointerTarget = new THREE.Vector2(0, 0);
  let pointerActive = false;

  window.addEventListener(
    "pointermove",
    (e) => {
      const rect = stage.getBoundingClientRect();
      pointerTarget.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      );
      pointerActive =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
    },
    { passive: true }
  );

  let burst = 0;
  stage.addEventListener("grab", () => {
    burst = 1;
  });

  const scrollProgress = () => {
    const rect = stage.getBoundingClientRect();
    const vh = window.innerHeight;
    return THREE.MathUtils.clamp((vh - rect.top) / (vh + rect.height), 0, 1);
  };

  /* ---------- Animation ---------- */
  const easeOutBack = (x) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  const mouseWorld = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const REPEL_RADIUS = 2.4;
  let time = 0;

  const place = (it, t, animate) => {
    const bx = (it.u * viewW) / 2;
    const by = (it.v * viewH) / 2;
    const floatY = animate ? Math.sin(t * 0.9 + it.phase) * it.amp : 0;
    const floatX = animate ? Math.cos(t * 0.7 + it.phase) * it.amp * 0.5 : 0;
    it.obj.position.set(bx + floatX + it.off.x, by + floatY + it.off.y, it.z + it.off.z);
  };

  const step = (dt) => {
    time += dt;
    pointer.lerp(pointerTarget, 0.08);
    const p = scrollProgress();

    // Whole scene leans toward the cursor and swings as the page scrolls
    group.rotation.y += (pointer.x * 0.18 + (p - 0.5) * 0.5 - group.rotation.y) * 0.06;
    group.rotation.x += (-pointer.y * 0.12 + (p - 0.5) * 0.25 - group.rotation.x) * 0.06;
    group.position.y += ((p - 0.5) * 1.6 - group.position.y) * 0.08;

    mouseWorld.set((pointer.x * viewW) / 2, (pointer.y * viewH) / 2, 0);
    burst *= 0.94;

    items.forEach((it) => {
      // Entrance: each object pops in with a little overshoot
      const k = THREE.MathUtils.clamp((time - it.delay) / 1.1, 0, 1);
      const pulse = it.focal ? 1 + burst * 0.25 : 1;
      it.obj.scale.setScalar(Math.max(easeOutBack(k), 0.0001) * it.scale * pulse);

      // Cursor repel
      const bx = (it.u * viewW) / 2;
      const by = (it.v * viewH) / 2;
      tmp.set(bx - mouseWorld.x, by - mouseWorld.y, 0);
      const dist = tmp.length();
      const target = new THREE.Vector3();
      if (pointerActive && dist < REPEL_RADIUS) {
        target.copy(tmp.setLength((REPEL_RADIUS - dist) * 0.9));
        target.z = (REPEL_RADIUS - dist) * 0.5;
      }

      // Burst: everything is flung outward from the centre, then settles
      if (burst > 0.01 && !it.focal) {
        tmp.set(bx, by, 0);
        if (tmp.lengthSq() < 0.01) tmp.set(1, 0, 0);
        target.add(tmp.setLength(burst * 1.6));
      }
      it.off.lerp(target, 0.08);

      const spinBoost = 1 + burst * 8;
      it.obj.rotation.x += it.spin.x * dt * spinBoost;
      it.obj.rotation.y += it.spin.y * dt * spinBoost;
      it.obj.rotation.z += it.spin.z * dt * spinBoost;

      place(it, time, true);
    });

    renderer.render(scene, camera);
  };

  const renderStatic = () => {
    items.forEach((it) => {
      it.obj.scale.setScalar(it.scale);
      place(it, 0, false);
    });
    renderer.render(scene, camera);
  };

  /* ---------- Run only while the stage is on screen ---------- */
  const clock = new THREE.Clock();
  let running = false;
  let raf = 0;

  const loop = () => {
    if (!running) return;
    step(Math.min(clock.getDelta(), 0.05));
    raf = requestAnimationFrame(loop);
  };

  const start = () => {
    if (running || reduceMotion) return;
    running = true;
    clock.getDelta();
    raf = requestAnimationFrame(loop);
  };

  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  new ResizeObserver(resize).observe(stage);
  resize();

  if (reduceMotion) {
    renderStatic();
  } else {
    new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop())).observe(stage);
    step(0.016);
  }

  stage.classList.add("is-3d");
}
