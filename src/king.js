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
// He stands with his arms folded and does not unfold them, and his treasury does it for him, without a pause: seals
// open behind him and throw what is in them, one after another; or over them, and it rains; or all round them; or to
// either side of them, two rows thrown across; or under them, and it comes up out of the ground. A great lance out of
// a great seal. And between all of these, and through them, a seal somewhere and what is in it thrown; and, again and
// again, his chains: out of six seals about them, that hold whoever they close on where they stand, and then he comes
// for them. His hand on their collar: lifted at his arm's length, and thrown through a seal, to come out of another
// where his treasury has been made ready for them. Come too close and the back of his hand sends them off, or his heel
// on the ground does. He goes through a seal and is somewhere else.
//
// He has eight arms, and they are seen one pair after another as he is hurt, out of his back: and each pair does its
// own work whatever the rest of him is doing, so that everything of his goes faster for each. The first pair: a bow,
// drawn and loosed three at a time, and his sickle-sword, with which he comes to them: three strokes, each throwing a
// crescent of gold on ahead of it; six, coming on; a bound across the ground and one up through them; a stroke from
// overhead that runs out along the ground; a turn that throws them all round. The second pair, when he is brought to
// half and what he can take is made more: a spear, thrown or put into them, and a shield, on which what comes at him
// from before him is taken now and again. The third: a tablet, lifted and read, and each reading a decree; and a mace,
// brought down on the ground when they are near.
//
// Twice he raises his kingdom about them: Uruk, its wall of golden brick and lapis all round, its roofs and stepped
// towers beyond it under a sky of gold, his sun at its crown. In it every seal is his: along the wall, in the sky,
// without a pause; none leave it; and at its end every seal on its wall is thrown at once. And brought low, he goes
// up, and the sky is full of seals; and he lifts his blade over his head, a pillar of light stands on it up into the
// sky, the day goes dim, a lane of light is drawn along the ground to them: and he brings it down, and heaven and
// earth are parted along it. What is done to him while he holds it up may break it.
//
// He does not stand on the ground: he hangs over it, a man's height up and more, his arms folded, his feet under him,
// and goes where he goes without a step; he comes down to their height when his blade is for them, and to the ground
// only to set his heel on it. And what he does is done to the place as much as to whoever is in it. Where a great
// seal throws, where he steps through one, where they are thrown through one, a ring of bent space goes out, and
// from the pillar on his blade as he holds it up. Where his blade goes through the air it leaves a slit, and in it the
// night with stars in it that is in his seals. When his kingdom breaks, and along the lane where heaven is parted
// from earth, the place breaks like glass and is whole again; and at the greatest of it the day is turned about, dark
// for light, an instant. As he holds the Parting up the instant is held, in lapis and gold, again and again, each
// sooner than the last.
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
import { AIR } from './air.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
const wrap = (a) => a - Math.round(a / TAU) * TAU;
const rnd = (s = 1) => (Math.random() - 0.5) * 2 * s;
const UP = V(0, 1, 0);

/** He is made in metres (2.27 to the sun on his crown); how high his ankle is; how much he can take; how far ahead he comes. */
const S = 1.0, TALL = 2.27, ANKLE = 0.105, LIFE = 12600, AHEAD = 15;
/** With his own blade in his hand, what he can take is so many times what it was. */
const SECOND = 2.5;
const WORDS = ['Every treasure under heaven…', '…has one keeper.', 'Gilgamesh'];
const SAID = [0.35, 1.2, 2.0], COMMIT = 2.4;
/** His coming, after the last word (s): the seal opens; he is out of it; he has walked and stops; his treasury opens behind him; his hand is up; the word; it falls; he stands so; the eye is let go. */
const BEAT = { gate: 1.0, out: 1.7, walk: 4.1, array: 4.3, hand: 5.5, word: 6.3, loose: 7.1, pose: 7.9, free: 9.5 };
const GRAV = 26, WALK = 3, STRIDE = 9;
const HP_NAME = 'Gilgamesh · King of Uruk', HP_NAME2 = 'Gilgamesh · Two Parts God';
const GOLD = [1.9, 1.4, 0.5], PALE = [1.9, 1.75, 1.25], DUST = [0.42, 0.37, 0.3];
/** The instant held, in his colours (page.js `pyre`): lapis, gold, pale gold. */
const FRAME_PAL = [[0.05, 0.09, 0.44], [1.0, 0.66, 0.14], [1.0, 0.9, 0.52]];
/** How high over the ground he hangs: as he is first, with his second life, and when his blade is for them (m). */
const FLOAT_HIGH = 2.6, FLOAT_HIGH2 = 3.6, FLOAT_LOW = 0.5;
/** How long each thing he does takes (s; 99: until it is done), and how long before he does it again. */
const DUR = { volley: 1.5, rain: 1.35, encircle: 1.45, cross: 1.4, lance: 1.75, uprise: 0.9, gatestep: 0.72, backhand: 0.7, stomp: 1.05, chains: 1.1, seize: 99, realm: 3.2, sprout: 1.3, ascend: 3.2, slash3: 1.5, flurry: 1.75, lunge: 0.75, cleave: 1.15, whirl: 1.15, storm: 8.2, parting: 99, flinch: 0.4, reel: 1.6 };
const COOL = { volley: 1.2, rain: 3, encircle: 3.5, cross: 3, lance: 4, uprise: 3, gatestep: 3, backhand: 1.2, stomp: 3.5, chains: 6.5, seize: 8, slash3: 1.2, flurry: 3, lunge: 1.6, cleave: 2.4, whirl: 3, rush: 1.8 };
/** What the arms he has make faster. */
const HASTED = ['volley', 'rain', 'encircle', 'cross', 'lance', 'uprise', 'backhand', 'stomp', 'chains', 'slash3', 'flurry', 'lunge', 'cleave', 'whirl', 'flinch'];
/** The Parting: how long he holds it up (s), how long before it falls that its lane no longer follows them, how wide and long the lane (m), and how much done to him as he holds it up breaks it. */
const PART = { rise: 0.9, hold: 3.1, set: 0.7, wide: 9, long: 150, breaks: 1100 };

let sharedHud = null;

