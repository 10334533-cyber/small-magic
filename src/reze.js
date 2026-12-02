// Reze, the Bomb Devil: called into the meadow as the Divine General is (mahoraga.js), and as much against them.
//
// Held, the words are said, a line at a time, and the last is her name. Let go before it and nothing comes. Hold on,
// and the eye is taken: a fuse runs out over the ground from their feet to a place ahead, burning, and goes up there;
// and out of the smoke a girl walks, in a white shirt and a dark skirt, short dark hair, a black choker. She looks at
// them. Her right hand goes up to her throat, a finger into the ring there, and she pulls the pin out of her own
// neck, and holds it out. "Boom." Her head goes up. When the smoke clears it is a bomb, black, cords out of its crown
// like a fuse, and she is dressed for it; and she stands, her head on one side, her right arm out and down, and
// then the eye is let go, and she comes for them.
//
// She is quick, and everything she does goes off: she throws herself at them on an explosion behind her, and strikes
// with fists and feet that go off where they land; she throws bombs, a handful at a time, that go off where they come
// down; she points, and the ground under them is marked, and goes up; she sets her hand to the ground and a line of
// explosions runs out from it; she goes up into the sky on one and comes down on them with another; and close to
// her, all round her goes off at once. Brought low, she goes up and fills the sky over them with it.
//
// What is done to her hurts her and throws her about, for she is light. Cut (a Cleave through her, the Shrine), she
// comes apart where she was cut, and the pieces fall; and then she pulls the pin again, and she is whole in the smoke
// of it. Brought down, she falls to her knees, and goes up, and is not there. And if she fells whoever called her,
// she has done what she came for, and goes.
//
//   hold(down, dt, realDt, feet, yaw, aim)   each frame while it is in hand
//   update(dt, realDt)                       each frame, whatever is in hand
//   pace, fov, shake, white, view, locked, charge   what it does to the world and the eye
import * as THREE from 'three';
import { AIR } from './air.js';
import { onlyShown } from './cull.js';
import { createBody, SCALE } from './reze-body.js';
import { createStatus } from './entities.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
const wrap = (a) => a - Math.round(a / TAU) * TAU;
const rnd = (s = 1) => (Math.random() - 0.5) * 2 * s;

/** How much she can take; how far ahead she comes (m). */
const LIFE = 3600, AHEAD = 12;
/** The words, and when each is said, held (s); and when it can no longer be taken back. */
const WORDS = ['A girl with a choker…', '…and a pin through it.', 'Reze'];
const SAID = [0.35, 1.2, 2.0], COMMIT = 2.4;
/** Her coming, after the last word (s): the fuse goes up; her hand to her throat; the pin out; her head goes up; she stands so; she is let go. */
const BEAT = { pop: 1.05, reach: 2.55, pull: 3.45, boom: 4.05, pose: 5.0, free: 6.9 };
/** How fast she falls (m/s²); how fast she runs (m/s). */
const GRAV = 24, RUN = 7.5;
/** How long she is in pieces before she pulls the pin again (s): cut once, and in the Shrine. */
const MEND = 1.45, MEND_SHRED = 0.7;
const HP_NAME = 'Reze · Bomb Devil';

// (what is shown over the view is one, made once)
let sharedHud = null;

// ===================================================================================== the explosions
// Explosions as they are drawn: not one ball of fire but a heap of round puffs, each blown out from where it went off
// and slowing, swelling all at once and then going, coloured in flat bands, hot at the heart (white, then yellow) and
// cooler out to its edge (orange, red), then smoke; and for the fireworks, every colour: pink, green, blue, violet.
// Each palette is five colours from cool to hot; the hotter a puff (by how near the heart it was, how young it is,
// how squarely it faces the eye) the further up them it is, a band at a time.
/** The palettes: warm (her own), pink, green, blue, violet, and smoke. */
export const PALETTE = { warm: 0, pink: 1, green: 2, blue: 3, violet: 4, smoke: 5 };
function createBooms({ scene, air }) {
  const MAX = 1400, U = air.uniforms;
  const base = new THREE.IcosahedronGeometry(1, 2);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.attributes.position);
  const iA = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), iB = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), iC = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  for (const a of [iA, iB, iC]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iA', iA); g.setAttribute('iB', iB); g.setAttribute('iC', iC); g.instanceCount = MAX;
  const clock = { value: 0 };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), uT: clock },
    vertexShader: AIR + /* glsl */ `
      uniform float uT; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC;
      varying vec3 vN; varying float vAge; varying float vHeat; varying float vPal; varying vec3 vW; varying float vSeed;
      void main() {
        // iA: where it went off and how big it swells; iB: when, how long it lasts, its palette, how hot; iC: the way it is blown, its seed
        float ts = uT - iB.x, age = ts / iB.y;
        if (age < 0.0 || age > 1.0 || iA.w <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
        vec3 n = normalize(position);
        // (blown out and slowing; and the smoke of it rising)
        vec3 c = iA.xyz + iC.xyz * (1.0 - exp(-ts * 5.5)) / 5.5 + vec3(0.0, ts * ts * 0.5 * iA.w * (1.0 - iB.w * 0.5), 0.0);
        // (swelling all at once, then going smaller as it goes)
        float pop = 1.0 - pow(1.0 - clamp(age / 0.13, 0.0, 1.0), 3.0);
        float r = iA.w * (0.3 + 0.7 * pop) * (1.0 - 0.75 * smoothstep(0.55, 1.0, age)) * (1.0 + 0.3 * age);
        r *= 0.86 + 0.28 * aNoise3(n * 2.4 + iC.w * 31.0);
        vec3 p = c + n * r;
        vN = n; vAge = age; vHeat = iB.w; vPal = iB.z; vW = p; vSeed = iC.w;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: AIR + /* glsl */ `
      varying vec3 vN; varying float vAge; varying float vHeat; varying float vPal; varying vec3 vW; varying float vSeed;
      vec3 pal(float p, float t) {
        vec3 s0, s1, s2, s3, s4;
        if (p < 0.5) { s0 = vec3(0.34, 0.08, 0.06); s1 = vec3(0.86, 0.22, 0.06); s2 = vec3(1.0, 0.55, 0.12); s3 = vec3(1.0, 0.86, 0.3); s4 = vec3(1.2, 1.16, 0.98); }
        else if (p < 1.5) { s0 = vec3(0.34, 0.05, 0.3); s1 = vec3(0.86, 0.18, 0.6); s2 = vec3(1.0, 0.42, 0.85); s3 = vec3(1.0, 0.74, 0.96); s4 = vec3(1.2, 1.12, 1.2); }
        else if (p < 2.5) { s0 = vec3(0.04, 0.24, 0.14); s1 = vec3(0.1, 0.6, 0.3); s2 = vec3(0.36, 0.95, 0.4); s3 = vec3(0.76, 1.0, 0.56); s4 = vec3(1.1, 1.2, 0.98); }
        else if (p < 3.5) { s0 = vec3(0.06, 0.1, 0.4); s1 = vec3(0.12, 0.36, 0.95); s2 = vec3(0.3, 0.7, 1.0); s3 = vec3(0.62, 0.95, 1.0); s4 = vec3(1.05, 1.16, 1.2); }
        else if (p < 4.5) { s0 = vec3(0.16, 0.05, 0.34); s1 = vec3(0.46, 0.16, 0.86); s2 = vec3(0.7, 0.42, 1.0); s3 = vec3(0.9, 0.76, 1.0); s4 = vec3(1.16, 1.12, 1.2); }
        else { s0 = vec3(0.26, 0.25, 0.28); s1 = vec3(0.38, 0.37, 0.4); s2 = vec3(0.52, 0.5, 0.53); s3 = vec3(0.66, 0.64, 0.66); s4 = vec3(0.82, 0.8, 0.8); }
        t = clamp(t, 0.0, 1.0) * 4.0;
        return t < 1.0 ? mix(s0, s1, t) : t < 2.0 ? mix(s1, s2, t - 1.0) : t < 3.0 ? mix(s2, s3, t - 2.0) : mix(s3, s4, t - 3.0);
      }
      void main() {
        // (it is eaten away as it goes, in round holes)
        float hole = aNoise3(vN * 3.2 + vSeed * 17.0);
        if (vAge > 0.62 && hole < (vAge - 0.62) / 0.38 * 1.1) discard;
        vec3 Vv = normalize(cameraPosition - vW);
        float face = max(dot(vN, Vv), 0.0), lit = dot(vN, normalize(uSun + vec3(0.0, 0.6, 0.0)));
        // (how hot: the heart of it, young, and facing the eye; then in flat bands, as it is painted)
        float t = vHeat * (1.05 - vAge * 1.35) + face * 0.28 - 0.08 + step(0.15, lit) * 0.12;
        t = floor(clamp(t, 0.0, 1.0) * 5.0 + 0.35) / 5.0;
        vec3 c = pal(vPal, t);
        // (its edge a tone darker, as an outline is)
        c *= mix(0.62, 1.0, smoothstep(0.08, 0.3, face));
        gl_FragColor = vec4(t < 0.25 ? air(c, vW) : c, 1.0);
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 7;
  scene.add(mesh);
  let slot = 0;
  const put = (x, y, z, r, born, life, pal, heat, vx, vy, vz) => {
    const i = slot++ % MAX;
    iA.array.set([x, y, z, r], i * 4); iB.array.set([born, life, pal, heat], i * 4); iC.array.set([vx, vy, vz, Math.random()], i * 4);
    for (const a of [iA, iB, iC]) { a.addUpdateRange(i * 4, 4); a.needsUpdate = true; }
  };
  return {
    mesh, clock,
    /** An explosion at p, `r` (m) across at its most: a heap of puffs in palette `pal`; `smoke` how much smoke after it. */
    burst(p, r, pal = 0, smoke = 0.4) {
      const n = Math.round(clamp(7 + 6.5 * r, 8, 46)), T = clock.value;
      // (its heart, white, first)
      put(p.x, p.y, p.z, r * 0.55, T, 0.42 + 0.06 * r, pal, 1.25, 0, r * 0.4, 0);
      for (let i = 0; i < n; i++) {
        const u = Math.random() * 2 - 1, a = Math.random() * TAU, q = Math.sqrt(1 - u * u), d = V(Math.cos(a) * q, Math.abs(u) * 0.75 + 0.1 * u, Math.sin(a) * q).normalize();
        const far = r * (0.15 + 0.75 * Math.random() ** 0.8), rad = r * (0.2 + 0.2 * Math.random()) * (1.05 - 0.45 * far / r);
        put(p.x + d.x * far * 0.25, p.y + d.y * far * 0.25, p.z + d.z * far * 0.25, rad, T + (far / r) * 0.07, 0.6 + 0.4 * Math.random() + 0.1 * r, pal, 1.15 - 0.75 * far / r + 0.15 * Math.random(), d.x * far * 4.2, d.y * far * 4.2, d.z * far * 4.2);
      }
      // (and the smoke of it, after, rising)
      for (let i = 0; i < Math.round(smoke * n * 0.3); i++) {
        const a = Math.random() * TAU, far = r * 0.6 * Math.random();
        put(p.x + Math.cos(a) * far, p.y + r * 0.2, p.z + Math.sin(a) * far, r * (0.25 + 0.15 * Math.random()), T + 0.25 + 0.2 * Math.random(), 1.4 + 0.8 * Math.random(), PALETTE.smoke, 0.35 + 0.2 * Math.random(), Math.cos(a) * r * 0.8, r * (1 + Math.random()), Math.sin(a) * r * 0.8);
      }
    },
    update(dt) { clock.value += dt; },
    clear() { iA.array.fill(0); iA.clearUpdateRanges(); iA.needsUpdate = true; },
  };
}

