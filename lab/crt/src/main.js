import "@fontsource/vt323";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { GTOS } from "./terminal.js";
import { crtMaterial, curveUV } from "./crt.js";
import { runSuite } from "./tests.js";

// canvas text needs the font before we measure or bake any labels
await document.fonts.load('34px "VT323"').catch(() => {});

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const motion = () => (reduced ? 0 : 1);

// ---------------- state shared with tests ----------------
const knobs = {
  contrast: { value: 0.96, def: 0.96, label: "CONTRAST" },
  vhold: { value: 0.5, def: 0.5, label: "V-HOLD" },
  tracking: { value: 0.5, def: 0.5, label: "TRACKING" },
};
const haze = () => Math.max(0, 1 - knobs.contrast.value) * 0.92;
const rollSpeed = () => { const d = knobs.vhold.value - 0.5; return Math.abs(d) < 0.06 ? 0 : d * 2.6; };
const noise = () => { const d = Math.abs(knobs.tracking.value - 0.5); return Math.min(1, Math.max(0, (d - 0.06) / 0.38)); };
let lastFrame = performance.now(), degaussT = 0, failPulse = 0;

const mirror = document.getElementById("mirror");
const env = {
  motion, haze, rollSpeed, noise,
  lastFrame: () => lastFrame,
  screenText: () => os.plainText(),
  mirrorText: () => mirror.textContent,
  pulse: (fail) => { if (fail) failPulse = 1; },
  degauss: () => degauss(),
  runTests: (onRow) => runSuite(env, onRow),
};
const os = new GTOS(env);

// ---------------- renderer ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById("stage").append(renderer.domElement);
RectAreaLightUniformsLib.init();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040506);
scene.fog = new THREE.Fog(0x040506, 14, 30);
const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 100);

// ---------------- helpers ----------------
function labelTexture(text, { w = 512, h = 96, size = 54, color = "#2a2620", font = "VT323", align = "center", bg = null } = {}) {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const x = c.getContext("2d");
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
  x.fillStyle = color; x.font = `${size}px "${font}", monospace`; x.textAlign = align; x.textBaseline = "middle";
  x.fillText(text, align === "center" ? w / 2 : 16, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const plasticMat = (color, rough = 0.62) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.0 });

// ---------------- room ----------------
const desk = new THREE.Mesh(new THREE.BoxGeometry(22, 0.4, 9), new THREE.MeshStandardMaterial({ color: 0x17120e, roughness: 0.55, metalness: 0.05 }));
desk.position.set(0, -2.0, 0.6); desk.receiveShadow = true; scene.add(desk);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: 0x0b0d10, roughness: 0.95 }));
wall.position.set(0, 3, -4.2); wall.receiveShadow = true; scene.add(wall);

// ---------------- monitor ----------------
const monitor = new THREE.Group(); scene.add(monitor);
const BEIGE = 0xcdc3a8, BEIGE_DARK = 0xa99f86;
const body = new THREE.Mesh(new RoundedBoxGeometry(4.6, 3.9, 2.4, 6, 0.22), plasticMat(BEIGE));
body.position.set(0, 0.15, 0.6); body.castShadow = body.receiveShadow = true; monitor.add(body);
const back = new THREE.Mesh(new RoundedBoxGeometry(3.4, 2.9, 2.2, 5, 0.3), plasticMat(BEIGE_DARK));
back.position.set(0, 0.25, -1.3); back.castShadow = true; monitor.add(back);
const foot = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.22, 2.4, 4, 0.08), plasticMat(BEIGE_DARK));
foot.position.set(0, -1.82, 0.2); foot.castShadow = true; monitor.add(foot);
// vents on top
for (let i = 0; i < 9; i++) {
  const v = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 1.4), plasticMat(0x6f6756, 0.9));
  v.position.set(-1.2 + i * 0.3, 2.105, 0.4); monitor.add(v);
}
// bezel recess
const bezel = new THREE.Mesh(new RoundedBoxGeometry(3.86, 2.98, 0.2, 4, 0.1), plasticMat(0x22201c, 0.8));
bezel.position.set(0, 0.42, 1.73); monitor.add(bezel);