// ===================================================================================== his seals
// Each is a round mouth in the air: a ring of wedge-writing turning about a night with stars in it, a flower of eight
// petals faint at its heart. It opens from a point, and when something comes through it a wave of light runs out to
// its rim, and a ring of it is thrown off beyond; as what is in it makes ready, light gathers at its heart and rays stand
// out of it. One mesh draws them all.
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
      attribute vec4 aP; attribute vec4 aN; attribute vec4 aS; varying vec2 vUv; varying float vOpen; varying float vSeed; varying float vFlash; varying float vCharge;
      void main() {
        vec3 n = normalize(aN.xyz), up = abs(n.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
        vec3 u = normalize(cross(up, n)), v = cross(n, u);
        // (drawn well out past its rim: its light, its rays, and the ring thrown off it when something goes through)
        vUv = position.xy * 2.5; vOpen = aN.w; vSeed = aS.x; vFlash = aS.y; vCharge = aS.z;
        gl_Position = projectionMatrix * viewMatrix * vec4(aP.xyz + (u * vUv.x + v * vUv.y) * aP.w, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT; varying vec2 vUv; varying float vOpen; varying float vSeed; varying float vFlash; varying float vCharge;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        float R = vOpen, r = length(vUv);
        if (R < 0.01) discard;
        float q = r / R, a = atan(vUv.y, vUv.x), turn = vSeed > 0.5 ? 1.0 : -1.0;
        vec3 gold = vec3(1.9, 1.38, 0.48), hot = vec3(2.4, 2.05, 1.3);
        if (q >= 1.0) {
          // ---- outside its rim: its light; rays out of it, more the nearer it is to throwing; the ring thrown off it ----
          float halo = exp(-(q - 1.0) * 6.0) * (0.5 + 0.5 * vCharge);
          float rays = pow(abs(sin(a * 7.0 + vSeed * 20.0 + uT * 0.5 * turn)), 18.0) * exp(-(q - 1.0) * (3.2 - 1.6 * vCharge)) * (0.2 + 0.9 * vCharge + vFlash);
          float rays2 = pow(abs(sin(a * 3.0 - vSeed * 9.0 - uT * 0.23 * turn)), 40.0) * exp(-(q - 1.0) * 1.7) * (0.12 + 0.6 * vCharge + 0.8 * vFlash);
          float ringQ = 1.0 + (1.0 - vFlash) * 1.35, wave = smoothstep(0.1, 0.0, abs(q - ringQ)) * vFlash * 1.8;
          // (as it opens: a ring of light out from it, once)
          float born = (1.0 - smoothstep(0.55, 1.0, R)) * smoothstep(0.16, 0.0, abs(q - (1.0 + (1.0 - R) * 1.6)));
          float I = halo + rays * 0.75 + rays2 * 0.6 + wave + born;
          if (I < 0.012) discard;
          gl_FragColor = vec4(mix(gold, hot, clamp(wave + vFlash * 0.5 + vCharge * 0.35, 0.0, 1.0)) * min(I, 2.2), clamp(I, 0.0, 1.0) * 0.92);
          return;
        }
        // ---- the night in it: lapis, deeper at its heart; stars drawn slowly in toward it ----
        vec3 c = mix(vec3(0.008, 0.016, 0.075), vec3(0.03, 0.085, 0.36), q * q);
        vec2 sp = vec2(a * 2.546 + vSeed * 9.0 + uT * 0.12 * turn, q * 7.0 + uT * 0.35), cell = floor(sp), f = fract(sp) - 0.5;
        float h = hash(cell + vSeed * 17.0);
        c += vec3(1.7, 1.5, 1.0) * step(0.8, h) * smoothstep(0.14, 0.0, length(f + vec2(h - 0.9, fract(h * 7.0) - 0.5) * 0.5)) * (0.5 + 0.5 * sin(uT * 5.0 + h * 40.0)) * (1.0 - smoothstep(0.6, 0.72, q));
        // (the flower at its heart, brighter as it makes ready)
        float pet = abs(cos(a * 4.0 + vSeed * 6.28 - uT * 0.3 * turn));
        float ros = smoothstep(0.035, 0.0, abs(q - (0.2 + 0.3 * pet))) * 0.55 + smoothstep(0.03, 0.0, abs(q - 0.12)) * 0.5;
        // (the writing round it: wedges, each a head and a tail, some turned in and some out; and a second ring of it, within, turning the other way)
        float ang = a / 6.2832 + uT * 0.035 * turn, n = 24.0, u = fract(ang * n) - 0.5, v = (q - 0.75) / 0.15;
        float band = step(0.0, v) * step(v, 1.0), vv = mix(v, 1.0 - v, step(0.5, hash(vec2(floor(ang * n), vSeed * 31.0))));
        float wedge = band * max(step(abs(u), 0.34 * (1.0 - vv * 2.2)), step(abs(u), 0.05) * step(0.3, vv));
        float ang2 = a / 6.2832 - uT * 0.07 * turn, u2 = fract(ang2 * 14.0) - 0.5, v2 = (q - 0.56) / 0.1;
        float wedge2 = step(0.0, v2) * step(v2, 1.0) * step(abs(u2), 0.3 * (1.0 - v2)) * 0.7;
        float rim = smoothstep(0.04, 0.0, abs(q - 1.0)) * 1.5 + 0.55 * smoothstep(0.02, 0.0, abs(q - 0.93)) + 0.55 * smoothstep(0.02, 0.0, abs(q - 0.72)) + 0.4 * smoothstep(0.014, 0.0, abs(q - 0.53));
        c = c * (1.0 - smoothstep(0.96, 1.0, q)) + gold * (rim + wedge * 0.85 + wedge2 + ros * (0.4 + 0.8 * vCharge)) * (1.0 + 0.5 * vCharge);
        // (what is in it, making ready: light at its heart, and a star of four points on it)
        float core = exp(-q * q * (16.0 - 10.0 * vCharge)) * vCharge;
        float star = (exp(-abs(vUv.x) / R * 30.0) * exp(-abs(vUv.y) / R * 4.5) + exp(-abs(vUv.y) / R * 30.0) * exp(-abs(vUv.x) / R * 4.5)) * (vCharge * 0.8 + vFlash);
        c += hot * (core * 1.5 + star * 1.2);
        // (something through it: light out from its heart to its rim)
        c += vec3(2.3, 2.0, 1.3) * vFlash * (smoothstep(0.3, 0.0, abs(q - (1.0 - vFlash))) + 0.3 * (1.0 - q));
        // (as it opens, its rim is white)
        c += vec3(1.6, 1.4, 1.0) * (1.0 - smoothstep(0.5, 1.0, R)) * smoothstep(0.7, 1.0, q);
        gl_FragColor = vec4(c, 0.95);
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
  return {
    list,
    /** A seal opens at p, facing along n, r (m) from its heart to its rim. It is kept open until it is shut. */
    open(p, n, r = 1) {
      let s = list.find((x) => !x.on);
      if (!s) { if (list.length < MAX) { s = { p: V(), n: V() }; list.push(s); } else s = list[0]; }
      s.on = true; s.p.copy(p); s.n.copy(n).normalize(); s.r = r; s.k = 0; s.want = 1; s.flash = 0; s.charge = 0; s.seed = Math.random(); s.rate = 4.5;
      return s;
    },
    shut(s, rate = 4) { if (s) { s.want = 0; s.rate = rate; } },
    clear() { for (const s of list) s.on = false; g.instanceCount = 0; },
    frame(dt) {
      let n = 0;
      for (const s of list) {
        if (!s.on) continue;
        s.k += (s.want > s.k ? 1 : -1) * Math.min(Math.abs(s.want - s.k), dt * s.rate);
        s.flash = Math.max(0, s.flash - dt * 2.6); s.charge = Math.max(0, s.charge - dt * 3);
        if (s.want <= 0 && s.k <= 0.01) { s.on = false; continue; }
        // (it opens past its size and settles)
        const o = s.k * (1 + 0.18 * Math.sin(Math.PI * clamp(s.k, 0, 1)) * (s.want > 0 ? 1 : 0));
        aP.setXYZW(n, s.p.x, s.p.y, s.p.z, s.r); aN.setXYZW(n, s.n.x, s.n.y, s.n.z, Math.min(1, o)); aS.setXYZW(n, s.seed, s.flash, s.charge, 0); n++;
      }
      g.instanceCount = n; aP.needsUpdate = aN.needsUpdate = aS.needsUpdate = true;
    },
  };
}

// ===================================================================================== light drawn out behind what flies
function createStreaks({ scene }) {
  const MAX = 420;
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

export function createKing({ air, world, ruin, fx, fire, scene, camera, walker: theirWalker, entities, player: you, heard, mahoraga = null, compile = null }) {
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
  // (hung over the ground: how high just now, and whether he is)
  let floatH = 0, floating = false;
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
  /** Whoever he is against, as one that can be held (the one who plays; or another made to be held as they are: Mahoraga's `prey`), and their feet; null if it cannot be. */
  const preyOf = () => (foe === you ? you : foe.prey ?? null);
  const walkerOf = () => (foe === you ? theirWalker : foe.prey?.walker ?? null);
  /** Mahoraga himself, untamed or theirs, if that is who an entity is (to be cut, and asked what he has learned). */
  const mhOf = (e) => (mahoraga ? [mahoraga.wild, mahoraga.ally].find((m) => m && m.entity === e) ?? null : null);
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
      if (o === me || o === you || !o.alive || o.prey?.felled || !entities.hostile(me, o)) continue;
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
  function burst(p, r, { hurt = 0, push = 0, lift = 0, power = 0.5, quiet = false, dig = false, phen = 'treasure' } = {}) {
    sparks(p, Math.round(10 + 9 * r), 9 + 5 * r, 3); motes(p, Math.round(4 + 3 * r), r * 0.5, 2);
    fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.2 + 0.04 * r, size: [r * 2.6, r * 5], colour: [1, 0.78, 0.35], alpha: 0.55 });
    if (r >= 1.8) spike(V(p.x, Math.min(p.y, ground(p.x, p.z) + 0.3), p.z), r >= 3 ? r * 4.5 : r * 2.6, r >= 3 ? r * 0.32 : r * 0.2, r >= 3 ? 0.5 : 0.3);
    const g = ground(p.x, p.z), low = p.y - g < r * 0.9;
    if (low) { dust(p, Math.round(5 + 3 * r), r); ring(tmp.set(p.x, g, p.z), 0.3, r * 1.5, 0.35); if (dig && world.digs && g > world.water) world.dig(p.x, p.z, r * 0.5, r * 0.2); }
    if (power > 0 && ruin) ruin.blast(V().copy(p), r * 0.85, power);
    if (hurt > 0 || push > 0) entities.harm({ kind: 'blow', phenomenon: phen, at: p, r: r * 1.2, amount: hurt, push, lift, from: me, falloff: true });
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
  // (what is to come is no longer drawn on the ground: it was asked for that the fight be clean of it. A mark is still
  // laid, and what it comes to still comes; it is only not shown. ?marks shows them again, to work on them)
  const SHOWN = (() => { try { return new URLSearchParams(location.search).has('marks'); } catch { return false; } })();
  const marks = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), markMat()); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; scene.add(m); return { m, on: false, t: 0, life: 1 }; });
  function mark(p, r, life) {
    const k = marks.find((x) => !x.on) ?? marks[0];
    k.on = true; k.t = 0; k.life = life; k.m.position.set(p.x, ground(p.x, p.z) + 0.14, p.z); k.m.scale.setScalar(r); k.m.visible = SHOWN;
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
    const pr = parseBident(b, air, armOwn), pool = [pr.mesh, ...Array.from({ length: i === 5 ? 6 : 28 }, () => new THREE.Mesh(pr.mesh.geometry, pr.mesh.material))];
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
  function launch({ from, d = null, aim = null, kind = Math.floor(Math.random() * 5), delay = 0, fireAt = 0.62, lock = 0.2, size = 1.25, speed = 70, hurt = 11, push = 9, lift = 3, range = 150, stay = 1.7, bare = false, gr = null, heavy = false, harmless = false, stick = null }) {
    const K = kinds[kind]; if (!K) return null;
    const mesh = K.pool.find((m) => !m.used); if (!mesh) return null;
    mesh.used = true;
    const s = { mesh, K, o: from.clone(), d: (d ?? (aim ? aim().clone().sub(from) : V(0, 0, 1))).clone().normalize(), aim, st: 'wait', t: -delay, fireAt, lock, size, speed, hurt, push, lift, range, stay, heavy, harmless, stick, bare, gr: gr ?? (heavy ? 2.1 : 0.62 * size + 0.3), p: V(), far: 0, k: 0, hits: new Set(), gate: null };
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
        if (s.bare) { s.st = 'fly'; s.t = 0; s.k = 1; s.p.copy(s.o); }
        else { s.st = 'out'; s.t = 0; s.gate = gates.open(s.o, s.d, s.gr); s.gate.rate = 7; }
        if (!s.bare && (Math.random() < 0.3 || s.heavy)) say('gate', { p: s.o.clone(), big: s.heavy ? 1 : 0.4 });
      }
      if (s.st === 'out') {
        if (s.aim && s.t < s.fireAt - s.lock) { sD.copy(s.aim()).sub(s.o); if (sD.lengthSq() > 1) { s.d.lerp(sD.normalize(), Math.min(1, dt * 9)).normalize(); s.gate.n.copy(s.d); } }
        // (out of the seal, its foot still in it: as much of it as has come)
        s.k = 0.08 + 0.57 * ease((s.t - 0.15) / Math.max(0.2, s.fireAt * 0.55));
        s.gate.charge = Math.max(s.gate.charge, clamp(s.t / Math.max(0.2, s.fireAt), 0, 1) ** 2 * (s.heavy ? 1 : 0.8));
        if (s.t > s.fireAt - 0.12) s.k -= 0.1 * smooth(s.t, s.fireAt - 0.12, s.fireAt);
        s.p.copy(s.o).addScaledVector(s.d, -K.foot * s.size * s.k);
        if (s.t >= s.fireAt) {
          s.st = 'fly'; s.t = 0; s.gate.flash = 1; const gt = s.gate; later(0.35, () => gates.shut(gt)); s.gate = null;
          say('fire', { p: s.o.clone(), big: s.heavy ? 1 : 0.4 });
          sparks(s.o, s.heavy ? 14 : 4, 6, 1);
          if (s.heavy) { flare(1.7); if (foe === you) white = Math.max(white, 0.14); ripple(s.o, 0.45); instant(s.o, 0.05, 0.8, s.d.clone(), 0.25); }
        }
      } else if (s.st === 'fly') {
        s.k = Math.min(1, s.k + dt * 9);
        sA.copy(s.p).addScaledVector(s.d, K.tip * s.size * s.k);
        s.p.addScaledVector(s.d, s.speed * dt); s.far += s.speed * dt;
        sB.copy(s.p).addScaledVector(s.d, K.tip * s.size * s.k);
        // (light drawn out behind it: a bright line of it, and a wider, fainter, longer one about that)
        streaks.add(sD.copy(s.p).addScaledVector(s.d, K.foot * s.size - (s.heavy ? 10 : 6)), sB, s.heavy ? 0.6 : 0.22 * s.size, 1.0);
        streaks.add(sD.copy(s.p).addScaledVector(s.d, K.foot * s.size - (s.heavy ? 20 : 11)), sB, (s.heavy ? 1.7 : 0.6) * s.size, 0.3);
        if (!s.harmless) {
          const hit = entities.harm({ kind: 'blow', phenomenon: 'treasure', at: sA, to: sB, r: s.heavy ? 1.3 : 0.6, amount: s.turned ? s.hurt * 18 : s.hurt, dir: sD.set(s.d.x, 0, s.d.z).normalize().clone(), push: s.push, lift: s.lift, from: s.turned ? 'player' : me, exclude: s.hits, falloff: false });
          for (const o of hit) s.hits.add(o);
          if (hit.length) { sparks(sB, 10, 10, 2); spike(sB, 3.5, 0.3, 0.22); say('clang', { p: sB.clone(), big: 0.6 }); if (s.heavy) { burst(sB, 4.5, { hurt: s.hurt * 0.6, push: 16, lift: 8, power: 0.9 }); shotEnd(s); continue; } }
        }
        const g = ground(sB.x, sB.z);
        if (sB.y <= g + 0.04 && s.d.y < 0.2) {
          // (into the ground: it stands there)
          sB.y = g; s.p.copy(sB).addScaledVector(s.d, -(K.tip * s.size - 0.38 * s.size)); s.st = 'stuck'; s.t = 0;
          if (s.heavy) burst(sB.setY(g + 0.4), 4.6, { hurt: s.harmless ? 0 : s.hurt, push: 18, lift: 9, power: 0.9, dig: true });
          else {
            sparks(sB, 7, 7, 3); dust(sB, 4, 1); ring(sB, 0.2, 1.5 * s.size, 0.3); spike(sB, 4 + 2.5 * Math.random(), 0.3 * s.size, 0.26);
            if (!s.harmless) entities.harm({ kind: 'blow', phenomenon: 'treasure', at: sB, r: 1.25, amount: s.hurt * 0.8, push: 5, lift: 3, from: s.turned ? 'player' : me, exclude: s.hits });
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
    const N = 8, PER = 44, HOLD = 3.3, BREAK = 320;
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
    let stage = 'idle', ct = 0, bound = 0, took = 0, fresh = false, used = 6, other = null, tick = 0;
    const lockP = V(), anchor = V(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), tan = V(), p = V(), sc = V(1, 1, 1), chest = V();
    // (another that they hold is let go with them, unless his hand has taken it from them: `keep`)
    const off = (keep = false) => { if (other && keep !== true && other.held) other.release(me); other = null; for (const c of each) { if (c.g) gates.shut(c.g); c.g = null; } stage = 'idle'; bound = 0; links.count = 0; };
    /** How far another has come toward learning chains (0 to 4: at 4 they are nothing to it). */
    const learned = () => mhOf(foe)?.adapt?.level?.('chain') ?? foe.adaptation?.level?.('chain') ?? 0;
    /**
     * Drawn tight on Mahoraga, they pull him apart: a cut along each chain, through the middle of him, and he is in
     * as many pieces as there are cuts. He puts himself back together, as he does; and each time it is done to him he
     * has learned more of it, so that there are fewer cuts the next time, and at the last the chains break on him.
     */
    function tear() {
      // (each time it is as much as takes him one step further toward having learned it: four times, and he has)
      const M = mhOf(foe), P = other, lvl = learned(), cuts = Math.max(1, Math.min(used, 4 - lvl)), each1 = [40, 70, 160, 440][Math.min(3, lvl)];
      other = null; if (P.held) P.release(me);
      // (one cut, and then another, a moment apart: he comes apart piece by piece)
      const at = chest.clone();
      for (let i = 0; i < cuts; i++) {
        const o = each[i % used].o.clone();
        later(i * 0.13, () => {
          if (!M?.entity?.alive) return;
          const e1 = V().copy(at).sub(o), L = e1.length(); e1.normalize();
          const n = V().crossVectors(e1, UP); if (n.lengthSq() < 0.01) n.set(1, 0, 0); n.normalize().applyAxisAngle(e1, Math.random() * Math.PI);
          if (M.sunder({ eye: o, n, e1, e2: V().crossVectors(n, e1).normalize(), theta: 0.3, reach: L + 6 }, 'chain', each1)) { sparks(at, 14, 12, 3); if (i) say('clang', { p: at.clone(), big: 0.9 }); }
        });
      }
      for (let i = 0; i < used; i++) { const c = each[i], k = Math.max(2, Math.round(c.o.distanceTo(chest) / 1.2)); for (let j = 0; j <= k; j++) sparks(p.copy(c.o).lerp(chest, j / k), 2, 5, 2); }
      sparks(chest, 36, 15, 4); motes(chest, 14, 1.2, 2); ring(V(chest.x, ground(chest.x, chest.z), chest.z), 0.5, 8, 0.4);
      shake = Math.max(shake, 0.8); say('break', { p: chest.clone() }); say('bang', { p: chest.clone() });
      lockP.copy(chest); stage = 'back'; ct = 0; bound = 0;
    }
    function shatter() {
      for (const c of each) { if (!c.g) continue; const n = Math.max(2, Math.round(c.o.distanceTo(c.e) / 0.6)); for (let i = 0; i <= n; i++) sparks(p.copy(c.o).lerp(c.e, i / n), 3, 4, 2); }
      off();
    }
    return {
      get bound() { return bound; }, get idle() { return stage === 'idle'; },
      /** Another that they hold (Mahoraga), as one that can be held; and it given over to his hand. */
      get holds() { return other; },
      handOver() { const o = other; off(true); return o; },
      /** Whether they have just been caught: said once. */
      take() { const f = fresh; fresh = false; return f; },
      /** So many seals open about them, and point. */
      cast(count = 6) {
        if (stage !== 'idle') return;
        const T = tMid(chest); stage = 'aim'; ct = 0; took = 0; fresh = false; used = Math.min(N, count);
        for (let i = 0; i < used; i++) {
          const c = each[i], a = (i / used) * TAU + Math.random() * 0.6, r = 6 + Math.random() * 2;
          c.o.set(T.x + Math.sin(a) * r, 0, T.z + Math.cos(a) * r); c.o.y = Math.max(ground(c.o.x, c.o.z), T.y - 1) + 1.2 + (i % 3) * 1.9;
          c.g = gates.open(c.o, tmp.copy(T).sub(c.o), 0.85); c.g.rate = 8; c.k = 0;
        }
        say('gate', { p: T.clone(), big: 0.8 });
      },
      /** What is done to him while they are held is done to the chains too. */
      strain(n) { if (bound > 0) { took += n; if (took > BREAK) { say('break', { p: anchor.clone() }); shatter(); } } },
      clear() { off(); },
      frame(dt) {
        if (stage === 'idle') return;
        ct += dt; tMid(chest);
        if (stage === 'aim') {
          // (each points at them: a thread of light from it; where they are a moment before they are loosed is where they go)
          if (ct < 0.42) lockP.copy(chest);
          for (let i = 0; i < used; i++) { const c = each[i]; c.g.n.copy(tmp.copy(ct < 0.42 ? chest : lockP).sub(c.o)).normalize(); streaks.add(c.o, tmp2.copy(c.o).lerp(ct < 0.42 ? chest : lockP, 0.96), 0.05, 0.35 + 0.5 * smooth(ct, 0.2, 0.55)); }
          if (ct >= 0.56) { stage = 'reach'; ct = 0; for (let i = 0; i < used; i++) each[i].g.flash = 1; say('chain', { p: lockP.clone() }); }
        } else if (stage === 'reach') {
          const k = clamp(ct / 0.11, 0, 1);
          for (let i = 0; i < used; i++) { const c = each[i]; c.e.copy(c.o).lerp(lockP, k); c.k = k; }
          if (k >= 1) {
            // (on whoever plays: kept where they stand. On another that can be held: he is taken hold of by them,
            // unless he has learned chains to their end, and then they break on him)
            const P = preyOf(), near = chest.distanceTo(lockP) < 1.7 + (foe === you ? 0 : foe.radius ?? 0), known = foe !== you && learned() >= 4;
            if (P && near && !P.felled && !P.held && !known && (foe === you ? !you.fend?.(me) : P.hold(me))) { stage = 'held'; ct = 0; bound = HOLD; fresh = foe === you; other = foe === you ? null : P; tick = 0; anchor.copy(foe.pos); sparks(chest, 16, 7, 2); spike(V(chest.x, ground(chest.x, chest.z), chest.z), 9, 0.6, 0.4); flare(1.5); shake = Math.max(shake, 0.5); say('bound', { p: chest.clone() }); }
            else { stage = 'back'; ct = 0; sparks(lockP, 8, 6, 2); if (known && near) { say('break', { p: chest.clone() }); sparks(chest, 24, 10, 3); } }
          }
        } else if (stage === 'held') {
          bound = Math.max(0, HOLD - ct);
          if ((foe === you ? you.felled || you.held : !other || other.felled || !other.held) || bound <= 0) { shatter(); return; }
          if (foe === you) {
            // (kept where they stood, and on the ground)
            const w = theirWalker, dx = w.feet.x - anchor.x, dz = w.feet.z - anchor.z, d = Math.hypot(dx, dz);
            w.vel.x *= Math.exp(-dt * 14); w.vel.z *= Math.exp(-dt * 14); w.vel.y = Math.min(w.vel.y, 0);
            if (d > 0.5) { w.feet.x = anchor.x + (dx / d) * 0.5; w.feet.z = anchor.z + (dz / d) * 0.5; }
          } else {
            // (they bite: a little, and often; it is how he comes to learn them)
            tick -= dt; if (tick <= 0) { tick = 0.45; entities.harm({ kind: 'blow', phenomenon: 'chain', at: chest, r: 1.2, amount: 5, from: me }); }
            // (Mahoraga: a breath of them drawn tight, and he is pulled apart along them)
            if (ct > 0.75 && typeof mhOf(foe)?.sunder === 'function') { tear(); return; }
          }
          for (let i = 0; i < used; i++) each[i].e.copy(chest);
        } else if (stage === 'back') {
          const k = 1 - clamp(ct / 0.25, 0, 1);
          for (let i = 0; i < used; i++) each[i].e.copy(each[i].o).lerp(lockP, k);
          if (k <= 0) { off(); return; }
        }
        // (the links: along each, one after another, every other turned a quarter; they hang a little, and shiver)
        let n = 0;
        if (stage !== 'aim') for (let j = 0; j < used; j++) {
          const c = each[j];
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
  let clashAt = -9;
  function wave(p, d, w = 5, roll = 0, { speed = 34, hurt = 14, life = 1.25 } = {}) {
    // (his blade was met this instant: nothing is thrown off it)
    if (clockT - clashAt < 0.05) return;
    const k = waves.find((x) => !x.on) ?? waves[0];
    k.on = true; k.t = 0; k.p.copy(p); k.d.copy(d).normalize(); k.w = w; k.speed = speed; k.hurt = hurt; k.life = life; k.hits.clear(); k.brk = 0;
    k.ac.crossVectors(UP, k.d); if (k.ac.lengthSq() < 1e-4) k.ac.set(1, 0, 0); k.ac.normalize().applyAxisAngle(k.d, roll);
    k.m.visible = true;
    // (where his blade went through the air to throw it, the air is slit)
    tear(p, k.ac, tmp3.crossVectors(k.d, k.ac), w * 0.44, w * 0.13, 0.85);
  }
  function wavesFrame(dt) {
    for (const k of waves) {
      if (!k.on) continue;
      k.t += dt; if (k.t >= k.life) { k.on = false; k.m.visible = false; continue; }
      k.p.addScaledVector(k.d, k.speed * dt);
      const half = k.w * 0.5 * (0.7 + 0.5 * Math.min(1, k.t * 3));
      sA.copy(k.p).addScaledVector(k.ac, -half); sB.copy(k.p).addScaledVector(k.ac, half);
      const hit = entities.harm({ kind: 'blow', phenomenon: 'sickle', at: sA, to: sB, r: 0.9, amount: k.hurt, dir: sD.set(k.d.x, 0, k.d.z).normalize().clone(), push: 13, lift: 5, from: me, exclude: k.hits, falloff: false });
      for (const o of hit) { k.hits.add(o); sparks(tmp.copy(o.pos).setY(o.pos.y + 1), 10, 9, 2); }
      k.brk -= dt;
      if (ruin && k.brk <= 0 && ruin.touches(k.p, 1.2)) { k.brk = 0.12; ruin.blast(k.p.clone(), 2, 0.6); }
      wN.crossVectors(k.ac, k.d).normalize();
      wM.makeBasis(tmp.copy(k.ac).multiplyScalar(half), tmp2.copy(k.d).multiplyScalar(half * 0.85), wN).setPosition(k.p);
      k.m.matrix.copy(wM); k.m.matrixWorldNeedsUpdate = true;
      k.m.material.uniforms.uK.value = Math.min(1, k.t * 12) * (1 - smooth(k.t, k.life * 0.6, k.life));
      streaks.add(tmp.copy(k.p).addScaledVector(k.d, -4), k.p, half * 0.4, 0.4 * k.m.material.uniforms.uK.value);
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
          float ch = fract(x * uLen / 9.0 - uT * 1.7 + y * 0.45), chev = smoothstep(0.05, 0.0, abs(ch - 0.5)) * step(y, 0.88) * 0.6;
          float a = (edge * 1.3 + chev * (0.3 + 0.5 * uK) + smoothstep(0.1, 0.0, y) * uK * 1.6 + 0.1 * (1.0 - y)) * (0.7 + 0.3 * sin(uT * (8.0 + 30.0 * uK))) * smoothstep(0.0, 0.02, x) * (1.0 - smoothstep(0.8, 1.0, x));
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
    for (const up of [0, 5, 11]) for (const o of entities.harm({ kind: 'blow', phenomenon: 'parting', at: tmp.copy(a).setY(a.y + up), to: tmp2.copy(b).setY(b.y + up), r: PART.wide * 0.5, amount: 62, dir: L.d.clone(), push: 30, lift: 15, from: me, exclude: hits, falloff: false })) hits.add(o);
    white = Math.max(white, 0.95); shake = Math.max(shake, 1.7);
    // (heaven from earth: the instant held; the day turned about; the place broken along the lane, and a slit of his night standing over it)
    instant(a, 0.16, 1, L.d.clone(), 0.5); invert(0.1); ripple(a, 1);
    shatter(V().copy(a).lerp(b, 0.35).setY(a.y + 9), 30, 1.9, L.d.clone(), UP.clone());
    tear(V().copy(a).lerp(b, 0.32).setY(a.y + 6.5), L.d, UP, PART.long * 0.3, 6, 1.8);
    say('part', { p: a.clone() });
    // (Mahoraga in its lane: cut in two along it, as a Cleave cuts him; and he puts himself back together)
    // (Mahoraga in its lane, untamed or theirs: cut in two where he stands in it)
    for (const M of mahoraga ? [mahoraga.wild, mahoraga.ally] : []) {
      const E = M?.entity; if (!E?.alive || !entities.hostile(me, E)) continue;
      const n = V(-L.d.z, 0, L.d.x), o = n.dot(tmp.copy(E.pos).sub(a));
      if (Math.abs(o) < PART.wide * 0.5 + (E.radius ?? 1)) M.sunder?.({ eye: a.clone().addScaledVector(n, o), n, e1: L.d.clone(), e2: V(0, 1, 0), theta: Math.PI / 2, reach: PART.long }, 'parting', 700);
    }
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

  // ===================================================================================== his other arms
  // Three pairs more, out of his back, one pair after another as he is hurt: each does its own work whatever the rest
  // of him is doing, so that the more of them there are, the more is done at once, and the faster.
  //   the first pair: a bow in the left (drawn, three loosed, again and again); his sickle-sword in the right;
  //   the second: a spear in the left (thrown from far, put into them from near); a shield on the right (what
  //     comes at him from before him, now and again, is taken on it);
  //   the third: the tablet in the left (lifted and read: a decree); a mace in the right (brought down on the
  //     ground when they are near: a ring out along it).
  const XA = ['A1L', 'A1R', 'A2L', 'A2R', 'A3L', 'A3R'];
  /** How each is held when nothing is asked of it (as he faces, m). */
  const XIDLE = { A1L: { at: [0.62, 1.98, 0.12], bend: [0.6, -0.4, -0.7] }, A1R: { at: [-0.6, 2.02, 0.05], bend: [-0.6, -0.4, -0.7] }, A2L: { at: [0.78, 1.42, 0.18], bend: [0.2, -0.9, -0.5] }, A2R: { at: [-0.8, 1.3, 0.2], bend: [-0.3, -0.9, -0.4] }, A3L: { at: [0.5, 1.0, 0.34], bend: [0.7, -0.3, -0.7] }, A3R: { at: [-0.56, 0.95, 0.2], bend: [-0.7, -0.3, -0.7] } };
  const XW = {}, XP = {}, XV = {};
  for (const k of XA) { XW[k] = { at: [...XIDLE[k].at], bend: [...XIDLE[k].bend] }; XP[k] = { at: [...XIDLE[k].at], bend: [...XIDLE[k].bend] }; XV[k] = { at: [0, 0, 0], bend: [0, 0, 0] }; }
  /** How many pairs he has out; how far each has grown; how fast his other arms are sprung to where they are wanted. */
  let arms = 0, xsnap = 10;
  const armK = [0, 0, 0];
  /** How much faster everything of his goes, for the arms he has. */
  const haste = () => 1 + 0.17 * arms;
  const grip = { bow: null, shield: null, tablet: null, spear: null, mace: null };
  for (const k of ['bow', 'shield', 'tablet']) fetch(`./models/king-${k}.bin`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { if (!b) return; const pr = parseBident(b, air, armOwn); scene.add(pr.mesh); grip[k] = pr.mesh; }).catch(() => {});
  const ch = { bow: 1.5, bowN: 0, spear: 2.4, spearDone: false, spearGone: 0, tab: 3, mace: 2, maceDone: false, shield: 0, shieldK: 0 };
  /** So many pairs out, from now: gold thrown off him as they come. */
  function sproutTo(n) {
    if (n <= arms) return;
    arms = Math.min(3, n);
    const p = mid(V()); burst(p, 2.6, { push: 16, lift: 5, hurt: 4, power: 0.3 }); ring(me.pos, 0.5, 11, 0.5); spike(me.pos, 34, 2.2, 0.9); flare(2.3); shake = Math.max(shake, 0.6); white = Math.max(white, 0.25); body.gust(V(0, 7, 0)); say('draw', { p });
  }
  const xT = V(), xTo = V(), xRight = V(), xM = new THREE.Matrix4();
  /** An arrow off his bow, a spear out of his hand: thrown at once, with no seal. */
  function loose(from, to, o = {}) { launch({ from, d: V().copy(to).sub(from), kind: 1, size: 0.75, speed: 110, hurt: 9, push: 6, lift: 2, fireAt: 0, bare: true, stay: 1.2, ...o }); }
  function armsFrame(dt, idle = false) {
    for (let i = 0; i < 3; i++) armK[i] += ((i < arms ? 1 : 0) - armK[i]) * Math.min(1, dt * 7);
    if (idle || !arms || !me.alive || (act && ['ascend', 'sprout', 'parting', 'realm', 'seize', 'gatestep', 'reel', 'storm', 'flinch'].includes(act.kind))) return;
    const h = haste(), T = tMid(xT), d = flatTo(foe);
    fwdOf(yaw, fwd); leftOf(yaw, side);
    const to = xTo.set(T.x - me.pos.x, 0, T.z - me.pos.z).normalize(), lx = to.dot(side), lz = to.dot(fwd);
    // ---- his bow: held out toward them, drawn; and three loosed, one after another ----
    ch.bow -= dt * h;
    if (ch.bow <= 0.5) {
      XW.A1L = { at: [0.2 + lx * 0.55, 1.85, 0.1 + lz * 0.55], bend: [0.8, -0.5, -0.3] }; xsnap = 16;
      const n = ch.bow > 0 ? 0 : 1 + Math.floor(-ch.bow / 0.17);
      while (ch.bowN < Math.min(3, n)) { ch.bowN++; const from = body.at('A1LHand', V()); loose(from, lead(from, 110, 0.95, V())); sparks(from, 4, 5, 1); say('fire', { p: from, big: 0.25 }); }
      if (ch.bow <= -0.6) { ch.bow = 1.8 + Math.random() * 1.2; ch.bowN = 0; }
    }
    if (arms < 2) return;
    // ---- his spear: drawn back; thrown, from far; put into them, from near ----
    ch.spearGone = Math.max(0, ch.spearGone - dt);
    ch.spear -= dt * h;
    if (ch.spear <= 0.36) {
      const go = ch.spear <= 0;
      XW.A2L = go ? { at: [0.25 + lx * 0.7, 1.6, 0.2 + lz * 0.7], bend: [0.6, -0.7, 0] } : { at: [0.72 - lx * 0.3, 1.8, -0.1 - lz * 0.4], bend: [0.6, -0.7, -0.3] }; xsnap = 22;
      if (go && !ch.spearDone) {
        ch.spearDone = true;
        const from = body.at('A2LHand', V());
        if (d > 5.5) { loose(from, lead(from, 96, 0.9, V()), { size: 1.3, speed: 96, hurt: 15, push: 12, lift: 4, stay: 2 }); ch.spearGone = 0.7; say('fire', { p: from, big: 0.6 }); }
        else {
          const end = V().copy(from).addScaledVector(tmp3.set(T.x - from.x, T.y - from.y, T.z - from.z).normalize(), 4.8);
          const hit = entities.harm({ kind: 'blow', phenomenon: 'treasure', at: from, to: end, r: 0.8, amount: 12, dir: to.clone(), push: 13, lift: 3, from: me, falloff: false });
          streaks.add(from, end, 0.3, 0.9); if (hit.length) sparks(end, 8, 8, 2); say('swing', { p: from, big: 0.5 });
        }
      }
      if (ch.spear <= -0.3) { ch.spear = 2.4 + Math.random() * 1.6; ch.spearDone = false; }
    }
    // ---- his shield: it has just taken something: thrown out before him ----
    ch.shield = Math.max(0, ch.shield - dt); ch.shieldK = Math.max(0, ch.shieldK - dt * 3);
    if (ch.shieldK > 0) { XW.A2R = { at: [-0.3 + lx * 0.3, 1.45, 0.4 + lz * 0.45], bend: [-0.3, -0.9, -0.2] }; xsnap = 24; }
    if (arms < 3) return;
    // ---- the tablet: lifted, and read: a decree ----
    ch.tab -= dt * h;
    if (ch.tab <= 0.55) { XW.A3L = { at: [0.34, 1.62, 0.5], bend: [0.8, -0.5, 0] }; xsnap = 12; }
    if (ch.tab <= 0) {
      ch.tab = 3.4 + Math.random() * 1.4; say('word', { n: 0 });
      const r = Math.random();
      if (r < 0.3) upriseRun(5, 0.14); else if (r < 0.55) rowsAt(tPos().clone(), V(Math.sin(yaw), 0, Math.cos(yaw)), 0.7); else if (r < 0.8) ringOf(tPos().clone(), 8, 9, 0.75, 0.05); else if (chains.idle && foe === you) chains.cast(8); else upriseRun(5, 0.14);
      motes(body.at('A3LHand', V()), 8, 0.2, 1.5);
    }
    // ---- his mace: raised, and brought down on the ground when they are near: a ring out along it ----
    ch.mace -= dt * h;
    if (d < 8 && (grounded || floatH < 1.2) && ch.mace <= 0.4) {
      XW.A3R = ch.mace <= 0 ? { at: [-0.4, 0.5, 0.75], bend: [-0.7, -0.3, -0.5] } : { at: [-0.6, 2.0, 0.2], bend: [-0.7, -0.3, -0.5] }; xsnap = 24;
      if (ch.mace <= -0.12 && !ch.maceDone) { ch.maceDone = true; const p = bodyAt(-0.4, 0, 1.0, V()); p.y = ground(p.x, p.z); shock(p, 13, 18, 13); dust(p, 8, 2.2); sparks(p, 14, 9, 5); shake = Math.max(shake, 0.5); say('boom', { p: p.clone(), big: 0.8 }); if (ruin) ruin.blast(p.clone().setY(p.y + 0.5), 2.6, 0.5); }
      if (ch.mace <= -0.4) { ch.mace = 2.4 + Math.random(); ch.maceDone = false; }
    } else if (ch.mace <= 0) ch.mace = 0.3;
  }
  /** What his other hands hold, put in them: each where its hand is, turned as it is held. */
  function props() {
    const T = tMid(xT);
    xTo.set(T.x - me.pos.x, 0, T.z - me.pos.z); if (xTo.lengthSq() < 0.01) fwdOf(yaw, xTo); xTo.normalize(); xRight.crossVectors(UP, xTo).normalize();
    const put = (m, key, k, turn) => {
      if (!m) return;
      m.visible = k > 0.5 && veil < 0.6 && gone < 0.5; if (!m.visible) return;
      body.at(key + 'Hand', m.position); body.at(key + 'Fore', dMid); dDir.copy(m.position).sub(dMid).normalize(); m.position.addScaledVector(dDir, 0.07);
      m.scale.setScalar(S * smooth(k, 0.5, 1)); turn(m);
    };
    // (the bow: upright, its back to them; held by its grip, which is forward of its ends)
    put(grip.bow, 'A1L', armK[0], (m) => { m.quaternion.setFromRotationMatrix(xM.makeBasis(xRight, UP, xTo)); m.position.addScaledVector(xTo, -0.2 * S); });
    // (the shield: its face to them)
    put(grip.shield, 'A2R', armK[1], (m) => { m.quaternion.setFromRotationMatrix(xM.makeBasis(xRight, UP, xTo)); m.position.addScaledVector(xTo, 0.06); m.scale.multiplyScalar(0.66 * (1 + 0.3 * ch.shieldK)); });
    // (the spear: along the way to them, a little up; another in his hand a moment after one is thrown)
    if (!grip.spear && kinds[1]) { grip.spear = new THREE.Mesh(kinds[1].pool[0].geometry, kinds[1].pool[0].material); grip.spear.frustumCulled = false; grip.spear.castShadow = true; scene.add(grip.spear); }
    put(grip.spear, 'A2L', armK[1] * (1 - ch.spearGone / 0.7), (m) => { m.quaternion.setFromUnitVectors(UP, tmp3.copy(xTo).setY(0.12).normalize()); });
    // (the tablet: its writing up and toward them)
    put(grip.tablet, 'A3L', armK[2], (m) => { const z = tmp3.copy(xTo).multiplyScalar(0.6).setY(0.75).normalize(), y = dMid.copy(UP).addScaledVector(z, -z.y).normalize(); m.quaternion.setFromRotationMatrix(xM.makeBasis(xRight, y, z)); m.position.y += 0.12; });
    // (the mace: out from his hand along his forearm)
    if (!grip.mace && kinds[3]) { grip.mace = new THREE.Mesh(kinds[3].pool[0].geometry, kinds[3].pool[0].material); grip.mace.frustumCulled = false; grip.mace.castShadow = true; scene.add(grip.mace); }
    put(grip.mace, 'A3R', armK[2], (m) => { m.quaternion.setFromUnitVectors(UP, dDir); m.position.addScaledVector(dDir, 0.36); });
  }

  // ===================================================================================== his treasury, laid out about a place
  /** Seals all round a place, thrown in their turn at whoever he is against. */
  function ringOf(C, n, R, at, gap = 0.07) {
    const a0 = Math.random() * TAU;
    for (let i = 0; i < n; i++) {
      const an = a0 + (i / n) * TAU, from = V(C.x + Math.sin(an) * R, 0, C.z + Math.cos(an) * R); from.y = Math.max(ground(from.x, from.z), C.y) + 1.5 + (i % 2) * 1.5;
      launch({ from, aim: () => tMid(V()), delay: i * 0.03, fireAt: at + i * gap - i * 0.03, lock: 0.16, kind: (i * 2) % 5 });
    }
  }
  /** Two rows of seals, one to either side of a place, thrown across it: one row, then the other. */
  function rowsAt(C, way, at) {
    const px = -way.z, pz = way.x;
    for (const sd of [1, -1]) for (let k = -2; k <= 2; k++) {
      const from = V(C.x + way.x * k * 2.3 + px * sd * 11, 0, C.z + way.z * k * 2.3 + pz * sd * 11); from.y = Math.max(ground(from.x, from.z), C.y) + 1.3 + (k & 1) * 0.9;
      const outer = Math.abs(k) === 2;
      launch({ from, d: outer ? V(-px * sd, 0, -pz * sd) : null, aim: outer ? null : () => tMid(V()), delay: (k + 2) * 0.03, fireAt: at + (sd > 0 ? 0 : 0.38) - (k + 2) * 0.03, lock: 0.24, kind: (k + 7) % 5 });
    }
  }
  /** Out of the ground under them, where they are and where they are going: so many, one after another. */
  function upriseRun(n, gap, first = 0) {
    for (let i = 0; i < n; i++) later(first + i * gap, () => {
      if (phase !== 'fight') return;
      const v = tVel(V()), to = V().copy(tPos()).addScaledVector(v, 0.36).add(V(rnd(0.5), 0, rnd(0.5))); to.y = ground(to.x, to.z);
      mark(to, 1.5, 0.52);
      launch({ from: V(to.x, to.y + 0.12, to.z), d: V(rnd(0.07), 1, rnd(0.07)), fireAt: 0.52, kind: i % 5, speed: 48, range: 10, lift: 10, push: 4, hurt: 13, gr: 1.35, size: 1.35 });
    });
  }
  /** Over a place, and down on it: so many, the first few on whoever is there. */
  function rainOn(n, at) {
    const T = tPos(), v = tVel(V());
    for (let i = 0; i < n; i++) {
      const to = V().copy(T).addScaledVector(v, i < 3 ? 0.5 + 0.2 * i : 0); if (i >= 3) { const an = Math.random() * TAU, rr = 2 + 5.5 * Math.sqrt(Math.random()); to.x += Math.cos(an) * rr; to.z += Math.sin(an) * rr; }
      to.y = ground(to.x, to.z);
      const from = V(to.x + rnd(2.5), Math.max(to.y, T.y) + 14 + rnd(1.5), to.z + rnd(2.5)), delay = i * 0.05, fireAt = at + (i < 3 ? 0 : 0.2 * Math.random());
      launch({ from, d: V().copy(to).sub(from), delay, fireAt, kind: i % 5, speed: 64 });
      later(delay, () => mark(to, 1.5, fireAt + 0.25));
    }
  }

  // ===================================================================================== whoever plays, in his hand
  // Taken by the collar, lifted at his arm's length, and thrown through a seal: and they come out of another, a way
  // off, where his treasury has been made ready for them. How they lie as he has them (for their own figure:
  // mage-figure.js): hung from his hand; head first as they are thrown.
  const carry = { lean: new THREE.Quaternion(), want: new THREE.Quaternion(), k: 0, on: false, hold: 0 };
  let grabLock = false, heldP = null;
  function dropHeld() { if (heldP) { if (heldP.held) heldP.release(me); heldP = null; } grabLock = false; }
  /** Where they will come out, and what waits for them there. `until`: how long from now until they are out (s). */
  function trap(a, until) {
    fwdOf(yaw, fwd);
    let at = null;
    for (let i = 0; i < 14 && !at; i++) {
      const an = yaw + rnd(1.3), r = 15 + Math.random() * 8, x = me.pos.x + Math.sin(an) * r, z = me.pos.z + Math.cos(an) * r;
      if (standable(x, z) && (!dom.on || Math.hypot(x - dom.C.x, z - dom.C.z) < REALM_R - 12)) at = V(x, ground(x, z), z);
    }
    if (!at) { at = bodyAt(0, 0, 10, V()); at.y = ground(at.x, at.z); }
    const kind = Math.random();
    if (kind < 0.4) {
      // (out of a seal high over a place, downward: all round that place, and under it, his treasury)
      a.g2 = gates.open(V(at.x, at.y + 12, at.z), V(0, -1, 0), 2.0); a.out = 13;
      ringOf(at, phase2 ? 12 : 9, 8.5, until + 0.7, 0.05); later(until + 0.3, () => upriseRun(4, 0.15));
      mark(at, 3, until + 0.75);
    } else if (kind < 0.7) {
      // (out level, away from him: the great lance after them, and a row of seals to either side of where they land)
      const n = V(at.x - me.pos.x, 0, at.z - me.pos.z).normalize(), flat = n.clone(); n.y = 0.25; n.normalize();
      a.g2 = gates.open(V(at.x, at.y + 2.2, at.z), n, 2.0); a.out = 17;
      const from = bodyAt(-1.5, 3.4, -0.5, V());
      launch({ from, aim: () => lead(from, 100, 0.9, V()), fireAt: until + 0.25, lock: 0.2, kind: 5, size: 1.5, speed: 100, hurt: 30, push: 22, lift: 9, heavy: true, stay: 3 });
      rowsAt(V(at.x + flat.x * 8, at.y, at.z + flat.z * 8), flat, until + 0.6);
    } else {
      // (up out of the ground: between two rows of seals, a ring of them higher up)
      a.g2 = gates.open(V(at.x, at.y + 0.3, at.z), V(rnd(0.1), 1, rnd(0.1)), 2.0); a.out = 15;
      rowsAt(at, V(fwd.x, 0, fwd.z), until + 0.55); ringOf(V(at.x, at.y + 5, at.z), phase2 ? 10 : 7, 9, until + 1.0, 0.05);
    }
    a.g2.rate = 3.2;
  }

  // ===================================================================================== his kingdom
  // Uruk, raised about them: a wall of baked brick all round, gold in the light, a frieze of lapis along it with his
  // rosette in every bay, stepped battlements, a tower at every fifth bay, four great gates with the light of the city
  // in them. Beyond the wall, painted on the inside of a ball, the city itself: flat roofs one above another, lamps
  // lit in them, great stepped towers with a house of gold on each; and its sky, gold where it meets the roofs, lapis
  // overhead with stars in it, his sun of eight points at its crown, turning. A great seal lies on the ground at its
  // heart. The day is the colour of gold in it; gold drifts in its air. In it everything is his treasury: seals open
  // along the wall and in the sky without a pause, and his decrees come one after another. None leave it. At its end
  // every seal on its wall is thrown at once; and it goes from its crown down, to dust of gold.
  const REALM_R = 66, REALM = { hush: 0.5, rise: 1.9, live: 16, fall: 1.7 };
  const realm = (() => {
    const uni = { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), uT: clock, uK: { value: 0 }, uLit: { value: 0 }, uBreak: { value: 0 }, uFury: { value: 0 } };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: uni,
      vertexShader: 'varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: AIR + /* glsl */ `uniform float uT; uniform float uK; uniform float uLit; uniform float uBreak; uniform float uFury; varying vec3 vL;
        void main() {
          vec3 d = normalize(vL); float e = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.z, d.x), zen = 1.5708 - e;
          // (it rises from its foot, its edge ragged and alight; at its end it goes from its crown down)
          float edge = uK * 1.75 - 0.3 + 0.06 * aNoise3(d * 9.0 + vec3(0.0, uT * 0.3, 0.0));
          if (e > edge) discard;
          float gone = uBreak * 2.1 - 0.24 * aNoise3(d * 6.0 + 3.0);
          if (uBreak > 0.0 && zen < gone) discard;
          float h = clamp(e / 1.5708, 0.0, 1.0);
          // ---- its sky: gold where it meets the city, through amber, to lapis overhead ----
          vec3 c = mix(vec3(1.3, 0.86, 0.3), vec3(0.98, 0.5, 0.14), smoothstep(0.0, 0.22, h));
          c = mix(c, vec3(0.22, 0.2, 0.4), smoothstep(0.16, 0.5, h));
          c = mix(c, vec3(0.015, 0.03, 0.14), smoothstep(0.42, 0.95, h));
          // (long clouds, lit from under)
          float cl = aNoise(vec2(az * 2.4 + uT * 0.006, e * 13.0)) * 0.65 + aNoise(vec2(az * 7.0 - uT * 0.01, e * 31.0)) * 0.35;
          c += vec3(1.0, 0.55, 0.16) * smoothstep(0.52, 0.85, cl) * (1.0 - smoothstep(0.08, 0.5, h)) * 0.55;
          // (stars, overhead)
          vec2 sg = vec2(az * 38.0, e * 38.0); float sh = aHash(floor(sg));
          c += vec3(1.6, 1.4, 1.0) * step(0.94, sh) * smoothstep(0.3, 0.0, length(fract(sg) - 0.5)) * smoothstep(0.3, 0.6, h) * (0.55 + 0.45 * sin(uT * 3.0 + sh * 50.0));
          // ---- at its crown: his sign, the sun of eight points, turning; and its light down the sky ----
          if (zen < 0.5) {
            float r = zen / 0.5, a = atan(d.z, d.x) + uT * (0.04 + 0.08 * uFury);
            float ray = pow(abs(cos(a * 4.0)), 3.0 + 26.0 * r), ray2 = pow(abs(sin(a * 4.0)), 8.0 + 40.0 * r) * step(r, 0.62);
            float star = (1.0 - smoothstep(0.0, 1.0, r)) * (0.2 + 0.8 * ray) + 0.45 * ray2 * (1.0 - r / 0.62);
            float disc = 1.0 - smoothstep(0.15, 0.18, r), ringA = smoothstep(0.018, 0.0, abs(r - 0.26)) + smoothstep(0.012, 0.0, abs(r - 0.95)) * 0.6;
            c += vec3(2.0, 1.45, 0.5) * (star + disc * 1.4 + ringA * 0.8) * uLit;
          }
          c += vec3(1.3, 0.85, 0.3) * pow(abs(cos(az * 8.0 + uT * 0.015)), 60.0) * smoothstep(0.25, 1.1, e) * (1.0 - smoothstep(1.0, 1.4, e)) * 0.16 * uLit;
          // ---- the city, beyond its wall ----
          vec3 hz = vec3(1.1, 0.7, 0.24);
          // (its far roofs)
          float x2 = az / 6.2831853 * 150.0, h2 = 0.2 + 0.05 * aHash(vec2(floor(x2), 7.0)) + 0.05 * aNoise(vec2(az * 6.0, 1.0));
          if (e < h2) { c = mix(vec3(0.5, 0.3, 0.1), hz, 0.55); c += vec3(1.6, 1.1, 0.4) * step(0.9, aHash(floor(vec2(x2 * 3.0, e * 160.0)))) * uLit * 0.5; }
          // (its great towers, stepped: a band of lapis under the edge of each step, a stair up the middle, a house of gold on the top, its door alight)
          float sect = az / 6.2831853 * 5.0 + 0.13, zc = floor(sect), dx = (fract(sect) - 0.5) * 1.2566, zh = aHash(vec2(zc, 3.0)), zw = 0.17 + 0.05 * zh, st = 0.034 + 0.008 * zh;
          if (abs(dx) < zw) {
            float lv = min(floor((zw - abs(dx)) / st), 4.0), top = 0.16 + (0.05 + 0.012 * zh) * (lv + 1.0);
            if (lv >= 4.0 && abs(dx) < st * 0.9) top += 0.05;
            if (e < top) {
              float under = top - e;
              vec3 brick = vec3(0.95, 0.62, 0.2) * (0.72 + 0.28 * step(0.0, dx)) * (0.9 + 0.1 * step(0.5, fract(e * 130.0)));
              brick = mix(brick, vec3(0.08, 0.16, 0.55), step(under, 0.012) * step(0.004, under));
              brick = mix(brick, vec3(1.3, 0.88, 0.32), step(abs(dx), 0.008) * step(lv, 3.5));
              if (lv >= 4.0 && abs(dx) < st * 0.3 && under > 0.02) brick = vec3(2.0, 1.5, 0.6) * uLit;
              c = mix(brick, hz, 0.35);
            }
          }
          // (its near roofs: flat, one above another, a line of lapis along each; doors and windows lit)
          float x1 = az / 6.2831853 * 84.0, c1 = floor(x1), f1 = fract(x1), h1 = 0.1 + 0.07 * aHash(vec2(c1, 1.0)) + 0.045 * step(0.82, aHash(vec2(c1, 2.0)));
          if (e < h1 && f1 > 0.04) {
            vec3 hs = vec3(0.76, 0.48, 0.16) * (0.7 + 0.4 * aHash(vec2(c1, 5.0)));
            hs = mix(hs, vec3(0.1, 0.18, 0.55), step(h1 - e, 0.008));
            vec2 wc = vec2(f1 * 4.0, e * 90.0);
            float win = step(0.86, aHash(floor(wc) + c1)) * step(0.25, fract(wc.x)) * step(fract(wc.x), 0.6) * step(0.2, fract(wc.y)) * step(fract(wc.y), 0.75);
            hs = mix(hs, vec3(1.9, 1.3, 0.45), win * uLit);
            c = mix(hs, hz, 0.2);
          }
          // ---- its edges alight: as it rises; as it goes ----
          c += vec3(2.2, 1.6, 0.6) * smoothstep(0.05, 0.0, edge - e) * step(uK, 0.999);
          if (uBreak > 0.0) c += vec3(2.2, 1.6, 0.6) * smoothstep(0.1, 0.0, zen - gone);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.985, 0.985, 1, 240, 1, true), new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: uni,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: AIR + /* glsl */ `uniform float uT; uniform float uK; uniform float uLit; uniform float uBreak; varying vec2 vU;
        void main() {
          // (forty metres of it from foot to the top of the cylinder, twelve of them under the ground it stands on)
          float a = vU.x * 60.0, bay = floor(a), bx = fract(a) - 0.5, v = vU.y;
          float tower = 1.0 - step(0.5, mod(bay, 5.0)), gate = 1.0 - step(0.5, mod(bay + 2.0, 15.0));
          float top = mix(0.6, 0.84, tower);
          // (its battlements, stepped)
          float mx = abs(fract(a * 4.0) - 0.5), mer = mx < 0.36 ? 0.016 * (1.0 + floor((0.36 - mx) / 0.125)) : 0.0;
          if (v > top - 0.05 + mer) discard;
          // (at its end it goes to dust, from its top down)
          float n = aNoise(vec2(a * 0.7, v * 9.0)) * 0.6 + aNoise(vec2(a * 2.3 + 5.0, v * 23.0)) * 0.4, gone = uBreak * 1.5 - 0.2 + 0.5 * (v - 0.6) * uBreak;
          if (uBreak > 0.0 && n < gone) discard;
          // (brick, in courses; lighter up its height; its towers stood forward of it)
          float row = floor(v * 80.0), bxx = a * 3.0 + 0.5 * mod(row, 2.0), joint = max(step(fract(bxx), 0.05), step(fract(v * 80.0), 0.1));
          vec3 c = vec3(0.88, 0.57, 0.18) * (0.78 + 0.3 * aHash(vec2(floor(bxx), row))) * (1.0 - 0.28 * joint);
          c *= mix(0.84, 1.08, tower) * (0.7 + 0.42 * clamp((v - 0.3) / (top - 0.3), 0.0, 1.0));
          c *= 1.0 - 0.3 * tower * smoothstep(0.42, 0.5, abs(bx));
          // (the frieze: lapis, glazed; his rosette in gold, two to a bay; lines of gold above it and under)
          float f0 = top - 0.26, f1 = top - 0.12;
          if (v > f0 && v < f1) {
            float fv = (v - f0) / (f1 - f0);
            c = vec3(0.06, 0.14, 0.52) * (0.8 + 0.3 * aNoise(vec2(a * 9.0, v * 60.0)));
            vec2 rp = vec2((fract(a * 2.0) - 0.5) * 3.45, (fv - 0.5) * 5.6); float rr = length(rp), ra = atan(rp.y, rp.x);
            float ros = step(rr, 0.42) + smoothstep(0.16, 0.0, abs(rr - (0.75 + 0.6 * abs(cos(ra * 4.0))))) * step(rr, 1.5);
            c = mix(c, vec3(1.3, 0.9, 0.3), clamp(ros, 0.0, 1.0));
            c = mix(c, vec3(1.3, 0.9, 0.3), clamp(step(fv, 0.07) + step(0.93, fv), 0.0, 1.0));
          }
          if (v > 0.34 && v < 0.358) c = vec3(0.06, 0.14, 0.52);
          // (its gates: a tall arch, lapis about it, the light of the city in it)
          if (gate > 0.5) {
            float inA = step(abs(bx), 0.36) * step(v, 0.44 + sqrt(max(0.0, 0.1296 - bx * bx)) * 0.2), inO = step(abs(bx), 0.44) * step(v, 0.47 + sqrt(max(0.0, 0.1936 - bx * bx)) * 0.2);
            c = mix(c, vec3(0.06, 0.14, 0.52), inO);
            c = mix(c, mix(vec3(2.0, 1.4, 0.5), vec3(0.6, 0.3, 0.08), smoothstep(0.3, 0.5, v)) * (0.45 + 0.55 * uLit), inA);
          }
          // (a fire on each tower; the gold of the sky on its top)
          c += vec3(1.7, 1.05, 0.3) * tower * exp(-(bx * bx * 46.0 + pow((v - top + 0.09) * 15.0, 2.0))) * uLit * (0.8 + 0.2 * sin(uT * 9.0 + bay));
          c += vec3(0.5, 0.32, 0.08) * smoothstep(top - 0.2, top, v) * 0.5;
          if (uBreak > 0.0) c += vec3(2.2, 1.6, 0.6) * smoothstep(0.08, 0.0, n - gone);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    const sign = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), markMat());
    for (const m of [sky, wall, sign]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
    sky.renderOrder = -1; sign.renderOrder = 3;
    return { sky, wall, sign, uni };
  })();
  // on: it is there (the hush before it, rising, standing, going); live: it stands
  const dom = { on: false, live: false, seen: 0, t: 0, C: V(), k: 0, dark: 0, fury: 0, liveFor: REALM.live, next: 0, fire: 0, broke: false };
  /** A place on its wall (the world): `az` round it, `h` (m) up it, so far in from it. */
  const onWall = (az, h, inBy = 1.4, out = V()) => out.set(dom.C.x + Math.cos(az) * (REALM_R - inBy), dom.C.y + h, dom.C.z + Math.sin(az) * (REALM_R - inBy));
  function domStart() {
    dom.on = true; dom.live = false; dom.t = 0; dom.k = 0; dom.dark = 0; dom.next = 1.4; dom.fire = 0.5; dom.broke = false;
    dom.fury = phase2 ? 1 : 0; dom.liveFor = phase2 ? 20 : REALM.live; realm.uni.uFury.value = dom.fury;
    dom.C.copy(me.pos); dom.C.y = ground(me.pos.x, me.pos.z);
    realm.sky.position.copy(dom.C); realm.sky.scale.setScalar(REALM_R); realm.sky.visible = true;
    realm.wall.scale.set(REALM_R, 40, REALM_R); realm.wall.position.set(dom.C.x, dom.C.y - 30, dom.C.z); realm.wall.visible = true;
    realm.sign.position.set(dom.C.x, dom.C.y + 0.2, dom.C.z); realm.sign.scale.setScalar(0.01); realm.sign.visible = true; realm.sign.material.uniforms.uK.value = 0;
    realm.uni.uBreak.value = 0; realm.uni.uLit.value = 0; realm.uni.uK.value = 0;
    say('rise', { p: me.pos.clone() }); say('charge', { p: me.pos.clone() }); shake = Math.max(shake, 0.6);
  }
  function domEnd() { dom.on = dom.live = false; dom.k = 0; dom.dark = 0; realm.sky.visible = realm.wall.visible = realm.sign.visible = false; }
  function domFrame(dt) {
    if (!dom.on) return;
    dom.t += dt;
    const tRise = REALM.hush + REALM.rise, tEnd = tRise + dom.liveFor;
    // (he is brought down in it, or goes: it does not outlast him)
    if ((phase === 'fall' || phase === 'depart') && dom.t < tEnd) dom.t = tEnd;
    const breaking = dom.t > tEnd, bk = breaking ? clamp((dom.t - tEnd) / REALM.fall, 0, 1) : 0;
    dom.k = clamp((dom.t - REALM.hush) / REALM.rise, 0, 1);
    dom.live = dom.t > tRise && !breaking && phase === 'fight';
    const u = realm.uni; u.uK.value = ease(dom.k); u.uLit.value = clamp((dom.t - REALM.hush - REALM.rise * 0.5) / 1.6, 0, 1) * (1 - bk); u.uBreak.value = bk;
    // (its wall comes up out of the ground)
    realm.wall.position.y = dom.C.y + 8 - (1 - ease(clamp(dom.k * 1.25, 0, 1))) * 34;
    realm.sign.scale.setScalar(Math.max(0.01, 13 * ease(dom.k) * (1 - bk)));
    // (the day under it: all but out in the hush before it, then the colour of gold)
    const inside = Math.hypot(camera.position.x - dom.C.x, camera.position.z - dom.C.z) < REALM_R ? 1 : 0;
    const want = (dom.t < REALM.hush ? 0.72 : breaking ? 0.4 * (1 - smooth(bk, 0.2, 0.9)) : lerp(0.72, 0.4, smooth(dom.t, REALM.hush, tRise))) * inside;
    dom.dark += (want - dom.dark) * Math.min(1, dt * 6);
    if (dom.t > tEnd + REALM.fall || (phase !== 'fight' && phase !== 'fall' && phase !== 'depart')) { domEnd(); return; }
    // (gold adrift about whoever is in it)
    const e = camera.position;
    for (let i = Math.floor(dt * 34 * dom.k * (1 - bk) + Math.random()); i > 0; i--) fx.spawn({ kind: 3, x: e.x + rnd(14), y: e.y - 1 + Math.random() * 8, z: e.z + rnd(14), vx: rnd(0.3), vy: 0.15 + 0.4 * Math.random(), vz: rnd(0.3), life: 2 + 2 * Math.random(), size: [0.09, 0.03], colour: Math.random() < 0.5 ? GOLD : PALE });
    // (none leave it: its wall is a wall. Nor does he)
    if (foe === you && dom.k > 0.8 && !breaking) {
      const w = theirWalker, dx = w.feet.x - dom.C.x, dz = w.feet.z - dom.C.z, far = Math.hypot(dx, dz);
      if (far > REALM_R - 3.2) { const inBy = Math.min(far - (REALM_R - 3.3), 34 * dt); w.feet.x -= (dx / far) * inBy; w.feet.z -= (dz / far) * inBy; w.vel.x -= (dx / far) * 60 * dt; w.vel.z -= (dz / far) * 60 * dt; }
    }
    { const dx = me.pos.x - dom.C.x, dz = me.pos.z - dom.C.z, far = Math.hypot(dx, dz); if (far > REALM_R - 8) { me.pos.x = dom.C.x + (dx / far) * (REALM_R - 8); me.pos.z = dom.C.z + (dz / far) * (REALM_R - 8); } }
    if (breaking) {
      if (!dom.broke) {
        dom.broke = true; shake = Math.max(shake, 0.9); white = Math.max(white, 0.25); ripple(dom.C, 1); { const T3 = tPos(); shatter(V(T3.x, T3.y + 8, T3.z), 44, 1.7); } say('break', { p: dom.C.clone() }); say('word', { n: 2 });
        // (its end: every seal along its wall, at once)
        if (phase === 'fight') { const n = 22, a0 = Math.random() * TAU; for (let i = 0; i < n; i++) { const from = onWall(a0 + (i / n) * TAU, 2 + (i % 3) * 1.7, 5); launch({ from, aim: () => tMid(V()), fireAt: 0.7 + (i % 2) * 0.28, lock: 0.42, kind: i % 5, speed: 80 }); } }
      }
      // (and it comes down as gold)
      for (let i = Math.floor(dt * 170 * (1 - bk) + Math.random()); i > 0; i--) { const p = onWall(Math.random() * TAU, 3 + Math.random() * 30, Math.random() * 44); fx.spawn({ kind: 3, x: p.x, y: p.y, z: p.z, vx: rnd(1), vy: -1 - 2 * Math.random(), vz: rnd(1), life: 1.4 + Math.random(), size: [0.3, 0.06], colour: Math.random() < 0.5 ? GOLD : PALE }); }
      return;
    }
    if (!dom.live) return;
    // (his treasury, along the wall and in the sky: without a pause)
    dom.fire -= dt;
    if (dom.fire <= 0) {
      dom.fire = (dom.fury ? 0.2 : 0.3) * (0.7 + 0.6 * Math.random());
      const from = Math.random() < 0.7 ? onWall(Math.random() * TAU, 3 + Math.random() * 9) : tMid(V()).add(V(rnd(9), 12 + Math.random() * 4, rnd(9))), sure = Math.random() < 0.4;
      launch({ from, aim: () => (sure ? lead(from, 78, 0.9, V()) : tMid(V()).add(V(rnd(3.5), 0, rnd(3.5)))), fireAt: 0.6, lock: 0.2, speed: 78, hurt: 10 });
    }
    // (his decrees, one after another: a ring of blades out of the ground about them, ways out of it left; two rows across them; seals all round them)
    dom.next -= dt;
    if (dom.next <= 0) {
      dom.next = (2.4 + 0.6 * Math.random()) * (dom.fury ? 0.62 : 1);
      say('word', { n: 1 });
      const T = tPos(), r = Math.random();
      if (r < 0.4) {
        for (let ringI = 0; ringI < (dom.fury ? 2 : 1); ringI++) {
          const n = 9 + ringI * 4, gap = Math.floor(Math.random() * n), rr = 4.6 + Math.random() * 1.6 + ringI * 4.2, a0 = Math.random() * TAU;
          for (let i = 0; i < n; i++) {
            if (i === gap || i === (gap + 1) % n) continue;
            const an = a0 + (i / n) * TAU, to = V(T.x + Math.sin(an) * rr, 0, T.z + Math.cos(an) * rr), wait = 0.75 + 0.03 * i + ringI * 0.25; to.y = ground(to.x, to.z);
            mark(to, 1.5, wait);
            launch({ from: V(to.x, to.y + 0.12, to.z), d: V(0, 1, 0), delay: wait - 0.5, fireAt: 0.5, kind: i % 5, speed: 48, range: 9, lift: 10, push: 4, hurt: 13, gr: 1.35, size: 1.35 });
          }
        }
      } else if (r < 0.7) rowsAt(T.clone(), V(Math.sin(yaw), 0, Math.cos(yaw)), 0.75);
      else ringOf(T.clone(), dom.fury ? 12 : 9, 9, 0.8, 0.05);
    }
  }
  // ---- between one thing and the next, and through them: a seal somewhere, and what is in it thrown; and, now and
  // again, his chains, whatever else he is doing ----
  let ambT = 1.2, snareT = 6;
  function ambient(dt) {
    if (act && ['ascend', 'parting', 'seize', 'gatestep', 'reel', 'realm'].includes(act.kind)) return;
    ambT -= dt; snareT -= dt;
    if (ambT <= 0 && !dom.live) {
      ambT = (phase2 ? 0.8 : 0.5) * (0.7 + 0.6 * Math.random());
      const T = tMid(V()), an = Math.random() * TAU, r = 10 + Math.random() * 4, sure = Math.random() < 0.5;
      const from = Math.random() < 0.5 ? arcSpot(Math.floor(Math.random() * 9), 9, 3.8 + Math.random()) : V(T.x + Math.sin(an) * r, T.y + 1.5 + Math.random() * 5, T.z + Math.cos(an) * r);
      launch({ from, aim: () => lead(from, 72, sure ? 0.9 : 0.3, V()), fireAt: 0.58, lock: 0.18, hurt: 10 });
    }
    if (snareT <= 0 && chains.idle && preyOf() && !preyOf().held && !preyOf().felled && flatTo(foe) < 45 && me.alive) { snareT = (phase2 ? 8 : 10) * (0.8 + 0.4 * Math.random()); chains.cast(); }
  }

  // ===================================================================================== space itself
  // What he does to the place. A ring of bent space going out from somewhere (`ripple`); the place broken like
  // glass about somewhere, and whole again
  // (`shatter`); the day turned about an instant (`invert`); the instant held, in his colours (`instant`); and slits
  // in the air with his night in them (`tear`). All but the last are drawn by the page (main.js reads them from him).
  const bent = { at: V(), r1: 0, p: 0, t: 9, life: 0.6 };
  const crackS = { at: V(), r: 1, amt: 0, grow: 0, t: 9, life: 0, U: null, V: null, seed: 0 };
  const held3 = { at: V(), k: 0, flip: 1, left: 0, pal: FRAME_PAL };
  let negK = 0, negFor = 0;
  const ripple = (at, big = 0.5) => { const p = 0.45 + 0.55 * big; if (bent.t < bent.life && bent.p * (1 - bent.t / bent.life) > p) return; bent.at.copy(at); bent.r1 = 7 + 17 * big; bent.p = p; bent.t = 0; bent.life = 0.5 + 0.4 * big; };
  const shatter = (at, r, secs = 1.3, U = null, V2 = null) => { crackS.at.copy(at); crackS.r = r; crackS.t = 0; crackS.life = secs; crackS.U = U; crackS.V = V2; crackS.seed = Math.random() * 100; };
  const invert = (secs = 0.08) => { negFor = Math.max(negFor, secs); };
  // (against another, and far from whoever plays, it is not theirs to see: the picture is left as it is)
  const instant = (at, long, k = 1, dir = null, wide = 0.35) => { if (foe !== you) { k *= clamp(1.5 - camera.position.distanceTo(at) / 36, 0, 1); if (k < 0.2) return; } held3.dir = dir; held3.wide = wide; held3.at.copy(at); held3.left = Math.max(held3.left, long); held3.k = k; held3.flip = (held3.flip > 0 ? -1 : 1) * (1 + Math.floor(Math.random() * 6)); };
  // ---- slits in the air: where his blade has gone through it, and over the lane of the Parting. In each, his night. ----
  const tearMat = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uT: clock, uSeed: { value: Math.random() * 50 }, uCells: { value: new THREE.Vector2(13, 9) } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; uniform float uSeed; uniform vec2 uCells; varying vec2 vP;
      void main() {
        float x = vP.x, e = max(1.0 - x * x, 0.0), wav = 0.06 * sin(x * 9.0 + uSeed) * e;
        float half_ = 0.82 * pow(e, 0.75) * uK, d = abs(vP.y - wav) - half_;
        if (d > 0.14 || e <= 0.0) discard;
        float inside = step(d, 0.0), deep = clamp(1.0 - abs(vP.y - wav) / max(half_, 0.01), 0.0, 1.0);
        // (the night in it: lapis, deeper to its middle; stars, some of them winking)
        vec2 g = vP * uCells + uSeed, gi = floor(g), gf = fract(g) - 0.5; float h = fract(sin(dot(gi, vec2(127.1, 311.7))) * 43758.5);
        float star = step(0.8, h) * smoothstep(0.2, 0.0, length(gf - (vec2(h, fract(h * 7.3)) - 0.5) * 0.5)) * (0.55 + 0.45 * sin(uT * 5.0 + h * 40.0));
        vec3 night = mix(vec3(0.05, 0.08, 0.36), vec3(0.008, 0.012, 0.07), deep) + star * vec3(1.7, 1.6, 1.25) * deep;
        float rim = smoothstep(0.13, 0.0, abs(d)) * (0.75 + 0.25 * sin(x * 30.0 - uT * 14.0));
        vec3 col = night * inside + vec3(2.3, 1.7, 0.6) * rim;
        gl_FragColor = vec4(col, max(inside * 0.97, rim) * smoothstep(0.0, 0.15, uK));
      }`,
  });
  const tears = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), tearMat()); m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 6; scene.add(m); return { m, on: false, t: 0, life: 1 }; });
  const tX = V(), tY = V(), tN = V();
  /** A slit at `at`, lying along `x`, gaping along `y` (both in the world), so long and so wide at its most (m), for so long (s). */
  function tear(at, x, y, long, wide, life = 0.9) {
    const k = tears.find((q) => !q.on) ?? tears[0];
    tX.copy(x).normalize(); tY.copy(y).addScaledVector(tX, -tX.dot(y)); if (tY.lengthSq() < 1e-5) tY.copy(UP); tY.normalize(); tN.crossVectors(tX, tY);
    k.m.matrix.makeBasis(tX.multiplyScalar(long), tY.multiplyScalar(wide), tN).setPosition(at.x, at.y, at.z); k.m.matrixWorldNeedsUpdate = true;
    // (its stars as many as it is great, and round)
    k.m.material.uniforms.uCells.value.set(Math.max(4, long * 2.6), Math.max(2, wide * 2.6));
    k.on = true; k.t = 0; k.life = life; k.m.visible = true; k.m.material.uniforms.uK.value = 0;
  }
  function spaceFrame(dt, realDt) {
    bent.t += dt; held3.left = Math.max(0, held3.left - realDt);
    negFor = Math.max(0, negFor - realDt); negK += ((negFor > 0 ? 1 : 0) - negK) * Math.min(1, realDt * (negFor > 0 ? 45 : 16));
    if (crackS.t < crackS.life) { crackS.t += dt; const u = crackS.t / crackS.life; crackS.amt = smooth(u, 0, 0.07) * (1 - smooth(u, 0.6, 1)); crackS.grow = 0.25 + 1.25 * smooth(u, 0, 0.3); } else crackS.amt = 0;
    for (const k of tears) {
      if (!k.on) continue;
      k.t += dt; const u = k.t / k.life;
      if (u >= 1) { k.on = false; k.m.visible = false; continue; }
      // (it opens at once, stands, and closes from its ends)
      k.m.material.uniforms.uK.value = smooth(u, 0, 0.12) * (1 - smooth(u, 0.6, 1));
    }
  }
  function spaceClear() { bent.t = 9; crackS.t = 9; crackS.amt = 0; held3.left = 0; negFor = negK = 0; for (const k of tears) { k.on = false; k.m.visible = false; } }

  // ===================================================================================== the light of him
  // Behind his head a sun of gold: a ring, wedge-writing turning in it, eight long rays and eight short, a ring more
  // for each pair of arms he has out; under his feet his seal, turning, and gold going up out of it. All of it
  // brighter while he does something, and for a moment at each great thing. And where what is thrown comes down, or
  // goes into something, a pillar of light stands a moment.
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uT: clock, uN: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; uniform float uN; varying vec2 vP;
      void main() {
        float r = length(vP), a = atan(vP.y, vP.x); if (r > 1.0) discard;
        float ray = pow(abs(cos(a * 4.0 + uT * 0.12)), 70.0) * smoothstep(0.36, 0.42, r) * (1.0 - smoothstep(0.5, 1.0, r));
        float ray2 = pow(abs(sin(a * 4.0 + uT * 0.12)), 110.0) * smoothstep(0.36, 0.42, r) * (1.0 - smoothstep(0.44, 0.74, r));
        float ring = smoothstep(0.016, 0.0, abs(r - 0.42)) + 0.6 * smoothstep(0.011, 0.0, abs(r - 0.35));
        float ang = a / 6.2832 - uT * 0.045, u = fract(ang * 18.0) - 0.5, v = (r - 0.357) / 0.055;
        float wedge = step(0.0, v) * step(v, 1.0) * step(abs(u), 0.3 * (1.0 - v));
        // (a ring more for each pair of arms: plain; broken, running round; plain again, and wide)
        float extra = step(0.5, uN) * smoothstep(0.011, 0.0, abs(r - 0.52)) + step(1.5, uN) * smoothstep(0.012, 0.0, abs(r - 0.63)) * step(0.35, fract(a / 6.2832 * 12.0 + uT * 0.08)) + step(2.5, uN) * smoothstep(0.016, 0.0, abs(r - 0.78));
        float glow = exp(-r * r * 7.0) * 0.3 + exp(-r * r * 2.2) * 0.1;
        float I = (ring + wedge * 0.7 + ray * 1.3 + ray2 * 0.8 + extra * 0.85 + glow) * uK;
        gl_FragColor = vec4(mix(vec3(1.9, 1.35, 0.45), vec3(2.3, 2.0, 1.3), clamp(ray + ring * 0.4, 0.0, 1.0)) * I, 1.0);
      }`,
  }));
  halo.visible = false; halo.frustumCulled = false; halo.renderOrder = 5; scene.add(halo);
  const footSeal = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), markMat());
  footSeal.visible = false; footSeal.frustumCulled = false; footSeal.renderOrder = 3; scene.add(footSeal);
  let auraK = 0, auraWant = 0.4, auraAt = 0;
  const hM = new THREE.Matrix4(), hF = V(), hS = V();
  /** The light of him flares, for a moment. */
  const flare = (k = 1.6) => { auraK = Math.max(auraK, k); };
  function auraFrame(dt) {
    const shown = body && body.root.visible && veil < 0.5 && gone < 0.3 && (phase === 'fight' || phase === 'summon' || phase === 'fall');
    auraK += (auraWant - auraK) * Math.min(1, dt * (auraWant > auraK ? 6 : 2.2));
    halo.visible = footSeal.visible = Boolean(shown);
    if (!shown) return;
    fwdOf(yaw, hF); leftOf(yaw, hS);
    const R = 2.0 + 0.28 * arms;
    hM.makeBasis(hS, UP, hF); halo.quaternion.setFromRotationMatrix(hM);
    halo.position.copy(body.at('Head', tmp3)).addScaledVector(hF, -0.42).setY(tmp3.y + 0.06); halo.scale.setScalar(R);
    halo.material.uniforms.uK.value = auraK * (1 - veil * 2); halo.material.uniforms.uN.value = arms;
    footSeal.position.set(me.pos.x, ground(me.pos.x, me.pos.z) + 0.16, me.pos.z); footSeal.scale.setScalar((1.9 + 0.35 * arms) * Math.min(1.25, 0.55 + 0.45 * auraK)); footSeal.rotation.y += dt * 0.5;
    // (gold going up about him, the more the brighter he is)
    auraAt -= dt * (5 + 16 * auraK);
    while (auraAt <= 0) {
      auraAt += 1;
      const an = Math.random() * TAU, rr = 0.5 + Math.random() * (1.2 + 0.3 * arms);
      fx.spawn({ kind: 3, x: me.pos.x + Math.cos(an) * rr, y: me.pos.y + 0.1 + Math.random() * 0.6, z: me.pos.z + Math.sin(an) * rr, vx: -Math.cos(an) * 0.4, vy: 1.6 + 2.2 * Math.random(), vz: -Math.sin(an) * 0.4, life: 0.8 + 0.7 * Math.random(), size: [0.1, 0.03], colour: Math.random() < 0.5 ? GOLD : PALE });
      if (auraK > 0.9 && Math.random() < 0.35) fx.spawn({ kind: 1, x: me.pos.x + Math.cos(an) * rr, y: me.pos.y + 0.2, z: me.pos.z + Math.sin(an) * rr, vx: 0, vy: 7 + 5 * Math.random(), vz: 0, life: 0.35, size: [0.05, 0.02], colour: PALE, drag: 0.5 });
    }
  }
  // ---- pillars of light, where something of his lands ----
  const spikes = [];
  /** A pillar of light on p, `h` (m) high and `w` wide at its foot, for so long. */
  function spike(p, h = 5, w = 0.35, life = 0.28) { if (spikes.length < 60) spikes.push({ p: p.clone(), h, w, life, t: 0 }); }
  function spikesFrame(dt) {
    for (let i = spikes.length - 1; i >= 0; i--) {
      const s = spikes[i]; s.t += dt; const k = s.t / s.life;
      if (k >= 1) { spikes.splice(i, 1); continue; }
      // (it goes up fast, thins, and is gone from its foot)
      const up = Math.min(1, k * 5), f = (1 - k) * (1 - k);
      streaks.add(tmp.copy(s.p).setY(s.p.y + s.h * up), s.p, s.w * (0.4 + 0.6 * (1 - k)), 1.3 * f);
      streaks.add(tmp.copy(s.p).setY(s.p.y + s.h * up * 0.55), s.p, s.w * 2.6, 0.5 * f);
    }
  }

  // ===================================================================================== what is done to him
  function takes(h) {
    if (!me.alive || phase !== 'fight') return;
    let amount = h.amount ?? 0;
    if (h.kind === 'blow' || h.kind === 'shock') amount *= 7;
    if (amount > 3 && h.from) { const by = h.from.faction === 'player' ? you : entities.list.includes(h.from) ? h.from : null; if (by) { struckBy = by; struckAt = clockT; } }
    // (between one seal and the next nothing reaches him)
    if (veil > 0.6) return;
    if (guard > 0) amount *= 0.2;
    // (his shield: what comes at him from before him, now and again, is taken on it)
    if (arms >= 2 && ch.shield <= 0 && amount > 25 && !['ascend', 'sprout', 'parting', 'realm', 'seize', 'gatestep', 'reel'].includes(act?.kind)) {
      const by = h.from?.pos ?? you.pos, dx = by.x - me.pos.x, dz = by.z - me.pos.z, l = Math.hypot(dx, dz) || 1;
      fwdOf(yaw, fwd);
      if ((dx * fwd.x + dz * fwd.z) / l > 0.2) { amount *= 0.25; ch.shield = 1.8; ch.shieldK = 1; const p = grip.shield?.visible ? grip.shield.position.clone() : mid(V()); sparks(p, 14, 9, 2); say('clang', { p, big: 1 }); }
    }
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
    if ((h.push > 0 || h.lift > 0) && h.dir && !['gatestep', 'ascend', 'sprout', 'realm', 'seize', 'parting', 'storm'].includes(act?.kind)) {
      vel.addScaledVector(tmp.set(h.dir.x, 0, h.dir.z).normalize(), (h.push ?? 0) * 0.45);
      if (h.lift > 6) { vel.y = Math.max(vel.y, h.lift * 0.5); grounded = false; }
      if ((h.push ?? 0) > 16 && !act) begin('flinch');
    }
    if (amount > 60) say('hurt', { p: mid(), big: Math.min(1, amount / 600) });
    if (life <= 0) fall();
    // (hurt badly enough, and often enough, he is elsewhere)
    else if (amount > 260 && Math.random() < 0.3 && (!act || ['volley', 'rain', 'uprise', 'cross', 'encircle'].includes(act.kind)) && (coolOf.gatestep ?? 0) <= 0) { coolOf.gatestep = 3; begin('gatestep', { to: arms ? 'behind' : 'far' }); }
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
  function begin(kind, o = {}) { if (kind !== 'seize') dropHeld(); act = { kind, t: 0, dur: o.dur ?? DUR[kind] ?? 1, done: {}, ...o }; if (kind === 'seize') act.stage = 'reach'; lastAct = kind; }
  function standable(x, z) {
    if (world.ground(x, z) < world.water + 0.1 || Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 8) return false;
    return !(ruin && ruin.touches(V(x, world.ground(x, z) + 1.2, z), 0.9));
  }
  /** Where a seal lets him out: 'behind' them as they face ('grab': nearer still); 'near', before them; 'far' from them; 'side', about them. */
  function spot(to, out = V()) {
    const T = tPos();
    for (let i = 0; i < 10; i++) {
      const a = to === 'behind' || to === 'grab' ? tYaw() + Math.PI + [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 2.6, -2.6, 3.14][i] : to === 'near' ? Math.atan2(me.pos.x - T.x, me.pos.z - T.z) + rnd(0.9) : Math.random() * TAU;
      const d = to === 'grab' ? 3 : to === 'behind' ? 4.2 : to === 'near' ? 6.5 + Math.random() * 2 : to === 'far' ? 19 + Math.random() * 6 : 10 + Math.random() * 5;
      const x = T.x + Math.sin(a) * d, z = T.z + Math.cos(a) * d;
      if (standable(x, z)) return out.set(x, ground(x, z), z);
    }
    return out.copy(me.pos);
  }
  function settleFeet() { for (const f of feet) { f.at.copy(me.pos).addScaledVector(leftOf(yaw, side), f.k * 0.12 * S).setY(me.pos.y + ANKLE * S); f.want.copy(f.at); } }
  /** What his blade strikes as it is swung: whoever is before him, within reach. */
  function strike(reach, hurt, push = 14, lift = 5, wide = 2.4) {
    const c = bodyAt(0, 1.2, reach * 0.55, V());
    // (his blade and another's, each on its way to the other, meet: neither lands; light, a ring of it out along the
    // ground, and the two of them driven apart. Not often.)
    const P = foe !== you ? preyOf() : null;
    if (P?.striking && (coolOf.clash ?? 0) <= 0 && flatTo(foe) < 6.5 + (foe.radius ?? 0)) {
      coolOf.clash = 5; clashAt = clockT;
      const at = mid(V()).lerp(tMid(V()), 0.42), away = V(me.pos.x - foe.pos.x, 0, me.pos.z - foe.pos.z).normalize();
      sparks(at, 40, 18, 3); motes(at, 12, 0.8, 2); ring(V(at.x, ground(at.x, at.z), at.z), 0.5, 7, 0.4); fx.spawn({ kind: 6, x: at.x, y: at.y, z: at.z, life: 0.22, size: [7, 12], colour: [1, 0.85, 0.5], alpha: 0.6 });
      shake = Math.max(shake, 0.7); say('bang', { p: at.clone() }); say('clang', { p: at.clone(), big: 1 });
      vel.addScaledVector(away, 13); P.parried?.(away.clone().negate());
      begin('flinch');
      return;
    }
    const hit = entities.harm({ kind: 'blow', phenomenon: 'sickle', at: c, r: wide, amount: hurt, dir: fwdOf(yaw, V()), push, lift, from: me, falloff: false });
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
        if (d >= r0 - 0.4 && d < s.r + 0.4) { s.hits.add(o); if (o.pos.y - ground(o.pos.x, o.pos.z) < 0.7) o.takes({ kind: 'blow', amount: s.hurt, at: s.p, dir: V(o.pos.x - s.p.x, 0, o.pos.z - s.p.z).normalize(), push: 9, lift: o === you ? 8 : 0, from: me }); }
      }
      if (Math.random() < dt * 40) { const a = Math.random() * TAU; fx.spawn({ kind: 2, x: s.p.x + Math.cos(a) * s.r, y: ground(s.p.x + Math.cos(a) * s.r, s.p.z + Math.sin(a) * s.r) + 0.2, z: s.p.z + Math.sin(a) * s.r, vx: Math.cos(a) * 2, vy: 1.2, vz: Math.sin(a) * 2, life: 0.8, size: [0.5, 1.6], colour: DUST, alpha: 0.3, drag: 2 }); }
      if (s.r >= s.far) shocks.splice(i, 1);
    }
  }

  /** What next: by how far they are, what he has just done, and what waits. He does not wait. */
  function choose() {
    const d = flatTo(foe), k = life / lifeMax;
    // (more arms, as he is hurt: a pair at three quarters; a pair when what he can take is made more; and a last pair)
    const wantArms = phase2 ? (k < 0.64 ? 3 : 2) : k < 0.76 ? 1 : 0;
    if (arms < wantArms) { begin('sprout', { n: arms + 1 }); return; }
    // (his kingdom: once before he is brought to half, once after)
    if (!dom.on && (phase2 ? k < 0.82 && dom.seen < 2 : k < 0.64 && dom.seen < 1)) { dom.seen = phase2 ? 2 : 1; begin('realm'); return; }
    // (brought low, once and again: the Parting; and once, between, the sky full of seals)
    if (phase2 && !dom.on && ((k < 0.5 && rageSeen === 0) || (k < 0.2 && rageSeen === 1))) { rageSeen++; begin('parting', { lanes: rageSeen === 2 ? 3 : 1, stage: 'rise' }); return; }
    if (phase2 && !dom.on && k < 0.36 && !stormSeen) { stormSeen = true; begin('storm'); return; }
    const opts = [];
    const can = (kind, w) => { if ((coolOf[kind] ?? 0) <= 0 && w > 0) opts.push([kind, kind === lastAct ? w * 0.3 : w]); };
    const P = preyOf(), mine = Boolean(P) && !P.held && !P.felled, armed = arms >= 1;
    // (another that has learned two of his things through, and woken against him: the Parting, for that one)
    if (armed && foe !== you && P?.awake && (coolOf.parting ?? 0) <= 0 && !dom.on) { coolOf.parting = 30; begin('parting', { lanes: 1, stage: 'rise' }); return; }
    if (armed && d < 6.5) { can('slash3', 5); can('flurry', 4); can('whirl', 3); can('cleave', 3.2); can('seize', mine ? 3 : 0); can('backhand', 1); can('stomp', 1.2); can('uprise', 1.4); can('cross', 1.2); can('encircle', 1); }
    else if (armed && d < 18) { can('lunge', phase2 ? 5 : 3); can('rush', phase2 ? 4 : 2); can('slash3', d < 10 ? 2.5 : 0); can('seize', mine && d < 11 ? 2.4 : 0); can('volley', 3); can('encircle', 2.2); can('cross', 2.2); can('rain', 2); can('lance', 1.8); can('chains', mine ? 2.8 : 0); can('uprise', 2.2); }
    else if (armed) { can('rush', phase2 ? 6 : 3); can('volley', 3.2); can('rain', 2.6); can('lance', 2.6); can('encircle', 2); can('cross', 2.2); can('chains', mine && d < 45 ? 2.4 : 0); }
    else if (d < 4.5) { can('backhand', 3.5); can('stomp', 3); can('seize', mine ? 3.4 : 0); can('gatestep', 2); can('uprise', 2); can('cross', 1.5); }
    else if (d < 18) { can('volley', 4); can('encircle', 2.8); can('cross', 2.8); can('rain', 2.6); can('uprise', 2.8); can('lance', 2); can('chains', mine ? 3 : 0); can('seize', mine && d < 10 ? 2 : 0); can('stomp', d < 9 ? 1.2 : 0); can('gatestep', 0.8); }
    else { can('volley', 3.4); can('rain', 3); can('lance', 2.8); can('encircle', 2.2); can('cross', 2.4); can('chains', mine && d < 45 ? 2.4 : 0); can('gatestep', d > 34 ? 4 : 1.2); }
    if (!opts.length) { begin('volley'); return; }
    let r = Math.random() * opts.reduce((s, o) => s + o[1], 0), pick = opts[0][0];
    for (const [kind, w] of opts) { r -= w; if (r <= 0) { pick = kind; break; } }
    coolOf[pick] = COOL[pick] ?? 2;
    if (pick === 'rush') { begin('gatestep', { to: 'behind', then: ['slash3', 'flurry', 'cleave'][Math.floor(Math.random() * 3)] }); return; }
    if (pick === 'gatestep') { begin('gatestep', { to: d < 6 ? 'far' : d > 30 ? 'near' : 'side' }); return; }
    if (pick === 'seize' && d > 5.5) { begin('gatestep', { to: 'grab', then: 'seize' }); return; }
    begin(pick);
  }

  /** His right hand lifted, to command; and thrown down, to loose. */
  const lifted = (k, high = 1.7) => { W.armR = { at: [-0.3, lerp(1.0, high, k), lerp(0.08, 0.34, k)], bend: [-1, -0.5, -0.4] }; handAsk.R = { kind: 'palm', dir: [0.2, 0.75, 0.6] }; W.chest = [-5, -6 * k, 0]; };
  const loosed = () => { W.armR = { at: [-0.22, 1.18, 0.6], bend: [-1, -0.6, 0.2] }; handAsk.R = { kind: 'palm', dir: [0, -0.5, 0.85] }; W.chest = [6, 8, 0]; snap = 16; };
  /** His blade swung: `th` how far round (radians, 0 before him, + to his left), in a plane turned `roll` about the way he faces. */
  const swingAt = (th, roll, reach = 0.62) => {
    const x = Math.sin(th), z = Math.cos(th), dx = x * Math.cos(roll), dy = x * Math.sin(roll);
    XW.A1R = { at: [-0.14 + dx * reach, 1.52 + dy * reach, 0.08 + z * reach], bend: [-0.6, -0.7, -0.4] };
    bladeW = [dx, dy + 0.12, z]; bladeSnap = 28; xsnap = 24;
  };

  function actFrame(dt) {
    const a = act; a.t += dt * (HASTED.includes(a.kind) ? haste() : 1);
    const T = tPos(), toT = tmp.set(T.x - me.pos.x, 0, T.z - me.pos.z), d = toT.length(), tx = toT.x, tz = toT.z;
    const once = (key, sec) => { if (a.t >= sec && !a.done[key]) { a.done[key] = true; return true; } return false; };
    const faceT = (rate = 6) => { yaw += wrap(Math.atan2(tx, tz) - yaw) * Math.min(1, dt * rate); };
    const end = (idle = 0.05) => { act = null; idleFor = idle; };
    const fury = arms >= 2 ? 1 : 0;
    glowWant = 1; auraWant = 1;
    switch (a.kind) {
      case 'flinch': { W.chest = [-12, 0, 6]; W.head = [-10, 0, 0]; glowWant = 0.4; if (a.t >= a.dur) end(0.1); break; }
      case 'reel': {
        // (what he held is broken: he comes down hard, and is a while getting his feet)
        const k = smooth(a.t, 0, 0.3) * (1 - smooth(a.t, 1.1, 1.6));
        W.hips = [0, -0.3 * k, -0.05 * k]; W.chest = [26 * k, 0, 8 * k]; W.head = [18 * k, 0, 0]; W.armL = { at: [0.3, 0.7, 0.3], bend: [1, -0.4, 0] }; glowWant = 0.2;
        if (arms) { bladeW = [-0.5, -0.8, 0.3]; XW.A1R = { at: [-0.5, 0.95, 0.3], bend: [-1, -0.4, 0] }; }
        if (a.t >= a.dur) end(0.2);
        break;
      }
      // ---- his treasury, from behind him: seals in an arc, each thrown in its turn ----
      case 'volley': {
        faceT(7);
        const n = a.n ??= fury ? 12 : 8, at = 0.6;
        if (a.t < at + 0.05) lifted(smooth(a.t, 0, 0.28)); else loosed();
        if (once('open', 0.06)) {
          const order = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - 0.5);
          order.forEach((slot, i) => { const from = arcSpot(slot, n); launch({ from, aim: () => lead(from, 72, i % 3 === 0 ? 1 : 0.6, V()), delay: slot * 0.03, fireAt: at + i * (fury ? 0.05 : 0.07) - slot * 0.03, kind: i % 5 }); });
        }
        if (a.t >= a.dur) end();
        break;
      }
      // ---- over them: it rains ----
      case 'rain': {
        faceT(7);
        if (a.t < 0.7) { const k = smooth(a.t, 0, 0.3); W.armR = { at: [-0.26, lerp(1.0, 2.12, k), 0.1], bend: [-1, -0.2, -0.6] }; handAsk.R = { kind: 'palm', dir: [0, 1, 0.2] }; W.head = [-16 * k, 0, 0]; }
        else loosed();
        if (once('open', 0.1)) rainOn(fury ? 15 : 10, 0.62);
        if (a.t >= a.dur) end();
        break;
      }
      // ---- all round them: from every side, one after another ----
      case 'encircle': {
        faceT(7);
        const k = smooth(a.t, 0, 0.3), shut = smooth(a.t, 0.62, 0.8);
        W.armR = { at: [lerp(-0.33, lerp(-0.75, -0.16, shut), k), lerp(1.0, 1.42, k), lerp(0.15, 0.5, shut)], bend: [-0.6, -0.8, -0.3] }; W.armL = { at: [lerp(0.33, lerp(0.75, 0.16, shut), k), lerp(1.0, 1.42, k), lerp(0.15, 0.5, shut)], bend: [0.6, -0.8, -0.3] };
        if (once('open', 0.1)) ringOf(T.clone(), fury ? 14 : 10, 9.5, 0.72, fury ? 0.055 : 0.075);
        if (a.t >= a.dur) end();
        break;
      }
      // ---- to either side of them: two rows, thrown across them one after the other ----
      case 'cross': {
        faceT(7);
        const k = smooth(a.t, 0, 0.3), shut = smooth(a.t, 0.62, 0.78);
        W.armR = { at: [lerp(-0.33, -0.8, k) + 0.7 * shut, lerp(1.0, 1.5, k), 0.2 + 0.3 * shut], bend: [-0.4, -0.9, -0.2] }; W.armL = { at: [lerp(0.33, 0.8, k) - 0.7 * shut, lerp(1.0, 1.5, k), 0.2 + 0.3 * shut], bend: [0.4, -0.9, -0.2] };
        if (once('open', 0.1)) { const v = tVel(V()), w = V(tx, 0, tz).normalize(); rowsAt(V().copy(T).addScaledVector(v, 0.3), w, 0.7); }
        if (a.t >= a.dur) end();
        break;
      }
      // ---- the great lance: out of a great seal over his shoulder ----
      case 'lance': {
        faceT(7);
        const at = 1.0;
        if (a.t < at) { const k = smooth(a.t, 0, 0.45); W.armR = { at: [-0.5, lerp(1.0, 1.75, k), lerp(0.05, -0.2, k)], bend: [-1, -0.2, -0.8] }; W.chest = [-6, -16 * k, 0]; handAsk.R = { kind: 'palm', dir: [0, 0.3, 1] }; }
        else { W.armR = { at: [-0.1, 1.45, 0.62], bend: [-1, -0.5, 0] }; handAsk.R = { kind: 'palm', dir: [0, 0, 1] }; W.chest = [8, 14, 0]; snap = 18; }
        if (once('open', 0.05)) { const from = bodyAt(-1.5, 3.4, -0.5); launch({ from, aim: () => lead(from, 100, chains.bound > 0 ? 0 : 0.9, V()), fireAt: at - 0.05, lock: 0.24, kind: 5, size: 1.5, speed: 100, hurt: 32, push: 22, lift: 9, heavy: true, stay: 3 }); }
        if (once('kick', at)) { shake = Math.max(shake, 0.35); body.gust(fwdOf(yaw, V()).multiplyScalar(-5)); }
        if (a.t >= a.dur) end();
        break;
      }
      // ---- under them: it comes up out of the ground where they stand, and where they go ----
      case 'uprise': {
        faceT(7);
        const k = smooth(a.t, 0, 0.25);
        W.armR = { at: [-0.3, lerp(1.0, 1.3, k), 0.45], bend: [-1, -0.6, 0] }; handAsk.R = { kind: 'palm', dir: [0, -1, 0.1] }; W.head = [10 * k, 0, 0];
        if (once('open', 0.12)) upriseRun(fury ? 9 : 6, fury ? 0.2 : 0.26);
        if (a.t >= a.dur) end();
        break;
      }
      // ---- through a seal, and out of another ----
      case 'gatestep': {
        fwdOf(yaw, fwd);
        if (once('open', 0)) { a.g1 = gates.open(bodyAt(0, 1.25, 1.1), fwd.clone().negate(), 1.55); a.g1.rate = 10; say('gate', { p: me.pos.clone(), big: 0.7 }); }
        if (a.t < 0.28) { vel.x = fwd.x * 4.4; vel.z = fwd.z * 4.4; if (a.t > 0.12) veilWant = 1; }
        else if (!a.done.go) {
          a.done.go = true; gates.shut(a.g1, 8);
          const at = spot(a.to ?? 'side'), T2 = tPos();
          yaw = Math.atan2(T2.x - at.x, T2.z - at.z); fwdOf(yaw, fwd);
          me.pos.copy(at).addScaledVector(fwd, -1.0); me.pos.y = ground(me.pos.x, me.pos.z); vel.set(0, 0, 0); grounded = true; hover = 0;
          settleFeet(); body.settle();
          a.g2 = gates.open(bodyAt(0, 1.25, 0.2), fwd.clone(), 1.55); a.g2.rate = 10; a.g2.flash = 1; motes(mid(), 10, 0.6, 1.5); ripple(me.pos, 0.35);
          say('step', { p: me.pos.clone() });
        } else {
          veilWant = a.t < 0.36 ? 1 : 0;
          if (a.t < 0.6) { vel.x = fwd.x * 4.4; vel.z = fwd.z * 4.4; }
          if (a.t >= a.dur) { gates.shut(a.g2, 8); if (a.then) begin(a.then); else end(0.05); }
        }
        break;
      }
      // ---- too near him: the back of his hand ----
      case 'backhand': {
        faceT(a.t < 0.2 ? 14 : 2);
        const u = a.t / a.dur;
        if (u < 0.34) { W.armR = { at: [0.28, 1.5, 0.28], bend: [-0.4, -0.8, -0.4] }; W.chest = [0, 26, 0]; snap = 16; }
        else { const k = smooth(u, 0.34, 0.48); W.armR = { at: [lerp(0.28, -0.82, k), 1.4, lerp(0.28, 0.2, k)], bend: [-0.4, -0.8, -0.4] }; W.chest = [0, lerp(26, -30, k), 0]; snap = 24; }
        if (once('hit', a.dur * 0.42)) { const c = bodyAt(-0.2, 1.3, 1.5, V()); const hit = entities.harm({ kind: 'blow', at: c, r: 2.6, amount: 16, dir: fwdOf(yaw, V()), push: 26, lift: 7, from: me, falloff: false }); if (hit.length) { sparks(c, 12, 9, 3); shake = Math.max(shake, 0.5); say('clang', { p: c.clone(), big: 0.8 }); } say('swing', { p: c.clone() }); }
        if (a.t >= a.dur) end();
        break;
      }
      // ---- his heel on the ground: a ring out along it, to be jumped ----
      case 'stomp': {
        faceT(3);
        const u = a.t / a.dur;
        a.lift = u < 0.4 ? smooth(u, 0.05, 0.3) : 1 - smooth(u, 0.4, 0.47);
        W.hips = [0.04, u > 0.42 && u < 0.6 ? -0.08 : 0, 0];
        if (once('down', a.dur * 0.46)) { const p = bodyAt(-0.12, 0, 0.25, V()); p.y = ground(p.x, p.z); shock(p, 15, 19, 16); dust(p, 10, 2.5); sparks(p, 16, 9, 5); shake = Math.max(shake, 0.7); say('boom', { p: p.clone(), big: 0.9 }); if (ruin) ruin.blast(p.clone().setY(p.y + 0.5), 3, 0.5); }
        if (a.t >= a.dur) { a.lift = 0; end(); }
        break;
      }
      // ---- his chains: his hand out, and shut ----
      case 'chains': {
        faceT(8);
        const k = smooth(a.t, 0, 0.25), shut = a.t > 0.75 ? 1 : 0;
        W.armR = { at: [-0.25, 1.5, lerp(0.1, 0.7, k)], bend: [-1, -0.5, 0] }; handAsk.R = { kind: shut ? 'grip' : 'palm', dir: shut ? [1, 0, 0] : [0, 0, 1] };
        if (once('cast', 0.15)) chains.cast(arms >= 2 ? 8 : 6);
        if (a.t >= a.dur) end();
        break;
      }
      // ---- his hand on them: lifted by the collar, and thrown through a seal, to come out where his treasury waits.
      // (Another that can be held, Mahoraga, is not lifted: he is held where he stands, a seal is opened behind him,
      // and he is sent through it.) ----
      case 'seize': {
        fwdOf(yaw, fwd);
        const P = preyOf(), w = walkerOf(), big = foe !== you, tall = big ? foe.height ?? 2 : 2, off = big ? tall * 0.5 : 1.0;
        if (!P || !w) { end(0.1); break; }
        if (a.stage === 'reach') {
          faceT(16);
          W.armL = { at: [0.16, 1.5, 0.78], bend: [1, -0.5, 0] }; handAsk.L = { kind: 'palm', dir: [0, 0, 1] }; W.chest = [10, 14, 0]; snap = 18;
          const near = 2.4 + (big ? foe.radius ?? 1 : 0);
          if (a.t < 0.34 && d > near - 0.6) { vel.x = fwd.x * 21; vel.z = fwd.z * 21; }
          if (a.t > 0.1 && d < near && Math.abs(T.y - me.pos.y) < 2.8 && !P.felled && (!P.held || chains.holds === P)) {
            // (in his chains already, they are his: the chains go, and his hand has them)
            if (chains.holds === P ? Boolean(chains.handOver()) : P.hold(me)) {
              a.stage = 'hold'; a.s = 0; heldP = P; grabLock = !big; chains.clear();
              a.pm = tMid(V()); a.pv = V(); sparks(a.pm, 12, 6, 2); shake = Math.max(shake, 0.4); say('bound', { p: a.pm.clone() });
            } else { sparks(tMid(V()), 10, 7, 2); say('clang', { p: mid(), big: 0.6 }); begin('flinch'); }
          } else if (a.t > 0.55) end(0.1);
          break;
        }
        a.s += dt;
        const hand = palmL;
        if (a.stage === 'hold') {
          const up = smooth(a.s, 0, 0.3), back = smooth(a.s, 0.5, 0.74);
          handAsk.L = { kind: 'grip', dir: [1, 0, 0] }; snap = 11;
          if (!big) {
            // (at his arm's length, over his head: they hang from his hand, and swing as he moves them; then his arm is drawn back)
            W.armL = { at: [lerp(0.2, 0.34, up) + 0.2 * back, lerp(1.5, 2.2, up) - 0.2 * back, lerp(0.75, 0.45, up) - 0.75 * back], bend: [1, -0.4, -0.3] };
            W.chest = [-6 * up, 14 - 44 * back, 0]; W.head = [-10 * up, 0, 0];
            a.pv.addScaledVector(tmp3.copy(hand).setY(hand.y - 0.62).sub(a.pm), 90 * dt).multiplyScalar(Math.exp(-dt * 9)); a.pv.y -= 6 * dt; a.pm.addScaledVector(a.pv, dt);
            tmp3.copy(a.pm).sub(hand); if (tmp3.length() > 0.78) a.pm.copy(hand).addScaledVector(tmp3.normalize(), 0.78);
            carry.on = true; carry.want.setFromUnitVectors(UP, tmp3.copy(hand).sub(a.pm).normalize());
            w.feet.set(a.pm.x, a.pm.y - off, a.pm.z); w.vel.set(0, 0, 0); w.grounded = false; w.flying = false;
          } else {
            // (his hand out at him, shut: held where he stands; then drawn back, to send him)
            W.armL = { at: [0.2 + 0.25 * back, 1.6, 0.8 - 0.9 * back], bend: [1, -0.4, -0.3] }; W.chest = [0, 14 - 40 * back, 0];
            w.vel.set(0, 0, 0);
          }
          if (a.s > 0.12 && !a.g1) {
            a.g1 = big ? gates.open(V(P.pos.x + fwd.x * (2.2 + tall * 0.4), P.pos.y + off, P.pos.z + fwd.z * (2.2 + tall * 0.4)), fwd.clone().negate(), Math.max(1.9, tall * 0.7)) : gates.open(bodyAt(0, 2.0, 6.5), fwd.clone().negate(), 1.9);
            a.g1.rate = 5; say('gate', { p: a.g1.p.clone(), big: 1 });
          }
          if (a.s > 0.2 && !a.g2) trap(a, 0.76 - 0.2 + 0.24 + 0.1);
          if (a.s >= 0.76) { a.stage = 'throw'; a.s = 0; a.p0 = a.pm.clone(); flare(1.7); say('swing', { p: a.pm.clone(), big: 1 }); }
        } else if (a.stage === 'throw') {
          // (and thrown: slowly, then fast, head first, into the seal)
          W.armL = { at: [0.1, 1.85, 0.9], bend: [1, -0.4, -0.3] }; W.chest = [10, 24, 0]; snap = 24; handAsk.L = { kind: 'palm', dir: [0, 0.2, 1] };
          const u = clamp(a.s / 0.24, 0, 1), uu = u * u, was = tmp3.copy(a.pm);
          a.pm.copy(a.p0).lerp(a.g1.p, uu); if (!big) a.pm.y += 0.5 * Math.sin(Math.PI * uu);
          if (!big) { carry.on = true; carry.want.setFromUnitVectors(UP, tmp2.copy(a.g1.p).sub(a.p0).normalize()); }
          streaks.add(was, a.pm, big ? 1.2 : 0.5, 0.9);
          w.feet.set(a.pm.x, a.pm.y - off, a.pm.z); w.vel.set(0, 0, 0); w.grounded = false; w.flying = false;
          if (u >= 1) {
            // (through: and out of the other, where what he has made ready is)
            const g1 = a.g1, g2 = a.g2;
            g1.flash = 1; g2.flash = 1; sparks(g1.p, 16, 9, 2); if (!big) white = Math.max(white, 0.4); shake = Math.max(shake, 0.5);
            // (through a seal and out of another: the place between is not whole for a moment)
            ripple(g2.p, 0.7); shatter(g2.p, 5.5, 0.9); instant(g2.p, 0.07, 0.9, g2.p.clone().sub(g1.p).normalize(), 0.6);
            a.pm.copy(g2.p).addScaledVector(g2.n, 1.1 + (big ? off : 0)); w.feet.set(a.pm.x, a.pm.y - off, a.pm.z);
            P.release(me); heldP = null; grabLock = false;
            w.vel.copy(g2.n).multiplyScalar(a.out); w.grounded = false; w.flying = false; w.air = 0;
            if (!big) { carry.want.setFromUnitVectors(UP, g2.n); carry.hold = 0.22; }
            sparks(g2.p, 16, 9, 2); say('step', { p: g2.p.clone() });
            later(0.5, () => { gates.shut(g1); gates.shut(g2); });
            a.stage = 'after'; a.s = 0;
          }
        } else {
          W.armL = { at: [0.34, 1.05, 0.1], bend: [0.4, -0.3, -1] };
          if (a.s > 0.3) end(0.05);
        }
        break;
      }
      // ---- his kingdom: his hands lifted, and it is raised about them ----
      case 'realm': {
        guard = Math.max(guard, 0.1); faceT(4);
        const k = smooth(a.t, 0, 0.9);
        W.armR = { at: [lerp(-0.33, -0.8, k), lerp(1.0, 1.85, k), 0.15], bend: [-0.3, -1, -0.2] }; W.armL = { at: [lerp(0.33, 0.8, k), lerp(1.0, 1.85, k), 0.15], bend: [0.3, -1, -0.2] };
        handAsk.R = { kind: 'palm', dir: [0, 1, 0.2] }; handAsk.L = { kind: 'palm', dir: [0, 1, 0.2] }; W.chest = [-10 * k, 0, 0]; W.head = [-16 * k, 0, 0];
        if (once('word', 0.1)) { hud?.words(['Behold Uruk.'], 0, ['boom']); say('pin', { p: mid() }); }
        if (once('start', 0.55)) { domStart(); flare(2.4); spike(me.pos, 40, 2.4, 1.0); ripple(me.pos, 1); instant(mid(V()), 0.1); invert(0.07); hud?.words(['Behold Uruk.'], 1, ['boom']); }
        if (once('quiet', 2.5)) hud?.quiet();
        if (a.t >= a.dur) end(0.05);
        break;
      }
      // ---- hurt enough: another pair of arms out of his back ----
      case 'sprout': {
        guard = 0.5; faceT(4);
        const k = smooth(a.t, 0, 0.4) * (1 - smooth(a.t, 0.5, 0.8));
        W.hips = [0, -0.14 * k, 0]; W.chest = [20 * k, 0, 0]; W.head = [16 * k, 0, 0];
        if (once('out', 0.5)) { sproutTo(a.n); hud?.words([['', 'Four hands.', 'Six hands.', 'Eight hands.'][arms]], 1, ['boom']); }
        if (once('quiet', 1.15)) hud?.quiet();
        if (a.t >= a.dur) end(0.05);
        break;
      }
      // ---- brought to half: what he can take is more than it was, and two arms more ----
      case 'ascend': {
        guard = 0.5; faceT(4);
        if (once('word', 0.2)) { hud?.words(['Two parts god.'], 0, ['boom']); say('pin', { p: mid() }); }
        const k = smooth(a.t, 0.2, 1.0) * (1 - smooth(a.t, 1.3, 1.7)), up = smooth(a.t, 1.35, 1.9);
        W.hips = [0, -0.16 * k, 0]; W.chest = [22 * k - 8 * up, 0, 0]; W.head = [18 * k - 12 * up, 0, 0];
        if (once('draw', 1.35)) { ripple(mid(V()), 1); instant(mid(V()), 0.12); invert(0.09); shatter(bodyAt(0, 2.4, -1.4, V()), 9, 1.2); phase2 = true; lifeMax = LIFE * SECOND; life = Math.max(life, 1); hud?.two(true); hud?.name(HP_NAME2); hud?.words(['Two parts god.'], 1, ['boom']); sproutTo(Math.max(2, arms + 1)); ring(me.pos, 0.5, 16, 0.7); spike(me.pos, 48, 3, 1.1); flare(2.6); shock(me.pos, 12, 20, 0); white = Math.max(white, 0.4); say('bang', { p: me.pos.clone() }); }
        if (phase2 && a.t < 2.6) life = Math.min(lifeMax, life + (lifeMax / 1.1) * dt);
        if (once('full', 2.6)) { life = lifeMax; hud?.quiet(); }
        if (a.t >= a.dur) end(0.05);
        break;
      }
      // ---- three strokes, each throwing a crescent on ahead of it ----
      case 'slash3': {
        const at = [0.3, 0.62, 0.98], i = a.t < at[0] + 0.16 ? 0 : a.t < at[1] + 0.16 ? 1 : 2, s = a.t - at[i];
        faceT(s < 0 ? 12 : 2);
        // (he comes on, a long step before each)
        if (s < -0.03 && s > -0.26 && d > 3.2) { fwdOf(yaw, fwd); vel.x = fwd.x * 18; vel.z = fwd.z * 18; }
        const dir = i === 1 ? -1 : 1, th = lerp(-2.0, 2.1, ease((s + 0.07) / 0.14)) * dir;
        if (i < 2) swingAt(th, i === 0 ? 0.3 : -0.3);
        else { const k = ease((s + 0.08) / 0.15); bladeW = [0, lerp(1, -0.45, k), lerp(-0.35, 0.9, k)]; XW.A1R = { at: [-0.16, lerp(2.3, 1.05, k), lerp(0.05, 0.7, k)], bend: [-0.6, -0.5, -0.6] }; xsnap = 22; bladeSnap = 26; }
        W.chest = [i === 2 ? lerp(-10, 16, ease((s + 0.08) / 0.15)) : 4, i === 2 ? 0 : -th * 10, 0];
        if (once('s' + i, at[i])) {
          strike(3.7, 16, 13, 5, 2.6);
          const from = bodyAt(0, 1.25, 1.2, V()), to = lead(from, 38, 0.5, V()).sub(from); if (Math.hypot(to.x, to.z) < 2) fwdOf(yaw, to); to.y = clamp(to.y, -4, 4);
          wave(from, to, i === 2 ? 5.5 : 6, i === 2 ? Math.PI / 2 : i === 0 ? 0.3 : -0.3, { hurt: 13, speed: 38 });
          say('swing', { p: from.clone(), big: 1 }); shake = Math.max(shake, 0.22);
        }
        // (and on, as often as not, into another)
        if (a.t >= a.dur) { if (Math.random() < 0.5 && flatTo(foe) < 9) begin(Math.random() < 0.5 ? 'cleave' : 'whirl'); else end(); }
        break;
      }
      // ---- stroke on stroke, six of them, coming on; and one from overhead to end it ----
      case 'flurry': {
        const n = 6, t0 = 0.2, gap = 0.16, i = clamp(Math.floor((a.t - t0 + 0.07) / gap), 0, n - 1), s = a.t - (t0 + i * gap);
        faceT(8); fwdOf(yaw, fwd);
        a.rolls ??= Array.from({ length: n }, () => rnd(0.7));
        if (a.t < t0 + n * gap) {
          if (d > 2.8) { vel.x = fwd.x * 9; vel.z = fwd.z * 9; }
          const th = lerp(-1.7, 1.7, ease((s + 0.06) / 0.11)) * (i % 2 ? -1 : 1);
          swingAt(th, a.rolls[i]); W.chest = [6, -th * 12, 0];
          if (once('f' + i, t0 + i * gap)) {
            strike(3.3, 9, 5, 2, 2.4);
            if (i % 2 === 0) { const from = bodyAt(0, 1.25, 1.2, V()), to = lead(from, 38, 0.4, V()).sub(from).setY(0); if (to.lengthSq() < 1) to.copy(fwd); wave(from, to, 4.2, a.rolls[i], { hurt: 9, speed: 38, life: 0.9 }); }
            say('swing', { p: mid(), big: 0.6 });
          }
        } else {
          const k = ease((a.t - (t0 + n * gap) - 0.1) / 0.12);
          bladeW = [0, lerp(1, -0.5, k), lerp(-0.4, 0.86, k)]; XW.A1R = { at: [-0.12, lerp(2.3, 1.0, k), lerp(0.0, 0.68, k)], bend: [-0.7, -0.4, -0.6] }; W.chest = [lerp(-10, 22, k), 0, 0]; xsnap = 22; bladeSnap = 26;
          if (once('last', t0 + n * gap + 0.2)) { const p = bodyAt(0, 0, 2.4, V()); p.y = ground(p.x, p.z) + 0.4; burst(p, 3.2, { hurt: 20, push: 18, lift: 9, power: 0.7, dig: true, phen: 'sickle' }); wave(tmp2.copy(p).setY(p.y + 2), fwd, 6, Math.PI / 2, { hurt: 14, speed: 40 }); shake = Math.max(shake, 0.6); }
        }
        if (a.t >= a.dur) end();
        break;
      }
      // ---- across the ground to them at a bound, and one stroke up through them ----
      case 'lunge': {
        fwdOf(yaw, fwd);
        if (a.t < 0.2) { faceT(14); bladeW = [-0.5, -0.3, -0.8]; XW.A1R = { at: [-0.6, 1.2, -0.4], bend: [-1, -0.3, -0.5] }; W.chest = [14, -20, 0]; W.hips = [0, -0.14, 0]; if (a.t > 0.06 && d > 3) { vel.x = fwd.x * 32; vel.z = fwd.z * 32; } }
        else { const k = ease((a.t - 0.2) / 0.12); swingAt(lerp(-1.9, 1.6, k), 0.9); W.chest = [0, lerp(-20, 22, k), 0]; }
        if (once('hit', 0.27)) { strike(3.9, 16, 14, 7, 2.6); wave(bodyAt(0, 1.3, 1.2, V()), fwd, 5.5, 0.9, { hurt: 13, speed: 40 }); say('swing', { p: mid(), big: 1 }); shake = Math.max(shake, 0.3); }
        if (a.t >= a.dur) end();
        break;
      }
      // ---- from overhead: it runs out along the ground ----
      case 'cleave': {
        faceT(a.t < 0.45 ? 9 : 0.5);
        const up = smooth(a.t, 0, 0.32), dn = ease((a.t - 0.46) / 0.11);
        bladeW = [0, lerp(lerp(0.6, 1, up), -0.5, dn), lerp(lerp(0.2, -0.5, up), 0.86, dn)];
        XW.A1R = { at: [-0.12, lerp(lerp(1.9, 2.32, up), 1.0, dn), lerp(lerp(0.1, -0.05, up), 0.7, dn)], bend: [-0.7, -0.4, -0.6] }; xsnap = dn > 0 ? 24 : 14; bladeSnap = 24;
        W.chest = [lerp(-12 * up, 26, dn), 0, 0]; W.hips = [0, -0.14 * dn, 0];
        if (a.t < 0.45 && d > 4.5) { fwdOf(yaw, fwd); vel.x = fwd.x * 9; vel.z = fwd.z * 9; }
        if (once('hit', 0.56)) {
          const p = bodyAt(0, 0, 2.6, V()); p.y = ground(p.x, p.z) + 0.4; fwdOf(yaw, fwd);
          burst(p, 3.6, { hurt: 22, push: 18, lift: 9, power: 0.8, dig: true, phen: 'sickle' });
          wave(tmp2.copy(p).setY(p.y + 2.2), fwd, 7, Math.PI / 2, { hurt: 15, speed: 42, life: 1.3 });
          const f2 = fwd.clone();
          for (let k = 1; k <= 6; k++) { const q = V().copy(p).addScaledVector(f2, k * 3.4); later(k * 0.04, () => { q.y = ground(q.x, q.z) + 0.3; burst(q, 1.9, { hurt: 13, push: 10, lift: 8, power: 0.5, quiet: k % 2 === 1, phen: 'sickle' }); }); }
          shake = Math.max(shake, 0.8);
        }
        if (a.t >= a.dur) end();
        break;
      }
      // ---- he turns, his blade out: and crescents are thrown all round ----
      case 'whirl': {
        const sp = smooth(a.t, 0.18, 0.28) * (1 - smooth(a.t, 0.8, 0.95));
        if (a.t < 0.18) faceT(10); else yaw += dt * 19 * sp;
        bladeW = [-0.9, 0.05, 0.35]; bladeSnap = 18; XW.A1R = { at: [-0.78, 1.45, 0.12], bend: [-0.3, -0.9, -0.3] }; xsnap = 18; W.hips = [0, -0.06, 0];
        for (const [key, at] of [['a', 0.3], ['b', 0.52], ['c', 0.74]]) if (once(key, at)) {
          const c = mid(V()); const hit = entities.harm({ kind: 'blow', phenomenon: 'sickle', at: c, r: 4.6, amount: 14, push: 16, lift: 6, from: me, falloff: false }); if (hit.length) sparks(c, 12, 10, 3);
          const n = 5, a0 = Math.random() * TAU;
          for (let i = 0; i < n; i++) { const an = a0 + (i / n) * TAU; wave(V(me.pos.x + Math.sin(an) * 1.5, me.pos.y + 1.2, me.pos.z + Math.cos(an) * 1.5), V(Math.sin(an), 0, Math.cos(an)), 4.5, rnd(0.3), { hurt: 11, speed: 30, life: 1.0 }); }
          say('swing', { p: c, big: 1 });
        }
        if (a.t >= a.dur) end();
        break;
      }
      // ---- he goes up: and the sky is full of seals ----
      case 'storm': {
        faceT(4); guard = Math.max(guard, 0.05);
        if (once('rise', 0)) { hover = 1; hoverY = Math.max(ground(me.pos.x, me.pos.z), T.y) + 8; grounded = false; vel.y = 9; say('rise', { p: me.pos.clone() }); a.next = 1.5; a.took = 0; }
        const k = smooth(a.t, 0.2, 1.1), out = 1 - smooth(a.t, 6.6, 7.2);
        W.armR = { at: [-0.85 * k * out - 0.33 * (1 - k * out), lerp(1.0, 1.75, k * out), 0.05], bend: [-0.2, -1, -0.2] }; W.armL = { at: [0.85 * k * out + 0.33 * (1 - k * out), lerp(1.0, 1.75, k * out), 0.05], bend: [0.2, -1, -0.2] };
        W.chest = [-10 * k, 0, 0]; W.head = [8 * k, 0, 0]; handAsk.R = { kind: 'palm', dir: [0, 0.6, 0.8] }; handAsk.L = { kind: 'palm', dir: [0, 0.6, 0.8] };
        bladeW = [-0.3, 0.9, 0.2];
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
        fwdOf(yaw, fwd);
        const lanesN = a.lanes ?? 1, fallAt = PART.rise + PART.hold;
        if (once('rise', 0)) { hover = 1; hoverY = ground(me.pos.x, me.pos.z) + 5.5; grounded = false; vel.y = 8; a.took = 0; a.stage = 'rise'; say('rise', { p: me.pos.clone() }); hud?.words(['Heaven from earth.'], 0, ['boom']); }
        if (a.t < fallAt) {
          const up = smooth(a.t, 0, PART.rise), hk = clamp((a.t - PART.rise) / PART.hold, 0, 1);
          bladeW = [0, 1, -0.12]; XW.A1R = { at: [-0.12, lerp(2.0, 2.34, up), -0.02], bend: [-0.8, -0.3, -0.5] }; W.chest = [-12 * up, 0, 0]; W.head = [-10 * up, 0, 0];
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
            // (as he holds it up the light of him beats: a little, then more, and faster and faster)
            a.beat = (a.beat ?? 0.6) - dt; if (a.beat <= 0) { a.beat = lerp(0.6, 0.13, hk); flare(1.2 + 1.3 * hk); white = Math.max(white, 0.04 + 0.12 * hk); spike(bladeTip, 8 + 26 * hk, 0.4 + 0.9 * hk, 0.18); if (hk > 0.18) { instant(bladeTip, lerp(0.04, 0.08, hk), 0.85); ripple(bladeTip, 0.12 + 0.35 * hk); } }
            if (hk > 0.75 && !a.done.quiet) { a.done.quiet = true; hud?.quiet(); }
          }
        } else {
          // (and it comes down: once; or, the second time, three, one after another)
          a.stage = 'fall';
          const s = a.t - fallAt, k = ease(s / 0.13);
          bladeW = [0, lerp(1, -0.55, k), lerp(-0.12, 0.84, k)]; XW.A1R = { at: [-0.12, lerp(2.34, 1.0, k), lerp(-0.02, 0.7, k)], bend: [-0.8, -0.3, -0.5] }; W.chest = [lerp(-12, 24, k), 0, 0]; xsnap = 26; bladeSnap = 30;
          pillar.material.uniforms.uK.value = Math.max(0, 1 - s * 5); if (s > 0.2) pillar.visible = false;
          for (let i = 0; i < lanesN; i++) if (once('p' + i, fallAt + 0.1 + i * 0.42)) { part(i); lanes[i].fade = true; }
          if (s > 0.1 + (lanesN - 1) * 0.42 + 0.3) { hover = 0; darkWant = 0; }
          if (s > 0.1 + (lanesN - 1) * 0.42 + 0.5) { for (const L of lanes) L.fade = true; end(1.1); }
        }
        break;
      }
      default: end(0.2);
    }
  }

  // ===================================================================================== how he stands
  function stance(dt) {
    const br = Math.sin(t * 1.1), sp = Math.hypot(vel.x, vel.z), going = grounded && sp > 0.5 ? clamp(sp / WALK, 0, 1.6) : 0, s = Math.sin(gait * TAU);
    snap = 9; bladeSnap = 10; xsnap = 10; handAsk.R = handAsk.L = null;
    // (his other arms: each held as it is held, breathing; his blade up at his right)
    for (let i = 0; i < XA.length; i++) { const key = XA[i], r = XIDLE[key]; XW[key].at = [r.at[0], r.at[1] + 0.012 * Math.sin(t * 1.1 + i * 1.3), r.at[2]]; XW[key].bend = r.bend; }
    bladeW = [-0.24, 0.93, -0.2];
    W.hips = [0.01 * s * going, -0.035 * going, 0]; W.hipTurn = [0, 3 * s * going, 0]; W.spine = [-1, 0, 0]; W.chest = [-4 + 0.9 * br, -3 * s * going, 0]; W.neck = [-2, 0, 0]; W.head = [-6, 0, 0];
    feetAt = [[0.13, 0.03], [-0.13, -0.04]];
    // (his own arms folded, his chin up: whatever his other hands are doing)
    W.armR = { at: [0.13, 1.34 + 0.006 * br, 0.2], bend: [-1, -0.7, 0.2] }; W.armL = { at: [-0.15, 1.29 + 0.006 * br, 0.235], bend: [1, -0.7, 0.2] };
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
    veil += (veilWant - veil) * Math.min(1, dt * (veilWant > veil ? 16 : 14)); body.own.uGone.value = Math.max(gone, veil > 0.02 ? veil : 0);
    glowK += (glowWant - glowK) * Math.min(1, dt * 4); body.own.uLight.value.setRGB(1.0 * glowK, 0.8 * glowK, 0.4 * glowK);
    body.root.visible = true;
    // (both hands on it, when it is held so: his left a way down its grip from his right)
    // (his other arms: sprung to where they are wanted; each pair no larger than it has grown; reached as his own are)
    { const k2 = xsnap, d2 = 2 * k2 * 0.8; for (const key of XA) for (const part of ['at', 'bend']) { const c = XP[key][part], v = XV[key][part], w = XW[key][part]; for (let q = 0; q < n; q++) for (let i = 0; i < 3; i++) { v[i] += (k2 * k2 * (w[i] - c[i]) - d2 * v[i]) * h; c[i] += v[i] * h; } } }
    const limbs = [];
    for (let i = 0; i < 3; i++) for (const S2 of ['L', 'R']) { const key = `A${i + 1}${S2}`; body.bones[key + 'Arm'].scale.setScalar(Math.max(0.001, armK[i])); if (armK[i] > 0.03) limbs.push({ upper: key + 'Arm', lower: key + 'Fore', end: key + 'Hand', at: XP[key].at, bend: XP[key].bend }); }
    body.pose({
      dt, at, yaw, hips: P.hips, hipTurn: P.hipTurn, spine: P.spine, chest: P.chest, neck: P.neck, head: P.head,
      armL: { at: P.armL.at, bend: P.armL.bend }, armR: { at: P.armR.at, bend: P.armR.bend }, limbs,
      legL: { at: feet[0].at, bend: [0.15, 0, 1] }, legR: { at: feet[1].at, bend: [-0.15, 0, 1] },
    });
    fwdOf(yaw, dFwd); leftOf(yaw, dSide);
    for (const S2 of ['R', 'L']) {
      const hh = handAsk[S2], out = S2 === 'R' ? palmR : palmL;
      if (hh) body.hand(S2, hh.kind, dDir.set(0, 0, 0).addScaledVector(dSide, hh.dir[0]).addScaledVector(UP, hh.dir[1]).addScaledVector(dFwd, hh.dir[2]), out); else body.palmAt(S2, out);
    }
    // ---- his blade: in his right hand, pointing as it is wanted to, eased there ----
    if (body.bident) {
      bladeShow = armK[0];
      const bm = body.bident.mesh; bm.visible = bladeShow > 0.02 && veil < 0.6;
      if (bladeShow > 0.02) {
        const wl = Math.hypot(bladeW[0], bladeW[1], bladeW[2]) || 1;
        for (let i = 0; i < 3; i++) bladeP[i] += (bladeW[i] / wl - bladeP[i]) * Math.min(1, dt * bladeSnap);
        bladeDir.set(0, 0, 0).addScaledVector(dSide, bladeP[0]).addScaledVector(UP, bladeP[1]).addScaledVector(dFwd, bladeP[2]).normalize();
        body.at('A1RHand', bm.position); body.at('A1RFore', dMid); bm.position.addScaledVector(dDir.copy(bm.position).sub(dMid).normalize(), 0.07);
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
    props();
    auraFrame(dt);
  }

  // ===================================================================================== moving
  function physics(dt) {
    const g = ground(me.pos.x, me.pos.z);
    // (hung over the ground he is where he means to be sooner than one borne up by anything else)
    if (hover > 0) { vel.y += ((hoverY - me.pos.y) * (floating ? 24 : 7) - vel.y * (floating ? 8.5 : 3.5)) * dt; vel.x *= Math.exp(-dt * 3); vel.z *= Math.exp(-dt * 3); }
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
  // ---- hung over the ground. High, his arms folded, while his treasury does his work; down to their height when his
  // blade is for them; on the ground only to set his heel on it, and when he has just stepped out of a seal. (Under his
  // sky of seals and the Parting he is as high as those put him.) ----
  const OWN_AIR = new Set(['storm', 'parting']), LOW = new Set(['slash3', 'flurry', 'lunge', 'cleave', 'whirl', 'backhand', 'seize', 'rush']), DOWN = new Set(['stomp', 'gatestep', 'reel']);
  function floatFrame(dt) {
    const k = act?.kind, g = ground(me.pos.x, me.pos.z);
    if (OWN_AIR.has(k)) { floating = false; floatH = Math.max(0, me.pos.y - g); return; }
    const want = DOWN.has(k) ? 0 : LOW.has(k) ? FLOAT_LOW : phase2 ? FLOAT_HIGH2 : FLOAT_HIGH;
    if (want === 0) floatH = Math.min(floatH, Math.max(0, me.pos.y - g));
    floatH += (want - floatH) * Math.min(1, dt * (want === 0 ? 9 : want < floatH ? 6 : 1.7));
    if (want === 0 && floatH < 0.1) { if (floating) { floating = false; hover = 0; } floatH = 0; return; }
    floating = true; hover = 1; grounded = false;
    // (over the ground under him; and, when he has come down for them, no lower than they are)
    hoverY = Math.max(g, LOW.has(k) ? tPos().y - 0.3 : -1e9) + floatH + 0.2 * Math.sin(t * 1.25) * Math.min(1, floatH);
  }
  function walkToward(T, speed, dt) {
    const to = tmp3.set(T.x - me.pos.x, 0, T.z - me.pos.z); if (to.lengthSq() < 1e-4) return; to.normalize().multiplyScalar(speed);
    if (grounded || floating) { vel.x += (to.x - vel.x) * Math.min(1, dt * (floating ? 9 : 20)); vel.z += (to.z - vel.z) * Math.min(1, dt * (floating ? 9 : 20)); }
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
    me.pos.copy(at); yaw = Math.atan2(caster.x - at.x, caster.z - at.z); vel.set(0, 0, 0); grounded = true; hover = 0; act = null; floatH = 0; floating = false; spaceClear();
    life = LIFE; lifeMax = LIFE; phase2 = false; bladeShow = 0; rageSeen = 0; stormSeen = false; gone = 0; hitK = 0; guard = 0; dark = darkWant = 0;
    arms = 0; armK.fill(0); ch.bow = 1.5; ch.spear = 2.4; ch.tab = 3; ch.mace = 2; ch.shield = 0; dom.seen = 0; ambT = 1; snareT = 5; grabLock = false;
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
    if (t >= BEAT.word && t < BEAT.loose) hud?.words(['Kneel.'], 1, ['boom']);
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
    dropHeld(); phase = 'fall'; t = 0; act = null; hover = 0; viewWant = 0; cineFov = 0; veilWant = 0; darkWant = 0; me.alive = false; entities.remove(me); life = 0;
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
    dropHeld(); phase = 'depart'; t = 0; act = null; hover = 0; viewWant = 0; cineFov = 0; darkWant = 0; me.alive = false; entities.remove(me); body.root.visible = true;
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
    get locked() { return lockK || (grabLock && foe === you); },
    /** Whoever plays, in his hand: { lean } how they lie, turned so about their middle; null when he has not got them. */
    get carried() { return carry.k > 0.002 ? carry : null; },
    /** Whether whoever plays is in his chains: kept where they stand, and on the ground. */
    get chained() { return chains.bound > 0 && foe === you; },
    get pace() { return 1; }, get fov() { return fovShown; },
    get shake() { return foe === you ? shake : shake * 0.6 * Math.max(0, 1 - camera.position.distanceTo(me.pos) / 32); }, get white() { return foe === you ? white : 0; },
    /** Space, as he bends it (main.js gives these to the page): a ring of it going out; the place broken like glass;
     * the day turned about; the instant held, in his colours. */
    get shockAt() { return bent.at; }, get shockR() { return bent.r1 * ease(Math.min(1, bent.t / bent.life)); },
    get shockP() { return bent.t < bent.life ? bent.p * (1 - bent.t / bent.life) ** 2 * Math.max(0, 1 - camera.position.distanceTo(bent.at) / 140) : 0; },
    get crack() { return crackS.amt > 0.001 ? crackS : null; },
    get neg() { return negK; },
    get frame() { return held3.left > 0 ? held3 : null; },
    /** How dim the day is by what he does (his sky full of seals; the Parting), 0 to 1. */
    get dark() { return Math.max(dark, dom.dark); },
    /** What colour the dimmed day is: gold under his kingdom, lapis under his sky of seals and his Parting. */
    get tint() { return dom.dark > dark ? [0.62, 0.42, 0.13, 0.4] : [0.09, 0.13, 0.44, 0.24]; },
    /** His kingdom: where it is, how wide, how far risen. */
    get realm() { return dom.on ? { centre: dom.C, radius: REALM_R, k: dom.k, live: dom.live } : null; },
    get at() { return me.pos; },
    view,
    get debug() { return { foe: foe === you ? 'you' : foe.name, phase, act: act ? `${act.kind} ${act.t.toFixed(2)}` : '-', life: Math.round(life), y: +me.pos.y.toFixed(2), grounded, two: phase2, arms, realm: dom.on ? +dom.t.toFixed(1) : 0, has: grabLock, stage: act?.stage ?? '', shots: shots.length, gates: gates.list.filter((g) => g.on).length, bound: +chains.bound.toFixed(1), veil: +veil.toFixed(2) }; },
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
    /** What he has thrown that is in the air now and not held, for whatever would catch it (sky.js): each where it is, taken (it stops, and is his no longer), carried, and sent on. */
    get flying() {
      const out = [];
      for (const s of shots) {
        if (s.st !== 'fly' || s.caught || s.dead) continue;
        out.push(s.thing ??= {
          get p() { return s.p; }, col: [1.7, 1.25, 0.4], big: s.heavy ? 2.4 : 1.2,
          seize() { if (s.st !== 'fly' || s.caught) return false; s.caught = true; s.speed0 = s.speed; s.speed = 0; s.turned = true; s.range = 1e9; s.hits?.clear?.(); return true; },
          carry(p) { s.p.copy(p); },
          loose(way, speed) { s.caught = false; if (way) s.d.copy(way).normalize(); s.speed = Math.max(s.speed0 ?? 70, speed ?? 0) * 1.1; s.far = 0; s.range = 240; },
        });
      }
      return out;
    },
    marks() { return me.alive && body && veil < 0.6 ? [body.at('Hips', V()), body.at('Chest', V()), body.at('Head', V())] : []; },
    /** (for trying it: what he does next) */
    force(kind, o = {}) { if (phase === 'fight') { if (kind === 'seen') dom.seen = 2; else if (kind === 'realm') { dom.seen = phase2 ? 2 : 1; begin('realm'); } else if (kind === 'parting') begin('parting', { lanes: 1, stage: 'rise', ...o }); else if (kind === 'second') { life = LIFE * 0.5; takes({ kind: 'slash', amount: 1 }); } else begin(kind, o); } },
    set still(v) { still = Boolean(v); },
    /** (for trying it: straight to the fight, there) */
    skip(at, faceTo) { if (!body) return; spawn.copy(at); caster.copy(faceTo); manifest(); phase = 'fight'; me.alive = true; entities.add(me); hud?.show(true); hud?.life(1); },
    clear() {
      me.alive = false; entities.remove(me);
      phase = 'idle'; t = 0; act = null; hover = 0; lockK = false; viewWant = 0; viewT = 0; fovShown = 0; view.k = 0; cineFov = 0; endFor = 0; gone = 0; white = 0; dark = darkWant = 0;
      queue.length = 0; veil = veilWant = 0; me.solid = true; shocks.length = 0;
      dropHeld(); shotsClear(); gates.clear(); chains.clear(); partClear(); domEnd(); dom.seen = 0; arms = 0; armK.fill(0); carry.k = 0; carry.hold = 0;
      for (const k in grip) if (grip[k]) grip[k].visible = false;
      halo.visible = footSeal.visible = false; spikes.length = 0; auraK = 0;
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
      spaceFrame(dt, realDt);
      // (what is drawn as light drawn out behind it, this frame: by whatever of his draws it, in any order)
      streaks.begin();
      frame(dt, realDt);
      streaks.end();
    },
  };
  function frame(dt, realDt) {
    cool = Math.max(0, cool - realDt);
    carry.hold = Math.max(0, carry.hold - realDt); if (carry.hold > 0) carry.on = true;
    carry.k = clamp(carry.k + (carry.on ? realDt * 9 : -realDt * 3), 0, 1); carry.on = false; carry.lean.identity().slerp(carry.want, ease(carry.k));
    shake = Math.max(0, shake - realDt * 2.2); white = Math.max(0, white - realDt * 2.5); hitK = Math.max(0, hitK - dt * 5); guard = Math.max(0, guard - dt);
    dark += (darkWant - dark) * Math.min(1, realDt * (darkWant > dark ? 1.6 : 2.4));
    viewT = clamp(viewT + (viewWant > viewT ? realDt / 0.8 : -realDt / 0.95), 0, 1); view.k = viewT * viewT * (3 - 2 * viewT);
    fovShown += (cineFov - fovShown) * Math.min(1, realDt * 5);
    queueFrame(dt); shotsFrame(dt); chains.frame(dt); gates.frame(dt); marksFrame(dt); ringsFrame(dt); wavesFrame(dt); shocksFrame(dt); partFrame(dt); domFrame(dt); spikesFrame(dt);
    if (!body) return;
    body.own.uHit.value = hitK;
    if (phase === 'ritual') { viewWant = 0; return; }
    if (phase === 'summon') { summonFrame(dt); return; }
    if (phase === 'fall') { fallFrame(dt); return; }
    if (phase === 'depart') { departFrame(dt); return; }
    if (phase !== 'fight') return;
    t += dt;
    body.own.uAnger.value = 0.1 + 0.12 * arms + (phase2 ? 0.2 * smooth(1 - life / lifeMax, 0.4, 0.9) : 0);
    hud?.life(clamp(life / lifeMax, 0, 1));
    if (you.felled) { depart(); return; }
    chooseFoe(dt);
    shrineFrame(dt);
    const h = haste();
    for (const k in coolOf) coolOf[k] -= dt * h;
    glowWant = 0.35 + 0.15 * arms; auraWant = 0.34 + 0.1 * arms;
    stance(dt);
    const T = tPos(), d = flatTo(foe);
    // (they are in his chains: he comes for them and takes them, or the great lance does)
    if (chains.take() && preyOf() && (!act || HASTED.includes(act.kind))) { if (Math.random() < 0.6) begin('gatestep', { to: 'grab', then: 'seize' }); else begin('lance'); }
    if (!act && still) { yaw += wrap(Math.atan2(T.x - me.pos.x, T.z - me.pos.z) - yaw) * Math.min(1, dt * 6); }
    else if (!act) {
      idleFor -= dt;
      // (between one thing and the next there is no more than a breath: he turns to them; from far off he comes
      // nearer; with his blade in a hand, he comes for them)
      yaw += wrap(Math.atan2(T.x - me.pos.x, T.z - me.pos.z) - yaw) * Math.min(1, dt * 7);
      if (arms >= 1 ? d > 4.5 && (phase2 || d > 15) : d > 24) walkToward(T, (arms >= 1 ? STRIDE : WALK) * (1 + 0.08 * arms), dt);
      if (idleFor <= 0 && (grounded || floating)) { idleFor = 0.04 + 0.08 * Math.random(); choose(); }
    }
    if (act?.kind !== 'gatestep') veilWant = 0;
    me.solid = veil < 0.6;
    if (act) actFrame(dt);
    if (!still) ambient(dt);
    armsFrame(dt, still);
    if (act?.kind !== 'parting' && act?.kind !== 'storm' && darkWant > 0) darkWant = 0;
    if (!still) floatFrame(dt); else if (floating) { floating = false; hover = 0; floatH = 0; }
    physics(dt);
    feetFrame(dt);
    dress(dt);
  }
  return api;
}
