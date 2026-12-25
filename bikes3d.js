// =====================================================
//  3D BIKES – the moving showroom + the 3D viewer in the pop-up
//  Uses three.js (in the lib/ folder). This file is a "module",
//  so it can use import. It runs after script.js.
// =====================================================

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


// ===== 1. MATERIALS (what the surfaces look like) =====

const mat = {
  tyre:   new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.9 }),
  metal:  new THREE.MeshStandardMaterial({ color: 0xb8bec5, metalness: 0.9, roughness: 0.3 }),
  dark:   new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.4, roughness: 0.6 }),
  seat:   new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.8 }),
  light:  new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff0b0, emissiveIntensity: 0.6 }),
  red:    new THREE.MeshStandardMaterial({ color: 0xd32f2f, emissive: 0x550000 })
};

// Paint uses the bike's colour from bikes.js
const paint = hex => new THREE.MeshStandardMaterial({ color: hex, metalness: 0.5, roughness: 0.25 });


// ===== 2. BUILDING A SIMPLE 3D BIKE FROM SHAPES =====
// Used when a bike has no real 3D scan. x = front/back, y = up, z = left/right.

// A round tube from point a to point b
function tube(a, b, radius, material) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const length = start.distanceTo(end);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 12), material);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);                       // middle point
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize()); // point it a → b
  return mesh;
}

function wheel(radius, x) {
  const g = new THREE.Group();
  const tyre = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.28, 16, 40), mat.tyre);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.78, radius * 0.78, 0.05, 32), mat.metal);
  rim.rotation.x = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, 0.16, 16), mat.dark);
  hub.rotation.x = Math.PI / 2;
  g.add(tyre, rim, hub);
  g.position.set(x, radius * 1.28, 0);
  return g;
}

function box(w, h, d, material, x, y, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
}

function blob(rx, ry, rz, material, x, y, z = 0) {   // a stretched ball, for tanks and body panels
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), material);
  m.scale.set(rx, ry, rz);
  m.position.set(x, y, z);
  return m;
}

function buildMotorbike(colour) {
  const bike = new THREE.Group();
  const body = paint(colour);
  const r = 0.33;
  bike.add(wheel(r, -0.78), wheel(r, 0.8));

  // Frame and swingarm
  bike.add(tube([-0.05, 0.5, 0], [0.55, 1.02, 0], 0.045, mat.dark));
  bike.add(tube([-0.05, 0.5, 0], [-0.45, 0.92, 0], 0.04, mat.dark));
  bike.add(tube([-0.05, 0.45, 0.09], [-0.78, 0.42, 0.09], 0.03, mat.metal));
  bike.add(tube([-0.05, 0.45, -0.09], [-0.78, 0.42, -0.09], 0.03, mat.metal));
  bike.add(tube([-0.55, 0.45, 0.09], [-0.5, 0.9, 0.09], 0.035, mat.metal));     // rear shock

  // Engine
  bike.add(box(0.46, 0.34, 0.3, mat.dark, 0.08, 0.5));
  bike.add(box(0.3, 0.12, 0.34, mat.metal, 0.08, 0.72));
  for (let i = 0; i < 4; i++) bike.add(box(0.32, 0.02, 0.36, mat.metal, 0.08, 0.36 + i * 0.07)); // cooling fins

  // Exhaust
  bike.add(tube([0.25, 0.4, 0.16], [-0.2, 0.33, 0.2], 0.04, mat.metal));
  bike.add(tube([-0.2, 0.33, 0.2], [-0.8, 0.52, 0.2], 0.065, mat.metal));

  // Tank, seat and tail
  bike.add(blob(0.3, 0.13, 0.19, body, 0.22, 0.98));
  bike.add(box(0.55, 0.09, 0.24, mat.seat, -0.32, 0.97));
  const tail = blob(0.32, 0.08, 0.13, body, -0.62, 1.0);
  tail.rotation.z = 0.15;
  bike.add(tail);
  bike.add(box(0.05, 0.04, 0.12, mat.red, -0.92, 1.03));                         // tail light

  // Front fork, handlebar and headlight
  bike.add(tube([0.8, 0.42, 0.1], [0.6, 1.1, 0.1], 0.03, mat.metal));
  bike.add(tube([0.8, 0.42, -0.1], [0.6, 1.1, -0.1], 0.03, mat.metal));
  bike.add(tube([0.58, 1.16, -0.36], [0.58, 1.16, 0.36], 0.022, mat.dark));
  bike.add(tube([0.58, 1.16, 0.3], [0.58, 1.16, 0.4], 0.035, mat.seat));          // grips
  bike.add(tube([0.58, 1.16, -0.3], [0.58, 1.16, -0.4], 0.035, mat.seat));
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 24), mat.light);
  lamp.rotation.z = Math.PI / 2;
  lamp.position.set(0.74, 1.0, 0);
  bike.add(lamp);
  bike.add(blob(0.1, 0.12, 0.14, body, 0.68, 1.02));                             // headlight cover

  // Front mudguard
  const guard = new THREE.Mesh(new THREE.TorusGeometry(r + 0.06, 0.05, 8, 24, Math.PI * 0.6), body);
  guard.position.set(0.8, r * 1.28, 0);
  guard.rotation.z = Math.PI * 0.2;
  guard.scale.z = 2.2;
  bike.add(guard);

  return bike;
}

