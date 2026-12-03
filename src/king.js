// Gilgamesh, the golden king: called into the meadow as Sister Lize is (lize.js), and as much against them.
//
// He is the king of the oldest poem there is, Gilgamesh, king of Uruk, two parts god and one part man, who built the
// wall of Uruk and kept in his house every treasure under heaven. Here he is his own: a stern bronze face under a tall
// horned crown, a long squared beard of lapis, a coat of golden scales, a mantle of lapis sewn with stars.
//
// Held, the words are said, a line at a time, and the last is his name. Let go before it and nothing comes. Hold on,
// and the eye is taken: a line of gold runs out over the ground to a place ahead, and a seal opens there, upright, as
// tall as a door: a ring of wedge-writing turning about a night with stars in it. He walks out of it, his arms folded,
// and stops. Behind him smaller seals open, one after another, and out of each the point of a weapon comes: his
// treasury. He lifts one hand. "Kneel." The hand falls, and every one of them is thrown into the ground about whoever
// called him. Then the eye is let go.
//
// He does not run, and at first he does not strike: he stands with his arms folded and his treasury does it for him.
// Seals open behind him and throw what is in them, one after another; or over them, and it rains; or all round them,
// and it comes from every side; or under them, and it comes up out of the ground. A great lance, slowly, out of a great
// seal. Chains out of four seals, that hold whoever they close on where they stand. Come too close and the back of his
// hand sends them off, or his heel on the ground does. He goes through a seal and is somewhere else.
//
// Brought to half, he reaches into a seal beside him and draws his own: a great sickle-sword. What he can take is more
// than it was, and he comes to them: three strokes, each throwing a crescent of gold on ahead of it; a stroke from
// overhead that runs out along the ground; a turn that throws them all round. He goes up, and the sky is full of
// seals. And brought low, he lifts it over his head, a pillar of light stands on it up into the sky, the day goes dim,
// a lane of light is drawn along the ground to them: and he brings it down, and heaven and earth are parted along it.
// What is done to him while he holds it up may break it.
//
// Brought down, he stands; gold runs through him in cracks; and he goes to dust of gold, upward. And if he fells
// whoever called him, he turns, and goes back through a seal.
//
//   hold(down, dt, realDt, feet, yaw, aim)   each frame while it is in hand
//   update(dt, realDt)                       each frame, whatever is in hand
//   pace, fov, shake, white, view, locked, charge, dark, chained   what it does to the world and the eye
import * as THREE from 'three';
import { onlyShown } from './cull.js';
import { loadBody, parseBident } from './lize-body.js';
import { createStatus } from './entities.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
const wrap = (a) => a - Math.round(a / TAU) * TAU;
const rnd = (s = 1) => (Math.random() - 0.5) * 2 * s;
const UP = V(0, 1, 0);

/** He is made in metres (2.27 to the sun on his crown); how high his ankle is; how much he can take; how far ahead he comes. */
const S = 1.0, TALL = 2.27, ANKLE = 0.105, LIFE = 4200, AHEAD = 15;
/** With his own blade in his hand, what he can take is so many times what it was. */
const SECOND = 2.5;
const WORDS = ['Every treasure under heaven…', '…has one keeper.', 'Gilgamesh'];
const SAID = [0.35, 1.2, 2.0], COMMIT = 2.4;
/** His coming, after the last word (s): the seal opens; he is out of it; he has walked and stops; his treasury opens behind him; his hand is up; the word; it falls; he stands so; the eye is let go. */
const BEAT = { gate: 1.0, out: 1.7, walk: 4.1, array: 4.3, hand: 5.5, word: 6.3, loose: 7.1, pose: 7.9, free: 9.5 };
const GRAV = 26, WALK = 2.3, STRIDE = 4.6;
const HP_NAME = 'Gilgamesh · King of Uruk', HP_NAME2 = 'Gilgamesh · the Sickle of Kings';
const GOLD = [1.9, 1.4, 0.5], PALE = [1.9, 1.75, 1.25], DUST = [0.42, 0.37, 0.3];
/** How long each thing he does takes (s; 99: until it is done), and how long before he does it again. */
const DUR = { volley: 2.7, rain: 3.2, encircle: 3.3, lance: 2.7, uprise: 3.4, gatestep: 1.15, backhand: 0.9, stomp: 1.5, chains: 3.4, ascend: 4.4, slash3: 2.5, cleave: 1.9, whirl: 1.7, storm: 8.2, parting: 99, flinch: 0.5, reel: 1.6 };
const COOL = { volley: 3, rain: 6, encircle: 7, lance: 7, uprise: 6, gatestep: 5, backhand: 1.6, stomp: 5, chains: 16, slash3: 2.6, cleave: 4, whirl: 5, rush: 4 };
/** The Parting: how long he holds it up (s), how long before it falls that its lane no longer follows them, how wide and long the lane (m), and how much done to him as he holds it up breaks it. */
const PART = { rise: 0.9, hold: 3.1, set: 0.7, wide: 9, long: 150, breaks: 1100 };

let sharedHud = null;