// ===================================================================================== she
export function createReze({ air, world, ruin, fx, fire, scene, camera, walker, entities, player, heard, spells: other = {}, compile = null }) {
  const U = air.uniforms;
  const ground = (x, z) => Math.max(world.ground(x, z), world.water - 1.3);
  const say = (what, o = {}) => heard?.('reze', { what, ...o });
  const S = SCALE;

  // ---- her body: worked out away from the page ----
  let body = null, prepared = false;
  const ready = new Promise((resolve) => {
    const made = (data) => {
      try { body = createBody({ air, ...(data ? { data } : {}) }); } catch (e) { console.warn('Reze could not be made:', e); resolve(null); return; }
      scene.add(onlyShown(body.root));
      const shown = () => { if (phase === 'idle') { body.root.position.set(0, -500, 0); body.root.visible = false; } prepared = true; resolve(body); };
      if (compile) {
        body.root.position.set(0, -500, 0); body.root.visible = true; body.form = 1;
        // (what she is drawn with, and her pieces, built by the card away from the frames)
        const warm = body.piece([new THREE.Plane(V(0, 1, 0), 1e4)], { v: new THREE.Vector4(0, 1, 0, 1e4), k: { value: 0 } });
        warm.group.position.set(0, -500, 0); scene.add(warm.group); warm.place(new THREE.Matrix4().makeTranslation(0, -500, 0));
        Promise.resolve(compile(body.root)).then(() => compile(warm.group)).catch(() => {}).then(() => { warm.dispose(); body.form = 0; shown(); });
      } else shown();
    };
    try {
      const w = new Worker(new URL('./reze-worker.js', import.meta.url), { type: 'module' });
      w.onmessage = (e) => { made(e.data); w.terminate(); };
      w.onerror = (e) => { console.warn('Reze worked out on the page instead:', e.message); w.terminate(); setTimeout(() => made(null), 0); };
      setTimeout(() => w.postMessage(0), 900);
    } catch { setTimeout(() => made(null), 900); }
  });

  const booms = createBooms({ scene, air });

  // ---- her bombs: small, black, a spark at the fuse; and the marks on the ground before it goes up ----
  const bombMat = new THREE.MeshLambertMaterial({ color: '#16171c' });
  const bombGeo = new THREE.SphereGeometry(0.16, 12, 8);
  const bombs = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(bombGeo, bombMat); m.castShadow = true; m.visible = false; scene.add(m); return { m, on: false, p: V(), v: V(), t: 0, fuse: 2.5 }; });
  const markMat = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uK: { value: 0 }, uT: booms.clock },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vP;
      void main() {
        float r = length(vP), ring = smoothstep(0.06, 0.0, abs(r - 1.0)) + smoothstep(0.05, 0.0, abs(r - uK)) * 1.4;
        float fill = (1.0 - smoothstep(uK - 0.08, uK, r)) * 0.25, tick = step(0.5, fract(atan(vP.y, vP.x) * 2.546 + uT * 0.8)) * smoothstep(0.1, 0.0, abs(r - 0.82)) * 0.6;
        float a = (ring + fill + tick) * (0.6 + 0.4 * sin(uT * (12.0 + 30.0 * uK)));
        if (r > 1.08) discard;
        gl_FragColor = vec4(vec3(1.0, 0.36, 0.08) * a * 1.6, 1.0);
      }`,
  });
  const marks = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), markMat()); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; scene.add(m); return { m, on: false, p: V(), t: 0, delay: 1, r: 3, amount: 20 }; });
  // (the fuse that runs over the ground to where she comes: a line of sparks, its burning end bright)
  const fuse = { on: false, from: V(), to: V(), k: 0 };

  // ---- what is shown over the view: her name and her life; the words; the end ----
  const hud = sharedHud ??= (() => {
    if (typeof document === 'undefined') return null;
    const css = document.createElement('style');
    css.textContent = `
      #rz { position: fixed; left: 50%; bottom: 7vh; transform: translateX(-50%); width: min(56vw, 86vh); display: flex; flex-direction: column; pointer-events: none; color: #f6eee4; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; text-align: center; opacity: 0; transition: opacity 1.2s ease; text-shadow: 0 0.1vh 0.6vh rgba(10, 4, 2, 0.85); }
      #rz.on { opacity: 1; }
      #rz .n { font-size: 1.45vh; letter-spacing: 0.34em; text-transform: uppercase; opacity: 0.88; }
      #rz .b { position: relative; height: 0.62vh; margin: 0.9vh 0 0; background: rgba(14, 8, 6, 0.55); box-shadow: 0 0 0 1px rgba(246, 230, 214, 0.28); }
      #rz .b i { position: absolute; inset: 0; transform-origin: left; }
      #rz .b .lag { background: rgba(255, 140, 60, 0.6); transition: transform 0.9s ease 0.35s; }
      #rz .b .now { background: linear-gradient(#fff3e6, #e0b9a0); }
      #rz.rage .b .now { background: linear-gradient(#ffd2a8, #ff7a2a); }
      #rz-say { position: fixed; left: 0; right: 0; bottom: 17vh; pointer-events: none; text-align: center; color: #f3ebe0; font: italic 2.7vh/1.4 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; letter-spacing: 0.08em; text-shadow: 0 0 1.2vh rgba(0, 0, 0, 0.95), 0 0.2vh 0.4vh rgba(0, 0, 0, 0.9); }
      #rz-say span { display: block; opacity: 0; transform: translateY(0.6vh); transition: opacity 0.8s ease, transform 0.8s ease, letter-spacing 2.2s ease; }
      #rz-say span.in { opacity: 1; transform: none; }
      #rz-say span.name { font-style: normal; font-size: 4.2vh; letter-spacing: 0.5em; text-transform: uppercase; }
      #rz-say span.name.in { letter-spacing: 0.62em; }
      #rz-say span.boom { font-style: normal; font-size: 5.4vh; letter-spacing: 0.3em; color: #fff1d6; }
      #rz-end { position: fixed; left: 0; right: 0; top: 40vh; pointer-events: none; text-align: center; color: #f6ecdc; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; opacity: 0; transition: opacity 2s ease; text-shadow: 0 0 1.6vh rgba(0, 0, 0, 0.8); }
      #rz-end.on { opacity: 1; }
      #rz-end .r { width: 0; height: 1px; margin: 1.6vh auto; background: linear-gradient(90deg, transparent, #ff9a5a, transparent); transition: width 2.4s ease 0.3s; }
      #rz-end.on .r { width: min(52vw, 70vh); }
      #rz-end .w { font-size: 3.3vh; letter-spacing: 0.58em; text-transform: uppercase; padding-left: 0.58em; }
      #rz-end .s { margin-top: 0.4vh; font-size: 1.4vh; letter-spacing: 0.3em; text-transform: uppercase; opacity: 0.7; }
      body.shot #rz, body.shot #rz-say, body.shot #rz-end, body.menued #rz, body.menued #rz-say { display: none; }`;
    document.head.appendChild(css);
    const box = document.createElement('div'); box.id = 'rz';
    box.innerHTML = `<div class="n">${HP_NAME}</div><div class="b"><i class="lag"></i><i class="now"></i></div>`;
    const sayEl = document.createElement('div'); sayEl.id = 'rz-say';
    const end = document.createElement('div'); end.id = 'rz-end';
    end.innerHTML = '<div class="r"></div><div class="w">Bomb Devil Defeated</div><div class="r"></div><div class="s">the pin is back in the ring</div>';
    document.body.append(box, sayEl, end);
    const now = box.querySelector('.now'), lag = box.querySelector('.lag');
    let shownK = -1;
    return {
      show(on) { box.classList.toggle('on', on); },
      rage(on) { box.classList.toggle('rage', on); },
      life(k) { if (Math.abs(k - shownK) < 0.002) return; shownK = k; now.style.transform = `scaleX(${k})`; lag.style.transform = `scaleX(${k})`; },
      words(lines, n, cls = []) {
        while (sayEl.children.length < lines.length) sayEl.appendChild(document.createElement('span'));
        while (sayEl.children.length > lines.length) sayEl.lastChild.remove();
        lines.forEach((l, i) => { const s = sayEl.children[i]; if (s.textContent !== l) s.textContent = l; s.className = (cls[i] ?? '') + (i < n ? ' in' : ''); });
      },
      quiet() { for (const s of sayEl.children) s.className = s.className.replace(' in', ''); },
      end(on) { end.classList.toggle('on', on); },
    };
  })();

  // ---- she, as an entity ----
  const me = {
    name: 'Reze', faction: 'wild', alive: false, solid: true, radius: 0.45, height: 1.66 * S,
    pos: V(), status: createStatus(),
    takes: (h) => takes(h),
  };

  // ---- how things stand ----
  // phase: idle; ritual (the words); summon (her coming); fight; fall (brought down); depart (she has felled them)
  let phase = 'idle', held = 0, step = 0, t = 0, cool = 0, life = LIFE, guard = 0, rage = 0, rageSeen = 0;
  const caster = V(), spawn = V(), vel = V(), tmp = V(), tmp2 = V(), tmp3 = V(), fwd = V(), side = V();
  let yaw = 0, grounded = true, hover = 0, hoverY = 0, act = null, lastAct = '', idleFor = 0;
  const coolOf = {};
  let shake = 0, white = 0, fovK = 0, lockK = false, hitK = 0, burn = 0, gone = 0, endFor = 0;
  const view = { k: 0, eye: V(), target: V() };
  let viewWant = 0, cineFov = 0, grabLock = false;
  // her feet, and the stride
  let gait = 0, speedNow = 0, feetAt = [[0.1, 0.03], [-0.1, -0.04]];
  const feet = [1, -1].map((k) => ({ k, at: V(), want: V() }));
  // what she is doing with herself, eased toward each frame
  const P = { hips: [0, 0, 0], hipTurn: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: { at: [0.2, 0.83, 0.02], bend: [0.2, -0.3, -1] }, armR: { at: [-0.2, 0.83, 0.02], bend: [-0.2, -0.3, -1] } };
  const W = JSON.parse(JSON.stringify(P));
  // (and how fast each is going there: she is sprung, not eased)
  const zero = () => ({ hips: [0, 0, 0], hipTurn: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: { at: [0, 0, 0], bend: [0, 0, 0] }, armR: { at: [0, 0, 0], bend: [0, 0, 0] } });
  let PV = zero();
  // (her arm a torpedo, and the fire under her skin: how much, and how much wanted)
  let torpK = 0, torpWant = 0, fissK = 0, fissWant = 0;
  let snap = 12, swingK = 0;

  const fwdOf = (y, out) => out.set(Math.sin(y), 0, Math.cos(y));
  const leftOf = (y, out) => out.set(Math.cos(y), 0, -Math.sin(y));
  /** A point of her body, as she faces (m, as she stands), in the world. */
  const bodyAt = (x, y, z, out = V()) => { fwdOf(yaw, fwd); leftOf(yaw, side); return out.copy(me.pos).addScaledVector(side, x * S).addScaledVector(fwd, z * S).setY(me.pos.y + y * S); };
  const mid = (out = V()) => out.copy(me.pos).setY(me.pos.y + 1.05 * S);
  const target = () => player.pos;
  const targetMid = (out = V()) => out.copy(player.pos).setY(player.pos.y + 1.0);

  // ===================================================================================== going off
  /**
   * An explosion at p, `r` (m) at its most: fire, smoke, sparks, what is about it thrown and broken, the ground torn.
   * `hurt`: how much it does to whoever is in it (none, if 0); `push`, `lift`: how hard it throws them; `power`: how hard
   * it breaks what is built (0: not at all).
   */
  const RAYS = [[1.6, 1.2, 0.5], [1.6, 0.6, 1.4], [0.7, 1.6, 0.6], [0.6, 1.2, 1.7], [1.2, 0.8, 1.7], [0.7, 0.6, 0.55]];
  function boom(p, r, { hurt = 0, push = 0, lift = 0, power = 0.6, dark = 0.4, quiet = false, scorch = true, pal = PALETTE.warm } = {}) {
    booms.burst(p, r, pal, dark);
    // (rays of light thrown out of it, straight and fast; and sparks falling after)
    const n = Math.round(12 + 8 * r), col = RAYS[pal] ?? RAYS[0];
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = Math.random() * 2 - 1, s = (24 + 26 * Math.random()) * (0.6 + 0.2 * r), q = Math.sqrt(1 - u * u); fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * q * s, vy: u * s + 2, vz: Math.sin(a) * q * s, life: 0.12 + 0.16 * Math.random(), size: [0.08, 0.03], colour: i % 4 ? col : [1.7, 1.7, 1.6], drag: 3 }); }
    for (let i = 0; i < Math.round(4 + 3 * r); i++) { const a = Math.random() * TAU, u = Math.random(), s = 5 + 9 * Math.random(); fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s, vy: 4 + u * 10, vz: Math.sin(a) * s, life: 0.6 + 0.6 * Math.random(), size: [0.06, 0.03], colour: col, grav: -14, drag: 0.6 }); }
    fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.22 + 0.04 * r, size: [r * 3, r * 6], colour: [1, 0.55, 0.2], alpha: 0.5 });
    const g = ground(p.x, p.z), low = p.y - g < r * 0.9;
    if (low) {
      // (a ring of dust out along the ground, and earth thrown up)
      for (let i = 0; i < 6 + 4 * r; i++) { const a = (i / (6 + 4 * r)) * TAU, s = 5 + 5 * Math.random(); fx.spawn({ kind: 2, x: p.x + Math.cos(a) * r * 0.5, y: g + 0.3, z: p.z + Math.sin(a) * r * 0.5, vx: Math.cos(a) * s, vy: 0.4, vz: Math.sin(a) * s, life: 1.2 + Math.random(), size: [0.8 + 0.3 * r, 2 + r], colour: [0.4, 0.36, 0.31], alpha: 0.3, drag: 2 }); }
      for (let i = 0; i < 4 * r; i++) { const a = Math.random() * TAU, s = 3 + 8 * Math.random(); fx.spawn({ kind: 4, x: p.x, y: g + 0.2, z: p.z, vx: Math.cos(a) * s, vy: 5 + 9 * Math.random(), vz: Math.sin(a) * s, life: 1.4 + Math.random(), size: [0.08 + 0.08 * Math.random(), 0.1], colour: [0.22, 0.16, 0.1], grav: -16, drag: 0.4, rot: Math.random() * 6.3, spin: rnd(12) }); }
      if (r >= 2.5 && world.digs && g > world.water) world.dig(p.x, p.z, r * 0.55, r * 0.22);
      if (scorch && r >= 3.5 && fire && g > world.water) fire.scorch(p.x, p.z, r * 0.4);
      U.uPush.value[1].set(p.x, p.z, 3 + 5 * r, 1.4 + 0.6 * r); pushT = 0;
    }
    if (power > 0 && ruin) ruin.blast(tmp.copy(p), r * 0.85, power);
    for (const tr of world.trees ?? []) if (tr && Math.hypot(tr.x - p.x, tr.z - p.z) < r * 2.5) { tr.shake = 1; world.treeChanged?.(tr); }
    if (hurt > 0 || push > 0) entities.harm({ kind: 'blow', at: p, r: r * 1.25, amount: hurt, push, lift, from: me, falloff: true });
    const near = Math.max(0, 1 - camera.position.distanceTo(p) / (25 + 8 * r));
    shake = Math.max(shake, (0.25 + 0.3 * r) * near);
    if (r >= 3.5) white = Math.max(white, 0.35 * near);
    if (!quiet) say('boom', { p: p.clone(), big: Math.min(1.5, r / 3) });
  }
  let pushT = 9;

  // ---- her bombs ----
  function throwBomb(from, to, T) {
    const b = bombs.find((x) => !x.on); if (!b) return;
    b.on = true; b.t = 0; b.fuse = T + 0.6; b.p.copy(from);
    b.v.set((to.x - from.x) / T, (to.y - from.y) / T + 0.5 * GRAV * T, (to.z - from.z) / T);
    b.m.visible = true; b.m.position.copy(from);
  }
  function bombsFrame(dt) {
    for (const b of bombs) {
      if (!b.on) continue;
      b.t += dt; b.v.y -= GRAV * dt; b.p.addScaledVector(b.v, dt); b.m.position.copy(b.p); b.m.rotation.x += dt * 9; b.m.rotation.z += dt * 6;
      if (Math.random() < 0.7) fx.spawn({ kind: 1, x: b.p.x, y: b.p.y + 0.16, z: b.p.z, vx: rnd(1.5), vy: 1 + Math.random() * 2, vz: rnd(1.5), life: 0.25, size: [0.05, 0.02], colour: [1.8, 0.9, 0.3], grav: -6 });
      const g = ground(b.p.x, b.p.z), hitThem = b.p.distanceTo(targetMid(tmp3)) < 1.2;
      if (b.p.y < g + 0.15 || hitThem || b.t > b.fuse || (ruin && ruin.touches(b.p, 0.2))) {
        b.on = false; b.m.visible = false;
        boom(b.p.clone().setY(Math.max(b.p.y, g + 0.3)), 2.1, { hurt: 17, push: 13, lift: 6, power: 0.55 });
      }
    }
  }
  // ---- the sparks she flicks from her fingertips: each a light that curves in to them and goes off ----
  const sparks = [];
  const SPARK_PAL = [PALETTE.warm, PALETTE.warm, PALETTE.pink, PALETTE.violet];
  function flickSpark(from, pal) {
    const T = targetMid(tmp3), d = tmp.copy(T).sub(from).normalize();
    sparks.push({ p: from.clone(), v: d.multiplyScalar(14).add(V(rnd(7), 4 + Math.random() * 4, rnd(7))), t: 0, pal, wait: Math.random() * 0.14 });
  }
  function sparksFrame(dt) {
    const T = targetMid(tmp3);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.t += dt;
      if (s.t < s.wait) continue;
      // (it curves in to them, the faster the longer it flies)
      const want = tmp.copy(T).sub(s.p).normalize().multiplyScalar(18 + 14 * Math.min(1, s.t));
      s.v.lerp(want, Math.min(1, dt * 2.6)); s.p.addScaledVector(s.v, dt);
      const col = RAYS[s.pal] ?? RAYS[0];
      fx.spawn({ kind: 6, x: s.p.x, y: s.p.y, z: s.p.z, life: 0.07, size: [0.55, 0.8], colour: col, alpha: 0.9 });
      fx.spawn({ kind: 1, x: s.p.x, y: s.p.y, z: s.p.z, vx: -s.v.x * 0.1 + rnd(1), vy: -s.v.y * 0.1 + rnd(1), vz: -s.v.z * 0.1 + rnd(1), life: 0.25, size: [0.07, 0.03], colour: col, drag: 2 });
      const g = ground(s.p.x, s.p.z);
      if (s.p.distanceTo(T) < 0.9 || s.p.y < g + 0.1 || s.t > 1.8 || (ruin && ruin.touches(s.p, 0.15))) {
        sparks.splice(i, 1);
        boom(s.p.clone().setY(Math.max(s.p.y, g + 0.45)), 1.45, { hurt: 8, push: 8, lift: 4, power: 0.35, pal: s.pal, quiet: Math.random() < 0.4, scorch: false });
      }
    }
  }
  /** Whether whoever called her is up in the air, off the ground (to be taken there). */
  const aloft = () => !player.felled && !player.held && !walker.grounded && player.pos.y - ground(player.pos.x, player.pos.z) > 1.6;
  // ---- the marks on the ground, and what they come to ----
  function mark(p, delay, r = 3, amount = 24) {
    const m = marks.find((x) => !x.on); if (!m) return;
    m.on = true; m.t = 0; m.delay = delay; m.r = r; m.amount = amount; m.p.copy(p).setY(ground(p.x, p.z) + 0.06);
    m.m.position.copy(m.p); m.m.scale.setScalar(r); m.m.visible = true; m.m.material.uniforms.uK.value = 0;
    say('mark', { p: m.p.clone() });
  }
  function marksFrame(dt) {
    for (const m of marks) {
      if (!m.on) continue;
      m.t += dt; m.m.material.uniforms.uK.value = clamp(m.t / m.delay, 0, 1);
      if (m.t >= m.delay) { m.on = false; m.m.visible = false; boom(tmp.copy(m.p).setY(m.p.y + 0.7), m.r * 0.85, { hurt: m.amount, push: 14, lift: 9, power: 0.7 }); }
    }
  }
  // ---- what goes off one after another: a line of them, the sky over them ----
  const queue = [];
  const later = (at, fn) => queue.push({ at, fn });
  function queueFrame(dt) { for (let i = queue.length - 1; i >= 0; i--) { queue[i].at -= dt; if (queue[i].at <= 0) { const q = queue[i]; queue.splice(i, 1); q.fn(); } } }

  // ===================================================================================== what is done to her
  function takes(h) {
    if (!me.alive || phase !== 'fight') return;
    let amount = h.amount ?? 0;
    if (sundered.on) amount *= 0.3;
    if (guard > 0) amount *= 0.25;
    life -= amount;
    if (amount > 4) hitK = Math.min(1, hitK + 0.25 + amount / 300);
    if (h.kind === 'fire' || h.phenomenon === 'fire' || h.kind === 'blast' || h.kind === 'nova') burn = Math.min(1, burn + amount / 900);
    // (she is light: whatever throws, throws her)
    if (!sundered.on && (h.push > 0 || h.lift > 0) && h.dir) {
      vel.addScaledVector(tmp.set(h.dir.x, 0, h.dir.z).normalize(), (h.push ?? 0) * 1.3);
      if (h.lift > 0) { vel.y = Math.max(vel.y, h.lift * 1.2); grounded = false; }
      if ((h.push ?? 0) > 8 && act?.kind !== 'dive' && act?.kind !== 'fireworks') begin('flinch', { dur: 0.45 });
    }
    if (amount > 60) say('hurt', { p: mid(), big: Math.min(1, amount / 600) });
    // (a Hollow Purple through her, or something as great: she is in pieces)
    if (amount >= 600 && (h.kind === 'void' || h.kind === 'nova') && !sundered.on) shred(h.dir ?? fwdOf(yaw, V()), 3);
    if (life <= 0) fall();
    else if (!sundered.on && amount > 220 && Math.random() < 0.35 && act?.kind !== 'fireworks') { act = null; escape(); }
  }

  // ===================================================================================== cut, and put back
  // A cut through her takes her apart along it: each piece of her is drawn from her as she was when it went through,
  // cut off by the planes it is on the far side of, and moved as a whole. Cut again, the pieces it goes through are cut
  // again. Then she pulls the pin, and it all goes up, and she is standing in the smoke, whole.
  const sundered = { on: false, pieces: [], t: 0, mendAt: 0, joints: [], centre: V(), cuts: 0 };
  /** Her joints as she is now, in the world. */
  const jointsNow = () => body.joints.map((nm) => body.at(nm, V()));
  /** A new piece of her, off `planes` (each in the world as she was cut), moved now by M. */
  function makePiece(bases, M, v, w) {
    const live = bases.map((b) => b.clone().applyMatrix4(M));
    const last = bases[bases.length - 1];
    const seam = { v: new THREE.Vector4(last.normal.x, last.normal.y, last.normal.z, last.constant), k: { value: 0 } };
    const pc = body.piece(live, seam);
    scene.add(pc.group);
    const js = sundered.joints.filter((j) => bases.every((b) => b.distanceToPoint(j) > -0.02));
    const C = V(); for (const j of js) C.add(j); C.divideScalar(Math.max(1, js.length));
    return { pc, bases, live, seam, M: M.clone(), v: v.clone(), w: w.clone(), C, js, rest: false };
  }
  /** Taken apart along `plane` (the world now): every piece it goes through, in two. */
  function cutAlong(plane, push = 2.5) {
    if (!body) return false;
    let any = false;
    if (!sundered.on) {
      // (the first cut: she is held as she is, and drawn as pieces from now on)
      body.root.updateMatrixWorld(true);
      sundered.joints = jointsNow(); sundered.centre.copy(mid()); sundered.pieces = [];
      const one = { bases: [], M: new THREE.Matrix4(), v: vel.clone().multiplyScalar(0.3), w: V() };
      sundered.on = true; sundered.t = 0; sundered.cuts = 0; body.root.visible = false;
      act = null; vel.set(0, 0, 0); hover = 0;
      sundered.pending = [one];
    }
    const list = sundered.pending ?? sundered.pieces, next = [];
    sundered.pending = null;
    const Mi = new THREE.Matrix4();
    for (const p of list) {
      if (p.bases.length >= 6 || sundered.pieces.length + next.length > 12) { next.push(p); continue; }
      // (the cut, in the measure of the piece as it was cut)
      Mi.copy(p.M).invert();
      const local = plane.clone().applyMatrix4(Mi);
      const js = sundered.joints.filter((j) => p.bases.every((b) => b.distanceToPoint(j) > -0.02));
      const sd = js.map((j) => local.distanceToPoint(j));
      if (js.length && (!sd.some((x) => x > 0.03) || !sd.some((x) => x < -0.03))) { next.push(p); continue; }
      any = true;
      for (const sg of [1, -1]) {
        const keep = sg > 0 ? local.clone() : local.clone().negate();
        const out = keep.normal.clone().transformDirection(p.M);
        const v = p.v.clone().addScaledVector(out, push * (0.6 + 0.6 * Math.random())).add(V(0, 1 + Math.random() * 1.5, 0));
        const w = V(rnd(1), rnd(1), rnd(1)).normalize().multiplyScalar(1.5 + Math.random() * 3);
        next.push(makePiece([...p.bases, keep], p.M, v, w));
      }
      if (p.pc) { p.pc.dispose(); }
    }
    sundered.pieces = next.filter((p) => p.pc);
    if (!any && !sundered.pieces.length) { sundered.on = false; body.root.visible = true; return false; }
    sundered.cuts++;
    // (what comes out of her where she is cut: sparks, and black)
    const at = sundered.centre;
    for (let i = 0; i < 26; i++) { const p = tmp.copy(at).add(tmp2.set(rnd(0.8), rnd(0.9), rnd(0.8))); plane.projectPoint(p, p); const o = (i % 2 ? 1 : -1) * (1 + Math.random() * 3); fx.spawn({ kind: i % 3 ? 1 : 4, x: p.x, y: p.y, z: p.z, vx: plane.normal.x * o + rnd(1.5), vy: plane.normal.y * o + 1 + Math.random() * 3, vz: plane.normal.z * o + rnd(1.5), life: 0.5 + 0.6 * Math.random(), size: i % 3 ? [0.06, 0.03] : [0.06, 0.05], colour: i % 3 ? [1.7, 0.7, 0.2] : [0.03, 0.02, 0.02], grav: -12, drag: 0.6, rot: Math.random() * TAU, spin: rnd(10) }); }
    shake = Math.max(shake, 0.5);
    say('cut', { p: at.clone() });
    return true;
  }
  /** Torn apart by something great going through her, along `way`: so many cuts at once. */
  function shred(way, n) {
    const c = mid(V());
    for (let i = 0; i < n; i++) {
      const nrm = V(rnd(1), rnd(1), rnd(1)).normalize(); if (i === 0) nrm.crossVectors(way, V(0, 1, 0)).normalize();
      cutAlong(new THREE.Plane().setFromNormalAndCoplanarPoint(nrm, c.clone().add(V(rnd(0.2), rnd(0.35), rnd(0.2)))), 4);
    }
    if (sundered.on) sundered.mendAt = sundered.t + MEND_SHRED + 0.5;
  }
  /** The pieces, each frame: falling, tumbling, coming to rest; then she is put back. */
  const Mt = new THREE.Matrix4(), Mr = new THREE.Matrix4(), Mb = new THREE.Matrix4(), Qw = new THREE.Quaternion();
  function sunderFrame(dt) {
    sundered.t += dt;
    for (const p of sundered.pieces) {
      if (!p.rest) {
        p.v.y -= GRAV * 0.8 * dt;
        const c = tmp.copy(p.C).applyMatrix4(p.M), g = ground(c.x, c.z);
        if (c.y + p.v.y * dt < g + 0.18) { p.v.y = Math.abs(p.v.y) * 0.25; p.v.x *= 0.5; p.v.z *= 0.5; p.w.multiplyScalar(0.5); if (Math.hypot(p.v.x, p.v.y, p.v.z) < 0.6) p.rest = true; }
        // (moved by v, and turned about its middle by w)
        const ang = p.w.length() * dt;
        Mt.makeTranslation(p.v.x * dt, p.v.y * dt, p.v.z * dt);
        if (ang > 1e-5) { Qw.setFromAxisAngle(tmp2.copy(p.w).normalize(), ang); Mr.makeTranslation(c.x, c.y, c.z).multiply(Mb.makeRotationFromQuaternion(Qw)).multiply(Mb.clone().makeTranslation(-c.x, -c.y, -c.z)); p.M.premultiply(Mr); }
        p.M.premultiply(Mt);
      }
      p.live.forEach((l, i) => l.copy(p.bases[i]).applyMatrix4(p.M));
      const last = p.live[p.live.length - 1]; p.seam.v.set(last.normal.x, last.normal.y, last.normal.z, last.constant);
      p.seam.k.value = smooth(sundered.t, sundered.mendAt - 0.5, sundered.mendAt);
      p.pc.place(p.M);
    }
    if (sundered.t >= sundered.mendAt) mend();
  }
  /** She pulls the pin again: what is left of her goes up, and she is standing in the smoke, whole. */
  function mend() {
    const at = V(); let n = 0;
    for (const p of sundered.pieces) { at.add(tmp.copy(p.C).applyMatrix4(p.M)); n++; p.pc.dispose(); }
    sundered.pieces = []; sundered.on = false;
    if (n) at.divideScalar(n); else at.copy(sundered.centre);
    const g = ground(at.x, at.z);
    // (she comes back up where most of her was, on her feet)
    me.pos.set(at.x, Math.max(g, Math.min(me.pos.y, at.y)), at.z); if (me.pos.y < g + 0.5) me.pos.y = g;
    grounded = me.pos.y <= g + 0.02; vel.set(0, 0, 0);
    boom(tmp.copy(me.pos).setY(me.pos.y + 1.1 * S), 2.8, { hurt: 14, push: 12, lift: 5, power: 0.5, dark: 0.6 });
    say('mend', { p: me.pos.clone() });
    body.root.visible = true; guard = 0.7; hitK = 1;
    begin('land', { dur: 0.5 });
  }
  function unsunder() { for (const p of sundered.pieces) p.pc.dispose(); sundered.pieces = []; sundered.pending = null; sundered.on = false; }

  /** A Cleave's sheet through her: says whether it took her apart. */
  function sunder(sheet, kind = 'slash', amount = 480) {
    if (!body || !me.alive || phase !== 'fight') return false;
    const n = sheet.n, eye = sheet.eye;
    const m = mid(V()).sub(eye), along = m.length(), ang = Math.atan2(m.dot(sheet.e2), m.dot(sheet.e1));
    const lo = Math.min(0, sheet.theta) - 0.25, hi = Math.max(0, sheet.theta) + 0.25;
    if (along > sheet.reach + 4 || ang < lo || ang > hi) return false;
    const plane = new THREE.Plane(n.clone(), -n.dot(eye));
    if (!sundered.on) {
      body.root.updateMatrixWorld(true);
      const sd = jointsNow().map((p) => plane.distanceToPoint(p));
      if (!sd.some((x) => x > 0.02) || !sd.some((x) => x < -0.02)) return false;
    }
    takes({ kind, amount, at: eye.clone() });
    if (!me.alive || phase !== 'fight') return true;
    if (!cutAlong(plane, 2.2)) return false;
    sundered.mendAt = Math.max(sundered.mendAt, sundered.t + (kind === 'shrine' || kind === 'barrage' ? MEND_SHRED : MEND));
    return true;
  }
  /** A small cut across her (the Shrine's, a flying slash): it hurts, and sparks. */
  function gash(a, b, deep = 0.5) {
    if (!me.alive || phase !== 'fight') return;
    for (let i = 0; i < 6; i++) { const p = tmp.copy(a).lerp(b, Math.random()); fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: rnd(3), vy: 1 + Math.random() * 3, vz: rnd(3), life: 0.3 + 0.3 * Math.random(), size: [0.05, 0.02], colour: [1.7, 0.8, 0.25], grav: -10 }); }
    hitK = Math.min(1, hitK + 0.2 * deep);
  }
  // ---- the Shrine: while she is in it she is cut, and cut, and goes up, and is cut again ----
  let shrineAt = null, shrineR = 0, shrineFor = 0, shrineNext = 0;
  function shrine(C, R) { shrineAt = C; shrineR = R; shrineFor = 0.15; }
  function shrineFrame(dt) {
    shrineFor -= dt;
    if (shrineFor <= 0 || !shrineAt || phase !== 'fight' || !me.alive) return;
    if (Math.hypot(me.pos.x - shrineAt.x, me.pos.z - shrineAt.z) > shrineR) return;
    shrineNext -= dt;
    if (shrineNext > 0) return;
    shrineNext = 0.18 + 0.1 * Math.random();
    if (sundered.on && sundered.cuts >= 5) return;
    const c = sundered.on ? sundered.centre : mid(V());
    const nrm = V(rnd(1), rnd(1), rnd(1)).normalize();
    takes({ kind: 'shrine', amount: 70 });
    if (me.alive && phase === 'fight' && cutAlong(new THREE.Plane().setFromNormalAndCoplanarPoint(nrm, c.clone().add(V(rnd(0.3), rnd(0.5), rnd(0.3)))), 3.2)) sundered.mendAt = Math.max(sundered.mendAt, sundered.t + MEND_SHRED);
  }

  // ===================================================================================== what she does
  function begin(kind, o = {}) { act = { kind, t: 0, dur: o.dur ?? 1, done: {}, ...o }; lastAct = kind; }
  /** Out of the way: an explosion under her and she is thrown clear, back and to one side. */
  function escape() {
    const d = tmp.set(me.pos.x - target().x, 0, me.pos.z - target().z).normalize();
    leftOf(yaw, side);
    const dir = d.addScaledVector(side, Math.random() < 0.5 ? 0.9 : -0.9).normalize();
    boom(tmp2.copy(me.pos).setY(me.pos.y + 0.3), 1.3, { power: 0.2, quiet: false });
    vel.copy(dir).multiplyScalar(17).setY(7); grounded = false; hover = 0;
    begin('hop', { dur: 0.7 });
  }
  /** What next: by how far they are, what she has just done, and what waits. */
  function choose() {
    const T = target(), d = Math.hypot(T.x - me.pos.x, T.z - me.pos.z), k = life / LIFE;
    for (const key in coolOf) coolOf[key] = Math.max(0, coolOf[key]);
    // (brought low, once and again: the sky)
    if ((k < 0.42 && rageSeen === 0) || (k < 0.16 && rageSeen === 1)) { rageSeen++; begin('fireworks', { dur: 5.2 }); say('rage'); return; }
    const opts = [];
    const can = (kind, w) => { if ((coolOf[kind] ?? 0) <= 0 && w > 0) opts.push([kind, kind === lastAct ? w * 0.35 : w]); };
    if (d < 3.6) { can('punch', 4); can('kick', 3); can('burst', 2.2); can('escape', 0.8); }
    else if (d < 13) { can('dash', 3); can('throw', 2.2); can('chain', 1.8); can('snap', 1.8); can('flick', 2.6); can('torpedo', 2.2); }
    else { can('dash', 2.5); can('throw', 2.2); can('snap', 2.2); can('dive', 2); can('flick', 2.2); can('torpedo', 2.6); }
    if (!opts.length) { begin('run', { dur: 0.5 }); return; }
    let r = Math.random() * opts.reduce((s, o) => s + o[1], 0), pick = opts[0][0];
    for (const [kind, w] of opts) { r -= w; if (r <= 0) { pick = kind; break; } }
    const fury = 1 + 0.5 * (1 - k);
    if (pick === 'escape') { escape(); coolOf.escape = 4; return; }
    coolOf[pick] = { punch: 1.2, kick: 1.6, burst: 6, dash: 2.2, throw: 3.6, chain: 5, snap: 4.5, dive: 7, flick: 4, torpedo: 5.5 }[pick] / fury;
    begin(pick, { dur: { punch: 0.62, kick: 0.66, burst: 0.95, dash: 0.75, throw: 0.95, chain: 1.25, snap: 1.5, dive: 3.2, flick: 1.15, torpedo: 9 }[pick] / (pick === 'dive' || pick === 'torpedo' ? 1 : Math.sqrt(fury)) });
  }

  // ---- each move: what she does with herself (W, as she faces), and what happens ----
  function actFrame(dt) {
    const a = act; a.t += dt;
    const u = a.t / a.dur, T = target(), toT = tmp.set(T.x - me.pos.x, 0, T.z - me.pos.z), d = toT.length();
    const once = (key, at) => { if (u >= at && !a.done[key]) { a.done[key] = true; return true; } return false; };
    const faceT = (rate = 10) => { const want = Math.atan2(toT.x, toT.z); yaw += wrap(want - yaw) * Math.min(1, dt * rate); };
    snap = 14;
    switch (a.kind) {
      case 'run': faceT(); runToward(T, d > 9 ? 1 : d < 5 ? -0.6 : 0.2, dt); break;
      case 'flinch': W.chest = [-14, 0, rnd(4)]; W.head = [-10, 0, 0]; W.armL.at = [0.32, 1.05, -0.12]; W.armR.at = [-0.32, 1.05, -0.12]; break;
      case 'hop': W.hips = [0, -0.06, 0]; W.chest = [10, 0, 0]; W.armL.at = [0.5, 1.2, -0.1]; W.armR.at = [-0.5, 1.2, -0.1]; break;
      case 'land': W.hips = [0, -0.16 * (1 - u), 0]; W.chest = [18 * (1 - u), 0, 0]; break;
      case 'punch': {
        faceT(14);
        // (in close on a little burst, the right fist back, then out, and it goes off where it lands)
        if (u < 0.4) { W.hips = [0, -0.07, -0.03]; W.hipTurn = [0, 25, 0]; W.chest = [8, 20, 0]; W.armR.at = [-0.18, 1.28, -0.12]; W.armR.bend = [-1, -0.5, -0.2]; W.armL.at = [0.22, 1.18, 0.25]; if (d > 1.6) runToward(T, 1.4, dt); }
        else { snap = 40; W.hips = [0, -0.05, 0.08]; W.hipTurn = [0, -20, 0]; W.chest = [12, -25, 0]; W.armR.at = [-0.04, 1.3, 0.72]; W.armR.bend = [-0.6, -1, 0]; W.armL.at = [0.25, 1.1, -0.15]; }
        if (once('hit', 0.47)) { const f = bodyAt(-0.04, 1.3, 0.78); boom(f, 1.7, { hurt: 20, push: 22, lift: 8, power: 0.75 }); vel.addScaledVector(fwdOf(yaw, fwd), -4); }
        break;
      }
      case 'kick': {
        faceT(14);
        if (u < 0.35) { W.hips = [0, -0.05, -0.03]; W.chest = [-8, 0, 0]; W.armL.at = [0.4, 1.25, 0.05]; W.armR.at = [-0.4, 1.25, 0.05]; if (d > 1.8) runToward(T, 1.3, dt); }
        else { snap = 34; W.hips = [0, 0.02, -0.05]; W.chest = [-20, 0, 0]; W.armL.at = [0.5, 1.15, -0.15]; W.armR.at = [-0.5, 1.15, -0.15]; a.kickK = smooth(u, 0.35, 0.5) * (1 - smooth(u, 0.75, 1)); }
        if (once('hit', 0.5)) { const f = bodyAt(-0.1, 1.0, 0.85); boom(f, 1.7, { hurt: 20, push: 20, lift: 10, power: 0.75 }); }
        break;
      }
      case 'burst': {
        // (everything about her goes off at once)
        W.hips = [0, -0.08 * (1 - u), 0]; W.chest = [-12 * smooth(u, 0.3, 0.45), 0, 0]; W.head = [-15 * smooth(u, 0.3, 0.45), 0, 0];
        const out = smooth(u, 0.3, 0.42); W.armL.at = [lerp(0.15, 0.66, out), lerp(1.0, 1.45, out), 0.05]; W.armR.at = [lerp(-0.15, -0.66, out), lerp(1.0, 1.45, out), 0.05];
        if (once('go', 0.38)) { for (let i = 0; i < 7; i++) { const ang = (i / 7) * TAU + Math.random() * 0.4; later(i * 0.035, () => boom(V(me.pos.x + Math.sin(ang) * 2.8, me.pos.y + 0.6 + Math.random(), me.pos.z + Math.cos(ang) * 2.8), 2.0, { hurt: 22, push: 18, lift: 9, power: 0.6, quiet: i > 1 })); } shake = Math.max(shake, 0.8); }
        break;
      }
      case 'dash': {
        // (crouched; an explosion at her back, and she is thrown at them)
        faceT(12);
        if (u < 0.3) { W.hips = [0, -0.15, -0.05]; W.chest = [25, 0, 0]; W.armL.at = [0.25, 0.9, -0.3]; W.armR.at = [-0.25, 0.9, -0.3]; }
        else { W.hips = [0, -0.05, 0]; W.chest = [32, 0, 0]; W.head = [-25, 0, 0]; W.armL.at = [0.2, 1.0, -0.5]; W.armR.at = [-0.2, 1.0, -0.5]; }
        if (once('go', 0.3)) {
          const back = bodyAt(0, 0.8, -0.7);
          boom(back, 1.4, { power: 0.25 });
          const lead = tmp2.set(T.x - me.pos.x, 0, T.z - me.pos.z), far = lead.length(); lead.normalize();
          const sp = clamp(far * 2.4, 14, 30);
          vel.copy(lead).multiplyScalar(sp); vel.y = 2.5 + far * 0.08; grounded = false;
          a.dur = a.t + clamp(far / sp, 0.25, 0.8) + 0.05;
        }
        if (u > 0.3 && !a.done.end && d < 2.2) { a.done.end = true; vel.multiplyScalar(0.2); act = null; begin(Math.random() < 0.6 ? 'punch' : 'kick', { dur: 0.5 }); act.t = 0.4 * act.dur * 0.9; }
        break;
      }
      case 'throw': {
        faceT(10);
        // (the right arm back and over, and a handful of bombs let go at the top of it)
        const sw = smooth(u, 0.2, 0.5);
        W.chest = [lerp(-10, 18, sw), lerp(25, -20, sw), 0]; W.hipTurn = [0, lerp(15, -10, sw), 0];
        W.armR.at = sw < 0.5 ? [-0.3, 1.55, -0.25] : [-0.15, 1.45, 0.55]; W.armR.bend = [-1, 0.5, -0.5]; W.armL.at = [0.35, 1.2, 0.3];
        if (once('go', 0.48)) {
          const n = 3 + Math.round(Math.random() * 2 + (1 - life / LIFE) * 2), from = bodyAt(-0.15, 1.6, 0.4);
          for (let i = 0; i < n; i++) {
            const lead = tmp2.copy(T).addScaledVector(walker.vel, 0.4).add(V(rnd(2.6), 0, rnd(2.6)));
            lead.y = ground(lead.x, lead.z) + 0.2;
            throwBomb(from, lead, clamp(d / 17, 0.55, 1.25) + i * 0.06);
          }
          say('throw', { p: from });
        }
        break;
      }
      case 'snap': {
        faceT(12);
        // (she points at them: the ground under them is marked; and she snaps her fingers, and it goes up)
        W.armR.at = [-0.12, 1.42, 0.7]; W.armR.bend = [-1, -0.2, 0]; W.chest = [0, -12, 0]; W.head = [-5, -8, -10]; W.armL.at = [0.22, 0.88, 0.05];
        if (once('mark', 0.18)) {
          const lead = tmp2.copy(walker.vel).setY(0).multiplyScalar(0.9);
          const n = life / LIFE < 0.5 ? 4 : 3, delay = a.dur * 0.62;
          mark(V(T.x, 0, T.z), delay, 3.1, 22);
          mark(V(T.x + lead.x, 0, T.z + lead.z).add(V(rnd(1.5), 0, rnd(1.5))), delay + 0.08, 2.7, 22);
          for (let i = 2; i < n; i++) { const ang = Math.random() * TAU, rr = 3.5 + Math.random() * 3; mark(V(T.x + Math.sin(ang) * rr, 0, T.z + Math.cos(ang) * rr), delay + 0.05 * i, 2.6, 20); }
        }
        if (once('click', 0.78)) say('snap', { p: bodyAt(-0.12, 1.42, 0.7) });
        break;
      }
      case 'chain': {
        faceT(8);
        // (down on one knee, her hand flat to the ground: a line of it runs out at them, and on past)
        const down = smooth(u, 0.1, 0.3);
        W.hips = [0, -0.32 * down, 0]; W.chest = [30 * down, 0, 0]; W.armR.at = [-0.15, lerp(0.9, 0.12, down), lerp(0.1, 0.45, down)]; W.armR.bend = [-0.5, 1, 0]; W.armL.at = [0.3, 0.75, -0.1];
        a.kneel = down;
        if (once('go', 0.32)) {
          const dir = tmp2.set(T.x - me.pos.x, 0, T.z - me.pos.z).normalize().clone(), start = bodyAt(-0.15, 0, 0.6);
          const n = Math.round(clamp(d / 1.8, 6, 16)) + 4;
          for (let i = 0; i < n; i++) { const p = start.clone().addScaledVector(dir, 1.2 + i * 1.85).add(V(rnd(0.5), 0, rnd(0.5))); p.y = ground(p.x, p.z) + 0.6; later(i * 0.06, () => boom(p, 1.7 + (i % 3 === 0 ? 0.5 : 0), { hurt: 14, push: 12, lift: 10, power: 0.6, quiet: i % 2 === 1 })); }
          say('slam', { p: start });
        }
        break;
      }
      case 'dive': {
        // (up on an explosion, high over them; curled at the top; and down on them fist first, and all of it goes off)
        if (!a.stage) {
          W.hips = [0, -0.16, 0]; W.chest = [15, 0, 0]; W.armL.at = [0.3, 0.8, -0.2]; W.armR.at = [-0.3, 0.8, -0.2]; faceT(8);
          if (a.t > 0.3) { boom(tmp2.copy(me.pos).setY(me.pos.y + 0.2), 2.2, { power: 0.4 }); vel.set(toT.x * 0.25, 19, toT.z * 0.25); grounded = false; a.stage = 'up'; }
        } else if (a.stage === 'up') {
          W.hips = [0, 0, 0]; W.chest = [-15, 0, 0]; W.armL.at = [0.25, 1.75, 0.1]; W.armR.at = [-0.25, 1.75, 0.1];
          if (vel.y < 1.5) { a.stage = 'hang'; a.hang = 0; hover = 1; hoverY = me.pos.y; vel.set(0, 0, 0); }
        } else if (a.stage === 'hang') {
          faceT(14); a.hang += dt;
          W.hips = [0, 0.12, 0]; W.chest = [35, 0, 0]; W.head = [-20, 0, 0]; W.armL.at = [0.18, 1.1, 0.2]; W.armR.at = [-0.1, 1.3, 0.35]; a.tuck = 1;
          if (a.hang > 0.38) {
            hover = 0; a.stage = 'down'; a.tuck = 0;
            const aimAt = tmp2.copy(T).addScaledVector(walker.vel, 0.25);
            vel.set(aimAt.x - me.pos.x, aimAt.y - me.pos.y, aimAt.z - me.pos.z).normalize().multiplyScalar(34);
            boom(bodyAt(0, 1.6, -0.3), 1.5, { power: 0.2, quiet: true });
            say('dive', { p: me.pos.clone() });
          }
        } else if (a.stage === 'down') {
          snap = 30; W.chest = [40, 0, 0]; W.head = [-35, 0, 0]; W.armR.at = [-0.08, 1.15, 0.75]; W.armR.bend = [-1, 0, 0]; W.armL.at = [0.3, 1.4, -0.3];
          if (grounded || a.t > a.dur - 0.5) {
            a.stage = 'after'; a.after = 0;
            boom(tmp2.copy(me.pos).setY(me.pos.y + 0.8), 4.4, { hurt: 40, push: 26, lift: 12, power: 1.1, dark: 0.55 });
            vel.set(0, 0, 0);
          }
        } else {
          a.after += dt; W.hips = [0, -0.3 * (1 - smooth(a.after, 0.2, 0.6)), 0]; W.chest = [25, 0, 0]; W.armR.at = [-0.15, 0.2, 0.4];
          if (a.after > 0.65) act = null;
        }
        if (act === a && a.t > a.dur + 1) { hover = 0; act = null; }
        return;
      }
      case 'fireworks': {
        // (up, and she stays up, her arms out; and all about them goes off, again and again)
        if (!a.up) { a.up = true; boom(tmp2.copy(me.pos).setY(me.pos.y + 0.2), 2.4, { power: 0.4 }); vel.set(0, 16, 0); grounded = false; hover = 0; a.next = 0.7; }
        if (a.t > 0.55 && hover === 0 && a.t < a.dur - 0.6) { hover = 1; hoverY = Math.max(me.pos.y, ground(me.pos.x, me.pos.z) + 9); }
        faceT(6);
        W.hips = [0, 0, 0]; W.chest = [-12, 0, 0]; W.head = [-18, 0, -8];
        W.armL.at = [0.6, 1.75, 0.15]; W.armR.at = [-0.6, 1.75, 0.15];
        a.next -= dt;
        if (a.next <= 0 && a.t < a.dur - 0.7) {
          a.next = 0.11 + 0.08 * Math.random();
          const ang = Math.random() * TAU, rr = Math.random() < 0.35 ? Math.random() * 2 : 2 + Math.random() * 7;
          const p = V(T.x + Math.sin(ang) * rr, 0, T.z + Math.cos(ang) * rr);
          if (Math.random() < 0.5) mark(p, 0.55 + Math.random() * 0.3, 2.4, 16);
          else { p.y = ground(p.x, p.z) + 4 + Math.random() * 8; boom(p, 2 + Math.random() * 1.6, { hurt: 10, push: 8, lift: 4, power: 0.3, quiet: Math.random() < 0.6, scorch: false, pal: [PALETTE.pink, PALETTE.green, PALETTE.blue, PALETTE.violet, PALETTE.warm][Math.floor(Math.random() * 5)] }); }
        }
        if (a.t >= a.dur - 0.6) hover = 0;
        break;
      }
      case 'flick': {
        // (her hands up before her, the fingertips alight; then a flick of every finger, and the sparks go)
        faceT(10);
        const up = smooth(u, 0.0, 0.35);
        W.chest = [-6 * up, 0, 0]; W.head = [-6, 0, 8];
        W.armL = { at: [lerp(0.3, 0.34, up), lerp(0.88, 1.32, up), lerp(0.08, 0.34, up)], bend: [1, -0.5, -0.5] };
        W.armR = { at: [lerp(-0.3, -0.34, up), lerp(0.88, 1.32, up), lerp(0.08, 0.34, up)], bend: [-1, -0.5, -0.5] };
        if (u > 0.5) { snap = 30; W.armL.at = [0.5, 1.2, 0.45]; W.armR.at = [-0.5, 1.2, 0.45]; }
        if (u < 0.52) for (const hn of ['LHandEnd', 'RHandEnd']) { const p = body.at(hn, tmp2); for (let f = 0; f < 2; f++) fx.spawn({ kind: f ? 3 : 6, x: p.x + rnd(0.05), y: p.y + rnd(0.05), z: p.z + rnd(0.05), life: 0.08, size: f ? [0.12, 0.04] : [0.35, 0.5], colour: [1.8, 1.1, 0.4], alpha: 0.9 }); }
        if (once('go', 0.5)) {
          const n = 6 + Math.round(4 * (1 - life / LIFE));
          for (let i = 0; i < n; i++) flickSpark(body.at(i % 2 ? 'LHandEnd' : 'RHandEnd', V()), SPARK_PAL[i % SPARK_PAL.length]);
          say('snap', { p: mid() }); say('throw', { p: mid() });
        }
        break;
      }
      case 'torpedo': {
        // (her right forearm becomes a torpedo; an explosion at her back, and she is fired at them, arm first)
        if (a.stage !== 'fly') faceT(10);
        if (!a.stage) {
          torpWant = 1;
          W.chest = [8, 24, 0]; W.hipTurn = [0, 18, 0]; W.hips = [0, -0.1, -0.04]; W.armR = { at: [-0.26, 1.2, -0.28], bend: [-1, 0, -0.3] }; W.armL = { at: [0.28, 1.12, 0.32], bend: [1, -0.3, -0.4] };
          if (Math.random() < 0.6) { const e = body.at('RFore', tmp2); fx.spawn({ kind: 1, x: e.x, y: e.y, z: e.z, vx: rnd(3), vy: 1 + Math.random() * 3, vz: rnd(3), life: 0.3, size: [0.06, 0.03], colour: [1.8, 0.9, 0.3], grav: -8 }); }
          if (a.t > 0.5) {
            a.stage = 'fly'; a.fly = 0; a.puff = 0;
            boom(bodyAt(-0.1, 1.15, -0.7), 1.7, { power: 0.3 });
            const aimAt = targetMid(tmp2).addScaledVector(walker.vel, 0.18);
            vel.copy(aimAt).sub(mid(tmp3)).normalize().multiplyScalar(34); grounded = false; hover = 0;
            say('dive', { p: me.pos.clone() });
          }
        } else if (a.stage === 'fly') {
          snap = 30; torpWant = 1;
          W.hips = [0, 0, 0]; W.hipTurn = [0, -10, 0]; W.chest = [28, -12, 0]; W.head = [-22, 0, 0]; W.armR = { at: [-0.06, 1.32, 0.82], bend: [-1, 0, 0] }; W.armL = { at: [0.3, 0.98, -0.45], bend: [1, 0, -0.5] };
          a.fly += dt; vel.y += GRAV * 0.92 * dt;
          yaw += wrap(Math.atan2(vel.x, vel.z) - yaw) * Math.min(1, dt * 12);
          // (driven by explosions, one after another at her elbow)
          a.puff -= dt;
          if (a.puff <= 0) { a.puff = 0.06; const e = body.at('RFore', tmp2); booms.burst(e.clone().addScaledVector(vel, -0.03), 0.7, PALETTE.warm, 0.6); }
          const nose = body.at('RHandEnd', V()).addScaledVector(tmp3.copy(vel).normalize(), 0.3);
          if (nose.distanceTo(targetMid(tmp3)) < 1.7 || a.fly > 0.8 || (grounded && a.fly > 0.12) || (ruin && ruin.touches(nose, 0.3))) {
            boom(nose, 3.3, { hurt: 28, push: 26, lift: 10, power: 1.05, dark: 0.5 });
            vel.multiplyScalar(0.12); a.stage = 'after'; a.after = 0; shake = Math.max(shake, 1);
          }
        } else {
          a.after += dt; torpWant = 0; snap = 10;
          W.chest = [10, 0, 0]; W.armR = { at: [-0.32, 1.0, 0.3], bend: [-1, -0.3, -0.5] };
          if (a.after > 0.6) act = null;
        }
        break;
      }
      case 'grab': {
        // In the air, they are hers: up to them on an explosion; hold of them; round and round, faster and faster, all
        // the sky about them going off in every colour, the eye far back to see it; then down, thrown at the ground,
        // and she after them on her explosions, and on them as they land.
        const T = targetMid(tmp2);
        if (!a.stage) {
          a.stage = 'go'; a.go = 0;
          boom(tmp3.copy(me.pos).setY(me.pos.y + 0.2), 2, { power: 0.3 });
          grounded = false; hover = 0; say('dive', { p: me.pos.clone() });
        }
        if (a.stage === 'go') {
          a.go += dt;
          // (straight at them, wherever they go)
          vel.copy(T).sub(mid(tmp3)).normalize().multiplyScalar(30);
          yaw += wrap(Math.atan2(vel.x, vel.z) - yaw) * Math.min(1, dt * 14);
          W.chest = [25, 0, 0]; W.head = [-15, 0, 0]; W.armL = { at: [0.16, 1.3, 0.62], bend: [1, 0, -0.5] }; W.armR = { at: [-0.16, 1.3, 0.62], bend: [-1, 0, -0.5] }; snap = 22;
          if (Math.random() < 0.8) booms.burst(bodyAt(0, 0.6, -0.4, tmp3), 0.55, PALETTE.warm, 0.5);
          if (mid(tmp3).distanceTo(T) < 1.9) {
            if (player.hold(me)) {
              a.stage = 'hold'; a.hold = 0; a.ang = Math.atan2(T.z - me.pos.z, T.x - me.pos.x); a.cam = a.ang + Math.PI * 0.6; a.next = 0;
              a.C = me.pos.clone(); a.C.y = Math.max(me.pos.y, ground(me.pos.x, me.pos.z) + 5); hover = 1; hoverY = a.C.y; vel.set(0, 0, 0);
              grabLock = true; viewWant = 1; shake = Math.max(shake, 0.6); say('bang', { p: T.clone() });
            } else { act = null; break; }
          }
          if (a.go > 0.9) { act = null; break; }
        } else if (a.stage === 'hold') {
          a.hold += dt;
          const k = clamp(a.hold / 2.6, 0, 1);
          a.ang += lerp(4, 15, k * k) * dt;
          // (she turns where she hangs; they go round her at arm's length)
          me.pos.x += (a.C.x - me.pos.x) * Math.min(1, dt * 6); me.pos.z += (a.C.z - me.pos.z) * Math.min(1, dt * 6);
          hoverY = a.C.y + Math.sin(a.hold * 3) * 0.3;
          const R = 1.8, c = mid(tmp3);
          walker.feet.set(c.x + Math.cos(a.ang) * R, c.y - 1.0 + Math.sin(a.ang * 2) * 0.25, c.z + Math.sin(a.ang) * R);
          walker.vel.set(0, 0, 0); walker.grounded = false; walker.flying = false;
          yaw = Math.atan2(Math.cos(a.ang), Math.sin(a.ang));
          W.hips = [0, 0.05, 0]; W.chest = [-18, 0, 0]; W.head = [-10, 0, 0]; W.armL = { at: [0.12, 1.36, 0.66], bend: [1, -0.2, -0.3] }; W.armR = { at: [-0.12, 1.36, 0.66], bend: [-1, -0.2, -0.3] }; snap = 18; a.tuck = 1;
          // (all about them going off, in every colour, quicker as they go faster)
          a.next -= dt;
          if (a.next <= 0) {
            a.next = lerp(0.13, 0.05, k);
            const th = Math.random() * TAU, ph = (Math.random() - 0.35) * 1.4, rr = 4.5 + Math.random() * 4;
            const p = V(a.C.x + Math.cos(th) * Math.cos(ph) * rr, a.C.y + Math.sin(ph) * rr + 1, a.C.z + Math.sin(th) * Math.cos(ph) * rr);
            { const toEye = tmp3.copy(view.eye).sub(a.C).setY(0).normalize(), off = V(p.x - a.C.x, 0, p.z - a.C.z), along = off.dot(toEye); if (along > 0) { p.x -= toEye.x * along * 2; p.z -= toEye.z * along * 2; } }
            boom(p, 1.6 + Math.random() * 1.6, { power: 0, quiet: Math.random() < 0.55, scorch: false, pal: [PALETTE.pink, PALETTE.green, PALETTE.blue, PALETTE.violet, PALETTE.warm][Math.floor(Math.random() * 5)], dark: 0.1 });
          }
          // (the eye far back, going round them the other way, to see all of it)
          a.cam -= dt * 0.35;
          const far = lerp(14, 19, k);
          view.eye.set(a.C.x + Math.cos(a.cam) * far, a.C.y + 4 + 2 * k, a.C.z + Math.sin(a.cam) * far);
          view.eye.y = Math.max(view.eye.y, ground(view.eye.x, view.eye.z) + 2);
          view.target.copy(a.C).setY(a.C.y + 0.6);
          cineFov += (-8 - cineFov) * Math.min(1, dt * 2);
          if (!player.held) { grabLock = false; viewWant = 0; act = null; hover = 0; break; }
          if (a.hold > 2.7) {
            // (and down: thrown at the ground, hard)
            player.release(me);
            const out = V(Math.cos(a.ang), 0, Math.sin(a.ang));
            walker.vel.set(out.x * 14, -24, out.z * 14); walker.grounded = false;
            entities.harm({ kind: 'blow', at: T.clone(), r: 1.5, amount: 14, from: me });
            a.stage = 'thrown'; a.thrown = 0; hover = 0; a.tuck = 0; boom(T.clone(), 1.8, { power: 0, pal: PALETTE.warm });
            say('throw', { p: T.clone() });
          }
        } else if (a.stage === 'thrown') {
          a.thrown += dt; torpWant = 1;
          view.target.lerp(walker.feet, Math.min(1, dt * 6));
          W.chest = [10, 0, 0]; W.armR = { at: [-0.45, 1.3, 0.4], bend: [-1, 0, -0.3] }; W.armL = { at: [0.4, 1.1, -0.2], bend: [1, 0, -0.3] };
          if (walker.grounded || a.thrown > 1.6) {
            // (they hit the ground, and it goes up under them; and she is already coming, her arm a torpedo)
            const f = walker.feet.clone();
            boom(f.setY(ground(f.x, f.z) + 0.6), 3.2, { hurt: 14, push: 10, lift: 7, power: 0.9, dark: 0.5 });
            grabLock = false; viewWant = 0; cineFov = 0;
            act = null; coolOf.torpedo = 0; begin('torpedo', { dur: 9 }); act.t = 0.46;
            break;
          }
        }
        break;
      }
      default: break;
    }
    if (act === a && a.t >= a.dur) act = null;
  }
  /** Running: toward them (`k` > 0), away (k < 0), or about them; a short way. */
  function runToward(T, k, dt) {
    const toT = tmp3.set(T.x - me.pos.x, 0, T.z - me.pos.z).normalize();
    leftOf(yaw, side);
    const want = toT.multiplyScalar(k).addScaledVector(side, (k > 0.5 ? 0.15 : 0.7) * Math.sin(t * 0.7)).normalize().multiplyScalar(RUN * (Math.abs(k) > 1 ? Math.abs(k) : 1));
    if (grounded) { vel.x += (want.x - vel.x) * Math.min(1, dt * 6); vel.z += (want.z - vel.z) * Math.min(1, dt * 6); }
  }

  // ===================================================================================== how she stands
  function stance(dt) {
    // (the devil's: weight low, loose, her head on one side; the girl's: standing)
    const devil = body.form >= 0.5;
    W.hips = devil ? [0, -0.05, 0] : [0.015, 0, 0]; W.hipTurn = devil ? [0, 0, 0] : [0, -6, 4]; W.spine = [0, 0, 0]; W.chest = devil ? [6, 0, 0] : [4, 0, 2]; W.neck = [0, 0, 0]; W.head = devil ? [6, 0, -12] : [6, 8, -13];
    W.armL = { at: devil ? [0.3, 0.88, 0.08] : [0.03, 0.86, 0.13], bend: [0.5, 0, -1] }; W.armR = { at: devil ? [-0.3, 0.88, 0.08] : [-0.03, 0.85, 0.14], bend: [-0.5, 0, -1] };
    feetAt = devil ? [[0.1, 0.03], [-0.1, -0.04]] : [[0.11, 0.06], [-0.1, -0.03]];
    // (running: leaning into it, the arms going with the legs)
    const sp = Math.hypot(vel.x, vel.z);
    if (grounded && sp > 0.6 && !act?.kneel) {
      const k = clamp(sp / RUN, 0, 1.4), s = Math.sin(gait * TAU);
      W.chest[0] += 18 * k; W.hips[1] -= 0.04 * k; W.head[0] -= 10 * k;
      W.armL.at = [0.22, 1.0 + 0.12 * k * Math.max(0, -s), 0.05 - 0.32 * k * s]; W.armR.at = [-0.22, 1.0 + 0.12 * k * Math.max(0, s), 0.05 + 0.32 * k * s];
      W.armL.bend = [0.2, -1, -0.6]; W.armR.bend = [-0.2, -1, -0.6];
    }
    // (in the air: her knees up a little, her arms out)
    if (!grounded && !act) { W.armL.at = [0.48, 1.18, 0.05]; W.armR.at = [-0.48, 1.18, 0.05]; }
    void dt;
  }
  function feetFrame(dt) {
    fwdOf(yaw, fwd); leftOf(yaw, side);
    const sp = Math.hypot(vel.x, vel.z), along = sp > 0.05 ? tmp.set(vel.x / sp, 0, vel.z / sp) : fwd;
    if (grounded && sp > 0.6) gait += dt * clamp(sp / 2.6, 1.1, 3.2);
    for (const f of feet) {
      const base = tmp2.copy(me.pos).addScaledVector(side, f.k * 0.1 * S);
      if (act?.kneel) {
        // (one knee down, the other foot planted)
        const kn = act.kneel;
        base.addScaledVector(fwd, f.k > 0 ? 0.25 * S * kn : -0.32 * S * kn);
        f.want.copy(base).setY(ground(base.x, base.z) + 0.08 * S);
      } else if (act?.kickK && f.k < 0) {
        f.want.copy(bodyAt(-0.1, 0.62 + 0.4 * act.kickK, 0.15 + 0.55 * act.kickK));
      } else if (!grounded || act?.tuck) {
        // (in the air: hanging under her, the knees bent)
        f.want.copy(base).addScaledVector(fwd, (act?.tuck ? 0.15 : -0.05) * S).setY(me.pos.y + (act?.tuck ? 0.42 : 0.16) * S + (f.k > 0 ? 0.05 : 0));
      } else if (sp > 0.6) {
        const ph = (gait + (f.k > 0 ? 0 : 0.5)) % 1, stride = clamp(sp * 0.13, 0.18, 0.62) * S;
        base.addScaledVector(along, -Math.cos(ph * TAU) * stride);
        f.want.copy(base).setY(ground(base.x, base.z) + 0.078 * S + Math.max(0, Math.sin(ph * TAU)) * 0.2 * S);
      } else {
        const fa = feetAt[f.k > 0 ? 0 : 1]; base.copy(me.pos).addScaledVector(side, fa[0] * S).addScaledVector(fwd, fa[1] * S);
        f.want.copy(base).setY(ground(base.x, base.z) + 0.078 * S);
      }
      f.at.lerp(f.want, Math.min(1, dt * 28));
    }
  }
  /** What she does with herself, eased toward, and laid on her. */
  function dress(dt, at = me.pos) {
    // (each part of her is sprung toward where it is wanted: quickly there, overshooting a hair, and settling; never a jerk)
    const k = snap, damp = 2 * k * 0.78, n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    const spring = (c, v, w) => { for (let s = 0; s < n; s++) for (let i = 0; i < 3; i++) { v[i] += (k * k * (w[i] - c[i]) - damp * v[i]) * h; c[i] += v[i] * h; } };
    for (const key of ['hips', 'hipTurn', 'spine', 'chest', 'neck', 'head']) spring(P[key], PV[key], W[key]);
    for (const arm of ['armL', 'armR']) { spring(P[arm].at, PV[arm].at, W[arm].at); spring(P[arm].bend, PV[arm].bend, W[arm].bend ?? [0, -0.3, -1]); }
    torpK += (torpWant - torpK) * Math.min(1, dt * (torpWant > torpK ? 7 : 5)); body.torpedo = torpK;
    fissK += (fissWant - fissK) * Math.min(1, dt * 6); body.fissure = fissK;
    body.root.visible = true;
    body.pose({
      at, yaw, hips: P.hips, hipTurn: P.hipTurn, spine: P.spine, chest: P.chest, neck: P.neck, head: P.head,
      armL: { at: P.armL.at, bend: P.armL.bend, clav: W.armL.clav }, armR: { at: P.armR.at, bend: P.armR.bend, clav: W.armR.clav },
      legL: { at: feet[0].at, bend: [0, 0, 1] }, legR: { at: feet[1].at, bend: [0, 0, 1] },
      swing: clamp(Math.hypot(vel.x, vel.z) / RUN, 0, 1) * Math.sin(gait * TAU) * 0.5 + (grounded ? 0 : 0.3),
    });
    swingK = 0; void swingK;
  }

  // ===================================================================================== moving
  function physics(dt) {
    const g = ground(me.pos.x, me.pos.z);
    if (hover > 0) { vel.y += ((hoverY - me.pos.y) * 7 - vel.y * 3.5) * dt; vel.x *= Math.exp(-dt * 3); vel.z *= Math.exp(-dt * 3); }
    else if (!grounded) vel.y -= GRAV * dt;
    me.pos.addScaledVector(vel, dt);
    if (me.pos.y <= g) {
      if (!grounded && vel.y < -9) { say('land', { p: me.pos.clone(), big: Math.min(1, -vel.y / 30) }); shake = Math.max(shake, 0.2); }
      me.pos.y = g; if (vel.y < 0) vel.y = 0; grounded = true;
    } else if (grounded && me.pos.y > g + 0.35) grounded = false;
    else if (grounded) me.pos.y = g;
    if (grounded && !(act?.kind === 'run') && !(act?.kind === 'punch' && act.t < act.dur * 0.4)) { const f = Math.exp(-dt * (act?.kind === 'dash' ? 0.6 : 7)); vel.x *= f; vel.z *= f; }
    else if (!grounded) { const f = Math.exp(-dt * 0.3); vel.x *= f; vel.z *= f; }
    // (kept to the meadow)
    const hx = me.pos.x - world.home[0], hz = me.pos.z - world.home[1], hd = Math.hypot(hx, hz), edge = world.edge - 6;
    if (hd > edge) { me.pos.x = world.home[0] + (hx / hd) * edge; me.pos.z = world.home[1] + (hz / hd) * edge; vel.x *= -0.3; vel.z *= -0.3; }
    // (what is built in her way, she goes through: it goes up)
    const sp = Math.hypot(vel.x, vel.z);
    breachT -= dt;
    if (ruin && sp > 5 && breachT <= 0 && ruin.touches(tmp.copy(me.pos).setY(me.pos.y + 0.9 * S).addScaledVector(fwdOf(Math.atan2(vel.x, vel.z), fwd), 0.6), 0.5)) { breachT = 0.25; boom(tmp.copy(me.pos).setY(me.pos.y + 0.9 * S).addScaledVector(fwd, 0.9), 1.5, { power: 0.8 }); }
  }
  let breachT = 0;

  // ===================================================================================== the button
  function placeFor(feet0, way) {
    for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 3.14]) for (const d of [AHEAD, AHEAD - 3, AHEAD + 4]) {
      const ang = way + turn, x = feet0.x + Math.sin(ang) * d, z = feet0.z + Math.cos(ang) * d, g = world.ground(x, z);
      if (g < world.water + 0.1 || Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 6) continue;
      if (ruin && (ruin.touches(V(x, g + 1, z), 1.5) || ruin.touches(V(x, g + 2.5, z), 1.5))) continue;
      if (world.colliders.some((c) => !c.tree?.down && Math.hypot(c.x - x, c.z - z) < c.r + 1.2)) continue;
      return V(x, g, z);
    }
    const x = feet0.x + Math.sin(way) * AHEAD, z = feet0.z + Math.cos(way) * AHEAD;
    return V(x, ground(x, z), z);
  }
  function start(feet0, way) {
    phase = 'ritual'; held = 0; step = 0; t = 0;
    caster.copy(feet0); spawn.copy(placeFor(feet0, way));
    hud?.words(WORDS, 0, ['', '', 'name']);
    say('begin');
  }
  function fizzle() { phase = 'idle'; hud?.quiet(); say('fizzle'); cool = 0.4; }
  function commit() {
    phase = 'summon'; t = 0;
    fuse.on = true; fuse.from.copy(caster); fuse.to.copy(spawn); fuse.k = 0;
    say('commit', { p: caster.clone() });
  }
  /** She is there, the girl, at the place, facing whoever called her. */
  function manifest() {
    me.pos.copy(spawn); yaw = Math.atan2(caster.x - spawn.x, caster.z - spawn.z); vel.set(0, 0, 0); grounded = true; hover = 0; act = null;
    life = LIFE; rage = 0; rageSeen = 0; burn = 0; gone = 0; hitK = 0; guard = 0;
    for (const k in coolOf) delete coolOf[k];
    unsunder();
    body.form = 0; body.head = true; body.pinTo(false);
    body.own.uGone.value = 0; body.wholeOwn.uGone.value = 0;
    for (const f of feet) { f.at.copy(me.pos).addScaledVector(leftOf(yaw, side), f.k * 0.1 * S).setY(me.pos.y + 0.078 * S); f.want.copy(f.at); }
    stance(0);
    for (const key of ['hips', 'hipTurn', 'spine', 'chest', 'neck', 'head']) P[key] = [...W[key]];
    P.armL = { at: [...W.armL.at], bend: [...W.armL.bend] }; P.armR = { at: [...W.armR.at], bend: [...W.armR.bend] }; PV = zero();
    torpK = torpWant = 0; fissK = fissWant = 0; body.torpedo = 0; body.fissure = 0; sparks.length = 0;
  }
  /** Her coming, beat by beat (after the last word). */
  function summonFrame(dt) {
    t += dt;
    lockK = true; viewWant = 1;
    const toC = tmp.set(caster.x - spawn.x, 0, caster.z - spawn.z).normalize(), sideC = V(-toC.z, 0, toC.x);
    // (the fuse burning out over the ground to the place)
    if (fuse.on) {
      fuse.k = clamp(t / BEAT.pop, 0, 1);
      const p = tmp2.copy(fuse.from).lerp(fuse.to, ease(fuse.k)); p.y = ground(p.x, p.z) + 0.08;
      for (let i = 0; i < 3; i++) fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: rnd(2.5), vy: 1.5 + Math.random() * 3, vz: rnd(2.5), life: 0.25 + 0.2 * Math.random(), size: [0.06, 0.03], colour: [1.9, 1.0, 0.35], grav: -9 });
      if (Math.random() < 0.5) fx.spawn({ kind: 2, x: p.x, y: p.y + 0.1, z: p.z, vx: rnd(0.3), vy: 0.6, vz: rnd(0.3), life: 1.2, size: [0.15, 0.6], colour: [0.3, 0.28, 0.27], alpha: 0.3, drag: 1 });
      fx.spawn({ kind: 6, x: p.x, y: p.y + 0.1, z: p.z, life: 0.08, size: [1, 1.6], colour: [1, 0.6, 0.25], alpha: 0.35 });
    }
    if (t >= BEAT.pop && fuse.on) {
      fuse.on = false; manifest(); hud?.quiet();
      boom(tmp2.copy(spawn).setY(spawn.y + 0.6), 1.7, { power: 0, dark: 0.85, scorch: false });
      me.alive = false;
    }
    if (t < BEAT.pop) {
      // (from behind them, the fuse running out ahead)
      view.eye.copy(caster).addScaledVector(toC, 3.5).add(V(0, 2.6, 0)).addScaledVector(sideC, 1.2);
      view.target.copy(caster).lerp(spawn, 0.75).setY(spawn.y + 0.5);
      return;
    }
    const s = t - BEAT.pop;
    // her: standing, looking at them; her hand to her throat; the pin out; her head goes up; and the pose
    stance(dt);
    snap = 9;
    W.head = [-4, 0, -4];
    if (t > BEAT.reach - 0.9 && t < BEAT.boom) {
      // (the right hand up to her throat, a finger in the ring)
      const k = smooth(t, BEAT.reach - 0.9, BEAT.reach);
      W.armR = { at: [lerp(-0.03, -0.022, k), lerp(0.85, 1.43, k), lerp(0.14, 0.075, k)], bend: [-1, 0.5 * k, -0.2], clav: [0, 0, -10 * k] }; W.armL = { at: [0.17, 0.83, 0.05], bend: [0.3, -0.3, -1] };
      W.head = [4, 4, -8 - 4 * k]; W.chest = [0, -6 * k, 0];
      if (t > BEAT.pull) {
        // (and out: a sharp pull out to her right, and the pin is in her hand)
        snap = 40;
        W.armR = { at: [-0.42, 1.4, 0.16], bend: [-0.6, 0.4, -0.2], clav: [0, 0, -6] }; W.head = [-2, 10, 10]; W.chest = [0, 12, 0];
      }
    }
    if (t >= BEAT.pull && body.pin.parent !== body.bones.RHand && t < BEAT.boom) { body.pinTo(true); say('pin', { p: body.at('Neck') }); hud?.words(['Boom.'], 0, ['boom']); }
    if (t >= BEAT.pull + 0.25 && t < BEAT.boom) hud?.words(['Boom.'], 1, ['boom']);
    if (t >= BEAT.boom && body.own.uHead.value > 0.5 && body.form < 0.5) {
      // (her head goes up)
      body.head = false;
      const h = body.at('Head', V()).add(V(0, 0.12, 0));
      boom(h, 1.5, { power: 0, dark: 0.35, scorch: false, quiet: true });
      boom(h.clone().add(V(0, 0.45, 0)), 1.0, { power: 0, dark: 0.6, quiet: true, scorch: false });
      white = Math.max(white, 0.55); shake = Math.max(shake, 1.1);
      say('bang', { p: h });
      hud?.quiet();
    }
    if (t >= BEAT.boom + 0.32 && body.form < 0.5) {
      // (in the smoke of it: the devil)
      body.form = 1; body.head = false; body.pinTo(null);
      for (let i = 0; i < 14; i++) fx.spawn({ kind: 2, x: me.pos.x + rnd(0.8), y: me.pos.y + 1.2 * S + rnd(0.7), z: me.pos.z + rnd(0.8), vx: rnd(1), vy: 0.8 + Math.random(), vz: rnd(1), life: 1.6 + Math.random(), size: [0.6, 1.8], colour: [0.08, 0.07, 0.07], alpha: 0.55, drag: 1.2 });
    }
    if (t >= BEAT.boom && t < BEAT.pose) { W.armR.at = [-0.35, 1.0, 0.18]; W.head = [0, 0, 0]; W.chest = [-6, 0, 0]; snap = 6; }
    if (t >= BEAT.pose) {
      // (the pose: her head on one side, her right arm out and down, the left hanging, her weight on one leg)
      snap = 7;
      W.hips = [0.035, -0.005, 0]; W.hipTurn = [0, 4, 5]; W.chest = [3, -4, 7]; W.neck = [6, 0, 6]; W.head = [16, -6, 14];
      W.armR = { at: [-0.56, 0.97, 0.1], bend: [-0.3, -0.3, -1] }; W.armL = { at: [0.155, 0.86, 0.15], bend: [1, -0.2, -0.4] };
      feetAt = [[0.12, -0.01], [-0.005, 0.07]];
      if (t > BEAT.pose + 0.6) { hud?.show(true); hud?.life(1); }
    }
    feetFrame(dt);
    dress(dt);
    // the eye: to her face, close, as she pulls the pin; back, as her head goes up; on her as she stands
    const tall = 1.66 * S, face = tmp2.copy(spawn).setY(spawn.y + tall * 0.88);
    const eyeAt = (back, across, up) => { view.eye.copy(spawn).addScaledVector(toC, back).addScaledVector(sideC, across); view.eye.y = Math.max(spawn.y, ground(view.eye.x, view.eye.z)) + up; };
    if (s < BEAT.reach - BEAT.pop - 0.6) { eyeAt(5.2, 0.9, 1.6); view.target.copy(spawn).setY(spawn.y + tall * 0.62); }
    const close = t >= BEAT.reach - 1.2 && t < BEAT.boom + 0.1;
    cineFov += ((close ? -24 : 0) - cineFov) * Math.min(1, dt * (close ? 3 : 6));
    if (close) { eyeAt(1.45, -0.35, tall * 0.84); view.target.copy(face).setY(face.y - 0.18); view.target.addScaledVector(sideC, -0.12); }
    else if (t < BEAT.pose) { eyeAt(4.8, -0.8, 1.7); view.target.copy(spawn).setY(spawn.y + tall * 0.72); }
    else { const k = smooth(t, BEAT.pose, BEAT.free); eyeAt(lerp(3.4, 3.8, k), 0.0, tall * 0.5); view.target.copy(spawn).setY(spawn.y + tall * 0.5); cineFov += (-18 - cineFov) * Math.min(1, dt * 3); }
    if (t >= BEAT.free) {
      phase = 'fight'; lockK = false; viewWant = 0; cineFov = 0; me.alive = true; entities.add(me); idleFor = 0.4;
      hud?.show(true); hud?.life(1);
      say('fight', { p: me.pos.clone() });
    }
  }
  /** Brought down: to her knees; the fuse in her burns down; and she goes up, and is gone. */
  function fall() {
    if (phase !== 'fight') return;
    phase = 'fall'; t = 0; act = null; hover = 0; grabLock = false; viewWant = 0; cineFov = 0; torpWant = 0; me.alive = false; entities.remove(me); life = 0;
    if (sundered.on) mend();
    hud?.life(0); say('fall', { p: me.pos.clone() });
  }
  function fallFrame(dt) {
    t += dt;
    stance(dt);
    const k = smooth(t, 0, 0.6);
    W.hips = [0, -0.42 * k, -0.05 * k]; W.chest = [28 * k, 0, 0]; W.head = [30 * k, 0, -10 * k]; W.armL.at = [0.25, 0.55, 0.2]; W.armR.at = [-0.25, 0.55, 0.2];
    act = { kind: 'kneel', kneel: k, t: 0, dur: 9 };
    body.own.uFuse.value = body.wholeOwn.uFuse.value = 1;
    if (t > 0.8 && t < 2.6 && Math.random() < dt * 6) fx.spawn({ kind: 1, x: me.pos.x + rnd(0.3), y: me.pos.y + 1.3 * S, z: me.pos.z + rnd(0.3), vx: rnd(2), vy: 2 + Math.random() * 2, vz: rnd(2), life: 0.4, size: [0.06, 0.03], colour: [1.9, 1, 0.3], grav: -8 });
    feetFrame(dt); dress(dt);
    act = null;
    if (t > 2.7 && !endFor) {
      endFor = 1;
      boom(tmp.copy(me.pos).setY(me.pos.y + 1.1 * S), 3.6, { power: 0.3, dark: 0.7 });
      gone = 0.01; hud?.show(false); hud?.end(true); say('gone', { p: me.pos.clone() });
    }
    if (gone > 0) { gone = Math.min(1, gone + dt * 2.2); body.own.uGone.value = body.wholeOwn.uGone.value = gone; }
    if (t > 7) { hud?.end(false); api.clear(); }
  }
  /** She has felled whoever called her: she turns from them, and goes up, and is gone. */
  function depart() {
    if (phase !== 'fight') return;
    phase = 'depart'; t = 0; act = null; hover = 0; grabLock = false; viewWant = 0; cineFov = 0; torpWant = 0; me.alive = false; entities.remove(me); unsunder(); body.root.visible = true;
    say('depart', { p: me.pos.clone() });
  }
  function departFrame(dt) {
    t += dt;
    stance(dt); W.head = [12, 0, -22]; W.armR.at = [-0.32, 1.65, 0.25];
    feetFrame(dt); dress(dt);
    if (t > 1.3 && !gone) { boom(tmp.copy(me.pos).setY(me.pos.y + 1), 2.6, { power: 0.2, dark: 0.7 }); gone = 0.01; hud?.show(false); }
    if (gone > 0) { gone = Math.min(1, gone + dt * 3); body.own.uGone.value = body.wholeOwn.uGone.value = gone; }
    if (t > 2.6) api.clear();
  }

  // ===================================================================================== each frame
  const api = {
    entity: me,
    get phase() { return phase; },
    get ready() { return Boolean(body); }, whenReady: ready,
    get busy() { return phase !== 'idle'; },
    get label() { return 'Reze'; }, get tip() { return ''; },
    toggle() { return false; },
    get life() { return life / LIFE; },
    get charge() { return phase === 'ritual' ? clamp(held / COMMIT, 0, 1) : 0; },
    get locked() { return lockK || grabLock; },
    get pace() { return 1; }, get fov() { return 6 * fovK + cineFov; }, get shake() { return shake; }, get white() { return white; },
    get at() { return me.pos; },
    view,
    /** (for looking into what she is doing) */
    get debug() { return { phase, act: act ? `${act.kind} ${(act.t / act.dur).toFixed(2)}` : '-', life: Math.round(life), y: +me.pos.y.toFixed(2), grounded, vel: +Math.hypot(vel.x, vel.z).toFixed(1), pieces: sundered.pieces.length, form: body?.form ?? -1 }; },
    get pieces() { return sundered.on ? sundered.pieces.length : 0; },
    get sundered() { return sundered.on; },
    get body() { return body; },
    hold(down, dt, realDt, feet0, way) {
      if (phase === 'idle') { if (!down || cool > 0 || !prepared) return; start(feet0, way); }
      if (phase !== 'ritual') return;
      if (!down) { fizzle(); return; }
      held += realDt; caster.copy(feet0);
      while (step < SAID.length && held >= SAID[step]) { say('word', { n: step }); step++; hud?.words(WORDS, step, ['', '', 'name']); }
      if (held >= COMMIT) commit();
    },
    cancel() { if (phase === 'ritual') fizzle(); },
    attach() {},
    sunder(sheet, kind, amount) { return sunder(sheet, kind, amount); },
    gash(a, b, deep) { gash(a, b, deep); },
    slashed() { return false; },
    shrine(C, R) { shrine(C, R); },
    harm(kind, amount, at = null, dir = null, push = 0, lift = 0) { takes({ kind, amount, at, dir, push, lift }); },
    marks() { return me.alive && body && !sundered.on ? [body.at('Hips', V()), body.at('Chest', V()), body.at('Head', V())] : me.alive && sundered.on ? [sundered.centre.clone()] : []; },
    /** (for trying it: what she does next) */
    force(kind) { if (phase === 'fight') { if (kind === 'escape') escape(); else begin(kind, { dur: { punch: 0.62, kick: 0.66, burst: 0.95, dash: 0.75, throw: 0.95, chain: 1.25, snap: 1.5, dive: 3.2, fireworks: 5.2, flick: 1.15, torpedo: 9, grab: 99 }[kind] ?? 1 }); } },
    /** (for trying it: whether she has hold of them) */
    get holding() { return act?.kind === 'grab' && act.stage === 'hold'; },
    /** (for trying it: straight to the fight, there) */
    skip(at, faceTo) { if (!body) return; spawn.copy(at); caster.copy(faceTo); manifest(); body.form = 1; body.head = false; body.pinTo(null); phase = 'fight'; me.alive = true; entities.add(me); hud?.show(true); hud?.life(1); },
    clear() {
      me.alive = false; entities.remove(me);
      phase = 'idle'; t = 0; if (act?.kind === 'grab') player.release(me); act = null; hover = 0; lockK = false; grabLock = false; viewWant = 0; view.k = 0; cineFov = 0; sparks.length = 0; endFor = 0; gone = 0; white = 0;
      unsunder(); queue.length = 0; fuse.on = false;
      for (const b of bombs) { b.on = false; b.m.visible = false; }
      for (const m of marks) { m.on = false; m.m.visible = false; }
      if (body) { body.root.visible = false; body.own.uGone.value = body.wholeOwn.uGone.value = 0; body.own.uFuse.value = body.wholeOwn.uFuse.value = 0; }
      U.uPush.value[1].w = 0;
      hud?.show(false); hud?.quiet(); hud?.end(false); hud?.rage(false);
      cool = 0.6;
    },
    update(dt, realDt) {
      cool = Math.max(0, cool - realDt);
      booms.update(dt);
      shake = Math.max(0, shake - realDt * 2.2); white = Math.max(0, white - realDt * 2.5); hitK = Math.max(0, hitK - dt * 5); guard = Math.max(0, guard - dt);
      fovK += ((act?.kind === 'dash' || act?.stage === 'down' ? 1 : 0) - fovK) * Math.min(1, realDt * 6);
      pushT += dt; if (pushT > 0.5) U.uPush.value[1].w = Math.max(0, U.uPush.value[1].w - dt * 4);
      view.k += (viewWant - view.k) * Math.min(1, realDt * (viewWant > view.k ? 2.2 : 1.6));
      bombsFrame(dt); marksFrame(dt); queueFrame(dt); sparksFrame(dt);
      if (!body) return;
      body.own.uHit.value = body.wholeOwn.uHit.value = hitK; body.own.uBurn.value = body.wholeOwn.uBurn.value = burn;
      if (phase === 'ritual') { viewWant = 0; return; }
      if (phase === 'summon') { summonFrame(dt); return; }
      if (phase === 'fall') { fallFrame(dt); return; }
      if (phase === 'depart') { departFrame(dt); return; }
      if (phase !== 'fight') return;
      t += dt;
      burn = Math.max(0, burn - dt * 0.04);
      rage = 1 - life / LIFE;
      body.own.uAnger.value = body.wholeOwn.uAnger.value = smooth(rage, 0.55, 0.85) * 0.5;
      hud?.life(clamp(life / LIFE, 0, 1)); hud?.rage(life / LIFE < 0.42);
      if (player.felled) { depart(); return; }
      // (she let go of them, whatever made her: the eye is theirs again)
      if (grabLock && act?.kind !== 'grab') { player.release(me); grabLock = false; viewWant = 0; cineFov = 0; }
      shrineFrame(dt);
      if (sundered.on) { sunderFrame(dt); return; }
      for (const k in coolOf) coolOf[k] -= dt;
      stance(dt);
      if (!act) {
        idleFor -= dt;
        // (between moves: a moment, less the lower she is brought; moving the while)
        const T = target(), d = Math.hypot(T.x - me.pos.x, T.z - me.pos.z);
        yaw += wrap(Math.atan2(T.x - me.pos.x, T.z - me.pos.z) - yaw) * Math.min(1, dt * 8);
        runToward(T, d > 11 ? 1 : d < 4 ? -0.7 : 0.25, dt);
        if (idleFor <= 0 && grounded) { idleFor = (0.25 + 0.5 * Math.random()) * (0.55 + 0.45 * life / LIFE); choose(); }
      }
      // (they are up in the air, near enough: she goes up and takes them)
      if ((!act || ['run', 'flinch', 'land', 'snap', 'throw', 'flick', 'chain', 'hop'].includes(act.kind)) && (coolOf.grab ?? 0) <= 0 && aloft() && Math.hypot(target().x - me.pos.x, target().z - me.pos.z) < 20) { coolOf.grab = 11; begin('grab', { dur: 99 }); }
      fissWant = act && !['run', 'flinch', 'land', 'hop'].includes(act.kind) ? 1 : 0.3;
      if (act?.kind !== 'torpedo') torpWant = 0;
      if (act) actFrame(dt);
      physics(dt);
      feetFrame(dt);
      dress(dt);
      if (act?.kind === 'dash' && act.done.go) for (let i = 0; i < 2; i++) { const p = bodyAt(0, 0.9, -0.3); fx.spawn({ kind: 2, x: p.x, y: p.y, z: p.z, vx: -vel.x * 0.1, vy: 0.3, vz: -vel.z * 0.1, life: 0.8, size: [0.4, 1.2], colour: [0.12, 0.1, 0.1], alpha: 0.4, drag: 2 }); }
    },
  };
  return api;
}