function buildScooter(colour) {
  const bike = new THREE.Group();
  const body = paint(colour);
  const r = 0.26;
  bike.add(wheel(r, -0.7), wheel(r, 0.72));

  bike.add(blob(0.48, 0.24, 0.22, body, -0.42, 0.62));                           // rear body
  bike.add(box(0.6, 0.07, 0.3, mat.dark, 0.05, 0.36));                           // floorboard
  const apron = box(0.14, 0.72, 0.34, body, 0.5, 0.68);                          // front apron
  apron.rotation.z = -0.25;
  bike.add(apron);
  bike.add(box(0.6, 0.1, 0.26, mat.seat, -0.38, 0.9));                           // seat
  bike.add(tube([0.72, 0.33, 0.07], [0.6, 0.96, 0.07], 0.03, mat.metal));         // fork
  bike.add(tube([0.72, 0.33, -0.07], [0.6, 0.96, -0.07], 0.03, mat.metal));
  bike.add(blob(0.12, 0.08, 0.22, body, 0.6, 1.08));                             // handlebar cover
  bike.add(tube([0.6, 1.1, -0.34], [0.6, 1.1, 0.34], 0.02, mat.dark));
  bike.add(tube([0.6, 1.1, 0.28], [0.6, 1.1, 0.38], 0.032, mat.seat));
  bike.add(tube([0.6, 1.1, -0.28], [0.6, 1.1, -0.38], 0.032, mat.seat));
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 24), mat.light);
  lamp.rotation.z = Math.PI / 2;
  lamp.position.set(0.7, 1.08, 0);
  bike.add(lamp);
  bike.add(box(0.04, 0.05, 0.16, mat.red, -0.88, 0.7));                          // tail light
  bike.add(tube([-0.3, 0.3, 0.17], [-0.85, 0.38, 0.17], 0.045, mat.metal));       // exhaust

  return bike;
}

function buildBike(bike) {
  const model = bike.type === "scooter" ? buildScooter(bike.color3d || "#2f5fa7") : buildMotorbike(bike.color3d || "#c62828");
  model.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return model;
}

// Load a real 3D scan (.glb) and resize it to match our drawn bikes.
// Each file is downloaded once and then copied (clone), which saves phone memory
// because the showroom shows the same bike several times.
const gltfLoader = new GLTFLoader();
const scanCache = {};
function loadScan(url) {
  if (!scanCache[url]) scanCache[url] = loadScanOnce(url);
  return scanCache[url].then(scan => scan.clone());
}
// Paths from the admin panel start with "/" – remove it so they work inside any folder
const assetUrl = path => (path || "").replace(/^\/+/, "");

function loadScanOnce(url) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(assetUrl(url), gltf => {
      const model = gltf.scene;
      const box3 = new THREE.Box3().setFromObject(model);
      const size = box3.getSize(new THREE.Vector3());
      const scale = 2.0 / Math.max(size.x, size.z);       // about 2 units long
      model.scale.setScalar(scale);
      box3.setFromObject(model);
      const centre = box3.getCenter(new THREE.Vector3());
      model.position.x -= centre.x;
      model.position.z -= centre.z;
      model.position.y -= box3.min.y;                       // sit on the floor
      // Turn it so its long side runs left-right like the drawn bikes
      if (size.z > size.x) model.rotation.y = Math.PI / 2;
      model.traverse(o => { if (o.isMesh) o.castShadow = true; });
      const holder = new THREE.Group();
      holder.add(model);
      resolve(holder);
    }, undefined, reject);
  });
}

// A model for one bike: the scan if there is one, otherwise the drawn bike
function modelFor(bike) {
  const holder = new THREE.Group();
  holder.add(buildBike(bike));
  if (bike.model3d) {
    loadScan(bike.model3d)
      .then(scan => { holder.clear(); holder.add(scan); })
      .catch(() => console.warn("Could not load 3D scan:", bike.model3d));
  }
  return holder;
}

