import * as THREE from "./vendor/three.module.min.js";

export const rollDuration = 2600;
const half = 0.65;
const bevel = 0.105;
const up = new THREE.Vector3(0, 1, 0);
const axis = new THREE.Vector3(.91, .44, -.68).normalize();
const yawAxis = new THREE.Vector3(-.31, .92, .39).normalize();
const normalFor = [null, up, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -1, 0)];
const pipPatterns = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]],
  [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]]];

export function fairDie(random = crypto) {
  const byte = new Uint8Array(1);
  do random.getRandomValues(byte); while (byte[0] >= 252);
  return 1 + byte[0] % 6;
}

export const rolling = (roll, now = Date.now()) => Boolean(roll?.revealAt > now);

export function settledOrientation(value) {
  const turn = new THREE.Quaternion().setFromUnitVectors(normalFor[value], up);
  return turn.premultiply(new THREE.Quaternion().setFromAxisAngle(up, -.29 + value * .14));
}

function resinGeometry() {
  const geometry = new THREE.BoxGeometry(half * 2, half * 2, half * 2, 64, 64, 64);
  const vertices = geometry.attributes.position;
  const colors = [];
  const ivory = new THREE.Color("#fff0cb");
  const teal = new THREE.Color("#13534a");
  for (let i = 0; i < vertices.count; i++) {
    const face = Math.floor(i / (65 * 65));
    const value = [2, 5, 1, 6, 3, 4][face];
    const normal = normalFor[value];
    const point = new THREE.Vector3().fromBufferAttribute(vertices, i);
    const core = point.clone().clampScalar(-half + bevel, half - bevel);
    point.sub(core).normalize().multiplyScalar(bevel).add(core);
    const [u, v] = face < 2 ? [point.z, point.y] : face < 4 ? [point.x, point.z] : [point.x, point.y];
    let pip = Infinity;
    for (const [x, y] of pipPatterns[value]) pip = Math.min(pip, Math.hypot(u - x * .32, v - y * .32));
    const recess = 1 - THREE.MathUtils.smoothstep(pip, .068, .125);
    point.addScaledVector(normal, -.063 * recess);
    const color = ivory.clone().lerp(teal, THREE.MathUtils.smoothstep(recess, .32, .78));
    colors.push(color.r, color.g, color.b);
    vertices.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function shadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d");
  const fade = context.createRadialGradient(32, 32, 3, 32, 32, 32);
  fade.addColorStop(0, "#352313bd");
  fade.addColorStop(.48, "#35231365");
  fade.addColorStop(1, "#35231300");
  context.fillStyle = fade;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function makeStage(surface) {
  const audience = surface.tagName !== "BUTTON";
  const size = audience ? 1.6 : 1;
  const bounceHeight = audience ? .47 : 1;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(480, 264, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.domElement.className = "die-canvas";
  renderer.domElement.setAttribute("aria-hidden", "true");
  surface.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 480 / 264, .1, 30);
  camera.position.set(3.7, 4.1, 6.3);
  camera.lookAt(.08, audience ? 1.68 : 1.08, 0);
  scene.add(new THREE.HemisphereLight(0xfff4df, 0x9d7057, 2.15));
  const key = new THREE.DirectionalLight(0xfff6de, 3);
  key.position.set(-3.5, 6, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd3a0, 1.2);
  rim.position.set(2, 2, -4);
  scene.add(rim);
  const die = new THREE.Mesh(resinGeometry(), new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: .31, clearcoat: .33, clearcoatRoughness: .29,
  }));
  die.scale.setScalar(size);
  scene.add(die);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9), new THREE.MeshBasicMaterial({
    map: shadowTexture(), transparent: true, depthWrite: false,
  }));
  contact.rotation.x = -Math.PI / 2;
  scene.add(contact);
  return { renderer, scene, camera, die, contact, size, bounceHeight };
}