// the screen
const termTex = new THREE.CanvasTexture(os.canvas);
termTex.colorSpace = THREE.SRGBColorSpace; termTex.minFilter = THREE.LinearFilter; termTex.generateMipmaps = false;
const screenMat = crtMaterial(termTex);
const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.52, 2.64, 48, 36), screenMat);
screen.position.set(0, 0.42, 1.845); monitor.add(screen);
// glass reflection layer
const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.52, 2.64, 24, 18),
  new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }));
{ const p = glass.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 1.76, y = p.getY(i) / 1.32; p.setZ(i, 0.09 * (1 - 0.5 * (x * x + y * y)) + 0.012); } glass.geometry.computeVertexNormals(); }
glass.position.copy(screen.position); monitor.add(glass);

// badge + power led
const badge = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), new THREE.MeshStandardMaterial({ map: labelTexture("GT-1986  SIGNAL/NOISE", { color: "#3a342a", size: 50 }), transparent: true, roughness: 0.7 }));
badge.position.set(-1.5, -1.42, 1.805); badge.scale.setScalar(0.85); monitor.add(badge);
const led = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), new THREE.MeshBasicMaterial({ color: 0x3dff7a, toneMapped: false }));
led.position.set(2.0, -1.42, 1.806); monitor.add(led);

// knobs
const interactive = [];
const knobMeshes = [];
const knobGeo = new THREE.CylinderGeometry(0.17, 0.19, 0.16, 40);
Object.entries(knobs).forEach(([key, k], i) => {
  const g = new THREE.Group();
  g.position.set(0.15 + i * 0.6, -1.36, 1.83);
  const m = new THREE.Mesh(knobGeo, plasticMat(0x2a2a2a, 0.45));
  m.rotation.x = Math.PI / 2; m.castShadow = true;
  const tick = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.13, 0.02), new THREE.MeshBasicMaterial({ color: 0xe8e0c8 }));
  tick.position.set(0, 0.085, 0.085);
  const dial = new THREE.Group(); dial.add(m, tick); g.add(dial);
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.12), new THREE.MeshBasicMaterial({ map: labelTexture(k.label, { size: 62, color: "#3d372c" }), transparent: true }));
  lbl.position.set(0, -0.27, -0.06); g.add(lbl);
  m.userData = { knob: key, dial }; interactive.push(m); knobMeshes.push({ key, dial, mesh: m });
  monitor.add(g);
});
// degauss button
const dgBtn = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.18, 0.12, 3, 0.04), plasticMat(0x8c2f2a, 0.5));
dgBtn.position.set(-0.45, -1.36, 1.8); dgBtn.userData = { button: "degauss" }; interactive.push(dgBtn); monitor.add(dgBtn);
const dgLbl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.12), new THREE.MeshBasicMaterial({ map: labelTexture("DEGAUSS", { size: 62, color: "#3d372c" }), transparent: true }));
dgLbl.position.set(-0.45, -1.63, 1.79); monitor.add(dgLbl);
interactive.push(screen);

// VHS tape prop
const tape = new THREE.Group();
const shell = new THREE.Mesh(new RoundedBoxGeometry(1.88, 0.26, 1.03, 3, 0.03), plasticMat(0x0d0d0f, 0.4));
shell.castShadow = true; tape.add(shell);
const tapeLbl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), new THREE.MeshStandardMaterial({ map: labelTexture("G.TOMAZELLI — CAREER  SP", { w: 768, h: 300, size: 58, color: "#1b1b1b", bg: "#efe7d2" }), roughness: 0.8 }));
tapeLbl.rotation.x = -Math.PI / 2; tapeLbl.position.y = 0.132; tape.add(tapeLbl);
tape.position.set(-2.75, -1.67, 2.95); tape.rotation.y = 0.45; scene.add(tape);
const tape2 = tape.clone(); tape2.position.set(-2.65, -1.41, 2.9); tape2.rotation.y = 0.3; scene.add(tape2);