// A soft round shadow under each bike (cheaper than real shadows for the showroom)
const shadowTexture = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,0.35)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();

function softShadow() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.1),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.005;
  return m;
}

// Nice reflections on metal and paint, shared by both 3D views
function makeRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  return renderer;
}
function addEnvironment(renderer, scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe8e4dc, 0.6));
}

const formatPrice = n => "Rs " + n.toLocaleString("en-IN");


// ===== 3. THE MOVING SHOWROOM =====

function startShowroom() {
  const wrap = document.getElementById("showroom");
  const canvas = document.getElementById("showroom-canvas");
  const tagLayer = document.getElementById("showroom-tags");

  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  addEnvironment(renderer, scene);
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.position.set(3, 6, 4);
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  // Enough bike copies to fill the screen, repeating bikes.js in order
  const SPACING = 2.9;
  let slots = [];          // { holder, tag, dataIndex, lean, leanSpeed, spin }
  let loopLength = 0;

  function build() {
    slots.forEach(s => { scene.remove(s.holder); s.tag.remove(); });
    slots = [];
    const visibleWidth = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const needed = Math.ceil(visibleWidth / SPACING) + 2;
    const count = Math.max(Math.ceil(needed / bikes.length), 2) * bikes.length;
    loopLength = count * SPACING;

    for (let i = 0; i < count; i++) {
      const dataIndex = i % bikes.length;
      const bike = bikes[dataIndex];
      const holder = new THREE.Group();
      const tilt = new THREE.Group();        // leans when the row moves
      const spinner = modelFor(bike);        // turns slowly so every side shows
      tilt.add(spinner);
      holder.add(tilt, softShadow());
      holder.userData.dataIndex = dataIndex;
      scene.add(holder);

      const tag = document.createElement("div");
      tag.className = "showroom-tag" + (bike.status === "sold" ? " sold" : "");
      tag.innerHTML = `<strong></strong><span></span>`;
      tag.querySelector("strong").textContent = `${bike.brand} ${bike.model}`;
      tag.querySelector("span").textContent = bike.status === "sold" ? "Sold" : formatPrice(bike.price);
      tagLayer.appendChild(tag);

      slots.push({ holder, tilt, spinner, tag, dataIndex, lean: 0, leanSpeed: 0, spin: i * 1.3 });
    }
  }

  function resize() {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Move the camera back on narrow phones so a whole bike fits
    camera.position.set(0, 1.4, w < 600 ? 8.2 : 6.2);
    camera.lookAt(0, 0.55, 0);
    camera.updateProjectionMatrix();
    build();
  }

  // --- Dragging (same idea as the tool rail) ---
  let offset = 0, speed = 0, prevSpeed = 0;
  const AUTO_SPEED = reduceMotion ? 0 : 0.35;      // units per second
  let dragging = false, startX = 0, startOffset = 0, lastX = 0, lastT = 0, moved = 0;

  const worldPerPixel = () =>
    (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / wrap.clientHeight;

  canvas.addEventListener("pointerdown", e => {
    dragging = true;
    moved = 0;
    startX = lastX = e.clientX;
    startOffset = offset;
    lastT = performance.now();
    wrap.classList.add("dragging");
  });
  window.addEventListener("pointermove", e => {
    if (dragging) {
      const now = performance.now();
      const dt = Math.max((now - lastT) / 1000, 0.001);
      speed = speed * 0.7 + ((e.clientX - lastX) * worldPerPixel() / dt) * 0.3;
      lastX = e.clientX;
      lastT = now;
      moved = Math.abs(e.clientX - startX);
      offset = startOffset + (e.clientX - startX) * worldPerPixel();
    } else if (e.target === canvas && e.pointerType === "mouse") {
      canvas.style.cursor = bikeUnder(e) !== null ? "pointer" : "grab";
    }
  });
  window.addEventListener("pointerup", e => {
    if (!dragging) return;
    dragging = false;
    wrap.classList.remove("dragging");
  });
  // A tap (not a drag) on a bike opens it. Using "click" stops the same tap
  // from also pressing a button in the pop-up that opens under the finger.
  canvas.addEventListener("click", e => {
    if (moved >= 6) return;
    const index = bikeUnder(e);
    if (index !== null) window.openBike(index);
  });
  window.addEventListener("pointercancel", () => { dragging = false; wrap.classList.remove("dragging"); });

  // Which bike is under the mouse/finger? (raycasting = shooting a line into the 3D scene)
  const raycaster = new THREE.Raycaster();
  function bikeUnder(e) {
    const rect = canvas.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(slots.map(s => s.tilt), true)[0];
    if (!hit) return null;
    let o = hit.object;
    while (o && o.userData.dataIndex === undefined) o = o.parent;
    return o ? o.userData.dataIndex : null;
  }

  // --- Only animate when the showroom is on screen and no pop-up is open ---
  let onScreen = true;
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }).observe(wrap);
  const modal = document.getElementById("bike-modal");

  const projected = new THREE.Vector3();
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!onScreen || !modal.hidden) return;

    if (!dragging) {
      speed += (AUTO_SPEED - speed) * Math.min(1, dt * 1.5);
      offset += speed * dt;
    }
    const accel = (speed - prevSpeed) / Math.max(dt, 0.001);
    prevSpeed = speed;

    const w = wrap.clientWidth, h = wrap.clientHeight;
    slots.forEach((s, i) => {
      // Position in the loop, on a gentle curve (edges further away)
      const x = ((i * SPACING + offset) % loopLength + loopLength) % loopLength - loopLength / 2;
      s.holder.position.set(x, 0, -0.045 * x * x);

      // Slow turntable spin so people see all sides
      if (!reduceMotion) s.spin += dt * 0.45;
      s.spinner.rotation.y = s.spin;

      // Lean with the movement, like a spring
      const force = -40 * s.lean - 6 * s.leanSpeed - accel * 0.05;
      s.leanSpeed += force * dt;
      s.lean = Math.max(-0.35, Math.min(0.35, s.lean + s.leanSpeed * dt));
      s.tilt.rotation.z = s.lean;

      // Put the name tag under the bike on the screen
      projected.set(x, -0.15, s.holder.position.z).project(camera);
      const sx = (projected.x * 0.5 + 0.5) * w, sy = (-projected.y * 0.5 + 0.5) * h;
      s.tag.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, 0)`;
      s.tag.style.opacity = Math.abs(projected.x) < 1.1 ? 1 : 0;
    });

    renderer.render(scene, camera);
  }

  resize();
  new ResizeObserver(resize).observe(wrap);
  requestAnimationFrame(frame);
}


// ===== 4. THE 3D VIEWER INSIDE THE POP-UP (turn in any direction) =====

let viewer = null;

function mountViewer(container, bike) {
  unmountViewer();
  container.innerHTML = `
    <div class="viewer3d">
      <canvas></canvas>
      <p class="viewer-hint">👆 Drag to turn · pinch or scroll to zoom</p>
    </div>`;
  const box3d = container.querySelector(".viewer3d");
  const canvas = box3d.querySelector("canvas");

  const renderer = makeRenderer(canvas);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  addEnvironment(renderer, scene);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(2.5, 5, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
  scene.add(sun);

  // Floor that only shows the shadow
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  scene.add(modelFor(bike));

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(2.6, 1.6, 3.2);

  // OrbitControls: drag = turn around, up and down; pinch/scroll = zoom
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.6, 0);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 2;
  controls.maxDistance = 7;
  // Drawn bikes: can look from a little below. Real scans: stop at ground level,
  // because the underneath of a scanned bike is never captured (it shows holes).
  controls.maxPolarAngle = bike.model3d ? Math.PI * 0.5 : Math.PI * 0.92;
  controls.autoRotate = !reduceMotion;           // spins until someone touches it
  controls.autoRotateSpeed = 2;
  controls.addEventListener("start", () => {
    controls.autoRotate = false;
    box3d.querySelector(".viewer-hint").classList.add("hide");
  });

  function resize() {
    const w = box3d.clientWidth, h = box3d.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(box3d);
  resize();

  let raf;
  (function loop() {
    raf = requestAnimationFrame(loop);
    controls.update();
    renderer.render(scene, camera);
  })();

  viewer = { renderer, controls, ro, stop: () => cancelAnimationFrame(raf) };
}

function unmountViewer() {
  if (!viewer) return;
  viewer.stop();
  viewer.ro.disconnect();
  viewer.controls.dispose();
  viewer.renderer.dispose();      // frees the phone's graphics memory
  viewer = null;
}

// Let script.js (a normal script) use these
window.Bike3D = { mount: mountViewer, unmount: unmountViewer };


// ===== 5. START =====
// If the device can't do 3D (very old phones), keep the normal photo cards instead
const canDo3D = (() => {
  try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
})();

// Wait until data.js has loaded data/bikes.json
await window.dataReady;

if (canDo3D && bikes.length) {
  document.getElementById("showroom").hidden = false;
  document.getElementById("bikes-grid").hidden = true;
  startShowroom();
}
