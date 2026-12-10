// Sister Lize: called into the meadow as the Divine General is (mahoraga.js), and as much against them.
//
// Held, the words are said, a line at a time, and the last is her name. Let go before it and nothing comes. Hold on,
// and the eye is taken: a line of embers runs out over the ground from their feet to a place ahead, and goes up there
// in ash; and out of the ash a sister walks, slowly, in a black habit gone to ash and to red at its hem, a hood drawn
// down over her eyes and a long veil from it, white hair out of it, red at its ends; her head bowed, her hands joined.
// She stops. Her hands part, and there is a small flame on her palm; she looks at it; and she closes her hands on it,
// as in prayer. "Kindle." Fire goes up in a ring round her, her hem and her hair catch and stay alight, her veil is
// thrown up. Her arms fall open, her head comes up; and then the eye is let go, and she comes for them.
//
// She keeps a vigil, and all she does is flame and ash. She does not run: she glides, upright; and she is never where
// she was: she goes to ash where she stands and comes out of ash behind them, already striking, or about them, at
// one station after another, and from each a cleave of fire and ash is cut across the air at them. Where her flames
// come down the ground burns a while. She casts coals, a handful at a time; she points, and the ground under them is
// marked, and a pillar of fire stands there; she sets her hand to the ground and a line of fire runs out from it; she
// goes up and comes down on them; her right arm takes fire and she is thrown at them, arm first; and close to her,
// all round her goes up at once.
//
// Brought down a way, she joins her hands and her Vigil of Cinders closes over the meadow: a dome of ash, three times
// as wide as the Shrine, a wall of fire at its foot, cinders falling; and in it she is everywhere at once, a step
// through ash and a stroke, over and over, while rings of fire stand up round whoever called her.
//
// What is done to her hurts her and throws her about, for she is light. A cut through her (a Cleave, the Shrine) does
// not take her apart: it hurts, and ash and sparks come off her where it went. Brought down, she falls to her knees,
// burns down, and goes up, and is not there. And if she fells whoever called her, she has done what she came for, and
// goes.
//
//   hold(down, dt, realDt, feet, yaw, aim)   each frame while it is in hand
//   update(dt, realDt)                       each frame, whatever is in hand
//   pace, fov, shake, white, view, locked, charge   what it does to the world and the eye
import * as THREE from 'three';
import { AIR } from './air.js';
import { onlyShown } from './cull.js';
import { loadBody, SCALE, TALL, ANKLE } from './lize-body.js';
import { createStatus } from './entities.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
const wrap = (a) => a - Math.round(a / TAU) * TAU;
const rnd = (s = 1) => (Math.random() - 0.5) * 2 * s;

/** How much she can take; how far ahead she comes (m). */
const LIFE = 10800, AHEAD = 12;
/** The words, and when each is said, held (s); and when it can no longer be taken back. */
const WORDS = ['A sister keeps her vigil…', '…in ash, by one small flame.', 'Lize'];
const SAID = [0.35, 1.2, 2.0], COMMIT = 2.4;
/** Her coming, after the last word (s): the embers go up in ash; she has walked out of it; her hands part; she closes them; she is alight; she stands so; she is let go. */
const BEAT = { pop: 1.05, walk: 3.3, reach: 4.4, pull: 5.7, boom: 6.35, pose: 7.5, free: 9.6 };
/** Her Vigil of Cinders: how wide (m: three times the Shrine's 24), how long it stands, rises and falls (s). */
const DOME_R = 72, DOME_LIVE = 15, DOME_RISE = 1.9, DOME_FALL = 1.7;
/** How fast she falls (m/s²); how fast she runs (m/s). */
const GRAV = 24, RUN = 7.5;
/** The taking of them in the air: how long she turns with them (s), three times round; and how fast they are let go at the ground (m/s). */
const SPIN_FOR = 2.3, SPIN_THROWN = 62;
/** Taken up into the air on her bident: how many times it is put through them at the last, each sooner than the one before. */
const FLURRY_N = 14;
/** The most anything she does shakes the eye, whatever it is and however much of it there is at once. */
const SHAKE_MOST = 1.2;
/**
 * Compline, her arrow: how long she has fire in her hand and about her (s), how long she gathers it between her
 * hands, how long the bow is in opening, and how long she draws (against whoever plays; against another); how long before she looses that it no longer follows whoever plays (s); how fast it flies
 * (m/s); how far from where it comes down anything is caught in it (m), how near takes all of it, and how much of what
 * whoever plays can take that is; how long the place burns after (s); and how much done to her as she draws breaks it.
 */
const BOW_KINDLE = 1.05, BOW_GATHER = 0.9, BOW_RISE = 0.25, BOW_DRAW = 2.4, BOW_DRAW_OTHER = 2.0, BOW_SET = 0.6, SHAFT_SPEED = 135, PYRE_R = 11, PYRE_NEAR = 4, PYRE_TAKES = 0.5, PYRE_BURNS = 9, BOW_BREAKS = 700;
// (her arrow, for whoever plays, with her bident: how long after she has risen before the first (s), and between one and the next)
const COMPLINE_FIRST = 10, COOL_COMPLINE_THEIRS = 26;
const HP_NAME = 'Sister Lize · the Ember Veil', HP_NAME2 = 'Sister Lize · Bident of Vespers';
/** How long each thing she does takes (s; 99: until it is done); how long before she does it again; which are not hurried when she is. */
const DUR = { clutched: 99, compline: 99, aerial: 99, punch: 0.62, kick: 0.66, burst: 0.95, dash: 0.75, throw: 0.95, chain: 1.25, snap: 1.5, dive: 3.2, flick: 1.15, lance: 9, ashstep: 9, cleave: 1.0, stations: 99, barrage: 99, thrust: 0.7, sweep: 0.85, impale: 99, skystep: 99, vault: 99, plunge: 99, skythrow: 99, flurry: 99, chains: 99, rush: 99, slashes: 99, vigil: 3, fireworks: 7.6, grab: 99, ascend: 3.8 };
const COOL = { compline: 34, aerial: 9, punch: 1.2, kick: 1.6, burst: 6, dash: 2.2, throw: 3.6, chain: 5, snap: 4.5, dive: 7, flick: 4, lance: 5.5, ashstep: 4, cleave: 2.4, stations: 9, barrage: 6, impale: 9, thrust: 1.4, sweep: 2, skystep: 6, vault: 5, plunge: 6, skythrow: 8, flurry: 4.5, chains: 9, rush: 2.2, slashes: 2.4 };
const FIXED = ['dive', 'lance', 'ashstep', 'stations', 'barrage', 'impale'];

// (what is shown over the view is one, made once)
let sharedHud = null;

// ===================================================================================== the flames
// Her fire is drawn, each tongue of it, by the card: an upright mark that faces the eye, and in it a flame that flows:
// noise carried up through it bends it, more the higher, and tears its tip; broad at its foot and drawn to a point;
// soot at its edge, then deep red, ember, and only at its heart anything bright; veins of ember in its dark edge, as
// there are in her when she goes to ash. It leans the way it is thrown, sways, grows all at once and goes out upward.
/** The palettes: flame (her own), cinder (deeper and redder), pale (white-hot), and ash. */
export const PALETTE = { warm: 0, cinder: 1, pale: 2, smoke: 5 };
function createBooms({ scene, air, fx }) {
  const MAX = 1700, U = air.uniforms;
  const base = new THREE.PlaneGeometry(2, 1, 1, 7).translate(0, 0.5, 0);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.attributes.position);
  const iA = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), iB = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), iC = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  for (const a of [iA, iB, iC]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iA', iA); g.setAttribute('iB', iB); g.setAttribute('iC', iC); g.instanceCount = MAX;
  const clock = { value: 0 };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), uT: clock },
    vertexShader: AIR + /* glsl */ `
      uniform float uT; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC;
      varying vec2 vU; varying float vAge; varying float vHeat; varying float vPal; varying float vSeed; varying float vOp;
      void main() {
        // iA: its foot and how wide it is; iB: when, how long it lasts, how hot, its palette; iC: the way it is thrown, its seed
        float ts = uT - iB.x, age = ts / iB.y;
        if (age < 0.0 || age > 1.0 || iA.w <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
        vec3 foot = iA.xyz + iC.xyz * (1.0 - exp(-ts * 4.0)) / 4.0;
        // (up all at once, and taller as it goes)
        float grow = 1.0 - pow(1.0 - clamp(age / 0.16, 0.0, 1.0), 3.0);
        // (no two alike: tall and thin or low and broad, some hardly there; and each leaps and sinks as it burns)
        float sd = iC.w, tall = mix(1.2, 3.3, fract(sd * 7.31)), broad = mix(0.6, 1.3, fract(sd * 3.17));
        float leap = 0.8 + 0.2 * sin(uT * (7.0 + 7.0 * fract(sd * 5.3)) + sd * 40.0) + 0.12 * sin(uT * 16.0 + sd * 90.0);
        float w = iA.w * broad * (0.6 + 0.4 * grow), h = iA.w * tall * grow * (1.0 + 0.45 * age) * leap;
        vOp = mix(0.38, 1.0, fract(sd * 11.7));
        vec3 toEye = cameraPosition - foot; toEye.y = 0.0; toEye = normalize(toEye + vec3(1e-4, 0.0, 0.0));
        vec3 right = vec3(toEye.z, 0.0, -toEye.x);
        // (its tip carried the way it was thrown, and swaying)
        float y = position.y;
        // (it dances: bent one way and the other, its tip further than its middle, never in time with the next)
        float bend = sin(uT * (2.6 + 2.0 * fract(sd * 9.1)) + sd * 30.0 + y * 2.2) * 0.3 + sin(uT * 7.3 + sd * 11.0 + y * 4.0) * 0.13;
        vec3 lean = vec3(iC.x, 0.0, iC.z) * 0.05 * y * y + right * bend * w * y * (0.35 + y) + toEye * sin(uT * 3.3 + sd * 50.0) * 0.12 * w * y;
        vec3 p = foot + right * position.x * w + vec3(0.0, y * h, 0.0) + lean;
        vU = position.xy; vAge = age; vHeat = iB.z; vPal = iB.w; vSeed = iC.w;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: AIR + /* glsl */ `
      uniform float uT;
      varying vec2 vU; varying float vAge; varying float vHeat; varying float vPal; varying float vSeed; varying float vOp;
      float flow(vec2 q) { return aNoise(q) * 0.6 + aNoise(q * 2.3 + 7.1) * 0.28 + aNoise(q * 5.1 + 3.3) * 0.12; }
      void main() {
        vec2 u = vU; float t = uT * 1.7 + vSeed * 50.0;
        // (what flows up through it: slow and broad, and quick and fine)
        float n1 = flow(vec2(u.x * 1.5 + vSeed * 9.0, u.y * 2.1 - t * 1.4));
        float n2 = flow(vec2(u.x * 3.4 - vSeed * 5.0, u.y * 4.4 - t * 2.5));
        float x = u.x + ((n1 - 0.5) * 1.5 + (n2 - 0.5) * 0.6) * u.y;
        // (its body: broad at its foot, drawn to a point; torn at its tip by what flows through it; going out with its life)
        float wd = 0.85 * pow(max(1.0 - u.y, 0.0), 0.95) * (0.6 + 0.8 * n2) * pow(smoothstep(-0.03, 0.3, u.y), 0.75);
        float m = 1.0 - abs(x) / max(wd, 1e-3);
        m -= u.y * u.y * (0.15 + 1.2 * n1);
        // (licks torn off it, above)
        m += (n2 - 0.52) * 0.9 * smoothstep(0.35, 0.8, u.y) * (1.0 - smoothstep(0.3, 0.7, abs(x)));
        m -= smoothstep(0.5, 1.0, vAge) * (0.55 + 0.6 * u.y);
        m += (vHeat - 0.7) * 0.3 * (1.0 - u.y);
        if (m < 0.03) discard;
        // (soot at its edge; deep red; ember; its heart)
        vec3 hot = vPal < 0.5 ? vec3(1.25, 0.82, 0.32) : vPal < 1.5 ? vec3(1.1, 0.34, 0.09) : vec3(1.3, 1.18, 0.9);
        vec3 org = vPal < 0.5 ? vec3(1.0, 0.36, 0.05) : vPal < 1.5 ? vec3(0.8, 0.14, 0.03) : vec3(1.1, 0.62, 0.2);
        vec3 c = mix(vec3(0.05, 0.028, 0.032), vec3(0.42, 0.035, 0.018), smoothstep(0.03, 0.26, m));
        c = mix(c, org * 0.9, smoothstep(0.3, 0.6, m));
        c = mix(c, hot, smoothstep(0.64, 0.95, m));
        // (veins of ember in its dark edge)
        float cr = abs(aNoise(vec2(x * 6.5 + vSeed * 3.0, u.y * 8.0 - t * 2.1)) - 0.5);
        c += vec3(1.3, 0.42, 0.07) * (1.0 - smoothstep(0.0, 0.045, cr)) * (1.0 - smoothstep(0.2, 0.5, m)) * 0.9;
        gl_FragColor = vec4(c, smoothstep(0.03, 0.11, m) * (0.82 + 0.18 * smoothstep(0.18, 0.46, m)) * vOp * mix(1.0, 0.6, u.y) * smoothstep(0.0, 0.24, u.y));
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 7;
  scene.add(mesh);
  let slot = 0;
  const put = (x, y, z, w, born, life, heat, pal, vx, vy, vz) => {
    const i = slot++ % MAX;
    iA.array.set([x, y, z, w], i * 4); iB.array.set([born, life, heat, pal > 2 ? 0 : pal], i * 4); iC.array.set([vx, vy, vz, Math.random()], i * 4);
    for (const a of [iA, iB, iC]) { a.addUpdateRange(i * 4, 4); a.needsUpdate = true; }
  };
  return {
    mesh, clock,
    /** Fire going up at p, `r` (m) across at its most: a heart of it and tongues thrown out round it, in palette `pal`; `smoke` how much ash after it. */
    burst(p, r, pal = 0, smoke = 0.4) {
      const n = Math.round(clamp(8 + 6 * r, 9, 40)), T = clock.value;
      put(p.x, p.y - r * 0.45, p.z, r * 0.8, T, 0.62 + 0.08 * r, 1.15, pal, 0, 0, 0);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, far = r * (0.2 + 0.75 * Math.random() ** 0.8), dx = Math.cos(a), dz = Math.sin(a);
        put(p.x + dx * far * 0.45, p.y - r * 0.4 + Math.random() * r * 0.45, p.z + dz * far * 0.45, r * (0.12 + 0.5 * Math.random() ** 2) * (1.1 - 0.5 * far / r), T + (far / r) * 0.08 + Math.random() * 0.06, 0.5 + 0.5 * Math.random() + 0.08 * r, 1.1 - 0.65 * far / r, pal, dx * far * 3.4, 0, dz * far * 3.4);
      }
      // (and the ash of it, after, rising and thinning)
      for (let i = 0; i < Math.round(smoke * (4 + 2 * r)); i++) { const a = Math.random() * TAU, far = r * 0.6 * Math.random(); fx.spawn({ kind: 2, x: p.x + Math.cos(a) * far, y: p.y + r * (0.3 + 0.5 * Math.random()), z: p.z + Math.sin(a) * far, vx: Math.cos(a) * r * 0.5, vy: 0.8 + Math.random() * 1.4, vz: Math.sin(a) * r * 0.5, life: 1.1 + 0.9 * Math.random(), size: [0.35 * r, 1.1 * r], colour: [0.16, 0.15, 0.16], alpha: 0.42, drag: 1.3 }); }
    },
    /** One tongue of it: its foot at (x, y, z), about `r` (m) wide, `life` (s), thrown (vx, vy, vz); `heat` how bright its heart. */
    tongue(x, y, z, r, life, vx = 0, vy = 0, vz = 0, pal = 0, heat = 0.8) { put(x, y, z, r * 1.5, clock.value, life, heat, pal, vx, vy * 0.2, vz); },
    update(dt) { clock.value += dt; },
    clear() { iA.array.fill(0); iA.clearUpdateRanges(); iA.needsUpdate = true; },
  };
}

// ===================================================================================== the blade of a cleave
// Where one of her cleaves cuts, it is the Cleave's own cut (barrage.js) that is seen: a blade of black across the air,
// pointed at both ends, opening out from its middle quicker than the eye and thinning as it goes, white in its first
// instant; and light at its edges. Hers is not every colour: gold nearest the edge, then orange, then red, as fire is.
function createBlades({ scene, clock }) {
  const MAX = 64, LIFE = 0.4;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const aC = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aA = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aW = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1);
  for (const a of [aC, aA, aW]) a.setUsage(THREE.DynamicDrawUsage);
  aC.array.fill(-99); g.setAttribute('aC', aC); g.setAttribute('aA', aA); g.setAttribute('aW', aW); g.instanceCount = MAX;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: clock },
    vertexShader: /* glsl */ `
      attribute vec4 aC; attribute vec4 aA; attribute float aW; uniform float uT; varying vec2 vUv; varying float vAge; varying float vSeed;
      void main() {
        // (aC: its middle, and when it fell; aA: the way it lies, and how long it is; aW: how wide)
        float age = (uT - aC.w) / ${LIFE.toFixed(3)};
        vAge = age; vUv = position.xy; vSeed = fract(aC.w * 17.3);
        if (age < 0.0 || age > 1.0 || aA.w <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
        vec3 along = aA.xyz, toEye = normalize(cameraPosition - aC.xyz), across = normalize(cross(along, toEye));
        float open = smoothstep(0.0, 0.1, age), wide = (0.42 * (1.0 - 0.5 * age) + 0.1) * aW;
        vec3 p = aC.xyz + along * position.x * aA.w * 0.5 * (0.55 + 0.45 * open) + across * position.y * wide;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying float vAge; varying float vSeed;
      void main() {
        float x = vUv.x, half_ = pow(max(1.0 - x * x, 0.0), 0.7), y = vUv.y / max(half_, 0.001), ay = abs(y);
        if (ay > 1.0) discard;
        float core = 1.0 - smoothstep(0.06, 0.14, ay), t = vAge * 2.0 + vSeed * 7.0;
        // (the light either side of the edge: gold nearest it, then orange, then red, each a little further out, running along it)
        float run = 0.06 * sin(x * 7.0 + t * 5.0);
        vec3 fr = vec3(1.9, 1.35, 0.6) * exp(-pow((ay - 0.2 - run) / 0.1, 2.0)) + vec3(1.8, 0.58, 0.1) * exp(-pow((ay - 0.37 - run) / 0.13, 2.0)) + vec3(1.15, 0.07, 0.04) * exp(-pow((ay - 0.58 - run) / 0.2, 2.0));
        float flick = 0.72 + 0.28 * sin(x * 9.0 + t * 6.0) * sin(x * 3.0 - t * 4.0);
        float glowA = clamp(max(fr.r, max(fr.g, fr.b)) * 0.55 * flick, 0.0, 1.0);
        vec3 c = mix(fr * flick, vec3(0.0), core);
        float flash = 1.0 - smoothstep(0.0, 0.12, vAge);
        c = mix(c, vec3(1.9, 1.75, 1.5), flash * (1.0 - core) * 0.8);
        float a = max(core * 0.97, clamp(glowA + flash * 0.4, 0.0, 0.88)) * (1.0 - smoothstep(0.5, 1.0, vAge));
        gl_FragColor = vec4(c, a);
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 8; scene.add(mesh);
  let slot = 0; const d = new THREE.Vector3();
  return {
    /** A blade from a to b, `wide` times as wide as the Cleave's own. */
    cut(a, b, wide = 1) {
      const i = slot++ % MAX, L = d.copy(b).sub(a).length(); if (L < 0.01) return; d.multiplyScalar(1 / L);
      aC.setXYZW(i, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, clock.value); aA.setXYZW(i, d.x, d.y, d.z, L); aW.setX(i, wide);
      aC.needsUpdate = aA.needsUpdate = aW.needsUpdate = true;
    },
  };
}

// ===================================================================================== a sweep of flame
// What she swings leaves fire where it has been: a ribbon between where its point and its middle were, a moment ago
// and now, flowing, hot at the edge that leads and at its point, torn and gone behind.
function createSweep({ scene, air, clock }) {
  const N = 30, LIFE = 0.2, U = air.uniforms;
  const g = new THREE.BufferGeometry(), pos = new Float32Array(N * 2 * 3), uv = new Float32Array(N * 2 * 2), idx = [];
  for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); g.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), uT: clock },
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: AIR + /* glsl */ `uniform float uT; varying vec2 vU;
      void main() {
        // (vU.x: how long ago, 0 now; vU.y: from its middle, 0, to its point, 1)
        float n = aNoise(vec2(vU.x * 5.0 + uT * 1.5, vU.y * 3.0 - uT * 2.0)) * 0.65 + aNoise(vec2(vU.x * 13.0 + uT * 3.0, vU.y * 8.0 - uT * 4.0)) * 0.35;
        float m = (1.0 - vU.x) * (0.1 + 0.9 * vU.y * vU.y) * (0.4 + 0.9 * n) - vU.x * 0.35 - (1.0 - vU.y) * 0.12;
        if (m < 0.03) discard;
        vec3 c = mix(vec3(0.05, 0.028, 0.032), vec3(0.42, 0.035, 0.018), smoothstep(0.03, 0.2, m));
        c = mix(c, vec3(0.95, 0.32, 0.05), smoothstep(0.2, 0.42, m));
        c = mix(c, vec3(1.25, 0.85, 0.34), smoothstep(0.45, 0.75, m));
        float cr = abs(aNoise(vec2(vU.x * 9.0 - uT, vU.y * 7.0)) - 0.5);
        c += vec3(1.3, 0.42, 0.07) * (1.0 - smoothstep(0.0, 0.05, cr)) * (1.0 - smoothstep(0.15, 0.4, m)) * 0.8;
        gl_FragColor = vec4(c, smoothstep(0.03, 0.2, m) * 0.5 * (1.0 - vU.x));
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 7; scene.add(mesh);
  const samples = [];
  return {
    /** Where its point (a) and its middle (b) are now; `on`: whether it is being swung. */
    push(a, b, on) {
      const now = clock.value;
      while (samples.length && now - samples[samples.length - 1].t > LIFE) samples.pop();
      if (on) { samples.unshift({ t: now, a: a.clone(), b: b.clone() }); if (samples.length > N) samples.pop(); }
      const n = samples.length;
      for (let i = 0; i < n; i++) {
        const sm = samples[i], age = (now - sm.t) / LIFE;
        pos.set([sm.b.x, sm.b.y, sm.b.z, sm.a.x, sm.a.y, sm.a.z], i * 6); uv.set([age, 0, age, 1], i * 4);
      }
      g.attributes.position.needsUpdate = true; g.attributes.uv.needsUpdate = true; g.setDrawRange(0, Math.max(0, n - 1) * 6);
    },
    /** She is somewhere else at once: nothing is left between there and here. */
    reset() { samples.length = 0; g.setDrawRange(0, 0); },
  };
}

// ===================================================================================== the sky, when she takes up her bident
// Vespers: the whole sky is made stained glass. First its frame is traced across it from the horizon up, alight at its
// edge: great ribs to a rose at the crown, rings between; then the glass comes, pane after pane, in patches that grow
// (the other way about from how such glass goes: each pane white-hot as it sets, then its own red or amber), and
// pieces of glass go up to it from the ground all round. The day is lit through it after: the sun and the air red and
// orange; and where the sun stands behind it, broad shafts of orange light come down through it to the ground.
// When she is brought down it gives as her Vigil does: cracks of light through it, panes dropping out, then all of it
// at once, in glass that falls as the sky's does (sky.js); and the day is the day again.
function createVespers({ scene, air, camera, clock, world, shards }) {
  const U = air.uniforms, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (k = 1) => (Math.random() - 0.5) * 2 * k;
  const uni = { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), uT: clock, uK: { value: 0 }, uBreak: { value: 0 }, uSeed: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: uni, depthWrite: false,
    vertexShader: 'varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: AIR + /* glsl */ `uniform float uT; uniform float uK; uniform float uBreak; uniform float uSeed; varying vec3 vL;
      // (a pane's glass, by its chance: dark, deep red, red, orange, amber, a few pale as flame)
      vec3 glass(float h) { return h < 0.14 ? vec3(0.05, 0.012, 0.016) : h < 0.4 ? vec3(0.6, 0.03, 0.028) : h < 0.64 ? vec3(1.0, 0.15, 0.04) : h < 0.83 ? vec3(1.15, 0.4, 0.06) : h < 0.95 ? vec3(1.25, 0.68, 0.18) : vec3(1.25, 0.95, 0.66); }
      void main() {
        vec3 d = normalize(vL);
        if (d.y < -0.05) discard;
        float zen = acos(clamp(d.y, -1.0, 1.0)), u = zen / 1.5708, az = atan(d.z, d.x) / 6.2831853 + 0.5, sz = max(sin(zen), 0.04);
        // ---- how much light is behind the glass there: the sun's, wide about it; the sky's; clouds going over ----
        float sd = max(dot(d, uSun), 0.0), cloud = 0.74 + 0.26 * aNoise3(d * 3.4 + vec3(uT * 0.012, 0.0, uSeed));
        float light = (0.5 + 0.3 * u + 1.5 * pow(sd, 5.0) + 2.6 * pow(sd, 40.0)) * cloud;
        // ---- the frame: twelve great ribs from the crown to the horizon, a ring between each tier and the next ----
        float tier = (u - 0.14) / 0.86 * 7.0, band = clamp(floor(tier), 0.0, 6.0), fv = fract(tier), n = band < 1.0 ? 12.0 : band < 4.0 ? 24.0 : 48.0;
        float rib = 1.0 - smoothstep(0.011, 0.016, (0.5 - abs(fract(az * 12.0) - 0.5)) / 12.0 * 6.2831853 * sz);
        float ring = u > 0.14 ? 1.0 - smoothstep(0.03, 0.045, 0.5 - abs(fv - 0.5)) : 0.0;
        float frame = max(rib, ring), pane = 0.0, hsh = 0.0, lead = 0.0, bleed = 0.0;
        vec3 g = vec3(0.0);
        if (u < 0.14) {
          // (the rose at the crown: a boss of pale glass, twelve petals, a ring of twenty-four about them)
          float r = u / 0.14, k = r < 0.62 ? 12.0 : 24.0, sp = abs(fract(az * k) - 0.5), rr = r < 0.2 ? 0.0 : r < 0.62 ? 1.0 : 2.0;
          vec2 cell = vec2(floor(az * k), rr);
          hsh = aHash(cell * 1.31 + 91.0); if (rr < 0.5) hsh = 0.97;
          float edge = rr < 0.5 ? smoothstep(0.17, 0.2, r) : max(smoothstep(0.43, 0.47, sp), max(1.0 - smoothstep(0.0, 0.03, abs(r - 0.2) ), 1.0 - smoothstep(0.0, 0.03, abs(r - 0.62))));
          // (each petal a pointed leaf: its glass does not reach its corners)
          float leaf = rr > 0.5 && rr < 1.5 ? smoothstep(0.5, 0.42, sp + 0.34 * pow((r - 0.2) / 0.42, 2.2)) : 1.0;
          pane = (1.0 - edge) * leaf * (1.0 - smoothstep(0.95, 1.0, r)); lead = edge; frame = max(frame * step(0.2, r), 1.0 - pane);
        } else {
          // (a window in each bay of each tier: straight sides, a pointed head toward the crown, a sill; diamonds of glass in lead; a bar up its middle)
          float bx = fract(az * n) - 0.5, up = 1.0 - fv, halfW = 0.4, head = clamp((up - 0.6) / 0.33, 0.0, 1.0);
          float w = up < 0.6 ? halfW : halfW * (1.0 - pow(head, 1.7));
          float inside = step(abs(bx), w) * step(0.07, up) * step(up, 0.93);
          float aspect = (0.86 * 1.5708 / 7.0) / (6.2831853 * sz / n);
          vec2 q = vec2(bx * 5.0, up * 5.0 * aspect), dq = vec2(q.x + q.y, q.x - q.y), cell = floor(dq), fr = abs(fract(dq) - 0.5);
          hsh = aHash(cell * 1.7 + vec2(floor(az * n) * 7.3, band * 13.1));
          lead = max(smoothstep(0.42, 0.47, max(fr.x, fr.y)), 1.0 - smoothstep(0.012, 0.022, abs(bx)));
          lead = max(lead, 1.0 - smoothstep(0.0, 0.03, w - abs(bx)));
          pane = inside; frame = max(frame, 1.0 - inside);
          bleed = (1.0 - smoothstep(0.0, 0.07, abs(bx) - w)) * (1.0 - inside);
        }
        // ---- how it comes: the frame traced up from the horizon; then the glass, in patches that grow ----
        float edgeAt = 1.12 - uK * 2.7 + 0.05 * aNoise3(d * 8.0 + vec3(0.0, uT * 0.2, uSeed)), framed = step(edgeAt, u);
        float th = 0.32 + 0.6 * (0.78 * aNoise3(d * 2.3 + uSeed * 3.1) + 0.22 * hsh), set = smoothstep(th, th + 0.06, uK);
        // ---- how it goes: cracks of light through it; panes dropping out where they have run; the rest at the last ----
        float gone = step(0.001, uBreak) * step(0.55 * aNoise3(d * 1.9 + uSeed * 5.0) + 0.45 * hsh, uBreak * 1.3 - 0.12);
        float veins = abs(aNoise3(d * 13.0 + uSeed * 7.0) - 0.5), reach = step(aNoise3(d * 1.6 + 4.0 + uSeed), uBreak * 1.7);
        float crack = (1.0 - smoothstep(0.004, 0.016, veins)) * reach * step(0.001, uBreak);
        bool isPane = pane > 0.5 && frame < 0.5;
        if (isPane && (uK < th || gone > 0.5)) discard;
        if (!isPane && framed < 0.5) discard;
        vec3 c;
        if (isPane) {
          g = glass(hsh) * light * (0.92 + 0.08 * sin(uT * 0.9 + hsh * 60.0));
          g += vec3(1.7, 1.15, 0.6) * pow(sd, 300.0) * 1.6;
          g = mix(g, vec3(0.012, 0.008, 0.01), lead);
          // (as it sets: white-hot, its leads alight, cooling to what it is)
          g = mix(vec3(2.0, 1.5, 0.9), g, set) + vec3(1.5, 0.55, 0.12) * lead * (1.0 - set);
          c = g;
        } else {
          // (the frame: dark iron and stone, the glass's light on it beside each window; alight where it is being traced)
          c = vec3(0.022, 0.016, 0.018) + vec3(0.42, 0.09, 0.03) * bleed * light * smoothstep(0.3, 0.9, uK);
          c += vec3(1.9, 0.75, 0.2) * (1.0 - smoothstep(0.0, 0.05, u - edgeAt)) * step(uK, 0.6);
        }
        c = mix(c, vec3(1.9, 1.45, 1.0), crack);
        // (toward the horizon it stands in the air's haze)
        c = mix(c, uHaze * 0.85, smoothstep(0.86, 1.03, u) * 0.55);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  sky.frustumCulled = false; sky.visible = false; sky.renderOrder = -5; sky.scale.setScalar(2900); scene.add(sky);

  // ---- the shafts: broad, orange, down through the glass from where the sun stands, each turned to face the eye ----
  const NB = 11, bg = new THREE.InstancedBufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); bg.setIndex([0, 1, 2, 0, 2, 3]);
  const aBase = new THREE.InstancedBufferAttribute(new Float32Array(NB * 3), 3), aAxis = new THREE.InstancedBufferAttribute(new Float32Array(NB * 3), 3), aDim = new THREE.InstancedBufferAttribute(new Float32Array(NB * 3), 3);
  bg.setAttribute('aBase', aBase); bg.setAttribute('aAxis', aAxis); bg.setAttribute('aDim', aDim); bg.instanceCount = NB;
  const beamU = { uT: clock, uK: { value: 0 } };
  const beams = new THREE.Mesh(bg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: beamU,
    vertexShader: /* glsl */ `attribute vec3 aBase; attribute vec3 aAxis; attribute vec3 aDim; varying vec2 vU; varying float vSeed; varying float vFar;
      void main() {
        vec3 P = aBase + aAxis * (position.y * aDim.y), side = normalize(cross(aAxis, cameraPosition - P));
        // (wider toward the ground, as light let in through a window is)
        P += side * position.x * aDim.x * (1.3 - 0.55 * position.y);
        vU = vec2(position.x, position.y); vSeed = aDim.z; vFar = distance(cameraPosition, P);
        gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
      }`,
    fragmentShader: /* glsl */ `uniform float uT; uniform float uK; varying vec2 vU; varying float vSeed; varying float vFar;
      float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float nz(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        float x = abs(vU.x) * 2.0;
        // (a shaft is many: bands of it brighter and dimmer across, as the leads and the colours of the glass divide it; dust adrift in it)
        float bandsA = 0.5 + 0.5 * nz(vec2(vU.x * 9.0 + vSeed * 31.0, vU.y * 0.8 + uT * 0.01)), dust = 0.82 + 0.18 * nz(vec2(vU.x * 26.0 + vSeed * 7.0, vU.y * 44.0 - uT * 0.25));
        float a = pow(max(1.0 - x, 0.0), 1.5) * smoothstep(0.0, 0.07, vU.y) * (1.0 - smoothstep(0.35, 1.0, vU.y)) * (0.35 + 0.65 * bandsA) * dust;
        a *= uK * 0.46 * smoothstep(1.0, 9.0, vFar) * (0.82 + 0.18 * sin(uT * 0.21 + vSeed * 40.0));
        vec3 c = mix(vec3(1.0, 0.3, 0.06), vec3(1.0, 0.62, 0.2), bandsA);
        gl_FragColor = vec4(c, a);
      }`,
  }));
  beams.frustumCulled = false; beams.visible = false; beams.renderOrder = 6; scene.add(beams);

  // ---- the day's own light, to be given back; and what it is under her glass ----
  const own = { sun: U.uSunCol.value.clone(), sky: U.uSkyCol.value.clone(), haze: U.uHaze.value.clone(), hazeSun: U.uHazeSun.value.clone() };
  const red = { sun: new THREE.Color(1.5, 0.6, 0.2), sky: new THREE.Color(0.66, 0.2, 0.11), haze: new THREE.Color(0.74, 0.29, 0.14), hazeSun: new THREE.Color(1.25, 0.58, 0.2) };
  let stage = 'off', t = 0, lit = 0, emit = 0;
  const centre = V3(), tmpV = V3(), inw = V3();
  const tint = () => { const r = Math.random(); return r < 0.3 ? [0.03, 0.02, 0.028] : r < 0.7 ? [0.8, 0.04, 0.04] : r < 0.92 ? [1.15, 0.36, 0.08] : [1.25, 0.8, 0.4]; };
  function light(k) {
    U.uSunCol.value.copy(own.sun).lerp(red.sun, k); U.uSkyCol.value.copy(own.sky).lerp(red.sky, k); U.uHaze.value.copy(own.haze).lerp(red.haze, k); U.uHazeSun.value.copy(own.hazeSun).lerp(red.hazeSun, k);
  }
  return {
    /** How far the glass has come (0 to 1); and whether the sky is hers. */
    get k() { return uni.uK.value; }, get on() { return stage !== 'off'; },
    /** The sky begins to be made glass, about `at`. */
    rise(at) {
      stage = 'rise'; t = 0; centre.copy(at); uni.uK.value = 0; uni.uBreak.value = 0; uni.uSeed.value = Math.random() * 20; sky.visible = true; beams.visible = true;
      const sun = U.uSun.value;
      for (let i = 0; i < NB; i++) {
        const a = Math.random() * 6.2832, r = 14 + 150 * Math.sqrt(Math.random()), x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r;
        aBase.setXYZ(i, x, Math.max(world.ground(x, z), world.water) - 3, z);
        tmpV.copy(sun).add(inw.set(rnd(0.07), rnd(0.03), rnd(0.07))).normalize(); aAxis.setXYZ(i, tmpV.x, tmpV.y, tmpV.z);
        aDim.setXYZ(i, 12 + 22 * Math.random() ** 1.4, 330 + 120 * Math.random(), Math.random());
      }
      aBase.needsUpdate = aAxis.needsUpdate = aDim.needsUpdate = true;
    },
    /** It gives, about `at`: cracks, panes dropping, then all of it in falling glass. */
    shatter(at) { if (stage === 'off' || stage === 'break') return; stage = 'break'; t = 0; centre.copy(at); },
    /** At once: no glass, the day as it was. */
    clear() { stage = 'off'; uni.uK.value = 0; uni.uBreak.value = 0; beamU.uK.value = 0; sky.visible = beams.visible = false; lit = 0; light(0); },
    frame(dt) {
      if (stage === 'off') { if (lit > 0) { lit = Math.max(0, lit - dt / 2.5); light(lit * lit * (3 - 2 * lit)); } return; }
      t += dt; sky.position.set(camera.position.x, 0, camera.position.z);
      if (stage === 'rise') {
        uni.uK.value = Math.min(1, t / 7);
        // (glass going up to it from the ground all round, while it is being made)
        emit += dt * 85 * Math.sin(Math.PI * Math.min(1, t / 7));
        for (; emit >= 1; emit--) {
          const a = Math.random() * 6.2832, r = 9 + 70 * Math.sqrt(Math.random()), x = camera.position.x + Math.cos(a) * r, z = camera.position.z + Math.sin(a) * r;
          tmpV.set(x, Math.max(world.ground(x, z), world.water) + 0.5 + 14 * Math.random(), z);
          shards.spawn(tmpV, inw.set(rnd(1), 0.4 + Math.random(), rnd(1)), V3(rnd(2.5), 9 + 16 * Math.random(), rnd(2.5)), 0.4 + 1.5 * Math.random() ** 2, tint(), 1, { rise: 15 + 12 * Math.random(), life: 2.2 + 1.6 * Math.random() });
        }
        if (t >= 7) stage = 'up';
      } else if (stage === 'break') {
        uni.uBreak.value = Math.min(1, t / 2.6);
        if (t >= 2.6) {
          // (all that is left of it goes at once: glass from all round and from overhead, thrown in, slowed to a float)
          for (let i = 0; i < 1700; i++) {
            const az = Math.random() * 6.2832, el = Math.asin(0.04 + 0.96 * Math.random()), R = 62 + 34 * Math.random();
            tmpV.set(centre.x + Math.cos(az) * Math.cos(el) * R, centre.y + Math.sin(el) * R, centre.z + Math.sin(az) * Math.cos(el) * R);
            inw.set(centre.x - tmpV.x, centre.y - tmpV.y, centre.z - tmpV.z).normalize();
            shards.spawn(tmpV, inw, V3().copy(inw).multiplyScalar(2 + Math.random() * 14).add(V3(rnd(2.5), rnd(2.5) + 1.2, rnd(2.5))), 0.5 + 2.4 * Math.random() ** 2.2, tint(), 1);
          }
          stage = 'off'; sky.visible = beams.visible = false; uni.uK.value = 0; uni.uBreak.value = 0; beamU.uK.value = 0;
          return;
        }
      }
      // (the day lit through it: red and orange as the glass comes; the shafts with it; both going as it gives)
      const k = uni.uK.value, up = Math.min(1, Math.max(0, (k - 0.3) / 0.7)), giving = stage === 'break' ? 1 - uni.uBreak.value * 0.55 : 1;
      lit = up * up * (3 - 2 * up) * giving; light(lit);
      beamU.uK.value = Math.min(1, Math.max(0, (k - 0.55) / 0.45)) * (stage === 'break' ? Math.max(0, 1 - uni.uBreak.value * 1.6) : 1);
    },
  };
}

// ===================================================================================== her chains
// Chains of forged iron, alight (tools/lize-chain.py → public/models/lize-chain.bin: one link, set again and again
// along each chain, a quarter turned from the last; and the barb each ends in). They come up out of the ground in a
// ring under whoever called her, go and find them wherever they are, and bring them down. Then they stay on them a
// while, dragged after them over the ground: they do not slow them, but they do not let them leave it.
function createChains({ scene, air, fx, booms, ground, clock }) {
  const N = 7, KEEP = 4, PER = 80, HOLD = 30, RING = 3.2, TAU = Math.PI * 2;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  let links = null, barbs = null, heatL = null, heatB = null, pitch = 0.169, barbLen = 0.42;
  fetch('./models/lize-chain.bin').then((r) => (r.ok ? r.arrayBuffer() : null)).then((buf) => { if (buf) make(buf); }).catch((e) => console.warn('her chains:', e));
  function make(buf) {
    const dv = new DataView(buf);
    if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'LIZC') throw new Error('not her chains');
    const hl = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
    let at = 8 + hl; const part = {};
    head.arrays.forEach((name, i) => { part[name] = buf.slice(at, at + head.sizes[i]); at += head.sizes[i]; });
    const n = head.verts, nb = new Int8Array(part.normal), cb = new Uint8Array(part.colour);
    const normal = new Float32Array(n * 3), col = new Float32Array(n * 3), kind = new Float32Array(n), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) normal[i * 3 + k] = nb[i * 4 + k] / 127;
      c.setRGB(cb[i * 4] / 255, cb[i * 4 + 1] / 255, cb[i * 4 + 2] / 255, THREE.SRGBColorSpace);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; kind[i] = cb[i * 4 + 3];
    }
    const aPos = new THREE.BufferAttribute(new Float32Array(part.position, 0, n * 3), 3), aNor = new THREE.BufferAttribute(normal, 3), aCol = new THREE.BufferAttribute(col, 3), aKind = new THREE.BufferAttribute(kind, 1);
    const index = new Uint16Array(part.index, 0, head.tris * 3);
    pitch = head.pitch; barbLen = head.barb;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uSun: air.uniforms.uSun, uT: clock },
      vertexShader: /* glsl */ `
        attribute vec3 aCol; attribute float aKind; attribute float aHeat; varying vec3 vC; varying vec3 vN; varying vec3 vW; varying float vK; varying float vH;
        void main() {
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vC = aCol; vK = aKind; vH = aHeat; vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uSun; uniform float uT; varying vec3 vC; varying vec3 vN; varying vec3 vW; varying float vK; varying float vH;
        void main() {
          vec3 n = normalize(vN); float l = dot(n, normalize(uSun));
          // (iron: dark, in two steps of light, a little of the sky on what is turned up)
          vec3 c = vC * (0.5 + 0.9 * smoothstep(-0.1, 0.2, l) + 0.7 * smoothstep(0.55, 0.8, l)) + vec3(0.02, 0.022, 0.03) * max(n.y, 0.0);
          // (alight: its heat comes and goes along it; what is turned down and in glows most)
          float fl = 0.72 + 0.28 * sin(uT * 8.0 + vW.y * 6.0 + vW.x * 4.3 + vW.z * 3.1);
          float h = clamp(vH, 0.0, 1.0) * fl, tip = 1.0 - step(0.5, abs(vK - 1.0));
          vec3 hot = mix(vec3(0.95, 0.1, 0.02), vec3(2.1, 0.9, 0.24), h * h);
          // (the heat runs along it in bands: iron between them, dark)
          float band = 0.5 + 0.5 * sin(vW.y * 2.6 + vW.x * 1.9 + vW.z * 1.7 - uT * 3.2);
          c = mix(c, hot, clamp(smoothstep(0.2, 1.0, h * (0.55 + 0.6 * band)) * (0.55 + 0.45 * (1.0 - smoothstep(-0.4, 0.5, l))), 0.0, 1.0));
          c = mix(c, vec3(1.6, 0.75, 0.25) * (0.75 + 0.25 * fl), tip * (0.4 + 0.6 * step(0.02, vH)));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const geo = (name, max) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', aPos); g.setAttribute('normal', aNor); g.setAttribute('aCol', aCol); g.setAttribute('aKind', aKind);
      const [i0, cnt] = head.parts[name]; g.setIndex(new THREE.BufferAttribute(index.slice(i0, i0 + cnt), 1));
      const h = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); h.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aHeat', h);
      return [g, h];
    };
    let g; [g, heatL] = geo('link', N * PER); links = new THREE.InstancedMesh(g, mat, N * PER);
    [g, heatB] = geo('barb', N); barbs = new THREE.InstancedMesh(g, mat, N);
    for (const m of [links, barbs]) { m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  }
  // (each: where it comes out of the ground, where its barb is, what it is at: 'bud' showing at the ground, 'reach'
  // going for them, 'held' on them, 'back' going back down)
  const chains = Array.from({ length: N }, (_, i) => ({ i, st: 'off', a: V3(), e: V3(), ang: (i / N) * TAU, s: 0, roll: Math.random() * 6, wave: 0 }));
  let stage = 'idle', t = 0, bound = 0, yank = false, held = 0;
  const centre = V3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), Y = V3(0, 1, 0), tan = V3(), P = V3(), C = V3(), sc = V3(), tmp = V3(), want = V3();
  const place = (c, r) => { c.a.set(centre.x + Math.sin(c.ang) * r, 0, centre.z + Math.cos(c.ang) * r); c.a.y = ground(c.a.x, c.a.z) - 0.05; };
  const ember = (p, n, up = 2) => { for (let i = 0; i < n; i++) fx.spawn({ kind: 1, x: p.x + (Math.random() - 0.5) * 0.3, y: p.y + 0.1, z: p.z + (Math.random() - 0.5) * 0.3, vx: (Math.random() - 0.5) * 3, vy: up * (0.5 + Math.random()), vz: (Math.random() - 0.5) * 3, life: 0.35 + 0.4 * Math.random(), size: [0.05, 0.02], colour: [1.9, 0.8, 0.25], grav: -6 }); };
  /** What is left of a chain goes to embers along its length. */
  function shed(c) {
    const n = Math.max(2, Math.round(c.a.distanceTo(c.e) / 0.5));
    for (let i = 0; i <= n; i++) { tmp.copy(c.a).lerp(c.e, i / n); ember(tmp, 3, 3); if (i % 2 === 0) booms.tongue(tmp.x, tmp.y, tmp.z, 0.12 + 0.1 * Math.random(), 0.3, 0, 1, 0, PALETTE.cinder, 0.9); }
  }
  return {
    /** How long they are on them yet (0: they are not). */
    get bound() { return bound; },
    get idle() { return stage === 'idle'; },
    /** A ring of them begins to show in the ground under `at`. */
    mark(at) { stage = 'mark'; t = 0; centre.copy(at); for (const c of chains) { c.st = 'bud'; c.s = 0; place(c, RING); c.e.copy(c.a); } },
    /** While they only show: the ring goes where `at` goes. */
    follow(at) { if (stage === 'mark') centre.lerp(at, 0.2); },
    /** They come up out of the ground and go for them, one after another. */
    erupt() { if (stage !== 'mark') return; stage = 'reach'; t = 0; held = 0; for (const c of chains) { c.st = 'reach'; c.s = -c.i * 0.03; c.wave = 0.9 + 0.8 * Math.random(); ember(c.a, 6, 5); } },
    clear() { stage = 'idle'; bound = 0; yank = false; for (const c of chains) c.st = 'off'; if (links) { links.count = 0; barbs.count = 0; } },
    /**
     * `mid`: the middle of whoever called her; `walker`: them; `taken`: she has them herself just now (her chains
     * leave them be the while). Says what happened this frame: 'latch' (the first of them is on them), 'down' (they
     * have been brought to the ground by them), 'off' (they have come off), or nothing.
     */
    frame(dt, mid, walker, taken) {
      let said = null; t += dt;
      const g = ground(walker.feet.x, walker.feet.z), high = walker.feet.y - g;
      if (stage === 'mark') {
        for (const c of chains) {
          place(c, RING); c.e.copy(c.a).setY(c.a.y + 0.1 + 0.22 * Math.min(1, t / 0.4));
          if (Math.random() < dt * 14) { ember(c.a, 1, 3); booms.tongue(c.a.x, c.a.y, c.a.z, 0.1 + 0.1 * Math.random(), 0.3, 0, 0, 0, PALETTE.warm, 0.9); }
        }
        if (t > 3) this.clear();
      } else if (stage === 'reach') {
        const off = Math.hypot(mid.x - centre.x, mid.z - centre.z);
        for (const c of chains) {
          if (c.st === 'reach') {
            c.s += dt; if (c.s < 0) continue;
            want.copy(mid).sub(c.e); const left = want.length(), step = 62 * dt;
            if (off > 9 || c.s > 1.1) c.st = 'back';
            else if (left <= Math.max(step, 0.6)) { c.st = 'held'; c.e.copy(mid); held++; ember(c.e, 5, 2); if (held === 1) { said = 'latch'; bound = HOLD; yank = high > 0.6; } }
            else c.e.addScaledVector(want, step / left);
          }
        }
        if (chains.every((c) => c.st !== 'reach')) {
          // (enough of them stay on them; the rest go back down)
          let kept = 0; for (const c of chains) if (c.st === 'held' && ++kept > KEEP) c.st = 'back';
          stage = bound > 0 ? 'held' : 'idle';
        }
      }
      if (stage === 'held' || (stage === 'reach' && bound > 0)) {
        if (stage === 'held') bound -= dt;
        walker.flying = false;
        // (brought down, fast, when they are first on them; and kept from going high after)
        if (!taken) {
          if (yank) { if (walker.grounded || high < 0.15) { yank = false; said = said ?? 'down'; } else walker.vel.y = Math.min(walker.vel.y, -52); }
          else if (!walker.grounded && high > 2.9) walker.vel.y = Math.min(walker.vel.y, -30);
        }
        for (const c of chains) {
          if (c.st !== 'held') continue;
          // (its foot dragged after them over the ground, a little behind; its barb in them)
          want.set(walker.feet.x + Math.sin(c.ang) * 1.5, 0, walker.feet.z + Math.cos(c.ang) * 1.5);
          const was = tmp.copy(c.a); c.a.x += (want.x - c.a.x) * Math.min(1, dt * 4.5); c.a.z += (want.z - c.a.z) * Math.min(1, dt * 4.5); c.a.y = ground(c.a.x, c.a.z) - 0.05;
          if (was.distanceTo(c.a) > 2.5 * dt && Math.random() < 0.5) ember(c.a, 1, 2.5);
          c.e.set(mid.x + Math.sin(c.ang) * 0.2, mid.y - 0.05 + 0.25 * Math.sin(c.ang * 2), mid.z + Math.cos(c.ang) * 0.2);
          if (Math.random() < dt * 9) { tmp.copy(c.a).lerp(c.e, Math.random()); booms.tongue(tmp.x, tmp.y - 0.1, tmp.z, 0.07 + 0.09 * Math.random(), 0.32, 0, 0.6, 0, Math.random() < 0.3 ? PALETTE.cinder : PALETTE.warm, 0.9); }
        }
        if (stage === 'held' && bound <= 0) { for (const c of chains) if (c.st === 'held') { shed(c); c.st = 'off'; } bound = 0; yank = false; stage = 'idle'; said = 'off'; }
      }
      // (those going back down: their barbs fall, and are drawn in)
      let live = false;
      for (const c of chains) {
        if (c.st === 'back') { want.copy(c.a).sub(c.e); const left = want.length(), step = 34 * dt; if (left <= step) c.st = 'off'; else c.e.addScaledVector(want, step / left); }
        if (c.st !== 'off') live = true;
      }
      if (stage === 'idle' && live) stage = 'idle';
      if (!links) return said;
      // ---- drawn: each a curve from the ground to its barb, links set along it ----
      let nl = 0, nb = 0;
      const cool = stage === 'held' ? Math.min(1, 0.12 + bound / 5) : 1;
      for (const c of chains) {
        if (c.st === 'off') continue;
        const chord = c.a.distanceTo(c.e);
        // (going for them it comes round in a curve; on them, on the ground, it hangs out and down; high, it is drawn straight)
        C.copy(c.a).lerp(c.e, 0.5);
        if (c.st === 'reach') { tan.set(Math.cos(c.ang), 0, -Math.sin(c.ang)); C.addScaledVector(tan, Math.sin(Math.min(1, c.s * 4) * Math.PI) * c.wave * Math.min(1.6, chord * 0.25)); }
        else if (c.st === 'held') { const slack = Math.max(0, 1 - Math.max(0, high) / 2.4); C.x += Math.sin(c.ang) * 0.55 * slack; C.z += Math.cos(c.ang) * 0.55 * slack; C.y -= 0.45 * slack * Math.min(1, chord); }
        const arc = (chord + c.a.distanceTo(C) + C.distanceTo(c.e)) * 0.5, size = Math.max(1.3, arc / (PER * pitch)), n = Math.max(1, Math.min(PER, Math.round(arc / (pitch * size))));
        sc.setScalar(size);
        for (let i = 0; i < n; i++) {
          const s = (i + 0.5) / n, u = 1 - s;
          P.set(u * u * c.a.x + 2 * u * s * C.x + s * s * c.e.x, u * u * c.a.y + 2 * u * s * C.y + s * s * c.e.y, u * u * c.a.z + 2 * u * s * C.z + s * s * c.e.z);
          tan.set(2 * u * (C.x - c.a.x) + 2 * s * (c.e.x - C.x), 2 * u * (C.y - c.a.y) + 2 * s * (c.e.y - C.y), 2 * u * (C.z - c.a.z) + 2 * s * (c.e.z - C.z)).normalize();
          q.setFromUnitVectors(Y, tan); q2.setFromAxisAngle(Y, c.roll + (i % 2) * Math.PI / 2); q.multiply(q2);
          links.setMatrixAt(nl, m4.compose(P, q, sc)); heatL.array[nl] = (c.st === 'held' ? 0.25 + 0.75 * s * s : 0.5 + 0.5 * s) * cool; nl++;
        }
        tan.set(c.e.x - C.x, c.e.y - C.y, c.e.z - C.z); if (tan.lengthSq() < 1e-6) tan.set(0, 1, 0); tan.normalize();
        q.setFromUnitVectors(Y, tan); sc.setScalar(size * 1.15);
        P.copy(c.e).addScaledVector(tan, c.st === 'held' ? -barbLen * size * 0.9 : -barbLen * size * 0.2);
        barbs.setMatrixAt(nb, m4.compose(P, q, sc)); heatB.array[nb] = cool; nb++;
      }
      links.count = nl; barbs.count = nb;
      if (nl) { links.instanceMatrix.needsUpdate = true; heatL.needsUpdate = true; barbs.instanceMatrix.needsUpdate = true; heatB.needsUpdate = true; }
      return said;
    },
  };
}

// ===================================================================================== what falls of her Vigil
// The pieces of it fall as the pieces of the sky do when it is drawn too tight (sky.js): each a piece of a thick pane
// or of stone, an uneven polygon, no two alike; let go, they are soon slowed by the air to a float, and come down at
// a metre a second or less, each swaying and turning its own way, catching the light; they rest on the land a moment,
// and are gone. Glass: red, or black, the day through its edges; stone: dark, its broken edges alight.
export function createShards({ scene, air, world }) {
  const MAX = 2200, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const gg = new THREE.BufferGeometry();
  { const P6 = [[0.05, 0.62], [-0.38, 0.4], [-0.52, -0.12], [-0.12, -0.5], [0.44, -0.36], [0.56, 0.18]], T = 0.035, pos = [], nor = [], bar = [], cor = [];
    const tri = (a, b, c, n, ba, bb, bc, ca, cb, cc) => { pos.push(...a, ...b, ...c); nor.push(...n, ...n, ...n); bar.push(ba, bb, bc); cor.push(ca, cb, cc); };
    for (let i = 0; i < 6; i++) { const a = P6[i], b = P6[(i + 1) % 6], j = (i + 1) % 6;
      tri([0, 0, T], [a[0], a[1], T], [b[0], b[1], T], [0, 0, 1], 0, 1, 1, -1, i, j);
      tri([0, 0, -T], [b[0], b[1], -T], [a[0], a[1], -T], [0, 0, -1], 0, 1, 1, -1, j, i);
      const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey), sn = [ey / l, -ex / l, 0];
      tri([a[0], a[1], T], [a[0], a[1], -T], [b[0], b[1], -T], sn, 1, 1, 1, i, i, j); tri([a[0], a[1], T], [b[0], b[1], -T], [b[0], b[1], T], sn, 1, 1, 1, i, j, j); }
    gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    gg.setAttribute('rim', new THREE.Float32BufferAttribute(bar, 1)); gg.setAttribute('corner', new THREE.Float32BufferAttribute(cor, 1)); }
  const aHue = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2), aTint = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  aHue.setUsage(THREE.DynamicDrawUsage); aTint.setUsage(THREE.DynamicDrawUsage);
  gg.setAttribute('aHue', aHue); gg.setAttribute('aTint', aTint);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uSun: air.uniforms.uSun },
    vertexShader: /* glsl */ `
      attribute float rim; attribute vec2 aHue; attribute vec4 aTint; attribute float corner; varying float vRim; varying vec2 vH; varying vec4 vT; varying vec3 vN; varying vec3 vV; varying vec2 vP;
      void main() {
        vRim = rim; vH = aHue; vT = aTint; vP = position.xy;
        // (its outline drawn in or out at each corner by the piece's own chance: long splinters and stubby chips)
        vec3 pp = position;
        if (corner >= 0.0) { float h = fract(sin(corner * 12.9898 + aHue.x * 78.233 * 13.0) * 43758.5453); pp.xy *= 0.35 + 1.05 * h; }
        vec4 w = modelMatrix * instanceMatrix * vec4(pp, 1.0);
        vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
        vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun; varying float vRim; varying vec2 vH; varying vec4 vT; varying vec3 vN; varying vec3 vV; varying vec2 vP;
      void main() {
        if (vH.y <= 0.0) discard;
        vec3 n = faceforward(vN, -vV, vN);
        float cosv = abs(dot(n, vV)), fres = 0.04 + 0.96 * pow(1.0 - cosv, 5.0);
        vec3 r = reflect(-vV, n);
        float sun = pow(max(dot(r, uSun), 0.0), 140.0) * 7.0 + pow(max(dot(r, uSun), 0.0), 16.0) * 0.4;
        float edge = 1.0 - vRim, rimK = 1.0 - smoothstep(0.0, 0.05, edge);
        // (a band of light across it, that runs as it turns)
        float band = pow(max(0.0, sin(dot(vP, vec2(9.0, 5.0)) + vH.x * 20.0 + dot(n, vec3(4.0, 3.0, 5.0)))), 12.0);
        vec3 glass = vT.rgb * (0.55 + 1.3 * fres) + (vT.rgb + 0.06) * band * 1.6 + vec3(1.0, 0.92, 0.85) * sun + vec3(1.7, 0.75, 0.3) * rimK * 0.8;
        vec3 stone = vT.rgb * (0.55 + 0.6 * max(dot(n, uSun), 0.0)) + vec3(1.9, 0.62, 0.12) * rimK * (0.6 + 0.4 * sin(vH.x * 60.0));
        vec3 c = mix(stone, glass, vT.a);
        float a = mix(1.0, clamp(0.6 + 0.4 * fres + rimK + 0.4 * band + min(sun, 1.0), 0.0, 1.0), vT.a) * vH.y;
        gl_FragColor = vec4(c, a);
      }`,
  });
  const mesh = new THREE.InstancedMesh(gg, mat, MAX);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.count = MAX;
  scene.add(mesh);
  const pieces = Array.from({ length: MAX }, () => ({ live: false, p: V3(), v: V3(), q: new THREE.Quaternion(), spin: V3(), s: 1, sx: 1, sy: 1, t: 0, life: 1, hue: 0 }));
  const M = new THREE.Matrix4(), S = V3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = V3(0, 0, 1), face = V3(), roll = new THREE.Quaternion();
  for (let i = 0; i < MAX; i++) { M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); }
  let next = 0, any = false;
  const rnd = (k = 1) => (Math.random() - 0.5) * 2 * k;
  return {
    /** A piece let go at p, facing `inward`, going `v` (m/s): `size` (m), its colour, and whether it is glass (1) or stone (0). */
    spawn(p, inward, v, size, tint, glassy, { rise = 0, life = 0 } = {}) {
      const i = next++ % MAX, g = pieces[i];
      g.live = true; any = true; g.t = 0; g.life = life || 4 + 3.5 * Math.random(); g.hue = Math.random(); g.rise = rise;
      g.p.copy(p); g.v.copy(v);
      g.q.setFromUnitVectors(Z, face.copy(inward).normalize()).multiply(roll.setFromAxisAngle(Z, Math.random() * 6.283));
      g.spin.set(rnd(1.8), rnd(1.8), rnd(1.8)); g.s = size; g.sx = 0.5 + Math.random(); g.sy = 0.4 + 1.4 * Math.random();
      aTint.setXYZW(i, tint[0], tint[1], tint[2], glassy); aTint.needsUpdate = true;
    },
    step(dt) {
      if (!any) return;
      any = false;
      for (let i = 0; i < MAX; i++) {
        const g = pieces[i];
        if (!g.live) continue;
        g.t += dt;
        if (g.t >= g.life) { g.live = false; M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); aHue.setXY(i, 0, 0); continue; }
        any = true;
        // (thrown out, they are soon slowed by the air to a float, and fall slowly, each swaying and turning its own way)
        // (or, drawn up into the sky: faster and faster, hardly slowed)
        if (g.rise) { g.v.y += g.rise * dt; g.v.multiplyScalar(Math.exp(-dt * 0.25)); } else { g.v.y -= 1.7 * dt; g.v.multiplyScalar(Math.exp(-dt * 1.8)); }
        g.p.addScaledVector(g.v, dt);
        { const ph = g.hue * 40, tt = g.t; g.p.x += Math.sin(tt * 1.3 + ph) * 0.35 * dt; g.p.z += Math.cos(tt * 1.1 + ph * 1.7) * 0.35 * dt; g.p.y += Math.sin(tt * 2.1 + ph) * 0.12 * dt; }
        const fl = Math.max(world.ground(g.p.x, g.p.z), world.water);
        if (g.p.y < fl + 0.03) { g.p.y = fl + 0.03; if (g.v.y < 0) g.v.y *= -0.3; g.v.x *= 0.6; g.v.z *= 0.6; g.spin.multiplyScalar(0.5); }
        Q.setFromEuler(E.set(g.spin.x * dt, g.spin.y * dt, g.spin.z * dt)); g.q.multiply(Q);
        S.set(g.s * g.sx, g.s * g.sy, g.s); M.compose(g.p, g.q, S); mesh.setMatrixAt(i, M);
        aHue.setXY(i, g.hue, Math.min(1, g.t * 6) * (1 - Math.max(0, (g.t / g.life - 0.7) / 0.3)));
      }
      mesh.instanceMatrix.needsUpdate = true; aHue.needsUpdate = true;
    },
    clear() { for (let i = 0; i < MAX; i++) { pieces[i].live = false; M.makeScale(0, 0, 0); mesh.setMatrixAt(i, M); } mesh.instanceMatrix.needsUpdate = true; any = false; },
  };
}

// ===================================================================================== she
export function createLize({ air, world, ruin, fx, fire, scene, camera, walker: theirWalker, entities, player: you, heard, spells: other = {}, compile = null }) {
  // Whoever she is against. It was only ever whoever plays; it may now be another she is against as well (Mahoraga,
  // untamed, in the same place): `player` and `walker` below are whoever that is just now, in the one shape (an
  // entity to be struck and held, and its feet), so that all she does to the one she does to the other. `you` is
  // always whoever plays: their life, their eye, their leaving. (chooseFoe says which, and when it changes.)
  let player = you, walker = theirWalker;
  const U = air.uniforms;
  const ground = (x, z) => Math.max(world.ground(x, z), world.water - 1.3);
  const say = (what, o = {}) => heard?.('lize', { what, ...o });
  const S = SCALE;

  // ---- her body: fetched, and stood up (lize-body.js) ----
  let body = null, prepared = false;
  const ready = loadBody({ air }).then((made) => {
    body = made;
    scene.add(onlyShown(body.root)); scene.add(body.ghosts); if (body.bident) scene.add(body.bident.mesh);
    const shown = () => { if (phase === 'idle') { body.root.position.set(0, -500, 0); body.root.visible = false; } prepared = true; return body; };
    if (!compile) return shown();
    // (what she is drawn with, built by the card away from the frames)
    body.root.position.set(0, -500, 0); body.root.visible = true;
    return Promise.resolve(compile(body.root)).catch(() => {}).then(shown);
  }).catch((e) => { console.warn('Lize could not be made:', e); return null; });

  const booms = createBooms({ scene, air, fx });
  const shards = createShards({ scene, air, world });
  const sweep = createSweep({ scene, air, clock: booms.clock });
  const blades = createBlades({ scene, clock: booms.clock });
  const chains = createChains({ scene, air, fx, booms, ground, clock: booms.clock });
  const vespers = createVespers({ scene, air, camera, clock: booms.clock, world, shards });
  const chainMid = V();
  /** Her chains, this frame; and what they have just done to whoever called her. */
  function chainsFrame(dt) {
    const did = chains.frame(dt, chainMid.copy(walker.feet).setY(walker.feet.y + 0.95), walker, grabLock || player.held || act?.kind === 'impale');
    if (did === 'latch') { player.burn?.(4 * (player.most / 100), me); shake = Math.max(shake, 0.6); white = Math.max(white, 0.08); booms.burst(chainMid.clone(), 0.9, PALETTE.warm, 0.2); say('bang', { p: chainMid.clone() }); }
    else if (did === 'down') { shake = Math.max(shake, 0.8); ring(walker.feet, 0.4, 3.4, 0.4); for (let i = 0; i < 8; i++) { const a2 = (i / 8) * TAU; booms.tongue(walker.feet.x + Math.cos(a2) * 0.8, walker.feet.y, walker.feet.z + Math.sin(a2) * 0.8, 0.2 + 0.2 * Math.random(), 0.35, Math.cos(a2) * 5, 0, Math.sin(a2) * 5, PALETTE.cinder, 0.9); } say('land', { p: walker.feet.clone(), big: 0.7 }); }
    else if (did === 'off') say('snap', { p: chainMid.clone() });
  }
  // ---- where she goes to ash, and where she comes out of it: a ring of embers on the ground, drawn in to her as she
  // goes, thrown out from her as she comes ----
  const rings = Array.from({ length: 6 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 56).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), uT: booms.clock, uK: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: AIR + /* glsl */ `uniform float uT; uniform float uK; varying vec3 vP;
        void main() {
          float r = length(vP.xz), a = atan(vP.z, vP.x), n = aNoise(vec2(a * 5.0 + uT * 2.0, r * 6.0 - uT * 3.0));
          float band = smoothstep(0.72, 0.86, r) * smoothstep(1.0, 0.93, r) * (0.35 + 0.9 * n);
          gl_FragColor = vec4(mix(vec3(0.9, 0.16, 0.03), vec3(1.3, 0.8, 0.3), band) * band * (1.0 - uK) * 1.7, 1.0);
        }`,
    }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    return { m, on: false, t: 0, life: 0.4, r0: 1, r1: 1 };
  });
  function ring(at, r0, r1, life = 0.4) {
    const r = rings.find((x) => !x.on) ?? rings[0];
    r.on = true; r.t = 0; r.life = life; r.r0 = r0; r.r1 = r1; r.m.position.copy(at); r.m.position.y = ground(at.x, at.z) + 0.07; r.m.visible = true;
  }
  function ringsFrame(dt) { for (const r of rings) { if (!r.on) continue; r.t += dt; const k = r.t / r.life; if (k >= 1) { r.on = false; r.m.visible = false; continue; } r.m.scale.setScalar(lerp(r.r0, r.r1, ease(k))); r.m.material.uniforms.uK.value = k * k; } }
  /** She goes to ash: what she leaves of herself, burning; fire drawn in round her feet and up; embers going up in a spiral; ash. */
  function vanishFx() {
    body.ghost(); ashOff(10); if (me.pos.y < ground(me.pos.x, me.pos.z) + 1.2) ring(me.pos, 2.6, 0.3, 0.32);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, c = Math.cos(a), sn = Math.sin(a), x = me.pos.x + c * 1.1, z = me.pos.z + sn * 1.1; booms.tongue(x, me.pos.y, z, 0.28 + 0.3 * Math.random(), 0.34 + 0.2 * Math.random(), -c * 5 - sn * 4, 0, -sn * 5 + c * 4, i % 3 ? PALETTE.warm : PALETTE.cinder, 0.9); }
    for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, rr = 0.2 + Math.random() * 0.7; fx.spawn({ kind: 1, x: me.pos.x + Math.cos(a) * rr, y: me.pos.y + Math.random() * 1.6 * S, z: me.pos.z + Math.sin(a) * rr, vx: -Math.sin(a) * 3.5, vy: 3 + Math.random() * 4, vz: Math.cos(a) * 3.5, life: 0.5 + 0.4 * Math.random(), size: [0.06, 0.02], colour: [1.9, 0.8, 0.25], grav: 1, drag: 1.5 }); }
  }
  /** She comes out of ash: a ring of embers thrown out from her, low fire round her, ash off her. */
  function arriveFx() {
    ashOff(12, 0.5); if (me.pos.y < ground(me.pos.x, me.pos.z) + 1.2) ring(me.pos, 0.4, 3, 0.4); sweep.reset();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + Math.random() * 0.3, c = Math.cos(a), sn = Math.sin(a); booms.tongue(me.pos.x + c * 0.5, me.pos.y, me.pos.z + sn * 0.5, 0.2 + 0.25 * Math.random(), 0.3 + 0.2 * Math.random(), c * 6, 0, sn * 6, i % 2 ? PALETTE.warm : PALETTE.cinder, 0.85); }
  }

  // ---- her coals: small, black, alight inside; and the marks on the ground before it goes up ----
  const bombMat = new THREE.MeshLambertMaterial({ color: '#1a0d0a', emissive: '#ff5a1e', emissiveIntensity: 1.5 });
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
  // (what is to come is no longer drawn on the ground: it was asked for that the fight be clean of it. A mark is still
  // laid, and what it comes to still comes; it is only not shown. ?marks shows them again, to work on them)
  const SHOWN = (() => { try { return new URLSearchParams(location.search).has('marks'); } catch { return false; } })();
  const marks = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), markMat()); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; scene.add(m); return { m, on: false, p: V(), t: 0, delay: 1, r: 3, amount: 20 }; });
  // ---- Compline: the arrow. There is no bow to be seen: her left hand is out before her as if it had one, her right
  // drawn back, and between her hands and on beyond the left, an arrow of fire. All of it is there: a shaft, thin and
  // white at its heart, a sheath of flame about it; a head, broad and barbed, to a point, flame streaming back off
  // its barbs; and from its nock, flame streaming back past her hand. It is short when she first has it, and longer
  // and broader the further it is drawn. (Two flat shapes along it, set across one another, each turned to the eye.) ----
  const ARROW_TAIL = 0.24;
  const arrowM = (() => {
    const pos = new Float32Array(8 * 3), uv = new Float32Array([-ARROW_TAIL, -1, -ARROW_TAIL, 1, 1, -1, 1, 1, -ARROW_TAIL, -1, -ARROW_TAIL, 1, 1, -1, 1, 1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2)); g.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { uT: booms.clock, uK: { value: 1 }, uAsp: { value: 5 } },
      vertexShader: 'attribute vec2 aUv; varying vec2 vU; void main() { vU = aUv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      // (fire as fire moves: all of it is drawn through a field that streams back along the arrow from its head, in
      // great slow folds and small quick ones, so that its edges are never where they were, tongues come away from it
      // and thin out behind, and there are holes in it that open and close. `q`: along it and across, in the same measure.)
      fragmentShader: /* glsl */ `uniform float uT; uniform float uK; uniform float uAsp; varying vec2 vU;
        float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
        float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
        void main() {
          float u = vU.x, v = vU.y;
          vec2 q = vec2(u * uAsp, v);
          float big = fbm(vec2(q.x * 0.9 + uT * 3.4, q.y * 1.3 + uT * 0.35)), small = fbm(vec2(q.x * 2.6 + uT * 7.5, q.y * 3.2 - uT * 0.8));
          // (it wavers across, the more the further back from its head)
          float back = clamp(1.0 - u, 0.0, 1.3), vv = v + (big - 0.5) * 0.5 * back + (small - 0.5) * 0.16, av = abs(vv);
          // its heart: a shaft, white, that hardly moves
          float sw = 0.075 + 0.03 * small;
          float shaft = (1.0 - smoothstep(sw * 0.3, sw, abs(v + (big - 0.5) * 0.05))) * smoothstep(-0.03, 0.02, u) * (1.0 - smoothstep(0.84, 0.9, u));
          // the fire about it: a body of it all along, broader toward the nock, eaten into at its edges
          float bw = mix(0.66, 0.42, clamp(u, 0.0, 1.0)) * (0.75 + 0.6 * big);
          float body = (1.0 - smoothstep(bw * 0.25, bw, av)) * smoothstep(-0.04, 0.08, u) * (1.0 - smoothstep(0.8, 0.92, u));
          body *= smoothstep(0.1, 0.5, small + 0.7 * (1.0 - av / max(bw, 0.01)));
          // the head: broad at its base, barbed, to a point (t: 0 at its base, 1 at its point)
          float t = (u - 0.8) / 0.2, eat = (small - 0.5) * 0.26 + (big - 0.5) * 0.16, hw = (1.0 - t) * 0.9;
          float tri = step(0.0, t) * (1.0 - smoothstep(hw - 0.1, hw + 0.04, av + eat * (1.0 - t)));
          float barb = step(-0.5, t) * step(t, 0.0) * (1.0 - smoothstep(0.82, 0.96, av + eat)) * smoothstep(-t * 2.2 - 0.1, -t * 2.2 + 0.06, av + eat);
          float head = max(tri, barb), heart = step(0.0, t) * (1.0 - smoothstep(0.0, hw * 0.55, av));
          // fire off its barbs, torn back along either side and thinning
          float lb = clamp(-t / 2.4, 0.0, 1.0);
          float lick = step(t, 0.0) * (1.0 - smoothstep(0.0, 0.2 + 0.2 * big, abs(av - (0.86 - lb * 0.42)))) * (1.0 - lb) * (1.0 - lb) * smoothstep(0.3, 0.62, small + 0.25 * (1.0 - lb));
          // and from its nock: a plume of it, streaming back past her hand, opening and breaking up
          float tt = clamp(-u / ${ARROW_TAIL.toFixed(2)}, 0.0, 1.0), tw = (0.3 + 0.6 * tt) * (0.6 + 0.8 * big);
          float tail = (1.0 - smoothstep(0.02, 0.1, u)) * (1.0 - smoothstep(tw * 0.2, tw, av)) * pow(1.0 - tt, 0.8) * smoothstep(0.2 + 0.4 * tt, 0.75, small + 0.5 * (1.0 - av / max(tw, 0.01)));
          float heat = clamp(shaft * 1.5 + body * 1.05 + head * 0.9 + heart * 0.8 + lick * 0.8 + tail * 1.0, 0.0, 2.0);
          vec3 col = mix(vec3(1.5, 0.1, 0.01), vec3(2.5, 0.75, 0.08), smoothstep(0.08, 0.5, heat));
          col = mix(col, vec3(2.8, 1.5, 0.3), smoothstep(0.45, 0.95, heat));
          col = mix(col, vec3(3.2, 2.8, 1.9), smoothstep(1.0, 1.7, heat));
          float a = clamp(heat * 1.5, 0.0, 1.0) * uK;
          gl_FragColor = vec4(col * a, a);
        }`,
    }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
    return m;
  })();
  const aS = V(), aS2 = V(), aA = V(), aB = V();
  /** The arrow laid from its nock `p`, the way `d`, so long and so broad (m), turned to the eye. */
  function arrowAt(p, d, len, wide) {
    aA.copy(p).addScaledVector(d, -ARROW_TAIL * len); aB.copy(p).addScaledVector(d, len);
    aS.copy(camera.position).sub(p).cross(d); if (aS.lengthSq() < 1e-6) aS.set(0, 1, 0); aS.normalize(); aS2.copy(d).cross(aS).normalize();
    const P = arrowM.geometry.attributes.position, put = (i, q, s, k) => P.setXYZ(i, q.x + s.x * wide * k, q.y + s.y * wide * k, q.z + s.z * wide * k);
    put(0, aA, aS, -1); put(1, aA, aS, 1); put(2, aB, aS, -1); put(3, aB, aS, 1); put(4, aA, aS2, -1); put(5, aA, aS2, 1); put(6, aB, aS2, -1); put(7, aB, aS2, 1);
    P.needsUpdate = true; arrowM.material.uniforms.uAsp.value = len / Math.max(wide, 0.01);
  }
  // (the bow: whether she has it, how far it is open, how far drawn, how far the arrow is grown; where it is aimed.
  // The arrow loosed: where its nock is, the way it goes, how long and thick it is. Where one has come down: the place burns.)
  const bow = { on: false, k: 0, draw: 0, grow: 0, aim: V(), dir: V(0, 0, 1), dark: 0 };
  const shaft = { on: false, p: V(), d: V(), len: 1, th: 0.05, t: 0, home: false, left: 0 };
  const pyres = [];
  let glare = 0, lastPyre = null, clashN = 0, clutchN = 0;
  // ---- ribbons of fire: long, wide, flowing. Out of her hand and round and round her, before she has the bow; drawn
  // in between her hands; and, as she draws, streaming out behind the bow and behind her, further and higher. ----
  const RIB_N = 4, RIB_SEG = 56;
  const ribbons = Array.from({ length: RIB_N }, (_, j) => {
    const n = RIB_SEG + 1, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
    for (let i = 0; i < n; i++) { uv[i * 4] = uv[i * 4 + 2] = i / RIB_SEG; uv[i * 4 + 1] = -1; uv[i * 4 + 3] = 1; if (i < RIB_SEG) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { uT: booms.clock, uK: { value: 0 }, uHead: { value: 0 }, uSeed: { value: j * 3.7 } },
      vertexShader: 'attribute vec2 aUv; varying vec2 vU; void main() { vU = aUv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform float uT; uniform float uK; uniform float uHead; uniform float uSeed; varying vec2 vU;
        float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
        float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
        void main() {
          float u = vU.x, v = vU.y;
          float big = fbm(vec2(u * 9.0 - uT * 2.6 + uSeed, v * 1.2 + uSeed)), small = fbm(vec2(u * 26.0 - uT * 6.0 + uSeed, v * 3.0));
          float av = abs(v + (big - 0.5) * 0.5), e = 1.0 - av;
          float flame = smoothstep(0.0, 0.5, e) * smoothstep(0.15, 0.6, small + 0.6 * e);
          float core = smoothstep(0.45, 0.95, e + (big - 0.5) * 0.3);
          vec3 col = mix(vec3(1.6, 0.13, 0.02), vec3(2.6, 1.1, 0.18), core); col = mix(col, vec3(3.0, 2.5, 1.5), smoothstep(0.75, 1.0, core));
          float a = clamp(flame + core * 0.5, 0.0, 1.0) * uK * smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(uHead - 0.14, uHead, u + (small - 0.5) * 0.06));
          gl_FragColor = vec4(col * a, a);
        }`,
    });
    const mesh = new THREE.Mesh(g, mat); mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 5; scene.add(mesh);
    return { mesh, pos, pts: new Float32Array(n * 3), a0: j * 1.9 + 0.4, dir: j % 2 ? -1 : 1 };
  });
  const rib = { mode: 'off', k: 0, t: 0, g: 0, grow: 0, anchor: V(), ball: V() };
  // (the instant held, in fire, as she draws: over the whole view, for a few hundredths of a second, again and again,
  // each sooner after the last; what the page draws it from. post.pyre, page.js)
  const held2 = { at: V(), k: 0, flip: 1, left: 0, next: 0, keep: 0 };
  // (against another, and far from whoever plays, it is not theirs to see: the picture is left as it is)
  // (`keep`: for a pulse of a thing that has many (the arrow, as she draws it): how long the page is to keep the ink
  // up after it, waiting for the next (s). Each such pulse turns the ink about, and the last, given none, brings the
  // game back: page.js pyre.)
  const instant = (at, long, k = 1, dir = null, wide = 0.35, keep = 0) => { held2.keep = 0; if (player !== you) { k *= clamp(1.5 - camera.position.distanceTo(at) / 36, 0, 1); if (k < 0.2) return; } held2.keep = keep; held2.dir = dir; held2.wide = wide; held2.at.copy(at); held2.left = Math.max(held2.left, long); held2.k = k; held2.flip = (held2.flip > 0 ? -1 : 1) * (1 + Math.floor(Math.random() * 6)); };
  // (the fuse that runs over the ground to where she comes: a line of sparks, its burning end bright)
  const fuse = { on: false, from: V(), to: V(), k: 0 };

  // ---- what is shown over the view: her name and her life; the words; the end ----
  const hud = sharedHud ??= (() => {
    if (typeof document === 'undefined') return null;
    const css = document.createElement('style');
    css.textContent = `
      #lz { position: fixed; left: 50%; bottom: 7vh; transform: translateX(-50%); width: min(56vw, 86vh); display: flex; flex-direction: column; pointer-events: none; color: #f6eee4; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; text-align: center; opacity: 0; transition: opacity 1.2s ease; text-shadow: 0 0.1vh 0.6vh rgba(10, 4, 2, 0.85); }
      #lz.on { opacity: 1; }
      #lz .n { font-size: 1.45vh; letter-spacing: 0.34em; text-transform: uppercase; opacity: 0.88; }
      #lz .b { position: relative; height: 0.62vh; margin: 0.9vh 0 0; background: rgba(14, 8, 6, 0.55); box-shadow: 0 0 0 1px rgba(246, 230, 214, 0.28); }
      #lz .b i { position: absolute; inset: 0; transform-origin: left; }
      #lz .b .lag { background: rgba(255, 140, 60, 0.6); transition: transform 0.9s ease 0.35s; }
      #lz .b .now { background: linear-gradient(#fff3e6, #e0b9a0); }
      #lz.rage .b .now { background: linear-gradient(#ffd2a8, #ff7a2a); }
      #lz.two .b .now { background: linear-gradient(#ff9c7a, #c8102a); }
      #lz.two .b { height: 0.8vh; box-shadow: 0 0 0 1px rgba(255, 190, 150, 0.45), 0 0 1.2vh rgba(200, 16, 42, 0.5); }
      #lz-say { position: fixed; left: 0; right: 0; bottom: 17vh; pointer-events: none; text-align: center; color: #f3ebe0; font: italic 2.7vh/1.4 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; letter-spacing: 0.08em; text-shadow: 0 0 1.2vh rgba(0, 0, 0, 0.95), 0 0.2vh 0.4vh rgba(0, 0, 0, 0.9); }
      #lz-say span { display: block; opacity: 0; transform: translateY(0.6vh); transition: opacity 0.8s ease, transform 0.8s ease, letter-spacing 2.2s ease; }
      #lz-say span.in { opacity: 1; transform: none; }
      #lz-say span.name { font-style: normal; font-size: 4.2vh; letter-spacing: 0.5em; text-transform: uppercase; }
      #lz-say span.name.in { letter-spacing: 0.62em; }
      #lz-say span.boom { font-style: normal; font-size: 5.4vh; letter-spacing: 0.3em; color: #fff1d6; }
      #lz-end { position: fixed; left: 0; right: 0; top: 40vh; pointer-events: none; text-align: center; color: #f6ecdc; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; opacity: 0; transition: opacity 2s ease; text-shadow: 0 0 1.6vh rgba(0, 0, 0, 0.8); }
      #lz-end.on { opacity: 1; }
      #lz-end .r { width: 0; height: 1px; margin: 1.6vh auto; background: linear-gradient(90deg, transparent, #ff9a5a, transparent); transition: width 2.4s ease 0.3s; }
      #lz-end.on .r { width: min(52vw, 70vh); }
      #lz-end .w { font-size: 3.3vh; letter-spacing: 0.58em; text-transform: uppercase; padding-left: 0.58em; }
      #lz-end .s { margin-top: 0.4vh; font-size: 1.4vh; letter-spacing: 0.3em; text-transform: uppercase; opacity: 0.7; }
      body.shot #lz, body.shot #lz-say, body.shot #lz-end, body.menued #lz, body.menued #lz-say { display: none; }`;
    document.head.appendChild(css);
    const box = document.createElement('div'); box.id = 'lz';
    box.innerHTML = `<div class="n">${HP_NAME}</div><div class="b"><i class="lag"></i><i class="now"></i></div>`;
    const sayEl = document.createElement('div'); sayEl.id = 'lz-say';
    const end = document.createElement('div'); end.id = 'lz-end';
    end.innerHTML = '<div class="r"></div><div class="w">Sister Lize Defeated</div><div class="r"></div><div class="s">her vigil is ended</div>';
    document.body.append(box, sayEl, end);
    const now = box.querySelector('.now'), lag = box.querySelector('.lag');
    let shownK = -1;
    return {
      show(on) { box.classList.toggle('on', on); },
      name(text) { box.querySelector('.n').textContent = text; },
      two(on) { box.classList.toggle('two', on); },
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
    name: 'Lize', faction: 'wild', alive: false, solid: true, radius: 0.45, height: TALL * S,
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
  let wrath = 0;
  let viewWant = 0, viewT = 0, cineFov = 0, fovShown = 0, grabLock = false;
  // her feet, and the stride
  let gait = 0, speedNow = 0, feetAt = [[0.1, 0.03], [-0.1, -0.04]];
  const feet = [1, -1].map((k) => ({ k, at: V(), want: V() }));
  // what she is doing with herself, eased toward each frame
  const P = { hips: [0, 0, 0], hipTurn: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: { at: [0.2, 0.83, 0.02], bend: [0.2, -0.3, -1] }, armR: { at: [-0.2, 0.83, 0.02], bend: [-0.2, -0.3, -1] } };
  const W = JSON.parse(JSON.stringify(P));
  // (and how fast each is going there: she is sprung, not eased)
  const zero = () => ({ hips: [0, 0, 0], hipTurn: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: { at: [0, 0, 0], bend: [0, 0, 0] }, armR: { at: [0, 0, 0], bend: [0, 0, 0] } });
  let PV = zero();
  // (her right arm afire, and the red of her alight: how much, and how much wanted; and how far gone to ash she is, stepping)
  let armK = 0, armWant = 0, fissK = 0, fissWant = 0, veil = 0, veilWant = 0;
  // (what has been done of her coming)
  const cine = { snap: false, lit: false };
  let still = false;
  // ---- the second of her: brought to half, she takes up her bident, and what she can take is three times what it was ----
  let phase2 = false, lifeMax = LIFE;
  // (her bident: how much of it is there; the way it points, as she faces, wanted and eased toward; whether it follows her arm; its points, in the world)
  let spearShow = 0, spearW = [-0.06, 1, 0.1], spearSnap = 10, spearArm = false, twoHand = false;
  const spearP = [-0.06, 1, 0.1], spearTip = V(), spearDir = V(0, 1, 0), UP = V(0, 1, 0);
  // (her hands: what each is asked to be turned to this frame (as she faces), and where the middle of each palm is)
  let spearLoose = null;
  const handAsk = { R: null, L: null }, palmR = V(), palmL = V(), dFwd = V(), dSide = V(), dDir = V(), dMid = V(), tipWas = V(), handWas = V();
  /** Her hands joined, palm to palm, as in prayer. */
  const joined = () => { handAsk.R = { kind: 'palm', dir: [1, 0.15, 0] }; handAsk.L = { kind: 'palm', dir: [-1, 0.15, 0] }; };
  // (what she leaves where she was, as she goes fast: how long till the next)
  let ghostT = 0;
  const trail = (dt, every) => { ghostT -= dt; if (ghostT <= 0) { ghostT = every; body.ghost(); } };
  let snap = 12, swingK = 0;

  const fwdOf = (y, out) => out.set(Math.sin(y), 0, Math.cos(y));
  const leftOf = (y, out) => out.set(Math.cos(y), 0, -Math.sin(y));
  /** A point of her body, as she faces (m, as she stands), in the world. */
  const bodyAt = (x, y, z, out = V()) => { fwdOf(yaw, fwd); leftOf(yaw, side); return out.copy(me.pos).addScaledVector(side, x * S).addScaledVector(fwd, z * S).setY(me.pos.y + y * S); };
  const mid = (out = V()) => out.copy(me.pos).setY(me.pos.y + 1.05 * S);
  const target = () => player.pos;
  const targetMid = (out = V()) => out.copy(player.pos).setY(player.pos.y + (player === you ? 1.0 : 0.5 * (player.of?.height ?? 2)));
  // ---- whom: whoever struck her last, if lately; else the nearer. Not changed while she has anyone, nor in the midst of a thing ----
  let foeFor = 9, struckBy = null, struckAt = -99, foeClock = 0;
  /** What a thing she does is, to one who learns what is done to him (Mahoraga: adaptation.js). */
  const PHEN = { thrust: 'bident', sweep: 'bident', impale: 'bident', lance: 'bident', rush: 'bident', slashes: 'bident', flurry: 'bident', plunge: 'bident', skythrow: 'bident', vault: 'bident', aerial: 'bident', compline: 'compline', chain: 'chain', chains: 'chain', snap: 'chain', vigil: 'vespers', stations: 'vespers', grab: 'ash', barrage: 'ash', punch: 'ash', kick: 'ash', flick: 'ash' };
  const phen = () => PHEN[act?.kind] ?? 'ember';
  function chooseFoe(dt) {
    foeClock += dt; foeFor += dt;
    const gone = player !== you && (player.felled || !player.alive);
    if (!gone && (act || grabLock || player.held || !chains.idle || foeFor < 2.5)) return;
    const near = (o) => Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) * (struckBy === o && foeClock - struckAt < 7 ? 0.35 : 1);
    let best = you, bd = you.felled ? 1e9 : near(you);
    for (const o of entities.list) {
      if (o === me || o === you || !o.alive || !o.prey || o.prey.felled || !entities.hostile(me, o)) continue;
      const d = near(o);
      if (d < bd && Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) < 70) { bd = d; best = o; }
    }
    turnTo(best);
  }
  /** She is against that one now (whoever plays, or another that can be held), whatever she was doing to the other. */
  function turnTo(best) {
    const want = best === you ? you : best.prey;
    if (want === player) return;
    if (grabLock) { if (player.held) player.release(me); grabLock = false; viewWant = 0; cineFov = 0; }
    if (!chains.idle) chains.clear();
    player = want; walker = best === you ? theirWalker : best.prey.walker; foeFor = 0;
  }

  // ===================================================================================== going off
  /**
   * An explosion at p, `r` (m) at its most: fire, smoke, sparks, what is about it thrown and broken, the ground torn.
   * `hurt`: how much it does to whoever is in it (none, if 0); `push`, `lift`: how hard it throws them; `power`: how hard
   * it breaks what is built (0: not at all).
   */
  const RAYS = [[1.6, 1.1, 0.45], [1.7, 0.45, 0.2], [1.7, 1.4, 0.9], [1.6, 1.1, 0.45], [1.6, 1.1, 0.45], [0.7, 0.6, 0.55]];
  function boom(p, r, { hurt = 0, push = 0, lift = 0, power = 0.6, dark = 0.4, quiet = false, scorch = true, pal = PALETTE.warm } = {}) {
    booms.burst(p, r, pal, dark);
    // (tongues of flame up out of it; ash coming down after; and where it was on the ground, it burns a while)
    for (let i = 0; i < Math.round(4 + 4 * r); i++) { const a = Math.random() * TAU, rr = r * 0.6 * Math.sqrt(Math.random()); booms.tongue(p.x + Math.cos(a) * rr, p.y + rnd(r * 0.2), p.z + Math.sin(a) * rr, r * (0.22 + 0.2 * Math.random()), 0.5 + 0.5 * Math.random(), rnd(2), 3 + Math.random() * 5, rnd(2), pal, 0.55 + 0.4 * Math.random()); }
    for (let i = 0; i < Math.round(3 + 2 * r); i++) { const a = Math.random() * TAU, rr = r * (0.3 + Math.random()); fx.spawn({ kind: 2, x: p.x + Math.cos(a) * rr, y: p.y + r * (0.6 + Math.random()), z: p.z + Math.sin(a) * rr, vx: rnd(0.6), vy: 0.3 * Math.random(), vz: rnd(0.6), life: 2 + 1.5 * Math.random(), size: [0.07, 0.1], colour: [0.34, 0.32, 0.33], alpha: 0.75, grav: -0.7, drag: 0.6 }); }
    if (scorch && hurt > 0 && p.y - ground(p.x, p.z) < r * 0.9) burnAt(p.x, p.z, r * 0.55, 1.4 + 0.5 * r);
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
    if (hurt > 0 || push > 0) entities.harm({ kind: 'blow', at: p, r: r * 1.25, amount: hurt, push, lift, phenomenon: phen(), from: me, falloff: true });
    const near = Math.max(0, 1 - camera.position.distanceTo(p) / (25 + 8 * r));
    shake = Math.max(shake, Math.min(1.1, 0.25 + 0.3 * r) * near);
    if (r >= 3.5) white = Math.max(white, 0.35 * near);
    if (!quiet) say('boom', { p: p.clone(), big: Math.min(1.5, r / 3) });
  }
  let pushT = 9;

  // ===================================================================================== Compline
  const bTop = V(), bBot = V(), bHead = V(), bAt = V(), bWant = V(), rC = V(), rF = V(), rS = V(), rP = V(), rT = V(), rW = V();
  /** Where a ribbon is, a way along it (`s`, 0 at its root to 1). */
  function ribPoint(j, s, out) {
    const r = ribbons[j], t = rib.t, ph = j * 1.7;
    if (rib.mode === 'back') {
      // (streaming out behind: from the hand her bow is in, and from her back; to either side, and up; further and higher the more it is drawn)
      const w = rib.grow, sj = j % 2 ? 1 : -1, hi = j < 2 ? 1 : 0.4, root = j < 2 ? palmL : rC;
      const back = 0.3 + (2.0 + 3.4 * w) * s, lat = sj * (0.2 + (1.5 + 2.1 * w) * s) * (0.72 + 0.28 * Math.sin(t * 2.1 + ph + s * 3));
      const up = hi * (0.15 + (1.1 + 2.7 * w) * s * (0.6 + 0.4 * Math.sin(s * 5 - t * 2.6 + ph))) + 0.25 * Math.sin(s * 9 - t * 4 + ph) * s;
      return out.copy(root).addScaledVector(rF, -back).addScaledVector(rS, lat).setY(root.y + up);
    }
    // (round and round her, wide: rooted in her hand; and, gathered, drawn in to what is between her hands)
    const tight = 1 - 0.9 * rib.g, ang = r.a0 + r.dir * (t * (1.5 + 0.3 * j) + s * (3.6 + 0.5 * j));
    const rad = (0.8 + 3.0 * s + 0.6 * Math.sin(s * 6 + t * 1.7 + ph)) * tight, y = (0.2 + 0.6 * s + 1.5 * s * Math.sin(s * 4.1 + t * 1.3 + ph)) * tight;
    out.set(rC.x + Math.cos(ang) * rad, rC.y - 0.1 + y, rC.z + Math.sin(ang) * rad);
    return out.lerp(rib.anchor, 1 - smooth(s, 0, 0.24) * (1 - 0.5 * rib.g));
  }
  function ribbonsFrame(dt) {
    const on = rib.mode !== 'off' && phase === 'fight';
    rib.k += ((on ? 1 : 0) - rib.k) * Math.min(1, dt * (on ? 6 : 8)); rib.t += dt;
    const seen = rib.k > 0.02 && Boolean(body);
    for (const r of ribbons) r.mesh.visible = seen;
    if (!seen) return;
    mid(rC); fwdOf(yaw, rF); leftOf(yaw, rS);
    const n = RIB_SEG + 1, wide = rib.mode === 'back' ? 0.75 + 1.0 * rib.grow : 1;
    for (let j = 0; j < RIB_N; j++) {
      const r = ribbons[j], pts = r.pts, pos = r.pos, u = r.mesh.material.uniforms;
      u.uK.value = rib.k; u.uHead.value = rib.mode === 'back' ? 0.3 + 0.75 * rib.grow : rib.mode === 'gather' ? 1.05 - 0.8 * rib.g : clamp((rib.t - j * 0.1) / 0.65, 0, 1) * 1.05;
      for (let i = 0; i < n; i++) { ribPoint(j, i / RIB_SEG, rP); pts[i * 3] = rP.x; pts[i * 3 + 1] = rP.y; pts[i * 3 + 2] = rP.z; }
      for (let i = 0; i < n; i++) {
        const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, s = i / RIB_SEG;
        rP.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]); rT.set(pts[b] - pts[a], pts[b + 1] - pts[a + 1], pts[b + 2] - pts[a + 2]);
        rW.copy(camera.position).sub(rP).cross(rT); const l = rW.length(); if (l > 1e-5) rW.divideScalar(l); else rW.set(0, 1, 0);
        const w = (0.07 + 0.3 * Math.sin(Math.PI * Math.min(1, s * 1.12)) ** 0.7) * wide * S;
        pos[i * 6] = rP.x - rW.x * w; pos[i * 6 + 1] = rP.y - rW.y * w; pos[i * 6 + 2] = rP.z - rW.z * w;
        pos[i * 6 + 3] = rP.x + rW.x * w; pos[i * 6 + 4] = rP.y + rW.y * w; pos[i * 6 + 5] = rP.z + rW.z * w;
      }
      r.mesh.geometry.attributes.position.needsUpdate = true;
    }
  }
  /** Her bow and the arrow on it, where her hands are (after she is posed). */
  function bowFrame(dt) {
    ribbonsFrame(dt);
    bow.k += ((bow.on ? 1 : 0) - bow.k) * Math.min(1, dt * (bow.on ? 4.5 : 10));
    bow.dark += ((bow.on ? bow.grow : 0) - bow.dark) * Math.min(1, dt * 3);
    glare = Math.max(0, glare - dt * 1.6);
    const seen = bow.k > 0.02 && body && phase === 'fight';
    arrowM.visible = Boolean((seen && bow.on) || shaft.on);
    if (!seen || !bow.on) return;
    // (the arrow: from her right hand, by her left, on toward them; longer and broader as it is drawn; a moment in coming to be)
    bow.dir.copy(bow.aim).sub(palmR).normalize();
    const len = lerp(1.3, 4.3, bow.grow) * S * (0.35 + 0.65 * bow.k), th = lerp(0.5, 1.15, bow.grow) * S * bow.k;
    arrowAt(palmR, bow.dir, len, th); arrowM.material.uniforms.uK.value = Math.min(1, bow.k * 1.3);
    shaft.len = len; shaft.th = th;
    bHead.copy(palmR).addScaledVector(bow.dir, len);
    // (fire off the length of it, a little; and off its head)
    for (let i = Math.floor(dt * (14 + 40 * bow.grow) + Math.random()); i > 0; i--) { const q = Math.random(); booms.tongue(palmR.x + bow.dir.x * len * q + rnd(0.04), palmR.y + bow.dir.y * len * q - 0.08, palmR.z + bow.dir.z * len * q + rnd(0.04), 0.06 + 0.1 * bow.grow * Math.random(), 0.22, -bow.dir.x * 2, 0.5, -bow.dir.z * 2, Math.random() < 0.5 ? PALETTE.pale : PALETTE.warm, 0.9); }
    for (let i = Math.floor(dt * (20 + 60 * bow.grow) + Math.random()); i > 0; i--) booms.tongue(bHead.x - bow.dir.x * 0.5 * th + rnd(th * 0.5), bHead.y - bow.dir.y * 0.5 * th + rnd(th * 0.5) - 0.08, bHead.z - bow.dir.z * 0.5 * th + rnd(th * 0.5), 0.1 + 0.22 * bow.grow * Math.random(), 0.26, -bow.dir.x * (3 + 5 * bow.grow), 0.8, -bow.dir.z * (3 + 5 * bow.grow), Math.random() < 0.4 ? PALETTE.pale : PALETTE.warm, 0.9);

    fx.spawn({ kind: 6, x: bHead.x, y: bHead.y, z: bHead.z, life: 0.07, size: [0.8 + 4.2 * bow.grow, 1.2 + 5 * bow.grow], colour: [1, 0.62, 0.25], alpha: 0.3 + 0.45 * bow.grow });
    // (embers out of the air all round, drawn in to its head: more of them, and from further, as it grows)
    for (let i = Math.floor(dt * (24 + 130 * bow.grow) + Math.random()); i > 0; i--) {
      const a2 = Math.random() * TAU, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), rr = 2 + (2 + 5 * bow.grow) * Math.random(), life = 0.3 + 0.25 * Math.random();
      fx.spawn({ kind: 1, x: bHead.x + Math.cos(a2) * q * rr, y: bHead.y + u * rr, z: bHead.z + Math.sin(a2) * q * rr, vx: -Math.cos(a2) * q * rr / life, vy: -u * rr / life, vz: -Math.sin(a2) * q * rr / life, life, size: [0.05 + 0.05 * bow.grow, 0.02], colour: Math.random() < 0.25 ? [2.4, 2.0, 1.4] : [1.9, 0.85, 0.28] });
    }
  }
  const arrowThing = {
    get p() { return bHead; }, col: [1.6, 0.8, 0.25], big: 2.2,
    seize() { if (!shaft.on || shaft.caught) return false; shaft.caught = true; return true; },
    carry(p) { shaft.p.copy(p).addScaledVector(shaft.d, -shaft.len); },
    loose(way) { shaft.caught = false; if (way) { shaft.d.copy(way).normalize(); shaft.turned = true; } shaft.home = false; shaft.left = 400; shaft.t = 0; },
  };
  /** The arrow, loosed: on its way, and what it comes to. */
  function shaftFrame(dt) {
    if (!shaft.on) return;
    // (held in a strand of the sky: it burns where it is held, and goes nowhere)
    if (shaft.caught) { bHead.copy(shaft.p).addScaledVector(shaft.d, shaft.len); arrowAt(shaft.p, shaft.d, shaft.len, shaft.th); arrowM.material.uniforms.uK.value = 1; fx.spawn({ kind: 6, x: bHead.x, y: bHead.y, z: bHead.z, life: 0.08, size: [5, 7], colour: [1, 0.66, 0.3], alpha: 0.7 }); return; }
    shaft.t += dt;
    // (at one who is here one moment and there the next, it turns after him)
    if (shaft.home && !player.felled) { bWant.copy(targetMid(tmp3)).sub(shaft.p).normalize(); shaft.d.lerp(bWant, Math.min(1, dt * 16)).normalize(); }
    const far = SHAFT_SPEED * dt, n = Math.max(1, Math.ceil(far / 1.2));
    let hit = null;
    for (let i = 0; i < n && !hit; i++) {
      shaft.p.addScaledVector(shaft.d, far / n); bHead.copy(shaft.p).addScaledVector(shaft.d, shaft.len); shaft.left -= far / n;
      booms.tongue(bHead.x + rnd(0.2), bHead.y, bHead.z + rnd(0.2), 0.35 + 0.4 * Math.random(), 0.4 + 0.3 * Math.random(), 0, 1.5, 0, i % 2 ? PALETTE.pale : PALETTE.warm, 0.9);
      if (i % 2 === 0) fx.spawn({ kind: 1, x: shaft.p.x, y: shaft.p.y, z: shaft.p.z, vx: rnd(5), vy: rnd(5), vz: rnd(5), life: 0.4 + 0.4 * Math.random(), size: [0.08, 0.03], colour: [2.2, 1.2, 0.45], drag: 1.5 });
      const g = ground(bHead.x, bHead.z);
      // (sent back at her, it is she it comes to)
      const onHer = shaft.turned && Math.hypot(bHead.x - me.pos.x, bHead.z - me.pos.z) < 1.6 && bHead.y > me.pos.y - 0.5 && bHead.y < me.pos.y + me.height + 0.8;
      if (onHer || bHead.y <= g + 0.15 || shaft.t > (shaft.turned ? 4 : 1.5) || (!shaft.home && shaft.left <= 0) || (!shaft.turned && bHead.distanceTo(targetMid(tmp3)) < (shaft.home ? 3 : 1.5)) || (ruin && ruin.touches(bHead, 0.5))) { hit = bHead.clone(); if (onHer) shaft.struckHer = true; }
    }
    arrowAt(shaft.p, shaft.d, shaft.len, shaft.th); arrowM.material.uniforms.uK.value = 1;
    fx.spawn({ kind: 6, x: bHead.x, y: bHead.y, z: bHead.z, life: 0.08, size: [5, 7], colour: [1, 0.66, 0.3], alpha: 0.7 });
    if (hit) { const hers = shaft.struckHer; shaft.on = false; shaft.turned = false; shaft.struckHer = false; pyre(hit); if (hers) takes({ kind: 'space', amount: 1400, at: hit, dir: shaft.d.clone().setY(0).normalize(), push: 14, lift: 5 }); }
  }
  /**
   * Where it comes down: the ground is opened there, wide and deep; what is built there is gone, and what stands about
   * it thrown down; fire stands up out of it as high as a tower, and more after it all round, and the place burns;
   * what was earth and stone is thrown up out of it molten, white and then red, and comes down again and runs.
   * Whoever is near takes most of what they can take; whoever is against her and can be held (Mahoraga) is ash.
   */
  function pyre(p) {
    // (come down on one who stands on the ground, it is the ground under him that is opened)
    const g = ground(p.x, p.z), low = p.y - g < 6, c = V(p.x, low ? g + 0.5 : p.y, p.z), wet = g <= world.water;
    lastPyre = [c.x, c.y, c.z, g]; instant(c, 0.2, 1, shaft.d ? shaft.d.clone() : null, 0.8);
    boom(c, PYRE_R * 0.8, { power: 1.8, dark: 0.85, pal: PALETTE.pale });
    if (low && world.digs && !wet) world.dig(c.x, c.z, 7.5, 2.7);
    ruin?.erase?.(c, 5.5, {});
    for (let i = 0; i < 8; i++) { const a2 = (i / 8) * TAU + 0.3, x = c.x + Math.cos(a2) * 6, z = c.z + Math.sin(a2) * 6; later(0.07 + i * 0.018, () => boom(V(x, ground(x, z) + 0.6, z), 3.3, { power: 0.8, quiet: i % 2 === 1, pal: i % 3 ? PALETTE.warm : PALETTE.cinder, dark: 0.5 })); }
    for (let i = 0; i < 12; i++) { const a2 = (i / 12) * TAU, x = c.x + Math.cos(a2) * 10.5, z = c.z + Math.sin(a2) * 10.5; later(0.22 + i * 0.014, () => boom(V(x, ground(x, z) + 0.5, z), 2.4, { power: 0.5, quiet: i % 3 !== 0, pal: PALETTE.warm, dark: 0.4 })); }
    burnAt(c.x, c.z, 8.5, PYRE_BURNS); if (fire && !wet) fire.scorch(c.x, c.z, 8);
    pyres.push({ p: V(c.x, g, c.z), t: 0, life: PYRE_BURNS, r: 8.5 });
    // (a pillar of it)
    for (let i = 0; i < 46; i++) booms.tongue(c.x + rnd(2.6), g + 0.3 + i * 0.4, c.z + rnd(2.6), 1.7 + 2.4 * Math.random(), 0.8 + 0.9 * Math.random(), rnd(2), 9 + 9 * Math.random(), rnd(2), i % 3 ? PALETTE.warm : PALETTE.pale, 0.75);
    // (what was ground, thrown up molten)
    for (let i = 0; i < 90; i++) { const a2 = Math.random() * TAU, s = 3 + 13 * Math.random(); fx.spawn({ kind: 1, x: c.x + rnd(2), y: g + 0.5, z: c.z + rnd(2), vx: Math.cos(a2) * s, vy: 8 + 17 * Math.random(), vz: Math.sin(a2) * s, life: 1.5 + 1.4 * Math.random(), size: [0.14 + 0.16 * Math.random(), 0.07], colour: i % 4 ? [2.6, 1.3, 0.4] : [2.8, 2.3, 1.5], grav: -17, drag: 0.22 }); }
    const near = Math.max(0, 1 - camera.position.distanceTo(c) / 120);
    glare = Math.max(glare, 0.6 * near); shake = Math.max(shake, 1.3 * Math.max(0, 1 - camera.position.distanceTo(c) / 70));
    say('boom', { p: c.clone(), big: 1.5 }); say('slam', { p: c.clone() });
    for (const o of [...entities.list]) {
      if (o === me || !o.alive || !entities.hostile(me, o)) continue;
      const dx = o.pos.x - c.x, dz = o.pos.z - c.z, d2 = Math.hypot(dx, dz);
      if (d2 > PYRE_R || Math.abs(o.pos.y - c.y) > 14) continue;
      // (one who learns what is done to him: there is nothing left of him to have learned this)
      if (o.prey) { o.takes({ kind: 'fire', phenomenon: 'compline', amount: 60000, at: c.clone(), from: me, big: true, ashen: true }); continue; }
      const f = d2 < PYRE_NEAR ? 1 : 1 - (d2 - PYRE_NEAR) / (PYRE_R - PYRE_NEAR), out = V(d2 > 0.01 ? dx / d2 : 1, 0, d2 > 0.01 ? dz / d2 : 0);
      o.takes({ kind: 'blow', phenomenon: 'compline', amount: (o === you ? PYRE_TAKES * you.most : 420) * f, at: c.clone(), dir: out, push: 30 * f, lift: 13 * f, from: me, big: f > 0.5 });
    }
  }
  /** Where one has come down, the while it burns: fire standing in it, smoke going up, the ground molten and running. */
  function pyresFrame(dt) {
    for (let i = pyres.length - 1; i >= 0; i--) {
      const b = pyres[i]; b.t += dt;
      if (b.t >= b.life) { pyres.splice(i, 1); continue; }
      const k = 1 - b.t / b.life, hot = k * k;
      for (let j = Math.floor(dt * 46 * k + Math.random()); j > 0; j--) { const a2 = Math.random() * TAU, rr = b.r * 0.8 * Math.sqrt(Math.random()), x = b.p.x + Math.cos(a2) * rr, z = b.p.z + Math.sin(a2) * rr; booms.tongue(x, ground(x, z) + 0.2, z, 0.7 + 2.1 * Math.random() * k, 0.6 + 0.7 * Math.random(), rnd(1), 3 + 5 * Math.random(), rnd(1), Math.random() < 0.3 ? PALETTE.cinder : PALETTE.warm, 0.5 + 0.4 * Math.random()); }
      for (let j = Math.floor(dt * 9 * k + Math.random()); j > 0; j--) fx.spawn({ kind: 2, x: b.p.x + rnd(b.r * 0.5), y: b.p.y + 2 + 3 * Math.random(), z: b.p.z + rnd(b.r * 0.5), vx: rnd(0.8), vy: 3 + 2.5 * Math.random(), vz: rnd(0.8), life: 3 + 1.8 * Math.random(), size: [1.3, 4], colour: [0.1, 0.09, 0.09], alpha: 0.5, drag: 0.3 });
      // (molten: it glows where it lies, white going to red; and runs down into where the ground was opened, a drop at a time)
      for (let j = Math.floor(dt * 16 + Math.random()); j > 0; j--) { const a2 = Math.random() * TAU, rr = b.r * 0.62 * Math.sqrt(Math.random()), x = b.p.x + Math.cos(a2) * rr, z = b.p.z + Math.sin(a2) * rr; fx.spawn({ kind: 6, x, y: ground(x, z) + 0.15, z, life: 0.45, size: [1.3, 2.2], colour: [1, 0.2 + 0.45 * hot, 0.04 + 0.2 * hot], alpha: 0.2 + 0.3 * k }); }
      for (let j = Math.floor(dt * 34 * k + Math.random()); j > 0; j--) {
        const a2 = Math.random() * TAU, rr = b.r * (0.35 + 0.4 * Math.random()), x = b.p.x + Math.cos(a2) * rr, z = b.p.z + Math.sin(a2) * rr, sp = 0.8 + 1.6 * Math.random();
        fx.spawn({ kind: 1, x, y: ground(x, z) + 0.1 + 0.25 * Math.random(), z, vx: -Math.cos(a2) * sp, vy: -0.3, vz: -Math.sin(a2) * sp, life: 0.9 + 0.9 * Math.random(), size: [0.1 + 0.1 * Math.random(), 0.05], colour: [2.5, 0.6 + 1.1 * hot, 0.15 + 0.5 * hot], grav: -3.5, drag: 0.8 });
      }
      if (Math.random() < dt * 14 * k) fx.spawn({ kind: 1, x: b.p.x + rnd(b.r * 0.7), y: b.p.y + 0.4, z: b.p.z + rnd(b.r * 0.7), vx: rnd(1.5), vy: 3 + 5 * Math.random(), vz: rnd(1.5), life: 1 + Math.random(), size: [0.06, 0.03], colour: [1.9, 0.8, 0.25], grav: -2 });
    }
  }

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
  const SPARK_PAL = [PALETTE.warm, PALETTE.cinder, PALETTE.pale, PALETTE.warm];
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
    m.m.position.copy(m.p); m.m.scale.setScalar(r); m.m.visible = SHOWN; m.m.material.uniforms.uK.value = 0;
    say('mark', { p: m.p.clone() });
  }
  function marksFrame(dt) {
    for (const m of marks) {
      if (!m.on) continue;
      m.t += dt; m.m.material.uniforms.uK.value = clamp(m.t / m.delay, 0, 1);
      if (m.t >= m.delay) { m.on = false; m.m.visible = false; boom(tmp.copy(m.p).setY(m.p.y + 0.7), m.r * 0.85, { hurt: m.amount, push: 14, lift: 9, power: 0.7 }); }
    }
  }
  // ---- where her fire has come down, the ground burns a while: tongues of flame over it, and it hurts to stand in ----
  const burns = [];
  function burnAt(x, z, r, life) {
    if (burns.length >= 22) burns.shift();
    burns.push({ x, z, y: ground(x, z), r, t: 0, life, tick: 0.2 });
  }
  function burnsFrame(dt) {
    for (let i = burns.length - 1; i >= 0; i--) {
      const b = burns[i]; b.t += dt;
      if (b.t >= b.life) { burns.splice(i, 1); continue; }
      const k = 1 - b.t / b.life, n = b.r * b.r * 14 * k * dt;
      for (let j = Math.floor(n + Math.random()); j > 0; j--) { const a = Math.random() * TAU, rr = b.r * Math.sqrt(Math.random()); booms.tongue(b.x + Math.cos(a) * rr, b.y + 0.12, b.z + Math.sin(a) * rr, 0.16 + 0.2 * Math.random(), 0.4 + 0.35 * Math.random(), rnd(0.8), 2 + Math.random() * 3, rnd(0.8), Math.random() < 0.3 ? PALETTE.cinder : PALETTE.warm, 0.45 + 0.4 * Math.random()); }
      if (Math.random() < dt * 5 * k) fx.spawn({ kind: 1, x: b.x + rnd(b.r), y: b.y + 0.2, z: b.z + rnd(b.r), vx: rnd(1), vy: 2 + Math.random() * 3, vz: rnd(1), life: 0.6 + 0.6 * Math.random(), size: [0.05, 0.02], colour: [1.8, 0.8, 0.25], grav: -3 });
      b.tick -= dt;
      if (b.tick <= 0) {
        b.tick = 0.3;
        // (whoever stands in it: whoever she is against, and whoever plays if that is another)
        for (const o of player === you ? [you] : [player, you]) { const P2 = o.pos; if (Math.hypot(P2.x - b.x, P2.z - b.z) < b.r + 0.3 && Math.abs(P2.y - b.y) < 1.4) o.burn?.(2.5 * (o.most / 100)); }
      }
    }
  }

  // ---- her cleave: traced, as theirs is. Her burning hand is drawn across the air, and a seam of embers is written
  // across the world where it points, through whoever called her; it smoulders there a moment, ash falling from it,
  // the sheet from her hand to it shimmering; then it is cut: the seam goes white, and all along the sheet through her
  // hand and the seam, fire. No runes: ember and ash. ----
  const SEAM_HALF = 13, SEAM_DRAW = 0.2, SEAM_HOLD = 0.5, SEAM_AFTER = 0.55, SEAM_REACH = 46;
  const seamGeo = (() => { const g = new THREE.PlaneGeometry(1, 2, 48, 1).translate(0.5, 0, 0); return g; })();
  const seamMat = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), uT: booms.clock, uA: { value: V() }, uB: { value: V() }, uDraw: { value: 0 }, uK: { value: 0 }, uFade: { value: 1 }, uSeed: { value: Math.random() * 9 } },
    vertexShader: /* glsl */ `uniform vec3 uA; uniform vec3 uB; uniform float uDraw; uniform float uK; varying vec2 vU; varying float vLen;
      void main() {
        // (a ribbon along the seam, as far as it is drawn yet, facing the eye)
        vec3 p = mix(uA, uB, position.x * uDraw), along = normalize(uB - uA), side = normalize(cross(along, cameraPosition - p));
        p += side * position.y * (0.56 + 0.8 * uK);
        vU = vec2(position.x * uDraw, position.y); vLen = length(uB - uA);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: AIR + /* glsl */ `uniform float uT; uniform float uDraw; uniform float uK; uniform float uFade; uniform float uSeed; varying vec2 vU; varying float vLen;
      void main() {
        float s = vU.x * vLen, v = vU.y;
        // (a thin line, alight; fire licking off it to either side, flowing along it; where it is being written, brightest)
        float n = aNoise(vec2(s * 1.6 + uSeed, v * 2.0 - uT * 3.2)) * 0.65 + aNoise(vec2(s * 4.4 - uSeed, v * 5.0 - uT * 6.0)) * 0.35;
        float core = 1.0 - smoothstep(0.0, 0.07 + 0.12 * uK, abs(v));
        float lick = clamp(1.0 - abs(v) * (1.05 + 1.5 * (1.0 - n)) - (1.0 - n) * 0.25, 0.0, 1.0);
        float veins = 1.0 - smoothstep(0.0, 0.06, abs(aNoise(vec2(s * 3.0 + uSeed * 2.0, v * 4.0 + uT * 0.7)) - 0.5));
        float tip = smoothstep(0.05, 0.0, uDraw - vU.x) * step(uDraw, 0.999);
        vec3 c = vec3(0.75, 0.1, 0.02) * lick * (0.5 + 0.5 * veins) + vec3(1.2, 0.5, 0.1) * lick * lick * (0.4 + 0.6 * uK) + vec3(1.4, 1.1, 0.75) * core * (0.55 + 0.9 * uK) + vec3(1.5, 1.2, 0.8) * tip * core * 2.0;
        c *= smoothstep(0.0, 0.03, vU.x) * smoothstep(0.0, 0.03, uDraw - vU.x + 0.001) * uFade;
        gl_FragColor = vec4(c * 1.5, 1.0);
      }`,
  });
  const sheetMat = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), uT: booms.clock, uK: { value: 0 }, uFade: { value: 1 } },
    vertexShader: 'varying vec3 vW; varying vec2 vU; void main() { vU = uv; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: AIR + /* glsl */ `uniform float uT; uniform float uK; uniform float uFade; varying vec3 vW; varying vec2 vU;
      void main() {
        // (the sheet from her hand to the seam: hardly there, embers adrift in it; at the cut, alight from the seam back)
        float n = aNoise3(vW * 0.9 + vec3(0.0, -uT * 0.6, 0.0)), sparks = smoothstep(0.86, 0.93, aNoise3(vW * 5.0 + vec3(0.0, -uT * 1.2, 0.0)));
        float a = (0.035 + 0.05 * n) * vU.y + sparks * 0.5 * vU.y + uK * (0.25 + 0.6 * n) * smoothstep(0.0, 1.0, vU.y);
        gl_FragColor = vec4(vec3(1.2, 0.42, 0.08) * a * uFade, 1.0);
      }`,
  });
  const seams = Array.from({ length: 46 }, () => {
    const line = new THREE.Mesh(seamGeo, seamMat()), sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); sg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0.5, 0, 0, 1, 1, 1]), 2));
    const sheet = new THREE.Mesh(sg, sheetMat());
    for (const m of [line, sheet]) { m.visible = false; m.frustumCulled = false; m.renderOrder = 6; m.matrixAutoUpdate = false; scene.add(m); }
    return { line, sheet, on: false, eye: V(), A: V(), B: V(), n: V(), t: 0, cutDone: false, far: 0, dT: SEAM_DRAW, hT: SEAM_HOLD, quick: false, wreck: false };
  });
  /** A cleave traced from her hand through them: `roll` how far from level the seam lies (radians: 0 level, to be leapt over or ducked; a quarter turn standing, to be stepped aside from). */
  function castCleave(roll = 0, quick = false, at = null, wreck = false) {
    const c = seams.find((x) => !x.on); if (!c) return;
    c.quick = quick; c.wreck = wreck; c.dT = quick ? 0.07 : SEAM_DRAW; c.hT = quick ? 0.27 : SEAM_HOLD;
    const half = quick ? 9 : SEAM_HALF;
    c.eye.copy(phase2 && spearShow > 0.5 ? spearTip : body.at('RHand', tmp));
    // (through them, a moment on as they go; or through a place given)
    const mid0 = at ? tmp2.copy(at) : targetMid(tmp2).addScaledVector(walker.vel, 0.22), to = tmp3.copy(mid0).sub(c.eye);
    c.far = to.length(); to.normalize();
    const across = V(to.z, 0, -to.x).normalize(), up = V().crossVectors(to, across).normalize(); if (up.y < 0) up.negate();
    const along = across.multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll));
    c.A.copy(mid0).addScaledVector(along, -half); c.B.copy(mid0).addScaledVector(along, half);
    c.n.crossVectors(tmp.copy(c.A).sub(c.eye), tmp2.copy(c.B).sub(c.eye)).normalize();
    c.on = true; c.t = 0; c.cutDone = false;
    const lu = c.line.material.uniforms; lu.uA.value.copy(c.A); lu.uB.value.copy(c.B); lu.uDraw.value = 0; lu.uK.value = 0; lu.uFade.value = 1; lu.uSeed.value = Math.random() * 9;
    const su = c.sheet.material.uniforms; su.uK.value = 0; su.uFade.value = 1;
    c.line.visible = c.sheet.visible = true;
    if (!quick || Math.random() < 0.5) say('snap', { p: c.eye.clone() });
  }
  /**
   * A cut of hers, from `eye` across from A to B, through Mahoraga if he is in the way of it (theirs or not, so long
   * as he is against her): he is cut by it as he is by their Cleave: in two while he knows nothing of it, and the
   * part that is still him comes on; then, as he learns it, only opened, less each time; and at the end not at all.
   * Says whether it went through the one she is against (so that it is not taken twice).
   */
  function cutsHim(eye, A, B, reach, amount) {
    let his = false;
    const e1 = V().copy(A).sub(eye).normalize(), b1 = V().copy(B).sub(eye).normalize(), n = V().crossVectors(e1, b1);
    if (n.lengthSq() < 1e-6) return false;
    n.normalize();
    const e2 = V().crossVectors(n, e1).normalize(), sheet = { eye: eye.clone(), n, e1, e2, theta: Math.atan2(b1.dot(e2), b1.dot(e1)), reach };
    for (const o of entities.list) {
      if (o === me || !o.alive || !o.prey?.cut || o.prey.felled || !entities.hostile(me, o)) continue;
      if (o.prey.cut(sheet, phen(), amount, me) && o.prey === player) his = true;
    }
    return his;
  }
  /** Whether a point is in a seam's cut: near its sheet, between its ends as her hand saw them, not beyond its reach. */
  function inCut(c, P) {
    const q = tmp.copy(P).sub(c.eye), off = q.dot(c.n);
    if (Math.abs(off) > 0.8) return false;
    q.addScaledVector(c.n, -off);
    if (q.length() > Math.min(SEAM_REACH, c.far + 10)) return false;
    const a = tmp2.copy(c.A).sub(c.eye), b = tmp3.copy(c.B).sub(c.eye);
    return V().crossVectors(a, q).dot(c.n) >= -0.5 && V().crossVectors(q, b).dot(c.n) >= -0.5;
  }
  function cleavesFrame(dt) {
    for (const c of seams) {
      if (!c.on) continue;
      c.t += dt;
      const draw = ease(c.t / c.dT), cutAt = c.dT + c.hT, lu = c.line.material.uniforms, su = c.sheet.material.uniforms;
      lu.uDraw.value = draw;
      const head = tmp.copy(c.A).lerp(c.B, draw);
      // (the sheet, from her hand to as much of the seam as is written)
      const sp = c.sheet.geometry.attributes.position; sp.setXYZ(0, c.eye.x, c.eye.y, c.eye.z); sp.setXYZ(1, c.A.x, c.A.y, c.A.z); sp.setXYZ(2, head.x, head.y, head.z); sp.needsUpdate = true;
      if (c.t < cutAt) {
        // (written, and smouldering: sparks off the place it is being written, ash and embers falling from the length of it)
        if (draw < 1) for (let i = 0; i < 3; i++) fx.spawn({ kind: 1, x: head.x, y: head.y, z: head.z, vx: rnd(4), vy: rnd(4), vz: rnd(4), life: 0.3 + 0.2 * Math.random(), size: [0.07, 0.02], colour: [1.9, 0.9, 0.3], drag: 2 });
        for (let i = Math.floor(dt * 46 * draw + Math.random()); i > 0; i--) { const q = tmp2.copy(c.A).lerp(c.B, Math.random() * draw), ash = Math.random() < 0.6; fx.spawn({ kind: ash ? 2 : 1, x: q.x, y: q.y, z: q.z, vx: rnd(0.3), vy: ash ? -0.4 : 0.6, vz: rnd(0.3), life: 0.7 + 0.6 * Math.random(), size: ash ? [0.06, 0.1] : [0.045, 0.02], colour: ash ? [0.3, 0.29, 0.3] : [1.8, 0.75, 0.22], alpha: 0.8, grav: ash ? -1.2 : -3, drag: 0.6 }); }
        lu.uK.value = 0.25 * smooth(c.t, cutAt - 0.18, cutAt); su.uK.value = 0.12 * smooth(c.t, cutAt - 0.18, cutAt);
      } else if (!c.cutDone) {
        // ---- the cut: all along the sheet, fire ----
        c.cutDone = true;
        lu.uK.value = 1; su.uK.value = 1;
        if (!c.quick) { say('boom', { p: tmp2.copy(c.A).lerp(c.B, 0.5).clone(), big: 0.6 }); white = Math.max(white, 0.16); }
        say('snap', { p: c.eye.clone() }); shake = Math.max(shake, c.quick ? 0.3 : 0.6);
        // (the blade itself, as the Cleave's is: black, pointed, its edges alight; what stands in its way is cut; it sounds as the Cleave's does)
        blades.cut(c.A, c.B, c.quick ? 2.3 : 3.8);
        ruin?.slash?.(c.A.clone(), c.B.clone(), c.quick ? 0.18 : 0.3, c.quick ? 2 : 3.5);
        heard?.('domain', { what: 'cut' });
        const nq = c.quick ? 6 : 22;
        // (and where it meets the ground, the ground is opened along it, and burnt)
        if (c.wreck) for (let i = 0; i < (c.quick ? 2 : 5); i++) {
          const q = tmp2.copy(c.A).lerp(c.B, (i + 0.2 + 0.6 * Math.random()) / (c.quick ? 2 : 5)), g = ground(q.x, q.z);
          if (q.y > g + 2.2 || g < world.water + 0.2) continue;
          if (world.digs && !ruin?.touches(V(q.x, g + 1, q.z), 1.5)) world.dig(q.x, q.z, c.quick ? 1.3 : 2.2, c.quick ? 0.32 : 0.6);
          fire?.scorch(q.x, q.z, c.quick ? 1.8 : 3); if (Math.random() < 0.5) burnAt(q.x, q.z, 0.9, 1.3);
        }
        for (let i = 0; i <= nq; i++) {
          const q = V().copy(c.A).lerp(c.B, i / nq), g = ground(q.x, q.z);
          if (q.y < g - 0.4) continue;
          booms.tongue(q.x, Math.max(q.y - 0.5, g), q.z, 0.4 + 0.45 * Math.random(), 0.45 + 0.4 * Math.random(), rnd(1.5), 0, rnd(1.5), i % 3 ? PALETTE.warm : PALETTE.cinder, 0.7 + 0.4 * Math.random());
          if (i % 3 === 0) fx.spawn({ kind: 2, x: q.x, y: q.y, z: q.z, vx: rnd(0.8), vy: 0.6 + Math.random(), vz: rnd(0.8), life: 1 + 0.7 * Math.random(), size: [0.4, 1.3], colour: [0.17, 0.16, 0.17], alpha: 0.4, drag: 1.3 });
          if (q.y - g < 1.4 && i % (c.quick ? 4 : 2) === 0) burnAt(q.x, q.z, 0.9, c.quick ? 1 : 1.6);
          if (ruin && ruin.touches(q, 0.7)) ruin.blast(q, 1.3, 0.6);
        }
        // (and from her hand out to the seam, along the ground where the sheet meets it)
        if (!c.quick) for (let i = 1; i <= 7; i++) { const q = V().copy(c.eye).lerp(tmp2.copy(c.A).lerp(c.B, 0.5), i / 8), g = ground(q.x, q.z); if (Math.abs(q.y - g) < 2.2) { booms.tongue(q.x, g, q.z, 0.35 + 0.3 * Math.random(), 0.4 + 0.3 * Math.random(), 0, 0, 0, PALETTE.cinder, 0.7); if (i % 2) burnAt(q.x, q.z, 0.7, 1.2); } }
        for (const tr of world.trees ?? []) if (tr && inCut(c, V(tr.x, ground(tr.x, tr.z) + 2, tr.z))) { tr.shake = 1; world.treeChanged?.(tr); }
        // (Mahoraga, in the way of it, is cut by it)
        const through = cutsHim(c.eye, c.A, c.B, Math.min(SEAM_REACH, c.far + 10), c.quick ? 12 : 30);
        if (!player.felled && !through && inCut(c, targetMid(V()))) {
          entities.harm({ kind: 'blow', at: targetMid(V()), r: 1.3, amount: c.quick ? 12 : 30, push: c.quick ? 6 : 10, lift: c.quick ? 2 : 5, phenomenon: phen(), from: me });
          booms.burst(targetMid(V()), 1.2, PALETTE.warm, 0.3); shake = Math.max(shake, 0.8);
        }
      } else {
        const k = 1 - smooth(c.t, cutAt, cutAt + SEAM_AFTER);
        lu.uK.value = k; lu.uFade.value = k; su.uK.value = k * k; su.uFade.value = k;
        if (c.t > cutAt + SEAM_AFTER) { c.on = false; c.line.visible = c.sheet.visible = false; }
      }
    }
  }

  // ---- her Vigil of Cinders: a cathedral of ash closed over the meadow. Its wall is painted on the inside of a ball:
  // tall pointed windows all round, leaded in diamonds, their glass red and black and lit from behind as by a fire;
  // dark stone between them, ribs going up from each pier to meet overhead round a rose of the same glass; a wall of
  // fire at its foot. The day goes dark and red under it. It is lit window by window as it rises; and at its end it
  // is broken: the glass goes first, pane by pane, then the stone, and falls. ----
  const dome = (() => {
    const uni = { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), uT: booms.clock, uK: { value: 0 }, uLit: { value: 0 }, uBreak: { value: 0 }, uCrack: { value: 0 }, uFury: { value: 0 } };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: uni,
      vertexShader: 'varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: AIR + /* glsl */ `uniform float uT; uniform float uK; uniform float uLit; uniform float uBreak; uniform float uCrack; uniform float uFury; varying vec3 vL;
        const float BAYS = 16.0;
        // (a pane of the glass: black, or red, deep or bright, a few like embers; flickering as if a fire moved behind it)
        vec3 pane(vec2 cell, float bay) {
          // (the second time the fire behind it is wilder: quicker, brighter, more of the glass like embers)
          float hsh = aHash(cell + bay * 17.3), f = 0.6 + 0.4 * aNoise(vec2(uT * (0.8 + 4.0 * uFury) + hsh * 40.0, bay));
          vec3 c = hsh < 0.4 ? vec3(0.012, 0.008, 0.01) : hsh < 0.72 - 0.12 * uFury ? vec3(0.5, 0.02, 0.025) * f : hsh < 0.93 - 0.25 * uFury ? vec3(1.05, 0.07, 0.05) * f : vec3(1.3, 0.42, 0.1) * f;
          return c * (1.0 + 0.45 * uFury * f);
        }
        void main() {
          vec3 d = normalize(vL); float e = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.z, d.x);
          // (it rises from its foot, its edge ragged and alight)
          float edge = uK * 1.75 - 0.3 + 0.06 * aNoise3(d * 9.0 + vec3(0.0, uT * 0.3, 0.0));
          if (e > edge) discard;
          float bayF = az / 6.2831853 * BAYS, bay = floor(bayF), bx = fract(bayF) - 0.5;
          // ---- stone: dark, a little lighter in its courses; the piers between the bays, and their ribs going up ----
          float course = aNoise(vec2(az * 30.0, e * 26.0)) * 0.5 + 0.5 * step(0.5, fract(e * 9.0 + 0.5 * step(0.5, fract(az * 8.0))));
          vec3 c = vec3(0.03, 0.027, 0.032) * (0.7 + 0.5 * course);
          float pier = smoothstep(0.38, 0.47, abs(bx));
          c = mix(c, vec3(0.055, 0.048, 0.055), pier * step(e, 0.98));
          float broken = 0.0, glow = 0.0;
          // ---- a window in each bay: straight sides, a pointed head; diamonds of glass in lead; a bar up its middle ----
          float e0 = 0.07, e1 = 0.56, e2 = 0.86, halfW = 0.3;
          float wEdge = e < e1 ? halfW : halfW * (1.0 - pow(clamp((e - e1) / (e2 - e1), 0.0, 1.0), 1.7));
          if (e > e0 && e < e2 && abs(bx) < wEdge) {
            vec2 q = vec2(bx * 9.0, e * 9.0 * 1.25), dq = vec2(q.x + q.y, q.x - q.y);
            vec2 cell = floor(dq), fr = abs(fract(dq) - 0.5);
            float lead = smoothstep(0.42, 0.47, max(fr.x, fr.y));
            float lit = smoothstep(0.0, 0.12, uLit - aHash(vec2(bay, 3.0)) * 0.85);
            vec3 g = pane(cell, bay) * lit;
            // As it is held, it gives, by degrees, as a pane of the sky does drawn too tight: each window is struck
            // somewhere, not all at the same time; cracks run out from there over its glass, further and further,
            // light in them; and where they have run, pane after pane comes loose and is gone, and what is beyond
            // is seen through it. At the end what glass is left goes all at once.
            float hb = aHash(vec2(bay, 11.0)), ck = clamp(uCrack * 1.45 - hb * 0.45, 0.0, 1.0);
            vec2 w2 = vec2((bx - (aHash(vec2(bay, 5.0)) - 0.5) * 0.3) * 0.3927, e - (0.22 + 0.36 * aHash(vec2(bay, 7.0))));
            float wr = length(w2), front = ck * 0.62, wa = atan(w2.y, w2.x);
            float inFront = step(wr, front) * step(0.001, ck);
            if (inFront > 0.5 && ck * 0.8 > aHash(cell * 1.7 + bay) + 0.1 * wr / max(front, 1e-3)) broken = 1.0;
            g = mix(g, vec3(0.008), lead);
            g = mix(g, vec3(0.012), 1.0 - smoothstep(0.012, 0.02, abs(bx)));
            g = mix(g, vec3(0.012), 1.0 - smoothstep(0.0, 0.025, wEdge - abs(bx)));
            // (the cracks: out from where it was struck, jagged, a few running round between them; bright)
            float jag = 0.11 * sin(wr * 46.0 + hb * 30.0) + 0.06 * sin(wr * 121.0 + hb * 11.0);
            float ray = abs(fract(wa / 6.2831853 * 9.0 + hb + jag) - 0.5) * wr * 0.698;
            float rnd2 = aNoise(vec2(wa * 3.0 + hb * 9.0, hb * 4.0));
            float arc = abs(fract(wr * 15.0 + rnd2 * 2.0) - 0.5) / 15.0 + step(rnd2, 0.52);
            float crk = (1.0 - smoothstep(0.0012, 0.0038, min(ray, arc))) * inFront * smoothstep(0.0, 0.04, front - wr + 0.02);
            g = mix(g, vec3(1.7, 1.25, 0.9), crk);
            g += vec3(1.2, 0.5, 0.15) * (1.0 - smoothstep(0.0, 0.03, abs(wr - front))) * step(0.001, ck) * step(ck, 0.999) * 0.5;
            c = g; glow = lit;
          } else {
            // (the light of the glass on the stone about it)
            float near = (1.0 - smoothstep(0.0, 0.16, abs(bx) - wEdge)) * step(e, e2 + 0.1) * step(e0 - 0.05, e);
            c += vec3(0.32, 0.03, 0.02) * near * uLit * 0.6;
          }
          // ---- overhead: the ribs come together; between them the dark, and cinders adrift in it; a rose at the crown ----
          float zen = 1.5708 - e;
          if (e > e2 + 0.04) {
            float rib = 1.0 - smoothstep(0.0, 0.045 + 0.05 * (1.0 - zen), 0.5 - abs(bx));
            float web = aNoise3(d * vec3(6.0, 9.0, 6.0) + vec3(0.0, -uT * 0.04, 0.0));
            c = vec3(0.022, 0.02, 0.024) * (0.6 + 0.6 * web) + vec3(0.06, 0.05, 0.058) * rib;
            c += vec3(1.3, 0.4, 0.08) * pow(1.0 - abs(web - 0.5) * 2.0, 12.0) * 0.35 * uLit;
            c += vec3(1.5, 0.7, 0.22) * smoothstep(0.84, 0.9, aNoise3(d * 60.0 + vec3(0.0, -uT * 0.5, 0.0))) * 0.7;
          }
          if (zen < 0.3) {
            float r = zen / 0.3, a = atan(d.z, d.x);
            vec2 cell = vec2(floor(a / 6.2831853 * (r < 0.45 ? 8.0 : 16.0)), floor(r * 3.0));
            float ring = abs(fract(r * 3.0) - 0.5), spoke = abs(fract(a / 6.2831853 * (r < 0.45 ? 8.0 : 16.0)) - 0.5);
            vec3 g = pane(cell + 40.0, 99.0) * smoothstep(0.5, 0.9, uLit);
            g = mix(g, vec3(0.008), max(smoothstep(0.4, 0.46, ring), smoothstep(0.42, 0.47, spoke)));
            if (uCrack * 0.9 - 0.25 > aHash(cell * 2.3 + 7.0) * (0.4 + 0.6 * r)) broken = 1.0;
            c = mix(c, g, 1.0 - smoothstep(0.93, 1.0, r)); glow = max(glow, smoothstep(0.5, 0.9, uLit));
          }
          // ---- its foot: the red of the fire that stands there ----
          c += vec3(0.9, 0.16, 0.03) * exp(-max(e, 0.0) * 9.0) * 0.55;
          // ---- broken: the glass first, then the stone in great pieces; the edges of what is left alight ----
          vec2 big = floor(vec2(bayF * 2.0, e * 7.0));
          float stone = aHash(big + 5.0) * 0.75 + 0.45;
          if (broken > 0.5) discard;
          // (as it gives, the stone cracks: fine lines of light through it, in one place and then another, until they are everywhere)
          float nearGo = smoothstep(0.0, 0.3, uCrack * 1.5 - (stone - 0.45) * 0.9);
          float vein = 1.0 - smoothstep(0.0, 0.035, abs(aNoise(vec2(az * 46.0, e * 40.0)) - 0.5));
          float vein2 = 1.0 - smoothstep(0.0, 0.02, abs(aNoise(vec2(az * 110.0 + 3.0, e * 96.0)) - 0.5));
          c += vec3(1.9, 0.75, 0.22) * max(vein, vein2 * 0.7) * nearGo * 0.9;
          c += vec3(2.2, 0.95, 0.3) * smoothstep(0.05, 0.0, edge - e) * step(uK, 0.999);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.992, 0.992, 1, 128, 1, true), new THREE.ShaderMaterial({
      side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: uni,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: AIR + /* glsl */ `uniform float uT; uniform float uK; uniform float uBreak; varying vec2 vU;
        void main() {
          // (fire standing at its foot, all round: flowing up, taller here and there; soot at its edge, ember, its heart)
          float a = vU.x * 300.0, v = vU.y;
          float n = aNoise(vec2(a, v * 7.0 - uT * 2.0)) * 0.6 + aNoise(vec2(a * 2.6 + 4.0, v * 17.0 - uT * 3.7)) * 0.4;
          float tall = 0.5 + 0.5 * aNoise(vec2(a * 0.21, uT * 0.22));
          float m = clamp((n * 1.3 - v / tall) * 1.6, 0.0, 1.0) * smoothstep(0.0, 0.04, v) * uK * (1.0 - uBreak);
          if (m < 0.03) discard;
          vec3 c = mix(vec3(0.05, 0.028, 0.032), vec3(0.42, 0.035, 0.018), smoothstep(0.03, 0.26, m));
          c = mix(c, vec3(0.92, 0.3, 0.05), smoothstep(0.3, 0.6, m));
          c = mix(c, vec3(1.25, 0.82, 0.32), smoothstep(0.66, 0.96, m));
          gl_FragColor = vec4(c, smoothstep(0.03, 0.12, m) * 0.6);
        }`,
    }));
    for (const m of [sky, wall]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
    sky.renderOrder = -1; wall.renderOrder = 5;
    return { sky, wall, uni };
  })();
  // on: it is there (the hush before it, rising, standing, broken); live: it stands, and she is all about them in it
  const DOME_HUSH = 0.55, DOME_GIVES = 6.5;
  const dom = { on: false, live: false, seen: 0, t: 0, C: V(), next: 0, k: 0, dark: 0, marked: false, broke: false, fury: 0, liveFor: DOME_LIVE };
  function domStart() {
    dom.on = true; dom.live = false; dom.t = 0; dom.k = 0; dom.dark = 0; dom.next = 2; dom.marked = false; dom.broke = false;
    dom.fury = phase2 ? 1 : 0; dom.liveFor = phase2 ? 19 : DOME_LIVE; dome.uni.uFury.value = dom.fury;
    dom.C.copy(me.pos); dom.C.y = ground(me.pos.x, me.pos.z);
    dome.sky.position.copy(dom.C); dome.sky.scale.setScalar(DOME_R); dome.sky.visible = true;
    dome.wall.position.copy(dom.C).setY(dom.C.y + 4); dome.wall.scale.set(DOME_R, 30, DOME_R); dome.wall.visible = true;
    dome.uni.uBreak.value = 0; dome.uni.uLit.value = 0; dome.uni.uK.value = 0;
    say('rage'); say('word', { n: 2 }); shake = Math.max(shake, 0.9);
  }
  function domEnd() { dom.on = dom.live = false; dom.k = 0; dom.dark = 0; dome.sky.visible = dome.wall.visible = false; }
  /** A point of its wall (the world), `az` round it and `el` up it (radians). */
  const onWall = (az, el, out = V()) => out.set(dom.C.x + Math.cos(az) * Math.cos(el) * DOME_R, dom.C.y + Math.sin(el) * DOME_R, dom.C.z + Math.sin(az) * Math.cos(el) * DOME_R);
  function domFrame(dt) {
    if (!dom.on) return;
    dom.t += dt;
    const tRise = DOME_HUSH + DOME_RISE, tEnd = tRise + dom.liveFor;
    // (she is brought down in it: it does not outlast her)
    if (phase === 'fall' && dom.t < tEnd) dom.t = tEnd;
    const breaking = dom.t > tEnd, bk = breaking ? clamp((dom.t - tEnd) / DOME_FALL, 0, 1) : 0;
    dom.k = clamp((dom.t - DOME_HUSH) / DOME_RISE, 0, 1);
    dom.live = dom.t > tRise && !breaking && phase === 'fight';
    // (how far it has given: nothing for most of its standing, then by degrees over the last of it)
    const crack = clamp((dom.t - (tEnd - DOME_GIVES)) / DOME_GIVES, 0, 1);
    dome.uni.uK.value = ease(dom.k); dome.uni.uLit.value = clamp((dom.t - DOME_HUSH - DOME_RISE * 0.45) / 1.8, 0, 1); dome.uni.uBreak.value = bk; dome.uni.uCrack.value = crack;
    // (how dark the day is under it: all but out in the hush before it, then dim and red; and the light back as it breaks)
    const inside = Math.hypot(camera.position.x - dom.C.x, camera.position.z - dom.C.z) < DOME_R ? 1 : 0;
    const want = (dom.t < DOME_HUSH ? 0.86 : breaking ? 0.56 * (1 - smooth(bk, 0.25, 0.9)) : lerp(0.86, 0.56, smooth(dom.t, DOME_HUSH, tRise)) * (1 - 0.32 * crack)) * inside;
    dom.dark += (want - dom.dark) * Math.min(1, dt * 7);
    if (dom.t > tEnd + DOME_FALL || (phase !== 'fight' && phase !== 'fall')) { domEnd(); return; }
    const T = target();
    // ---- as it closes, the ground is marked by it: burnt in a great cross through where she stood, a ring of pits about that, its foot scorched ----
    if (!dom.marked && dom.t > tRise) {
      dom.marked = true;
      say('word', { n: 2 }); shake = Math.max(shake, 0.7);
      for (let arm = 0; arm < 4; arm++) for (let i = 1; i <= 6; i++) { const x = dom.C.x + Math.cos(arm * Math.PI / 2) * i * 5.5, z = dom.C.z + Math.sin(arm * Math.PI / 2) * i * 5.5; later(i * 0.05, () => { if (ground(x, z) > world.water) { fire?.scorch(x, z, 3); burnAt(x, z, 1.6, 2.4); booms.tongue(x, ground(x, z), z, 0.9, 0.7, 0, 0, 0, PALETTE.cinder, 0.8); } }); }
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39, x = dom.C.x + Math.cos(a) * 10, z = dom.C.z + Math.sin(a) * 10; later(0.35 + i * 0.06, () => { if (world.digs && ground(x, z) > world.water + 0.3 && !ruin?.touches(V(x, ground(x, z) + 1, z), 2)) world.dig(x, z, 2.4, 0.55); boom(V(x, ground(x, z) + 0.5, z), 2, { power: 0.3, dark: 0.3, quiet: i > 1, pal: PALETTE.cinder }); }); }
    }
    // (cinders and ash coming down about whoever is in it)
    const e = camera.position;
    for (let i = Math.floor(dt * 70 * dom.k * (1 - bk) + Math.random()); i > 0; i--) {
      const ember = Math.random() < 0.35;
      fx.spawn({ kind: ember ? 1 : 2, x: e.x + rnd(13), y: e.y + 1 + Math.random() * 7, z: e.z + rnd(13), vx: rnd(0.5), vy: ember ? 0.6 + Math.random() : -0.5 - Math.random() * 0.5, vz: rnd(0.5), life: 2 + 2 * Math.random(), size: ember ? [0.045, 0.02] : [0.06, 0.09], colour: ember ? [1.7, 0.7, 0.2] : [0.36, 0.34, 0.35], alpha: 0.8, grav: ember ? 0.3 : -0.25, drag: 0.5 });
    }
    // (the fire at its foot stands in depth: tongues of it all round, great and small, a few paces deep before the wall)
    if (!breaking) for (let i = Math.floor(dt * 230 * dom.k + Math.random()); i > 0; i--) {
      const a = Math.random() * TAU, rr = DOME_R - 0.6 - 6.5 * Math.random() ** 1.6, x = dom.C.x + Math.cos(a) * rr, z = dom.C.z + Math.sin(a) * rr, g = world.ground(x, z);
      if (g < world.water - 0.5) continue;
      booms.tongue(x, Math.max(g, world.water), z, 0.9 + 2.6 * Math.random() ** 1.7, 0.7 + 0.7 * Math.random(), rnd(1.5), 0, rnd(1.5), Math.random() < 0.35 ? PALETTE.cinder : PALETTE.warm, 0.6 + 0.5 * Math.random());
    }
    // (none leave it: its wall burns whoever comes to it, and sends them back)
    const dx = T.x - dom.C.x, dz = T.z - dom.C.z, far = Math.hypot(dx, dz);
    if (dom.k > 0.8 && !breaking && far > DOME_R - 2.5) {
      const inBy = Math.min(far - (DOME_R - 2.6), 34 * dt);
      walker.feet.x -= (dx / far) * inBy; walker.feet.z -= (dz / far) * inBy;
      walker.vel.x -= (dx / far) * 9 * dt * 10; walker.vel.z -= (dz / far) * 9 * dt * 10;
      if (Math.random() < dt * 4) entities.harm({ kind: 'fire', at: targetMid(V()), r: 1.5, amount: 4, phenomenon: phen(), from: me });
    }
    // ---- its end: three cleaves traced through them at once; then the glass goes, pane by pane, and the stone after it, and falls ----
    if (breaking) {
      if (!dom.broke) {
        dom.broke = true;
        say('rage'); say('word', { n: 2 }); shake = Math.max(shake, 1.2); white = Math.max(white, 0.3);
        if (phase === 'fight' && body && veil < 0.5) for (const roll of dom.fury ? [0, 0.63, 1.26, -0.63, -1.26] : [0, 1.05, -1.05]) castCleave(roll);
        if (world.digs && dom.C.y > world.water + 0.3) later(0.7, () => { world.dig(dom.C.x, dom.C.z, 5, 1); fire?.scorch(dom.C.x, dom.C.z, 8); });
        // (all of it goes at once: wall, roof and what glass was left are glass, red and black and a little like embers,
        // from all round and from overhead, thrown in and soon slowed to a float, as the sky's is)
        dome.sky.visible = false;
        for (let i = 0; i < 1700; i++) {
          const p = onWall(Math.random() * TAU, Math.asin(0.03 + 0.97 * Math.random()), tmp), inw = tmp2.set(dom.C.x - p.x, dom.C.y - p.y, dom.C.z - p.z).normalize(), r = Math.random();
          p.addScaledVector(inw, 1 + Math.random() * 5);
          shards.spawn(p, inw, V().copy(inw).multiplyScalar(2 + Math.random() * 13).add(V(rnd(2.5), rnd(2.5) + 1.2, rnd(2.5))), 0.45 + 2.1 * Math.random() ** 2.2, r < 0.42 ? [0.03, 0.02, 0.028] : r < 0.9 ? [0.8, 0.04, 0.04] : [1.15, 0.36, 0.08], 1);
        }
      }
      return;
    }
    // (as it gives: glass coming loose from the windows, a few pieces at a time and then many, red and black, drifting
    // in off the wall and falling; and now and again the sound of one going)
    if (crack > 0 && !breaking) {
      const drop = (stone) => {
        const az = stone ? Math.random() * TAU : ((Math.floor(Math.random() * 16) + 0.5 + rnd(0.25)) / 16) * TAU, p = onWall(az, stone ? 0.05 + Math.random() * 1.4 : 0.12 + Math.random() * 0.68, tmp);
        const inw = tmp2.set(dom.C.x - p.x, dom.C.y - p.y, dom.C.z - p.z).normalize(), side = tmp3.set(-inw.z, 0, inw.x);
        p.addScaledVector(inw, 1.5);
        const v = V().copy(inw).multiplyScalar((Math.random() - 0.2) * 2.2).addScaledVector(side, rnd(0.7)).setY(rnd(0.5) - 0.2), r = Math.random();
        shards.spawn(p, inw, v, stone ? 1.3 + 3.2 * Math.random() ** 2 : 0.5 + 1.9 * Math.random() ** 2, stone ? [0.05, 0.045, 0.052] : r < 0.42 ? [0.03, 0.02, 0.028] : r < 0.9 ? [0.8, 0.04, 0.04] : [1.15, 0.36, 0.08], stone ? 0 : 1);
      };
      for (let i = Math.floor(dt * (5 + 90 * crack * crack) + Math.random()); i > 0; i--) drop(false);
      if (Math.random() < dt * (0.6 + 3 * crack)) say('snap', { p: onWall(Math.random() * TAU, 0.4, V()) });
    }
    if (!dom.live) return;
    // (her litany: over and over, a bell, and a ring of fire stands up round them, a way out of it left here and there)
    dom.next -= dt;
    if (dom.next <= 0) {
      dom.next = (2.3 + 0.6 * Math.random()) * (dom.fury ? 0.55 : 1);
      say('word', { n: 1 });
      // (the second time: quicker, and a second ring outside the first, its ways out not where the first's are)
      for (let ring = 0; ring < (dom.fury ? 2 : 1); ring++) {
        const n = 9 + ring * 4, gap = Math.floor(Math.random() * n), rr = 5 + Math.random() * 2 + ring * 4.5, a0 = Math.random() * TAU;
        for (let i = 0; i < n; i++) { if (i === gap || i === (gap + 1) % n) continue; const a = a0 + (i / n) * TAU; mark(V(T.x + Math.sin(a) * rr, 0, T.z + Math.cos(a) * rr), (dom.fury ? 0.7 : 0.95) + 0.03 * i + ring * 0.25, 2.1, 14); }
      }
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
    // (a blow from a body, another's: it is the weight of him behind it, not what it would be to one who plays)
    if (h.kind === 'blow' || h.kind === 'shock') amount *= 7;
    if (amount > 3 && h.from) { const by = h.from.faction === 'player' ? you : entities.list.includes(h.from) ? h.from : null; if (by) { struckBy = by; struckAt = foeClock; } }
    // (gone to ash, between one place and the next, nothing reaches her)
    if (veil > 0.6) return;
    if (guard > 0) amount *= 0.25;
    life -= amount;
    // (brought to half of what she could take: she is not brought lower; she takes up her bident)
    if (!phase2 && life <= LIFE * 0.5) {
      life = LIFE * 0.5;
      if (act?.kind !== 'ascend') { if (grabLock) { if (player.held) player.release(me); grabLock = false; viewWant = 0; cineFov = 0; } hover = 0; act = null; veilWant = 0; begin('ascend', { dur: DUR.ascend }); }
      return;
    }
    if (amount > 4) hitK = Math.min(1, hitK + 0.25 + amount / 300);
    // (struck hard enough as she draws her bow: it is gone out of her hands, and goes off there)
    // (by whoever plays: nothing another does to her takes it from her)
    if (act?.kind === 'compline' && act.stage !== 'after' && player === you) {
      act.took += amount;
      if (act.took > BOW_BREAKS) { bow.on = false; rib.mode = 'off'; hover = 0; boom(mid(V()), 2.4, { power: 0, pal: PALETTE.pale, scorch: false }); act = null; coolOf.compline = 14; begin('flinch', { dur: 0.6 }); hud?.quiet?.(); }
    }
    if (h.kind === 'fire' || h.phenomenon === 'fire' || h.kind === 'blast' || h.kind === 'nova') burn = Math.min(1, burn + amount / 900);
    // (she is light: whatever throws, throws her)
    if ((h.push > 0 || h.lift > 0) && h.dir && !['ashstep', 'stations', 'vigil', 'impale', 'ascend', 'skystep', 'vault', 'plunge', 'skythrow', 'compline', 'aerial', 'clutched'].includes(act?.kind)) {
      vel.addScaledVector(tmp.set(h.dir.x, 0, h.dir.z).normalize(), (h.push ?? 0) * 1.3);
      if (h.lift > 0) { vel.y = Math.max(vel.y, h.lift * 1.2); grounded = false; }
      if ((h.push ?? 0) > 8 && act?.kind !== 'dive' && act?.kind !== 'fireworks') begin('flinch', { dur: 0.45 });
    }
    if (amount > 60) say('hurt', { p: mid(), big: Math.min(1, amount / 600) });
    if (life <= 0) fall();
    else if (amount > 220 && Math.random() < 0.35 && !['fireworks', 'ashstep', 'stations', 'vigil', 'impale', 'ascend', 'grab', 'compline', 'aerial', 'clutched'].includes(act?.kind)) { act = null; hover = 0; escape(); }
  }

  // ===================================================================================== cut
  // A cut through her does not take her apart: it hurts her, and ash and sparks come off her along it.
  /** A Cleave's sheet through her: says whether it went through her. */
  function sunder(sheet, kind = 'slash', amount = 480) {
    if (!body || !me.alive || phase !== 'fight' || veil > 0.6) return false;
    const n = sheet.n, eye = sheet.eye;
    const m = mid(V()).sub(eye), along = m.length(), ang = Math.atan2(m.dot(sheet.e2), m.dot(sheet.e1));
    const lo = Math.min(0, sheet.theta) - 0.25, hi = Math.max(0, sheet.theta) + 0.25;
    if (along > sheet.reach + 4 || ang < lo || ang > hi) return false;
    if (Math.abs(n.dot(m)) > 0.95 * S) return false;
    takes({ kind, amount, at: eye.clone(), dir: m.clone().normalize(), push: 5 });
    if (!me.alive) return true;
    // (along the cut, across her)
    const c = mid(V()), across = V().crossVectors(n, m).normalize().multiplyScalar(0.7 * S);
    gash(c.clone().add(across), c.clone().sub(across), 1);
    for (let i = 0; i < 8; i++) { const p = c.clone().addScaledVector(across, rnd(1)); fx.spawn({ kind: 2, x: p.x, y: p.y, z: p.z, vx: rnd(1.5), vy: 0.5 + Math.random() * 1.5, vz: rnd(1.5), life: 0.8 + 0.6 * Math.random(), size: [0.2, 0.8], colour: [0.2, 0.19, 0.2], alpha: 0.5, drag: 1.5 }); }
    return true;
  }
  /** A small cut across her (the Shrine's, a flying slash): it hurts, and sparks. */
  function gash(a, b, deep = 0.5) {
    if (!me.alive || phase !== 'fight') return;
    for (let i = 0; i < 6; i++) { const p = tmp.copy(a).lerp(b, Math.random()); fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: rnd(3), vy: 1 + Math.random() * 3, vz: rnd(3), life: 0.3 + 0.3 * Math.random(), size: [0.05, 0.02], colour: [1.7, 0.8, 0.25], grav: -10 }); }
    hitK = Math.min(1, hitK + 0.2 * deep);
  }
  // ---- the Shrine: while she is in it she is cut, and cut ----
  let shrineAt = null, shrineR = 0, shrineFor = 0, shrineNext = 0;
  function shrine(C, R) { shrineAt = C; shrineR = R; shrineFor = 0.15; }
  function shrineFrame(dt) {
    shrineFor -= dt;
    if (shrineFor <= 0 || !shrineAt || phase !== 'fight' || !me.alive) return;
    if (Math.hypot(me.pos.x - shrineAt.x, me.pos.z - shrineAt.z) > shrineR) return;
    shrineNext -= dt;
    if (shrineNext > 0) return;
    shrineNext = 0.18 + 0.1 * Math.random();
    takes({ kind: 'shrine', amount: 28 });
    const c = mid(V()), d = V(rnd(1), rnd(1), rnd(1)).normalize().multiplyScalar(0.6 * S);
    gash(c.clone().add(d), c.clone().sub(d), 0.8);
  }

  // ===================================================================================== what she does
  function begin(kind, o = {}) { act = { kind, t: 0, dur: o.dur ?? 1, done: {}, ...o }; lastAct = kind; }
  /** Ash off her, where she stands. */
  function ashOff(n, r = 0.35) { for (let i = 0; i < n; i++) { const p = bodyAt(rnd(r), 0.2 + Math.random() * 1.5, rnd(r), tmp2); fx.spawn({ kind: 2, x: p.x, y: p.y, z: p.z, vx: rnd(1.4), vy: 0.5 + Math.random() * 1.8, vz: rnd(1.4), life: 0.7 + 0.6 * Math.random(), size: [0.25, 0.95], colour: [0.2, 0.19, 0.2], alpha: 0.5, drag: 1.5 }); if (i % 3 === 0) fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: rnd(1.5), vy: 1 + Math.random() * 2, vz: rnd(1.5), life: 0.5 + 0.4 * Math.random(), size: [0.05, 0.02], colour: [1.8, 0.75, 0.22], grav: -2 }); } }
  /** Whether she can stand at (x, z): in the meadow, out of the water, nothing built there, inside her Vigil while it stands. */
  function standable(x, z) {
    if (world.ground(x, z) < world.water + 0.1 || Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 7) return false;
    if (dom.on && Math.hypot(x - dom.C.x, z - dom.C.z) > DOME_R - 6) return false;
    return !(ruin && ruin.touches(V(x, world.ground(x, z) + 1, z), 0.8));
  }
  /** Where a step through ash brings her out: 'behind' them as they face; 'around' them, anywhere; 'far' from them; or at `ang` about them, `far` off. */
  function ashSpot(to, ang = 0, far = 6.5, out = V()) {
    const T = target();
    for (let i = 0; i < 9; i++) {
      const a = to === 'behind' ? walker.yaw + Math.PI + [0, 0.7, -0.7, 1.5, -1.5, 3.14, 2.2, -2.2, 0.3][i] + rnd(0.3) : to === 'station' ? ang + i * 0.5 * (i % 2 ? 1 : -1) : Math.random() * TAU;
      const d = to === 'behind' ? 2.5 : to === 'far' ? 10 + Math.random() * 4 : to === 'station' ? far : 5 + Math.random() * 4;
      const x = T.x + Math.sin(a) * d, z = T.z + Math.cos(a) * d;
      if (standable(x, z)) return out.set(x, ground(x, z), z);
    }
    return out.copy(me.pos);
  }
  /** She is there, out of ash, facing them. */
  function ashArrive(at) {
    me.pos.copy(at); grounded = true; hover = 0; vel.set(0, 0, 0);
    yaw = Math.atan2(target().x - at.x, target().z - at.z);
    for (const f of feet) { f.at.copy(me.pos).addScaledVector(leftOf(yaw, side), f.k * 0.09 * S).setY(me.pos.y + ANKLE * S); f.want.copy(f.at); }
    body.settle(); arriveFx();
    say('land', { p: me.pos.clone(), big: 0.3 });
  }
  /** A place in the air about them: at `ang`, `far` off, `up` over them (and over the ground there); kept to the meadow. */
  function airSpot(ang, far, up, out = V()) {
    const T = target(); let x = T.x + Math.sin(ang) * far, z = T.z + Math.cos(ang) * far;
    const hx = x - world.home[0], hz = z - world.home[1], hd = Math.hypot(hx, hz), edge = world.edge - 8;
    if (hd > edge) { x = world.home[0] + (hx / hd) * edge; z = world.home[1] + (hz / hd) * edge; }
    return out.set(x, Math.max(ground(x, z), T.y) + up, z);
  }
  /** She is there in the air, out of ash, facing them; and stays up. */
  function airArrive(at) {
    me.pos.copy(at); grounded = false; hover = 1; hoverY = at.y; vel.set(0, 0, 0);
    yaw = Math.atan2(target().x - at.x, target().z - at.z);
    for (const f of feet) { f.at.copy(me.pos).setY(me.pos.y + 0.2 * S); f.want.copy(f.at); }
    body.settle(); sweep.reset(); ashOff(8, 0.5);
    for (let i = 0; i < 7; i++) { const a2 = Math.random() * TAU; booms.tongue(me.pos.x + Math.cos(a2) * 0.4, me.pos.y + 0.3 + Math.random(), me.pos.z + Math.sin(a2) * 0.4, 0.2 + 0.2 * Math.random(), 0.3, Math.cos(a2) * 4, 0, Math.sin(a2) * 4, PALETTE.cinder, 0.9); }
    say('land', { p: me.pos.clone(), big: 0.2 });
  }
  /** Her bident comes down into the ground there: it goes up, a ring of embers thrown out from it, and it burns after. */
  function strike(p, r, hurt) {
    p.y = ground(p.x, p.z) + 0.5;
    boom(p, r, { hurt, push: 14, lift: 7, power: 0.6, dark: 0.3 }); ring(p, 0.4, r * 1.7, 0.4); burnAt(p.x, p.z, r * 0.6, 2.2);
  }
  /** Out of the way: she goes to ash, and is far off, and a cleave comes back from there. */
  function escape() { begin('ashstep', { dur: 9, to: 'far', then: 'cleave' }); }
  /** What next: by how far they are, what she has just done, and what waits. */
  function choose() {
    const T = target(), d = Math.hypot(T.x - me.pos.x, T.z - me.pos.z), k = life / lifeMax;
    for (const key in coolOf) coolOf[key] = Math.max(0, coolOf[key]);
    // (brought down a way, her Vigil closes over the meadow; and once more, angrier, when she has her bident)
    if (!dom.on && (phase2 ? k < 0.62 && dom.seen < 2 : k < 0.78 && dom.seen < 1)) { dom.seen = phase2 ? 2 : 1; begin('vigil', { dur: phase2 ? 2.3 : 3 }); return; }
    // (her arrow is due, and it is whoever plays she has to do with, and they are free of her chains: it is drawn
    // before her chains are thrown again, for in them it could not be got away from)
    const arrowDue = (coolOf.compline ?? 0) <= 0 && !shaft.on;
    const him = arrowDue ? entities.list.find((o) => o !== me && o.alive && o.prey && !o.prey.felled && entities.hostile(me, o)) : null;
    const arrowTheirs = arrowDue && !him && phase2 && !dom.live && chains.bound <= 0 && chains.idle && !player.felled && !player.held;
    // (with her bident, whoever called her is put in her chains; and again, when they have come off)
    if (!arrowTheirs && phase2 && chains.bound <= 0 && chains.idle && (coolOf.chains ?? 0) <= 0 && d < 45 && !player.felled && !player.held) { coolOf.chains = COOL.chains; begin('chains', { dur: 99 }); return; }
    // (against Mahoraga, near: now and again he has her in his hand; and it costs him the arm)
    if (player !== you && d < 7.5 && (coolOf.clutched ?? 0) <= 0 && !dom.live && grounded && Math.random() < 0.6 && player.clutch?.(me)) { coolOf.clutched = 18; begin('clutched', { dur: 99 }); return; }
    // (her arrow. For one who has learned what she does and woken, it is what she has left; with her bident, for
    // whoever plays as well, each time it is hers to draw again, Mahoraga there or not: never in her Vigil, never
    // while they are in her chains; she is away from them first, if they are near)
    // If Mahoraga is there it is for him, whoever she was against.
    if (arrowDue) {
      if (him ? him.prey.awake || (phase2 && Math.random() < 0.3) : arrowTheirs) {
        coolOf.compline = him ? COOL.compline : COOL_COMPLINE_THEIRS;
        if (him) turnTo(him);
        const T2 = target();
        if (Math.hypot(T2.x - me.pos.x, T2.z - me.pos.z) < 13) begin('ashstep', { dur: 9, to: 'far', then: 'compline' }); else begin('compline', { dur: 99 });
        return;
      }
    }
    // (in it she is everywhere: a step through ash, and a stroke, over and over)
    if (dom.live) {
      if (lastAct === 'ashstep' || lastAct === 'stations') { const set = dom.fury ? ['barrage', 'barrage', 'cleave', 'impale', 'lance', 'thrust', 'sweep', 'plunge', 'skythrow', 'flurry'] : ['cleave', 'cleave', 'flick', 'snap', 'lance', 'throw', 'vault'], next = set[Math.floor(Math.random() * set.length)]; begin(next, { dur: DUR[next] }); }
      else if (Math.random() < (dom.fury ? 0.4 : 0.3)) begin('stations', { dur: 99 });
      // (and over them, in the air)
      else if (Math.random() < 0.38) { lastAct = 'ashstep'; begin('skystep', { dur: 99 }); }
      else begin('ashstep', { dur: 9, to: Math.random() < 0.4 ? 'behind' : 'around' });
      return;
    }
    // (brought low, once and again: the sky)
    if ((k < 0.42 && rageSeen === 0) || (k < 0.16 && rageSeen === 1)) { rageSeen++; begin('fireworks', { dur: 7.6 }); say('rage'); return; }
    // (between one stroke and the next, as often as not, she is somewhere else)
    if (lastAct !== 'ashstep' && lastAct !== 'stations' && d > 3.6 && (coolOf.ashstep ?? 0) <= 0 && Math.random() < 0.28) { begin('ashstep', { dur: 9, to: 'around' }); return; }
    const opts = [];
    const can = (kind, w) => { if ((coolOf[kind] ?? 0) <= 0 && w > 0) opts.push([kind, kind === lastAct ? w * 0.35 : w]); };
    if (phase2 && chains.bound > 0) {
      // (they are in her chains, kept to the ground: she comes to them, and it is her bident, close to, again and again)
      if (d < 4.6) { can('aerial', 3.4); can('slashes', 5); can('flurry', 4.4); can('thrust', 4); can('sweep', 3.2); can('impale', 1.6); can('plunge', 1); can('escape', 0.4); }
      else if (d < 13) { can('aerial', 3); can('rush', 7); can('slashes', 2.6); can('flurry', 2.4); can('thrust', 2); can('impale', 2); can('plunge', 1.6); can('skythrow', 1); can('barrage', 0.8); }
      else { can('rush', 5); can('plunge', 2.4); can('skythrow', 2); can('barrage', 1); }
      if (!opts.length) { if (d > 4.6) { begin('rush', { dur: 99 }); return; } can('thrust', 1); }
    }
    else if (phase2) {
      // (with her bident: its point and its sweep close to; cleaves one on another, and the taking of them on its points, from further)
      if (d < 4) { can('aerial', 4); can('thrust', 3); can('flurry', 4); can('slashes', 4); can('sweep', 3); can('impale', 3); can('burst', 1.2); can('cleave', 1.6); can('escape', 1); can('plunge', 2.6); can('skystep', 2.4); can('vault', 1.6); }
      else if (d < 14) { can('aerial', 3.2); can('rush', 3); can('slashes', 2); can('ashstep', 2.2); can('barrage', 3.2); can('impale', 3); can('cleave', 1.8); can('stations', 2); can('lance', 1.2); can('flick', 1); can('snap', 1); can('thrust', 1.2); can('skystep', 4); can('plunge', 3.6); can('skythrow', 3.2); can('flurry', 2.4); can('vault', 1.8); }
      else { can('ashstep', 2.6); can('barrage', 3); can('stations', 2.4); can('cleave', 1.8); can('dive', 1.2); can('lance', 1.5); can('snap', 1.2); can('skystep', 4); can('skythrow', 3.6); can('plunge', 3.2); }
    }
    else if (d < 3.6) { can('punch', 4); can('kick', 2.4); can('burst', 2.2); can('cleave', 2.4); can('escape', 1.4); can('vault', 3); can('skystep', 2.2); }
    else if (d < 13) { can('ashstep', 2.4); can('cleave', 3.2); can('stations', 2); can('dash', 1.4); can('throw', 1.8); can('chain', 1.8); can('snap', 1.8); can('flick', 2.2); can('lance', 2); can('skystep', 4); can('vault', 3.2); }
    else { can('ashstep', 2.6); can('cleave', 3); can('stations', 2.4); can('dash', 1.4); can('throw', 1.8); can('snap', 2.2); can('dive', 2.4); can('flick', 2); can('lance', 2.4); can('skystep', 4); can('vault', d < 17 ? 2 : 0); }
    if (!opts.length) { begin('run', { dur: 0.5 }); return; }
    let r = Math.random() * opts.reduce((s, o) => s + o[1], 0), pick = opts[0][0];
    for (const [kind, w] of opts) { r -= w; if (r <= 0) { pick = kind; break; } }
    const fury = 1 + 0.5 * (1 - k) + (phase2 ? 0.3 : 0);
    if (pick === 'escape') { escape(); coolOf.escape = 4; return; }
    if (pick === 'stations') { coolOf.stations = 9 / fury; begin('stations', { dur: 99 }); return; }
    coolOf[pick] = (COOL[pick] ?? 2) / fury;
    begin(pick, { dur: DUR[pick] / (FIXED.includes(pick) ? 1 : Math.sqrt(fury)) });
  }

  // ---- each move: what she does with herself (W, as she faces), and what happens ----
  function actFrame(dt) {
    const a = act; a.t += dt;
    const u = a.t / a.dur, T = target(), toT = tmp.set(T.x - me.pos.x, 0, T.z - me.pos.z), d = toT.length();
    const once = (key, at) => { if (u >= at && !a.done[key]) { a.done[key] = true; return true; } return false; };
    const faceT = (rate = 10) => { const want = Math.atan2(toT.x, toT.z); yaw += wrap(want - yaw) * Math.min(1, dt * rate); };
    snap = 14;
    // (her facing and how she stands behind it, from where it points in the world; `reach`: drawn back, 0, to thrust out, 1)
    const aim = (d, reach) => {
      if (Math.hypot(d.x, d.z) > 0.3) yaw += wrap(Math.atan2(d.x, d.z) - yaw) * Math.min(1, dt * 14);
      fwdOf(yaw, fwd); leftOf(yaw, side);
      const lx = d.x * side.x + d.z * side.z, lz = d.x * fwd.x + d.z * fwd.z;
      spearW = [lx, d.y, lz];
      W.hips = [0, 0.02 * d.y, lerp(-0.08, 0.1, reach)]; W.hipTurn = [0, lerp(24, -6, reach), 0]; W.chest = [10 - 20 * d.y, lerp(22, -14, reach), 0]; W.head = [-4 - 10 * d.y, lerp(-16, 0, reach), 0];
      W.armR = { at: [-0.12 + 0.3 * lx - 0.16 * (1 - reach), 1.2 + 0.5 * d.y * (0.4 + 0.6 * reach), lerp(-0.22, 0.25 + 0.45 * Math.max(0, lz), reach)], bend: [-1, -0.5, -0.2 * (1 - reach)] };
    };
    // (her bident and his blade, each on its way to the other, meet: neither lands; light, and a ring of it out along
    // the ground, and the two of them driven apart. Not often.)
    const met = () => {
      if (player === you || !player.striking || (coolOf.clash ?? 0) > 0 || d > 6.5) return false;
      coolOf.clash = 5; clashN++;
      const c = mid(V()).lerp(targetMid(V()), 0.42), away = V(me.pos.x - player.pos.x, 0, me.pos.z - player.pos.z).normalize();
      boom(c, 2.4, { power: 0.3, pal: PALETTE.pale, scorch: false, dark: 0.1 }); ring(V(c.x, ground(c.x, c.z), c.z), 0.5, 7, 0.4); instant(c, 0.09, 0.9); say('bang', { p: c.clone() }); say('slam', { p: c.clone() });
      for (let j = 0; j < 34; j++) { const a2 = Math.random() * TAU, u2 = Math.random() * 2 - 1, q2 = Math.sqrt(1 - u2 * u2), sp = 10 + 20 * Math.random(); fx.spawn({ kind: j % 3 ? 1 : 3, x: c.x, y: c.y, z: c.z, vx: Math.cos(a2) * q2 * sp, vy: u2 * sp + 3, vz: Math.sin(a2) * q2 * sp, life: 0.25 + 0.35 * Math.random(), size: j % 3 ? [0.08, 0.03] : [0.3, 0.06], colour: j % 4 ? [2.2, 1.3, 0.5] : [2.6, 2.4, 2.0], drag: 2 }); }
      shake = Math.max(shake, 0.7); vel.addScaledVector(away, 15); vel.y = Math.max(vel.y, 2.5);
      player.parried?.(away.clone().negate());
      act = null; begin('flinch', { dur: 0.4 });
      return true;
    };
    // (her bident put through what is before her: whether it finds them, as far as `reach`; `sear`: a quick one, that takes without throwing them)
    const stab = (reach, amount, push = 0, lift = 0, sear = false) => {
      if (!sear && met()) return false;
      fwdOf(yaw, fwd);
      const q = targetMid(V()).sub(mid(V())), along = q.x * fwd.x + q.z * fwd.z, off = Math.hypot(q.x - fwd.x * along, q.z - fwd.z * along);
      if (!(along > -0.4 && along < reach && off < 1.15 && Math.abs(q.y) < 1.8)) return false;
      if (sear) player.burn?.(amount * (player.most / 100), me); else entities.harm({ kind: 'blow', at: targetMid(V()), r: 1.2, amount, push, lift, phenomenon: phen(), from: me });
      booms.burst(targetMid(V()), sear ? 0.6 : 1.1, PALETTE.warm, 0.2); shake = Math.max(shake, sear ? 0.25 : 0.6);
      return true;
    };
    // (her bident through Mahoraga is a cut: across him at a slant, somewhere up him; or, swung level all round
    // her, at the height it is held, which is through his legs. Says whether it went through him)
    const cutAcross = (amount, level = false) => {
      if (player === you) return false;
      const tall = player.of?.height ?? 2, eye = mid(V()), T2 = targetMid(V());
      if (level) T2.y = eye.y + 0.1; else T2.y += rnd(0.28) * tall;
      const to = V().copy(T2).sub(eye), far = to.length(); to.divideScalar(Math.max(far, 1e-3));
      const side = V(to.z, 0, -to.x).normalize(), up = V().crossVectors(to, side).normalize(), roll = rnd(level ? 0.06 : 0.45);
      const along = side.multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll));
      return cutsHim(eye, V().copy(T2).addScaledVector(along, -3.5), V().copy(T2).addScaledVector(along, 3.5), far + 3, amount);
    };
    // (her bident swung across before her: whether it finds them, within `reach` and before her)
    const swipe = (reach, amount, push = 0, lift = 0) => {
      if (met()) return false;
      fwdOf(yaw, fwd);
      const q = targetMid(V()).sub(mid(V())), h = Math.hypot(q.x, q.z);
      // (Mahoraga stands three times her height: his middle is well over her, and her bident reaches him all the same)
      if (h > reach || Math.abs(q.y) > (player === you ? 1.8 : 1.8 + 0.5 * (player.of?.height ?? 2)) || (h > 0.9 && (q.x * fwd.x + q.z * fwd.z) / h < 0.05)) return false;
      if (!cutAcross(amount)) entities.harm({ kind: 'blow', at: targetMid(V()), r: 1.2, amount, push, lift, phenomenon: phen(), from: me });
      booms.burst(targetMid(V()), 1.0, PALETTE.warm, 0.2); shake = Math.max(shake, 0.5);
      return true;
    };
    // (down out of the air behind her bident, the way it points: true when its points have reached the ground)
    const fallOn = (speed) => {
      armWant = 1; twoHand = true; snap = 44; spearSnap = 44; trail(dt, 0.06); a.tuck = 1;
      aim(a.dir, 1); me.pos.addScaledVector(a.dir, speed * dt); hoverY = me.pos.y; vel.set(0, 0, 0);
      const tx = spearTip.x + a.dir.x * speed * dt, tz = spearTip.z + a.dir.z * speed * dt;
      return spearTip.y + a.dir.y * speed * dt <= ground(tx, tz) + 0.2 || me.pos.y <= ground(me.pos.x, me.pos.z) + 0.15;
    };
    // (the way from her to them, a moment on, as they go)
    const toThem = (lead, out) => out.copy(T).setY(T.y + 0.6).addScaledVector(walker.vel, lead).sub(mid(tmp3)).normalize();
    switch (a.kind) {
      case 'run': faceT(); runToward(T, d > 9 ? 1 : d < 5 ? -0.6 : 0.2, dt); break;
      case 'flinch': W.chest = [-14, 0, rnd(4)]; W.head = [-10, 0, 0]; W.armL.at = [0.32, 1.05, -0.12]; W.armR.at = [-0.32, 1.05, -0.12]; break;
      case 'hop': W.hips = [0, -0.06, 0]; W.chest = [10, 0, 0]; W.armL.at = [0.5, 1.2, -0.1]; W.armR.at = [-0.5, 1.2, -0.1]; break;
      case 'land': W.hips = [0, -0.16 * (1 - u), 0]; W.chest = [18 * (1 - u), 0, 0]; break;
      case 'ashstep': {
        // (she goes to ash where she stands, and is not there; then out of ash where she meant, and what she meant to do there)
        const to = a.to ?? 'behind';
        if (!a.stage) {
          faceT(10); veilWant = 1; snap = 9;
          W.hips = [0, -0.04, 0]; W.chest = [14, 0, 0]; W.neck = [8, 0, 0]; W.head = [14, 0, 0];
          W.armL = { at: [0.035, 1.2, 0.2], bend: [1, -0.8, -0.2] }; W.armR = { at: [-0.035, 1.2, 0.2], bend: [-1, -0.8, -0.2] }; joined();
          if (Math.random() < 0.9) ashOff(1);
          if (once('left', 0.012)) vanishFx();
          if (a.t > (dom.live ? (dom.fury ? 0.13 : 0.2) : phase2 ? 0.26 : 0.34)) { a.stage = 'away'; a.away = 0; ashOff(10); say('dive', { p: me.pos.clone() }); }
        } else if (a.stage === 'away') {
          a.away += dt; veilWant = 1; vel.set(0, 0, 0);
          if (a.away > (dom.live ? (dom.fury ? 0.15 : 0.24) : phase2 ? 0.28 : 0.38)) { ashArrive(ashSpot(to, 0, 0, tmp2)); a.stage = 'back'; a.back = 0; }
        } else {
          a.back += dt; veilWant = 0; faceT(16); snap = 16;
          if (to === 'behind') {
            // (her right hand already drawn back, alight)
            armWant = 0.7;
            W.hips = [0, -0.07, -0.03]; W.hipTurn = [0, 25, 0]; W.chest = [8, 20, 0]; W.armR = { at: [-0.2, 1.28, -0.14], bend: [-1, -0.5, -0.2] }; W.armL = { at: [0.22, 1.16, 0.25], bend: [1, -0.3, -0.4] };
          }
          if (a.back > (to === 'behind' ? 0.3 : 0.16)) {
            act = null;
            if (to === 'behind') {
              // (near enough: her hand; too far: all about her at once)
              const near = d < 3.4;
              if (phase2) { const nx = Math.random() < 0.35 && (coolOf.impale ?? 0) <= 0 ? 'impale' : near ? 'thrust' : 'sweep'; if (nx === 'impale') coolOf.impale = COOL.impale; begin(nx, { dur: DUR[nx] }); if (nx !== 'impale') act.t = 0.3 * act.dur; }
              else { begin(near ? 'punch' : 'burst', { dur: near ? 0.5 : 0.8 }); if (near) act.t = 0.36 * act.dur; }
            } else if (a.then) begin(a.then, { dur: DUR[a.then] ?? 1 });
            else lastAct = 'ashstep';
            return;
          }
        }
        return;
      }
      case 'stations': {
        // (about them, at one station after another: out of ash, a cleave traced through them from there, and gone again; and at the last, behind them)
        if (!a.stage) { a.stage = 'go'; a.i = 0; a.n = life / lifeMax < 0.5 ? 4 : 3; a.base = Math.random() * TAU; a.s = 0; a.turn = Math.random() < 0.5 ? 1 : -1; vanishFx(); say('dive', { p: me.pos.clone() }); }
        a.s += dt;
        if (a.stage === 'go') {
          veilWant = 1; vel.set(0, 0, 0);
          W.armL = { at: [0.035, 1.2, 0.2], bend: [1, -0.8, -0.2] }; W.armR = { at: [-0.035, 1.2, 0.2], bend: [-1, -0.8, -0.2] }; joined(); W.head = [14, 0, 0];
          if (a.s > 0.26) {
            if (a.i >= a.n) { act = null; begin('ashstep', { dur: 9, to: 'behind' }); act.stage = 'away'; act.away = 0.3; return; }
            ashArrive(ashSpot('station', a.base + a.turn * a.i * (TAU / a.n) + rnd(0.2), 6 + Math.random() * 2, tmp2));
            a.stage = 'draw'; a.s = 0;
          }
        } else if (a.stage === 'draw') {
          // (her right arm drawn back across her, alight)
          veilWant = 0; faceT(18); snap = 18; armWant = 1; spearArm = true; spearSnap = 30;
          W.hips = [0, -0.05, 0]; W.hipTurn = [0, 22, 0]; W.chest = [6, 30, 0]; W.head = [4, -20, 0]; W.armR = { at: [0.22, 1.25, 0.12], bend: [-0.4, -1, -0.3] }; W.armL = { at: [0.3, 1.0, -0.1], bend: [1, -0.3, -0.5] };
          if (a.s > 0.3) { castCleave([0, 0.6, -0.6, 1.35][a.i % 4] * (a.turn)); a.stage = 'cut'; a.s = 0; }
        } else {
          // (and across: the cleave is gone from her hand)
          snap = 38; armWant = 1; veilWant = a.s > 0.16 ? 1 : 0; spearArm = true; spearSnap = 30;
          W.hipTurn = [0, -20, 0]; W.chest = [10, -32, 0]; W.head = [2, 14, 0]; W.armR = { at: [-0.62, 1.2, 0.3], bend: [-0.4, -1, -0.2] }; W.armL = { at: [0.25, 1.05, -0.2], bend: [1, -0.3, -0.5] };
          if (a.s > 0.16 && !a.done['off' + a.i]) { a.done['off' + a.i] = true; vanishFx(); }
          if (a.s > 0.3) { a.i++; a.stage = 'go'; a.s = 0.06; }
        }
        return;
      }
      case 'ascend': {
        // (brought to half: down on one knee; fire stands up before her, and she puts her hand into it, and draws her
        // bident up out of it; she stands, and holds it up; and what she can take is three times what it was)
        guard = 0.6; vel.x *= 0.8; vel.z *= 0.8; faceT(4); snap = 6; spearSnap = 6;
        const down = smooth(u, 0.0, 0.16) * (1 - smooth(u, 0.52, 0.72)), up = smooth(u, 0.5, 0.78), held = smooth(u, 0.86, 1.0);
        a.kneel = down;
        W.hips = [0, -0.34 * down, 0]; W.chest = [26 * down - 8 * up * (1 - held), 0, 0]; W.neck = [10 * down, 0, 0]; W.head = [20 * down - 16 * up * (1 - held), 0, 0];
        W.armL = { at: [0.25, lerp(0.95, 0.6, down), 0.2], bend: [1, -0.3, -0.5] };
        W.armR = { at: [lerp(-0.2, -0.3, held), lerp(lerp(0.9, 0.3, down), lerp(1.78, 1.1, held), up), lerp(0.45, 0.16, up)], bend: [-1, 0.2, -0.3] };
        spearW = [-0.06 * held, 1, 0.08 + 0.35 * (1 - up)];
        if (u > 0.1 && u < 0.66) { const f = bodyAt(-0.2, 0, 0.5, tmp2), g = ground(f.x, f.z); for (let i = 0; i < 2; i++) booms.tongue(f.x + rnd(0.35), g, f.z + rnd(0.35), 0.4 + 0.9 * Math.random() * smooth(u, 0.1, 0.4), 0.5 + 0.3 * Math.random(), 0, 0, 0, Math.random() < 0.4 ? PALETTE.cinder : PALETTE.warm, 0.9); }
        if (once('say', 0.08)) { hud?.words(['Vespers'], 0, ['name']); say('rage'); say('word', { n: 2 }); ashOff(10, 0.6); }
        if (once('said', 0.14)) hud?.words(['Vespers'], 1, ['name']);
        if (once('draw', 0.48)) {
          phase2 = true; lifeMax = LIFE * 3; life = lifeMax; vespers.rise(me.pos);
          // (and whoever called her can take three times as much too)
          you.most = 300;
          hud?.two(true); hud?.name(HP_NAME2); hud?.life(1);
          white = Math.max(white, 0.45); shake = Math.max(shake, 1.1); say('bang', { p: mid() });
          for (let i = 0; i < 10; i++) { const ang = (i / 10) * TAU, q = V(me.pos.x + Math.sin(ang) * 2.4, ground(me.pos.x, me.pos.z) + 0.5, me.pos.z + Math.cos(ang) * 2.4); later(i * 0.025, () => boom(q, 1.6, { hurt: 10, push: 14, lift: 5, power: 0.3, dark: 0, quiet: i > 0, pal: i % 2 ? PALETTE.cinder : PALETTE.warm })); }
          body.gust(V(0, 9, 0)); body.ghost();
        }
        if (once('quiet', 0.86)) hud?.quiet();
        if (u >= 1) { lastAct = 'ascend'; for (const key in coolOf) coolOf[key] = 0; if (player === you) coolOf.compline = COMPLINE_FIRST; }
        break;
      }
      case 'chains': {
        // Her bident stood up before her, her other hand held out to them, open: a ring shows in the ground under
        // them, embers at seven places in it. Its foot is driven into the ground and her hand closes: chains come
        // up out of each place, go and find them wherever they are, and bring them down. They stay on them after.
        armWant = 1; faceT(8);
        const tCall = 0.62, k2 = smooth(a.t, 0.42, tCall);
        if (!a.marked) { a.marked = true; chains.mark(tmp2.copy(walker.feet)); say('mark', { p: walker.feet.clone() }); hud?.words(['Bound'], 0, ['name']); }
        if (a.t < 0.36) chains.follow(walker.feet);
        snap = a.t < 0.42 ? 12 : 30; spearSnap = snap;
        W.hips = [0, -0.04 - 0.1 * k2, 0]; W.chest = [4 + 14 * k2, -8, 0]; W.head = [-2 + 10 * k2, 0, 0];
        W.armR = { at: [-0.2, lerp(1.5, 1.08, k2), 0.36], bend: [-1, -0.5, -0.2] }; spearW = [0.02, 1, 0.04];
        W.armL = { at: [0.26, lerp(1.5, 1.02, k2), lerp(0.52, 0.2, k2)], bend: [1, -0.4, -0.3] };
        handAsk.L = { kind: 'palm', dir: [0, lerp(-0.2, -1, k2), lerp(1, 0.1, k2)] };
        if (a.t < tCall && Math.random() < 0.7) { const h = body.at('LHandEnd', tmp2); booms.tongue(h.x + rnd(0.04), h.y, h.z + rnd(0.04), 0.07 + 0.07 * Math.random(), 0.3, 0, 0.6, 0, PALETTE.pale, 1); }
        if (once('said', 0.002)) hud?.words(['Bound'], 1, ['name']);
        if (a.t >= tCall && !a.cast) {
          a.cast = true; chains.erupt(); shake = Math.max(shake, 0.5); ring(me.pos, 0.3, 2.6, 0.35); body.ghost(); say('slam', { p: me.pos.clone() });
          const g = bodyAt(-0.2, 0, 0.36, V()); for (let i = 0; i < 6; i++) booms.tongue(g.x + rnd(0.3), g.y, g.z + rnd(0.3), 0.18 + 0.2 * Math.random(), 0.35, rnd(2), 0, rnd(2), PALETTE.warm, 0.9);
        }
        if (a.t > 1.2) { hud?.quiet(); act = null; }
        return;
      }
      case 'rush': {
        // (to them over the ground, low, her bident trailed after her, its points cutting sparks; and into it at once)
        a.s = (a.s ?? 0) + dt; faceT(16); armWant = 0.5; snap = 20; trail(dt, 0.07);
        if (!a.done.go) { a.done.go = true; body.ghost(); ashOff(6); say('dive', { p: me.pos.clone() }); }
        if (grounded) { const l = Math.max(d, 0.01), sp = 21; vel.x += (toT.x / l * sp - vel.x) * Math.min(1, dt * 12); vel.z += (toT.z / l * sp - vel.z) * Math.min(1, dt * 12); }
        W.hips = [0, -0.14, 0.1]; W.chest = [26, 10, 0]; W.head = [-14, -6, 0]; W.armR = { at: [-0.3, 0.92, -0.12], bend: [-0.6, -0.3, -1] }; spearW = [-0.35, -0.45, -0.8];
        if (grounded && spearShow > 0.9 && Math.random() < 0.7) fx.spawn({ kind: 1, x: spearTip.x, y: ground(spearTip.x, spearTip.z) + 0.05, z: spearTip.z, vx: rnd(1.5), vy: 1 + Math.random() * 2, vz: rnd(1.5), life: 0.3 + 0.3 * Math.random(), size: [0.05, 0.02], colour: [1.9, 0.85, 0.3], grav: -8 });
        if (d < 3.6 || a.s > 0.9) {
          vel.multiplyScalar(0.35); act = null;
          const set = d < 4.4 ? ['slashes', 'slashes', 'flurry', 'thrust', 'sweep'] : ['thrust', 'flurry'], nx = set[Math.floor(Math.random() * set.length)];
          begin(nx, { dur: DUR[nx] }); if (nx === 'thrust' || nx === 'sweep') act.t = 0.2 * act.dur;
          return;
        }
        return;
      }
      case 'slashes': {
        // Her bident swung through them one way, and back the other, a step on with each; and a third time brought
        // up over her and down: where it lands it goes up, and fire runs on along the ground from there.
        armWant = 0.8; twoHand = true;
        const each = 0.44, i = Math.min(2, Math.floor(a.t / each)), v = (a.t - i * each) / each;
        if (i < 2) {
          const sd = i ? -1 : 1, drawn = v < 0.36, sw = ease((v - 0.36) / 0.34), th = lerp(-1.95, 1.95, sw) * sd;
          faceT(drawn ? 13 : 2); snap = drawn ? 18 : 38; spearSnap = snap;
          W.hips = [0, -0.08, 0.04]; W.hipTurn = [0, lerp(-30, 30, sw) * sd, 0]; W.chest = [10, lerp(-38, 38, sw) * sd, 5 * sd]; W.head = [0, lerp(18, -12, sw) * sd, 0];
          W.armR = { at: [-0.14 + 0.38 * Math.sin(th), 1.24 - 0.14 * sw, 0.3 + 0.22 * Math.cos(th)], bend: [-0.4, -1, -0.2] }; spearW = [Math.sin(th), 0.14 - 0.32 * sw, Math.cos(th)];
          if (!drawn && !a.done['s' + i]) { a.done['s' + i] = true; if (grounded) vel.addScaledVector(fwdOf(yaw, fwd), d > 3 ? 9.5 : 3); say('snap', { p: me.pos.clone() }); if (i) body.ghost(); }
          if (v > 0.52 && !a.done['h' + i]) { a.done['h' + i] = true; swipe(4.5, 16, 11, 3); }
          if (!drawn && v < 0.72 && Math.random() < 0.8) booms.tongue(spearTip.x, spearTip.y - 0.2, spearTip.z, 0.16 + 0.16 * Math.random(), 0.3, 0, 0, 0, Math.random() < 0.4 ? PALETTE.cinder : PALETTE.warm, 0.9);
        } else {
          const up = v < 0.46, dn = ease((v - 0.46) / 0.18), el = lerp(2.05, -0.3, dn);
          faceT(up ? 14 : 1); snap = up ? 14 : 42; spearSnap = snap; armWant = 1;
          W.hips = [0, 0.03 - 0.16 * dn, 0.06 * dn]; W.chest = [lerp(-22, 32, dn), 0, 0]; W.head = [lerp(-8, 14, dn), 0, 0];
          W.armR = { at: [-0.12, lerp(1.72, 0.98, dn), lerp(0.04, 0.62, dn)], bend: [-1, -0.5, 0] }; spearW = [0, Math.sin(el), Math.cos(el)];
          if (up && Math.random() < 0.9) booms.tongue(spearTip.x + rnd(0.05), spearTip.y - 0.15, spearTip.z + rnd(0.05), 0.15 + 0.13 * Math.random(), 0.3, 0, 0, 0, PALETTE.pale, 1);
          if (!up && !a.done.step) { a.done.step = true; if (grounded) vel.addScaledVector(fwdOf(yaw, fwd), d > 3 ? 8 : 2); body.ghost(); }
          if (v > 0.6 && !a.done.slam) {
            a.done.slam = true; stab(5, 24, 16, 7); shake = Math.max(shake, 0.6); say('slam', { p: me.pos.clone() });
            const c = bodyAt(-0.1, 0, 3.1, V()); ring(c, 0.3, 2.6, 0.35);
            for (let j = 0; j < 5; j++) { const g = bodyAt(-0.1, 0, 3.1 + j * 1.5, V()); later(j * 0.05, () => { burnAt(g.x, g.z, 0.9, 1.6); for (let m = 0; m < 3; m++) booms.tongue(g.x + rnd(0.4), ground(g.x, g.z), g.z + rnd(0.4), 0.3 + 0.3 * Math.random(), 0.45, 0, 0, 0, m ? PALETTE.warm : PALETTE.cinder, 0.9); }); }
          }
          if (a.t > each * 3 + 0.22) act = null;
        }
        return;
      }
      case 'skystep': {
        // In the air about them, at one place after another: out of ash up there, hung a moment. Without her bident, a
        // cleave traced down through them from there, and gone again. With it, she comes down on them behind it, the
        // ground goes up where it lands, and she is gone before it has done. At the last she is behind them.
        if (!a.stage) { a.stage = 'go'; a.i = 0; a.n = phase2 ? 3 : life / lifeMax < 0.75 ? 4 : 3; a.base = Math.random() * TAU; a.turn = Math.random() < 0.5 ? 1 : -1; a.s = 0; vanishFx(); say('dive', { p: me.pos.clone() }); }
        a.s += dt; a.tuck = 1;
        if (a.stage === 'go') {
          veilWant = 1; vel.set(0, 0, 0); hoverY = me.pos.y;
          W.armL = { at: [0.035, 1.2, 0.2], bend: [1, -0.8, -0.2] }; W.armR = { at: [-0.035, 1.2, 0.2], bend: [-1, -0.8, -0.2] }; if (!phase2) joined();
          if (a.s > (phase2 ? 0.2 : 0.24)) {
            if (a.i >= a.n) { hover = 0; act = null; begin('ashstep', { dur: 9, to: 'behind' }); act.stage = 'away'; act.away = 0.3; return; }
            airArrive(airSpot(a.base + a.turn * a.i * 2.2 + rnd(0.3), phase2 ? 7 + Math.random() * 2.5 : 8 + Math.random() * 3, phase2 ? 7.5 + Math.random() * 2.5 : 5.5 + Math.random() * 3, tmp2));
            a.stage = 'hang'; a.s = 0;
          }
        } else if (a.stage === 'hang') {
          veilWant = 0; hoverY = me.pos.y; armWant = 1;
          if (phase2) {
            // (her bident raised over her, its points at them, alight)
            twoHand = true; snap = 20; spearSnap = 22;
            aim(toThem(0.1, tmp2), 0); W.armR = { at: [-0.22, 1.62, -0.12], bend: [-1, 0.2, -0.5] }; W.chest = [14, 18, 0]; W.head = [16, -10, 0];
            if (Math.random() < 0.8) booms.tongue(spearTip.x + rnd(0.05), spearTip.y - 0.15, spearTip.z + rnd(0.05), 0.14 + 0.12 * Math.random(), 0.3, 0, 0, 0, PALETTE.pale, 1);
            if (a.s > 0.27) { a.stage = 'fall'; a.s = 0; a.dir = toThem(0.12, V()); body.ghost(); say('dive', { p: me.pos.clone() }); }
          } else {
            // (her right arm drawn back across her, alight, looking down at them)
            faceT(18); snap = 18; spearArm = true;
            W.hips = [0, 0.03, 0]; W.hipTurn = [0, 22, 0]; W.chest = [18, 30, 0]; W.head = [18, -20, 0]; W.armR = { at: [0.22, 1.25, 0.12], bend: [-0.4, -1, -0.3] }; W.armL = { at: [0.3, 1.0, -0.1], bend: [1, -0.3, -0.5] };
            if (a.s > 0.28) { castCleave([0, 0.6, -0.6, 1.35][a.i % 4] * a.turn); a.stage = 'cut'; a.s = 0; }
          }
        } else if (a.stage === 'cut') {
          // (and across: the cleave is gone from her hand, and she from there)
          snap = 38; armWant = 1; hoverY = me.pos.y; veilWant = a.s > 0.16 ? 1 : 0; spearArm = true;
          W.hipTurn = [0, -20, 0]; W.chest = [20, -32, 0]; W.head = [16, 14, 0]; W.armR = { at: [-0.62, 1.1, 0.3], bend: [-0.4, -1, -0.2] }; W.armL = { at: [0.25, 1.05, -0.2], bend: [1, -0.3, -0.5] };
          if (a.s > 0.16 && !a.done['off' + a.i]) { a.done['off' + a.i] = true; vanishFx(); }
          if (a.s > 0.28) { a.i++; a.stage = 'go'; a.s = 0.06; }
        } else if (a.stage === 'fall') {
          veilWant = 0;
          if (fallOn(58) || a.s > 0.7) { strike(V(spearTip.x, 0, spearTip.z), 2.6, 20); hover = 0; a.stage = 'stuck'; a.s = 0; }
        } else {
          // (a moment behind it where it stands in the ground, and gone)
          armWant = 1; twoHand = true; snap = 20; veilWant = a.s > 0.15 ? 1 : 0;
          W.hips = [0, -0.2, 0]; W.chest = [26, 0, 0]; W.head = [-10, 0, 0]; W.armR = { at: [-0.1, 1.0, 0.5], bend: [-1, -0.5, 0] }; spearW = [0, -0.92, 0.4];
          if (a.s > 0.15 && !a.done['off' + a.i]) { a.done['off' + a.i] = true; vanishFx(); }
          if (a.s > 0.27) { a.i++; a.stage = 'go'; a.s = 0.06; }
        }
        if (act === a && a.t > 12) { hover = 0; act = null; }
        return;
      }
      case 'vault': {
        // A leap right over them, looking down at them as she goes; under her as she passes, fire let fall where they
        // are, and a cleave traced down through them from the top of it (two, with her bident); she comes down behind them.
        if (!a.stage) {
          faceT(12); W.hips = [0, -0.18, 0]; W.chest = [16, 0, 0]; W.armL.at = [0.3, 0.85, -0.2]; W.armR.at = [-0.3, 0.85, -0.2];
          if (a.t > 0.18) {
            const l = Math.max(d, 0.01), dx = toT.x / l, dz = toT.z / l; let far = 7;
            while (far > 2 && !standable(T.x + dx * far, T.z + dz * far)) far -= 1.5;
            a.from = me.pos.clone(); a.to = V(T.x + dx * far, 0, T.z + dz * far); a.to.y = ground(a.to.x, a.to.z);
            a.h = 7.5 + 0.12 * d; a.len = 0.62 + 0.022 * Math.min(d, 16); a.stage = 'over'; a.s = 0; a.next = 0.1; a.cut = 0;
            grounded = false; hover = 1; hoverY = me.pos.y; ring(me.pos, 0.4, 3, 0.35); ashOff(8); body.ghost(); say('dive', { p: me.pos.clone() });
          }
        } else if (a.stage === 'over') {
          a.s += dt; a.tuck = 1; armWant = 1; snap = 16; trail(dt, 0.08);
          const k2 = Math.min(1, a.s / a.len);
          me.pos.lerpVectors(a.from, a.to, k2); me.pos.y = lerp(a.from.y, a.to.y, k2) + a.h * 4 * k2 * (1 - k2); hoverY = me.pos.y; vel.set(0, 0, 0);
          faceT(16); spearArm = true;
          // (turned down to them, her burning hand out under her)
          W.hips = [0, 0.05, 0]; W.chest = [34, 14, 0]; W.head = [26, 0, 0]; W.armR = { at: [-0.3, 0.95, 0.42], bend: [-1, -0.4, -0.2] }; W.armL = { at: [0.5, 1.2, -0.1], bend: [1, -0.3, -0.5] };
          a.next -= dt;
          if (a.next <= 0 && k2 > 0.12 && k2 < 0.88) {
            a.next = 0.085;
            mark(V(lerp(me.pos.x, T.x, 0.6) + rnd(1.6), 0, lerp(me.pos.z, T.z, 0.6) + rnd(1.6)), 0.48, 2.1, 13);
            const h = body.at('RHand', tmp2); booms.tongue(h.x, h.y - 0.2, h.z, 0.18 + 0.15 * Math.random(), 0.45, 0, -14, 0, PALETTE.warm, 0.9);
          }
          const cuts = phase2 ? [0.34, 0.62] : [0.5];
          if (a.cut < cuts.length && k2 > cuts[a.cut]) { a.cut++; castCleave(rnd(1.2), phase2); }
          if (k2 >= 1) { hover = 0; grounded = true; me.pos.copy(a.to); a.stage = 'land'; a.s = 0; ring(me.pos, 0.4, 3, 0.4); ashOff(8, 0.5); say('land', { p: me.pos.clone(), big: 0.4 }); }
        } else {
          a.s += dt; faceT(14); W.hips = [0, -0.22 * (1 - smooth(a.s, 0, 0.3)), 0]; W.chest = [20 * (1 - smooth(a.s, 0, 0.3)), 0, 0];
          if (a.s > 0.3) act = null;
        }
        if (act === a && a.t > 6) { hover = 0; act = null; }
        return;
      }
      case 'plunge': {
        // A leap, high over them, her bident raised; hung there a breath, its points at them; and down on them behind
        // it. The ground goes up where it lands, and fire stands up out of it all round: a ring of it, then a wider one.
        armWant = 1; twoHand = true;
        if (!a.stage) {
          faceT(12); W.hips = [0, -0.2, 0]; W.chest = [18, 0, 0]; W.armR = { at: [-0.3, 0.95, 0.1], bend: [-1, -0.4, -0.2] }; spearW = [-0.3, 0.7, 0.5];
          if (a.t > 0.2) {
            a.stage = 'up'; a.s = 0; a.from = me.pos.clone(); a.top = airSpot(Math.atan2(me.pos.x - T.x, me.pos.z - T.z), Math.min(d, 6) * 0.55, 11, V());
            grounded = false; hover = 1; hoverY = me.pos.y; ring(me.pos, 0.4, 3, 0.35); ashOff(8); body.ghost(); say('dive', { p: me.pos.clone() });
          }
        } else if (a.stage === 'up') {
          a.s += dt; a.tuck = 1; trail(dt, 0.07); faceT(12); snap = 18; spearSnap = 16;
          const x = Math.min(1, a.s / 0.4), k2 = 1 - (1 - x) * (1 - x);
          me.pos.lerpVectors(a.from, a.top, k2); hoverY = me.pos.y; vel.set(0, 0, 0);
          W.chest = [-14, 0, 0]; W.head = [-6, 0, 0]; W.armR = { at: [-0.16, 1.7, 0.05], bend: [-1, 0.2, -0.4] }; spearW = [0, 0.92, -0.35];
          if (x >= 1) { a.stage = 'hang'; a.s = 0; }
        } else if (a.stage === 'hang') {
          a.s += dt; a.tuck = 1; hoverY = me.pos.y; snap = 16; spearSnap = 14;
          aim(toThem(0.1, tmp2), 0); W.armR = { at: [-0.22, 1.66, -0.14], bend: [-1, 0.2, -0.5] }; W.chest = [16, 18, 0]; W.head = [18, -10, 0];
          if (Math.random() < 0.9) booms.tongue(spearTip.x + rnd(0.06), spearTip.y - 0.15, spearTip.z + rnd(0.06), 0.16 + 0.14 * Math.random(), 0.3, 0, 0, 0, PALETTE.pale, 1);
          if (a.s > 0.36) { a.stage = 'fall'; a.s = 0; a.dir = toThem(0.1, V()); body.ghost(); say('dive', { p: me.pos.clone() }); }
        } else if (a.stage === 'fall') {
          a.s += dt;
          if (fallOn(64) || a.s > 0.7) {
            const c = V(spearTip.x, 0, spearTip.z); strike(c, 3.6, 34); white = Math.max(white, 0.15); hover = 0; a.stage = 'out'; a.s = 0;
            const b0 = Math.random() * TAU;
            for (let i = 0; i < 6; i++) mark(V(c.x + Math.sin(b0 + i * TAU / 6) * 5, 0, c.z + Math.cos(b0 + i * TAU / 6) * 5), 0.45, 2.2, 16);
            for (let i = 0; i < 9; i++) mark(V(c.x + Math.sin(b0 + i * TAU / 9) * 9.5, 0, c.z + Math.cos(b0 + i * TAU / 9) * 9.5), 0.8, 2.2, 16);
          }
        } else {
          // (behind it where it stands in the ground, while what it has started goes on)
          a.s += dt; snap = 14; W.hips = [0, -0.24 * (1 - smooth(a.s, 0.3, 0.6)), 0]; W.chest = [26, 0, 0]; W.head = [-8, 0, 0]; W.armR = { at: [-0.1, 1.0, 0.5], bend: [-1, -0.5, 0] }; spearW = [0, -0.92, 0.4];
          if (a.s > 0.6) act = null;
        }
        if (act === a && a.t > 6) { hover = 0; act = null; }
        return;
      }
      case 'skythrow': {
        // Gone to ash, and up in the air off to one side of them; her bident drawn back over her shoulder, and thrown:
        // it goes down into the ground where they are, and the ground goes up there; and she is after it, down out
        // of the air to where it stands, her hand on it, and it is brought all round her.
        if (!a.stage) { a.stage = 'go'; a.s = 0; vanishFx(); say('dive', { p: me.pos.clone() }); }
        a.s += dt; a.tuck = 1; armWant = 1;
        if (a.stage === 'go') {
          veilWant = 1; vel.set(0, 0, 0); hoverY = me.pos.y;
          if (a.s > 0.2) { airArrive(airSpot(Math.random() * TAU, 9 + Math.random() * 3, 8 + Math.random() * 2.5, tmp2)); a.stage = 'draw'; a.s = 0; }
        } else if (a.stage === 'draw') {
          veilWant = 0; hoverY = me.pos.y; snap = 18; spearSnap = 22;
          aim(toThem(0.18, tmp2), 0); W.armR = { at: [-0.3, 1.6, -0.26], bend: [-1, 0.3, -0.6] }; W.chest = [4, 32, 0]; W.hipTurn = [0, 26, 0]; W.head = [14, -24, 0]; W.armL = { at: [0.2, 1.3, 0.5], bend: [1, -0.3, -0.3] };
          if (Math.random() < 0.9) booms.tongue(spearTip.x + rnd(0.06), spearTip.y - 0.15, spearTip.z + rnd(0.06), 0.16 + 0.14 * Math.random(), 0.3, 0, 0, 0, PALETTE.pale, 1);
          if (a.s > 0.36) { a.stage = 'fly'; a.s = 0; spearLoose = { p: body.bident.mesh.position.clone(), d: toThem(0.14, V()) }; body.ghost(); say('throw', { p: me.pos.clone() }); }
        } else if (a.stage === 'fly') {
          // (thrown: her arm on through; it goes where it was sent)
          hoverY = me.pos.y; snap = 40; W.chest = [24, -30, 0]; W.hipTurn = [0, -20, 0]; W.head = [16, 10, 0]; W.armR = { at: [-0.06, 1.15, 0.72], bend: [-1, -0.5, 0] };
          if (!spearLoose) { hover = 0; act = null; return; }
          const L = spearLoose, len = body.bident.tip * S;
          L.p.addScaledVector(L.d, 85 * dt);
          const tx = L.p.x + L.d.x * len, ty = L.p.y + L.d.y * len, tz = L.p.z + L.d.z * len;
          if (ty <= ground(tx, tz) || a.s > 0.8) {
            L.p.addScaledVector(L.d, 0.45 + (ground(tx, tz) - ty) / Math.min(-0.2, L.d.y));
            strike(V(tx, 0, tz), 2.9, 24); a.stage = 'after'; a.s = 0; body.ghost();
            a.to = V(L.p.x - L.d.x * 0.35, 0, L.p.z - L.d.z * 0.35); a.to.y = ground(a.to.x, a.to.z);
            say('dive', { p: me.pos.clone() });
          }
        } else {
          // (and after it: down out of the air to where it stands)
          snap = 30; trail(dt, 0.04); W.chest = [40, 0, 0]; W.head = [-30, 0, 0]; W.armR = { at: [-0.1, 1.2, 0.7], bend: [-1, -0.2, 0] }; W.armL = { at: [0.3, 1.3, -0.3], bend: [1, 0, -0.3] };
          const go = tmp2.copy(a.to).sub(me.pos), left = go.length(), step = 62 * dt;
          if (a.s < 0.08) { hoverY = me.pos.y; }
          else if (left <= step || a.s > 0.9) {
            me.pos.copy(a.to); hover = 0; grounded = true; vel.set(0, 0, 0); yaw = Math.atan2(T.x - me.pos.x, T.z - me.pos.z);
            ring(me.pos, 0.4, 3.4, 0.4); ashOff(8, 0.5); say('land', { p: me.pos.clone(), big: 0.5 });
            spearLoose = null; act = null; begin('sweep', { dur: DUR.sweep }); act.t = 0.16 * act.dur;
            return;
          } else { me.pos.addScaledVector(go, step / left); hoverY = me.pos.y; vel.set(0, 0, 0); yaw = Math.atan2(go.x, go.z); }
        }
        if (act === a && a.t > 6) { hover = 0; spearLoose = null; act = null; }
        return;
      }
      case 'clutched': {
        // Mahoraga has her: his hand closed on her, and she lifted in it before his face, her arms held to her sides,
        // her feet off the ground; and it closes the harder. She burns: all of her, hotter and hotter in his hand,
        // until her arm is out of it (her bident, when she has it), and that goes round his forearm, and round, a
        // cut with each turn and fire in each cut; and his arm is off at the elbow. She falls out of what is left of
        // his hand, goes over backward, and is down on her feet a way off. (If he lets her go before, or is made to,
        // she is only out of it.)
        a.s = (a.s ?? 0) + dt;
        const him = player, has = Boolean(him.clutching) && him !== you, F = has ? him.fist : null;
        if (!a.stage) { a.stage = 'caught'; clutchN++; a.cuts = 0; a.next = 0; grounded = false; hover = 1; hoverY = me.pos.y; vel.set(0, 0, 0); a.away = V(me.pos.x - him.pos.x, 0, me.pos.z - him.pos.z).normalize(); say('hurt', { p: mid(V()), big: 0.6 }); }
        if (a.stage !== 'off' && !has) { a.stage = 'off'; a.s = 0; a.torn = false; }
        if (a.stage !== 'off') {
          // (she is where his hand is: her middle in it; facing him)
          const want = tmp3.copy(F).setY(F.y - 1.02 * S), g = Math.min(1, dt * (a.stage === 'caught' ? 9 : 30));
          me.pos.lerp(want, g); hoverY = me.pos.y; vel.set(0, 0, 0); grounded = false; hover = 1;
          yaw += wrap(Math.atan2(him.pos.x - me.pos.x, him.pos.z - me.pos.z) - yaw) * Math.min(1, dt * 12);
          a.away.set(me.pos.x - him.pos.x, 0, me.pos.z - him.pos.z); if (a.away.lengthSq() > 1e-4) a.away.normalize();
          // (his hand closing on her: it takes from her, a little, all the while)
          takes({ kind: 'crush', amount: 55 * dt, from: him.of });
          if (act !== a) return;
        }
        if (a.stage === 'caught' || a.stage === 'held') {
          // (held to her sides, her head thrown back; she strains in it)
          const st = Math.sin(a.s * 23) * smooth(a.s, 0.3, 0.7), hot = smooth(a.s, 0.5, 1.5);
          snap = 16; armWant = hot; fissWant = 1;
          W.hips = [0.012 * st, 0, 0]; W.chest = [-12 + 3 * st, 5 * st, 0]; W.neck = [-10, 0, 0]; W.head = [-22 + 4 * st, 9 * st, 0];
          W.armL = { at: [0.19, 0.84, 0.03], bend: [0.3, -0.2, -1] }; W.armR = { at: [-0.19, 0.84, 0.03], bend: [-0.3, -0.2, -1] }; spearW = [0.05, 1, 0.05];
          // (she burns in his hand: hotter and hotter)
          for (let i = Math.floor(dt * (8 + 90 * hot) + Math.random()); i > 0; i--) booms.tongue(F.x + rnd(0.5), F.y - 0.5 + Math.random() * 1.0, F.z + rnd(0.5), 0.16 + 0.34 * hot * Math.random(), 0.3 + 0.2 * Math.random(), rnd(1.5), 2 + 3 * hot, rnd(1.5), Math.random() < 0.3 ? PALETTE.pale : Math.random() < 0.4 ? PALETTE.cinder : PALETTE.warm, 0.9);
          if (hot > 0.1) fx.spawn({ kind: 6, x: F.x, y: F.y, z: F.z, life: 0.07, size: [1 + 3 * hot, 1.6 + 3.6 * hot], colour: [1, 0.6, 0.24], alpha: 0.25 + 0.4 * hot });
          if (hot > 0.3 && Math.random() < dt * 30 * hot) him.burn?.(0.25, me);
          if (a.stage === 'caught' && a.s > 0.5) { a.stage = 'held'; say('rage'); }
          if (a.s > 1.55) { a.stage = 'rend'; a.s = 0; a.next = 0; body.ghost(); instant(F, 0.06, 0.8, F.clone().sub(me.pos).normalize()); say('bang', { p: F.clone() }); }
        } else if (a.stage === 'rend') {
          // (her arm out of it, and round his forearm, and round: a cut with each turn)
          const N = 7, each = lerp(0.15, 0.085, clamp(a.cuts / N, 0, 1)), th = a.s * 30;
          snap = 46; spearSnap = 50; armWant = 1; fissWant = 1; spearArm = !phase2;
          W.chest = [6, 26 * Math.sin(th), 0]; W.head = [8, 0, 0]; W.armL = { at: [0.19, 0.84, 0.03], bend: [0.3, -0.2, -1] };
          W.armR = { at: [-0.1 + 0.34 * Math.sin(th), 1.3 + 0.2 * Math.cos(th * 0.5), 0.5 + 0.2 * Math.cos(th)], bend: [-0.5, -1, -0.2] }; spearW = [Math.sin(th), 0.25 * Math.cos(th * 0.5), Math.cos(th)];
          // (where on his forearm: from his hand back toward his elbow, a little further with each)
          const E = tmp2.copy(F).addScaledVector(a.away, 0.2 + 0.28 * a.cuts).setY(F.y - 0.1 - 0.12 * a.cuts);
          a.next -= dt;
          if (a.next <= 0 && a.cuts < N) {
            a.next = each; a.cuts++;
            const ang = Math.random() * TAU, cx = Math.cos(ang), cz = Math.sin(ang);
            booms.burst(E.clone(), 0.75 + 0.07 * a.cuts, a.cuts % 2 ? PALETTE.warm : PALETTE.pale, 0.15); shake = Math.max(shake, 0.2 + 0.04 * a.cuts); say('snap', { p: E.clone() });
            // (the cut itself: a line of fire across his arm, and sparks off it both ways)
            for (let j = -4; j <= 4; j++) booms.tongue(E.x + cx * j * 0.22, E.y + rnd(0.12) + j * 0.05 * (a.cuts % 2 ? 1 : -1), E.z + cz * j * 0.22, 0.14 + 0.14 * Math.random(), 0.28, cx * j * 2, 0.5, cz * j * 2, j % 2 ? PALETTE.pale : PALETTE.warm, 1);
            for (let j = 0; j < 9; j++) { const sgn = j % 2 ? 1 : -1, sp = 8 + 12 * Math.random(); fx.spawn({ kind: 1, x: E.x, y: E.y, z: E.z, vx: cx * sgn * sp + rnd(3), vy: 1 + 6 * Math.random(), vz: cz * sgn * sp + rnd(3), life: 0.25 + 0.3 * Math.random(), size: [0.07, 0.03], colour: [2.1, 1.0, 0.35], grav: -10, drag: 1 }); }
            him.of?.takes({ kind: 'fire', phenomenon: phase2 ? 'bident' : 'ash', amount: 45, at: E.clone(), from: me });
            if (a.cuts === 3 || a.cuts === 6) instant(E, 0.05, 0.85, V(cx, 0.25 * (a.cuts % 2 ? 1 : -1), cz).normalize(), 0.45);
            if (a.cuts % 2 === 0) body.ghost();
          }
          if (a.cuts >= N && a.next <= 0) {
            // (and it is off)
            boom(E.clone(), 2.6, { power: 0, pal: PALETTE.pale, scorch: false }); instant(E, 0.14); glare = Math.max(glare, 0.25 * Math.max(0, 1 - camera.position.distanceTo(E) / 60)); say('slam', { p: E.clone() });
            for (let j = 0; j < 26; j++) { const a2 = Math.random() * TAU, sp = 5 + 14 * Math.random(); fx.spawn({ kind: 1, x: E.x, y: E.y, z: E.z, vx: Math.cos(a2) * sp, vy: 2 + 10 * Math.random(), vz: Math.sin(a2) * sp, life: 0.5 + 0.6 * Math.random(), size: [0.09, 0.04], colour: [2.3, 1.1, 0.4], grav: -14, drag: 0.5 }); }
            him.of?.takes({ kind: 'fire', phenomenon: phase2 ? 'bident' : 'ash', amount: 380, at: E.clone(), from: me });
            if (him.clutching) him.unclutch(a.away.clone());
            a.stage = 'off'; a.s = 0; a.torn = true;
          }
        } else {
          // (out of his hand: over backward, away from him, and down on her feet)
          if (!a.off) {
            a.off = true; a.s = 0; a.p0 = me.pos.clone();
            let far = 6; while (far > 1 && !standable(me.pos.x + a.away.x * far, me.pos.z + a.away.z * far)) far -= 1.2;
            a.p1 = V(me.pos.x + a.away.x * far, 0, me.pos.z + a.away.z * far); a.p1.y = ground(a.p1.x, a.p1.z); a.len = clamp(0.36 + (a.p0.y - a.p1.y) * 0.03, 0.36, 0.62);
            body.ghost(); say('dive', { p: me.pos.clone() });
          }
          a.tuck = 1; snap = 18; armWant = a.torn ? 1 : 0;
          const k2 = Math.min(1, a.s / a.len);
          me.pos.lerpVectors(a.p0, a.p1, k2); me.pos.y = lerp(a.p0.y, a.p1.y, k2 * k2) + 1.1 * Math.sin(Math.PI * Math.min(1, k2 * 1.5)) * (1 - k2); hoverY = me.pos.y; vel.set(0, 0, 0);
          yaw = Math.atan2(-a.away.x, -a.away.z); flip(TAU * ease(Math.min(1, k2 * 1.15)));
          W.chest = [14, 0, 0]; W.armR = { at: [-0.34, 1.0, 0.1], bend: [-1, -0.4, -0.3] }; W.armL = { at: [0.45, 1.15, 0], bend: [1, -0.3, -0.5] }; spearW = [-0.4, 0.5, 0.6];
          if (k2 >= 1) { hover = 0; grounded = true; me.pos.copy(a.p1); leanOn = false; ring(me.pos, 0.4, 3, 0.4); ashOff(8, 0.5); say('land', { p: me.pos.clone(), big: 0.4 }); act = null; begin('land', { dur: 0.3 }); }
        }
        if (act === a && a.t > 9) { if (him.clutching) him.unclutch(); hover = 0; act = null; }
        return;
      }
      case 'compline': {
        // Compline. She goes up off the ground and hangs there. Fire is in her right hand, and she turns it there,
        // and it goes out from her hand in ribbons, long and wide, round and round her. Then her hands are brought
        // together before her, one over the other, and all of it is drawn in between them: a ball of it, turning.
        // And she opens it: a bow of fire in her left hand, as tall as she is, an arrow of fire on its string, small.
        // She draws it, a long while: the further drawn, the longer and thicker the arrow, embers coming in to its
        // head out of all the air about, the day going dark; and behind the bow and behind her, never before, fire
        // streaming out, more of it and higher. The instant is held, in fire, over the whole view, again and again,
        // each sooner after the last. It is aimed where they stand, and follows them; a moment before she looses,
        // it no longer does (that is when to be gone from there). Loosed, it is there at once. Struck hard enough
        // by whoever plays before it is loosed, she loses it.
        armWant = 1;
        const mine = player === you;
        if (!a.stage) {
          a.stage = 'kindle'; a.s = 0; a.took = 0; a.set = false; grounded = false; hover = 1; hoverY = ground(me.pos.x, me.pos.z) + 3.6; vel.set(0, 3, 0);
          bow.draw = 0; bow.grow = 0; bow.aim.copy(T); rib.mode = 'swirl'; rib.t = 0; rib.g = 0; rib.grow = 0; rib.anchor.copy(palmR); held2.next = 0.5;
          hud?.words(['Compline'], 0, ['name']); say('rage'); say('word', { n: 2 }); ashOff(12, 0.6); ring(me.pos, 0.4, 4, 0.5); body.ghost();
        }
        a.s += dt;
        if (!mine) guard = Math.max(guard, 0.2);
        // (fire behind her, out of the ground and up: more of it and higher as `k` goes to 1; none of it before her)
        const behind = (k) => {
          fwdOf(yaw, fwd); leftOf(yaw, side);
          for (let i = Math.floor(dt * (12 + 95 * k) + Math.random()); i > 0; i--) {
            const b = 0.9 + 3.4 * Math.random(), l = rnd(1.5 + 3.6 * k), x = me.pos.x - fwd.x * b + side.x * l, z = me.pos.z - fwd.z * b + side.z * l;
            booms.tongue(x, Math.max(ground(x, z), me.pos.y - 4) + 0.2, z, 0.6 + (0.5 + 2.7 * k) * Math.random(), 0.6 + 0.6 * Math.random(), -fwd.x * 2, 4 + 6 * k, -fwd.z * 2, Math.random() < 0.3 ? PALETTE.cinder : PALETTE.warm, 0.55 + 0.35 * Math.random());
          }
        };
        if (a.stage === 'kindle') {
          // (fire in her right hand, out at her side: she turns it there, and it goes out from her in ribbons, round her)
          const s = a.s / BOW_KINDLE, ph = s * TAU * 0.85;
          faceT(8); snap = 9; if (a.s > 0.3 && !a.done.said) { a.done.said = true; hud?.words(['Compline'], 1, ['name']); }
          W.hips = [0, 0.02, 0]; W.hipTurn = [0, -14, 0]; W.chest = [-6, -22, -4]; W.neck = [0, 10, 0]; W.head = [8, 16, 0];
          W.armR = { at: [-0.56 + 0.16 * Math.cos(ph), 1.0 + 0.3 * Math.sin(ph), 0.2 + 0.16 * Math.sin(ph)], bend: [-1, -0.4, -0.4] }; W.armL = { at: [0.34, 0.98, 0.04], bend: [1, -0.3, -0.6] };
          handAsk.R = { kind: 'palm', dir: [0, 1, 0.2] };
          rib.mode = 'swirl'; rib.anchor.copy(palmR);
          for (let i = Math.floor(dt * 60 + Math.random()); i > 0; i--) booms.tongue(palmR.x + rnd(0.12), palmR.y + 0.05, palmR.z + rnd(0.12), 0.14 + 0.2 * Math.random(), 0.32, 0, 1.6, 0, Math.random() < 0.4 ? PALETTE.pale : PALETTE.warm, 1);
          fx.spawn({ kind: 6, x: palmR.x, y: palmR.y + 0.1, z: palmR.z, life: 0.07, size: [1.2, 1.8], colour: [1, 0.6, 0.22], alpha: 0.5 });
          behind(0.12 * s);
          if (a.s >= BOW_KINDLE) { a.stage = 'gather'; a.s = 0; body.ghost(); say('snap', { p: me.pos.clone() }); }
        } else if (a.stage === 'gather') {
          // (her hands brought together before her, the left over the right, and all of it drawn in between them: a ball of it)
          const s = clamp(a.s / BOW_GATHER, 0, 1), e = ease(s);
          faceT(10); snap = 12;
          W.hips = [0, 0.02, 0]; W.hipTurn = [0, 0, 0]; W.chest = [8, 0, 0]; W.neck = [6, 0, 0]; W.head = [14, 0, 0];
          W.armL = { at: [0.07, 1.4, 0.5], bend: [1, -0.2, -0.3] }; W.armR = { at: [-0.07, 1.0, 0.45], bend: [-1, -0.6, -0.2] };
          handAsk.L = { kind: 'palm', dir: [0, -1, 0.15] }; handAsk.R = { kind: 'palm', dir: [0, 1, 0.15] };
          rib.ball.copy(palmL).lerp(palmR, 0.5); rib.mode = 'gather'; rib.g = e; rib.anchor.lerp(rib.ball, Math.min(1, dt * 12));
          const B = rib.ball, big = 0.25 + 0.75 * e;
          for (let i = Math.floor(dt * (50 + 110 * e) + Math.random()); i > 0; i--) { const a2 = Math.random() * TAU, u2 = Math.random() * 2 - 1, q2 = Math.sqrt(1 - u2 * u2), rr = 0.16 * big; booms.tongue(B.x + Math.cos(a2) * q2 * rr, B.y + u2 * rr - 0.08, B.z + Math.sin(a2) * q2 * rr, 0.1 + 0.16 * big * Math.random(), 0.24, -Math.sin(a2) * 2.5, 0.4, Math.cos(a2) * 2.5, Math.random() < 0.5 ? PALETTE.pale : PALETTE.warm, 1); }
          fx.spawn({ kind: 6, x: B.x, y: B.y, z: B.z, life: 0.07, size: [1.0 + 2.2 * big, 1.6 + 2.6 * big], colour: [1, 0.66, 0.28], alpha: 0.4 + 0.4 * e });
          for (let i = Math.floor(dt * (30 + 90 * e) + Math.random()); i > 0; i--) { const a2 = Math.random() * TAU, u2 = Math.random() * 2 - 1, q2 = Math.sqrt(1 - u2 * u2), rr = 1.5 + 3 * Math.random(), life = 0.28 + 0.2 * Math.random(); fx.spawn({ kind: 1, x: B.x + Math.cos(a2) * q2 * rr, y: B.y + u2 * rr, z: B.z + Math.sin(a2) * q2 * rr, vx: -Math.cos(a2) * q2 * rr / life, vy: -u2 * rr / life, vz: -Math.sin(a2) * q2 * rr / life, life, size: [0.06, 0.02], colour: [1.9, 0.9, 0.3] }); }
          behind(0.12 + 0.1 * s); shake = Math.max(shake, 0.05 * e);
          if (a.s >= BOW_GATHER) { a.stage = 'draw'; a.s = 0; bow.on = true; bow.aim.copy(T); rib.mode = 'back'; rib.k = 0; rib.grow = 0; instant(rib.ball, 0.07, 0.8); glare = Math.max(glare, 0.1); body.ghost(); say('bang', { p: rib.ball.clone() }); boom(rib.ball.clone(), 1.3, { power: 0, pal: PALETTE.pale, scorch: false, quiet: true }); }
        } else if (a.stage === 'draw') {
          const DRAW = mine ? BOW_DRAW : BOW_DRAW_OTHER, k = clamp((a.s - BOW_RISE) / DRAW, 0, 1), left = BOW_RISE + DRAW - a.s;
          // (where it is aimed: where they stand; and, at the last, where they stood)
          if (!mine || left > BOW_SET) { bow.aim.copy(T).addScaledVector(walker.vel, 0.1); bow.aim.y = mine ? ground(bow.aim.x, bow.aim.z) + 0.1 : targetMid(tmp3).y; }
          else if (!a.set) { a.set = true; glare = Math.max(glare, 0.12); say('mark', { p: bow.aim.clone() }); mark(bow.aim.clone(), BOW_SET + 0.1, PYRE_NEAR, 0); body.ghost(); }
          bow.draw = ease(Math.min(1, k * 1.5)); bow.grow = k; rib.mode = 'back'; rib.grow = k;
          yaw += wrap(Math.atan2(bow.aim.x - me.pos.x, bow.aim.z - me.pos.z) - yaw) * Math.min(1, dt * 10);
          // (side on to them: her left arm out along the way it is aimed, her right hand brought back past her cheek)
          fwdOf(yaw, fwd); leftOf(yaw, side);
          const q = tmp3.copy(bow.aim).sub(mid(tmp2)).normalize(), lx = q.x * side.x + q.z * side.z, lz = q.x * fwd.x + q.z * fwd.z, pull = lerp(0.3, 0.98, bow.draw);
          snap = 12; W.hips = [0, 0.02, 0]; W.hipTurn = [0, 42, 0]; W.chest = [-2 - 6 * k, 30, 0]; W.neck = [0, -28, 0]; W.head = [4 - 30 * q.y, -42, 0];
          W.armL = { at: [0.13 + 0.8 * lx, 1.42 + 0.8 * q.y, 0.8 * lz], bend: [1, -0.3, -0.2] };
          W.armR = { at: [-0.07 + (0.8 - pull) * lx, 1.44 + (0.8 - pull) * q.y, (0.8 - pull) * lz], bend: [-1, 0.25, -0.6] };
          a.tuck = 0.5 * k; shake = Math.max(shake, 0.04 + 0.14 * k * k);
          // (fire behind the bow, flaring back from the hand that has it: more of it the further it is drawn)
          for (let i = Math.floor(dt * (26 + 180 * k) + Math.random()); i > 0; i--) {
            const b = 0.15 + (0.5 + 1.5 * k) * Math.random(), sp = 0.2 + 0.55 * b, px = palmL.x - q.x * b + side.x * rnd(sp), py = palmL.y - q.y * b + rnd(sp), pz = palmL.z - q.z * b + side.z * rnd(sp);
            booms.tongue(px, py - 0.12, pz, 0.14 + (0.25 + 0.75 * k) * Math.random() * 0.8, 0.28 + 0.22 * Math.random(), -q.x * (3 + 8 * k), 1.2 + 2 * k, -q.z * (3 + 8 * k), Math.random() < 0.3 ? PALETTE.pale : Math.random() < 0.4 ? PALETTE.cinder : PALETTE.warm, 0.9);
          }
          behind(0.22 + 0.78 * k);
          // (the instant held, in fire: again and again, each sooner after the last, and longer)
          // (its way: back from the bow toward her, for the force as she draws is backward; not out along her aim)
          held2.next -= dt;
          if (held2.next <= 0 && left > 0.12) { const long = lerp(0.04, 0.085, k); held2.next = long + lerp(0.62, 0.09, k * k); instant(bHead, long, lerp(0.8, 1, k), bHead.clone().sub(bow.aim).normalize(), 0.35, held2.next + 0.7); }
          if (left <= 0) {
            // (loosed)
            a.stage = 'after'; a.s = 0; bow.on = false; rib.mode = 'off';
            shaft.on = true; shaft.t = 0; shaft.home = !mine; shaft.p.copy(palmR); shaft.d.copy(bow.aim).sub(palmR).normalize(); shaft.left = Math.max(0, bow.aim.distanceTo(palmR) - shaft.len);
            vel.addScaledVector(shaft.d, -8); vel.y = Math.max(vel.y, 2); glare = Math.max(glare, 0.2); shake = Math.max(shake, 0.6); body.ghost(); instant(palmL, 0.1, 1, shaft.d.clone(), 0.25, 2.2);
            boom(palmL.clone(), 1.8, { power: 0, pal: PALETTE.pale, scorch: false }); say('throw', { p: me.pos.clone() }); say('dive', { p: me.pos.clone() });
            if (fire) fire.scorch(me.pos.x, me.pos.z, 3);
          }
        } else {
          // (her right hand on back, open, where the string left it; her left still out; and she comes down)
          snap = 26; W.hipTurn = [0, 46, 0]; W.chest = [-8, 34, 0]; W.neck = [0, -28, 0]; W.head = [0, -44, 0];
          W.armL = { at: [0.16, 1.4, 0.78], bend: [1, -0.3, -0.2] }; W.armR = { at: [-0.5, 1.5, -0.42], bend: [-1, 0.3, -0.5] };
          if (a.s > 0.4 && !a.done.hush) { a.done.hush = true; hud?.quiet(); }
          if (a.s > 0.55) { hover = 0; act = null; }
        }
        return;
      }
      case 'aerial': {
        // To them, low; her bident brought up through them from under as she goes over backward, head over heels,
        // up off the ground: and they are up there with her, and do not come down. Two times, or as many as five:
        // over backward again to another side of them, and her bident through them from there, across, or down, or up.
        // Then before them, level, and it is put through them again and again, each sooner after the last than the
        // one before, until there is no telling one from the next; drawn right back, a breath; and the long one,
        // all of her behind it, that sends them down at the ground. And she turns over once more, and is down.
        // The eye is taken for all of it, from the moment they are hers: back from the two of them and to one
        // side, far enough to have both, going slowly round; and given back as she comes down.
        armWant = 1; twoHand = true;
        const Tm = targetMid(tmp2);
        // (they are hers up there: where she has put them, and kept there)
        const keep = () => { walker.feet.lerp(a.vTo, Math.min(1, dt * 11)); walker.vel.set(0, 0, 0); walker.grounded = false; walker.flying = false; };
        const lost = () => !player.held || player.felled;
        // (the eye, while they are hers up there)
        if (a.has && player === you) {
          const c = mid(a.eyeC), mx = (c.x + Tm.x) / 2, my = (c.y + Tm.y) / 2, mz = (c.z + Tm.z) / 2, far = 8.6 + 0.4 * Math.hypot(c.x - Tm.x, c.z - Tm.z);
          a.cam += dt * 0.22;
          a.eyeW.set(mx + Math.cos(a.cam) * far, my + 2.3, mz + Math.sin(a.cam) * far); a.eyeW.y = Math.max(a.eyeW.y, ground(a.eyeW.x, a.eyeW.z) + 1.6);
          view.eye.lerp(a.eyeW, Math.min(1, dt * 4.5)); view.target.lerp(a.eyeC.set(mx, my + 0.9, mz), Math.min(1, dt * 8));
          cineFov += (-4 - cineFov) * Math.min(1, dt * 2);
        }
        if (!a.stage) {
          // (to them over the ground, as she rushes)
          a.s = (a.s ?? 0) + dt; faceT(16); snap = 20; trail(dt, 0.07);
          if (!a.done.go) { a.done.go = true; body.ghost(); ashOff(6); say('dive', { p: me.pos.clone() }); }
          if (grounded && d > 3.2) { const l = Math.max(d, 0.01), sp = 21; vel.x += (toT.x / l * sp - vel.x) * Math.min(1, dt * 12); vel.z += (toT.z / l * sp - vel.z) * Math.min(1, dt * 12); }
          W.hips = [0, -0.14, 0.1]; W.chest = [26, 10, 0]; W.head = [-14, -6, 0]; W.armR = { at: [-0.3, 0.92, -0.12], bend: [-0.6, -0.3, -1] }; spearW = [-0.35, -0.45, -0.8];
          if (d < 3.4 || a.s > 0.8) { a.stage = 'wind'; a.s = 0; vel.multiplyScalar(0.3); }
        } else if (a.stage === 'wind') {
          // (low, turned from them, her bident down and back)
          a.s += dt; faceT(16); snap = 18; spearSnap = 20;
          W.hips = [0, -0.24, -0.04]; W.hipTurn = [0, 26, 0]; W.chest = [22, 26, 0]; W.head = [-10, -20, 0]; W.armR = { at: [-0.34, 0.84, -0.3], bend: [-1, -0.4, -0.4] }; spearW = [0.1, -0.55, 0.8];
          if (Math.random() < 0.8) booms.tongue(spearTip.x + rnd(0.05), spearTip.y - 0.15, spearTip.z + rnd(0.05), 0.14 + 0.12 * Math.random(), 0.3, 0, 0, 0, PALETTE.pale, 1);
          if (a.s > 0.2) {
            a.stage = 'rise'; a.s = 0; a.from = me.pos.clone(); a.way = fwdOf(yaw, V()); a.has = false; a.vTo = V();
            grounded = false; hover = 1; hoverY = me.pos.y; vel.set(0, 0, 0); ring(me.pos, 0.4, 3, 0.35); ashOff(8); body.ghost(); say('dive', { p: me.pos.clone() });
          }
        } else if (a.stage === 'rise') {
          // (up through them, and over backward)
          a.s += dt; a.tuck = 1; snap = 30; spearSnap = 40; trail(dt, 0.05);
          const k2 = Math.min(1, a.s / 0.44), along = 1.3 * smooth(k2, 0, 0.3) - 2.5 * smooth(k2, 0.35, 1), el = lerp(-0.6, 2.2, smooth(k2, 0.08, 0.42));
          me.pos.set(a.from.x + a.way.x * along, a.from.y + 4.4 * (1 - (1 - k2) * (1 - k2)), a.from.z + a.way.z * along); hoverY = me.pos.y; vel.set(0, 0, 0);
          flip(TAU * smooth(k2, 0.22, 1));
          W.hips = [0, 0, 0]; W.chest = [lerp(20, -24, smooth(k2, 0.1, 0.5)), 0, 0]; W.head = [-12, 0, 0];
          W.armR = { at: [-0.14, lerp(0.9, 1.7, smooth(k2, 0.08, 0.42)), lerp(0.55, 0.2, smooth(k2, 0.2, 0.5))], bend: [-1, -0.5, 0] }; spearW = [0, Math.sin(el), Math.cos(el)];
          if (k2 > 0.1 && k2 < 0.5 && Math.random() < 0.9) booms.tongue(spearTip.x, spearTip.y - 0.2, spearTip.z, 0.2 + 0.2 * Math.random(), 0.32, 0, 0, 0, Math.random() < 0.4 ? PALETTE.cinder : PALETTE.warm, 0.9);
          if (k2 > 0.26 && !a.done.up) {
            a.done.up = true;
            const q = V().copy(Tm).sub(mid(V())), h = Math.hypot(q.x, q.z);
            if (h < 4.6 && Math.abs(q.y) < 2.8 && (h < 1 || (q.x * a.way.x + q.z * a.way.z) / h > 0) && !player.felled && player.hold(me)) {
              a.has = true; grabLock = true;
              // (the eye goes out from where it is: the same side of them it was on)
              if (player === you) { viewWant = 1; a.eyeW = V(); a.eyeC = V(); view.eye.copy(camera.position); view.target.copy(Tm); a.cam = Math.atan2(camera.position.z - Tm.z, camera.position.x - Tm.x); } else viewWant = 0;
              const F = walker.feet; a.vTo.set(F.x + a.way.x * 0.8, Math.max(ground(F.x, F.z) + 4.4, a.from.y + 3.8), F.z + a.way.z * 0.8);
              player.burn?.(6 * (player.most / 100), me); booms.burst(Tm.clone(), 1.3, PALETTE.warm, 0.2); shake = Math.max(shake, 0.6); say('bang', { p: Tm.clone() });
              for (let j = 0; j < 6; j++) booms.tongue(Tm.x + rnd(0.3), Tm.y - 0.6 + j * 0.5, Tm.z + rnd(0.3), 0.3 + 0.25 * Math.random(), 0.4, 0, 9, 0, j % 2 ? PALETTE.warm : PALETTE.cinder, 0.9);
            }
          }
          if (a.has) { if (lost()) { a.has = false; } else keep(); }
          if (k2 >= 1) {
            if (a.has) { a.stage = 'cut'; a.s = 0; a.i = 0; a.n = (life / lifeMax < 0.5 ? 3 : 2) + Math.floor(Math.random() * (life / lifeMax < 0.5 ? 3 : 4)); a.ph = 'in'; a.set = false; a.turn = Math.random() < 0.5 ? 1 : -1; a.base = Math.atan2(me.pos.x - a.vTo.x, me.pos.z - a.vTo.z); }
            else { a.stage = 'off'; a.s = 0; }
          }
        } else if (a.stage === 'cut') {
          a.s += dt; a.tuck = 1;
          if (lost()) { if (player.held) player.release(me); a.stage = 'off'; a.s = 0; return; }
          keep();
          const vc = tmp3.copy(a.vTo).setY(a.vTo.y + 1.0), kind = a.i % 3, sd = a.i % 2 ? -1 : 1;
          if (a.ph === 'in') {
            // (over backward, to another side of them: her bident drawn back for it as she comes round)
            if (!a.set) { a.set = true; a.p0 = me.pos.clone(); a.base += a.turn * (1.8 + Math.random() * 0.7); a.p1 = V(vc.x + Math.sin(a.base) * 2.7, a.vTo.y + [0.7, 1.5, -0.7, 0.3, 1.1][a.i % 5], vc.z + Math.cos(a.base) * 2.7); a.p1.y = Math.max(a.p1.y, ground(a.p1.x, a.p1.z) + 1.5); }
            const IN = Math.max(0.15, 0.22 - 0.02 * a.i), k2 = Math.min(1, a.s / IN), e = ease(k2);
            me.pos.lerpVectors(a.p0, a.p1, e); me.pos.y += Math.sin(Math.PI * k2) * 1.0; hoverY = me.pos.y; vel.set(0, 0, 0);
            yaw = Math.atan2(vc.x - me.pos.x, vc.z - me.pos.z); flip(TAU * e); snap = 26; spearSnap = 24; trail(dt, 0.05);
            if (kind === 0) { W.chest = [8, 34 * sd, 0]; W.hipTurn = [0, 26 * sd, 0]; W.armR = { at: [-0.14 - 0.36 * sd, 1.24, 0.24], bend: [-0.4, -1, -0.2] }; spearW = [-Math.sin(1.9) * sd, 0.14, Math.cos(1.9)]; }
            else if (kind === 1) { W.chest = [-22, 0, 0]; W.head = [-8, 0, 0]; W.armR = { at: [-0.12, 1.72, 0.04], bend: [-1, -0.5, 0] }; spearW = [0, Math.sin(2.05), Math.cos(2.05)]; }
            else { W.chest = [22, 20, 0]; W.head = [-10, -14, 0]; W.armR = { at: [-0.3, 0.86, -0.2], bend: [-1, -0.4, -0.4] }; spearW = [0.08, -0.6, 0.8]; }
            if (k2 >= 1) { a.ph = 'hit'; a.s = 0; body.ghost(); say('snap', { p: me.pos.clone() }); }
          } else {
            // (and through them: across, or down, or up)
            const k2 = Math.min(1, a.s / 0.12), e = ease(k2); snap = 42; spearSnap = 44; hoverY = me.pos.y; vel.set(0, 0, 0);
            yaw = Math.atan2(vc.x - me.pos.x, vc.z - me.pos.z);
            if (kind === 0) { const th = lerp(-1.9, 1.9, e) * sd; W.hipTurn = [0, lerp(-30, 30, e) * sd, 0]; W.chest = [10, lerp(-38, 38, e) * sd, 0]; W.armR = { at: [-0.14 + 0.38 * Math.sin(th), 1.2, 0.3 + 0.22 * Math.cos(th)], bend: [-0.4, -1, -0.2] }; spearW = [Math.sin(th), 0.05, Math.cos(th)]; }
            else if (kind === 1) { const el = lerp(2.05, -0.4, e); W.chest = [lerp(-22, 32, e), 0, 0]; W.head = [lerp(-8, 14, e), 0, 0]; W.armR = { at: [-0.12, lerp(1.72, 0.98, e), lerp(0.04, 0.62, e)], bend: [-1, -0.5, 0] }; spearW = [0, Math.sin(el), Math.cos(el)]; }
            else { const el = lerp(-0.6, 1.9, e); W.chest = [lerp(22, -20, e), 0, 0]; W.head = [-10, 0, 0]; W.armR = { at: [-0.14, lerp(0.9, 1.68, e), lerp(0.55, 0.2, e)], bend: [-1, -0.5, 0] }; spearW = [0, Math.sin(el), Math.cos(el)]; }
            if (Math.random() < 0.9) booms.tongue(spearTip.x, spearTip.y - 0.2, spearTip.z, 0.18 + 0.18 * Math.random(), 0.3, 0, 0, 0, Math.random() < 0.4 ? PALETTE.cinder : PALETTE.warm, 0.9);
            if (k2 > 0.45 && !a.done['c' + a.i]) {
              a.done['c' + a.i] = true;
              player.burn?.(3 * (player.most / 100), me); booms.burst(Tm.clone(), 1.0, a.i % 2 ? PALETTE.cinder : PALETTE.warm, 0.2); shake = Math.max(shake, 0.35); say('bang', { p: Tm.clone() });
              // (they are driven a little on by it, the way it went, and up)
              const ax = vc.x - me.pos.x, az = vc.z - me.pos.z, al = Math.hypot(ax, az) || 1;
              a.vTo.x += (ax / al) * 0.9; a.vTo.z += (az / al) * 0.9; a.vTo.y = Math.min(a.vTo.y + (kind === 1 ? -0.5 : 0.9), ground(a.vTo.x, a.vTo.z) + 11); a.vTo.y = Math.max(a.vTo.y, ground(a.vTo.x, a.vTo.z) + 3.4);
              for (let j = 0; j < 5; j++) fx.spawn({ kind: 1, x: Tm.x, y: Tm.y, z: Tm.z, vx: (ax / al) * (8 + 8 * Math.random()) + rnd(4), vy: 2 + Math.random() * 6, vz: (az / al) * (8 + 8 * Math.random()) + rnd(4), life: 0.3 + 0.3 * Math.random(), size: [0.07, 0.03], colour: [1.9, 0.9, 0.3], grav: -9, drag: 1 });
            }
            if (a.s > 0.15) { a.i++; a.s = 0; a.set = false; if (a.i >= a.n) { a.stage = 'flurry'; a.gap = 0.22; a.next = 0.16; a.k = 0; a.since = 9; a.fw = V(vc.x - me.pos.x, 0, vc.z - me.pos.z).normalize(); } else a.ph = 'in'; }
          }
        } else if (a.stage === 'flurry' || a.stage === 'draw') {
          a.s += dt; a.tuck = 1;
          if (lost()) { if (player.held) player.release(me); a.stage = 'off'; a.s = 0; return; }
          keep();
          // (before them, level, her bident's length from them)
          const sx = a.vTo.x - a.fw.x * 2.7, sz = a.vTo.z - a.fw.z * 2.7, sy = a.vTo.y + 1.0 - 1.05 * S, g = Math.min(1, dt * 12);
          me.pos.x += (sx - me.pos.x) * g; me.pos.z += (sz - me.pos.z) * g; me.pos.y += (sy - me.pos.y) * g; hoverY = me.pos.y; vel.set(0, 0, 0);
          yaw += wrap(Math.atan2(a.fw.x, a.fw.z) - yaw) * Math.min(1, dt * 16);
          if (a.stage === 'flurry') {
            // (put through them, and again, and again: each sooner after the last)
            a.next -= dt; a.since += dt;
            if (a.next <= 0) {
              a.k++; a.since = 0; a.next = a.gap; a.gap = Math.max(0.045, a.gap * 0.86); a.hgt = [0, 0.16, -0.12, 0.2, -0.06, 0.1][a.k % 6];
              const quick = clamp((0.22 - a.gap) / 0.17, 0, 1);
              player.burn?.(0.6 * (player.most / 100), me); booms.burst(Tm.clone(), 0.5 + 0.3 * quick, a.k % 2 ? PALETTE.warm : PALETTE.pale, 0.15); shake = Math.max(shake, 0.1 + 0.2 * quick);
              if (a.gap > 0.08 || a.k % 2 === 0) say('snap', { p: me.pos.clone() });
              if (a.k % 3 === 0) body.ghost();
              fwdOf(yaw, fwd);
              for (let j = 1; j <= 4; j++) { const pt = bodyAt(-0.1, 1.1 + a.hgt, 0.9 + j * 0.85, V()); booms.tongue(pt.x, pt.y - 0.25, pt.z, 0.13 + 0.13 * Math.random() + 0.08 * quick, 0.24, fwd.x * 7, 0, fwd.z * 7, j % 2 ? PALETTE.warm : PALETTE.cinder, 0.9); }
              // (sparks out of the back of them, and they are borne back a little by each)
              for (let j = 0; j < 2 + Math.round(3 * quick); j++) fx.spawn({ kind: 1, x: Tm.x, y: Tm.y + rnd(0.4), z: Tm.z, vx: fwd.x * (10 + 12 * Math.random()) + rnd(3), vy: rnd(4), vz: fwd.z * (10 + 12 * Math.random()) + rnd(3), life: 0.2 + 0.25 * Math.random(), size: [0.07, 0.03], colour: [1.9, 0.95, 0.35], drag: 1.5 });
              a.vTo.x += a.fw.x * 0.14; a.vTo.z += a.fw.z * 0.14;
              if (a.k >= FLURRY_N) { a.stage = 'draw'; a.s = 0; }
            }
            const out = Math.sin(Math.min(1, (a.since / Math.max(a.gap, 0.06)) * 1.4) * Math.PI), hgt = a.hgt ?? 0;
            snap = 46; spearSnap = 46;
            W.hips = [0, -0.06, 0.06 * out]; W.hipTurn = [0, 16 - 28 * out, 0]; W.chest = [12, 16 - 30 * out, 0]; W.head = [-4, -10 + 10 * out, 0];
            W.armR = { at: [-0.14, 1.12 + hgt * out, lerp(-0.12, 0.72, out)], bend: [-1, -0.5, -0.2 * (1 - out)] }; spearW = [0.05 * (a.k % 2 ? 1 : -1), hgt, 1];
          } else {
            // (drawn right back, turned side on to them, its points alight: a breath)
            snap = 13; spearSnap = 15;
            W.hips = [0, -0.1, -0.1]; W.hipTurn = [0, 30, 0]; W.chest = [18, 28, 0]; W.head = [-8, -22, 0]; W.armR = { at: [-0.34, 1.0, -0.34], bend: [-1, -0.4, -0.3] }; spearW = [0.06, 0.03, 1];
            if (Math.random() < 0.95) booms.tongue(spearTip.x + rnd(0.06), spearTip.y - 0.15, spearTip.z + rnd(0.06), 0.18 + 0.16 * Math.random(), 0.3, 0, 0, 0, PALETTE.pale, 1);
            if (a.s > 0.34) { a.stage = 'last'; a.s = 0; a.p0 = me.pos.clone(); body.ghost(); say('dive', { p: me.pos.clone() }); }
          }
        } else if (a.stage === 'last') {
          // (the long one: all of her behind it, through where they are; and they go down at the ground)
          a.s += dt; a.tuck = 1; snap = 44; spearSnap = 44; trail(dt, 0.04);
          const k2 = Math.min(1, a.s / 0.11);
          me.pos.set(a.p0.x + a.fw.x * 4.6 * k2, a.p0.y, a.p0.z + a.fw.z * 4.6 * k2); hoverY = me.pos.y; vel.set(0, 0, 0);
          W.hips = [0, -0.06, 0.16]; W.hipTurn = [0, -18, 0]; W.chest = [20, -20, 0]; W.head = [-12, 0, 0]; W.armR = { at: [-0.1, 1.15, 0.72], bend: [-1, -0.5, 0] }; spearW = [0.03, -0.04, 1];
          if (!a.done.last && k2 > 0.4) {
            a.done.last = true;
            if (player.held) {
              player.release(me); walker.vel.set(a.fw.x * 22, -36, a.fw.z * 22); walker.grounded = false;
              player.burn?.(8 * (player.most / 100));
            }
            boom(Tm.clone(), 2.3, { power: 0.5, pal: PALETTE.pale, dark: 0.2 }); shake = Math.max(shake, 0.7); white = Math.max(white, 0.1); say('slam', { p: Tm.clone() });
            fwdOf(yaw, fwd); for (let j = 1; j <= 7; j++) { const pt = bodyAt(-0.1, 1.1, 0.6 + j * 0.8, V()); booms.tongue(pt.x, pt.y - 0.3, pt.z, 0.32 + 0.28 * Math.random(), 0.45, fwd.x * 7, 0, fwd.z * 7, j % 2 ? PALETTE.warm : PALETTE.cinder, 0.9); }
          } else if (!a.done.last) keep();
          if (a.s > 0.3) { a.stage = 'off'; a.s = 0; }
        } else {
          // (once more over backward, and down to the ground)
          if (!a.off) {
            a.off = true; a.s = 0; grabLock = false; a.has = false; viewWant = 0; cineFov = 0; a.p0 = me.pos.clone(); fwdOf(yaw, fwd);
            let far = 3.2; while (far > 0.4 && !standable(me.pos.x - fwd.x * far, me.pos.z - fwd.z * far)) far -= 1;
            a.p1 = V(me.pos.x - fwd.x * far, 0, me.pos.z - fwd.z * far); a.p1.y = ground(a.p1.x, a.p1.z); a.len = clamp(0.28 + (a.p0.y - a.p1.y) * 0.035, 0.3, 0.6);
          }
          a.s += dt; a.tuck = 1; snap = 16;
          const k2 = Math.min(1, a.s / a.len);
          me.pos.lerpVectors(a.p0, a.p1, k2); me.pos.y = lerp(a.p0.y, a.p1.y, k2 * k2) + 0.9 * Math.sin(Math.PI * Math.min(1, k2 * 1.6)) * (1 - k2); hoverY = me.pos.y; vel.set(0, 0, 0);
          flip(TAU * ease(Math.min(1, k2 * 1.15)));
          W.chest = [14, 0, 0]; W.armR = { at: [-0.3, 1.0, 0.1], bend: [-1, -0.4, -0.3] }; spearW = [-0.4, 0.5, 0.6]; W.armL = { at: [0.45, 1.15, 0], bend: [1, -0.3, -0.5] };
          if (k2 >= 1) { hover = 0; grounded = true; me.pos.copy(a.p1); leanOn = false; ring(me.pos, 0.4, 3, 0.4); ashOff(8, 0.5); say('land', { p: me.pos.clone(), big: 0.4 }); act = null; begin('land', { dur: 0.3 }); }
        }
        if (act === a && a.t > 10) { if (player.held) player.release(me); grabLock = false; viewWant = 0; cineFov = 0; hover = 0; act = null; }
        return;
      }
      case 'flurry': {
        // Her bident put through where they are, again and again, quick, a step on with each, high and low; then
        // drawn right back, its points alight, a breath; and the long one, all of her behind it.
        armWant = 0.8; twoHand = true;
        const N = life / lifeMax < 0.5 ? 6 : 5, each = 0.15, tF = N * each, tGo = tF + 0.4;
        if (a.t < tF) {
          const i = Math.floor(a.t / each), v = (a.t - i * each) / each, out = Math.sin(Math.min(1, v * 1.5) * Math.PI), hgt = [0, 0.14, -0.1, 0.18, -0.05, 0.1][i];
          faceT(9); snap = 46; spearSnap = 46;
          W.hips = [0, -0.1, 0.06 * out]; W.hipTurn = [0, 16 - 28 * out, 0]; W.chest = [12, 16 - 30 * out, 0]; W.head = [-4, -10 + 10 * out, 0];
          W.armR = { at: [-0.14, 1.12 + hgt * out, lerp(-0.12, 0.72, out)], bend: [-1, -0.5, -0.2 * (1 - out)] }; spearW = [0.05 * (i % 2 ? 1 : -1), hgt, 1];
          if (!a.done['s' + i]) { a.done['s' + i] = true; if (grounded) vel.addScaledVector(fwdOf(yaw, fwd), d > 2.4 ? 7.5 : 2.5); say('snap', { p: me.pos.clone() }); }
          if (v > 0.3 && !a.done['h' + i]) {
            a.done['h' + i] = true; stab(3.9, 3.5, 0, 0, true);
            for (let j = 1; j <= 3; j++) { const pt = bodyAt(-0.1, 1.1 + hgt, 0.8 + j * 0.8, V()); booms.tongue(pt.x, pt.y - 0.25, pt.z, 0.14 + 0.12 * Math.random(), 0.26, fwd.x * 5, 0, fwd.z * 5, j % 2 ? PALETTE.warm : PALETTE.cinder, 0.9); }
          }
        } else if (a.t < tGo) {
          // (drawn right back, low, turned side on to them)
          faceT(14); snap = 13; spearSnap = 15; armWant = 1;
          W.hips = [0, -0.16, -0.1]; W.hipTurn = [0, 30, 0]; W.chest = [18, 28, 0]; W.head = [-8, -22, 0]; W.armR = { at: [-0.34, 1.0, -0.34], bend: [-1, -0.4, -0.3] }; spearW = [0.06, 0.03, 1];
          if (Math.random() < 0.9) booms.tongue(spearTip.x + rnd(0.05), spearTip.y - 0.15, spearTip.z + rnd(0.05), 0.15 + 0.13 * Math.random(), 0.3, 0, 0, 0, PALETTE.pale, 1);
        } else {
          snap = 44; spearSnap = 44; armWant = 1; trail(dt, 0.05);
          W.hips = [0, -0.1, 0.16]; W.hipTurn = [0, -18, 0]; W.chest = [20, -20, 0]; W.head = [-12, 0, 0]; W.armR = { at: [-0.1, 1.15, 0.72], bend: [-1, -0.5, 0] }; spearW = [0.03, 0.01, 1];
          if (!a.done.go) { a.done.go = true; vel.addScaledVector(fwdOf(yaw, fwd), 26); body.ghost(); say('dive', { p: me.pos.clone() }); }
          if (a.t > tGo + 0.09 && !a.done.hit) {
            a.done.hit = true; stab(5.2, 26, 22, 6);
            for (let j = 1; j <= 6; j++) { const pt = bodyAt(-0.1, 1.1, 0.6 + j * 0.7, V()); booms.tongue(pt.x, pt.y - 0.3, pt.z, 0.3 + 0.25 * Math.random(), 0.4, fwd.x * 6, 0, fwd.z * 6, j % 2 ? PALETTE.warm : PALETTE.cinder, 0.9); }
            const g = bodyAt(-0.1, 0, 4, V()); burnAt(g.x, g.z, 1, 1.4);
          }
          if (a.t > tGo + 0.5) act = null;
        }
        return;
      }
      case 'barrage': {
        // (cleaves one on another, quicker and quicker, as the staff's other button gives them: her bident drawn across and back, a seam from each)
        faceT(10); armWant = 1; spearArm = true; snap = 26; spearSnap = 30;
        if (!a.go) { a.go = true; a.gap = 0.32; a.next = 0.22; a.n = 0; a.for = dom.fury && dom.live ? 3.2 : 2.5; }
        a.gap = Math.max(0.09, a.gap - (0.32 - 0.09) * dt * 1.1);
        a.next -= dt;
        const sw = a.n % 2 ? 1 : -1;
        W.hips = [0, -0.05, 0]; W.hipTurn = [0, 16 * sw, 0]; W.chest = [8, 26 * sw, 0]; W.head = [2, -14 * sw, 0];
        W.armR = { at: [sw > 0 ? 0.2 : -0.6, 1.22 + 0.14 * Math.sin(a.t * 11), 0.34], bend: [-0.4, -1, -0.2] }; W.armL = { at: [0.28, 1.02, -0.12], bend: [1, -0.3, -0.5] };
        if (a.next <= 0 && a.t < a.for) { a.next = a.gap; a.n++; castCleave(rnd(1.5), true); if (a.n % 3 === 0) body.ghost(); }
        if (a.t > a.for + 0.35) act = null;
        return;
      }
      case 'thrust': {
        // (her bident drawn back, level; then she is behind it, and it is through where they were, fire along its length)
        faceT(u < 0.42 ? 14 : 3); armWant = 0.6; twoHand = true; spearSnap = 30;
        if (u < 0.42) { W.hips = [0, -0.08, -0.06]; W.hipTurn = [0, 24, 0]; W.chest = [10, 22, 0]; W.armR = { at: [-0.3, 1.12, -0.25], bend: [-1, -0.4, -0.3] }; spearW = [0.05, 0.02, 1]; if (d > 2.6) runToward(T, 1.3, dt); }
        else { snap = 40; W.hips = [0, -0.1, 0.16]; W.hipTurn = [0, -18, 0]; W.chest = [16, -20, 0]; W.armR = { at: [-0.1, 1.15, 0.7], bend: [-1, -0.5, 0] }; spearW = [0.04, 0, 1]; }
        if (once('go', 0.42)) { vel.addScaledVector(fwdOf(yaw, fwd), 13); body.ghost(); say('dive', { p: me.pos.clone() }); }
        if (once('hit', 0.52)) {
          if (met()) return;
          fwdOf(yaw, fwd);
          const q = tmp2.copy(targetMid(tmp3)).sub(mid(tmp)), along = q.x * fwd.x + q.z * fwd.z, off = Math.hypot(q.x - fwd.x * along, q.z - fwd.z * along);
          for (let i = 1; i <= 5; i++) { const pt = bodyAt(-0.1, 1.1, 0.6 + i * 0.62, V()); booms.tongue(pt.x, pt.y - 0.3, pt.z, 0.3 + 0.25 * Math.random(), 0.4, fwd.x * 6, 0, fwd.z * 6, i % 2 ? PALETTE.warm : PALETTE.cinder, 0.9); }
          if (along > -0.4 && along < 4.4 && off < 1.15 && Math.abs(q.y) < 1.8) { entities.harm({ kind: 'blow', at: targetMid(V()), r: 1.2, amount: 24, push: 20, lift: 5, phenomenon: phen(), from: me }); booms.burst(targetMid(V()), 1.1, PALETTE.warm, 0.2); shake = Math.max(shake, 0.6); }
          const g = bodyAt(-0.1, 0, 3.4, V()); burnAt(g.x, g.z, 1, 1.4);
        }
        break;
      }
      case 'sweep': {
        // (her bident brought all round her, level, its points alight: fire all round at its length)
        faceT(u < 0.3 ? 12 : 0); armWant = 0.6; spearSnap = 40; snap = 30;
        const turn = smooth(u, 0.3, 0.75), th = turn * TAU * 1.05 - 0.6;
        W.hips = [0, -0.08, 0]; W.hipTurn = [0, -40 + 80 * turn, 0]; W.chest = [8, -30 + 60 * turn, 0];
        W.armR = { at: [-0.42 * Math.cos(th) - 0.12, 1.15, 0.42 * Math.sin(th) + 0.1], bend: [-0.5, -1, -0.2] };
        spearW = [-Math.cos(th), 0.03, Math.sin(th)];
        if (u > 0.3 && u < 0.78) { a.puff = (a.puff ?? 0) - dt; if (a.puff <= 0) { a.puff = 0.028; booms.tongue(spearTip.x, spearTip.y - 0.35, spearTip.z, 0.35 + 0.3 * Math.random(), 0.4, 0, 0, 0, Math.random() < 0.4 ? PALETTE.cinder : PALETTE.warm, 0.9); } }
        if (once('ghost', 0.4)) body.ghost();
        if (once('hit', 0.55)) {
          // (Mahoraga's legs are in the way of it, whatever his height: it goes through them)
          if (d < 4.3 && (player !== you || Math.abs(targetMid(tmp3).y - mid(tmp2).y) < 1.7)) { if (!cutAcross(22, true)) entities.harm({ kind: 'blow', at: targetMid(V()), r: 1.2, amount: 22, push: 17, lift: 7, phenomenon: phen(), from: me }); shake = Math.max(shake, 0.5); }
          for (let i = 0; i < 10; i += 2) { const ang = (i / 10) * TAU; burnAt(me.pos.x + Math.sin(ang) * 3.4, me.pos.z + Math.cos(ang) * 3.4, 0.8, 1.2); }
          say('slam', { p: me.pos.clone() });
        }
        break;
      }
      case 'impale': {
        // They are taken on her bident: drawn back, its points alight; she is thrown at them behind it; if it finds
        // them they are lifted off the ground on it and held up there, burning; then thrown off it, up; and she is with
        // them in the air, out of ash on one side of them and the other, the bident through them each time; and at the
        // last from over them, and down, and the ground goes up where they land.
        const Tm = targetMid(tmp2);
        twoHand = true;
        if (!a.stage) {
          faceT(14); armWant = 1; spearSnap = 20; snap = 14;
          W.hips = [0, -0.14, -0.08]; W.hipTurn = [0, 26, 0]; W.chest = [16, 22, 0]; W.head = [-6, -18, 0]; W.armR = { at: [-0.32, 1.02, -0.3], bend: [-1, -0.4, -0.3] }; spearW = [0.06, 0.04, 1];
          if (Math.random() < 0.8) booms.tongue(spearTip.x + rnd(0.05), spearTip.y - 0.15, spearTip.z + rnd(0.05), 0.14 + 0.12 * Math.random(), 0.3, 0, 0, 0, PALETTE.pale, 1);
          if (a.t > 0.45) { a.stage = 'lunge'; a.s = 0; body.ghost(); say('dive', { p: me.pos.clone() }); }
        } else if (a.stage === 'lunge') {
          a.s += dt; snap = 40; spearSnap = 40; armWant = 1; trail(dt, 0.05);
          vel.copy(Tm).sub(mid(tmp3)).setY(0).normalize().multiplyScalar(27); yaw = Math.atan2(vel.x, vel.z);
          W.hips = [0, -0.1, 0.14]; W.chest = [20, -16, 0]; W.head = [-14, 0, 0]; W.armR = { at: [-0.1, 1.15, 0.72], bend: [-1, -0.5, 0] }; spearW = [0.03, 0.02, 1];
          if (mid(tmp3).distanceTo(Tm) < 2.7 && Math.abs(Tm.y - mid(tmp3).y) < 2) {
            if (player.hold(me)) {
              a.stage = 'hold'; a.s = 0; vel.set(0, 0, 0); grabLock = true; viewWant = player === you ? 1 : 0; shake = Math.max(shake, 0.9); white = Math.max(white, 0.2);
              entities.harm({ kind: 'blow', at: Tm.clone(), r: 1.2, amount: 12, phenomenon: phen(), from: me }); booms.burst(Tm.clone(), 1.0, PALETTE.warm, 0.2); say('bang', { p: Tm.clone() });
              a.side = Math.random() < 0.5 ? 1 : -1; a.camYaw = yaw; leftOf(yaw, side);
              a.camSide = (camera.position.x - player.pos.x) * side.x + (camera.position.z - player.pos.z) * side.z >= 0 ? 1 : -1;
            } else { a.stage = 'after'; a.s = 0; }
          } else if (a.s > 0.38) { a.stage = 'after'; a.s = 0; vel.multiplyScalar(0.2); }
        } else if (a.stage === 'hold') {
          // (they are on its points: she takes their weight, a step back; lifts them off the ground on it, slowly, and holds them up there, burning)
          a.s += dt; vel.set(0, 0, 0); snap = 11; spearSnap = 10; armWant = 1;
          const k2 = ease(a.s / 0.42), el = lerp(0.05, 1.0, k2) + 0.04 * Math.sin(a.s * 9) * k2;
          W.hips = [0, -0.1 + 0.06 * k2, -0.08 * (1 - k2)]; W.hipTurn = [0, -8 * k2, 0]; W.chest = [8 - 18 * k2, -6 * k2, 0]; W.neck = [-6 * k2, 0, 0]; W.head = [-14 * k2, 0, 0];
          W.armR = { at: [-0.14, lerp(1.12, 1.5, k2), lerp(0.62, 0.42, k2)], bend: [-1, -0.5, 0] }; spearW = [0, Math.sin(el), Math.cos(el)];
          walker.feet.lerp(tmp3.copy(spearTip).setY(spearTip.y - 1.0), a.s < 0.22 ? Math.min(1, dt * 16) : 1); walker.vel.set(0, 0, 0); walker.grounded = false; walker.flying = false;
          if (Math.random() < 0.7) booms.tongue(spearTip.x + rnd(0.3), spearTip.y - 0.6, spearTip.z + rnd(0.3), 0.22 + 0.25 * Math.random(), 0.4, 0, 0, 0, PALETTE.cinder, 0.9);
          if (Math.random() < dt * 5) player.burn?.(1 * (player.most / 100), me);
          if (!player.held) { a.stage = 'after'; a.s = 0; }
          else if (a.s > 0.58) { a.stage = 'toss'; a.s = 0; say('throw', { p: Tm.clone() }); }
        } else if (a.stage === 'toss') {
          // (and off it, up: her bident swung on over her head, and they go from its points into the air; she follows it through)
          a.s += dt; snap = 24; spearSnap = 26; armWant = 1;
          const k2 = ease(a.s / 0.18), el = lerp(1.0, 2.25, k2);
          W.hips = [0, 0.03 * k2, 0.05 * k2]; W.chest = [-10 - 14 * k2, -6, 0]; W.head = [-14 - 12 * k2, 0, 0];
          W.armR = { at: [-0.14, lerp(1.5, 1.72, k2), lerp(0.42, 0.1, k2)], bend: [-1, -0.5, 0] }; spearW = [0, Math.sin(el), Math.cos(el)];
          if (player.held) {
            walker.feet.copy(spearTip); walker.feet.y -= 1.0; walker.vel.set(0, 0, 0); walker.grounded = false;
            if (el > 1.5) {
              player.release(me); fwdOf(yaw, fwd); walker.vel.set(fwd.x * 1.5, 22, fwd.z * 1.5); walker.grounded = false;
              player.burn?.(5 * (player.most / 100)); booms.burst(Tm.clone(), 1.3, PALETTE.warm, 0.2); shake = Math.max(shake, 0.7);
            }
          }
          if (a.s > 0.24) { a.stage = 'combo'; a.s = 0; a.n = 0; a.ph = 'in'; a.flung = false; vanishFx(); }
        } else if (a.stage === 'combo') {
          // She is with them up there, and they do not come down. Each time: gone to ash; out of ash under them, or to
          // one side (a side, then the other); her bident drawn back, and she is thrown at them behind it, and they
          // are on its points again; borne on it through the air, up and across, fire after them; and thrown off it,
          // hard: to one side, far across the sky, where she is before them and meets them on it coming; back the
          // other way; up; to the side again. At the last she is over them: taken on it from above, and borne down on
          // it into the ground.
          a.s += dt; armWant = 1; a.tuck = 1; twoHand = true; grounded = false; hover = 1; vel.set(0, 0, 0); hoverY = me.pos.y;
          const last = a.n >= 4, borne = a.ph === 'carry' || (a.ph === 'fling' && !a.flung);
          // (they are on its points: where it is, and where it will be a moment on)
          const pin = (v) => {
            tmp3.copy(spearTip).addScaledVector(a.dir, v * dt); tmp3.y = Math.max(tmp3.y - 1.0, ground(tmp3.x, tmp3.z));
            walker.feet.lerp(tmp3, a.ph === 'carry' && a.s < 0.09 ? Math.min(1, dt * 26) : 1); walker.vel.set(0, 0, 0); walker.grounded = false; walker.flying = false;
            if (Math.random() < 0.3) booms.tongue(spearTip.x + rnd(0.15), spearTip.y - 0.3, spearTip.z + rnd(0.15), 0.1 + 0.12 * Math.random(), 0.26, -a.dir.x * 3, 0, -a.dir.z * 3, Math.random() < 0.5 ? PALETTE.cinder : PALETTE.warm, 0.9);
          };
          // (when they are not: kept up there, slowed)
          if (!borne) { walker.vel.x *= Math.exp(-dt * 4.5); walker.vel.z *= Math.exp(-dt * 4.5); walker.vel.y += (0.3 - walker.vel.y) * Math.min(1, dt * 8); walker.grounded = false;
            // (thrown, they go burning)
            if (Math.hypot(walker.vel.x, walker.vel.y, walker.vel.z) > 7 && Math.random() < 0.25) booms.tongue(Tm.x + rnd(0.2), Tm.y - 0.4 + rnd(0.2), Tm.z + rnd(0.2), 0.09 + 0.1 * Math.random(), 0.25, 0, 0, 0, Math.random() < 0.4 ? PALETTE.cinder : PALETTE.warm, 0.9); }
          if (player.felled) { if (player.held) player.release(me); a.stage = 'after'; a.s = 0; hover = 0; }
          else if (a.ph === 'in') {
            veilWant = 1;
            // (thrown to the side, they are let go a way before she is there)
            if (a.s > [0.05, 0.12, 0.12, 0.06, 0.13][a.n]) {
              a.side = -a.side;
              const F = fwdOf(a.camYaw, fwd), sd = a.side, hx = [0.85, 1, 0.85, 1, 0.25][a.n], fl = [[0.97, 0.24], [0.96, 0.28], [0.25, 0.97], [0.99, 0.12], [0, -1]][a.n];
              a.dir = V(F.x * sd * hx, [0.5, 0.06, 0.5, 0.04, -0.97][a.n], F.z * sd * hx).normalize();
              // (how hard they go from it, and how much it climbs as it bears them)
              a.fv = [36, 36, 22, 40, 0][a.n]; a.rise = [0.45, 0.08, 0.55, 0.08, 0][a.n];
              a.fling = V(F.x * sd * fl[0], fl[1], F.z * sd * fl[0]).normalize();
              me.pos.copy(Tm).addScaledVector(a.dir, -5.6); me.pos.y -= 1.0 * S;
              me.pos.y = Math.max(me.pos.y, ground(me.pos.x, me.pos.z) + 0.4); hoverY = me.pos.y;
              yaw = Math.atan2(F.x * sd, F.z * sd); body.settle(); sweep.reset();
              for (const f of feet) { f.at.copy(me.pos).setY(me.pos.y + 0.2 * S); f.want.copy(f.at); }
              ashOff(8, 0.5); for (let i = 0; i < 7; i++) { const a2 = Math.random() * TAU; booms.tongue(me.pos.x + Math.cos(a2) * 0.4, me.pos.y + 0.3 + Math.random(), me.pos.z + Math.sin(a2) * 0.4, 0.2 + 0.2 * Math.random(), 0.3, Math.cos(a2) * 4, 0, Math.sin(a2) * 4, PALETTE.cinder, 0.9); }
              say('land', { p: me.pos.clone(), big: 0.2 });
              a.ph = 'wind'; a.s = 0;
            }
          } else if (a.ph === 'wind' || a.ph === 'thrust') {
            // (drawn back, its points alight; and thrown at them behind it: it finds them)
            veilWant = 0;
            const hm = mid(tmp3); a.dir.copy(Tm).sub(hm); const dist = a.dir.length(); a.dir.normalize();
            if (a.ph === 'wind') {
              snap = 30; spearSnap = 34; aim(a.dir, 0); me.pos.addScaledVector(a.dir, -4 * dt);
              if (Math.random() < 0.8) booms.tongue(spearTip.x + rnd(0.05), spearTip.y - 0.15, spearTip.z + rnd(0.05), 0.14 + 0.12 * Math.random(), 0.3, 0, 0, 0, PALETTE.pale, 1);
              if (a.s > (last ? 0.13 : 0.075)) { a.ph = 'thrust'; a.s = 0; body.ghost(); say('dive', { p: me.pos.clone() }); }
            } else {
              snap = 50; spearSnap = 50; aim(a.dir, 1); trail(dt, 0.05); me.pos.addScaledVector(a.dir, Math.min(70 * dt, Math.max(0, dist - 2.2)));
              if (dist < 2.55 || a.s > 0.2) {
                // (Mahoraga stood for whoever plays, and her spear's hold closed on him: this pass of it carries no one, and
                // she goes on to the next; it carried them off unheld, pinned to it all the same)
                if (!player.hold(me) && player === you && you.stood) { a.n++; a.ph = 'in'; a.s = 0; vanishFx(); }
                else { a.ph = 'carry'; a.s = 0; a.flung = false; }
                if (a.ph === 'carry') player.burn?.((last ? 5 : 2.5) * (player.most / 100), me);
                if (a.ph === 'carry') booms.burst(Tm.clone(), last ? 1.5 : 1.1, last ? PALETTE.pale : PALETTE.warm, 0.15); shake = Math.max(shake, last ? 0.9 : 0.6); white = Math.max(white, last ? 0.15 : 0.06); say('bang', { p: Tm.clone() });
              }
            }
            hoverY = me.pos.y;
          } else if (a.ph === 'carry') {
            // (borne on it: up and across, slowing; at the last, down, and into the ground)
            veilWant = 0; snap = 40; spearSnap = 40; trail(dt, 0.09);
            const k2 = a.s / 0.2, v = last ? 52 : lerp(42, 16, ease(k2));
            if (!last) { a.dir.y += a.rise * 2.2 * dt; a.dir.normalize(); }
            aim(a.dir, 1); me.pos.addScaledVector(a.dir, v * dt); hoverY = me.pos.y; pin(v);
            if (Math.random() < dt * 20) player.burn?.(0.5 * (player.most / 100), me);
            if (last) {
              if (walker.feet.y <= ground(walker.feet.x, walker.feet.z) + 0.12 || a.s > 2.5) {
                player.release(me); a.flung = true;
                const f = walker.feet.clone(); f.y = ground(f.x, f.z) + 0.6;
                boom(f, 3.4, { hurt: 14, push: 10, lift: 6, power: 0.9, dark: 0.3 }); ring(f, 0.5, 6, 0.55); white = Math.max(white, 0.25);
                for (let i = 0; i < 8; i++) { const ang = (i / 8) * TAU; burnAt(f.x + Math.sin(ang) * 2.6, f.z + Math.cos(ang) * 2.6, 0.8, 1.6); }
                hover = 0; vel.set(0, -4, 0); a.stage = 'after'; a.s = 0;
              }
            } else if (k2 >= 1) { a.ph = 'fling'; a.s = 0; say('throw', { p: Tm.clone() }); }
          } else {
            // (and off it: her bident swung on the way they are to go, and they go from its points)
            veilWant = 0; snap = 36; spearSnap = 44;
            const k2 = ease(a.s / 0.11), d = tmp3.copy(a.dir).lerp(a.fling, k2).normalize();
            aim(d, 1 - 0.25 * k2); me.pos.addScaledVector(a.dir, 12 * (1 - k2) * dt); hoverY = me.pos.y;
            if (!a.flung) {
              pin(0);
              if (k2 > 0.6) {
                a.flung = true; player.release(me); walker.vel.copy(a.fling).multiplyScalar(a.fv); walker.grounded = false;
                player.burn?.(2 * (player.most / 100)); booms.burst(Tm.clone(), 1.0, PALETTE.warm, 0.2); shake = Math.max(shake, 0.5);
              }
            }
            if (a.s > 0.17) { a.n++; a.ph = 'in'; a.s = 0; vanishFx(); }
          }
        } else {
          // (done, or it did not find them: a moment before she is ready again)
          a.s += dt; armWant = 0; hover = 0;
          if (grabLock) { if (player.held) player.release(me); grabLock = false; viewWant = 0; cineFov = 0; }
          W.chest = [12, 0, 0]; W.hips = [0, -0.08, 0];
          if (a.s > 0.55) { act = null; idleFor = Math.max(idleFor, 1.1); coolOf.grab = Math.max(coolOf.grab ?? 0, 6); coolOf.impale = COOL.impale; }
        }
        // (the eye, while she has them: back and to one side, on the two of them)
        if (grabLock && act === a) {
          const c = tmp3.copy(player.pos).setY(player.pos.y + 0.8), sd = leftOf(a.camYaw, side), air = a.stage === 'combo', far = air ? 12 : 8.5;
          const wantEye = tmp.copy(c).addScaledVector(sd, far * a.camSide).add(V(0, 2.2, 0)); wantEye.y = Math.max(wantEye.y, ground(wantEye.x, wantEye.z) + 1.5);
          if (!a.eyeSet) { a.eyeSet = true; view.eye.copy(wantEye); view.target.copy(c); }
          view.eye.lerp(wantEye, Math.min(1, dt * (air ? 9 : 4))); view.target.lerp(c, Math.min(1, dt * (air ? 14 : 7))); cineFov += (-6 - cineFov) * Math.min(1, dt * 3);
        }
        if (act === a && a.t > 14) { hover = 0; act = null; }
        return;
      }
      case 'cleave': {
        // (her right arm drawn back across her, alight; then drawn across the air before her, and a seam of embers is written through them, and cut; brought low, a second, and a third)
        faceT(12); armWant = 1; spearArm = true; spearSnap = 30;
        const cuts = life / lifeMax < 0.35 ? 3 : life / lifeMax < 0.65 ? 2 : 1, each = 1 / cuts, i = Math.min(cuts - 1, Math.floor(u / each)), v = (u - i * each) / each, back = i % 2 === 1;
        if (v < 0.45) {
          snap = 14;
          W.hips = [0, -0.05, 0]; W.hipTurn = [0, back ? -22 : 22, 0]; W.chest = [6, back ? -30 : 30, 0]; W.head = [4, back ? 18 : -20, 0];
          W.armR = { at: back ? [-0.6, 1.3, 0.05] : [0.22, 1.25, 0.12], bend: [-0.4, -1, -0.3] }; W.armL = { at: [0.3, 1.0, -0.1], bend: [1, -0.3, -0.5] };
          if (Math.random() < 0.7) { const e = body.at('RHandEnd', tmp2); booms.tongue(e.x, e.y, e.z, 0.09 + 0.06 * Math.random(), 0.25, rnd(0.6), 1.5 + Math.random() * 1.5, rnd(0.6), PALETTE.warm, 0.8); }
        } else {
          snap = 38;
          W.hipTurn = [0, back ? 20 : -20, 0]; W.chest = [10, back ? 30 : -32, 0]; W.head = [2, back ? -12 : 14, 0];
          W.armR = { at: back ? [0.3, 1.15, 0.3] : [-0.62, 1.2, 0.3], bend: [-0.4, -1, -0.2] }; W.armL = { at: [0.25, 1.05, -0.2], bend: [1, -0.3, -0.5] };
        }
        if (v >= 0.45 && !a.done['c' + i]) { a.done['c' + i] = true; castCleave([0, 0.62, 1.35][i] * (Math.random() < 0.5 ? 1 : -1) + rnd(0.08)); }
        break;
      }
      case 'vigil': {
        // (she is lifted a little off the ground, her hands joined, her head bowed; and her Vigil of Cinders closes over the meadow)
        faceT(6); snap = 6; guard = 0.3;
        if (!a.up) { a.up = true; hover = 1; hoverY = ground(me.pos.x, me.pos.z) + 1.6; grounded = false; vel.set(0, 2, 0); ashOff(10, 0.6); hud?.words(['Vigil of Cinders'], 0, ['name']); }
        const k = smooth(u, 0.0, 0.3), open = smooth(u, 0.55, 0.8);
        spearW = [-0.05, 1, 0.05];
        W.hips = [0, 0, 0]; W.chest = [lerp(10, -8, open), 0, 0]; W.neck = [lerp(10, -4, open), 0, 0]; W.head = [lerp(18, -10, open), 0, 0];
        W.armL = { at: [lerp(0.035, 0.5, open), lerp(1.0, 1.24, k) + 0.1 * open, lerp(0.17, 0.12, open)], bend: [1, -0.8, -0.2] }; W.armR = { at: [lerp(-0.035, -0.5, open), lerp(1.0, 1.24, k) + 0.1 * open, lerp(0.17, 0.12, open)], bend: [-1, -0.8, -0.2] };
        a.tuck = 0;
        if (once('say', 0.12)) hud?.words(['Vigil of Cinders'], 1, ['name']);
        if (once('rise', 0.3)) { domStart(); body.gust(V(0, 7, 0)); for (let i = 0; i < 10; i++) { const ang = (i / 10) * TAU, p = V(me.pos.x + Math.sin(ang) * 3, ground(me.pos.x, me.pos.z) + 0.5, me.pos.z + Math.cos(ang) * 3); later(i * 0.03, () => boom(p, 1.6, { power: 0, dark: 0, scorch: false, quiet: i > 0, pal: PALETTE.cinder })); } }
        if (u > 0.85) { hover = 0; hud?.quiet(); }
        if (u >= 1) { hover = 0; lastAct = 'vigil'; }
        break;
      }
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
        if (a.done.go) trail(dt, 0.055);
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
          const n = 3 + Math.round(Math.random() * 2 + (1 - life / lifeMax) * 2), from = bodyAt(-0.15, 1.6, 0.4);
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
          const n = life / lifeMax < 0.5 ? 4 : 3, delay = a.dur * 0.62;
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
          trail(dt, 0.05);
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
        // Her Canticle of Ash. Up on a column of fire, and she stays up, her arms to the sky (her bident held up over
        // her, when she has it), her head thrown back; the day darkens; a great ring is marked on the ground under
        // her, fire standing at its edge. Then cleaves, traced down from her hands to the ground inside it: a few,
        // then more, then a storm of them, through whoever called her and all about them, each opening and burning
        // the ground where it cuts. At the last three great ones through them at once, crossed, and the ground goes
        // up under her.
        const ZONE = 27;
        if (!a.up) {
          a.up = true; a.C = V(me.pos.x, ground(me.pos.x, me.pos.z), me.pos.z); a.next = 1.1; a.n = 0;
          boom(tmp2.copy(me.pos).setY(me.pos.y + 0.2), 2.8, { power: 0.5 }); vel.set(0, 20, 0); grounded = false; hover = 0;
          ring(a.C, 1.5, ZONE, 1.0); body.gust(V(0, 9, 0)); hud?.words(['Canticle of Ash'], 0, ['name']);
        }
        if (once('said', 0.03)) hud?.words(['Canticle of Ash'], 1, ['name']);
        if (a.t > 0.5 && hover === 0 && a.t < a.dur - 0.7) { hover = 1; hoverY = Math.max(me.pos.y, a.C.y + 13); }
        faceT(4); armWant = 1; snap = 7; a.tuck = 0;
        const sway = Math.sin(a.t * 2.1), storm = smooth(a.t, 1.0, 3.4), live = a.t > 1.0 && a.t < a.dur - 1.6;
        W.hips = [0, 0, 0]; W.chest = [-16, 5 * sway, 0]; W.neck = [-8, 0, 0]; W.head = [-22, 0, -6 * sway];
        W.armL = { at: [0.5, 1.84, 0.1], bend: [1, -0.2, -0.5] }; W.armR = phase2 ? { at: [-0.3, 1.88, 0.12], bend: [-1, -0.2, -0.5] } : { at: [-0.5, 1.84, 0.1], bend: [-1, -0.2, -0.5] };
        spearW = [0.02, 1, 0.03]; spearSnap = 9; handAsk.L = { kind: 'palm', dir: [0, 1, 0.2] }; if (!phase2) handAsk.R = { kind: 'palm', dir: [0, 1, 0.2] };
        // (fire at the ring's edge; embers going up all round her; her hands alight)
        for (let i = Math.floor(dt * 70 + Math.random()); i > 0; i--) { const ang = Math.random() * TAU, x = a.C.x + Math.sin(ang) * ZONE, z = a.C.z + Math.cos(ang) * ZONE, g = ground(x, z); if (g > world.water - 0.5) booms.tongue(x, Math.max(g, world.water), z, 0.7 + 1.6 * Math.random() ** 1.6, 0.6 + 0.6 * Math.random(), rnd(1), 0, rnd(1), Math.random() < 0.35 ? PALETTE.cinder : PALETTE.warm, 0.7); }
        for (let i = Math.floor(dt * 50 + Math.random()); i > 0; i--) { const ang = Math.random() * TAU, rr = 1 + Math.random() * 5; fx.spawn({ kind: 1, x: me.pos.x + Math.cos(ang) * rr, y: me.pos.y - 2 + Math.random() * 4, z: me.pos.z + Math.sin(ang) * rr, vx: -Math.sin(ang) * 2, vy: 4 + Math.random() * 6, vz: Math.cos(ang) * 2, life: 0.8 + 0.8 * Math.random(), size: [0.06, 0.02], colour: [1.9, 0.8, 0.25], grav: 1.5, drag: 0.6 }); }
        if (Math.random() < 0.8) booms.tongue(palmL.x + rnd(0.04), palmL.y, palmL.z + rnd(0.04), 0.1 + 0.1 * Math.random(), 0.3, 0, 0.8, 0, PALETTE.pale, 1);
        a.next -= dt;
        if (live && a.next <= 0) {
          a.next = lerp(0.17, 0.042, storm) * (0.7 + 0.6 * Math.random()); a.n++;
          // (a third of them through whoever called her; the rest close about them, or anywhere in the ring)
          const r = Math.random(); let at2 = null;
          if (r > 0.3) {
            const near = r < 0.64, ang = Math.random() * TAU, rr = near ? 1.6 + Math.random() * 6.5 : Math.sqrt(Math.random()) * ZONE, cx = near ? T.x : a.C.x, cz = near ? T.z : a.C.z;
            at2 = V(cx + Math.sin(ang) * rr, 0, cz + Math.cos(ang) * rr); at2.y = ground(at2.x, at2.z) + 0.3 + Math.random() * 1.5;
          }
          castCleave(rnd(1.5), true, at2, true);
          if (a.n % 9 === 0) { shake = Math.max(shake, 0.45); say('snap', { p: me.pos.clone() }); }
        }
        if (once('great', (a.dur - 1.5) / a.dur)) { for (const rl of [0, 1.05, -1.05]) castCleave(rl, false, null, true); say('rage'); shake = Math.max(shake, 0.8); body.gust(V(0, 6, 0)); }
        if (once('ends', (a.dur - 0.72) / a.dur)) {
          boom(V(a.C.x, a.C.y + 0.6, a.C.z), 6.5, { hurt: 30, push: 20, lift: 10, power: 1.2, dark: 0.6 });
          if (world.digs && a.C.y > world.water + 0.3) world.dig(a.C.x, a.C.z, 5.5, 1.2);
          fire?.scorch(a.C.x, a.C.z, 10); ring(a.C, 1, ZONE * 1.15, 0.8); white = Math.max(white, 0.3); hud?.quiet();
        }
        if (a.t >= a.dur - 0.7) hover = 0;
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
          const n = 6 + Math.round(4 * (1 - life / lifeMax));
          for (let i = 0; i < n; i++) flickSpark(body.at(i % 2 ? 'LHandEnd' : 'RHandEnd', V()), SPARK_PAL[i % SPARK_PAL.length]);
          say('snap', { p: mid() }); say('throw', { p: mid() });
        }
        break;
      }
      case 'lance': {
        // (her right forearm takes fire; an explosion at her back, and she is fired at them, arm first)
        if (a.stage !== 'fly') faceT(10);
        if (!a.stage) {
          armWant = 1;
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
          snap = 30; armWant = 1; trail(dt, 0.05);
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
          a.after += dt; armWant = 0; snap = 10;
          W.chest = [10, 0, 0]; W.armR = { at: [-0.32, 1.0, 0.3], bend: [-1, -0.3, -0.5] };
          if (a.after > 0.6) act = null;
        }
        break;
      }
      case 'grab': {
        // In the air, they are hers: up to them on an explosion; hold of them, in one hand, at her arm's length; and
        // she turns where she hangs, three times round, slowly and then faster and faster, all of her leant over as
        // she turns, so that they go round her on a slant, and never the same slant twice; all the sky about them
        // going off in every colour, the eye far back to see it; and at the end of the third they are let go at the
        // ground, as fast as anything goes; and she after them on her explosions, and on them as they land.
        // They have weight, and it is felt: at first they hang from her hand, below it, and she is slow to get them
        // moving; as they come up to speed they are drawn out level and further from her, her arm at its length, and
        // she is drawn the other way by them, leant back against it, her legs and her other arm flung out behind
        // her; the two of them go round the place between them, not round her. Let go, she is thrown back by it.
        // With her bident it is not her hand that has them: they are on its points, at the end of it, both her hands
        // on its shaft, and go round her at all its length; and are let go off it.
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
              a.stage = 'hold'; a.hold = 0; a.psi0 = Math.atan2(T.x - me.pos.x, T.z - me.pos.z); a.turn = Math.random() < 0.5 ? 1 : -1; a.cam = Math.atan2(camera.position.z - me.pos.z, camera.position.x - me.pos.x); a.next = 0;
              // (the slant of it: over to one side or another, a little or nearly on end; and which hand has them: the one her bident is not in)
              { const b = Math.random() * TAU; a.tilt = new THREE.Quaternion().setFromAxisAngle(V(Math.cos(b), 0, Math.sin(b)), 0.3 + 0.95 * Math.random()); }
              a.spear = Boolean(phase2 && body.bident); a.dir = V(); a.at = V(); a.out = V(); a.laps = 0; a.plane = new THREE.Quaternion(); a.w = 0;
              a.C = me.pos.clone(); a.C.y = Math.max(me.pos.y, ground(me.pos.x, me.pos.z) + (a.spear ? 6.2 : 5)); hover = 1; hoverY = a.C.y; vel.set(0, 0, 0);
              grabLock = true; viewWant = player === you ? 1 : 0; shake = Math.max(shake, 0.6); say('bang', { p: T.clone() });
            } else { act = null; break; }
          }
          if (a.go > 0.9) { act = null; break; }
        } else if (a.stage === 'hold') {
          a.hold += dt;
          const k = clamp(a.hold / SPIN_FOR, 0, 1), turned = TAU * 3 * (0.2 * k + 0.8 * k ** 2.7), on = smooth(a.hold, 0, 0.45);
          // (how fast they go round, and how hard that draws them out from her, 0 to 1)
          a.w = TAU * 3 * (0.2 + 0.8 * 2.7 * k ** 1.7) / SPIN_FOR; const cf = clamp((a.w / 18) ** 2, 0, 1), back = 0.1 + 0.42 * cf;
          yaw = a.psi0 + a.turn * turned;
          // (the slant they go round on; and she, leant back from them on it)
          a.plane.identity().slerp(a.tilt, on);
          a.dir.set(Math.sin(yaw), 0, Math.cos(yaw)).applyQuaternion(a.plane);
          leanOn = true; leanQ.setFromAxisAngle(leftOf(yaw, leanAxis), -back).premultiply(a.plane);
          // (she is drawn out from the middle of it, the other way from them: the more the faster)
          const off = (a.spear ? 0.16 + 0.75 * cf : 0.1 + 0.55 * cf) * S, lag = Math.min(1, dt * 16);
          me.pos.x += (a.C.x - a.dir.x * off - me.pos.x) * lag; me.pos.z += (a.C.z - a.dir.z * off - me.pos.z) * lag; me.pos.y += (a.C.y - a.dir.y * off - me.pos.y) * lag; hoverY = me.pos.y; vel.set(0, 0, 0);
          // (they: hanging from her hand at first, below it; drawn out level, and further, as they go faster)
          const sag = (a.spear ? 0.9 : 1.5) * (1 - cf) ** 2 * on, R = a.spear ? (0.5 + body.bident.tip) * S + 0.3 : (1.28 + 0.5 * cf) * S, c = mid(tmp3);
          a.at.copy(a.dir).setY(a.dir.y - sag).normalize(); a.out.copy(a.at);
          // (their head to her hand, their feet away from her)
          if (player === you) { carry.on = true; carry.want.setFromUnitVectors(UP, carry.way.copy(a.at).negate()); }
          a.at.multiplyScalar(R).add(c); a.at.y = Math.max(a.at.y - 1.0, ground(a.at.x, a.at.z) + 0.1);
          walker.feet.lerp(a.at, a.hold < 0.3 ? Math.min(1, dt * 14) : 1);
          walker.vel.set(0, 0, 0); walker.grounded = false; walker.flying = false;
          // (one arm out to them, at its length; the other flung back and out; her head turned to them; her feet out behind her)
          if (a.spear) {
            // (both hands on its shaft, it out before her to them, the way they hang from it; her head down between her arms)
            twoHand = true; armWant = 1; spearSnap = 60; fwdOf(yaw, fwd); leftOf(yaw, side);
            spearW = [a.out.x * side.x + a.out.z * side.z, a.out.y, a.out.x * fwd.x + a.out.z * fwd.z];
            W.hips = [0, 0.04, 0]; W.hipTurn = [0, 14, 0]; W.chest = [-4 - 8 * cf, 16, 0]; W.neck = [6, -8, 0]; W.head = [12 + 12 * cf, -10, 0];
            W.armR = { at: [-0.12, 1.2 - 0.55 * back - 0.3 * sag, 0.46], bend: [-1, -0.5, 0] };
            if (Math.random() < 0.5 + 0.5 * cf) booms.tongue(lerp(c.x, T.x, 0.75) + rnd(0.1), lerp(c.y, T.y, 0.75), lerp(c.z, T.z, 0.75) + rnd(0.1), 0.12 + 0.12 * Math.random(), 0.26, 0, 0, 0, Math.random() < 0.4 ? PALETTE.cinder : PALETTE.warm, 0.9);
          } else {
            const hs = -1;
            W.hips = [0, 0.04, 0]; W.hipTurn = [0, -12 * hs, 0]; W.chest = [-6, -18 * hs, 4 * hs * cf]; W.neck = [6, 8 * hs, 0]; W.head = [10 + 14 * cf, 12 * hs, 0];
            W.armR = { at: [0.07 * hs, 1.32 - 0.62 * back - 0.42 * sag, 0.84 - 0.12 * sag], bend: [hs, -0.25, -0.2] }; W.armL = { at: [-(0.46 + 0.22 * cf) * hs, 1.1 + 0.22 * cf, -0.3 - 0.2 * cf], bend: [-hs, -0.3, -0.6] };
          }
          snap = 20; a.tuck = 1; a.trail = cf;
          // (the air torn by them as they go, and it is felt)
          if (cf > 0.12 && Math.random() < 0.5 + 0.5 * cf) { const sp = a.w * R * a.turn; fx.spawn({ kind: 5, x: T.x + rnd(0.4), y: T.y + rnd(0.5), z: T.z + rnd(0.4), vx: Math.cos(yaw) * sp * 0.5, vy: 0, vz: -Math.sin(yaw) * sp * 0.5, life: 0.16 + 0.12 * Math.random(), size: [0.02, 0.02], colour: [1, 0.9, 0.75], alpha: 0.5, rot: 30 + 40 * cf }); }
          shake = Math.max(shake, 0.16 * cf);
          // (each time round, the air goes by; and they go burning, the faster the more)
          if (Math.floor(turned / Math.PI) > a.laps) { a.laps = Math.floor(turned / Math.PI); if (a.laps % 2 === 0 || cf > 0.35) say(cf > 0.35 ? 'dive' : 'snap', { p: me.pos.clone() }); if (cf > 0.3) body.ghost(); }
          const pull = cf;
          if (Math.random() < 0.25 + 0.7 * pull) booms.tongue(T.x + rnd(0.2), T.y - 0.3 + rnd(0.3), T.z + rnd(0.2), 0.12 + 0.14 * Math.random(), 0.28, 0, 0, 0, Math.random() < 0.4 ? PALETTE.cinder : PALETTE.warm, 0.9);
          // (all about them going off, in every colour, quicker as they go faster)
          a.next -= dt;
          if (a.next <= 0) {
            a.next = lerp(0.14, 0.05, k);
            const th = Math.random() * TAU, ph = (Math.random() - 0.35) * 1.4, rr = 5 + Math.random() * 4;
            const p = V(a.C.x + Math.cos(th) * Math.cos(ph) * rr, a.C.y + Math.sin(ph) * rr + 1, a.C.z + Math.sin(th) * Math.cos(ph) * rr);
            { const toEye = tmp3.copy(view.eye).sub(a.C).setY(0).normalize(), off = V(p.x - a.C.x, 0, p.z - a.C.z), along = off.dot(toEye); if (along > 0) { p.x -= toEye.x * along * 2; p.z -= toEye.z * along * 2; } }
            boom(p, 1.6 + Math.random() * 1.6, { power: 0, quiet: Math.random() < 0.55, scorch: false, pal: [PALETTE.warm, PALETTE.cinder, PALETTE.pale][Math.floor(Math.random() * 3)], dark: 0.1 });
          }
          // (the eye far back, going round them the other way, to see all of it)
          a.cam -= dt * 0.3;
          const far = lerp(9, 12.5, k);
          view.eye.set(a.C.x + Math.cos(a.cam) * far, a.C.y + 2.6 + 1.6 * k, a.C.z + Math.sin(a.cam) * far);
          view.eye.y = Math.max(view.eye.y, ground(view.eye.x, view.eye.z) + 2);
          view.target.copy(a.C).setY(a.C.y + 0.6);
          // (the view drawn in on them at first, and let out as they go faster)
          cineFov += (-8 + 13 * cf - cineFov) * Math.min(1, dt * 2.5);
          if (!player.held) { grabLock = false; viewWant = 0; act = null; hover = 0; break; }
          if (k >= 1) {
            // (and let go, at the ground: straight down at it, a little the way they were going, as fast as anything goes)
            player.release(me);
            const way = V(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(a.turn).applyQuaternion(a.plane).setY(0);
            if (way.lengthSq() > 1e-4) way.normalize();
            walker.vel.set(way.x * 15, -SPIN_THROWN, way.z * 15); walker.grounded = false;
            entities.harm({ kind: 'blow', at: T.clone(), r: 1.5, amount: 14, phenomenon: phen(), from: me });
            // (a line of fire down the way they go)
            { const g = ground(T.x + way.x * 1.5, T.z + way.z * 1.5), n = Math.max(3, Math.round((T.y - g) / 0.7)); for (let i = 0; i <= n; i++) { const q = i / n; booms.tongue(T.x + way.x * 1.5 * q + rnd(0.15), lerp(T.y, g, q), T.z + way.z * 1.5 * q + rnd(0.15), 0.18 + 0.2 * Math.random(), 0.3 + 0.2 * q, 0, -6, 0, i % 2 ? PALETTE.warm : PALETTE.pale, 0.9); } }
            a.stage = 'thrown'; a.thrown = 0; hover = 0; a.tuck = 0; boom(T.clone(), 1.8, { power: 0, pal: PALETTE.warm });
            shake = Math.max(shake, 0.6); body.ghost(); say('throw', { p: T.clone() });
            // (and she, let go of the weight of them, is thrown back the other way)
            vel.set(-a.dir.x * 9 - way.x * 3, 4, -a.dir.z * 9 - way.z * 3); grounded = false;
          }
        } else if (a.stage === 'thrown') {
          a.thrown += dt; armWant = 1;
          // (they go down as they were let go, until they strike)
          if (player === you && !walker.grounded) carry.on = true;
          // (she comes upright again, her arm on through the way she sent them)
          // (and goes on round, what is left of the turn in her, slower and slower)
          a.w *= Math.exp(-dt * 5); yaw += a.turn * a.w * dt;
          if (a.thrown < 0.45) { const left = 1 - smooth(a.thrown, 0, 0.45); leanOn = true; a.plane.identity().slerp(a.tilt, left); leanQ.setFromAxisAngle(leftOf(yaw, leanAxis), -0.5 * left).premultiply(a.plane); a.trail = left; }
          view.target.lerp(walker.feet, Math.min(1, dt * 6));
          W.chest = [22, -10, 0]; W.head = [14, 0, 0];
          if (a.spear) { twoHand = true; spearSnap = 30; spearW = [0.1, -0.75, 0.65]; W.armR = { at: [-0.14, 0.95, 0.5], bend: [-1, -0.5, 0] }; } else { W.armR = { at: [-0.2, 0.8, 0.5], bend: [-1, 0, -0.3] }; W.armL = { at: [0.45, 1.2, -0.3], bend: [1, 0, -0.3] }; }
          if (walker.grounded || a.thrown > 1.6) {
            // (they hit the ground, and it goes up under them; and she is already coming, her arm afire)
            const f = walker.feet.clone();
            boom(f.setY(ground(f.x, f.z) + 0.6), 3.8, { hurt: 14, push: 10, lift: 7, power: 1.0, dark: 0.5 }); ring(f, 0.5, 6, 0.45);
            grabLock = false; viewWant = 0; cineFov = 0;
            act = null; coolOf.lance = 0; begin('lance', { dur: 9 }); act.t = 0.46;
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
    // (upright and still, her head a little bowed under the hood, her hands loose before her; breathing)
    const br = Math.sin(t * 1.3);
    leanOn = false;
    W.hips = [0.012, 0, 0]; W.hipTurn = [0, -4, 2]; W.spine = [0, 0, 0]; W.chest = [3 + 0.8 * br, 0, 1.5]; W.neck = [4, 0, 0]; W.head = [8, 5, -5];
    W.armL = { at: [0.21, 0.93 + 0.004 * br, 0.09], bend: [0.3, -0.2, -1] }; W.armR = { at: [-0.22, 0.93 + 0.004 * br, 0.07], bend: [-0.3, -0.2, -1] };
    feetAt = [[0.085, 0.04], [-0.075, -0.03]];
    // (going: she glides, upright, leaning only a little, her arms back and out from her, the veil after her)
    const sp = Math.hypot(vel.x, vel.z);
    if (grounded && sp > 0.6 && !act?.kneel) {
      const k = clamp(sp / RUN, 0, 1.4), s = Math.sin(gait * TAU);
      W.chest[0] += 9 * k; W.hips[1] -= 0.03 * k; W.head[0] -= 3 * k;
      W.armL.at = [0.3, 0.96 + 0.03 * k * s, 0.02 - 0.16 * k]; W.armR.at = [-0.3, 0.96 - 0.03 * k * s, 0.02 - 0.16 * k];
      W.armL.bend = [0.4, -0.6, -1]; W.armR.bend = [-0.4, -0.6, -1];
    }
    // (in the air: her arms out)
    if (!grounded && !act) { W.armL.at = [0.46, 1.14, 0.02]; W.armR.at = [-0.46, 1.14, 0.02]; }
    // (her bident: upright beside her, its foot off the ground; trailing behind her as she goes; unless she does something else with it)
    spearArm = false; twoHand = false; spearSnap = 9; handAsk.R = handAsk.L = null;
    if (phase2) {
      const k = clamp(sp / RUN, 0, 1);
      spearW = [-0.5, -0.56 + 0.12 * k, 0.66 - 0.35 * k];
      W.armR = { at: [-0.27, 0.94 + 0.004 * br, 0.1 - 0.05 * k], bend: [-0.6, -0.3, -1] };
      // (its points drag sparks off the ground as she goes)
      if (grounded && sp > 1.5 && spearShow > 0.9 && spearTip.y < ground(spearTip.x, spearTip.z) + 0.45 && Math.random() < 0.6) fx.spawn({ kind: 1, x: spearTip.x, y: spearTip.y, z: spearTip.z, vx: -vel.x * 0.2 + rnd(1.5), vy: 1 + Math.random() * 2, vz: -vel.z * 0.2 + rnd(1.5), life: 0.3 + 0.3 * Math.random(), size: [0.05, 0.02], colour: [1.9, 0.85, 0.3], grav: -8 });
    }
    void dt;
  }
  function feetFrame(dt) {
    fwdOf(yaw, fwd); leftOf(yaw, side);
    const sp = Math.hypot(vel.x, vel.z), along = sp > 0.05 ? tmp.set(vel.x / sp, 0, vel.z / sp) : fwd;
    if (grounded && sp > 0.6) gait += dt * clamp(sp / 1.9, 1.3, 4.2);
    for (const f of feet) {
      const base = tmp2.copy(me.pos).addScaledVector(side, f.k * 0.1 * S);
      if (act?.kneel) {
        // (one knee down, the other foot planted)
        const kn = act.kneel;
        base.addScaledVector(fwd, f.k > 0 ? 0.25 * S * kn : -0.32 * S * kn);
        f.want.copy(base).setY(ground(base.x, base.z) + ANKLE * S);
      } else if (act?.kickK && f.k < 0) {
        f.want.copy(bodyAt(-0.1, 0.62 + 0.4 * act.kickK, 0.15 + 0.55 * act.kickK));
      } else if (leanOn) {
        // (leant: her feet are under her as she is turned, not under where she is)
        const tr = act?.trail ?? 0;
        f.want.set(0, 0, 0).addScaledVector(side, f.k * (0.1 + 0.05 * tr) * S).addScaledVector(fwd, (0.16 - 0.5 * tr + (f.k > 0 ? 0.12 * tr : 0)) * S).setY((0.4 - 0.26 * tr - PIVOT) * S + (f.k > 0 ? 0.05 : 0)).applyQuaternion(leanQ).add(me.pos); f.want.y += PIVOT * S;
        f.at.copy(f.want);
      } else if (!grounded || act?.tuck) {
        // (in the air: hanging under her, the knees bent)
        f.want.copy(base).addScaledVector(fwd, (act?.tuck ? 0.15 : -0.05) * S).setY(me.pos.y + (act?.tuck ? 0.42 : 0.16) * S + (f.k > 0 ? 0.05 : 0));
      } else if (sp > 0.6) {
        // (short quick steps under the skirt: she seems to glide)
        const ph = (gait + (f.k > 0 ? 0 : 0.5)) % 1, stride = clamp(sp * 0.085, 0.12, 0.42) * S;
        base.addScaledVector(along, -Math.cos(ph * TAU) * stride);
        f.want.copy(base).setY(ground(base.x, base.z) + ANKLE * S + Math.max(0, Math.sin(ph * TAU)) * 0.1 * S);
      } else {
        const fa = feetAt[f.k > 0 ? 0 : 1]; base.copy(me.pos).addScaledVector(side, fa[0] * S).addScaledVector(fwd, fa[1] * S);
        f.want.copy(base).setY(ground(base.x, base.z) + ANKLE * S);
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
    armK += (armWant - armK) * Math.min(1, dt * (armWant > armK ? 7 : 5)); body.arm = armK;
    fissK += (fissWant - fissK) * Math.min(1, dt * 4); body.ember = fissK;
    veil += (veilWant - veil) * Math.min(1, dt * (veilWant > veil ? 7 : 9)); body.own.uGone.value = Math.max(gone, veil > 0.02 ? veil : 0);
    body.root.visible = true;
    // (both hands on it, when it is held so: her left a way down its shaft from her right)
    if (phase2 && twoHand) { for (let i = 0; i < 3; i++) P.armL.at[i] = P.armR.at[i] - spearP[i] * 0.42; P.armL.bend = [1, -0.6, -0.2]; }
    body.pose({
      dt, at, yaw, lean: leanOn ? leanQ : null, pivot: PIVOT * S, hips: P.hips, hipTurn: P.hipTurn, spine: P.spine, chest: P.chest, neck: P.neck, head: P.head,
      armL: { at: P.armL.at, bend: P.armL.bend, clav: W.armL.clav }, armR: { at: P.armR.at, bend: P.armR.bend, clav: W.armR.clav },
      legL: { at: feet[0].at, bend: [0, 0, 1] }, legR: { at: feet[1].at, bend: [0, 0, 1] },
      swing: clamp(Math.hypot(vel.x, vel.z) / RUN, 0, 1) * Math.sin(gait * TAU) * 0.5 + (grounded ? 0 : 0.3),
    });
    swingK = 0; void swingK;
    // ---- her hands, turned to what is asked of them; and where her palms are ----
    // (with vectors of its own: what called this may still be using the shared ones)
    fwdOf(yaw, dFwd); leftOf(yaw, dSide);
    for (const S2 of ['R', 'L']) {
      const h = handAsk[S2], out = S2 === 'R' ? palmR : palmL;
      if (h) body.hand(S2, h.kind, dDir.set(0, 0, 0).addScaledVector(dSide, h.dir[0]).addScaledVector(UP, h.dir[1]).addScaledVector(dFwd, h.dir[2]), out); else body.palmAt(S2, out);
    }
    // (without her bident, it is her burning hand that leaves it)
    if (!phase2) { const e = body.at('RHandEnd', dDir), sp2 = e.distanceTo(handWas) / Math.max(dt, 1e-3); handWas.copy(e); sweep.push(e, body.at('RFore', dMid), armK > 0.5 && veil < 0.5 && sp2 > 6 && sp2 < 120); }
    // ---- her bident: in her right hand, pointing as it is wanted to (or along her arm), eased there ----
    if (body.bident) {
      spearShow += ((phase2 && bow.k < 0.05 && act?.kind !== 'compline' ? 1 : 0) - spearShow) * Math.min(1, dt * (act?.kind === 'compline' ? 9 : 3.5));
      const bm = body.bident.mesh; bm.visible = spearShow > 0.02;
      if (bm.visible) {
        if (spearLoose && act?.kind !== 'skythrow') spearLoose = null;
        if (spearLoose) {
          // (thrown: out of her hand, where it has got to, the way it goes)
          spearDir.copy(spearLoose.d); bm.position.copy(spearLoose.p);
          spearP[0] = spearDir.dot(dSide); spearP[1] = spearDir.y; spearP[2] = spearDir.dot(dFwd);
        } else {
          const want = spearArm ? [P.armR.at[0] + 0.137, P.armR.at[1] - 1.355, P.armR.at[2] + 0.004] : spearW, wl = Math.hypot(want[0], want[1], want[2]) || 1;
          for (let i = 0; i < 3; i++) spearP[i] += (want[i] / wl - spearP[i]) * Math.min(1, dt * spearSnap);
          spearDir.set(0, 0, 0).addScaledVector(dSide, spearP[0]).addScaledVector(UP, spearP[1]).addScaledVector(dFwd, spearP[2]).normalize();
          // (in her palm, her hand closed round the way it lies; her left hand too, when both are on it)
          body.hand('R', 'grip', spearDir, bm.position); if (twoHand) body.hand('L', 'grip', spearDir, palmL);
        }
        bm.quaternion.setFromUnitVectors(UP, spearDir); bm.scale.setScalar(S * spearShow);
        spearTip.copy(bm.position).addScaledVector(spearDir, body.bident.tip * S * spearShow);
        // (its points alight: a tongue of fire off them now and again)
        // (the fire it leaves where it has been, when it is swung)
        const tipSp = spearTip.distanceTo(tipWas) / Math.max(dt, 1e-3); tipWas.copy(spearTip);
        sweep.push(spearTip, dMid.copy(bm.position).lerp(spearTip, 0.68), spearShow > 0.9 && veil < 0.5 && tipSp > 7 && tipSp < 120);
        if (Math.random() < dt * 14 && veil < 0.5) booms.tongue(spearTip.x + rnd(0.03), spearTip.y - 0.1, spearTip.z + rnd(0.03), 0.06 + 0.07 * Math.random(), 0.3 + 0.2 * Math.random(), 0, 0, 0, PALETTE.warm, 1);
      }
    }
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
  // ---- whoever plays, in her hand: how they lie (for their own figure, mage-figure.js: turned so about their middle).
  // Hung from her hand, their head to it; drawn out level as they go round her; and upright again a moment after. ----
  const carry = { lean: new THREE.Quaternion(), want: new THREE.Quaternion(), k: 0, on: false, way: V() };
  // ---- all of her leant, about her middle: head over heels, or over on her side (what she does asks for it each frame) ----
  const leanQ = new THREE.Quaternion(), leanAxis = V(), PIVOT = 1.0;
  let leanOn = false;
  /** Head over heels: backward by so much (radians), about her own left. */
  const flip = (back) => { leanOn = true; leanQ.setFromAxisAngle(leftOf(yaw, leanAxis), -back); };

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
  /** She is there, at the place, facing whoever called her. */
  function manifest() {
    me.pos.copy(spawn); yaw = Math.atan2(caster.x - spawn.x, caster.z - spawn.z); vel.set(0, 0, 0); grounded = true; hover = 0; act = null;
    life = LIFE; lifeMax = LIFE; phase2 = false; spearShow = 0; rage = 0; rageSeen = 0; burn = 0; gone = 0; hitK = 0; guard = 0; dom.seen = 0;
    hud?.two(false); hud?.name(HP_NAME); if (body.bident) body.bident.mesh.visible = false;
    for (const k in coolOf) delete coolOf[k];
    body.own.uGone.value = 0; body.own.uFuse.value = 0; veil = veilWant = 0; cine.snap = cine.lit = false; me.solid = true;
    for (const f of feet) { f.at.copy(me.pos).addScaledVector(leftOf(yaw, side), f.k * 0.1 * S).setY(me.pos.y + ANKLE * S); f.want.copy(f.at); }
    stance(0);
    for (const key of ['hips', 'hipTurn', 'spine', 'chest', 'neck', 'head']) P[key] = [...W[key]];
    P.armL = { at: [...W.armL.at], bend: [...W.armL.bend] }; P.armR = { at: [...W.armR.at], bend: [...W.armR.bend] }; PV = zero();
    armK = armWant = 0; fissK = fissWant = 0; body.arm = 0; body.ember = 0; sparks.length = 0; body.settle();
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
      boom(tmp2.copy(spawn).addScaledVector(toC, -2.6).setY(spawn.y + 0.6), 1.5, { power: 0, dark: 0.3, scorch: false });
      me.alive = false;
    }
    if (t < BEAT.pop) {
      // (from behind them, the embers running out ahead)
      view.eye.copy(caster).addScaledVector(toC, 3.5).add(V(0, 2.6, 0)).addScaledVector(sideC, 1.2);
      view.target.copy(caster).lerp(spawn, 0.75).setY(spawn.y + 0.5);
      return;
    }
    const s = t - BEAT.pop;
    // her: out of the ash, walking, her head bowed and her hands joined; she stops; her hands part, a flame on her palm;
    // she closes them on it; she is alight; her arms fall open, and her head comes up. Nothing of her moves all at once:
    // her breath goes on under it, her weight shifts, and each part of her follows the one before it, a little late.
    stance(dt);
    const br = Math.sin(t * 1.5), sway = Math.sin(t * 0.8 + 1);
    snap = 5; fissWant = t >= BEAT.boom ? 1 : 0;
    // (walking out of the ash: a few slow steps, from a little behind the place to it)
    const wk = ease((t - BEAT.pop) / (BEAT.walk - BEAT.pop)), walking = t < BEAT.walk;
    me.pos.copy(spawn).addScaledVector(toC, -2.6 * (1 - wk)); me.pos.y = ground(me.pos.x, me.pos.z);
    vel.copy(toC).multiplyScalar(walking ? 1.5 * Math.sin(Math.PI * clamp((t - BEAT.pop) / (BEAT.walk - BEAT.pop), 0, 1)) + 0.35 : 0);
    if (walking && Math.random() < 0.5) ashOff(1, 0.5);
    // (as she stands when nothing else is asked of her: bowed, her hands joined low before her)
    const joinY = 1.04 + 0.006 * br;
    W.hips = [0.012 * sway, walking ? -0.012 * Math.abs(Math.sin(gait * TAU)) : 0, 0]; W.hipTurn = [0, 0, 1.5 * sway];
    W.chest = [5 + 1.1 * br, 0, -1.2 * sway]; W.neck = [9, 0, 0]; W.head = [15 + 0.6 * br, 1.5 * sway, 0];
    W.armL = { at: [0.035, joinY, 0.17], bend: [1, -0.8, -0.2] }; W.armR = { at: [-0.035, joinY - 0.004, 0.18], bend: [-1, -0.8, -0.2] }; joined();
    if (!walking) feetAt = [[0.085, 0.04], [-0.075, -0.03]];
    if (t > BEAT.reach - 1.1 && t < BEAT.boom) {
      // (her hands rise, joined, and part: the right turned up, the left beside it, sheltering; her head lifts to look,
      // after her hands, not with them)
      const up = smooth(t, BEAT.reach - 1.1, BEAT.reach - 0.35), part = smooth(t, BEAT.reach - 0.5, BEAT.reach + 0.15), look = smooth(t, BEAT.reach - 0.6, BEAT.reach + 0.5);
      W.armR = { at: [lerp(-0.035, -0.13, part), lerp(joinY, 1.27, up) + 0.01 * br, lerp(0.18, 0.33, up)], bend: [-1, -0.7, -0.2] };
      W.armL = { at: [lerp(0.035, 0.07, part), lerp(joinY, 1.22, up) + 0.01 * br, lerp(0.17, 0.28, up)], bend: [1, -0.7, -0.2] };
      W.chest = [lerp(5, 2, up) + 1.1 * br, -3 * part, -1.2 * sway]; W.neck = [lerp(9, 5, look), 0, 0]; W.head = [lerp(15, 7, look), -7 * look, -3 * look];
      // (her right palm turned up as her hands part; her left turned toward it, sheltering it)
      handAsk.R = { kind: 'palm', dir: [lerp(1, 0.05, part), lerp(0.15, 1, part), 0.1 * part] }; handAsk.L = { kind: 'palm', dir: [-1, lerp(0.15, 0.5, part), 0] };
      if (t > BEAT.reach && t < BEAT.pull + 0.12) {
        // (the flame standing on her palm, small, growing a little as she looks at it)
        const p = tmp2.copy(palmR), g = smooth(t, BEAT.reach, BEAT.pull); p.y += 0.02;
        fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.09, size: [0.08 + 0.06 * g, 0.14 + 0.08 * g], colour: [1, 0.55, 0.2], alpha: 0.6 });
        if (Math.random() < 0.6) booms.tongue(p.x + rnd(0.008), p.y + 0.01, p.z + rnd(0.008), 0.022 + 0.022 * g, 0.3 + 0.15 * Math.random(), rnd(0.12), 0.25 + 0.25 * Math.random(), rnd(0.12), PALETTE.warm, 0.9);
        if (Math.random() < 0.3) fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: rnd(0.2), vy: 0.8 + Math.random(), vz: rnd(0.2), life: 0.4, size: [0.03, 0.012], colour: [1.9, 0.95, 0.3], grav: 1.5 });
      }
      if (t > BEAT.pull) {
        // (and her hands close on it, as in prayer: quickly, but as hands close, not as a thing is switched)
        const cl = smooth(t, BEAT.pull, BEAT.pull + 0.22);
        snap = lerp(5, 15, cl);
        W.armR = { at: [lerp(-0.13, -0.035, cl), lerp(1.27, 1.2, cl), lerp(0.33, 0.2, cl)], bend: [-1, -0.8, -0.2] }; W.armL = { at: [lerp(0.07, 0.035, cl), lerp(1.22, 1.2, cl), lerp(0.28, 0.2, cl)], bend: [1, -0.8, -0.2] };
        W.neck = [lerp(5, 9, cl), 0, 0]; W.head = [lerp(7, 13, cl), -7 * (1 - cl), 0];
        handAsk.R = { kind: 'palm', dir: [lerp(0.05, 1, cl), lerp(1, 0.15, cl), 0] }; handAsk.L = { kind: 'palm', dir: [-1, lerp(0.5, 0.15, cl), 0] };
      }
    }
    if (t >= BEAT.pull + 0.05 && !cine.snap && t < BEAT.boom) { cine.snap = true; say('pin', { p: body.at('Neck') }); hud?.words(['Kindle.'], 0, ['boom']); }
    if (t >= BEAT.pull + 0.25 && t < BEAT.boom) hud?.words(['Kindle.'], 1, ['boom']);
    if (t >= BEAT.boom && !cine.lit) {
      // (she is alight: fire goes up in a ring round her, her hem and her hair catch, her veil and her skirt are thrown up by it)
      cine.lit = true;
      for (let i = 0; i < 9; i++) { const ang = (i / 9) * TAU, p = V(me.pos.x + Math.sin(ang) * 2.1, me.pos.y + 0.5, me.pos.z + Math.cos(ang) * 2.1); later(i * 0.03, () => boom(p, 1.5, { power: 0, dark: 0, scorch: false, quiet: i > 0 })); }
      body.gust(V(0, 9, 0));
      white = Math.max(white, 0.45); shake = Math.max(shake, 0.9);
      say('bang', { p: mid() });
      hud?.quiet();
    }
    if (t >= BEAT.boom) {
      // (the heat of it takes her a little back; then her arms come down and open, the right after the left, and her
      // head comes up last, and a little to one side, to look at them)
      handAsk.R = handAsk.L = null;
      const o = t - BEAT.boom, rec = smooth(o, 0, 0.35) * (1 - smooth(o, 0.45, 1.1)), openL = smooth(o, 0.35, 1.3), openR = smooth(o, 0.55, 1.6), up = smooth(o, 0.8, 2.0);
      snap = 4.5;
      W.hips = [0.018 * up + 0.006 * sway, -0.01 * rec, -0.015 * rec]; W.hipTurn = [0, 3 * up, 2.5 * up + 1.2 * sway];
      W.chest = [lerp(5, -2, up) - 7 * rec + 1.1 * br, -3 * up, 3 * up]; W.neck = [lerp(9, 2, up) - 4 * rec, 0, 3 * up]; W.head = [lerp(13, 3, up) - 8 * rec + 0.5 * br, -6 * up, 7 * up];
      W.armL = { at: [lerp(0.035, 0.36, openL), lerp(1.2, 0.97, openL) + 0.012 * br, lerp(0.2, 0.11, openL)], bend: [lerp(1, 0.4, openL), lerp(-0.8, -0.2, openL), lerp(-0.2, -1, openL)] };
      W.armR = { at: [lerp(-0.035, -0.43, openR), lerp(1.2, 1.0, openR) + 0.012 * br, lerp(0.2, 0.13, openR)], bend: [lerp(-1, -0.4, openR), lerp(-0.8, -0.2, openR), lerp(-0.2, -1, openR)] };
      feetAt = [[0.1, 0.0], [-0.04, 0.05 * up + 0.01]];
      if (t > BEAT.pose + 0.6) { hud?.show(true); hud?.life(1); }
    }
    feetFrame(dt);
    dress(dt);
    // the eye: to her face and her hand, close, as the flame stands on it; back, as she takes fire; on her as she stands
    const tall = TALL * S, face = tmp2.copy(spawn).setY(spawn.y + tall * 0.82);
    const eyeAt = (back, across, up) => { view.eye.copy(spawn).addScaledVector(toC, back).addScaledVector(sideC, across); view.eye.y = Math.max(spawn.y, ground(view.eye.x, view.eye.z)) + up; };
    // (as she walks out: from before her and low, drawing back with her)
    if (t < BEAT.reach - 1.3) { const k = ease((t - BEAT.pop) / (BEAT.reach - 1.3 - BEAT.pop)); eyeAt(lerp(6.2, 4.6, k), lerp(1.6, 0.9, k), lerp(1.1, 1.5, k)); view.target.copy(me.pos).setY(me.pos.y + tall * 0.6); }
    const close = t >= BEAT.reach - 1.3 && t < BEAT.boom + 0.1; void s;
    cineFov += ((close ? -24 : 0) - cineFov) * Math.min(1, dt * (close ? 3 : 6));
    if (close) { eyeAt(1.7, -0.5, tall * 0.74); view.target.copy(face).setY(face.y - 0.16); view.target.addScaledVector(sideC, -0.14); }
    else if (t >= BEAT.boom && t < BEAT.pose) { eyeAt(4.8, -0.8, 1.7); view.target.copy(spawn).setY(spawn.y + tall * 0.72); }
    else { const k = smooth(t, BEAT.pose, BEAT.free); eyeAt(lerp(3.4, 3.8, k), 0.0, tall * 0.5); view.target.copy(spawn).setY(spawn.y + tall * 0.5); cineFov += (-18 - cineFov) * Math.min(1, dt * 3); }
    if (t >= BEAT.free) {
      phase = 'fight'; lockK = false; viewWant = 0; cineFov = 0; me.alive = true; entities.add(me); idleFor = 0.4;
      hud?.show(true); hud?.life(1);
      say('fight', { p: me.pos.clone() });
    }
  }
  /** Brought down: to her knees; she burns down; and she goes up, and is gone. */
  function fall() {
    if (phase !== 'fight') return;
    phase = 'fall'; t = 0; act = null; hover = 0; grabLock = false; viewWant = 0; cineFov = 0; armWant = 0; veilWant = 0; me.alive = false; entities.remove(me); life = 0;
    hud?.life(0); say('fall', { p: me.pos.clone() });
    // (and her sky with her)
    vespers.shatter(player.pos); chains.clear();
  }
  function fallFrame(dt) {
    t += dt;
    stance(dt);
    const k = smooth(t, 0, 0.6);
    W.hips = [0, -0.42 * k, -0.05 * k]; W.chest = [28 * k, 0, 0]; W.head = [30 * k, 0, -10 * k]; W.armL.at = [0.25, 0.55, 0.2]; W.armR.at = [-0.25, 0.55, 0.2];
    act = { kind: 'kneel', kneel: k, t: 0, dur: 9 };
    body.own.uFuse.value = 1; fissWant = 1;
    if (t > 0.8 && t < 2.6 && Math.random() < dt * 6) fx.spawn({ kind: 1, x: me.pos.x + rnd(0.3), y: me.pos.y + 1.3 * S, z: me.pos.z + rnd(0.3), vx: rnd(2), vy: 2 + Math.random() * 2, vz: rnd(2), life: 0.4, size: [0.06, 0.03], colour: [1.9, 1, 0.3], grav: -8 });
    feetFrame(dt); dress(dt);
    act = null;
    if (t > 2.7 && !endFor) {
      endFor = 1;
      boom(tmp.copy(me.pos).setY(me.pos.y + 1.1 * S), 3.6, { power: 0.3, dark: 0.7 });
      gone = 0.01; hud?.show(false); hud?.end(true); say('gone', { p: me.pos.clone() });
    }
    if (gone > 0) { gone = Math.min(1, gone + dt * 2.2); body.own.uGone.value = gone; }
    if (t > 7) { hud?.end(false); api.clear(); }
  }
  /** She has felled whoever called her: she turns from them, and goes up, and is gone. */
  function depart() {
    if (phase !== 'fight') return;
    phase = 'depart'; t = 0; act = null; hover = 0; grabLock = false; viewWant = 0; cineFov = 0; armWant = 0; veilWant = 0; me.alive = false; entities.remove(me); body.root.visible = true;
    say('depart', { p: me.pos.clone() });
    vespers.shatter(player.pos); chains.clear();
  }
  function departFrame(dt) {
    t += dt;
    stance(dt); W.head = [12, 0, -22]; W.armR.at = [-0.32, 1.65, 0.25];
    feetFrame(dt); dress(dt);
    if (t > 1.3 && !gone) { boom(tmp.copy(me.pos).setY(me.pos.y + 1), 2.6, { power: 0.2, dark: 0.7 }); gone = 0.01; hud?.show(false); }
    if (gone > 0) { gone = Math.min(1, gone + dt * 3); body.own.uGone.value = gone; }
    if (t > 2.6) api.clear();
  }

  // ===================================================================================== each frame
  const api = {
    entity: me,
    get phase() { return phase; },
    get ready() { return Boolean(body); }, whenReady: ready,
    get busy() { return phase !== 'idle'; },
    get label() { return 'Lize'; }, get tip() { return ''; },
    toggle() { return false; },
    get life() { return life / lifeMax; },
    get charge() { return phase === 'ritual' ? clamp(held / COMMIT, 0, 1) : 0; },
    // (all of these are what whoever plays is given of her: their feet kept, their eye taken, their view drawn in. She
    // may be against another just now (chooseFoe), and has hold of him, or has him in her chains: none of that is theirs.
    // What shakes the ground still shakes it for them, the less the further off they stand; nothing goes white.)
    get locked() { return lockK || (grabLock && player === you); },
    /** The instant held, in fire, as her arrow is drawn and where it comes down: { at, k, flip } for the page (page.js `pyre`); null when it is not. */
    get frame() { return held2.left > 0 || held2.keep > 0 ? held2 : null; },
    /** Whoever plays, in her hand: { lean } how they lie, turned so about their middle; null when she has not got them. */
    get carried() { return carry.k > 0.002 ? carry : null; },
    /** Whether whoever plays is in her chains: kept to the ground (no gust ridden in the air). */
    get chained() { return chains.bound > 0 && player === you; },
    get pace() { return 1; }, get fov() { return (player === you ? 6 * fovK : 0) + fovShown; },
    get shake() { return Math.min(SHAKE_MOST, player === you ? shake : shake * 0.6 * Math.max(0, 1 - camera.position.distanceTo(me.pos) / 32)); }, get white() { return Math.max(player === you ? white : 0, glare); },
    get at() { return me.pos; },
    view,
    /** (for looking into what she is doing) */
    get debug() { return { foe: player === you ? 'you' : player.name, phase, act: act ? `${act.kind} ${(act.t / act.dur).toFixed(2)}` : '-', life: Math.round(life), y: +me.pos.y.toFixed(2), grounded, vel: +Math.hypot(vel.x, vel.z).toFixed(1), veil: +veil.toFixed(2), two: phase2, stage: act?.stage ?? '', ph: act?.ph ?? '', n: act?.n ?? 0, chained: +chains.bound.toFixed(1), has: grabLock, set: Boolean(act?.set), pyre: lastPyre, clashes: clashN, clutches: clutchN, vigil: dom.on ? +dom.k.toFixed(2) : 0, burns: burns.length }; },
    get pieces() { return 0; },
    get sundered() { return false; },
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
    /** Her arrow, in the air and not held (null: none), for whatever would catch it (sky.js): where its head is; taken; carried; and sent on, hers no longer. */
    get arrow() { return shaft.on && !shaft.caught ? arrowThing : null; },
    marks() { return me.alive && body && veil < 0.6 ? [body.at('Hips', V()), body.at('Chest', V()), body.at('Head', V())] : []; },
    /** (for trying it: what she does next) */
    force(kind) {
      if (phase !== 'fight') return;
      if (kind === 'escape') escape();
      // (in his hand: it is he who must take her)
      else if (kind === 'clutched') { if (player !== you && player.clutch?.(me)) begin('clutched', { dur: 99 }); }
      else begin(kind, { dur: DUR[kind] ?? 1 });
    },
    /** (for trying it: whom she is against: another that can be held, if there is one and `other`; else whoever plays) */
    versus(other) { const him = other ? entities.list.find((o) => o !== me && o.alive && o.prey && !o.prey.felled) : null; turnTo(him ?? you); return player !== you; },
    /** Her Vigil of Cinders: where it is, how wide, and how far risen (0 to 1). */
    /** How dark the day is by what she does (her Canticle), 0 to 1. */
    get dark() { return Math.max(wrath * 0.5, 0.55 * bow.dark); },
    get vigil() { return dom.on ? { centre: dom.C, radius: DOME_R, k: dom.k, live: dom.live, dark: dom.dark } : null; },
    /** (for looking at her: she stands, and does nothing of herself) */
    set still(v) { still = Boolean(v); },
    /** (for trying it: whether she has hold of them) */
    get holding() { return act?.kind === 'grab' && act.stage === 'hold'; },
    /** (for trying it: straight to the fight, there) */
    skip(at, faceTo) { if (!body) return; spawn.copy(at); caster.copy(faceTo); manifest(); fissK = fissWant = 1; phase = 'fight'; me.alive = true; entities.add(me); hud?.show(true); hud?.life(1); },
    clear() {
      me.alive = false; entities.remove(me);
      phase = 'idle'; t = 0; if (act?.kind === 'grab') player.release(me); act = null; hover = 0; lockK = false; grabLock = false; viewWant = 0; viewT = 0; fovShown = 0; view.k = 0; cineFov = 0; sparks.length = 0; endFor = 0; gone = 0; white = 0;
      queue.length = 0; fuse.on = false; veil = veilWant = 0; me.solid = true; burns.length = 0; domEnd(); dom.seen = 0; shards.clear();
      for (const c of seams) { c.on = false; c.line.visible = c.sheet.visible = false; }
      for (const b of bombs) { b.on = false; b.m.visible = false; }
      for (const m of marks) { m.on = false; m.m.visible = false; }
      if (body) { body.root.visible = false; body.own.uGone.value = 0; body.own.uFuse.value = 0; body.ghostsClear(); if (body.bident) body.bident.mesh.visible = false; }
      phase2 = false; lifeMax = LIFE; spearShow = 0; spearLoose = null; chains.clear(); vespers.clear(); hud?.two(false); hud?.name(HP_NAME); if (you.most !== 100) you.most = 100; player = you; walker = theirWalker; foeFor = 9; struckBy = null;
      U.uPush.value[1].w = 0;
      hud?.show(false); hud?.quiet(); hud?.end(false); hud?.rage(false);
      cool = 0.6;
    },
    update(dt, realDt) {
      cool = Math.max(0, cool - realDt);
      held2.left = Math.max(0, held2.left - realDt); held2.keep = Math.max(0, held2.keep - realDt);
      carry.k = clamp(carry.k + (carry.on ? realDt * 6 : -realDt * 3.5), 0, 1); carry.on = false; carry.lean.identity().slerp(carry.want, carry.k * carry.k * (3 - 2 * carry.k));
      booms.update(dt);
      shake = Math.max(0, shake - realDt * 2.2); white = Math.max(0, white - realDt * 2.5); hitK = Math.max(0, hitK - dt * 5); guard = Math.max(0, guard - dt);
      fovK += ((act?.kind === 'dash' || act?.stage === 'down' ? 1 : 0) - fovK) * Math.min(1, realDt * 6);
      pushT += dt; if (pushT > 0.5) U.uPush.value[1].w = Math.max(0, U.uPush.value[1].w - dt * 4);
      // (the eye taken, and given back: from rest to rest, never at speed from its first frame; and the view's narrowing never let go at once)
      viewT = clamp(viewT + (viewWant > viewT ? realDt / 0.8 : -realDt / 0.95), 0, 1); view.k = viewT * viewT * (3 - 2 * viewT);
      fovShown += ((player === you ? cineFov : 0) - fovShown) * Math.min(1, realDt * 5);
      wrath += ((act?.kind === 'fireworks' ? 1 : 0) - wrath) * Math.min(1, realDt * (act?.kind === 'fireworks' ? 1.4 : 2.2));
      bombsFrame(dt); marksFrame(dt); queueFrame(dt); sparksFrame(dt); burnsFrame(dt); shaftFrame(dt); pyresFrame(dt); if (phase !== 'fight') bowFrame(dt); cleavesFrame(dt); domFrame(dt); shards.step(dt); ringsFrame(dt); chainsFrame(dt); vespers.frame(dt); body?.ghostsFrame(dt);
      if (!body) return;
      body.own.uHit.value = hitK; body.own.uBurn.value = burn;
      if (phase === 'ritual') { viewWant = 0; return; }
      if (phase === 'summon') { summonFrame(dt); return; }
      if (phase === 'fall') { fallFrame(dt); return; }
      if (phase === 'depart') { departFrame(dt); return; }
      if (phase !== 'fight') return;
      t += dt;
      burn = Math.max(0, burn - dt * 0.04);
      rage = 1 - life / lifeMax;
      body.own.uAnger.value = smooth(rage, 0.55, 0.85) * 0.5;
      hud?.life(clamp(life / lifeMax, 0, 1)); hud?.rage(life / lifeMax < 0.42);
      if (you.felled) { depart(); return; }
      chooseFoe(dt);
      // (she let go of them, whatever made her: the eye is theirs again)
      if (grabLock && act?.kind !== 'grab' && act?.kind !== 'impale' && act?.kind !== 'aerial') { if (player.held) player.release(me); grabLock = false; viewWant = 0; cineFov = 0; }
      shrineFrame(dt);
      for (const k in coolOf) coolOf[k] -= dt;
      stance(dt);
      if (!act && still) { yaw += wrap(Math.atan2(target().x - me.pos.x, target().z - me.pos.z) - yaw) * Math.min(1, dt * 8); }
      else if (!act) {
        idleFor -= dt;
        // (between moves: a moment, less the lower she is brought; moving the while)
        const T = target(), d = Math.hypot(T.x - me.pos.x, T.z - me.pos.z);
        yaw += wrap(Math.atan2(T.x - me.pos.x, T.z - me.pos.z) - yaw) * Math.min(1, dt * 8);
        runToward(T, d > 11 ? 1 : d < 4 ? -0.7 : 0.25, dt);
        if (dom.live) idleFor = Math.min(idleFor, 0.1);
        if (idleFor <= 0 && grounded) { idleFor = (0.25 + 0.5 * Math.random()) * (0.55 + 0.45 * life / lifeMax); choose(); }
      }
      // (they are up in the air, near enough: she goes up and takes them)
      if ((!act || ['run', 'flinch', 'land', 'snap', 'throw', 'flick', 'chain', 'hop'].includes(act.kind)) && (coolOf.grab ?? 0) <= 0 && !still && aloft() && Math.hypot(target().x - me.pos.x, target().z - me.pos.z) < 20) { coolOf.grab = 11; begin('grab', { dur: 99 }); }
      fissWant = act && !['run', 'flinch', 'land', 'hop'].includes(act.kind) ? 1 : 0.4;
      if (!['lance', 'ashstep', 'stations', 'cleave', 'barrage', 'thrust', 'sweep', 'impale', 'skystep', 'vault', 'plunge', 'skythrow', 'flurry', 'chains', 'rush', 'slashes', 'fireworks', 'aerial', 'compline', 'clutched'].includes(act?.kind)) armWant = 0;
      if (act?.kind !== 'ashstep' && act?.kind !== 'stations' && act?.stage !== 'combo') veilWant = 0;
      me.solid = veil < 0.6;
      if (act) actFrame(dt);
      physics(dt);
      feetFrame(dt);
      dress(dt);
      // (she let it go, whatever made her: the bow is not in her hands)
      if (act?.kind !== 'compline') { bow.on = false; rib.mode = 'off'; }
      bowFrame(dt);
      if (act?.kind === 'dash' && act.done.go) for (let i = 0; i < 2; i++) { const p = bodyAt(0, 0.9, -0.3); fx.spawn({ kind: 2, x: p.x, y: p.y, z: p.z, vx: -vel.x * 0.1, vy: 0.3, vz: -vel.z * 0.1, life: 0.8, size: [0.4, 1.2], colour: [0.12, 0.1, 0.1], alpha: 0.4, drag: 2 }); }
    },
  };
  return api;
}