// ---------------- lights ----------------
scene.add(new THREE.AmbientLight(0x1a2230, 0.6));
const key = new THREE.SpotLight(0xffd9a8, 60, 30, 0.42, 0.6, 1.6);
key.position.set(-6, 7, 6); key.target.position.set(0, -0.5, 0.5); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004;
scene.add(key, key.target);
const rim = new THREE.PointLight(0x4f6dff, 8, 14); rim.position.set(5, 3, -3); scene.add(rim);
const screenLight = new THREE.RectAreaLight(0x7cff9b, 6, 3.5, 2.6);
screenLight.position.set(0, 0.42, 2.0); screenLight.lookAt(0, 0.42, 10); monitor.add(screenLight);

// ---------------- post ----------------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.55, 0.35);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------------- camera choreography ----------------
const shots = {
  wide: { pos: new THREE.Vector3(1.6, 1.2, 13.5), look: new THREE.Vector3(0, -0.1, 0.5) },
  desk: { pos: new THREE.Vector3(0.9, 0.55, 9.6), look: new THREE.Vector3(0, 0.05, 0.8) },
  close: { pos: new THREE.Vector3(0, 0.42, 6.55), look: new THREE.Vector3(0, 0.42, 1.8) },
};
let shot = "desk";
const camPos = shots.wide.pos.clone(), camLook = shots.wide.look.clone();
if (!motion()) { camPos.copy(shots.desk.pos); camLook.copy(shots.desk.look); }
const mouse = new THREE.Vector2();
function fitCamera() {
  const aspect = innerWidth / innerHeight;
  camera.aspect = aspect;
  camera.fov = aspect < 1 ? 32 / Math.max(aspect, 0.55) : 32; // keep monitor in frame on phones
  camera.updateProjectionMatrix();
}
fitCamera();

// ---------------- interaction ----------------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let drag = null, hoverObj = null;
function pick(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.intersectObjects(interactive, false)[0];
}
function screenPointer(hit, click) {
  if (!hit || hit.object !== screen) return false;
  const [u, v] = curveUV(hit.uv.x, hit.uv.y);
  if (u < 0 || u > 1 || v < 0 || v > 1) return false;
  return os.pointer(u, 1 - v, click);
}
addEventListener("pointermove", (e) => {
  mouse.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  if (drag) {
    const k = knobs[drag.key];
    k.value = THREE.MathUtils.clamp(drag.start + ((e.clientX - drag.x) - (e.clientY - drag.y)) / 260, 0, 1);
    return;
  }
  const hit = pick(e);
  const overUI = hit && (hit.object !== screen || screenPointer(hit, false));
  if (!hit || hit.object !== screen) os.pointer(-1, -1, false);
  document.body.style.cursor = overUI ? (hit.object.userData.knob ? "grab" : "pointer") : "default";
  hoverObj = hit?.object.userData.knob || hit?.object.userData.button || null;
});
addEventListener("pointerdown", (e) => {
  const hit = pick(e);
  if (!hit) return;
  const d = hit.object.userData;
  if (d.knob) { drag = { key: d.knob, x: e.clientX, y: e.clientY, start: knobs[d.knob].value }; document.body.style.cursor = "grabbing"; }
  else if (d.button === "degauss") degauss();
  else if (hit.object === screen) { if (!screenPointer(hit, true) && shot !== "close") shot = "close"; }
});
addEventListener("pointerup", () => { if (drag) { drag = null; watch(); } });
addEventListener("wheel", (e) => {
  const hit = pick(e);
  if (hit?.object.userData.knob) { const k = knobs[hit.object.userData.knob]; k.value = THREE.MathUtils.clamp(k.value - Math.sign(e.deltaY) * 0.04, 0, 1); watch(); }
  else os.wheel(e.deltaY);
}, { passive: true });
addEventListener("keydown", (e) => {
  if (e.key === "z" && os.scene !== "menu") { shot = shot === "close" ? "desk" : "close"; return; }
  if (e.key === "Tab") { e.preventDefault(); shot = shot === "close" ? "desk" : "close"; return; }
  os.key(e);
});
addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); fitCamera();
});
document.getElementById("zoom").onclick = () => (shot = shot === "close" ? "desk" : "close");
document.getElementById("dg").onclick = () => degauss();