const scratch = new THREE.Vector3();
export function tableClearance(quaternion) {
  let height = bevel;
  for (const normal of [normalFor[1], normalFor[2], normalFor[3]]) {
    height += (half - bevel) * Math.abs(scratch.copy(normal).applyQuaternion(quaternion).y);
  }
  return height;
}

const mix = THREE.MathUtils.lerp;
const phases = [
  { start: .19, end: .52, peak: 1.12 },
  { start: .52, end: .71, peak: .40 },
  { start: .71, end: .84, peak: .16 },
  { start: .84, end: .94, peak: .055 },
];

export function rollPose(progress, value, previous = 1) {
  const from = settledOrientation(previous);
  const to = settledOrientation(value);
  if (progress >= 1) return { x: .45, z: 0, lift: 0, orientation: to };
  const t = Math.max(0, progress);
  const pull = THREE.MathUtils.smoothstep(t, 0, .19);
  const flight = Math.max(0, (t - .19) / .81);
  const travel = 1 - (1 - flight) ** 2.3;
  const x = t < .19 ? mix(.45, -1.35, pull) : mix(-1.35, .45, travel);
  const z = -.5 * Math.sin(Math.PI * flight);
  const bounce = phases.find(phase => t >= phase.start && t < phase.end);
  const phaseTime = bounce ? (t - bounce.start) / (bounce.end - bounce.start) : 0;
  const lift = t < .19 ? .31 * Math.sin(Math.PI * pull / 2) : bounce ? (
    bounce.peak * 4 * phaseTime * (1 - phaseTime) + (bounce === phases[0] ? .31 * (1 - phaseTime) : 0)
  ) : 0;
  const spinTime = Math.min(flight, (.84 - .19) / .81);
  const spin = 1 - (1 - spinTime) ** 2.4;
  const orientation = new THREE.Quaternion().setFromAxisAngle(axis, spin * Math.PI * 4.5)
    .multiply(new THREE.Quaternion().setFromAxisAngle(yawAxis, spin * Math.PI * 2.6)).multiply(from);
  orientation.slerp(to, THREE.MathUtils.smoothstep(t, .84, 1));
  return { x, z, lift, orientation };
}

function draw(stage, pose) {
  const { die, contact, renderer, scene, camera, size, bounceHeight } = stage;
  const lift = pose.lift * bounceHeight;
  die.quaternion.copy(pose.orientation);
  die.position.set(pose.x, tableClearance(pose.orientation) * size + lift, pose.z);
  contact.position.set(pose.x + .06, .005, pose.z);
  contact.scale.setScalar(size * (1 + lift * .30));
  contact.material.opacity = 1 / (1 + lift * .9);
  renderer.render(scene, camera);
}

const stages = new WeakMap();

export function renderDie(surface, roll, lastDie) {
  let state = stages.get(surface);
  if (!state) {
    try { state = { stage: makeStage(surface) }; }
    catch { state = { stage: null }; }
    stages.set(surface, state);
  }
  const busy = rolling(roll);
  const value = busy ? null : roll?.die ?? lastDie;
  const button = surface.tagName === "BUTTON";
  const description = busy ? "Die rolling" : value ? "Die rolled " + value : "Die ready";
  surface.setAttribute("aria-label", button && !busy ? "Roll die. " + description : description);
  const fallback = surface.querySelector(".die-fallback");
  fallback.hidden = Boolean(state.stage);
  fallback.textContent = busy ? "Rolling…" : value ? "Rolled " + value : "Roll die";
  if (!state.stage) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const key = busy ? roll.id : "face-" + value;
  if (key === state.key) return;
  state.key = key;
  cancelAnimationFrame(state.frame);
  if (!busy || reduced) {
    draw(state.stage, rollPose(1, value ?? roll?.previousDie ?? 1));
    return;
  }
  function animate() {
    const progress = (Date.now() - (roll.revealAt - rollDuration)) / rollDuration;
    draw(state.stage, rollPose(progress, roll.die, roll.previousDie ?? 1));
    if (progress < 1) state.frame = requestAnimationFrame(animate);
  }
  animate();
}