// ===================================================================================== his seals
// Each is a round mouth in the air: a ring of wedge-writing turning about a night with stars in it, a flower of eight
// petals faint at its heart. It opens from a point, and when something comes through it a wave of light runs out to
// its rim. One mesh draws them all.
function createGates({ scene, clock }) {
  const MAX = 128, list = [];
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const aP = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aN = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aS = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  for (const a of [aP, aN, aS]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aP', aP); g.setAttribute('aN', aN); g.setAttribute('aS', aS); g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: clock },
    vertexShader: /* glsl */ `
      attribute vec4 aP; attribute vec4 aN; attribute vec4 aS; varying vec2 vUv; varying float vOpen; varying float vSeed; varying float vFlash;
      void main() {
        vec3 n = normalize(aN.xyz), up = abs(n.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
        vec3 u = normalize(cross(up, n)), v = cross(n, u);
        vUv = position.xy * 1.16; vOpen = aN.w; vSeed = aS.x; vFlash = aS.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(aP.xyz + (u * vUv.x + v * vUv.y) * aP.w, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT; varying vec2 vUv; varying float vOpen; varying float vSeed; varying float vFlash;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        float R = vOpen, r = length(vUv);
        if (R < 0.01 || r > R * 1.14) discard;
        float q = r / R, a = atan(vUv.y, vUv.x), turn = vSeed > 0.5 ? 1.0 : -1.0;
        // (the night in it: lapis, deeper at its heart; stars drawn slowly in toward it)
        vec3 c = mix(vec3(0.008, 0.016, 0.075), vec3(0.03, 0.085, 0.36), q * q);
        vec2 sp = vec2(a * 2.546 + vSeed * 9.0 + uT * 0.12 * turn, q * 7.0 + uT * 0.35), cell = floor(sp), f = fract(sp) - 0.5;
        float h = hash(cell + vSeed * 17.0);
        c += vec3(1.7, 1.5, 1.0) * step(0.8, h) * smoothstep(0.14, 0.0, length(f + vec2(h - 0.9, fract(h * 7.0) - 0.5) * 0.5)) * (0.5 + 0.5 * sin(uT * 5.0 + h * 40.0)) * (1.0 - smoothstep(0.6, 0.72, q));
        // (the flower at its heart)
        float pet = abs(cos(a * 4.0 + vSeed * 6.28 - uT * 0.3 * turn));
        float ros = smoothstep(0.035, 0.0, abs(q - (0.2 + 0.3 * pet))) * 0.55 + smoothstep(0.03, 0.0, abs(q - 0.12)) * 0.5;
        // (the writing round it: wedges, each a head and a tail, some turned in and some out)
        float ang = a / 6.2832 + uT * 0.035 * turn, n = 24.0, u = fract(ang * n) - 0.5, v = (q - 0.75) / 0.15;
        float band = step(0.0, v) * step(v, 1.0), vv = mix(v, 1.0 - v, step(0.5, hash(vec2(floor(ang * n), vSeed * 31.0))));
        float wedge = band * max(step(abs(u), 0.34 * (1.0 - vv * 2.2)), step(abs(u), 0.05) * step(0.3, vv));
        float rim = smoothstep(0.04, 0.0, abs(q - 1.0)) * 1.3 + 0.55 * smoothstep(0.02, 0.0, abs(q - 0.93)) + 0.55 * smoothstep(0.02, 0.0, abs(q - 0.72));
        vec3 gold = vec3(1.9, 1.38, 0.48);
        c = c * (1.0 - smoothstep(0.96, 1.0, q)) + gold * (rim + wedge * 0.85 + ros * 0.4);
        // (something through it: light out from its heart to its rim)
        c += vec3(2.3, 2.0, 1.3) * vFlash * (smoothstep(0.3, 0.0, abs(q - (1.0 - vFlash))) + 0.3 * (1.0 - q));
        // (as it opens, its rim is white)
        c += vec3(1.6, 1.4, 1.0) * (1.0 - smoothstep(0.5, 1.0, R)) * smoothstep(0.7, 1.0, q);
        float al = q < 1.0 ? 0.95 : smoothstep(1.14, 1.0, q) * 0.55;
        if (q >= 1.0) c = gold * smoothstep(1.14, 1.0, q);
        gl_FragColor = vec4(c, al);
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
  return {
    list,
    /** A seal opens at p, facing along n, r (m) from its heart to its rim. It is kept open until it is shut. */
    open(p, n, r = 1) {
      let s = list.find((x) => !x.on);
      if (!s) { if (list.length < MAX) { s = { p: V(), n: V() }; list.push(s); } else s = list[0]; }
      s.on = true; s.p.copy(p); s.n.copy(n).normalize(); s.r = r; s.k = 0; s.want = 1; s.flash = 0; s.seed = Math.random(); s.rate = 4.5;
      return s;
    },
    shut(s, rate = 4) { if (s) { s.want = 0; s.rate = rate; } },
    clear() { for (const s of list) s.on = false; g.instanceCount = 0; },
    frame(dt) {
      let n = 0;
      for (const s of list) {
        if (!s.on) continue;
        s.k += (s.want > s.k ? 1 : -1) * Math.min(Math.abs(s.want - s.k), dt * s.rate);
        s.flash = Math.max(0, s.flash - dt * 2.6);
        if (s.want <= 0 && s.k <= 0.01) { s.on = false; continue; }
        // (it opens past its size and settles)
        const o = s.k * (1 + 0.18 * Math.sin(Math.PI * clamp(s.k, 0, 1)) * (s.want > 0 ? 1 : 0));
        aP.setXYZW(n, s.p.x, s.p.y, s.p.z, s.r); aN.setXYZW(n, s.n.x, s.n.y, s.n.z, Math.min(1, o)); aS.setXYZW(n, s.seed, s.flash, 0, 0); n++;
      }
      g.instanceCount = n; aP.needsUpdate = aN.needsUpdate = aS.needsUpdate = true;
    },
  };
}

// ===================================================================================== light drawn out behind what flies
function createStreaks({ scene }) {
  const MAX = 160;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const aA = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aB = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  aA.setUsage(THREE.DynamicDrawUsage); aB.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aA', aA); g.setAttribute('aB', aB); g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 aA; attribute vec4 aB; varying vec2 vUv; varying float vA;
      void main() {
        // (aA: its tail, and how wide; aB: its head, and how bright)
        vec3 al = aB.xyz - aA.xyz, mid = mix(aA.xyz, aB.xyz, position.x), ac = normalize(cross(al, cameraPosition - mid) + vec3(1e-5, 0.0, 0.0));
        vUv = position.xy; vA = aB.w;
        gl_Position = projectionMatrix * viewMatrix * vec4(mid + ac * position.y * aA.w * (0.35 + 0.65 * position.x), 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying float vA;
      void main() {
        float y = abs(vUv.y), core = smoothstep(0.35, 0.0, y), a = (core * 1.2 + smoothstep(1.0, 0.2, y) * 0.5) * vUv.x * vUv.x * vA;
        gl_FragColor = vec4(mix(vec3(1.5, 0.85, 0.2), vec3(2.0, 1.8, 1.3), core * vUv.x) * a, 1.0);
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 7; scene.add(mesh);
  let n = 0;
  return {
    begin() { n = 0; },
    add(tail, head, wide, bright = 1) { if (n >= MAX) return; aA.setXYZW(n, tail.x, tail.y, tail.z, wide); aB.setXYZW(n, head.x, head.y, head.z, bright); n++; },
    end() { g.instanceCount = n; aA.needsUpdate = aB.needsUpdate = true; },
  };
}

export function createKing({ air, world, ruin, fx, fire, scene, camera, walker: theirWalker, entities, player: you, heard, compile = null }) {
  const U = air.uniforms;
  const ground = (x, z) => Math.max(world.ground(x, z), world.water - 1.3);
  const say = (what, o = {}) => heard?.('king', { what, ...o });
  const clock = { value: 0 };
  void fire; void U;

  // ---- his body: fetched, and stood up as Lize's is (lize-body.js) ----
  let body = null, prepared = false;
  const ready = loadBody({ air, url: './models/king.bin', face: null, held: './models/king-blade.bin', scale: S, legs: 'skirt', outline: 0.0012, tune: { cape: { stiffness: 0.45, gravity: 1.0, drag: 0.5 }, skirt: { stiffness: 0.6, gravity: 0.8 }, hair: { stiffness: 0.7 } } }).then((made) => {
    body = made; body.own.uLight.value.setRGB(1.0, 0.8, 0.4);
    scene.add(onlyShown(body.root)); if (body.bident) scene.add(body.bident.mesh);
    const shown = () => { if (phase === 'idle') { body.root.position.set(0, -500, 0); body.root.visible = false; } prepared = true; return body; };
    if (!compile) return shown();
    body.root.position.set(0, -500, 0); body.root.visible = true;
    return Promise.resolve(compile(body.root)).catch(() => {}).then(shown);
  }).catch((e) => { console.warn('The king could not be made:', e); return null; });

  const gates = createGates({ scene, clock });
  const streaks = createStreaks({ scene });

  // ---- he, as an entity ----
  const me = { name: 'Gilgamesh', faction: 'wild', alive: false, solid: true, radius: 0.5, height: TALL * S, pos: V(), status: createStatus(), takes: (h) => takes(h) };

  // ---- how things stand ----
  let phase = 'idle', held = 0, step = 0, t = 0, cool = 0, life = LIFE, lifeMax = LIFE, guard = 0, phase2 = false, rageSeen = 0, stormSeen = false;
  const caster = V(), spawn = V(), vel = V(), tmp = V(), tmp2 = V(), tmp3 = V(), fwd = V(), side = V();
  let yaw = 0, grounded = true, hover = 0, hoverY = 0, act = null, lastAct = '', idleFor = 0;
  const coolOf = {};
  let shake = 0, white = 0, lockK = false, hitK = 0, gone = 0, endFor = 0, dark = 0, darkWant = 0, glowK = 0.35, glowWant = 0.35;
  const view = { k: 0, eye: V(), target: V() };
  let viewWant = 0, viewT = 0, cineFov = 0, fovShown = 0, veil = 0, veilWant = 0, still = false;
  let gait = 0, feetAt = [[0.12, 0.03], [-0.12, -0.03]];
  const feet = [1, -1].map((k) => ({ k, at: V(), want: V() }));
  const REST_ARMS = { L: [0.33, 0.98, 0.04], R: [-0.33, 0.98, 0.04] };
  const P = { hips: [0, 0, 0], hipTurn: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: { at: [...REST_ARMS.L], bend: [0.3, -0.3, -1] }, armR: { at: [...REST_ARMS.R], bend: [-0.3, -0.3, -1] } };
  const W = JSON.parse(JSON.stringify(P));
  const zero = () => ({ hips: [0, 0, 0], hipTurn: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: { at: [0, 0, 0], bend: [0, 0, 0] }, armR: { at: [0, 0, 0], bend: [0, 0, 0] } });
  let PV = zero(), snap = 9;
  // (his blade: how much of it is there; the way it points, as he faces; whether both his hands are on it; its point, in the world)
  let bladeShow = 0, bladeW = [-0.2, -0.9, 0.38], bladeSnap = 10, twoHand = false;
  const bladeP = [-0.2, -0.9, 0.38], bladeTip = V(), bladeDir = V(0, 1, 0), tipWas = V();
  const handAsk = { R: null, L: null }, palmR = V(), palmL = V(), dFwd = V(), dSide = V(), dDir = V(), dMid = V();
  const cine = {};

  const fwdOf = (y, out) => out.set(Math.sin(y), 0, Math.cos(y));
  const leftOf = (y, out) => out.set(Math.cos(y), 0, -Math.sin(y));
  /** A point of his body, as he faces (m, as he stands), in the world. */
  const bodyAt = (x, y, z, out = V()) => { fwdOf(yaw, fwd); leftOf(yaw, side); return out.copy(me.pos).addScaledVector(side, x * S).addScaledVector(fwd, z * S).setY(me.pos.y + y * S); };
  const mid = (out = V()) => out.copy(me.pos).setY(me.pos.y + 1.25 * S);
  // ---- whom he is against: whoever plays; or another in the meadow, if it struck him lately and is nearer ----
  let foe = you, foeFor = 9, struckBy = null, struckAt = -99, clockT = 0;
  const tPos = () => foe.pos;
  const tMid = (out = V()) => out.copy(foe.pos).setY(foe.pos.y + (foe === you ? 1.0 : 0.5 * (foe.height ?? 2)));
  const tVel = (out) => (foe === you ? out.copy(theirWalker.vel) : out.set(0, 0, 0));
  const tYaw = () => (foe === you ? theirWalker.yaw : Math.atan2(me.pos.x - foe.pos.x, me.pos.z - foe.pos.z));
  const flatTo = (o) => Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
  /** Where they will be when something thrown at `speed` from `from` gets there, if they go on as they are (`k`: how much of that is believed). */
  const leadV = V();
  const lead = (from, speed, k = 0.85, out = V()) => { tMid(out); const far = out.distanceTo(from); tVel(leadV); leadV.y *= 0.25; return out.addScaledVector(leadV, (k * far) / speed); };
  function chooseFoe(dt) {
    foeFor += dt;
    if (act || foeFor < 3 || chains.bound > 0) return;
    let best = you, bd = you.felled ? 1e9 : flatTo(you);
    for (const o of entities.list) {
      if (o === me || o === you || !o.alive || !entities.hostile(me, o)) continue;
      const d = flatTo(o) * (struckBy === o && clockT - struckAt < 7 ? 0.35 : 1);
      if (d < bd && flatTo(o) < 80) { bd = d; best = o; }
    }
    if (best !== foe) { foe = best; foeFor = 0; chains.clear(); }
  }

  // ---- what is shown over the view: his name and his life, the words ----
  const hud = sharedHud ??= (() => {
    if (typeof document === 'undefined') return null;
    const css = document.createElement('style');
    css.textContent = `
      #kg { position: fixed; left: 50%; bottom: 7vh; transform: translateX(-50%); width: min(56vw, 86vh); display: flex; flex-direction: column; pointer-events: none; color: #fbf1d8; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; text-align: center; opacity: 0; transition: opacity 1.2s ease; text-shadow: 0 0.1vh 0.6vh rgba(8, 6, 2, 0.85); }
      #kg.on { opacity: 1; }
      #kg .n { font-size: 1.45vh; letter-spacing: 0.34em; text-transform: uppercase; opacity: 0.9; }
      #kg .b { position: relative; height: 0.62vh; margin: 0.9vh 0 0; background: rgba(10, 12, 30, 0.6); box-shadow: 0 0 0 1px rgba(240, 214, 131, 0.4); }
      #kg .b i { position: absolute; inset: 0; transform-origin: left; }
      #kg .b .lag { background: rgba(120, 150, 255, 0.55); transition: transform 0.9s ease 0.35s; }
      #kg .b .now { background: linear-gradient(#fff3c4, #d8a43c); }
      #kg.two .b .now { background: linear-gradient(#fffbe6, #f0b23a 55%, #b06a14); }
      #kg.two .b { height: 0.8vh; box-shadow: 0 0 0 1px rgba(255, 226, 150, 0.6), 0 0 1.2vh rgba(240, 178, 58, 0.55); }
      #kg-say { position: fixed; left: 0; right: 0; bottom: 17vh; pointer-events: none; text-align: center; color: #f7edd4; font: italic 2.7vh/1.4 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; letter-spacing: 0.08em; text-shadow: 0 0 1.2vh rgba(0, 0, 0, 0.95), 0 0.2vh 0.4vh rgba(0, 0, 0, 0.9); }
      #kg-say span { display: block; opacity: 0; transform: translateY(0.6vh); transition: opacity 0.8s ease, transform 0.8s ease, letter-spacing 2.2s ease; }
      #kg-say span.in { opacity: 1; transform: none; }
      #kg-say span.name { font-style: normal; font-size: 4.2vh; letter-spacing: 0.5em; text-transform: uppercase; color: #ffe7a3; }
      #kg-say span.name.in { letter-spacing: 0.62em; }
      #kg-say span.boom { font-style: normal; font-size: 5.4vh; letter-spacing: 0.3em; color: #ffe7a3; }
      #kg-end { position: fixed; left: 0; right: 0; top: 40vh; pointer-events: none; text-align: center; color: #fbf1d8; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; opacity: 0; transition: opacity 2s ease; text-shadow: 0 0 1.6vh rgba(0, 0, 0, 0.8); }
      #kg-end.on { opacity: 1; }
      #kg-end .r { width: 0; height: 1px; margin: 1.6vh auto; background: linear-gradient(90deg, transparent, #f0c35a, transparent); transition: width 2.4s ease 0.3s; }
      #kg-end.on .r { width: min(52vw, 70vh); }
      #kg-end .w { font-size: 3.3vh; letter-spacing: 0.58em; text-transform: uppercase; padding-left: 0.58em; }
      #kg-end .s { margin-top: 0.4vh; font-size: 1.4vh; letter-spacing: 0.3em; text-transform: uppercase; opacity: 0.7; }
      body.shot #kg, body.shot #kg-say, body.shot #kg-end, body.menued #kg, body.menued #kg-say { display: none; }`;
    document.head.appendChild(css);
    const box = document.createElement('div'); box.id = 'kg';
    box.innerHTML = `<div class="n">${HP_NAME}</div><div class="b"><i class="lag"></i><i class="now"></i></div>`;
    const sayEl = document.createElement('div'); sayEl.id = 'kg-say';
    const end = document.createElement('div'); end.id = 'kg-end';
    end.innerHTML = '<div class="r"></div><div class="w">Gilgamesh Defeated</div><div class="r"></div><div class="s">his treasury is shut</div>';
    document.body.append(box, sayEl, end);
    const now = box.querySelector('.now'), lag = box.querySelector('.lag');
    let shownK = -1;
    return {
      show(on) { box.classList.toggle('on', on); },
      name(text) { box.querySelector('.n').textContent = text; },
      two(on) { box.classList.toggle('two', on); },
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

  // ---- things that go off one after another ----
  const queue = [];
  const later = (at, fn) => queue.push({ at, fn });
  function queueFrame(dt) { for (let i = queue.length - 1; i >= 0; i--) { queue[i].at -= dt; if (queue[i].at <= 0) { const q = queue[i]; queue.splice(i, 1); q.fn(); } } }

  // ===================================================================================== gold in the air
  /** Sparks and motes of gold thrown out from a place. */
  function sparks(p, n, sp = 8, up = 3) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), s = sp * (0.4 + 0.6 * Math.random()); fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * q * s, vy: u * s + up, vz: Math.sin(a) * q * s, life: 0.25 + 0.4 * Math.random(), size: [0.06, 0.025], colour: i % 3 ? GOLD : PALE, grav: -11, drag: 0.8 }); }
  }
  function motes(p, n, r = 0.5, rise = 1.2) {
    for (let i = 0; i < n; i++) fx.spawn({ kind: 3, x: p.x + rnd(r), y: p.y + rnd(r), z: p.z + rnd(r), vx: rnd(0.6), vy: rise * (0.4 + Math.random()), vz: rnd(0.6), life: 0.7 + 0.8 * Math.random(), size: [0.11, 0.03], colour: i % 2 ? GOLD : PALE });
  }
  function dust(p, n, r) {
    const g = ground(p.x, p.z);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random(), s = 3 + 4 * Math.random(); fx.spawn({ kind: 2, x: p.x + Math.cos(a) * r * 0.4, y: g + 0.25, z: p.z + Math.sin(a) * r * 0.4, vx: Math.cos(a) * s, vy: 0.5 + Math.random(), vz: Math.sin(a) * s, life: 1 + Math.random(), size: [0.6 + 0.3 * r, 1.6 + r], colour: DUST, alpha: 0.3, drag: 2 }); }
  }
  // ---- rings of gold out along the ground ----
  const ringMat = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.35, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const rings = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 56).rotateX(-Math.PI / 2), ringMat()); m.visible = false; m.frustumCulled = false; m.renderOrder = 5; scene.add(m); return { m, on: false, t: 0, life: 0.4, r0: 0, r1: 1 }; });
  function ring(at, r0, r1, life = 0.4) {
    const r = rings.find((x) => !x.on) ?? rings[0];
    r.on = true; r.t = 0; r.life = life; r.r0 = r0; r.r1 = r1; r.m.position.set(at.x, at.y + 0.12, at.z); r.m.visible = true;
  }
  function ringsFrame(dt) { for (const r of rings) { if (!r.on) continue; r.t += dt; const k = r.t / r.life; if (k >= 1) { r.on = false; r.m.visible = false; continue; } r.m.scale.setScalar(lerp(r.r0, r.r1, 1 - (1 - k) * (1 - k))); r.m.material.opacity = (1 - k) * 0.9; } }
  /** Something goes off at p, `r` (m) wide: gold thrown out, dust, what is built broken, whoever is in it struck. */
  function burst(p, r, { hurt = 0, push = 0, lift = 0, power = 0.5, quiet = false, dig = false } = {}) {
    sparks(p, Math.round(10 + 9 * r), 9 + 5 * r, 3); motes(p, Math.round(4 + 3 * r), r * 0.5, 2);
    fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.2 + 0.04 * r, size: [r * 2.6, r * 5], colour: [1, 0.78, 0.35], alpha: 0.55 });
    const g = ground(p.x, p.z), low = p.y - g < r * 0.9;
    if (low) { dust(p, Math.round(5 + 3 * r), r); ring(tmp.set(p.x, g, p.z), 0.3, r * 1.5, 0.35); if (dig && world.digs && g > world.water) world.dig(p.x, p.z, r * 0.5, r * 0.2); }
    if (power > 0 && ruin) ruin.blast(V().copy(p), r * 0.85, power);
    if (hurt > 0 || push > 0) entities.harm({ kind: 'blow', at: p, r: r * 1.2, amount: hurt, push, lift, from: me, falloff: true });
    const near = Math.max(0, 1 - camera.position.distanceTo(p) / (22 + 8 * r));
    shake = Math.max(shake, (0.2 + 0.28 * r) * near);
    if (r >= 3.5) white = Math.max(white, 0.3 * near);
    if (!quiet) say('boom', { p: p.clone(), big: Math.min(1.5, r / 3) });
  }

  // ---- marks on the ground, before something comes down on it or up out of it ----
  const markMat = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uT: clock },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vP;
      void main() {
        float r = length(vP); if (r > 1.06) discard;
        float a = atan(vP.y, vP.x), ring = smoothstep(0.05, 0.0, abs(r - 1.0)) + smoothstep(0.04, 0.0, abs(r - uK)) * 1.3;
        float u = fract(a / 6.2832 * 16.0 + uT * 0.1) - 0.5, v = (r - 0.72) / 0.2;
        float wedge = step(0.0, v) * step(v, 1.0) * max(step(abs(u), 0.32 * (1.0 - v * 2.0)), step(abs(u), 0.05) * step(0.4, v));
        float pet = smoothstep(0.05, 0.0, abs(r - 0.42 * abs(cos(a * 4.0 - uT * 0.5)) - 0.12)) * 0.5 * step(r, 0.6);
        float al = (ring + wedge * 0.7 + pet + (1.0 - smoothstep(uK - 0.1, uK, r)) * 0.2) * (0.65 + 0.35 * sin(uT * (10.0 + 26.0 * uK)));
        gl_FragColor = vec4(vec3(1.0, 0.72, 0.22) * al * 1.5, 1.0);
      }`,
  });
  const marks = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), markMat()); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; scene.add(m); return { m, on: false, t: 0, life: 1 }; });
  function mark(p, r, life) {
    const k = marks.find((x) => !x.on) ?? marks[0];
    k.on = true; k.t = 0; k.life = life; k.m.position.set(p.x, ground(p.x, p.z) + 0.14, p.z); k.m.scale.setScalar(r); k.m.visible = true;
  }
  function marksFrame(dt) { for (const k of marks) { if (!k.on) continue; k.t += dt; k.m.material.uniforms.uK.value = clamp(k.t / k.life, 0, 1); if (k.t >= k.life + 0.08) { k.on = false; k.m.visible = false; } } }

  // ===================================================================================== his treasury
  // What it throws is real: each a thing made as his blade is (tools/king-model.py), six kinds. Out of a seal, point
  // first, slowly; held there a breath, turning to follow whoever it is for; then thrown, straight, and it does not
  // come down: it goes on until it is in the ground, or in what is built, or far away. What is in the ground stays a
  // while, and goes to dust of gold.
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;
  const armOwn = { uHit: { value: 0 }, uBurn: { value: 0 }, uGone: { value: 0 }, uFuse: { value: 0 }, uAnger: { value: 0 }, uEmber: { value: 0 }, uArm: { value: 0 }, uFace: { value: blank }, uLight: { value: new THREE.Color(1.25, 1.0, 0.5) } };
  const kinds = [];
  Promise.all([0, 1, 2, 3, 4, 5].map((i) => fetch(`./models/king-arm${i}.bin`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null))).then((bufs) => bufs.forEach((b, i) => {
    if (!b) return;
    const pr = parseBident(b, air, armOwn), pool = [pr.mesh, ...Array.from({ length: i === 5 ? 5 : 17 }, () => new THREE.Mesh(pr.mesh.geometry, pr.mesh.material))];
    for (const m of pool) { m.visible = false; m.frustumCulled = false; m.castShadow = true; m.used = false; scene.add(m); }
    kinds[i] = { tip: pr.tip, foot: pr.foot, pool };
  })).catch((e) => console.warn('his treasury:', e));
  const shots = [];
  const sA = V(), sB = V(), sD = V(), sQ = new THREE.Quaternion();
  /**
   * One thing out of the treasury. `from` where its seal opens; `d` the way it points, or `aim` (a function giving a
   * place: it turns to follow it until `lock` s before it is thrown); `delay` before the seal opens, `fireAt` after
   * that when it is thrown; `kind` which (0 to 5; 5 the great lance: `heavy`, it goes off where it lands).
   */
  function launch({ from, d = null, aim = null, kind = Math.floor(Math.random() * 5), delay = 0, fireAt = 0.9, lock = 0.22, size = 1.25, speed = 62, hurt = 13, push = 9, lift = 3, range = 150, stay = 2.4, gr = null, heavy = false, harmless = false, stick = null }) {
    const K = kinds[kind]; if (!K) return null;
    const mesh = K.pool.find((m) => !m.used); if (!mesh) return null;
    mesh.used = true;
    const s = { mesh, K, o: from.clone(), d: (d ?? (aim ? aim().clone().sub(from) : V(0, 0, 1))).clone().normalize(), aim, st: 'wait', t: -delay, fireAt, lock, size, speed, hurt, push, lift, range, stay, heavy, harmless, stick, gr: gr ?? (heavy ? 2.1 : 0.62 * size + 0.3), p: V(), far: 0, k: 0, hits: new Set(), gate: null };
    shots.push(s);
    return s;
  }
  function shotEnd(s) { s.mesh.visible = false; s.mesh.used = false; if (s.gate) gates.shut(s.gate); s.dead = true; }
  function shotsFrame(dt) {
    for (const s of shots) {
      s.t += dt;
      const K = s.K, len = (K.tip - K.foot) * s.size;
      if (s.st === 'wait') {
        if (s.t < 0) continue;
        s.st = 'out'; s.t = 0; s.gate = gates.open(s.o, s.d, s.gr);
        if (Math.random() < 0.5 || s.heavy) say('gate', { p: s.o.clone(), big: s.heavy ? 1 : 0.4 });
      }
      if (s.st === 'out') {
        if (s.aim && s.t < s.fireAt - s.lock) { sD.copy(s.aim()).sub(s.o); if (sD.lengthSq() > 1) { s.d.lerp(sD.normalize(), Math.min(1, dt * 9)).normalize(); s.gate.n.copy(s.d); } }
        // (out of the seal, its foot still in it: as much of it as has come)
        s.k = 0.08 + 0.57 * ease((s.t - 0.15) / Math.max(0.2, s.fireAt * 0.55));
        if (s.t > s.fireAt - 0.12) s.k -= 0.1 * smooth(s.t, s.fireAt - 0.12, s.fireAt);
        s.p.copy(s.o).addScaledVector(s.d, -K.foot * s.size * s.k);
        if (s.t >= s.fireAt) {
          s.st = 'fly'; s.t = 0; s.gate.flash = 1; const gt = s.gate; later(0.35, () => gates.shut(gt)); s.gate = null;
          say('fire', { p: s.o.clone(), big: s.heavy ? 1 : 0.4 });
          sparks(s.o, s.heavy ? 14 : 4, 6, 1);
        }
      } else if (s.st === 'fly') {
        s.k = Math.min(1, s.k + dt * 9);
        sA.copy(s.p).addScaledVector(s.d, K.tip * s.size * s.k);
        s.p.addScaledVector(s.d, s.speed * dt); s.far += s.speed * dt;
        sB.copy(s.p).addScaledVector(s.d, K.tip * s.size * s.k);
        streaks.add(sD.copy(s.p).addScaledVector(s.d, K.foot * s.size - (s.heavy ? 9 : 5)), sB, s.heavy ? 0.55 : 0.2 * s.size, 0.9);
        if (!s.harmless) {
          const hit = entities.harm({ kind: 'blow', at: sA, to: sB, r: s.heavy ? 1.3 : 0.6, amount: s.hurt, dir: sD.set(s.d.x, 0, s.d.z).normalize().clone(), push: s.push, lift: s.lift, from: me, exclude: s.hits, falloff: false });
          for (const o of hit) s.hits.add(o);
          if (hit.length) { sparks(sB, 10, 10, 2); say('clang', { p: sB.clone(), big: 0.6 }); if (s.heavy) { burst(sB, 4.5, { hurt: s.hurt * 0.6, push: 16, lift: 8, power: 0.9 }); shotEnd(s); continue; } }
        }
        const g = ground(sB.x, sB.z);
        if (sB.y <= g + 0.04 && s.d.y < 0.2) {
          // (into the ground: it stands there)
          sB.y = g; s.p.copy(sB).addScaledVector(s.d, -(K.tip * s.size - 0.38 * s.size)); s.st = 'stuck'; s.t = 0;
          if (s.heavy) burst(sB.setY(g + 0.4), 4.6, { hurt: s.harmless ? 0 : s.hurt, push: 18, lift: 9, power: 0.9, dig: true });
          else {
            sparks(sB, 7, 7, 3); dust(sB, 4, 1); ring(sB, 0.2, 1.5 * s.size, 0.3);
            if (!s.harmless) entities.harm({ kind: 'blow', at: sB, r: 1.25, amount: s.hurt * 0.8, push: 5, lift: 3, from: me, exclude: s.hits });
            if (Math.random() < 0.6) say('clang', { p: sB.clone(), big: 0.35 });
            if (ruin && ruin.touches(sB, 0.6)) ruin.blast(sB.clone(), 1.2, 0.4);
          }
          s.stick?.(s);
        } else if (ruin && ruin.touches(sB, 0.45)) {
          if (s.heavy) burst(sB, 4.6, { hurt: s.harmless ? 0 : s.hurt, push: 18, lift: 9, power: 1 }); else { ruin.blast(sB.clone(), 1.5, 0.6); sparks(sB, 8, 8, 2); say('clang', { p: sB.clone(), big: 0.5 }); }
          s.st = 'fade'; s.t = 0;
        } else if (s.far > s.range) { s.st = 'fade'; s.t = 0; }
      } else if (s.st === 'stuck') {
        if (s.t > s.stay) { s.st = 'fade'; s.t = 0; motes(s.p, 6, 0.4 * s.size, 1.6); }
      } else if (s.st === 'fade') {
        s.k = Math.max(0, 1 - s.t / 0.3);
        if (s.t >= 0.3) { shotEnd(s); continue; }
      }
      const m = s.mesh; m.visible = true; m.position.copy(s.p); m.quaternion.copy(sQ.setFromUnitVectors(UP, s.d));
      if (s.st === 'fade') m.scale.setScalar(s.size * s.k); else m.scale.set(s.size, s.size * Math.max(0.02, s.k), s.size);
    }
    for (let i = shots.length - 1; i >= 0; i--) if (shots[i].dead) shots.splice(i, 1);
  }
  function shotsClear() { for (const s of shots) { s.mesh.visible = false; s.mesh.used = false; } shots.length = 0; }
  /** A place behind and over him, the i-th of n along an arc there. */
  function arcSpot(i, n, R = 3.3, out = V()) {
    const ang = (n > 1 ? i / (n - 1) - 0.5 : 0) * Math.PI * 1.02, far = R + (n > 8 && i % 2 ? 1.5 : 0);
    return bodyAt(-Math.sin(ang) * far, 2.5 + Math.cos(ang) * far * 0.62 + (n > 8 && i % 2 ? 0.5 : 0), -1.3 - Math.abs(Math.sin(ang)) * 0.7, out);
  }

  // ===================================================================================== his chains
  // Out of four seals about them, after a moment in which each is seen to point: links of gold, to where they stood.
  // If they are still there, they are held: kept to that place, on the ground, for a few breaths; and what is done to
  // him in that time breaks them sooner.
  const chains = (() => {
    const N = 4, PER = 44, HOLD = 4.2, BREAK = 320;
    const geo = new THREE.TorusGeometry(0.12, 0.03, 6, 12); geo.scale(0.62, 1, 1);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uSun: air.uniforms.uSun, uT: clock },
      vertexShader: 'varying vec3 vN; varying vec3 vW; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `uniform vec3 uSun; uniform float uT; varying vec3 vN; varying vec3 vW;
        void main() {
          vec3 n = normalize(vN), v = normalize(cameraPosition - vW); float l = dot(n, normalize(uSun));
          vec3 c = vec3(0.86, 0.6, 0.16) * (0.45 + 0.75 * smoothstep(-0.1, 0.2, l) + 0.9 * smoothstep(0.6, 0.85, l));
          c += vec3(1.3, 1.0, 0.5) * pow(1.0 - abs(dot(n, v)), 2.5) * 0.8 + vec3(1.2, 0.9, 0.35) * (0.5 + 0.5 * sin(uT * 7.0 - (vW.x + vW.y + vW.z) * 2.2)) * 0.35;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const links = new THREE.InstancedMesh(geo, mat, N * PER); links.count = 0; links.frustumCulled = false; links.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(links);
    const each = Array.from({ length: N }, () => ({ g: null, o: V(), e: V(), k: 0 }));
    let stage = 'idle', ct = 0, bound = 0, took = 0, hit = false;
    const lockP = V(), anchor = V(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), tan = V(), p = V(), sc = V(1, 1, 1), chest = V();
    function shatter() {
      for (const c of each) { if (!c.g) continue; const n = Math.max(2, Math.round(c.o.distanceTo(c.e) / 0.6)); for (let i = 0; i <= n; i++) sparks(p.copy(c.o).lerp(c.e, i / n), 3, 4, 2); gates.shut(c.g); c.g = null; }
      stage = 'idle'; bound = 0; links.count = 0;
    }
    return {
      get bound() { return bound; }, get idle() { return stage === 'idle'; }, get caught() { return hit; },
      /** Four seals open about them, and point. */
      cast() {
        const T = tMid(chest); stage = 'aim'; ct = 0; hit = false; took = 0;
        each.forEach((c, i) => {
          const a = (i / N) * TAU + Math.random() * 0.8, r = 6.2 + Math.random() * 1.5;
          c.o.set(T.x + Math.sin(a) * r, 0, T.z + Math.cos(a) * r); c.o.y = Math.max(ground(c.o.x, c.o.z), T.y - 1) + 1.4 + (i % 2) * 2.6;
          c.g = gates.open(c.o, tmp.copy(T).sub(c.o), 0.85); c.k = 0;
        });
        say('gate', { p: T.clone(), big: 0.8 });
      },
      /** What is done to him while they are held is done to the chains too. */
      strain(n) { if (bound > 0) { took += n; if (took > BREAK) { say('break', { p: anchor.clone() }); shatter(); } } },
      clear() { for (const c of each) { if (c.g) gates.shut(c.g); c.g = null; } stage = 'idle'; bound = 0; links.count = 0; },
      frame(dt) {
        if (stage === 'idle') return;
        ct += dt; tMid(chest);
        if (stage === 'aim') {
          // (each points at them: a thread of light from it; where they are a moment before they are loosed is where they go)
          if (ct < 0.6) lockP.copy(chest);
          for (const c of each) { c.g.n.copy(tmp.copy(ct < 0.6 ? chest : lockP).sub(c.o)).normalize(); streaks.add(c.o, tmp2.copy(c.o).lerp(ct < 0.6 ? chest : lockP, 0.96), 0.05, 0.35 + 0.5 * smooth(ct, 0.3, 0.75)); }
          if (ct >= 0.78) { stage = 'reach'; ct = 0; for (const c of each) c.g.flash = 1; say('chain', { p: lockP.clone() }); }
        } else if (stage === 'reach') {
          const k = clamp(ct / 0.13, 0, 1);
          for (const c of each) { c.e.copy(c.o).lerp(lockP, k); c.k = k; }
          if (k >= 1) {
            if (foe === you && !you.felled && !you.held && chest.distanceTo(lockP) < 1.7) { stage = 'held'; ct = 0; bound = HOLD; hit = true; anchor.copy(you.pos); sparks(chest, 16, 7, 2); shake = Math.max(shake, 0.5); say('bound', { p: chest.clone() }); }
            else { stage = 'back'; ct = 0; sparks(lockP, 8, 6, 2); }
          }
        } else if (stage === 'held') {
          bound = Math.max(0, HOLD - ct);
          if (foe !== you || you.felled || bound <= 0) { shatter(); return; }
          // (kept where they stood, and on the ground)
          const w = theirWalker, dx = w.feet.x - anchor.x, dz = w.feet.z - anchor.z, d = Math.hypot(dx, dz);
          w.vel.x *= Math.exp(-dt * 14); w.vel.z *= Math.exp(-dt * 14); w.vel.y = Math.min(w.vel.y, 0);
          if (d > 0.5) { w.feet.x = anchor.x + (dx / d) * 0.5; w.feet.z = anchor.z + (dz / d) * 0.5; }
          for (const c of each) c.e.copy(chest);
        } else if (stage === 'back') {
          const k = 1 - clamp(ct / 0.3, 0, 1);
          for (const c of each) c.e.copy(c.o).lerp(lockP, k);
          if (k <= 0) { this.clear(); return; }
        }
        // (the links: along each, one after another, every other turned a quarter; they hang a little, and shiver)
        let n = 0;
        if (stage !== 'aim') for (const c of each) {
          tan.copy(c.e).sub(c.o); const L = tan.length(); if (L < 0.2) continue; tan.multiplyScalar(1 / L);
          q.setFromUnitVectors(UP, tan);
          const cnt = Math.min(PER, Math.floor(L / 0.17));
          for (let i = 0; i < cnt; i++) {
            const u = (i + 0.5) / cnt, sag = Math.sin(Math.PI * u) * (stage === 'held' ? 0.12 + 0.05 * Math.sin(clock.value * 9 + i) : 0.3 * (1 - c.k));
            p.copy(c.o).addScaledVector(tan, u * L); p.y -= sag;
            q2.setFromAxisAngle(UP, (i % 2) * Math.PI / 2 + u * 0.6); m4.compose(p, q2.premultiply(q), sc); links.setMatrixAt(n++, m4);
          }
        }
        links.count = n; links.instanceMatrix.needsUpdate = true;
      },
    };
  })();

  // ===================================================================================== crescents of gold, thrown off his blade
  const waveMat = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 1 }, uT: clock },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vP;
      void main() {
        float x = vP.x, e = max(1.0 - x * x, 0.0), yc = 0.62 * e - 0.25, th = 0.2 * pow(e, 0.6), d = vP.y - yc;
        float core = smoothstep(th * 0.35, 0.0, abs(d)), glow = smoothstep(th * 2.6, 0.0, -d) * step(d, 0.0) * 0.55 + smoothstep(th, 0.0, d) * step(0.0, d) * 0.6;
        float run = 0.75 + 0.25 * sin(x * 14.0 - uT * 22.0);
        gl_FragColor = vec4((vec3(2.2, 2.0, 1.5) * core + vec3(1.7, 1.05, 0.28) * glow * run) * uK * step(0.001, e), 1.0);
      }`,
  });
  const waves = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), waveMat()); m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 7; scene.add(m); return { m, on: false, p: V(), d: V(), ac: V(), w: 4, t: 0, life: 1.2, speed: 34, hurt: 14, hits: new Set(), brk: 0 }; });
  const wN = V(), wM = new THREE.Matrix4();
  /** A crescent from p along d, `w` (m) from horn to horn, turned `roll` about the way it goes (0: lying level). */
  function wave(p, d, w = 5, roll = 0, { speed = 34, hurt = 14, life = 1.25 } = {}) {
    const k = waves.find((x) => !x.on) ?? waves[0];
    k.on = true; k.t = 0; k.p.copy(p); k.d.copy(d).normalize(); k.w = w; k.speed = speed; k.hurt = hurt; k.life = life; k.hits.clear(); k.brk = 0;
    k.ac.crossVectors(UP, k.d); if (k.ac.lengthSq() < 1e-4) k.ac.set(1, 0, 0); k.ac.normalize().applyAxisAngle(k.d, roll);
    k.m.visible = true;
  }
  function wavesFrame(dt) {
    for (const k of waves) {
      if (!k.on) continue;
      k.t += dt; if (k.t >= k.life) { k.on = false; k.m.visible = false; continue; }
      k.p.addScaledVector(k.d, k.speed * dt);
      const half = k.w * 0.5 * (0.7 + 0.5 * Math.min(1, k.t * 3));
      sA.copy(k.p).addScaledVector(k.ac, -half); sB.copy(k.p).addScaledVector(k.ac, half);
      const hit = entities.harm({ kind: 'blow', at: sA, to: sB, r: 0.9, amount: k.hurt, dir: sD.set(k.d.x, 0, k.d.z).normalize().clone(), push: 13, lift: 5, from: me, exclude: k.hits, falloff: false });
      for (const o of hit) { k.hits.add(o); sparks(tmp.copy(o.pos).setY(o.pos.y + 1), 10, 9, 2); }
      k.brk -= dt;
      if (ruin && k.brk <= 0 && ruin.touches(k.p, 1.2)) { k.brk = 0.12; ruin.blast(k.p.clone(), 2, 0.6); }
      wN.crossVectors(k.ac, k.d).normalize();
      wM.makeBasis(tmp.copy(k.ac).multiplyScalar(half), tmp2.copy(k.d).multiplyScalar(half * 0.85), wN).setPosition(k.p);
      k.m.matrix.copy(wM); k.m.matrixWorldNeedsUpdate = true;
      k.m.material.uniforms.uK.value = Math.min(1, k.t * 12) * (1 - smooth(k.t, k.life * 0.6, k.life));
      if (Math.random() < dt * 30) fx.spawn({ kind: 1, x: k.p.x + k.ac.x * rnd(half), y: k.p.y + k.ac.y * rnd(half), z: k.p.z + k.ac.z * rnd(half), vx: -k.d.x * 3, vy: 1, vz: -k.d.z * 3, life: 0.3, size: [0.05, 0.02], colour: GOLD, grav: -5 });
    }
  }
  // ---- the light his blade leaves where it has been ----
  const RN = 16, ribPos = new Float32Array(RN * 2 * 3), ribAge = new Float32Array(RN * 2), ribGeo = new THREE.BufferGeometry();
  { const idx = []; for (let i = 0; i < RN - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); ribGeo.setIndex(idx); ribGeo.setAttribute('position', new THREE.BufferAttribute(ribPos, 3)); ribGeo.setAttribute('aAge', new THREE.BufferAttribute(ribAge, 1)); }
  const ribbon = new THREE.Mesh(ribGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute float aAge; varying float vA; varying float vE; void main() { vA = aAge; vE = float(gl_VertexID - (gl_VertexID / 2) * 2); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float vA; varying float vE; void main() { float a = (1.0 - vA) * (1.0 - vA) * (0.25 + 0.75 * vE * vE) * step(vA, 0.999); gl_FragColor = vec4(mix(vec3(1.6, 0.9, 0.22), vec3(2.1, 1.9, 1.4), vE * vE * (1.0 - vA)) * a, 1.0); }',
  }));
  ribbon.frustumCulled = false; ribbon.renderOrder = 7; scene.add(ribbon);
  const ribS = Array.from({ length: RN }, () => ({ a: V(), b: V(), t: 9 }));
  function ribbonPush(tipP, midP, on, dt) {
    for (const s of ribS) s.t += dt / 0.22;
    if (on) { const s = ribS.pop(); s.a.copy(midP); s.b.copy(tipP); s.t = 0; ribS.unshift(s); }
    for (let i = 0; i < RN; i++) { const s = ribS[i]; ribPos.set([s.a.x, s.a.y, s.a.z, s.b.x, s.b.y, s.b.z], i * 6); ribAge[i * 2] = ribAge[i * 2 + 1] = Math.min(1, s.t); }
    ribGeo.attributes.position.needsUpdate = ribGeo.attributes.aAge.needsUpdate = true;
  }

  // ===================================================================================== the Parting of heaven and earth
  // The lane along the ground, before; the pillar on his blade; and the light that stands along the lane when it falls.
  const LN = 40;
  const strip = (vertical) => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array((LN + 1) * 2 * 3), uv = new Float32Array((LN + 1) * 2 * 2), idx = [];
    for (let i = 0; i <= LN; i++) { uv.set([i / LN, 0, i / LN, 1], i * 4); if (i < LN) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: vertical, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uT: clock, uLen: { value: PART.long } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: vertical ? /* glsl */ `uniform float uK; uniform float uT; uniform float uLen; varying vec2 vUv;
        void main() {
          float y = vUv.y, st = 0.5 + 0.5 * sin(vUv.x * uLen * 1.9 + sin(y * 11.0 - uT * 16.0) * 2.2), st2 = 0.5 + 0.5 * sin(vUv.x * uLen * 0.53 - uT * 3.0);
          float a = (pow(1.0 - y, 2.2) * (0.55 + 0.45 * st) + pow(1.0 - y, 9.0) * 2.0 + 0.12 * st2 * (1.0 - y)) * uK * smoothstep(0.0, 0.01, vUv.x) * (1.0 - smoothstep(0.9, 1.0, vUv.x));
          gl_FragColor = vec4(mix(vec3(1.7, 1.0, 0.28), vec3(2.3, 2.1, 1.6), pow(1.0 - y, 5.0)) * a, 1.0);
        }` : /* glsl */ `uniform float uK; uniform float uT; uniform float uLen; varying vec2 vUv;
        void main() {
          float x = vUv.x, y = abs(vUv.y - 0.5) * 2.0, edge = smoothstep(0.1, 0.0, abs(y - 0.92));
          float ch = fract(x * uLen / 7.0 - uT * 1.7 + y * 0.45), chev = smoothstep(0.14, 0.0, abs(ch - 0.5)) * step(y, 0.88);
          float a = (edge + chev * (0.3 + 0.5 * uK) + smoothstep(0.12, 0.0, y) * uK * 1.6 + 0.06) * (0.7 + 0.3 * sin(uT * (8.0 + 30.0 * uK))) * smoothstep(0.0, 0.02, x) * (1.0 - smoothstep(0.8, 1.0, x));
          gl_FragColor = vec4(vec3(1.0, 0.74, 0.25) * a * 1.4 * smoothstep(0.0, 0.1, uK + 0.1), 1.0);
        }`,
    }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = vertical ? 8 : 4; scene.add(m);
    return { m, pos, o: V(), d: V(), k: 0, t: 0, on: false };
  };
  const lanes = [strip(false), strip(false), strip(false)], rifts = [strip(true), strip(true), strip(true)];
  function lay(s, o, d, vertical) {
    s.o.copy(o); s.d.copy(d);
    const px = -d.z, pz = d.x, half = PART.wide * 0.5;
    for (let i = 0; i <= LN; i++) {
      const x = o.x + d.x * (i / LN) * PART.long, z = o.z + d.z * (i / LN) * PART.long;
      if (vertical) { const g = ground(x, z); s.pos.set([x, g - 0.5, z, x, g + 46, z], i * 6); }
      else s.pos.set([x - px * half, ground(x - px * half, z - pz * half) + 0.22, z - pz * half, x + px * half, ground(x + px * half, z + pz * half) + 0.22, z + pz * half], i * 6);
    }
    s.m.geometry.attributes.position.needsUpdate = true; s.m.visible = true; s.on = true;
  }
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uT: clock },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * vec3(normal.x, 0.0, normal.z)); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = abs(dot(normalize(vN), normalize(vec3(vV.x, 0.0, vV.z)))), band = 0.6 + 0.4 * sin(vUv.y * 260.0 - uT * 26.0 + sin(vUv.x * 12.566) * 2.0);
        float a = pow(f, 1.6) * band * uK * (1.0 - smoothstep(0.55, 1.0, vUv.y)) * smoothstep(0.0, 0.01, vUv.y);
        gl_FragColor = vec4(mix(vec3(1.6, 0.95, 0.25), vec3(2.2, 2.0, 1.5), f * f) * a, 1.0);
      }`,
  }));
  pillar.visible = false; pillar.frustumCulled = false; pillar.renderOrder = 8; scene.add(pillar);
  /** It falls along a lane: light stands the length of it, whoever is in it is struck, what is built is broken, the ground is opened. */
  function part(i) {
    const L = lanes[i], R = rifts[i]; lay(R, L.o, L.d, true); R.k = 1; R.t = 0; L.k = 1.4;
    const a = V().copy(L.o).addScaledVector(L.d, 2), b = V().copy(L.o).addScaledVector(L.d, PART.long); a.y = ground(a.x, a.z) + 1; b.y = ground(b.x, b.z) + 1;
    // (whoever is in the lane, at whatever height: looked for at three heights)
    const hits = new Set();
    for (const up of [0, 5, 11]) for (const o of entities.harm({ kind: 'blow', at: tmp.copy(a).setY(a.y + up), to: tmp2.copy(b).setY(b.y + up), r: PART.wide * 0.5, amount: 62, dir: L.d.clone(), push: 30, lift: 15, from: me, exclude: hits, falloff: false })) hits.add(o);
    white = Math.max(white, 0.95); shake = Math.max(shake, 1.7);
    say('part', { p: a.clone() });
    const n = Math.floor(PART.long / 4);
    for (let k = 0; k < n; k++) later(k * 0.012, () => {
      const x = L.o.x + L.d.x * (2 + k * 4), z = L.o.z + L.d.z * (2 + k * 4), g = ground(x, z), p = V(x, g + 0.6, z);
      if (Math.hypot(x - world.home[0], z - world.home[1]) > world.edge + 20) return;
      sparks(p, 6, 14, 9); if (k % 2 === 0) dust(p, 3, 3);
      if (k % 3 === 0) fx.spawn({ kind: 6, x, y: g + 2, z, life: 0.3, size: [9, 16], colour: [1, 0.8, 0.4], alpha: 0.5 });
      if (ruin) ruin.blast(p.clone(), 4.5, 1);
      if (k < 22 && world.digs && g > world.water + 0.05) world.dig(x, z, 3.1, 1.25);
      for (const tr of world.trees ?? []) if (tr && Math.hypot(tr.x - x, tr.z - z) < 7) { tr.shake = 1; world.treeChanged?.(tr); }
    });
  }
  function partFrame(dt) {
    for (const L of lanes) { if (!L.on) continue; if (L.fade) { L.k -= dt * 1.2; if (L.k <= 0) { L.on = false; L.m.visible = false; L.fade = false; } } L.m.material.uniforms.uK.value = clamp(L.k, 0, 1.5); }
    for (const R of rifts) { if (!R.on) continue; R.t += dt; R.k = Math.max(0, 1 - R.t / 1.5); R.m.material.uniforms.uK.value = R.k * R.k * (1 + 2 * Math.max(0, 1 - R.t * 6)); if (R.k <= 0) { R.on = false; R.m.visible = false; } }
  }
  function partClear() { for (const s of [...lanes, ...rifts]) { s.on = false; s.m.visible = false; s.fade = false; } pillar.visible = false; }

  // ===================================================================================== what is done to him
  function takes(h) {
    if (!me.alive || phase !== 'fight') return;
    let amount = h.amount ?? 0;
    if (h.kind === 'blow' || h.kind === 'shock') amount *= 7;
    if (amount > 3 && h.from) { const by = h.from.faction === 'player' ? you : entities.list.includes(h.from) ? h.from : null; if (by) { struckBy = by; struckAt = clockT; } }
    // (between one seal and the next nothing reaches him)
    if (veil > 0.6) return;
    if (guard > 0) amount *= 0.2;
    life -= amount;
    chains.strain(amount);
    // (brought to half: he is not brought lower; he draws his own)
    if (!phase2 && life <= LIFE * 0.5) {
      life = LIFE * 0.5;
      if (act?.kind !== 'ascend') { hover = 0; chains.clear(); begin('ascend'); }
      return;
    }
    if (amount > 4) hitK = Math.min(1, hitK + 0.2 + amount / 400);
    // (struck hard enough as he holds it up, or as he hangs in the sky: it is broken, and he comes down)
    if ((act?.kind === 'parting' && act.stage === 'hold') || (act?.kind === 'storm' && act.t > 1)) {
      act.took = (act.took ?? 0) + amount;
      if (act.took > (act.kind === 'parting' ? PART.breaks : 900)) { const p = act.kind === 'parting' ? bladeTip.clone() : mid(V()); partClear(); darkWant = 0; hover = 0; grounded = false; burst(p, 3.4, { power: 0 }); say('break', { p }); begin('reel'); return; }
    }
    // (he is heavy: what throws, moves him a little)
    if ((h.push > 0 || h.lift > 0) && h.dir && !['gatestep', 'ascend', 'parting', 'storm'].includes(act?.kind)) {
      vel.addScaledVector(tmp.set(h.dir.x, 0, h.dir.z).normalize(), (h.push ?? 0) * 0.45);
      if (h.lift > 6) { vel.y = Math.max(vel.y, h.lift * 0.5); grounded = false; }
      if ((h.push ?? 0) > 16 && !act) begin('flinch');
    }
    if (amount > 60) say('hurt', { p: mid(), big: Math.min(1, amount / 600) });
    if (life <= 0) fall();
    // (hurt badly enough, and often enough, he is elsewhere)
    else if (amount > 260 && Math.random() < 0.3 && (!act || ['volley', 'rain', 'uprise'].includes(act.kind)) && (coolOf.gatestep ?? 0) <= 0) { coolOf.gatestep = 4; begin('gatestep', { to: 'far' }); }
  }
  /** A Cleave's sheet through him: it does not take him apart; it hurts, and gold comes off him along it. */
  function sunder(sheet, kind = 'slash', amount = 480) {
    if (!body || !me.alive || phase !== 'fight' || veil > 0.6) return false;
    const n = sheet.n, eye = sheet.eye;
    const m = mid(V()).sub(eye), along = m.length(), ang = Math.atan2(m.dot(sheet.e2), m.dot(sheet.e1));
    const lo = Math.min(0, sheet.theta) - 0.25, hi = Math.max(0, sheet.theta) + 0.25;
    if (along > sheet.reach + 4 || ang < lo || ang > hi) return false;
    if (Math.abs(n.dot(m)) > 1.1 * S) return false;
    takes({ kind, amount, at: eye.clone(), dir: m.clone().normalize(), push: 5 });
    if (!me.alive) return true;
    const c = mid(V()), across = V().crossVectors(n, m).normalize().multiplyScalar(0.8 * S);
    gash(c.clone().add(across), c.clone().sub(across), 1);
    return true;
  }
  function gash(a, b, deep = 0.5) {
    if (!me.alive || phase !== 'fight') return;
    for (let i = 0; i < 6; i++) { const p = tmp.copy(a).lerp(b, Math.random()); fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: rnd(3), vy: 1 + Math.random() * 3, vz: rnd(3), life: 0.3 + 0.3 * Math.random(), size: [0.05, 0.02], colour: GOLD, grav: -10 }); }
    hitK = Math.min(1, hitK + 0.2 * deep);
  }
  let shrineAt = null, shrineR = 0, shrineFor = 0, shrineNext = 0;
  function shrineFrame(dt) {
    shrineFor -= dt;
    if (shrineFor <= 0 || !shrineAt || phase !== 'fight' || !me.alive) return;
    if (Math.hypot(me.pos.x - shrineAt.x, me.pos.z - shrineAt.z) > shrineR) return;
    shrineNext -= dt;
    if (shrineNext > 0) return;
    shrineNext = 0.18 + 0.1 * Math.random();
    takes({ kind: 'shrine', amount: 28 });
    const c = mid(V()), d = V(rnd(1), rnd(1), rnd(1)).normalize().multiplyScalar(0.7 * S);
    gash(c.clone().add(d), c.clone().sub(d), 0.8);
  }

  // ===================================================================================== what he does
  function begin(kind, o = {}) { act = { kind, t: 0, dur: o.dur ?? DUR[kind] ?? 1, done: {}, ...o }; lastAct = kind; }
  function standable(x, z) {
    if (world.ground(x, z) < world.water + 0.1 || Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 8) return false;
    return !(ruin && ruin.touches(V(x, world.ground(x, z) + 1.2, z), 0.9));
  }
  /** Where a seal lets him out: 'behind' them as they face; 'near', before them; 'far' from them; 'side', about them. */
  function spot(to, out = V()) {
    const T = tPos();
    for (let i = 0; i < 10; i++) {
      const a = to === 'behind' ? tYaw() + Math.PI + [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 2.6, -2.6, 3.14][i] : to === 'near' ? Math.atan2(me.pos.x - T.x, me.pos.z - T.z) + rnd(0.9) : Math.random() * TAU;
      const d = to === 'behind' ? 4.2 : to === 'near' ? 6.5 + Math.random() * 2 : to === 'far' ? 19 + Math.random() * 6 : 10 + Math.random() * 5;
      const x = T.x + Math.sin(a) * d, z = T.z + Math.cos(a) * d;
      if (standable(x, z)) return out.set(x, ground(x, z), z);
    }
    return out.copy(me.pos);
  }
  function settleFeet() { for (const f of feet) { f.at.copy(me.pos).addScaledVector(leftOf(yaw, side), f.k * 0.12 * S).setY(me.pos.y + ANKLE * S); f.want.copy(f.at); } }
  /** What his blade strikes as it is swung: whoever is before him, within reach. */
  function strike(reach, hurt, push = 14, lift = 5, wide = 2.4) {
    const c = bodyAt(0, 1.2, reach * 0.55, V());
    const hit = entities.harm({ kind: 'blow', at: c, r: wide, amount: hurt, dir: fwdOf(yaw, V()), push, lift, from: me, falloff: false });
    if (hit.length) { sparks(c, 14, 10, 3); shake = Math.max(shake, 0.5); say('clang', { p: c.clone(), big: 0.9 }); }
    if (ruin && ruin.touches(c, wide * 0.6)) ruin.blast(c.clone(), wide, 0.7);
  }
  /** A ring out along the ground from p: whoever stands in its way as it passes, on the ground, is struck. */
  const shocks = [];
  function shock(p, far, speed, hurt) { shocks.push({ p: p.clone(), r: 0.5, far, speed, hurt, hits: new Set() }); ring(p, 0.5, far, far / speed); }
  function shocksFrame(dt) {
    for (let i = shocks.length - 1; i >= 0; i--) {
      const s = shocks[i], r0 = s.r; s.r += s.speed * dt;
      for (const o of entities.list) {
        if (o === me || !o.alive || s.hits.has(o) || !entities.hostile(me, o)) continue;
        const d = Math.hypot(o.pos.x - s.p.x, o.pos.z - s.p.z);
        if (d >= r0 - 0.4 && d < s.r + 0.4) { s.hits.add(o); if (o.pos.y - ground(o.pos.x, o.pos.z) < 0.7) o.takes({ kind: 'blow', amount: s.hurt, at: s.p, dir: V(o.pos.x - s.p.x, 0, o.pos.z - s.p.z).normalize(), push: 9, lift: 8, from: me }); }
      }
      if (Math.random() < dt * 40) { const a = Math.random() * TAU; fx.spawn({ kind: 2, x: s.p.x + Math.cos(a) * s.r, y: ground(s.p.x + Math.cos(a) * s.r, s.p.z + Math.sin(a) * s.r) + 0.2, z: s.p.z + Math.sin(a) * s.r, vx: Math.cos(a) * 2, vy: 1.2, vz: Math.sin(a) * 2, life: 0.8, size: [0.5, 1.6], colour: DUST, alpha: 0.3, drag: 2 }); }
      if (s.r >= s.far) shocks.splice(i, 1);
    }
  }

  /** What next: by how far they are, what he has just done, and what waits. */
  function choose() {
    const d = flatTo(foe), k = life / lifeMax;
    // (brought low with his blade in his hand, once and again: the Parting; and once, between, the sky full of seals)
    if (phase2 && ((k < 0.62 && rageSeen === 0) || (k < 0.22 && rageSeen === 1))) { rageSeen++; begin('parting', { lanes: rageSeen === 2 ? 3 : 1, stage: 'rise' }); return; }
    if (phase2 && k < 0.42 && !stormSeen) { stormSeen = true; begin('storm'); return; }
    const opts = [];
    const can = (kind, w) => { if ((coolOf[kind] ?? 0) <= 0 && w > 0) opts.push([kind, kind === lastAct ? w * 0.3 : w]); };
    const mine = foe === you && !you.held;
    if (phase2) {
      if (d < 5.5) { can('slash3', 5); can('whirl', 3); can('cleave', 3.2); can('backhand', 1.2); can('stomp', 1.4); can('uprise', 1); can('gatestep', 0.8); }
      else if (d < 17) { can('rush', 4.5); can('slash3', d < 10 ? 3 : 0); can('cleave', d < 12 ? 2 : 0); can('volley', 3); can('encircle', 2.2); can('rain', 2); can('lance', 2); can('chains', mine ? 2 : 0); can('uprise', 2); }
      else { can('rush', 5); can('volley', 3); can('rain', 2.6); can('lance', 3); can('encircle', 2); can('chains', mine && d < 40 ? 1.4 : 0); }
    } else if (d < 4.2) { can('backhand', 4); can('stomp', 3); can('gatestep', 2.6); can('uprise', 1.2); }
    else if (d < 17) { can('volley', 4); can('encircle', 2.6); can('rain', 2.6); can('uprise', 2.6); can('lance', 1.8); can('chains', mine ? 1.8 : 0); can('stomp', d < 9 ? 1.2 : 0); can('gatestep', 0.8); }
    else { can('volley', 3.2); can('rain', 3); can('lance', 2.8); can('encircle', 2); can('chains', mine && d < 40 ? 1.4 : 0); can('gatestep', d > 34 ? 4 : 1); }
    if (!opts.length) { idleFor = 0.4; return; }
    let r = Math.random() * opts.reduce((s, o) => s + o[1], 0), pick = opts[0][0];
    for (const [kind, w] of opts) { r -= w; if (r <= 0) { pick = kind; break; } }
    const fury = 1 + 0.5 * (1 - k) + (phase2 ? 0.35 : 0);
    coolOf[pick] = (COOL[pick] ?? 2) / fury;
    if (pick === 'rush') { begin('gatestep', { to: 'behind', then: Math.random() < 0.6 ? 'slash3' : 'cleave' }); return; }
    if (pick === 'gatestep') { begin('gatestep', { to: d < 6 ? 'far' : d > 30 ? 'near' : 'side' }); return; }
    begin(pick);
  }

  /** His right hand lifted, to command; and thrown down, to loose. */
  const lifted = (k, high = 1.7) => { W.armR = { at: [-0.3, lerp(1.0, high, k), lerp(0.08, 0.34, k)], bend: [-1, -0.5, -0.4] }; handAsk.R = { kind: 'palm', dir: [0.2, 0.75, 0.6] }; W.chest = [-5, -6 * k, 0]; };
  const loosed = () => { W.armR = { at: [-0.22, 1.18, 0.6], bend: [-1, -0.6, 0.2] }; handAsk.R = { kind: 'palm', dir: [0, -0.5, 0.85] }; W.chest = [6, 8, 0]; snap = 16; };
  /** His blade swung: `th` how far round (radians, 0 before him, + to his left), in a plane turned `roll` about the way he faces. */
  const swingAt = (th, roll, reach = 0.56) => {
    const x = Math.sin(th), z = Math.cos(th), dx = x * Math.cos(roll), dy = x * Math.sin(roll);
    W.armR = { at: [-0.1 + dx * reach, 1.42 + dy * reach, 0.12 + z * reach], bend: [-0.6, -0.7, -0.4] };
    bladeW = [dx, dy + 0.12, z]; bladeSnap = 26; snap = 20;
  };

  function actFrame(dt) {
    const a = act; a.t += dt;
    const T = tPos(), toT = tmp.set(T.x - me.pos.x, 0, T.z - me.pos.z), d = toT.length(), tx = toT.x, tz = toT.z;
    const once = (key, sec) => { if (a.t >= sec && !a.done[key]) { a.done[key] = true; return true; } return false; };
    const faceT = (rate = 6) => { yaw += wrap(Math.atan2(tx, tz) - yaw) * Math.min(1, dt * rate); };
    const end = (idle = 0.45) => { act = null; idleFor = idle * (phase2 ? 0.6 : 1); };
    const fury = phase2 ? 1 : 0;
    glowWant = 1;
    switch (a.kind) {
      case 'flinch': { W.chest = [-12, 0, 6]; W.head = [-10, 0, 0]; glowWant = 0.4; if (a.t >= a.dur) end(0.1); break; }
      case 'reel': {
        // (what he held is broken: he comes down hard, and is a while getting his feet)
        const k = smooth(a.t, 0, 0.3) * (1 - smooth(a.t, 1.1, 1.6));
        W.hips = [0, -0.3 * k, -0.05 * k]; W.chest = [26 * k, 0, 8 * k]; W.head = [18 * k, 0, 0]; W.armL = { at: [0.3, 0.7, 0.3], bend: [1, -0.4, 0] }; glowWant = 0.2;
        if (phase2) { bladeW = [-0.5, -0.8, 0.3]; W.armR = { at: [-0.4, 0.85, 0.25], bend: [-1, -0.4, 0] }; }
        if (a.t >= a.dur) end(0.2);
        break;
      }
      // ---- his treasury, from behind him: seals in an arc, each thrown in its turn ----
      case 'volley': {
        faceT(5);
        const n = a.n ??= fury ? 11 : 7, at = 0.95;
        if (a.t < at + 0.05) lifted(smooth(a.t, 0, 0.45)); else loosed();
        if (once('open', 0.12)) {
          const order = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - 0.5);
          order.forEach((slot, i) => { const from = arcSpot(slot, n); launch({ from, aim: () => lead(from, 62, i % 3 === 0 ? 1 : 0.6, V()), delay: slot * 0.05, fireAt: at + i * (fury ? 0.085 : 0.11) - slot * 0.05, kind: i % 5 }); });
        }
        if (a.t >= a.dur) end();
        break;
      }
      // ---- over them: it rains ----
      case 'rain': {
        faceT(5);
        const n = a.n ??= fury ? 14 : 9, at = 1.05;
        if (a.t < at) { const k = smooth(a.t, 0, 0.5); W.armR = { at: [-0.26, lerp(1.0, 2.12, k), 0.1], bend: [-1, -0.2, -0.6] }; handAsk.R = { kind: 'palm', dir: [0, 1, 0.2] }; W.head = [-16 * k, 0, 0]; }
        else loosed();
        if (once('open', 0.25)) {
          const v = tVel(V());
          for (let i = 0; i < n; i++) {
            const to = V().copy(T).addScaledVector(v, i < 3 ? 0.55 + 0.2 * i : 0); if (i >= 3) { const an = Math.random() * TAU, rr = 2 + 5.5 * Math.sqrt(Math.random()); to.x += Math.cos(an) * rr; to.z += Math.sin(an) * rr; }
            to.y = ground(to.x, to.z);
            const from = V(to.x + rnd(2.5), Math.max(to.y, T.y) + 14 + rnd(1.5), to.z + rnd(2.5)), delay = i * 0.08, fireAt = at - 0.25 + (i < 3 ? 0 : 0.25 * Math.random());
            launch({ from, d: V().copy(to).sub(from), delay, fireAt, kind: i % 5, speed: 58 });
            later(delay, () => mark(to, 1.5, fireAt + 0.27));
          }
        }
        if (a.t >= a.dur) end();
        break;
      }
      // ---- all round them: from every side, one after another ----
      case 'encircle': {
        faceT(5);
        const n = a.n ??= fury ? 14 : 10, at = 1.1;
        const k = smooth(a.t, 0, 0.5), shut = smooth(a.t, at - 0.1, at + 0.1);
        W.armR = { at: [lerp(-0.75, -0.16, shut), 1.42, lerp(0.15, 0.5, shut)], bend: [-0.6, -0.8, -0.3] }; W.armL = { at: [lerp(0.75, 0.16, shut), 1.42, lerp(0.15, 0.5, shut)], bend: [0.6, -0.8, -0.3] };
        if (k < 1) { W.armR.at[0] = lerp(-0.33, W.armR.at[0], k); W.armL.at[0] = lerp(0.33, W.armL.at[0], k); W.armR.at[1] = W.armL.at[1] = lerp(1.0, 1.42, k); }
        if (once('open', 0.2)) {
          const C = T.clone(), a0 = Math.random() * TAU;
          for (let i = 0; i < n; i++) {
            const an = a0 + (i / n) * TAU, from = V(C.x + Math.sin(an) * 9.5, 0, C.z + Math.cos(an) * 9.5); from.y = Math.max(ground(from.x, from.z), C.y) + 1.5 + (i % 2) * 1.5;
            launch({ from, aim: () => tMid(V()), delay: i * 0.045, fireAt: at + i * (fury ? 0.085 : 0.11) - i * 0.045, lock: 0.16, kind: (i * 2) % 5 });
          }
        }
        if (a.t >= a.dur) end();
        break;
      }
      // ---- the great lance: slowly, out of a great seal over his shoulder ----
      case 'lance': {
        faceT(5);
        const at = 1.5;
        if (a.t < at) { const k = smooth(a.t, 0, 0.7); W.armR = { at: [-0.5, lerp(1.0, 1.75, k), lerp(0.05, -0.2, k)], bend: [-1, -0.2, -0.8] }; W.chest = [-6, -16 * k, 0]; handAsk.R = { kind: 'palm', dir: [0, 0.3, 1] }; }
        else { W.armR = { at: [-0.1, 1.45, 0.62], bend: [-1, -0.5, 0] }; handAsk.R = { kind: 'palm', dir: [0, 0, 1] }; W.chest = [8, 14, 0]; snap = 18; }
        if (once('open', 0.1)) { const from = bodyAt(-1.5, 3.4, -0.5); launch({ from, aim: () => lead(from, 96, chains.bound > 0 ? 0 : 0.9, V()), fireAt: at - 0.1, lock: 0.28, kind: 5, size: 1.5, speed: 96, hurt: 34, push: 22, lift: 9, heavy: true, stay: 3.4 }); }
        if (once('kick', at)) { shake = Math.max(shake, 0.35); body.gust(fwdOf(yaw, V()).multiplyScalar(-5)); }
        if (a.t >= a.dur) end();
        break;
      }
      // ---- under them: it comes up out of the ground where they stand, and where they go ----
      case 'uprise': {
        faceT(5);
        const n = fury ? 9 : 6, gap = fury ? 0.24 : 0.32, k = smooth(a.t, 0, 0.35);
        W.armR = { at: [-0.3, lerp(1.0, 1.25, k) + 0.18 * Math.max(0, Math.sin((a.t - 0.3) / gap * TAU)), 0.45], bend: [-1, -0.6, 0] }; handAsk.R = { kind: 'palm', dir: [0, -1, 0.1] }; W.head = [10 * k, 0, 0];
        a.i ??= 0;
        while (a.i < n && a.t >= 0.3 + a.i * gap) {
          const v = tVel(V()), to = V().copy(T).addScaledVector(v, 0.4).add(V(rnd(0.5), 0, rnd(0.5))); to.y = ground(to.x, to.z);
          mark(to, 1.5, 0.6);
          launch({ from: V(to.x, to.y + 0.12, to.z), d: V(rnd(0.07), 1, rnd(0.07)), fireAt: 0.6, kind: a.i % 5, speed: 46, range: 10, lift: 10, push: 4, hurt: 14, gr: 1.35, size: 1.35 });
          a.i++;
        }
        if (a.t >= 0.3 + n * gap + 1.1) end();
        break;
      }
      // ---- through a seal, and out of another ----
      case 'gatestep': {
        fwdOf(yaw, fwd);
        if (once('open', 0)) { a.g1 = gates.open(bodyAt(0, 1.25, 1.25), fwd.clone().negate(), 1.55); say('gate', { p: me.pos.clone(), big: 0.7 }); }
        if (a.t < 0.5) { vel.x = fwd.x * 2.6; vel.z = fwd.z * 2.6; if (a.t > 0.28) veilWant = 1; }
        else if (!a.done.go) {
          a.done.go = true; gates.shut(a.g1);
          const at = spot(a.to ?? 'side'), T2 = tPos();
          yaw = Math.atan2(T2.x - at.x, T2.z - at.z); fwdOf(yaw, fwd);
          me.pos.copy(at).addScaledVector(fwd, -1.3); me.pos.y = ground(me.pos.x, me.pos.z); vel.set(0, 0, 0); grounded = true; hover = 0;
          settleFeet(); body.settle();
          a.g2 = gates.open(bodyAt(0, 1.25, 0.2), fwd.clone(), 1.55); a.g2.flash = 1; motes(mid(), 10, 0.6, 1.5);
          say('step', { p: me.pos.clone() });
        } else {
          veilWant = a.t < 0.62 ? 1 : 0;
          if (a.t < 1.0) { vel.x = fwd.x * 2.6; vel.z = fwd.z * 2.6; }
          if (a.t >= a.dur) { gates.shut(a.g2); if (a.then) begin(a.then); else end(0.15); }
        }
        break;
      }
      // ---- too near him: the back of his hand ----
      case 'backhand': {
        faceT(a.t < 0.3 ? 12 : 2);
        const u = a.t / a.dur;
        if (u < 0.36) { W.armR = { at: [0.28, 1.5, 0.28], bend: [-0.4, -0.8, -0.4] }; W.chest = [0, 26, 0]; }
        else { const k = smooth(u, 0.36, 0.5); W.armR = { at: [lerp(0.28, -0.82, k), 1.4, lerp(0.28, 0.2, k)], bend: [-0.4, -0.8, -0.4] }; W.chest = [0, lerp(26, -30, k), 0]; snap = 22; }
        if (once('hit', a.dur * 0.42)) { const c = bodyAt(-0.2, 1.3, 1.5, V()); const hit = entities.harm({ kind: 'blow', at: c, r: 2.5, amount: 16, dir: fwdOf(yaw, V()), push: 26, lift: 7, from: me, falloff: false }); if (hit.length) { sparks(c, 12, 9, 3); shake = Math.max(shake, 0.5); say('clang', { p: c.clone(), big: 0.8 }); } say('swing', { p: c.clone() }); }
        if (a.t >= a.dur) end(0.3);
        break;
      }
      // ---- his heel on the ground: a ring out along it, to be jumped ----
      case 'stomp': {
        faceT(3);
        const u = a.t / a.dur;
        a.lift = u < 0.4 ? smooth(u, 0.05, 0.3) : 1 - smooth(u, 0.4, 0.47);
        W.hips = [0.04, u > 0.42 && u < 0.6 ? -0.08 : 0, 0];
        if (once('down', a.dur * 0.46)) { const p = bodyAt(-0.12, 0, 0.25, V()); p.y = ground(p.x, p.z); shock(p, 15, 17, 16); dust(p, 10, 2.5); sparks(p, 16, 9, 5); shake = Math.max(shake, 0.8); say('boom', { p: p.clone(), big: 0.9 }); if (ruin) ruin.blast(p.clone().setY(p.y + 0.5), 3, 0.5); }
        if (a.t >= a.dur) { a.lift = 0; end(0.3); }
        break;
      }
      // ---- his chains ----
      case 'chains': {
        faceT(6);
        const k = smooth(a.t, 0, 0.35), shut = chains.idle || chains.bound > 0 ? 1 : 0;
        W.armR = { at: [-0.25, 1.5, lerp(0.1, 0.7, k)], bend: [-1, -0.5, 0] }; handAsk.R = { kind: shut ? 'grip' : 'palm', dir: shut ? [1, 0, 0] : [0, 0, 1] };
        if (once('cast', 0.3)) chains.cast();
        // (they are held: the great lance, for where they stand)
        if (a.t > 1.3 && chains.bound > 0 && !a.done.then) { a.done.then = true; coolOf.lance = COOL.lance; begin('lance'); break; }
        if (a.t > 1.5 && chains.bound <= 0) end(0.3);
        break;
      }
      // ---- brought to half: he draws his own ----
      case 'ascend': {
        guard = 0.5; faceT(4); fwdOf(yaw, fwd); leftOf(yaw, side);
        if (once('open', 0.3)) { a.g = gates.open(bodyAt(-1.05, 1.35, 0.15), side.clone(), 1.25); say('gate', { p: me.pos.clone(), big: 1 }); hud?.words(['Mine.'], 0, ['boom']); }
        const reach = smooth(a.t, 0.5, 1.2), draw = smooth(a.t, 1.5, 2.3), up = smooth(a.t, 2.3, 2.9), down = smooth(a.t, 3.4, 4.1);
        W.armR = { at: [lerp(lerp(-0.33, -0.86, reach), -0.3, draw), lerp(lerp(1.0, 1.36, reach), lerp(1.4, 2.05, up), draw), lerp(0.1, lerp(0.3, 0.12, up), draw)], bend: [-0.4, -0.8, -0.5] };
        W.armL = { at: [0.36, 1.0, 0.0], bend: [0.4, -0.3, -1] }; W.chest = [-4, lerp(0, -22, reach) * (1 - draw), 0]; W.head = [-8, lerp(0, -30, reach) * (1 - draw), 0];
        bladeW = [lerp(-1, 0, draw), lerp(0.05, 1, draw), lerp(0.02, -0.1, up)];
        if (down > 0) { bladeW = [lerp(0, -0.25, down), lerp(1, -0.9, down), lerp(-0.1, 0.4, down)]; W.armR.at = [lerp(-0.3, -0.36, down), lerp(2.05, 1.0, down), lerp(0.12, 0.12, down)]; }
        if (once('draw', 1.45)) { phase2 = true; lifeMax = LIFE * SECOND; life = Math.max(life, 1); hud?.two(true); hud?.name(HP_NAME2); a.g.flash = 1; say('draw', { p: me.pos.clone() }); hud?.words(['Mine.'], 1, ['boom']); }
        if (phase2 && a.t < 3) life = Math.min(lifeMax, life + (lifeMax / 1.4) * dt);
        if (once('shut', 2.3)) { gates.shut(a.g); hud?.quiet(); }
        if (once('ring', 2.9)) { const p = me.pos.clone(); life = lifeMax; burst(mid(V()), 3.4, { push: 18, lift: 6, hurt: 6, power: 0.4 }); ring(p, 0.5, 14, 0.6); shock(p, 12, 20, 0); white = Math.max(white, 0.4); shake = Math.max(shake, 0.9); body.gust(V(0, 8, 0)); say('bang', { p }); }
        if (a.t >= a.dur) end(0.2);
        break;
      }
      // ---- three strokes, each throwing a crescent on ahead of it ----
      case 'slash3': {
        const at = [0.55, 1.15, 1.8], i = a.t < at[0] + 0.3 ? 0 : a.t < at[1] + 0.3 ? 1 : 2, s = a.t - at[i];
        faceT(s < 0 ? 9 : 1.5);
        // (he comes on, a long step before each)
        if (s < -0.05 && s > -0.4 && d > 3.4) { fwdOf(yaw, fwd); vel.x = fwd.x * 11; vel.z = fwd.z * 11; }
        const dir = i === 1 ? -1 : 1, th = lerp(-2.0, 2.1, ease((s + 0.09) / 0.2)) * dir;
        if (i < 2) swingAt(th, i === 0 ? 0.3 : -0.3);
        else { const k = ease((s + 0.1) / 0.22); bladeW = [0, lerp(1, -0.45, k), lerp(-0.35, 0.9, k)]; W.armR = { at: [-0.16, lerp(2.0, 1.0, k), lerp(0.05, 0.62, k)], bend: [-0.6, -0.5, -0.6] }; }
        W.chest = [i === 2 ? lerp(-12, 20, ease((s + 0.1) / 0.22)) : 4, i === 2 ? 0 : -th * 12, 0];
        if (once('s' + i, at[i])) {
          strike(3.6, 18, 13, 5, 2.6);
          const from = bodyAt(0, 1.25, 1.2, V()), to = lead(from, 34, 0.5, V()).sub(from); if (Math.hypot(to.x, to.z) < 2) fwdOf(yaw, to); to.y = clamp(to.y, -4, 4);
          wave(from, to, i === 2 ? 5.5 : 6, i === 2 ? Math.PI / 2 : i === 0 ? 0.3 : -0.3, { hurt: 14 });
          say('swing', { p: from.clone(), big: 1 }); shake = Math.max(shake, 0.25);
        }
        if (a.t >= a.dur) end(0.3);
        break;
      }
      // ---- from overhead, in both hands: it runs out along the ground ----
      case 'cleave': {
        faceT(a.t < 0.8 ? 7 : 0.5);
        const up = smooth(a.t, 0, 0.6), dn = ease((a.t - 0.85) / 0.14);
        twoHand = true;
        bladeW = [0, lerp(lerp(-0.9, 1, up), -0.5, dn), lerp(lerp(0.4, -0.5, up), 0.86, dn)];
        W.armR = { at: [-0.1, lerp(lerp(1.0, 2.1, up), 0.95, dn), lerp(lerp(0.1, -0.05, up), 0.6, dn)], bend: [-0.7, -0.4, -0.6] };
        W.chest = [lerp(-14 * up, 30, dn), 0, 0]; W.hips = [0, -0.16 * dn, 0]; if (dn > 0) snap = 22;
        if (a.t < 0.8 && d > 4.5) { fwdOf(yaw, fwd); vel.x = fwd.x * 5; vel.z = fwd.z * 5; }
        if (once('hit', 0.97)) {
          const p = bodyAt(0, 0, 2.6, V()); p.y = ground(p.x, p.z) + 0.4; fwdOf(yaw, fwd);
          burst(p, 3.6, { hurt: 24, push: 18, lift: 9, power: 0.8, dig: true });
          wave(tmp2.copy(p).setY(p.y + 2.2), fwd, 7, Math.PI / 2, { hurt: 16, speed: 40, life: 1.3 });
          for (let k = 1; k <= 6; k++) { const q = V().copy(p).addScaledVector(fwd, k * 3.4); later(k * 0.05, () => { q.y = ground(q.x, q.z) + 0.3; burst(q, 1.9, { hurt: 14, push: 10, lift: 8, power: 0.5, quiet: k % 2 === 1 }); }); }
          shake = Math.max(shake, 0.9);
        }
        if (a.t >= a.dur) end(0.4);
        break;
      }
      // ---- he turns, his blade out: and crescents are thrown all round ----
      case 'whirl': {
        const sp = smooth(a.t, 0.3, 0.45) * (1 - smooth(a.t, 1.05, 1.25));
        if (a.t < 0.3) faceT(8); else yaw += dt * 15 * sp;
        bladeW = [-0.9, 0.05, 0.35]; bladeSnap = 18; W.armR = { at: [-0.72, 1.35, 0.15], bend: [-0.3, -0.9, -0.3] }; W.armL = { at: [0.6, 1.3, -0.1], bend: [0.3, -0.9, -0.3] }; W.hips = [0, -0.06, 0];
        for (const [key, at] of [['a', 0.5], ['b', 0.8], ['c', 1.05]]) if (once(key, at)) {
          const c = mid(V()); const hit = entities.harm({ kind: 'blow', at: c, r: 4.6, amount: 15, push: 16, lift: 6, from: me, falloff: false }); if (hit.length) sparks(c, 12, 10, 3);
          const n = 5, a0 = Math.random() * TAU;
          for (let i = 0; i < n; i++) { const an = a0 + (i / n) * TAU; wave(V(me.pos.x + Math.sin(an) * 1.5, me.pos.y + 1.2, me.pos.z + Math.cos(an) * 1.5), V(Math.sin(an), 0, Math.cos(an)), 4.5, rnd(0.3), { hurt: 12, speed: 28, life: 1.0 }); }
          say('swing', { p: c, big: 1 });
        }
        if (a.t >= a.dur) end(0.4);
        break;
      }
      // ---- he goes up: and the sky is full of seals ----
      case 'storm': {
        faceT(4); guard = Math.max(guard, 0.05);
        if (once('rise', 0)) { hover = 1; hoverY = Math.max(ground(me.pos.x, me.pos.z), T.y) + 8; grounded = false; vel.y = 9; say('rise', { p: me.pos.clone() }); a.next = 1.5; a.took = 0; }
        const k = smooth(a.t, 0.2, 1.1), out = 1 - smooth(a.t, 6.6, 7.2);
        W.armR = { at: [-0.85 * k * out - 0.33 * (1 - k * out), lerp(1.0, 1.75, k * out), 0.05], bend: [-0.2, -1, -0.2] }; W.armL = { at: [0.85 * k * out + 0.33 * (1 - k * out), lerp(1.0, 1.75, k * out), 0.05], bend: [0.2, -1, -0.2] };
        W.chest = [-10 * k, 0, 0]; W.head = [8 * k, 0, 0]; handAsk.R = { kind: 'palm', dir: [0, 0.6, 0.8] }; handAsk.L = { kind: 'palm', dir: [0, 0.6, 0.8] };
        if (phase2) bladeW = [-0.3, 0.9, 0.2];
        darkWant = 0.55 * k * out;
        while (a.t >= a.next && a.t < 6.4) {
          a.next += 0.13;
          const an = rnd(1.25), el = 0.25 + Math.random() * 0.95, R = 9 + Math.random() * 7;
          const from = bodyAt(-Math.sin(an) * Math.cos(el) * R, 1 + Math.sin(el) * R * 0.8, -2 - Math.cos(an) * Math.cos(el) * R * 0.5, V());
          const sure = Math.random() < 0.45;
          launch({ from, aim: () => (sure ? lead(from, 64, 0.9, V()) : tMid(V()).add(V(rnd(4.5), 0, rnd(4.5)))), fireAt: 0.72, lock: 0.2, speed: 64, hurt: 12 });
        }
        if (once('last', 6.5)) { const from = bodyAt(0, 4.2, -1, V()); launch({ from, aim: () => lead(from, 96, 0.9, V()), fireAt: 1.0, lock: 0.25, kind: 5, size: 1.6, speed: 96, hurt: 34, push: 22, lift: 9, heavy: true, stay: 3.4 }); }
        if (once('fall', 7.3)) { hover = 0; darkWant = 0; }
        if (a.t >= a.dur || (a.t > 7.4 && grounded)) { darkWant = 0; end(0.5); }
        break;
      }
      // ---- the Parting of heaven and earth ----
      case 'parting': {
        guard = Math.max(guard, 0.05);
        twoHand = true; fwdOf(yaw, fwd);
        const lanesN = a.lanes ?? 1, fallAt = PART.rise + PART.hold;
        if (once('rise', 0)) { hover = 1; hoverY = ground(me.pos.x, me.pos.z) + 5.5; grounded = false; vel.y = 8; a.took = 0; a.stage = 'rise'; say('rise', { p: me.pos.clone() }); hud?.words(['Heaven from earth.'], 0, ['boom']); }
        if (a.t < fallAt) {
          const up = smooth(a.t, 0, PART.rise), hk = clamp((a.t - PART.rise) / PART.hold, 0, 1);
          bladeW = [0, 1, -0.12]; W.armR = { at: [-0.1, lerp(1.0, 2.14, up), -0.02], bend: [-0.8, -0.3, -0.5] }; W.chest = [-12 * up, 0, 0]; W.head = [-10 * up, 0, 0];
          if (a.t >= PART.rise) {
            if (a.stage === 'rise') { a.stage = 'hold'; say('charge', { p: me.pos.clone() }); hud?.words(['Heaven from earth.'], 1, ['boom']); }
            darkWant = 0.7 * smooth(hk, 0, 0.5);
            // (the lane follows them, until a moment before it falls)
            if (a.t < fallAt - PART.set) { faceT(3.5); a.dir = fwdOf(yaw, a.dir ?? V()).clone(); }
            const o = V(me.pos.x, 0, me.pos.z);
            for (let i = 0; i < lanesN; i++) { const L = lanes[i], dd = a.dir.clone().applyAxisAngle(UP, (i === 0 ? 0 : i === 1 ? 1 : -1) * 0.3); lay(L, o, dd, false); L.k = hk * (a.t < fallAt - PART.set ? 0.8 : 1); L.fade = false; }
            // (the pillar on his blade, up into the sky; and gold drawn up into it)
            pillar.visible = true; pillar.position.copy(bladeTip); pillar.scale.set(0.25 + 1.0 * hk, 260, 0.25 + 1.0 * hk); pillar.material.uniforms.uK.value = 0.35 + 0.65 * hk;
            if (Math.random() < dt * 40) { const an = Math.random() * TAU, rr = 2 + 7 * Math.random(); fx.spawn({ kind: 3, x: bladeTip.x + Math.cos(an) * rr, y: bladeTip.y - 3 + rnd(4), z: bladeTip.z + Math.sin(an) * rr, vx: -Math.cos(an) * rr * 1.4, vy: 5, vz: -Math.sin(an) * rr * 1.4, life: 0.6, size: [0.12, 0.03], colour: PALE }); }
            shake = Math.max(shake, 0.12 + 0.2 * hk);
            if (hk > 0.75 && !a.done.quiet) { a.done.quiet = true; hud?.quiet(); }
          }
        } else {
          // (and it comes down: once; or, the second time, three, one after another)
          a.stage = 'fall';
          const s = a.t - fallAt, k = ease(s / 0.13);
          bladeW = [0, lerp(1, -0.55, k), lerp(-0.12, 0.84, k)]; W.armR = { at: [-0.1, lerp(2.14, 0.95, k), lerp(-0.02, 0.62, k)], bend: [-0.8, -0.3, -0.5] }; W.chest = [lerp(-12, 28, k), 0, 0]; snap = 24; bladeSnap = 30;
          pillar.material.uniforms.uK.value = Math.max(0, 1 - s * 5); if (s > 0.2) pillar.visible = false;
          for (let i = 0; i < lanesN; i++) if (once('p' + i, fallAt + 0.1 + i * 0.42)) { part(i); lanes[i].fade = true; }
          if (s > 0.1 + (lanesN - 1) * 0.42 + 0.3) { hover = 0; darkWant = 0; }
          if (s > 0.1 + (lanesN - 1) * 0.42 + 0.5 && grounded) { for (const L of lanes) L.fade = true; end(1.1); }
        }
        break;
      }
      default: end(0.2);
    }
  }

  // ===================================================================================== how he stands
  function stance(dt) {
    const br = Math.sin(t * 1.1), sp = Math.hypot(vel.x, vel.z), going = grounded && sp > 0.5 ? clamp(sp / WALK, 0, 1.6) : 0, s = Math.sin(gait * TAU);
    snap = 9; bladeSnap = 10; twoHand = false; handAsk.R = handAsk.L = null;
    W.hips = [0.01 * s * going, -0.035 * going, 0]; W.hipTurn = [0, 3 * s * going, 0]; W.spine = [-1, 0, 0]; W.chest = [-4 + 0.9 * br, -3 * s * going, 0]; W.neck = [-2, 0, 0]; W.head = [-6, 0, 0];
    feetAt = [[0.13, 0.03], [-0.13, -0.04]];
    if (!phase2) {
      // (his arms folded, his chin up: he does not trouble to do more)
      W.armR = { at: [0.13, 1.34 + 0.006 * br, 0.2], bend: [-1, -0.7, 0.2] }; W.armL = { at: [-0.15, 1.29 + 0.006 * br, 0.235], bend: [1, -0.7, 0.2] };
    } else {
      // (his blade low at his side, its point before him; his other hand loose)
      const k = clamp(going, 0, 1);
      W.armR = { at: [-0.38, 1.0 + 0.004 * br, 0.1 + 0.05 * s * k], bend: [-0.5, -0.3, -1] }; W.armL = { at: [0.36, 0.99 - 0.04 * s * k, 0.04 - 0.1 * s * k], bend: [0.4, -0.3, -1] };
      bladeW = [-0.18, -0.86 + 0.1 * k, 0.46 - 0.2 * k];
    }
    if (!grounded && !act) { W.armL.at = [0.5, 1.2, 0.02]; if (!phase2) W.armR.at = [-0.5, 1.2, 0.02]; }
    void dt;
  }
  function feetFrame(dt) {
    fwdOf(yaw, fwd); leftOf(yaw, side);
    const sp = Math.hypot(vel.x, vel.z), along = sp > 0.05 ? tmp.set(vel.x / sp, 0, vel.z / sp) : fwd;
    if (grounded && sp > 0.5) gait += dt * clamp(sp / 2.6, 0.75, 2.6);
    for (const f of feet) {
      const base = tmp2.copy(me.pos).addScaledVector(side, f.k * 0.13 * S);
      if (act?.lift && f.k < 0) {
        f.want.copy(bodyAt(-0.14, ANKLE + 0.55 * act.lift, 0.2 + 0.1 * act.lift)); f.at.lerp(f.want, Math.min(1, dt * (act.lift < 0.5 && act.t > 0.5 ? 60 : 16))); continue;
      } else if (!grounded) {
        f.want.copy(base).addScaledVector(fwd, f.k > 0 ? 0.06 : -0.1).setY(me.pos.y + 0.12 * S + (f.k > 0 ? 0.1 : 0));
      } else if (sp > 0.5) {
        // (a king's pace: long, slow, each foot set down)
        const ph = (gait + (f.k > 0 ? 0 : 0.5)) % 1, stride = clamp(sp * 0.2, 0.2, 0.62) * S;
        base.addScaledVector(along, -Math.cos(ph * TAU) * stride);
        f.want.copy(base).setY(ground(base.x, base.z) + ANKLE * S + Math.max(0, Math.sin(ph * TAU)) * 0.16 * S);
      } else {
        const fa = feetAt[f.k > 0 ? 0 : 1]; base.copy(me.pos).addScaledVector(side, fa[0] * S).addScaledVector(fwd, fa[1] * S);
        f.want.copy(base).setY(ground(base.x, base.z) + ANKLE * S);
      }
      f.at.lerp(f.want, Math.min(1, dt * 24));
    }
  }
  /** What he does with himself, sprung toward, and laid on him; his hands; his blade. */
  function dress(dt, at = me.pos) {
    const k = snap, damp = 2 * k * 0.8, n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    const spring = (c, v, w) => { for (let s = 0; s < n; s++) for (let i = 0; i < 3; i++) { v[i] += (k * k * (w[i] - c[i]) - damp * v[i]) * h; c[i] += v[i] * h; } };
    for (const key of ['hips', 'hipTurn', 'spine', 'chest', 'neck', 'head']) spring(P[key], PV[key], W[key]);
    for (const arm of ['armL', 'armR']) { spring(P[arm].at, PV[arm].at, W[arm].at); spring(P[arm].bend, PV[arm].bend, W[arm].bend ?? [0, -0.3, -1]); }
    veil += (veilWant - veil) * Math.min(1, dt * (veilWant > veil ? 9 : 8)); body.own.uGone.value = Math.max(gone, veil > 0.02 ? veil : 0);
    glowK += (glowWant - glowK) * Math.min(1, dt * 4); body.own.uLight.value.setRGB(1.0 * glowK, 0.8 * glowK, 0.4 * glowK);
    body.root.visible = true;
    // (both hands on it, when it is held so: his left a way down its grip from his right)
    if (phase2 && twoHand) { for (let i = 0; i < 3; i++) P.armL.at[i] = P.armR.at[i] - bladeP[i] * 0.2; P.armL.bend = [0.8, -0.5, -0.4]; }
    body.pose({
      dt, at, yaw, hips: P.hips, hipTurn: P.hipTurn, spine: P.spine, chest: P.chest, neck: P.neck, head: P.head,
      armL: { at: P.armL.at, bend: P.armL.bend }, armR: { at: P.armR.at, bend: P.armR.bend },
      legL: { at: feet[0].at, bend: [0.15, 0, 1] }, legR: { at: feet[1].at, bend: [-0.15, 0, 1] },
    });
    fwdOf(yaw, dFwd); leftOf(yaw, dSide);
    for (const S2 of ['R', 'L']) {
      const hh = handAsk[S2], out = S2 === 'R' ? palmR : palmL;
      if (hh && !(S2 === 'R' && bladeShow > 0.5)) body.hand(S2, hh.kind, dDir.set(0, 0, 0).addScaledVector(dSide, hh.dir[0]).addScaledVector(UP, hh.dir[1]).addScaledVector(dFwd, hh.dir[2]), out); else body.palmAt(S2, out);
    }
    // ---- his blade: in his right hand, pointing as it is wanted to, eased there ----
    if (body.bident) {
      bladeShow += ((phase2 && (act?.kind !== 'ascend' || act.t > 1.3) ? 1 : 0) - bladeShow) * Math.min(1, dt * 6);
      const bm = body.bident.mesh; bm.visible = bladeShow > 0.02 && veil < 0.6;
      if (bladeShow > 0.02) {
        const wl = Math.hypot(bladeW[0], bladeW[1], bladeW[2]) || 1;
        for (let i = 0; i < 3; i++) bladeP[i] += (bladeW[i] / wl - bladeP[i]) * Math.min(1, dt * bladeSnap);
        bladeDir.set(0, 0, 0).addScaledVector(dSide, bladeP[0]).addScaledVector(UP, bladeP[1]).addScaledVector(dFwd, bladeP[2]).normalize();
        body.hand('R', 'grip', bladeDir, bm.position); if (twoHand) body.hand('L', 'grip', bladeDir, palmL);
        // (its edge leads: turned about its own length so that the sickle faces the way it is swung, or before him)
        bm.quaternion.setFromUnitVectors(UP, bladeDir);
        const edge = dMid.copy(dFwd).addScaledVector(bladeDir, -dFwd.dot(bladeDir)); if (edge.lengthSq() < 0.02) edge.copy(UP).addScaledVector(bladeDir, -bladeDir.y); edge.normalize();
        const cur = dDir.set(0, 0, 1).applyQuaternion(bm.quaternion), sgn = Math.sign(tmp3.crossVectors(cur, edge).dot(bladeDir)) || 1;
        bm.quaternion.premultiply(sQ.setFromAxisAngle(bladeDir, sgn * Math.acos(clamp(cur.dot(edge), -1, 1))));
        bm.scale.setScalar(S * 1.2 * bladeShow);
        bladeTip.copy(bm.position).addScaledVector(bladeDir, body.bident.tip * S * 1.2 * bladeShow);
        const tipSp = bladeTip.distanceTo(tipWas) / Math.max(dt, 1e-3); tipWas.copy(bladeTip);
        ribbonPush(bladeTip, dMid.copy(bm.position).lerp(bladeTip, 0.45), bladeShow > 0.9 && veil < 0.5 && tipSp > 9 && tipSp < 160, dt);
      } else ribbonPush(bladeTip, bladeTip, false, dt);
    }
  }

  // ===================================================================================== moving
  function physics(dt) {
    const g = ground(me.pos.x, me.pos.z);
    if (hover > 0) { vel.y += ((hoverY - me.pos.y) * 7 - vel.y * 3.5) * dt; vel.x *= Math.exp(-dt * 3); vel.z *= Math.exp(-dt * 3); }
    else if (!grounded) vel.y -= GRAV * dt;
    me.pos.addScaledVector(vel, dt);
    if (me.pos.y <= g) {
      if (!grounded && vel.y < -8) { const p = me.pos.clone().setY(g); say('land', { p, big: Math.min(1, -vel.y / 26) }); shake = Math.max(shake, 0.35); dust(p, 8, 2); ring(p, 0.4, 4, 0.35); }
      me.pos.y = g; if (vel.y < 0) vel.y = 0; grounded = true;
    } else if (grounded && me.pos.y > g + 0.35) grounded = false;
    else if (grounded) me.pos.y = g;
    if (grounded) { const f = Math.exp(-dt * 8); vel.x *= f; vel.z *= f; } else { const f = Math.exp(-dt * 0.4); vel.x *= f; vel.z *= f; }
    const hx = me.pos.x - world.home[0], hz = me.pos.z - world.home[1], hd = Math.hypot(hx, hz), edge = world.edge - 6;
    if (hd > edge) { me.pos.x = world.home[0] + (hx / hd) * edge; me.pos.z = world.home[1] + (hz / hd) * edge; vel.x *= -0.3; vel.z *= -0.3; }
    // (what is built in his way: he walks through it)
    breachT -= dt;
    if (ruin && breachT <= 0 && Math.hypot(vel.x, vel.z) > 1 && veil < 0.5 && ruin.touches(tmp.copy(me.pos).setY(me.pos.y + 1.1).addScaledVector(fwdOf(Math.atan2(vel.x, vel.z), fwd), 0.7), 0.6)) { breachT = 0.3; burst(tmp.clone(), 1.8, { power: 0.9, quiet: true }); }
  }
  let breachT = 0;
  function walkToward(T, speed, dt) {
    const to = tmp3.set(T.x - me.pos.x, 0, T.z - me.pos.z); if (to.lengthSq() < 1e-4) return; to.normalize().multiplyScalar(speed);
    if (grounded) { vel.x += (to.x - vel.x) * Math.min(1, dt * 20); vel.z += (to.z - vel.z) * Math.min(1, dt * 20); }
  }

  // ===================================================================================== the button
  function placeFor(feet0, way) {
    for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 3.14]) for (const d of [AHEAD, AHEAD - 3, AHEAD + 4]) {
      const ang = way + turn, x = feet0.x + Math.sin(ang) * d, z = feet0.z + Math.cos(ang) * d, g = world.ground(x, z);
      if (g < world.water + 0.1 || Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 6) continue;
      if (ruin && (ruin.touches(V(x, g + 1, z), 1.6) || ruin.touches(V(x, g + 2.6, z), 1.6))) continue;
      if (world.colliders.some((c) => !c.tree?.down && Math.hypot(c.x - x, c.z - z) < c.r + 1.4)) continue;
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
  function commit() { phase = 'summon'; t = 0; for (const k in cine) delete cine[k]; say('commit', { p: caster.clone() }); }
  /** He is there, at the place, facing whoever called him. */
  function manifest(at = spawn) {
    me.pos.copy(at); yaw = Math.atan2(caster.x - at.x, caster.z - at.z); vel.set(0, 0, 0); grounded = true; hover = 0; act = null;
    life = LIFE; lifeMax = LIFE; phase2 = false; bladeShow = 0; rageSeen = 0; stormSeen = false; gone = 0; hitK = 0; guard = 0; dark = darkWant = 0;
    hud?.two(false); hud?.name(HP_NAME); if (body.bident) body.bident.mesh.visible = false;
    for (const k in coolOf) delete coolOf[k];
    body.own.uGone.value = 0; body.own.uFuse.value = 0; veil = veilWant = 0; me.solid = true; foe = you;
    settleFeet(); stance(0);
    for (const key of ['hips', 'hipTurn', 'spine', 'chest', 'neck', 'head']) P[key] = [...W[key]];
    P.armL = { at: [...W.armL.at], bend: [...W.armL.bend] }; P.armR = { at: [...W.armR.at], bend: [...W.armR.bend] }; PV = zero();
    body.settle();
  }
  /** His coming, beat by beat (after the last word). */
  function summonFrame(dt) {
    t += dt;
    lockK = true; viewWant = 1;
    const toC = tmp.set(caster.x - spawn.x, 0, caster.z - spawn.z).normalize().clone(), sideC = V(-toC.z, 0, toC.x);
    const door = V().copy(spawn).addScaledVector(toC, -3.4); door.y = ground(door.x, door.z);
    // (a line of gold out over the ground to the place)
    if (t < BEAT.gate) {
      const p = tmp2.copy(caster).lerp(door, ease(t / BEAT.gate)); p.y = ground(p.x, p.z) + 0.08;
      for (let i = 0; i < 3; i++) fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: rnd(2.2), vy: 1.5 + Math.random() * 3, vz: rnd(2.2), life: 0.25 + 0.25 * Math.random(), size: [0.06, 0.03], colour: i ? GOLD : PALE, grav: -8 });
      if (Math.random() < 0.6) motes(p, 1, 0.2, 1);
      fx.spawn({ kind: 6, x: p.x, y: p.y + 0.1, z: p.z, life: 0.09, size: [1, 1.6], colour: [1, 0.8, 0.4], alpha: 0.35 });
      view.eye.copy(caster).addScaledVector(toC, 3.6).add(V(0, 2.7, 0)).addScaledVector(sideC, 1.3);
      view.target.copy(caster).lerp(spawn, 0.75).setY(spawn.y + 0.8);
      return;
    }
    if (!cine.door) {
      cine.door = gates.open(V(door.x, door.y + 1.75, door.z), toC, 2.3); cine.door.rate = 2.2;
      manifest(door); me.alive = false; veil = veilWant = 1; body.own.uGone.value = 1;
      say('gate', { p: door.clone(), big: 1.4 }); ring(door, 0.4, 5, 0.5); shake = Math.max(shake, 0.3);
    }
    // him: out of the seal, his arms folded, a few slow paces; he stops; his treasury opens behind him; his hand rises;
    // the word; it falls, and they are thrown
    stance(dt);
    snap = 5;
    const wk = ease((t - BEAT.out) / (BEAT.walk - BEAT.out)), walking = t > BEAT.out && t < BEAT.walk;
    veilWant = t < BEAT.out - 0.25 ? 1 : 0;
    me.pos.copy(door).lerp(spawn, wk); me.pos.y = ground(me.pos.x, me.pos.z);
    vel.copy(toC).multiplyScalar(walking ? 1.9 * Math.sin(Math.PI * clamp((t - BEAT.out) / (BEAT.walk - BEAT.out), 0.08, 0.92)) + 0.4 : 0);
    if (t > BEAT.walk + 0.3 && !cine.shut) { cine.shut = true; gates.shut(cine.door, 2); }
    if (t >= BEAT.array && !cine.array) {
      cine.array = true; cine.n = 9;
      for (let i = 0; i < cine.n; i++) {
        const from = arcSpot(i, cine.n, 3.6), an = (i / cine.n) * TAU + 0.3, to = V(caster.x + Math.sin(an) * 3.3, 0, caster.z + Math.cos(an) * 3.3); to.y = ground(to.x, to.z);
        launch({ from, d: V().copy(to).sub(from), delay: i * 0.11, fireAt: BEAT.loose - BEAT.array - i * 0.11 + i * 0.035, kind: i % 5, harmless: true, stay: 3.2 });
      }
    }
    glowWant = t > BEAT.hand - 0.4 ? 1 : 0.35;
    if (t > BEAT.hand - 0.7 && t < BEAT.loose) { const k = smooth(t, BEAT.hand - 0.7, BEAT.hand); W.armR = { at: [lerp(0.13, -0.34, k), lerp(1.34, 1.78, k), lerp(0.2, 0.3, k)], bend: [-1, -0.5, -0.3] }; handAsk.R = { kind: 'palm', dir: [0.15, 0.8, 0.55] }; W.head = [lerp(-6, -12, k), 0, 0]; W.armL = { at: [0.34, 1.02, 0.0], bend: [0.4, -0.3, -1] }; }
    if (t >= BEAT.word - 0.3 && !cine.word) { cine.word = true; hud?.words(['Kneel.'], 0, ['boom']); say('pin', { p: mid() }); }
    if (t >= BEAT.word && t < BEAT.loose + 0.4) hud?.words(['Kneel.'], 1, ['boom']);
    if (t >= BEAT.loose && t < BEAT.pose + 0.5) { loosed(); W.armL = { at: [0.34, 1.02, 0.0], bend: [0.4, -0.3, -1] }; W.head = [4, 0, 0]; }
    if (t >= BEAT.loose && !cine.loose) { cine.loose = true; say('bang', { p: mid() }); body.gust(toC.clone().multiplyScalar(-6)); hud?.quiet(); later(0.22, () => { white = Math.max(white, 0.35); shake = Math.max(shake, 0.9); ring(V(caster.x, ground(caster.x, caster.z), caster.z), 0.5, 7, 0.5); }); }
    if (t >= BEAT.pose + 0.6) { hud?.show(true); hud?.life(1); }
    feetFrame(dt);
    dress(dt);
    // the eye: on the seal as it opens; before him and low as he walks out; behind his shoulder as his treasury opens
    // on whoever called him; back on him as he stands
    const eyeAt = (base, back, across, up) => { view.eye.copy(base).addScaledVector(toC, back).addScaledVector(sideC, across); view.eye.y = Math.max(base.y, ground(view.eye.x, view.eye.z)) + up; };
    if (t < BEAT.out + 0.3) { eyeAt(door, 7.5, 1.8, 1.3); view.target.copy(door).setY(door.y + 1.6); cineFov += (-10 - cineFov) * Math.min(1, dt * 3); }
    else if (t < BEAT.array) { const k = ease((t - BEAT.out - 0.3) / (BEAT.array - BEAT.out - 0.3)); eyeAt(me.pos, lerp(5.2, 3.6, k), lerp(1.4, 0.7, k), lerp(0.9, 1.5, k)); view.target.copy(me.pos).setY(me.pos.y + TALL * 0.72); cineFov += (-14 - cineFov) * Math.min(1, dt * 3); }
    else if (t < BEAT.loose - 0.25) { const k = ease((t - BEAT.array) / (BEAT.loose - 0.25 - BEAT.array)); eyeAt(spawn, lerp(7.2, 6.2, k), lerp(3.6, 2.6, k), 1.0); view.target.copy(spawn).setY(spawn.y + lerp(2.6, 3.0, k)); cineFov += (6 - cineFov) * Math.min(1, dt * 3); }
    else if (t < BEAT.loose + 0.9) { eyeAt(caster, 6.2, 3.4, 2.7); view.target.copy(caster).lerp(spawn, 0.3).setY(caster.y + 1.5); cineFov += (4 - cineFov) * Math.min(1, dt * 6); }
    else { const k = smooth(t, BEAT.loose + 0.9, BEAT.free); eyeAt(spawn, lerp(4.4, 5, k), 0.3, TALL * 0.55); view.target.copy(spawn).setY(spawn.y + TALL * 0.62); cineFov += (-16 - cineFov) * Math.min(1, dt * 3); }
    if (t >= BEAT.free) {
      phase = 'fight'; lockK = false; viewWant = 0; cineFov = 0; me.alive = true; entities.add(me); idleFor = 0.6;
      hud?.show(true); hud?.life(1);
      say('fight', { p: me.pos.clone() });
    }
  }
  /** Brought down: he stands; gold runs through him; and he goes to dust of gold. */
  function fall() {
    if (phase !== 'fight') return;
    phase = 'fall'; t = 0; act = null; hover = 0; viewWant = 0; cineFov = 0; veilWant = 0; darkWant = 0; me.alive = false; entities.remove(me); life = 0;
    hud?.life(0); say('fall', { p: me.pos.clone() });
    chains.clear(); partClear();
  }
  function fallFrame(dt) {
    t += dt;
    stance(dt);
    const k = smooth(t, 0, 1.2);
    W.armL = { at: [0.36, 1.0, 0.02], bend: [0.4, -0.3, -1] }; W.armR = { at: [-0.36, 1.0, 0.02], bend: [-0.4, -0.3, -1] }; W.chest = [-8 * k, 0, 0]; W.head = [-22 * k, 0, 0]; bladeW = [-0.1, -1, 0.1];
    body.own.uFuse.value = k; glowWant = 1.6;
    if (t > 0.6 && Math.random() < dt * 14) motes(bodyAt(rnd(0.4), 0.3 + Math.random() * 1.8, rnd(0.3)), 1, 0.1, 2);
    physics(dt); feetFrame(dt); dress(dt);
    if (t > 2.8 && !endFor) { endFor = 1; const p = mid(V()); sparks(p, 40, 9, 5); motes(p, 30, 1.1, 3); ring(me.pos, 0.5, 9, 0.6); white = Math.max(white, 0.3); gone = 0.01; hud?.show(false); hud?.end(true); say('gone', { p }); }
    if (gone > 0) { gone = Math.min(1, gone + dt * 1.6); body.own.uGone.value = gone; if (body.bident) body.bident.mesh.visible = gone < 0.5; if (Math.random() < dt * 30 && gone < 0.9) motes(bodyAt(rnd(0.4), Math.random() * 2.1, rnd(0.3)), 1, 0.1, 2.5); }
    if (t > 7.2) { hud?.end(false); api.clear(); }
  }
  /** He has felled whoever called him: he turns from them, and goes back through a seal. */
  function depart() {
    if (phase !== 'fight') return;
    phase = 'depart'; t = 0; act = null; hover = 0; viewWant = 0; cineFov = 0; darkWant = 0; me.alive = false; entities.remove(me); body.root.visible = true;
    say('depart', { p: me.pos.clone() });
    chains.clear(); partClear(); cine.away = null;
  }
  function departFrame(dt) {
    t += dt;
    stance(dt); glowWant = 0.35;
    if (t < 0.9) yaw += dt * 3.2;
    if (t > 0.8 && !cine.away) { fwdOf(yaw, fwd); cine.away = gates.open(bodyAt(0, 1.3, 1.6), fwd.clone().negate(), 1.6); say('gate', { p: me.pos.clone(), big: 0.8 }); }
    if (t > 1.1) { fwdOf(yaw, fwd); vel.x = fwd.x * 2.2; vel.z = fwd.z * 2.2; if (t > 1.5) veilWant = 1; }
    physics(dt); feetFrame(dt); dress(dt);
    if (t > 2.1) { gates.shut(cine.away); hud?.show(false); }
    if (t > 2.7) api.clear();
  }

  // ===================================================================================== each frame
  const api = {
    entity: me,
    get phase() { return phase; },
    get ready() { return Boolean(body); }, whenReady: ready,
    get busy() { return phase !== 'idle'; },
    get label() { return 'Gilgamesh'; }, get tip() { return ''; },
    toggle() { return false; },
    get life() { return life / lifeMax; },
    get charge() { return phase === 'ritual' ? clamp(held / COMMIT, 0, 1) : 0; },
    get locked() { return lockK; },
    /** Whether whoever plays is in his chains: kept where they stand, and on the ground. */
    get chained() { return chains.bound > 0 && foe === you; },
    get pace() { return 1; }, get fov() { return fovShown; },
    get shake() { return foe === you ? shake : shake * 0.6 * Math.max(0, 1 - camera.position.distanceTo(me.pos) / 32); }, get white() { return white; },
    /** How dim the day is by what he does (his sky full of seals; the Parting), 0 to 1. */
    get dark() { return dark; },
    get at() { return me.pos; },
    view,
    get debug() { return { foe: foe === you ? 'you' : foe.name, phase, act: act ? `${act.kind} ${act.t.toFixed(2)}` : '-', life: Math.round(life), y: +me.pos.y.toFixed(2), grounded, two: phase2, stage: act?.stage ?? '', shots: shots.length, gates: gates.list.filter((g) => g.on).length, bound: +chains.bound.toFixed(1), veil: +veil.toFixed(2) }; },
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
    shrine(C, R) { shrineAt = C; shrineR = R; shrineFor = 0.15; },
    harm(kind, amount, at = null, dir = null, push = 0, lift = 0) { takes({ kind, amount, at, dir, push, lift }); },
    marks() { return me.alive && body && veil < 0.6 ? [body.at('Hips', V()), body.at('Chest', V()), body.at('Head', V())] : []; },
    /** (for trying it: what he does next) */
    force(kind, o = {}) { if (phase === 'fight') { if (kind === 'parting') begin('parting', { lanes: 1, stage: 'rise', ...o }); else if (kind === 'second') { life = LIFE * 0.5; takes({ kind: 'slash', amount: 1 }); } else begin(kind, o); } },
    set still(v) { still = Boolean(v); },
    /** (for trying it: straight to the fight, there) */
    skip(at, faceTo) { if (!body) return; spawn.copy(at); caster.copy(faceTo); manifest(); phase = 'fight'; me.alive = true; entities.add(me); hud?.show(true); hud?.life(1); },
    clear() {
      me.alive = false; entities.remove(me);
      phase = 'idle'; t = 0; act = null; hover = 0; lockK = false; viewWant = 0; viewT = 0; fovShown = 0; view.k = 0; cineFov = 0; endFor = 0; gone = 0; white = 0; dark = darkWant = 0;
      queue.length = 0; veil = veilWant = 0; me.solid = true; shocks.length = 0;
      shotsClear(); gates.clear(); chains.clear(); partClear();
      for (const k of marks) { k.on = false; k.m.visible = false; }
      for (const k of waves) { k.on = false; k.m.visible = false; }
      for (const r of rings) { r.on = false; r.m.visible = false; }
      if (body) { body.root.visible = false; body.own.uGone.value = 0; body.own.uFuse.value = 0; if (body.bident) body.bident.mesh.visible = false; }
      phase2 = false; lifeMax = LIFE; bladeShow = 0; foe = you; foeFor = 9; struckBy = null;
      hud?.two(false); hud?.name(HP_NAME); hud?.show(false); hud?.quiet(); hud?.end(false);
      for (const k in cine) delete cine[k];
      cool = 0.6;
    },
    update(dt, realDt) {
      clock.value += dt; clockT += dt;
      cool = Math.max(0, cool - realDt);
      shake = Math.max(0, shake - realDt * 2.2); white = Math.max(0, white - realDt * 2.5); hitK = Math.max(0, hitK - dt * 5); guard = Math.max(0, guard - dt);
      dark += (darkWant - dark) * Math.min(1, realDt * (darkWant > dark ? 1.6 : 2.4));
      viewT = clamp(viewT + (viewWant > viewT ? realDt / 0.8 : -realDt / 0.95), 0, 1); view.k = viewT * viewT * (3 - 2 * viewT);
      fovShown += (cineFov - fovShown) * Math.min(1, realDt * 5);
      queueFrame(dt); streaks.begin(); shotsFrame(dt); chains.frame(dt); streaks.end(); gates.frame(dt); marksFrame(dt); ringsFrame(dt); wavesFrame(dt); shocksFrame(dt); partFrame(dt);
      if (!body) return;
      body.own.uHit.value = hitK;
      if (phase === 'ritual') { viewWant = 0; return; }
      if (phase === 'summon') { summonFrame(dt); return; }
      if (phase === 'fall') { fallFrame(dt); return; }
      if (phase === 'depart') { departFrame(dt); return; }
      if (phase !== 'fight') return;
      t += dt;
      body.own.uAnger.value = phase2 ? 0.25 + 0.25 * smooth(1 - life / lifeMax, 0.4, 0.9) : 0;
      hud?.life(clamp(life / lifeMax, 0, 1));
      if (you.felled) { depart(); return; }
      chooseFoe(dt);
      shrineFrame(dt);
      for (const k in coolOf) coolOf[k] -= dt;
      glowWant = phase2 ? 0.7 : 0.35;
      stance(dt);
      const T = tPos(), d = flatTo(foe);
      if (!act && still) { yaw += wrap(Math.atan2(T.x - me.pos.x, T.z - me.pos.z) - yaw) * Math.min(1, dt * 6); }
      else if (!act) {
        idleFor -= dt;
        // (between one thing and the next: he turns to them; from far off he comes nearer, at his own pace; with his blade, he comes for them)
        yaw += wrap(Math.atan2(T.x - me.pos.x, T.z - me.pos.z) - yaw) * Math.min(1, dt * 5);
        if (phase2 ? d > 4.5 : d > 21) walkToward(T, phase2 ? STRIDE : WALK, dt);
        if (idleFor <= 0 && grounded) { idleFor = (0.5 + 0.5 * Math.random()) * (0.5 + 0.5 * life / lifeMax); choose(); }
      }
      if (act?.kind !== 'gatestep') veilWant = 0;
      me.solid = veil < 0.6;
      if (act) actFrame(dt);
      if (act?.kind !== 'parting' && act?.kind !== 'storm' && darkWant > 0) darkWant = 0;
      physics(dt);
      feetFrame(dt);
      dress(dt);
    },
  };
  return api;
}