let watchTimer;
function watch() { // watch mode: rerun tests when the hardware changes
  if (os.scene !== "test") return;
  clearTimeout(watchTimer); watchTimer = setTimeout(() => os.runTests(), 250);
}
function degauss() {
  degaussT = 1;
  for (const k of Object.values(knobs)) k.target = k.def;
  watch(); setTimeout(watch, 900);
}

// ---------------- loop ----------------
const timer = new THREE.Timer(); timer.connect(document);
let roll = 0, t = 0;
setTimeout(() => { shot = matchMedia("(max-width: 700px)").matches ? "close" : "desk"; }, 300);
renderer.setAnimationLoop(() => {
  timer.update(); const dt = Math.min(timer.getDelta(), 0.05); t += dt;
  const now = performance.now();

  // knobs easing toward degauss targets
  for (const [key, k] of Object.entries(knobs)) {
    if (k.target !== undefined) { k.value += (k.target - k.value) * Math.min(1, dt * 4); if (Math.abs(k.target - k.value) < 0.002) { k.value = k.target; delete k.target; } }
    knobMeshes.find((m) => m.key === key).dial.rotation.z = -(k.value - 0.5) * Math.PI * 1.5;
  }

  // terminal → texture
  os.draw(now);
  termTex.needsUpdate = true;
  const txt = os.plainText(); if (mirror.textContent !== txt) mirror.textContent = txt;

  // CRT uniforms
  const u = screenMat.uniforms;
  u.uTime.value = t;
  u.uPower.value = Math.min(1, u.uPower.value + dt * (motion() ? 0.9 : 99));
  u.uHaze.value = haze();
  roll += rollSpeed() * dt; u.uRoll.value = roll % 1; u.uRolling.value = rollSpeed() ? 1 : 0;
  if (!rollSpeed()) roll += (Math.round(roll) - roll) * Math.min(1, dt * 6); // snap back into lock
  u.uNoise.value = noise();
  os.channel = Math.max(0, os.channel - dt * 3.2); u.uStatic.value = os.channel * motion();
  degaussT = Math.max(0, degaussT - dt * 0.9); u.uDegauss.value = degaussT * motion();
  failPulse = Math.max(0, failPulse - dt * 3); u.uFail.value = failPulse;
  screenLight.intensity = (4.5 + Math.sin(t * 50) * 0.15 + failPulse * 4) * u.uPower.value * (1 - u.uHaze.value * 0.4);
  screenLight.color.setRGB(0.48 + failPulse * 0.5, 1 - failPulse * 0.6, 0.6 - failPulse * 0.3);
  led.material.color.set(failPulse > 0.2 ? 0xff3355 : 0x3dff7a);

  // degauss shakes the whole monitor a touch
  monitor.position.x = Math.sin(t * 90) * 0.012 * degaussT * motion();

  // camera
  const s = shots[shot];
  const k = motion() ? 1 - Math.pow(0.0015, dt) : 1;
  camPos.lerp(s.pos, shot === "close" ? k * 1.4 : k * 0.55); camLook.lerp(s.look, k);
  const par = shot === "close" ? 0.08 : 0.35;
  camera.position.set(camPos.x + mouse.x * par * motion(), camPos.y - mouse.y * par * 0.6 * motion(), camPos.z);
  camera.lookAt(camLook);

  composer.render();
  lastFrame = performance.now();
});

// expose for debugging / automated checks
window.__crt = { knobs, os, setShot: (s) => (shot = s) };
