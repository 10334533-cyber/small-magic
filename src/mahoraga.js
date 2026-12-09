// The Ten Shadows: the forbidden summoning. Eight-Handled Sword Divergent Sila Divine General Mahoraga.
//
// Held, whoever casts it takes the stance: the right fist thrust out, the left hand closed on the right wrist. The
// shadow under them begins to spread and the day to drain, and the words are said, a line at a time: "With this
// treasure, I summon...", "Eight-Handled Sword", "Divergent Sila Divine General", "Mahoraga". Let go before the last
// of them and the shadow draws back and nothing comes. Hold on to the end and it cannot be taken back.
//
// The first time, it is not a summoning but an exorcism ritual, and what comes is not theirs. The shadow runs out from
// their feet to a place ahead and pools there; stones and sods lift off the ground about it and hang; the wind gets up
// and the grass leans in to it; the wheel is made over the pool; and he rises out of it, his back to them, the shadow
// running off him. Then everything stops. The air is still and nothing is heard. He turns his head, and then the rest
// of him, toward whoever called him, and drops into his stance, and the ground goes out from under it all.
//
// Then he hunts them, over the whole meadow, through whatever is built in his way (mahoraga-mind.js says what he does
// next): he stands and looks, he walks, and all at once he is on them, with his blade, his fist, his foot or his open hand,
// and is planted after it. And he adapts (adaptation.js) to everything that is done to him: the wheel
// over his head turns a notch, with a sound like nothing else, and what did that to him does it less, and he heals of
// it, and he fights it otherwise. What is done to him shows: he cracks, pieces break out of him, a great enough blow takes
// his left forearm off; and nothing of that closes but when the wheel turns. A blow from him fells whoever called him, and the ritual is void: he goes back into
// the shadow. Bring him down before he has learned what is done to him, and he is subjugated, his wheel stops, he goes
// into shadow, and from then on (kept from one visit to the next) the summoning is theirs: he comes up at their side, and
// goes where their staff points, and strikes there. Settings can have the ritual as it first was, untamed, again.
//
// Everything he is shown is a phenomenon: the spells' own (spells.js reports what it does through entities.harm), and
// what the other spells are doing, read here off each of them as it goes (`watch`).
//
//   hold(down, dt, realDt, feet, yaw, eye, dir, aim)   each frame while it is in hand
//   update(dt, realDt)                                   each frame, whatever is in hand
//   pace, fov, shake, dark, tint, white, ink, view, locked, sign, charge, shock   what it does to the world and the eye
import { onlyShown } from './cull.js';
import * as THREE from 'three';
import { AIR } from './air.js';
import { createBody, SCALE, rockGeometry, PIECE_PLANES, REST } from './mahoraga-body.js';
import { createAdaptation, PHENOMENA, RESIST, STEPS } from './adaptation.js';
import { createMind, createSenses, WALK, NEAR, BURST, MOVES } from './mahoraga-mind.js';
import { createStatus, reachOf, segReachOf } from './entities.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
const wrap = (a) => a - Math.round(a / TAU) * TAU;
/** From one value to the next at the times given, eased between: each value a number or a list of them. */
function keys(t, list) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [t1, b] = list[i], [t0, a] = list[i - 1];
    if (t <= t1) { const u = ease((t - t0) / Math.max(t1 - t0, 1e-6)); return Array.isArray(a) ? a.map((x, j) => lerp(x, b[j], u)) : lerp(a, b, u); }
  }
  return list[list.length - 1][1];
}

/**
 * As `keys`, but one curve through all of them (a cubic that never overshoots): where what he does goes on the same way
 * through a key, it does not stop there and start again; where it turns back, it comes to rest and turns. What his
 * blows are posed by: a cut goes through, where eased from key to key it halted in the middle of itself.
 */
function flow(t, list) {
  const n = list.length;
  if (t <= list[0][0]) return list[0][1];
  if (t >= list[n - 1][0]) return list[n - 1][1];
  let i = 1; while (list[i][0] < t) i++;
  const t0 = list[i - 1][0], t1 = list[i][0], h = Math.max(t1 - t0, 1e-6), u = (t - t0) / h, a = list[i - 1][1], b = list[i][1];
  const pa = i > 1 ? list[i - 2] : null, pb = i < n - 1 ? list[i + 1] : null;
  const h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u;
  // (the slope at a key: none if what comes to it and what leaves it go opposite ways, or either is still; else between the two, and never more than thrice the gentler)
  const slope = (d0, d1) => (d0 * d1 <= 0 ? 0 : Math.sign(d0) * Math.min((Math.abs(d0) + Math.abs(d1)) / 2, 3 * Math.abs(d0), 3 * Math.abs(d1)));
  const at = (x, y, px, py) => {
    const d = (y - x) / h, m0 = pa ? slope((x - px) / Math.max(t0 - pa[0], 1e-6), d) : 0, m1 = pb ? slope(d, (py - y) / Math.max(pb[0] - t1, 1e-6)) : 0;
    return h00 * x + h10 * h * m0 + h01 * y + h11 * h * m1;
  };
  return Array.isArray(a) ? a.map((x, j) => at(x, b[j], pa ? pa[1][j] : 0, pb ? pb[1][j] : 0)) : at(a, b, pa ? pa[1] : 0, pb ? pb[1] : 0);
}
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// (how tall he is stood, against how he is made: SCALE, and more as he adapts: `S` in each of him, below)
const GROWS = 0.12, GROWN = 2.2;
/**
 * What he learns at another pace than the rest (what he is shown of it counts for so much). Sister Lize's things, all
 * of them faster: what she does is made to be taken by whoever plays, a little at a time and often, and at the pace
 * of the rest he would be a quarter of an hour against her and never have learned two of them through (which is what
 * wakes him). So he has her fire and her hands by a minute and a half or so of her, and is awake against her.
 * Gilgamesh's the same way: what his treasury throws, and his sickle.
 */
// (the Shrine: half as fast as he learned it, so that there is the time to see him walk through it)
const SLOWLY = { shrine: 0.5, ember: 3.5, ash: 5, bident: 5.5, chain: 5.5, vespers: 5.5, treasure: 0.7, sickle: 1.8, parting: 2 };
/** How fast he learns, of everything (what he is shown counts for so much): four times more slowly than he did. */
const ADAPT_PACE = 0.25;
/** Where it is kept, from one visit to the next, whether he has been subjugated, and how he is to come. */
const KEEP = 'small-magic.mahoraga';
/** The words, and when each is said, held (s); and when it can no longer be taken back. Tamed, it is said faster. */
const WORDS = ['With this treasure, I summon…', 'Eight-Handled Sword', 'Divergent Sila Divine General', 'Mahoraga'];
const SAID = [0.5, 2.05, 2.85, 3.7], COMMIT = 4.05, SAID_TAME = [0.3, 0.95, 1.45, 2.05], COMMIT_TAME = 2.3;
/** The summoning, after the last word (s): the shadow runs out; the wheel is made; he rises; he has risen; all stops; he turns; he arrives; and they are let go. */
const BEAT = { wheel: 1.35, rise: 2.7, risen: 5.0, still: 5.1, arrive: 7.0, free: 8.1 };
/** How much he can take (and nothing gives it back to him but the wheel); how far ahead he comes up (m). */
const LIFE = 5200, AHEAD = 13;
/** How much of what each of his blows is written to take it takes, untamed (set so that he and Sister Lize take about as much a second from whoever stands against them: tools/boss-dps.mjs). */
const MIGHT = 1.12, MIGHT_CUT = 1.6;
/** Sent somewhere, how far off it must be for him to leap there (m). */
const LEAPS = 18;
/** What he can guard himself against, from before him, and how much of it then gets through. */
const GUARDS = new Set(['fire', 'cold', 'wind', 'void', 'impact', 'slash', 'stone', 'space', 'red', 'redshot', 'zoltraak', 'lattice', 'stand', 'cosmos', 'orion', 'ursa', 'cassiopeia', 'scorpius', 'draco', 'helix']), GUARDED = 0.6;
/** What of the spells is cast at him at once (what is poured over him is not answered for, a drop at a time). */
const THROWN = 12;
/** His time in time that is stopped, at each step he has taken toward it. */
const IN_STOPPED = [0, 0.18, 0.42, 0.75, 1];
/** How much of him must be gone for each piece to be out of him; and what one hit must do to take his forearm off. */
const BREAKS = [0.4, 0.45, 0.6, 0.65, 0.8, 0.85], TEAR = 450, TEARS = new Set(['slash', 'void', 'blast', 'nova', 'shrine', 'lattice', 'red', 'nuke', 'stand', 'barrage', 'cosmos', 'orion', 'ursa', 'cassiopeia', 'scorpius', 'draco', 'helix']);
/** The repair: how high it starts (the crown is 1), so that the wheel has snapped round before it is on him, how fast it comes down him, and when his forearm grows and has grown (s). */
const FRONT = 1.27, FRONT_SPEED = 1.1, GROW = [0.35, 0.75];
const HP_SHOW = { name: 'Eight-Handled Sword Divergent Sila Divine General Mahoraga' };

// ---- what is kept, for both of him ----
// (Which of the two the button calls is theirs to change while they play, and is not carried to the next visit: brought
// down once, he is at their side whenever they come back, and was never found again by whoever had left him at the ritual.)
const kept = (() => { try { const k = JSON.parse(localStorage.getItem(KEEP) ?? '{}') ?? {}; k.ritual = false; return k; } catch { return {}; } })();
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(kept)); } catch { /* nowhere to keep it */ } };
// (what is shown over the view is one, whichever of him shows it)
let sharedHud = null;

/**
 * One Divine General: `role` 'wild' (the ritual: he is against everyone) or 'ally' (theirs, subjugated). His shape
 * (`shape`, a promise of buildGeometry's arrays) is shared: worked out once, for both.
 */
function createShikigami({ air, world, ruin, fx, fire, scene, camera, walker, entities, player, heard, spells: other, compile = null, grade = null, role, shape }) {
  const U = air.uniforms, rnd = fx.rnd;
  // (how much bigger than he came he has grown, by what he has adapted to: each turn of the wheel, a little; and so how tall he stands)
  let size = 1, S = SCALE;
  const ground = (x, z) => Math.max(world.ground(x, z), world.water - 1.3);
  const say = (what, o = {}) => heard?.('mahoraga', { what, ...o });

  // ---- his body: worked out away from the page as soon as the meadow is up, for it takes a second or two ----
  let body = null, warmFor = 0, warmRest = false, prepared = false, warmPiece = null;
  const ready = new Promise((resolve) => {
    const made = (data) => {
      try { body = createBody({ air, ...(data ? { data } : {}) }); } catch (e) { console.warn('Mahoraga could not be made:', e); resolve(null); return; }
      scene.add(onlyShown(body.root), body.wheelPivot);
      warmPiece = body.piece([], { v: new THREE.Vector4(0, 1, 0, 1e4), k: { value: 0 } }, true); warmPiece.visible = false; scene.add(warmPiece);
      // (the card builds what he is drawn with away from the frames, out of sight far under the meadow; then he is
      // drawn once small before the eye, for the shadows', which are built only when drawn)
      const shown = () => {
        if (phase === 'idle') {
          body.root.position.set(0, -500, 0);
          body.wheelPivot.position.set(0, -500, 0);
          body.root.visible = false;
          body.wheel.visible = false;
          warmFor = 3;
        } else {
          prepared = true;
        }
        resolve(body);
      };
      if (compile) { body.root.position.set(0, -500, 0); body.wheelPivot.position.set(0, -500, 0); body.root.visible = true; body.wheel.visible = true; Promise.resolve(compile(body.root)).then(() => compile(body.wheelPivot)).catch(() => {}).then(shown); }
      else shown();
    };
    shape.then(made);
  });

  // ---- the shadow on the ground: a pool where he comes up, a pool under whoever calls him, and the run of it between ----
  const POOL_N = 110;
  const poolGeo = new THREE.PlaneGeometry(1, 1, POOL_N, POOL_N); poolGeo.rotateX(-Math.PI / 2);
  const poolOwn = { uC: { value: new THREE.Vector2() }, uFrom: { value: new THREE.Vector2() }, uR: { value: 0 }, uFeet: { value: 0 }, uTrail: { value: 0 }, uPower: { value: 0 }, uStir: { value: 0 } };
  const pool = new THREE.Mesh(poolGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), ...poolOwn },
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: AIR + /* glsl */ `
      uniform vec2 uC; uniform vec2 uFrom; uniform float uR; uniform float uFeet; uniform float uTrail; uniform float uPower; uniform float uStir; varying vec3 vW;
      float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
      void main() {
        vec2 p = vW.xz, q = p - uC;
        float r = length(q), ang = atan(q.y, q.x);
        // (its edge is not round: it creeps out in fingers, and they move)
        float fingers = aNoise(vec2(ang * 5.0 + uNow * 0.15, r * 0.18 - uNow * 0.4)) * 0.6 + aNoise(vec2(ang * 13.0 - uNow * 0.3, uNow * 0.2)) * 0.4;
        float dPool = r - uR * (0.78 + 0.5 * fingers);
        vec2 ab = uC - uFrom; float t = clamp(dot(p - uFrom, ab) / max(dot(ab, ab), 1e-3), 0.0, 1.0);
        float wob = aNoise(vec2(t * 9.0 - uNow * 0.8, 3.0)) - 0.5;
        float dTrail = length(p - (uFrom + ab * t)) - (0.5 + 1.1 * t + 0.6 * wob) + step(uTrail, t) * 99.0;
        float dFeet = length(p - uFrom) - uFeet * (0.85 + 0.35 * aNoise(vec2(atan(p.y - uFrom.y, p.x - uFrom.x) * 4.0, uNow * 0.5)));
        float d = smin(smin(dPool, dTrail, 1.6), dFeet, 1.2);
        float a = 1.0 - smoothstep(-0.9, 0.35, d);
        if (a < 0.003) discard;
        // ink, not shade: black through, a dull violet in its depth, the sky's light lying on it, and rings going in
        float ripple = pow(0.5 + 0.5 * sin(r * 2.4 + uNow * 3.2 + fingers * 4.0), 6.0) * smoothstep(uR * 1.2, 0.0, r) * uStir;
        vec3 c = vec3(0.006, 0.005, 0.012) + vec3(0.05, 0.02, 0.09) * (1.0 - smoothstep(-6.0, 0.0, d)) + uSkyCol * 0.07 * ripple + vec3(0.5, 0.45, 0.7) * 0.04 * smoothstep(-0.5, 0.2, d);
        gl_FragColor = vec4(c, a * uPower * (0.88 + 0.12 * ripple));
      }`,
  }));
  pool.frustumCulled = false; pool.renderOrder = 3; pool.visible = false;
  scene.add(pool);
  const poolAt = V(), poolFrom = V();
  /** The shadow laid over the ground between `from` and `c`, as the ground lies now. */
  function layPool(from, c, reach = 18) {
    poolAt.copy(c); poolFrom.copy(from);
    const mx = (from.x + c.x) / 2, mz = (from.z + c.z) / 2, size = Math.hypot(c.x - from.x, c.z - from.z) + reach * 2;
    const p = poolGeo.attributes.position, base = new THREE.PlaneGeometry(1, 1, POOL_N, POOL_N).rotateX(-Math.PI / 2).attributes.position;
    for (let i = 0; i < p.count; i++) { const x = mx + base.getX(i) * size, z = mz + base.getZ(i) * size; p.setXYZ(i, x, Math.max(world.ground(x, z), world.water) + 0.06, z); }
    p.needsUpdate = true; poolGeo.computeBoundingSphere();
    poolOwn.uC.value.set(c.x, c.z); poolOwn.uFrom.value.set(from.x, from.z);
  }

  // ---- stones, sods and earth lifted off the ground about the pool, that hang, and come down ----
  const ROCKS = 46;
  const rockMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const rocks = new THREE.InstancedMesh(rockGeometry(3, 1), rockMat, ROCKS);
  rocks.castShadow = true; rocks.frustumCulled = false; rocks.visible = false;
  rocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const stones = Array.from({ length: ROCKS }, (_, i) => ({ p: V(), v: V(), base: V(), spin: V(), rot: new THREE.Euler(), size: 0.2 + 0.55 * Math.random() ** 2, hang: 0, state: 'gone', delay: Math.random(), i }));
  for (const s of stones) rocks.setColorAt(s.i, new THREE.Color().setHSL(0.07 + 0.04 * Math.random(), 0.22 + 0.2 * Math.random(), 0.2 + 0.18 * Math.random()));
  scene.add(rocks);
  const mtx = new THREE.Matrix4(), qq = new THREE.Quaternion(), one = V(1, 1, 1), hid = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---- what he throws: a slab of the meadow, torn up ----
  const slab = new THREE.Mesh(rockGeometry(7, 1), new THREE.MeshLambertMaterial({ color: '#7a6450' }));
  slab.castShadow = true; slab.visible = false; slab.frustumCulled = false; scene.add(slab);
  const thrown = { on: false, held: false, p: V(), v: V(), spin: V(), t: 0 };

  // ---- light: the ring that goes out from the wheel as it turns; the cut of the world-cutting slash; the sweep of his blade ----
  // (its light is added to the picture as before; the picture's alpha it leaves as it is, for a figure's mark lies there (page.js inkWho) and a glow across him would rub it out)
  const glowMat = (frag) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), uPower: { value: 0 }, uCol: { value: new THREE.Color(1, 0.85, 0.55) } }, vertexShader: 'varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: AIR + 'uniform float uPower; uniform vec3 uCol; varying vec2 vUv; varying vec3 vW;\n' + frag });
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 96, 1), glowMat('void main() { float e = vUv.x; float f = pow(sin(3.1416 * clamp((length(vUv - 0.5) - 0.0) * 2.0, 0.0, 1.0)), 2.0); gl_FragColor = vec4(uCol * 2.2 * uPower, 1.0); }'));
  halo.rotation.x = -Math.PI / 2; halo.visible = false; halo.frustumCulled = false; halo.renderOrder = 9; scene.add(halo);
  // (the world-cutting slash: a sheet of light opening out from his blade, thin, and very bright at its edge)
  const ARC_N = 64, arcGeo = new THREE.BufferGeometry(), arcPos = new Float32Array((ARC_N + 1) * 2 * 3), arcUv = new Float32Array((ARC_N + 1) * 2 * 2), arcIdx = [];
  for (let i = 0; i <= ARC_N; i++) { arcUv.set([i / ARC_N, 0, i / ARC_N, 1], i * 4); if (i < ARC_N) { const a = i * 2; arcIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPos, 3)); arcGeo.setAttribute('uv', new THREE.BufferAttribute(arcUv, 2)); arcGeo.setIndex(arcIdx);
  const arc = new THREE.Mesh(arcGeo, glowMat('void main() { float edge = pow(vUv.y, 14.0), body = vUv.y * 0.12, ends = sin(3.1416 * vUv.x); gl_FragColor = vec4(mix(uCol, vec3(1.0), edge) * (edge * 3.0 + body) * ends * uPower, 1.0); }'));
  arc.frustumCulled = false; arc.visible = false; arc.renderOrder = 9; scene.add(arc);
  // (and where that cut is going to go, before it goes: a white line drawn through the air where the sheet will be, with
  // a furrow of light about it and a head of light running down it. Three of them, at three distances from him; each a
  // ribbon turned to the eye, as wide as it must be to be seen from where the eye is)
  const AIM_N = 72, AIM_S = 3, aimGeo = new THREE.BufferGeometry(), aimPos = new Float32Array(AIM_S * (AIM_N + 1) * 2 * 3), aimUv = new Float32Array(AIM_S * (AIM_N + 1) * 2 * 2), aimK = new Float32Array(AIM_S * (AIM_N + 1) * 2), aimIdx = [];
  for (let j = 0; j < AIM_S; j++) for (let i = 0; i <= AIM_N; i++) {
    const v = (j * (AIM_N + 1) + i) * 2;
    aimUv.set([i / AIM_N, 0, i / AIM_N, 1], v * 2); aimK[v] = aimK[v + 1] = j ? 0.3 : 1;
    if (i < AIM_N) aimIdx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
  }
  aimGeo.setAttribute('position', new THREE.BufferAttribute(aimPos, 3)); aimGeo.setAttribute('uv', new THREE.BufferAttribute(aimUv, 2)); aimGeo.setAttribute('aK', new THREE.BufferAttribute(aimK, 1)); aimGeo.setIndex(aimIdx);
  const aimMat = glowMat('uniform float uTrace; uniform float uHead; uniform float uLock; varying float vK; void main() { float y = abs(vUv.y - 0.5) * 2.0; float drawn = smoothstep(uTrace, uTrace - 0.02, vUv.x); float core = smoothstep(0.2, 0.07, y); float glow = exp(-y * y * 6.0); float hd = exp(-pow((vUv.x - uHead) * 22.0, 2.0)); float wake = smoothstep(uHead - 0.3, uHead, vUv.x) * step(vUv.x, uHead); float run = 0.8 + 0.2 * sin(vUv.x * 260.0 - uNow * 34.0); float tip = exp(-pow((vUv.x - uTrace + 0.02) * 30.0, 2.0)) * (1.0 - uLock); vec3 c = vec3(1.0) * core * (0.9 + 2.6 * uLock + 2.0 * tip) + uCol * glow * (0.22 + 0.75 * uLock + 1.5 * wake + 1.2 * tip) * run + vec3(1.0, 0.96, 0.86) * glow * hd * 3.2; float ends = smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x); gl_FragColor = vec4(c * drawn * ends * uPower * vK, 1.0); }');
  aimMat.uniforms.uTrace = { value: 0 }; aimMat.uniforms.uHead = { value: -1 }; aimMat.uniforms.uLock = { value: 0 };
  aimMat.vertexShader = 'attribute float aK; varying vec2 vUv; varying vec3 vW; varying float vK; void main() { vUv = uv; vK = aK; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const aimLine = new THREE.Mesh(aimGeo, aimMat);
  aimLine.frustumCulled = false; aimLine.visible = false; aimLine.renderOrder = 9; scene.add(aimLine);
  // (the sweep of the blade: the sheet of air it has just passed through)
  const SWEEP = 14, swGeo = new THREE.BufferGeometry(), swPos = new Float32Array(SWEEP * 2 * 3), swUv = new Float32Array(SWEEP * 2 * 2), swIdx = [];
  for (let i = 0; i < SWEEP; i++) { swUv.set([i / (SWEEP - 1), 0, i / (SWEEP - 1), 1], i * 4); if (i < SWEEP - 1) { const a = i * 2; swIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  swGeo.setAttribute('position', new THREE.BufferAttribute(swPos, 3)); swGeo.setAttribute('uv', new THREE.BufferAttribute(swUv, 2)); swGeo.setIndex(swIdx);
  const sweep = new THREE.Mesh(swGeo, glowMat('void main() { float lead = pow(vUv.x, 2.4), out_ = smoothstep(0.15, 1.0, vUv.y); float streak = 0.55 + 0.45 * smoothstep(0.3, 0.7, aNoise(vec2(vUv.y * 26.0, vUv.x * 2.0 + uNow))); gl_FragColor = vec4(mix(vec3(0.85, 0.86, 0.95), vec3(1.0, 0.95, 0.85) * 1.5, lead) * lead * out_ * streak * 0.55 * uPower, 1.0); }'));
  sweep.frustumCulled = false; sweep.visible = false; sweep.renderOrder = 9; scene.add(sweep);
  const trail = [];

  // ---- what is shown over the view: his name and how much of him is left, what he has adapted to; the words; the end.
  // That is the wild one's, at the foot of the view with whatever else is against them. Theirs, when he is at their
  // side, has his own, smaller, under their own life at the top left: his name, what is left of him, and what he has
  // learned, as it is learned (`ally`). ----
  const hud = sharedHud ??= (() => {
    if (typeof document === 'undefined') return null;
    const css = document.createElement('style');
    css.textContent = `
      #mh { position: fixed; left: 50%; bottom: 7vh; transform: translateX(-50%); width: min(62vw, 92vh); display: flex; flex-direction: column; pointer-events: none; color: #f2ece0; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; text-align: center; opacity: 0; transition: opacity 1.4s ease; text-shadow: 0 0.1vh 0.6vh rgba(4, 3, 10, 0.85); }
      #mh.on { opacity: 1; }
      #mh .n { font-size: 1.45vh; letter-spacing: 0.32em; text-transform: uppercase; opacity: 0.85; }
      #mh .b { position: relative; height: 0.62vh; margin: 0.9vh 0 0; background: rgba(8, 6, 14, 0.55); box-shadow: 0 0 0 1px rgba(242, 236, 224, 0.28); }
      #mh .b i { position: absolute; inset: 0; transform-origin: left; }
      #mh .b .lag { background: rgba(214, 168, 92, 0.55); transition: transform 0.9s ease 0.35s; }
      #mh .b .now { background: linear-gradient(#f4eedf, #c9c1b2); }
      #mh .a { display: flex; justify-content: center; gap: 1.6vh; margin-bottom: 1vh; order: -1; min-height: 1.6vh; font-size: 1.25vh; letter-spacing: 0.22em; text-transform: uppercase; }
      #mh .a span { display: inline-flex; align-items: center; gap: 0.6vh; opacity: 0.78; transition: opacity 0.5s, color 0.5s; }
      #mh .a span.x { color: #e9c56e; opacity: 1; }
      #mh .a b { display: inline-block; width: 0.75vh; height: 0.75vh; border: 1px solid currentColor; transform: rotate(45deg); margin-left: 0.25vh; }
      #mh .a b.f { background: currentColor; }
      #mh .a span.t b:last-of-type { animation: mhPulse 0.5s ease-in-out infinite alternate; }
      @keyframes mhPulse { from { opacity: 0.25; } to { opacity: 1; } }
      #mh-say { position: fixed; left: 0; right: 0; bottom: 17vh; pointer-events: none; text-align: center; color: #efe7d6; font: italic 2.7vh/1.4 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; letter-spacing: 0.08em; text-shadow: 0 0 1.2vh rgba(0, 0, 0, 0.95), 0 0.2vh 0.4vh rgba(0, 0, 0, 0.9); }
      #mh-say span { display: block; opacity: 0; transform: translateY(0.6vh); transition: opacity 0.9s ease, transform 0.9s ease, letter-spacing 2.4s ease; }
      #mh-say span.in { opacity: 1; transform: none; }
      #mh-say span.name { font-style: normal; font-size: 4.2vh; letter-spacing: 0.5em; text-transform: uppercase; }
      #mh-say span.name.in { letter-spacing: 0.62em; }
      #mh-end { position: fixed; left: 0; right: 0; top: 40vh; pointer-events: none; text-align: center; color: #f3ead2; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; opacity: 0; transition: opacity 2.2s ease; text-shadow: 0 0 1.6vh rgba(0, 0, 0, 0.8); }
      #mh-end.on { opacity: 1; }
      #mh-end .r { width: 0; height: 1px; margin: 1.6vh auto; background: linear-gradient(90deg, transparent, #e2c27a, transparent); transition: width 2.6s ease 0.3s; }
      #mh-end.on .r { width: min(52vw, 70vh); }
      #mh-end .w { font-size: 3.3vh; letter-spacing: 0.58em; text-transform: uppercase; padding-left: 0.58em; }
      #mh-end .s { margin-top: 0.4vh; font-size: 1.4vh; letter-spacing: 0.3em; text-transform: uppercase; opacity: 0.7; }
      #mh.warm, #mh-say.warm, #mh-end.warm, #mh-say.warm span { opacity: 0.012 !important; transition: none !important; }
      body.shot #mh, body.shot #mh-say, body.shot #mh-end, body.menued #mh, body.menued #mh-say { display: none; }
      #ma { position: fixed; left: 3.6vh; top: calc(2.8vh + clamp(46px, 7.4vh, 96px) * 1.75 + 6.4vh + 3.4vh); width: min(30vh, 38vw); pointer-events: none; color: #f2ece0; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; opacity: 0; transition: opacity 0.8s ease; text-shadow: 0 0.1vh 0.5vh rgba(4, 3, 10, 0.9); }
      #ma.on { opacity: 1; }
      #ma .n { display: flex; justify-content: space-between; align-items: baseline; font-size: 1.35vh; letter-spacing: 0.28em; text-transform: uppercase; opacity: 0.9; }
      #ma .n em { font-style: normal; font-size: 1.1vh; letter-spacing: 0.2em; color: #e9c56e; }
      #ma .b { position: relative; height: 0.7vh; margin: 0.55vh 0 0.75vh; background: rgba(8, 6, 14, 0.6); box-shadow: 0 0 0 1px rgba(226, 194, 122, 0.6), 0 0 0 2px rgba(10, 6, 20, 0.8); }
      #ma .b i { position: absolute; inset: 0; transform-origin: left; }
      #ma .b .lag { background: rgba(214, 168, 92, 0.55); transition: transform 0.9s ease 0.35s; }
      #ma .b .now { background: linear-gradient(#f4eedf, #c9c1b2); }
      #ma .a { display: flex; flex-wrap: wrap; gap: 0.6vh 1.4vh; font-size: 1.2vh; letter-spacing: 0.18em; text-transform: uppercase; }
      #ma .a span { display: inline-flex; align-items: center; gap: 0.5vh; opacity: 0.8; transition: opacity 0.5s, color 0.5s; }
      #ma .a span.x { color: #e9c56e; opacity: 1; }
      #ma .a b { display: inline-block; width: 0.7vh; height: 0.7vh; border: 1px solid currentColor; transform: rotate(45deg); margin-left: 0.22vh; }
      #ma .a b.f { background: currentColor; }
      #ma .a span.t b:last-of-type { animation: mhPulse 0.5s ease-in-out infinite alternate; }
      #ma.warm { opacity: 0.012 !important; transition: none !important; }
      body.shot #ma, body.menued #ma, body.titled #ma { display: none; }`;
    document.head.appendChild(css);
    const box = document.createElement('div'); box.id = 'mh';
    box.innerHTML = `<div class="n">${HP_SHOW.name}</div><div class="b"><i class="lag"></i><i class="now"></i></div><div class="a"></div>`;
    const sayEl = document.createElement('div'); sayEl.id = 'mh-say';
    const end = document.createElement('div'); end.id = 'mh-end';
    end.innerHTML = '<div class="r"></div><div class="w">Divine General Subjugated</div><div class="r"></div><div class="s">Mahoraga comes at your side now \u00b7 press 0 and hold to call him</div>';
    const mine = document.createElement('div'); mine.id = 'ma';
    mine.innerHTML = '<div class="n"><span>Mahoraga</span><em>at your side</em></div><div class="b"><i class="lag"></i><i class="now"></i></div><div class="a"></div>';
    document.body.append(box, sayEl, end, mine);
    const now = box.querySelector('.now'), lag = box.querySelector('.lag'), list = box.querySelector('.a');
    const mNow = mine.querySelector('.now'), mLag = mine.querySelector('.lag'), mList = mine.querySelector('.a');
    let shownK = -1, listed = '', mOn = false, mK = -1, mListed = '';
    /** What he has learned, written: each thing's name and its four steps, those taken filled; the one he is taking apart now, its next step beating. */
    const pips = (list2) => list2.filter((o) => o.level > 0 || o.analysing).map((o) => `<span class="${o.level >= STEPS ? 'x' : ''}${o.analysing ? ' t' : ''}">${PHENOMENA[o.kind]?.name ?? o.kind}${Array.from({ length: STEPS }, (_, i) => `<b class="${i < o.level ? 'f' : ''}"></b>`).join('')}</span>`).join('');
    return {
      /** Theirs, at their side: whether he is there, how much of him is left (0 to 1), what he has learned. */
      ally(on, k, list2) {
        if (on !== mOn) { mOn = on; mine.classList.toggle('on', on); }
        if (!on) return;
        if (Math.abs(k - mK) > 0.002) { mK = k; mNow.style.transform = `scaleX(${k})`; mLag.style.transform = `scaleX(${k})`; }
        const html = pips(list2); if (html !== mListed) { mListed = html; mList.innerHTML = html; }
      },
      show(on) { box.classList.toggle('on', on); },
      life(k) { if (Math.abs(k - shownK) < 0.002) return; shownK = k; now.style.transform = `scaleX(${k})`; lag.style.transform = `scaleX(${k})`; },
      known(list2) {
        const html = pips(list2);
        if (html !== listed) { listed = html; list.innerHTML = html; }
      },
      words(lines, n, from = 0) {
        while (sayEl.children.length < lines.length) { const s = document.createElement('span'); sayEl.appendChild(s); }
        lines.forEach((l, i) => { const s = sayEl.children[i]; if (s.textContent !== l) s.textContent = l; s.className = (i === lines.length - 1 && lines.length === 4 ? 'name ' : '') + (i < n && i >= from ? 'in' : ''); });
      },
      quiet() { for (const s of sayEl.children) s.className = s.className.replace('in', ''); },
      end(on) { end.classList.toggle('on', on); },
      // (all of it laid out and painted, all but unseen, under the cover: the browser builds what it paints such a thing
      // with the first time it does, and the view stopped for a third of a second as the hunt began)
      warm(on) {
        for (const el of [box, sayEl, end, mine]) el.classList.toggle('warm', on);
        this.ally(on, 0.6, on ? Object.keys(PHENOMENA).slice(0, 4).map((kind, i) => ({ kind, level: i + 1, analysing: i === 0 })) : []);
        if (on) { this.words(WORDS, 4); this.life(0.6); this.known(Object.keys(PHENOMENA).slice(0, 4).map((kind, i) => ({ kind, level: i + 1, analysing: i === 0 }))); }
        else { this.quiet(); this.life(1); this.known([]); }
      },
    };
  })();

  // ---- he, as an entity: what is struck, what he hunts with ----
  const me = {
    name: 'Mahoraga', faction: 'wild', alive: false, solid: true, radius: 1.25, height: 1.95 * S,
    pos: V(), status: createStatus(),
    get adaptation() { return adapt; },
    get windingUp() {
      if (!act || act.t > act.dur * 0.36) return null;
      if (['swing', 'chop', 'worldcut', 'backhand', 'whirl', 'lunge', 'rise', 'wave', 'flip'].includes(act.kind)) return 'slash';
      return act.kind === 'stomp' || act.kind === 'punch' || act.kind === 'kick' ? 'impact' : null;
    },
    takes: (h) => takes(h),
  };
  const adapt = createAdaptation({ onTurn: (k, level, heal) => turned(k, level, heal), onAnalyse: (k, dur) => { analysing = { kind: k, dur, t: 0 }; say('analyse', { p: me.pos, dur }); } });
  const status = me.status;

  // ---- how things stand ----
  // phase: idle; ritual (the words being said); summon (he is coming); fight (untamed: hunting); fall (brought down);
  // depart (whoever called him was felled: he goes); rise and ally (tamed: coming, and at their side); dismiss.
  let phase = 'idle', held = 0, step = 0, t = 0, cool = 0, wild = true, life = LIFE, lifeShown = LIFE, fury = 1;
  const caster = V(), casterYaw = { v: 0 }, spawn = V(), vel = V(), want = V(), flat = V(), tmp = V(), tmp2 = V(), tmp3 = V();
  let yaw = 0, rootY = 0, air2 = null, act = null, last = '', analysing = null;
  const mind = createMind(), coolOf = mind.cool, sense = createSenses();
  let smashCool = 0, mine = null, notch = 0, settle = 0, swat = 9, prey = null, preyOther = 0, lookFor = 0;
  // (a burst: over the ground, from and to, all at once; and whoever he has hold of)
  const slide = { on: false, from: V(), to: V(), t: 0 };
  let caught = null;
  // (how he is going, from a frame to the next: what is cut off him goes with it, and a shadow of him is left where he was)
  const going = V(), wasAt = V();
  // (off the ground of his own accord, and fighting there: `aloft`. Whoever he has thrown up there, who goes as a thrown
  // thing goes until he lets them go: `juggle`. Whoever he has struck down out of the air, until they land: `spiked`)
  let aloft = false, stillMind = false, stillChain = false, gaveLife = false, unshaken = false, stumpY = 0, stumpWant = 0;
  const might = () => (wild ? MIGHT : 1);
  const juggle = { who: null, v: V() }, spiked = { who: null, t: 0 };
  /** How bold he is (0 to 1): the more he has learned and the more he is hurt, the longer his strings and the more of them in the air. */
  const bold = () => Math.min(1, adapt.turns / 12 + (1 - life / LIFE) * 0.8);
  /** How much quicker each blow of a string is than the first (the nth: 0 the first): more, the more he has learned. */
  const quicken = (n) => Math.min(1.8, 1 + (0.13 + 0.03 * Math.min(4, adapt.turns / 3)) * n);
  // his feet: where each is planted, and the step it is taking
  const feet = [1, -1].map((k) => ({ k, at: V(), from: V(), to: V(), t: 1, dur: 0.5, pitch: 0 }));
  let gait = 0;
  // what is done to the eye and the world
  let pace = 1, slow = 0, shake = 0, fovK = 0, punch = 0, dark = 0, white = 0, ink = 0, inkFor = 0, hush = 0, signK = 0, lockK = false, windWas = null;
  const view = { k: 0, eye: V(), target: V() }, shock = { centre: V(), r: 0, p: 0, on: false };
  let viewWant = 0, shot = -1;
  const tint = [0.36, 0.37, 0.43, 0.22];
  // what he looks like now
  let wheelAngle = 0, wheelWant = 0, wheelSpin = 0, wheelShown = 0, wheelBob = 0, burn = 0, rime = 0, wound = 0, heal = 0, hit = 0, adaptBand = 2, adaptPow = 0, emerge = -1e4, inkK = 0, gone = 0, haloT = 9, glow = 0.3;
  // What a spell does to the whole of his body, each its own (mahoraga-body.js: uPull, uWring, uSquash, uMoss):
  // drawn out toward a singularity, like a thread into it; wrung by a whirlwind; pressed flat by what comes down on
  // him; overgrown where growth is poured. Each the less the more of it he has learned: flat as paper the first time
  // a thing falls on him, and at the last he stands under it.
  let pullK = 0, pullWant = 0, wringK = 0, wringWant = 0, squash = 0, squashV = 0, squashHold = 0, moss = 0, pullR = 2.6, pullPhi = 0;
  const tmpC = new THREE.Color();
  let unrelentT = 0, glowKick = 0;
  const pullAt = V(), pullCol = V(0.7, 0.4, 1.5), PULL_COL = { gravity: [0.7, 0.4, 1.5], doom: [1.7, 0.16, 0.08] };
  /** Drawn out toward a place (0 to 1, as it comes), about which what is taken goes round so far off (m); in whose light. */
  const drawTo = (place, w, round, kind) => { if (w > pullWant) { pullWant = w; pullAt.copy(place); pullR = round; const c = PULL_COL[kind] ?? PULL_COL.gravity; pullCol.set(c[0], c[1], c[2]); } };
  /** Pressed flat (0 to 1): dust goes out from under him; he lies so a moment, and springs back up out of it. */
  const flatten = (k) => {
    if (k <= Math.max(squash, 0.05)) return;
    squash = Math.min(0.95, k); squashV = 0; squashHold = 0.45 + 0.85 * squash;
    for (let i = 0, n = 26 * squash; i < n; i++) { const a = Math.random() * 6.283, sp = 5 + 8 * Math.random(); fx.spawn({ kind: 2, x: me.pos.x + Math.cos(a) * 1.4, y: me.pos.y + 0.3, z: me.pos.z + Math.sin(a) * 1.4, vx: Math.cos(a) * sp, vy: 0.6 + Math.random(), vz: Math.sin(a) * sp, life: 1.2 + Math.random(), size: [1.2, 3.6], colour: [0.5, 0.46, 0.4], alpha: 0.35, drag: 2.2 }); }
    shake = Math.max(shake, 0.25 * squash);
  };
  const watch = { boomWas: 'idle', holeWas: 'idle', atomicWas: 'idle', atomicHit: false, cutSeen: 0, purpleWas: 'idle', purpleHit: false, purpleP: V(), purpleV: V(), purpleSeen: false, twistT: 0 };
  let order = null, holdFor = 0, pressed = false;
  // how broken he is shown: `damShown` now, `damTo` what it will be once the wheel has mended what it has (the same, but
  // while it does); the places pieces are out of him; his left forearm; and what of his burns and cuts is being undone
  let damShown = 0, damTo = 0, mending = false, armOff = false, armGrow = -1, burnLess = 0, woundLess = 0, lifeHold = 0;
  const breaks = BREAKS.map(() => ({ open: false, shut: false, kind: '', k: 0 }));
  const chipAt = V(), chipWay = V();

  // ===================================================================================== cut in two, and put back
  // A Cleave of theirs through him cuts him in two where it went: the line of it straight through him, the inside of him
  // red where he is open. What is above the cut (or, cut down his length, both halves) is thrown off along it, slower
  // and slower in the air until it stops and hangs there; then it comes back by the same rhythm turned about, quicker
  // and quicker (the law of his pieces, below), a seam of light where they meet, and he is whole, a thread of gold
  // along where he was cut, closing. His mind
  // waits the while (it is not changed: mahoraga-mind.js). And every cut that does not take him apart, the Shrine's and
  // the like, is a wound on him that closes of itself, the sooner the more he has learned of the Cleave.

  // ---- a hole through him (a Hollow Purple that passed through him): a tunnel the way it went, closing ----
  const hole = { open: 0, rate: 0.25, r: 0 };
  const HOLE_GRAVE = [1, 0.72, 0.48, 0.28, 0.1];
  /** The Hollow Purple went through him along `way`, as wide as `width` (m): there is a hole through him, there. */
  function holed(at, way, width) {
    if (!body) return;
    const lv = Math.min(4, adapt.level('void'));
    // (along the way it went, where it passed nearest his middle)
    const mid = tmp.copy(me.pos).setY(me.pos.y + me.height * 0.55), w = way.clone().normalize();
    const p = at.clone().addScaledVector(w, w.dot(tmp2.copy(mid).sub(at)));
    // (laid on him as he stood, by the bone nearest)
    let best = 'Chest', bd = Infinity;
    for (const nm of ['Hips', 'Spine', 'Chest', 'Upper', 'Neck', 'Head', 'LArm', 'RArm', 'LUpLeg', 'RUpLeg', 'LLeg', 'RLeg']) { const d = body.at(nm, tmp3).distanceToSquared(p); if (d < bd) { bd = d; best = nm; } }
    body.bound(best, M4).invert();
    const A = p.clone().applyMatrix4(M4), W = w.clone().transformDirection(M4);
    // (as wide as the Hollow Purple was where it went through him: the less, the more he has learned of it)
    const r = (Math.max(0.6, width * 0.5 * 0.92) / S) * HOLE_GRAVE[lv];
    body.own.uHoleA.value.set(A.x, A.y, A.z, r); body.own.uHoleW.value.set(W.x, W.y, W.z, 0);
    hole.open = 1; hole.r = r; hole.rate = 0.22 * (1 + 0.8 * lv);
    // (what was where it went: red, and dark, out of both sides of him)
    for (let i = 0; i < 70 * HOLE_GRAVE[lv]; i++) { const s2 = i % 2 ? 1 : -1, sp = 4 + 10 * Math.random(); fx.spawn({ kind: 4, x: p.x + rnd(0.6), y: p.y + rnd(0.6), z: p.z + rnd(0.6), vx: w.x * sp * s2 + rnd(2), vy: 1 + Math.random() * 4, vz: w.z * sp * s2 + rnd(2), life: 0.9 + 0.7 * Math.random(), size: [0.06 + 0.1 * Math.random(), 0.05], colour: i % 3 ? [0.012, 0.01, 0.018] : [0.012, 0.01, 0.018], grav: -12, drag: 0.4, rot: Math.random() * TAU, spin: rnd(10) }); if (Math.random() < 0.25) fx.spawn({ kind: 4, x: p.x + rnd(0.3), y: p.y + rnd(0.3), z: p.z + rnd(0.3), vx: rnd(0.6), vy: 0.6 + Math.random() * 1.2, vz: rnd(0.6), life: 1.4 + Math.random(), size: [0.12, 0.22], colour: [0.01, 0.008, 0.016], alpha: 0.45, grav: 0.5, drag: 0.8, spin: rnd(3) }); }
    say('sever', { p: p.clone() });
  }
  function closeHole(dt) {
    if (!body || hole.open <= 0) return;
    hole.open = Math.max(0, hole.open - dt * hole.rate);
    const k = hole.open, A = body.own.uHoleA.value;
    // (it closes from its edge in: slowly at first, then all at once; and the edge alight as it goes)
    A.w = hole.r * ease(Math.min(1, k * 1.15));
    body.own.uHoleW.value.w = Math.sin(Math.PI * Math.min(1, (1 - k) * 1.2)) ** 2 * 0.9;
    if (k <= 0) { A.w = 0; body.own.uHoleW.value.w = 0; }
  }
  const WOUNDS = 8;
  // The law of his pieces, for whatever is cut or torn off him ("je veux que ses morceaux de corps ralentissent
  // progressivement en plein vol jusqu'a s'arreter, pour revenir dans le meme rythme dans l'autre sens, donc
  // s'accelerer jusqu'a reformer mahoraga", 2026-12-06). A piece does not fall, nor lie on the ground to be gathered:
  // it goes off as it was thrown, slower and slower in the air (its speed falling evenly to nothing), until it stops
  // where it is and hangs there; then it comes back by the very same rhythm turned about, from rest, quicker and
  // quicker (its speed rising evenly), until it is on him again where it was cut from, wherever he has gone meanwhile.
  // Its turning goes so too. Out and back each take the piece's own `out` (s). (How long the way out is after a Cleave,
  // which used to be 1.3 s of falling and 0.9 of coming back; how much harder than it was thrown to fall the Cleave
  // throws what it cuts off; after the Shrine's cuts; how long a piece hangs, stopped, before it turns back; how small
  // a piece goes as it crumbles to dust, at the most)
  const OUT_CUT = 1.1, CUT_THROW = 1.35, OUT_SHRED = 0.65, HANG = 0.06, CRUMBLE = 0.55;
  // (as many parts of him as may be torn off at once: every one of them, his trunk in two, at Red's greatest)
  const PARTS_MOST = 12;
  // How grave what cuts him is, at each step he has taken toward the Cleave: not learned, it takes him apart; one step,
  // he is cut through as before, but what is cut off him is thrown the less far; then a deep wound, then a shallow one, and at
  // the last a scratch that is shut as soon as it is made.
  const GRAVE = [1, 0.55, 0.32, 0.14, 0.04];
  const grave = (kind = 'slash') => GRAVE[Math.min(4, adapt.level(kind))];
  const sundered = { on: false, t: 0, halves: [], mendFrom: -1, seamK: { value: 0 }, at: V(), rest: null, wasMend: false };
  const wounds = Array.from({ length: WOUNDS }, () => ({ t: 0, rate: 0.4, lit: 0 }));
  let woundNext = 0;
  const M4 = new THREE.Matrix4(), M4b = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), plTmp = new THREE.Plane();
  /** A cut on him as he stood (units): along the plane n·x + d = 0, so far about `c` (r); and how fast it closes (a second). */
  function woundAt(n, d, c, r, rate = 0.45, open = 1, lit = 0) {
    if (!body) return;
    const i = woundNext; woundNext = (woundNext + 1) % WOUNDS;
    body.own.uCutP.value[i].set(n.x, n.y, n.z, d); body.own.uCutC.value[i].set(c.x, c.y, c.z, r);
    body.own.uCutK.value[i].set(open, lit);
    wounds[i].t = 1 - open; wounds[i].rate = rate; wounds[i].lit = lit;
  }
  /** A world plane laid on him as he stood, by the bone nearest where it crosses him. */
  function onHim(n, at) {
    let best = 'Chest', bd = Infinity;
    for (const nm of ['Hips', 'Spine', 'Chest', 'Upper', 'Neck', 'Head', 'LArm', 'RArm', 'LFore', 'RFore', 'LUpLeg', 'RUpLeg', 'LLeg', 'RLeg']) { const d = body.at(nm, tmp3).distanceToSquared(at); if (d < bd) { bd = d; best = nm; } }
    body.bound(best, M4).invert();
    plTmp.setFromNormalAndCoplanarPoint(n, at).applyMatrix4(M4);
    return { n: plTmp.normal.clone(), d: plTmp.constant, c: at.clone().applyMatrix4(M4) };
  }
  // ---- what each thing that strikes him leaves on him, where it struck: a bruise for a blow, a burst burn for a blast,
  // a pit for Hollow Purple, holes for Zoltraak, and so on (mahoraga-body.js draws each its own way). Ten at most, the
  // faintest giving up its place; each fades of itself, the sooner the more he has learned of what made it, and
  // quickly once he has adapted to it. (Cuts are their own thing: `wounds`, above.) ----
  const STAINS = 10, STAIN = { impact: 1, stand: 1, stone: 11, blast: 2, red: 2, nova: 2, void: 3, zoltraak: 4, blue: 5, gravity: 5, space: 6, cloth: 6, wind: 7, fire: 8, cold: 9, barrage: 10, ember: 8, bident: 4, chain: 1, vespers: 6, ash: 1, compline: 8, treasure: 4, sickle: 4, parting: 8, cosmos: 4, orion: 4, ursa: 5, cassiopeia: 6, scorpius: 2, draco: 8, helix: 8, pillars: 5 };
  const stains = Array.from({ length: STAINS }, () => ({ k: 0, rate: 0.03, fresh: 0, kind: null }));
  function stainAt(kind, h, dealt) {
    const style = STAIN[kind];
    if (!body || !style || dealt < 6) return;
    // (where: on the bone of him nearest where it struck, a little toward it; told nothing of where, on the side it came from)
    const at = V(), names = ['Chest', 'Spine', 'Upper', 'Hips', 'LArm', 'RArm', 'LFore', 'RFore', 'LUpLeg', 'RUpLeg', 'LLeg', 'RLeg', 'Head'];
    if (h.at) {
      let bd = Infinity; const b = V();
      for (const nm of names) { const d = body.at(nm, b).distanceToSquared(h.at); if (d < bd) { bd = d; at.copy(b); } }
      const to = tmp3.copy(h.at).sub(at), l = to.length(); if (l > 1e-3) at.addScaledVector(to, Math.min(l, 0.45 * S) / l);
    } else {
      body.at(names[Math.floor(Math.random() * 10)], at);
      if (h.dir) at.addScaledVector(h.dir, -0.3 * S);
      at.x += (Math.random() - 0.5) * 0.4 * S; at.y += (Math.random() - 0.5) * 0.5 * S; at.z += (Math.random() - 0.5) * 0.4 * S;
    }
    const on = onHim(V(0, 1, 0), at), C = body.own.uStainC.value, K = body.own.uStainK.value, r = 0.11 + 0.21 * Math.min(1, dealt / 380);
    // (one of its own kind already there is that one, grown; else it takes the place of the faintest)
    let i = -1;
    for (let j = 0; j < STAINS; j++) if (C[j].w > 0 && K[j].x === style && Math.hypot(C[j].x - on.c.x, C[j].y - on.c.y, C[j].z - on.c.z) < 0.55 * (C[j].w + r)) i = j;
    if (i < 0) { let low = 9; for (let j = 0; j < STAINS; j++) { const v = C[j].w > 0 ? stains[j].k : -1; if (v < low) { low = v; i = j; } } C[i].set(on.c.x, on.c.y, on.c.z, r); K[i].z = Math.random(); }
    else C[i].w = Math.min(0.4, Math.max(C[i].w, r) + 0.025);
    Object.assign(stains[i], { k: 1, fresh: 1, kind, rate: 0.03 * (1 + 1.6 * adapt.level(kind)) });
    K[i].x = style; K[i].y = 1; K[i].w = 1;
  }
  function closeStains(dt) {
    if (!body) return;
    const C = body.own.uStainC.value, K = body.own.uStainK.value;
    for (let i = 0; i < STAINS; i++) {
      if (C[i].w <= 0) continue;
      const w = stains[i];
      w.k -= dt * w.rate; w.fresh *= Math.exp(-dt * 1.3);
      if (w.k <= 0) { C[i].w = 0; continue; }
      K[i].y = smooth(w.k, 0, 0.35); K[i].w = w.fresh;
    }
  }
  /** Those of one kind close quickly (he has adapted to it); or all are gone at once. */
  function stainsOf(kind) { for (const w of stains) if (w.kind === kind) w.rate = Math.max(w.rate, 0.45); }
  function stainsOff() { if (!body) return; for (let i = 0; i < STAINS; i++) { body.own.uStainC.value[i].w = 0; stains[i].k = 0; } }
  /** A cut across him from a to b (the world), that he is not taken apart by: a wound, closing. */
  function gash(a, b, deep = 0.5, kind = 'shrine') {
    if (!body || !me.alive) return;
    const mid = tmp.copy(a).add(b).multiplyScalar(0.5), way = tmp2.copy(b).sub(a).normalize();
    const side = tmp3.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).cross(way).normalize();
    const on = onHim(side.clone(), mid.clone()), g = grave(kind);
    woundAt(on.n, on.d, on.c, (0.08 + 0.12 * deep) * (0.45 + 0.55 * g), 0.35 * (1 + 1.3 * adapt.level(kind)), Math.min(1, (0.55 + deep) * g * 1.2));
    if (Math.random() < g * 1.5) chips(mid, side, Math.max(1, Math.round(3 * g)), false);
  }
  function closeWounds(dt) {
    if (!body) return;
    const K = body.own.uCutK.value, C = body.own.uCutC.value;
    for (let i = 0; i < WOUNDS; i++) {
      if (C[i].w <= 0) continue;
      const w = wounds[i];
      w.t += dt * w.rate;
      const op = clamp(1 - w.t, 0, 1), u = clamp(w.t, 0, 1.4);
      // (light runs in it as it closes, and goes out once it has)
      const lit = Math.max(w.lit * Math.exp(-w.t * 3), Math.sin(Math.PI * Math.min(1, u)) ** 2 * 0.9) * (1 - smooth(u, 1, 1.4));
      K[i].set(op, lit);
      if (u >= 1.4) C[i].w = 0;
    }
  }
  // ---- cut, he does not stop ----
  // Of the two parts a Cleave makes of him, one is still him: the one with his hips (cut down through them, the
  // greater). Cut off his legs and he comes on all the same, lower, on what is left of them. It goes on as he was going, and thinks, and strikes, with what it has: his blade if it has
  // his right arm, his fist if his left, his foot, or all of what is left of him thrown at them. The other part is
  // thrown, slower and slower, and hangs where it stops. Then he is put together, and nothing of him is lost in it nor
  // made anew: each piece comes back to him from where it hangs, quicker and quicker, wherever he has gone by then,
  // and is set against the very place it was cut from; as it comes its limbs go from how they were to how his are
  // now, so that what is set on him is his own at once; light runs along the cut, and it closes. With no part of him
  // still him (the Shrine, or Red at its greatest: all of him in pieces) each piece comes back to where it was as he
  // stood, and he stands there.
  const liveHalf = () => (sundered.on ? sundered.halves.find((h) => h.live) ?? null : null);
  /** What each thing he does is done with (a joint of his: whether he still has it). */
  const NEEDS = { swing: 'RHand', chop: 'RHand', backhand: 'RHand', whirl: 'RHand', lunge: 'RHand', rise: 'RHand', wave: 'RHand', worldcut: 'RHand', parry: 'RHand', aerial: 'RHand', flip: 'RHand', punch: 'LHand', grab: 'LHand', hold: 'LHand', throw: 'LHand', kick: 'RFoot', stomp: 'RFoot' };
  function has(name) {
    if (!sundered.on || sundered.shred) return true;
    const L = liveHalf();
    return Boolean(L) && L.joints.includes(body.joints.indexOf(name));
  }
  /** What he does in place of something he has not the limb for: with a limb he has; or, with none, or too far off for that, himself. */
  function fit(move) {
    const need = NEEDS[move];
    if (!need || has(need)) return move;
    const can = ['swing', 'punch', 'kick', 'stomp'].filter((m) => has(NEEDS[m]));
    if (!can.length || sense.dist > 6.5) return 'burst';
    return can[Math.floor(Math.random() * can.length)];
  }
  /** Something of him has just been cut off: what he was doing with it is over; the rest of him goes on. */
  function lostIt() {
    if (!has('LHand')) { letGo(); dropSlab(); }
    if (!has('RHand')) dropJuggle();
    if (act && NEEDS[act.kind] && !has(NEEDS[act.kind])) { if (aloft) fallFrom(); act = null; slide.on = false; }
  }
  const PIN_BONES = ['Hips', 'Spine', 'Chest', 'Upper', 'Neck', 'Head', 'LArm', 'RArm', 'LFore', 'RFore', 'LUpLeg', 'RUpLeg', 'LLeg', 'RLeg'];
  /** What a piece cut off him now is put back by: the bone of his it was cut from, as that bone stands at this moment. */
  const heldBy = (bone) => ({ bone, inv: body.bound(bone, new THREE.Matrix4()).invert() });
  /** A cut (a plane, the world, what is kept on its near side), laid on the bone he still has that is nearest it: it goes as that bone goes. */
  function pinOf(plane, joints) {
    let best = 'Hips', bd = Infinity;
    for (const nm of PIN_BONES) { if (!joints.includes(body.joints.indexOf(nm))) continue; const d = Math.abs(plane.distanceToPoint(body.at(nm, tmp3))); if (d < bd) { bd = d; best = nm; } }
    body.bound(best, M4).invert();
    return { bone: best, plane: plane.clone().applyMatrix4(M4) };
  }
  /** With neither foot left him, how much lower he goes: what is left of his legs is on the ground (the cut `plane`, the world). */
  function sinkOf(L, plane) {
    if (L.joints.includes(body.joints.indexOf('LFoot')) || L.joints.includes(body.joints.indexOf('RFoot'))) return 0;
    const gy = ground(me.pos.x, me.pos.z), n = plane.normal;
    const y = Math.abs(n.y) > 0.3 ? -(plane.constant + n.x * me.pos.x + n.z * me.pos.z) / n.y : gy;
    return -clamp(y - gy - 0.1, 0, 0.5 * me.height);
  }
  /** The part of him that is still him: what it is cut off by goes where his bones have; and, as he grows again, out from him. */
  function placeLive(h) {
    const pls = h.piece.material.clippingPlanes;
    for (let i = 0; i < h.pins.length; i++) { const q = h.pins[i]; pls[i].copy(q.plane).applyMatrix4(body.bound(q.bone, M4)); pls[i].constant += h.grow ?? 0; }
    h.seam.v.set(pls[0].normal.x, pls[0].normal.y, pls[0].normal.z, pls[0].constant);
  }
  /** The joints given, as the parts of him they make (those joined to one another through his bones): the one with his feet first, or the greatest. */
  function partsOf(joints) {
    const par = body.parents, set = new Set(joints), by = new Map(), feet2 = ['LFoot', 'RFoot'].map((nm) => body.joints.indexOf(nm));
    for (const i of joints) { let r = i; while (par[r] >= 0 && set.has(par[r])) r = par[r]; if (!by.has(r)) by.set(r, []); by.get(r).push(i); }
    const hips = body.joints.indexOf('Hips'), score = (p) => (p.includes(hips) ? 1000 : 0) + p.filter((i) => feet2.includes(i)).length * 100 + p.length;
    return [...by.values()].sort((a, b) => score(b) - score(a));
  }
  /**
   * Something of him that lies on his side of a cut but is joined to him no longer (a hand, below a cut through his
   * arm): it is not his. A plane between it and the nearest of his bones parts them: he is drawn on the near side of
   * it, and what is beyond is a piece of its own, thrown with the rest.
   */
  function shed(L, cluster, pos, skel, v0) {
    if (L.pins.length >= PIECE_PLANES - 1 || sundered.halves.length >= PIECES) return;
    placeLive(L);
    const C = V(); for (const i of cluster) C.add(pos[i]); C.divideScalar(cluster.length);
    // (the nearest point of his bones to it)
    const par = body.parents, mine = new Set(L.joints), near = V(); let bd = Infinity;
    for (const i of L.joints) {
      const a = pos[i], b = par[i] >= 0 && mine.has(par[i]) ? pos[par[i]] : a, ab = tmp.copy(b).sub(a), l2 = ab.lengthSq();
      const q = tmp2.copy(a).addScaledVector(ab, l2 > 1e-6 ? clamp(tmp3.copy(C).sub(a).dot(ab) / l2, 0, 1) : 0), d = q.distanceToSquared(C);
      if (d < bd) { bd = d; near.copy(q); }
    }
    const n = near.clone().sub(C); if (n.lengthSq() < 1e-4) return; n.normalize();
    const sep = new THREE.Plane().setFromNormalAndCoplanarPoint(n, C.clone().lerp(near, 0.4));
    const bases = [...L.piece.material.clippingPlanes.slice(0, L.pins.length).map((q) => q.clone()), sep.clone().negate()];
    const piece = body.piece(bases, L.seam, false, skel, partOf(L));
    scene.add(piece);
    const h = { piece, bases, seam: L.seam, joints: cluster, C, P: V(), Q: new THREE.Quaternion(), v: v0.clone().add(tmp.set(rnd(1.5), 1 + Math.random() * 2, rnd(1.5))).addScaledVector(n, -(1 + Math.random())), w: V(rnd(3), rnd(3), rnd(3)), stands: false, P0: V(), Q0: new THREE.Quaternion(), rest: 0, skel: skel === sundered.skel ? undefined : skel };
    place(h); sundered.halves.push(h); sendOff(h, h.v, h.w, OUT_CUT);
    L.pins.push(pinOf(sep, L.joints));
    h.by = heldBy(L.pins[L.pins.length - 1].bone);
  }
  /** Cut again, the part of him that is still him: what the cut takes off it is thrown, as he is at this moment; the rest goes on. */
  function cutLive(plane, fling) {
    const L = liveHalf();
    if (!L || L.pins.length >= PIECE_PLANES - 1 || sundered.halves.length >= PIECES) return 0;
    body.root.updateMatrixWorld(true);
    const names = body.joints, pos = names.map((nm) => body.at(nm, V()));
    const a = L.joints.filter((i) => plane.distanceToPoint(pos[i]) > 0.02), b = L.joints.filter((i) => plane.distanceToPoint(pos[i]) < -0.02);
    if (!a.length || !b.length) return 0;
    const feetIdx = ['LFoot', 'RFoot'].map((nm) => names.indexOf(nm)), fa = feetIdx.filter((i) => a.includes(i)).length, fb = feetIdx.filter((i) => b.includes(i)).length;
    const hips = names.indexOf('Hips'), keepA = a.includes(hips) ? true : b.includes(hips) ? false : fa !== fb ? fa > fb : a.length >= b.length, stay = keepA ? a : b, gone = keepA ? b : a, keep = keepA ? plane.clone() : plane.clone().negate();
    placeLive(L);
    const skel = body.freeze(), bases = [...L.piece.material.clippingPlanes.slice(0, L.pins.length).map((q) => q.clone()), keep.clone().negate()];
    const piece = body.piece(bases, L.seam, false, skel, partOf(L));
    scene.add(piece);
    const C = V(); for (const i of gone) C.add(pos[i]); C.divideScalar(gone.length);
    const h = { piece, bases, seam: L.seam, joints: gone, C, P: V(), Q: new THREE.Quaternion(), v: going.clone().clampLength(0, 26).multiplyScalar(0.9), w: V(), stands: false, P0: V(), Q0: new THREE.Quaternion(), rest: 0, skel };
    if (fling) h.v.add(fling);
    h.v.addScaledVector(keep.normal, -(1 + 1.4 * Math.random())); h.v.y += 2 + 2 * Math.random();
    const axis = V(0, 1, 0).cross(h.v); if (axis.lengthSq() < 0.05) axis.set(1, 0, 0);
    h.w.copy(axis.normalize()).multiplyScalar(2 + 2 * Math.random());
    place(h); sundered.halves.push(h); sendOff(h, h.v, h.w, OUT_CUT);
    const parts = partsOf(stay);
    L.joints = parts[0]; L.pins.push(pinOf(keep, L.joints));
    h.by = heldBy(L.pins[L.pins.length - 1].bone);
    for (const cl of parts.slice(1)) shed(L, cl, pos, skel, h.v);
    L.sink = Math.min(L.sink ?? 0, sinkOf(L, keep));
    placeLive(L);
    for (let i = 0; i < 24; i++) { const p = tmp.copy(C).add(tmp2.set(rnd(0.8), rnd(0.8), rnd(0.8))); plane.projectPoint(p, p); fx.spawn({ kind: 4, x: p.x, y: p.y, z: p.z, vx: rnd(2.5), vy: 1 + Math.random() * 3, vz: rnd(2.5), life: 0.9 + 0.8 * Math.random(), size: [0.05 + 0.08 * Math.random(), 0.05], colour: [0.012, 0.01, 0.018], grav: -12, drag: 0.4, rot: Math.random() * TAU, spin: rnd(8) }); }
    lostIt();
    return 1;
  }
  /** Their Cleave, cut through him: says whether it took him apart. */
  /** Where a Cleave's sheet goes through him (its middle, the world), or null if it does not. */
  function through(sheet) {
    if (!body || !me.alive || (phase !== 'fight' && phase !== 'ally')) return null;
    body.root.updateMatrixWorld(true);
    const n = sheet.n, eye = sheet.eye;
    const mid = tmp2.copy(me.pos).setY(me.pos.y + me.height * 0.5).sub(eye), along = mid.length(), ang = Math.atan2(mid.dot(sheet.e2), mid.dot(sheet.e1));
    const lo = Math.min(0, sheet.theta) - 0.2, hi = Math.max(0, sheet.theta) + 0.2;
    if (along > sheet.reach + 4 || ang < lo || ang > hi) return null;
    const js = body.joints.map((nm) => body.at(nm, V())), sd = js.map((p) => n.dot(tmp.copy(p).sub(eye)));
    if (!sd.some((x) => x > 0.03) || !sd.some((x) => x < -0.03)) return null;
    const at = V(); let w = 0;
    js.forEach((p, i) => { const k = 1 / (0.05 + Math.abs(sd[i])); at.addScaledVector(p, k); w += k; });
    return at.divideScalar(w).addScaledVector(n, -n.dot(tmp.copy(at).sub(eye)));
  }
  /** The Shrine's Cleave through him: not taken apart, but a great wound, closing; and it hurts as a Cleave does. */
  function slashed(sheet) {
    const at = through(sheet); if (!at) return false;
    const on = onHim(sheet.n.clone(), at.clone()), g = Math.min(1, grave('shrine') * 1.3);
    woundAt(on.n, on.d, on.c, 0.5 * (0.4 + 0.6 * g), 0.3 * (1 + 1.3 * adapt.level('shrine')), g, 0);
    takes({ kind: 'shrine', amount: 300, at: sheet.eye.clone() });
    chips(at, tmp3.copy(sheet.n), Math.max(1, Math.round(10 * g)), false);
    return true;
  }
  // (`more`: what else is to be said of the blow it is, when it is another's and not theirs: who made it, and that
  // it is a thing he learns under another name)
  function sunder(sheet, kind = 'slash', amount = 480, more = null) {
    if (body && me.alive && sundered.on && sundered.mendFrom < 0) {
      const plane = new THREE.Plane(sheet.n.clone(), -sheet.n.dot(sheet.eye));
      // (what the cut goes through is thrown the way it came)
      const fling = sundered.at.clone().sub(sheet.eye).setY(0).normalize().multiplyScalar(4.5).setY(2.6);
      if (!(split(plane, { push: 0.9, slip: 2.4, bleed: 30, fling }) + cutLive(plane, fling))) return false;
      unshaken = Boolean(liveHalf()); takes({ kind, amount, at: sheet.eye.clone(), ...more }); unshaken = false;
      shake = Math.max(shake, 1); say('sever', { p: sundered.at.clone() });
      // (and he is the longer in pieces for it: what it cut goes out anew, from where it was)
      return true;
    }
    if (!body || !me.alive || sundered.on || (phase !== 'fight' && phase !== 'ally')) return false;
    const cutAt = through(sheet);
    if (!cutAt) return false;
    // (how grave it is, by what he knew of the Cleave when it struck him)
    const g = grave(kind);
    // (it hurts him as the Cleave does, so far as he has not learned it; brought down by it, he falls whole)
    unshaken = g >= 0.5; takes({ kind, amount, at: sheet.eye.clone(), ...more }); unshaken = false;
    if (!me.alive || (phase !== 'fight' && phase !== 'ally')) return true;
    // learned well enough, he is not taken apart: the cut is a wound across him, the shallower the more he knows
    if (g < 0.5) {
      const on = onHim(sheet.n.clone(), cutAt.clone());
      woundAt(on.n, on.d, on.c, 3, 0.22 * (1 + 2.2 * (1 - g * 3)), Math.min(1, g * 3.1), g < 0.1 ? 0.6 : 0);
      for (let i = 0; i < Math.round(40 * g); i++) { const p = tmp.copy(cutAt).add(tmp2.set(rnd(1.2), rnd(0.4), rnd(1.2))); fx.spawn({ kind: 4, x: p.x, y: p.y, z: p.z, vx: sheet.n.x * rnd(3), vy: 1 + Math.random() * 2, vz: sheet.n.z * rnd(3), life: 0.8 + 0.6 * Math.random(), size: [0.05 + 0.06 * Math.random(), 0.05], colour: [0.012, 0.01, 0.018], grav: -12, drag: 0.4, rot: Math.random() * TAU, spin: rnd(10) }); if (Math.random() < 0.25) fx.spawn({ kind: 4, x: p.x + rnd(0.3), y: p.y + rnd(0.3), z: p.z + rnd(0.3), vx: rnd(0.6), vy: 0.6 + Math.random() * 1.2, vz: rnd(0.6), life: 1.4 + Math.random(), size: [0.12, 0.22], colour: [0.01, 0.008, 0.016], alpha: 0.45, grav: 0.5, drag: 0.8, spin: rnd(3) }); }
      shake = Math.max(shake, 0.25 + 1.6 * g); punch = Math.max(punch, g);
      say(g > 0.2 ? 'sever' : 'deflect', { p: cutAt.clone() });
      return true;
    }
    sundered.grave = g; sundered.shred = false; sundered.hold = false; sundered.scars = new Set();
    // (and the less it does to him, the sooner he is whole again)
    sundered.quick = adapt.level(kind);
    body.root.updateMatrixWorld(true);
    const n = sheet.n, eye = sheet.eye;
    // (within the sweep of the cut, and no further than it reached)
    const mid = tmp2.copy(me.pos).setY(me.pos.y + me.height * 0.5).sub(eye), along = mid.length(), ang = Math.atan2(mid.dot(sheet.e2), mid.dot(sheet.e1));
    const lo = Math.min(0, sheet.theta) - 0.2, hi = Math.max(0, sheet.theta) + 0.2;
    if (along > sheet.reach + 4 || ang < lo || ang > hi) return false;
    const names = body.joints, js = names.map((nm) => body.at(nm, V())), sd = js.map((p) => n.dot(tmp.copy(p).sub(eye)));
    const above = sd.filter((x) => x > 0.03).length, below = sd.filter((x) => x < -0.03).length;
    if (!above || !below) return false;
    const plane = new THREE.Plane(n.clone(), -n.dot(eye));
    // (where it goes through him: the middle of his joints nearest it)
    const at = V(); let w = 0;
    js.forEach((p, i) => { const k = 1 / (0.05 + Math.abs(sd[i])); at.addScaledVector(p, k); w += k; });
    at.divideScalar(w); plane.projectPoint(at, at);
    sundered.at.copy(at); sundered.rest = onHim(n.clone(), at.clone());
    // the two halves: whichever stands on both his feet stays standing; the other falls (both, if it went down between them)
    const feetIdx = ['LFoot', 'RFoot'].map((nm) => names.indexOf(nm));
    const feetSide = feetIdx.map((i) => Math.sign(sd[i]));
    const down = V(0, -1, 0), slope = down.clone().addScaledVector(n, -n.dot(down));
    const slopeOk = slope.lengthSq() > 0.04; if (slopeOk) slope.normalize();
    // (how he was going when it took him, and the way the cut came, from whoever made it out through him: what is cut
    // off him goes with both. In the air, or going fast, nothing of him is left standing)
    const wasGoing = going.clone().clampLength(0, 26), inAir = Boolean(air2) || aloft || rootY - ground(me.pos.x, me.pos.z) > 0.8, sped = Math.hypot(wasGoing.x, wasGoing.z);
    const way = at.clone().sub(eye); way.y *= 0.3; way.normalize();
    sundered.drop = 0;
    // (the part that is still him: the one with his feet under it; cut down between them, the greater)
    const hipsAt = sd[names.indexOf('Hips')], liveSide = Math.abs(hipsAt) >= 0.14 ? Math.sign(hipsAt) : above >= below ? 1 : -1;
    void inAir; void sped;
    sundered.halves = [1, -1].map((sg) => {
      const keep = sg > 0 ? plane.clone() : plane.clone().negate();
      const seam = { v: new THREE.Vector4(keep.normal.x, keep.normal.y, keep.normal.z, keep.constant), k: sundered.seamK };
      sundered.skel ??= body.freeze();
      const live = sg === liveSide;
      const piece = body.piece([keep.clone()], seam, true, live ? body.skeleton : sundered.skel);
      scene.add(piece);
      // (what the cut goes through the very middle of is his still)
      const mine2 = js.map((p, i) => ((Math.abs(sd[i]) < 0.14 ? liveSide : Math.sign(sd[i])) === sg ? i : -1)).filter((i) => i >= 0);
      const C = V(); for (const i of mine2) C.add(js[i]); C.divideScalar(Math.max(1, mine2.length));
      const stands = false;
      const out = keep.normal.clone();
      const h = { piece, base: keep, seam, joints: mine2, C, P: V(), Q: new THREE.Quaternion(), v: V(), w: V(), stands, P0: V(), Q0: new THREE.Quaternion(), rest: 0, live, pins: live ? [pinOf(keep, mine2)] : null };
      if (!live) {
        // (thrown: as he was going, and the way the cut came, and off along the cut a little apart, and up, turning
        // over the way it goes. Half as hard, if he has learned something of it)
        const k = g < 1 ? 0.5 : 1;
        h.v.copy(wasGoing).multiplyScalar(0.9).addScaledVector(way, (5 + 4 * Math.random()) * k).addScaledVector(out, (1 + 1.4 * Math.random()) * k);
        if (slopeOk) h.v.addScaledVector(slope, 1.6 * k);
        h.v.y += (2.4 + 2.6 * Math.random()) * k;
        const axis = V(0, 1, 0).cross(h.v); if (axis.lengthSq() < 0.05) axis.set(0, 1, 0).cross(out); if (axis.lengthSq() < 0.05) axis.set(1, 0, 0);
        h.w.copy(axis.normalize()).multiplyScalar(Math.min(7, 1.4 + 0.22 * h.v.length() + Math.random()));
      }
      return h;
    });
    body.mesh.visible = false;
    sundered.on = true; sundered.t = 0; sundered.mendFrom = -1; sundered.seamK.value = 0;
    // (what lies on his side of the cut and is joined to him no longer is not his)
    {
      const L = liveHalf(), parts = partsOf(L.joints), off = sundered.halves.find((h) => !h.live);
      if (parts.length > 1) { L.joints = parts[0]; L.pins = [pinOf(L.base, L.joints)]; for (const cl of parts.slice(1)) shed(L, cl, js, sundered.skel, off.v); }
      off.by = heldBy(L.pins[0].bone);
      L.sink = sinkOf(L, L.base);
      placeLive(L);
    }
    // (and what is off him is thrown, by the law of his pieces: harder than it fell, for it does not fall)
    for (const h of sundered.halves) if (!h.live && h.t0 === undefined) sendOff(h, h.v.clone().multiplyScalar(CUT_THROW), h.w, OUT_CUT);
    // (he does not stop for it: only what he was doing with what he has lost is over; and he is at them again at once)
    lostIt();
    if (!act && !air2 && !aloft) begin(sense.dist < 6.5 ? 'swing' : 'burst');
    // (what comes out of him where he is cut: red, and dark)
    for (let i = 0; i < Math.round(30 * g); i++) {
      const p = tmp.copy(at).add(tmp2.set(rnd(1.4), rnd(0.5), rnd(1.4))); plane.projectPoint(p, p);
      const o = (i % 2 ? 1 : -1) * (1 + Math.random() * 3);
      fx.spawn({ kind: 4, x: p.x, y: p.y, z: p.z, vx: n.x * o + rnd(1.5), vy: n.y * o + 1 + Math.random() * 3, vz: n.z * o + rnd(1.5), life: 0.9 + 0.8 * Math.random(), size: [0.05 + 0.08 * Math.random(), 0.05], colour: i % 3 ? [0.012, 0.01, 0.018] : [0.012, 0.01, 0.018], grav: -12, drag: 0.4, rot: Math.random() * TAU, spin: rnd(10) });
    }
    shake = Math.max(shake, 0.5 + 0.6 * g); punch = Math.max(punch, 0.6 * g);
    say('sever', { p: at.clone() });
    return true;
  }

  // ---- the Shrine's quick cuts through him, one after another: cut as the Cleave cuts, but fast, and what is cut
  // off is cut again where it falls; then he is put together, quickly ----
  // (how many cuts go through him before he is put together, at each step he has taken toward the Cleave; how long
  // between them; and how many pieces of him there may be at most)
  const SHRINE_CUTS = [7, 3, 0, 0, 0], CUT_EVERY = 0.22, PIECES = 10;
  // The walk. Three steps toward the Shrine taken, he no longer comes apart in it, and from then on, the fourth step
  // taken too, there is one thing every Shrine still does: he walks through it. Once to a Shrine, the quick or the slow: the world all but stops, the
  // day goes out to black and a dark red, he stands pale in it and comes on at a walk, straight at whoever cast it,
  // unhurried, the cuts landing on him and closing as fast as they land; the cuts in the air are drawn faint for as
  // long, so that he is what is looked at; and each footfall, and the worst of the cuts, is a frame of two inks. At
  // the end of it he is on them. (`march`: read by main.js for the Shrine's cuts, `marching`.)
  const MARCH = { lasts: 7, pace: 0.3, speed: 3.6, near: 5.5 };
  // (the Shrine in either of its kinds, the quick and the slow: where it stands, told each frame it does (`domainAt`). The walk is in both.)
  let domAt = null, domR = 0, domFor = 0;
  const inDomain = () => domFor > 0 && domAt && Math.hypot(me.pos.x - domAt.x, me.pos.z - domAt.z) < domR;
  // (`last`: how far into its end it is, 0 to 1: the world goes slower yet as he comes near, or as the walk runs out; `hold`: how long that is held after it ends, before the world is let go)
  const march = { on: false, done: false, t: 0, k: 0, step: 0, cut: 0, away: 0, tear: 0, idle: 0, last: 0, hold: 0, leapt: false };
  // (the rents the cuts make in him as he walks: eight at once at most, each where he stood (mahoraga-body.js `uTears`),
  // open in a twentieth of a second and closed again half a second after it was made)
  // (between which of his joints, and how far off the line between them: his trunk is broad, his limbs are not)
  const TEAR_AT = [['Spine', 'Upper', 0.15], ['Spine', 'Upper', 0.15], ['Chest', 'Upper', 0.17], ['Hips', 'Spine', 0.13], ['LArm', 'LFore', 0.04], ['RArm', 'RFore', 0.04], ['LFore', 'LHand', 0.03], ['RFore', 'RHand', 0.03], ['LUpLeg', 'LLeg', 0.05], ['RUpLeg', 'RLeg', 0.05], ['Neck', 'Head', 0.05]], TEAR_LASTS = 0.5;
  const tears = Array.from({ length: 8 }, () => ({ t: 9, p: V(), w: V(0, 1, 0), long: 2, r: 0 }));
  function tearNow() {
    // (?notears, for the tools: he is looked at walking with none)
    if (location.search.includes('notears')) return;
    const tr = tears.reduce((a, c) => (c.t > a.t ? c : a)), [ja, jb, off] = TEAR_AT[Math.floor(Math.random() * TEAR_AT.length)], A = REST[ja], B = REST[jb];
    if (!A || !B) return;
    const at = tmp.copy(A).lerp(B, Math.random());
    const big = Math.random() < 0.3;
    // (on his skin, not in the middle of him: before him or behind, out from the line of the bone by about how thick he is
    // there; a rent runs along his skin, and a hole goes straight through him, front to back)
    const deep = off > 0.1 ? 0.12 : off + 0.015, side = Math.random() < 0.7 ? 1 : -1;
    tr.t = 0; tr.p.set(at.x + rnd(off), at.y + rnd(off * 0.6), at.z + side * deep);
    if (big) tr.w.set(rnd(0.15), rnd(0.15), 1).normalize(); else tr.w.set(Math.random() - 0.5, (Math.random() - 0.5) * 1.4, 0).normalize();
    tr.long = big ? 5 : 3 + 3.5 * Math.random(); tr.r = big ? 0.05 + 0.04 * Math.random() : 0.028 + 0.02 * Math.random();
  }
  function tearsFrame(o) {
    for (let i = 0; i < 8; i++) {
      const tr = tears[i];
      const k = tr.t >= TEAR_LASTS ? 0 : Math.min(1, tr.t / 0.04) * (1 - smooth(tr.t, 0.24, TEAR_LASTS));
      o.uTears.value[i].set(tr.p.x, tr.p.y, tr.p.z, tr.r * k); o.uTearW.value[i].set(tr.w.x, tr.w.y, tr.w.z, tr.long);
    }
  }
  // The eye, while he walks: taken, as a film takes it. Three or so pictures to a walk, a couple of seconds each, cut
  // from one to the next; which, and from which side, and how near the lens, by chance each time: the two of them
  // from the side and far off, him from before and below, over the shoulder of whoever cast it, from high over both,
  // his face, and over his own shoulder at them. One is only taken if the eye there is in nothing built, nothing
  // built stands between it and what it looks at, and the ground does not; else its other side is tried, then
  // another picture; with none to be had the eye is left whoever plays' own.
  const CAMS = ['profile', 'front', 'shoulder', 'high', 'face', 'behind'], CAM_ZOOM = { profile: [-6, -2], front: [-2, 2], shoulder: [-1, 3], high: [-4, 0], face: [1, 4], behind: [-2, 2] };
  const cam = { order: [], t: 0, kind: null, side: 1, zoom: 8, ok: false, shots: 0, live: false }, camE = V(), camT = V();
  function camAt(kind, side, T, eye, tgt) {
    const m = me.pos, y = T.p, dx = y.x - m.x, dz = y.z - m.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, sx = -fz * side, sz = fx * side, mx = (m.x + y.x) / 2, mz = (m.z + y.z) / 2;
    // (He is near six metres tall: what the eye looks at is his chest and his head, by his own height, and it stands
    // far enough off for both to be in it. `chest`, `head`: how high those are.)
    const H = me.height, chest = m.y + H * 0.72, head = m.y + H * 0.9;
    if (kind === 'profile') { const off = d * 0.55 + 11; eye.set(mx + sx * off, m.y + H * 0.6, mz + sz * off); tgt.set(mx, m.y + H * 0.62, mz); }
    else if (kind === 'front') { eye.set(m.x + fx * 9 + sx * 1.6, m.y + 1.4, m.z + fz * 9 + sz * 1.6); tgt.set(m.x, chest + 0.3, m.z); }
    else if (kind === 'shoulder') { eye.set(y.x + fx * 4.6 + sx * 1.9, y.y + 2.1, y.z + fz * 4.6 + sz * 1.9); tgt.set(m.x, chest, m.z); }
    else if (kind === 'high') { eye.set(mx + sx * 8 + fx * 3, m.y + H + 7, mz + sz * 8 + fz * 3); tgt.set(m.x + (mx - m.x) * 0.5, m.y + H * 0.55, m.z + (mz - m.z) * 0.5); }
    else if (kind === 'face') { eye.set(m.x + fx * 6.4 - sx * 1.3, head - 0.6, m.z + fz * 6.4 - sz * 1.3); tgt.set(m.x, chest + 0.55, m.z); }
    else { eye.set(m.x - fx * 7 + sx * 2.6, head + 0.5, m.z - fz * 7 + sz * 2.6); tgt.set(y.x, y.y + 1.6, y.z); }
    eye.y = Math.max(eye.y, ground(eye.x, eye.z) + 0.8);
  }
  function camClear(eye, tgt, strict) {
    const way = tmp3.copy(eye).sub(tgt), far = way.length();
    if (far < 1) return false;
    // (the ground between: looked for along the way)
    for (let i = 1; i < 8; i++) { const u = i / 8, x = tgt.x + (eye.x - tgt.x) * u, z = tgt.z + (eye.z - tgt.z) * u; if (ground(x, z) > tgt.y + (eye.y - tgt.y) * u - 0.35) return false; }
    if (!ruin) return true;
    // (in nothing built, always; and nothing built between, if such a place can be had: in a Shrine what was built is in the air in pieces, and with
    // none clear the eye still comes in past whatever is in its way, as it does for whoever plays: main.js)
    if (ruin.touches?.(eye, 0.8)) return false;
    return !strict || ruin.ray(tgt, way.divideScalar(far), far + 0.8) === null;
  }
  /** The eye's picture this frame (into `view`). Says whether it has one. */
  function marchCam(realDt) {
    const T = target(); if (!T) return false;
    cam.t -= realDt;
    if ((cam.t <= 0 && march.on) || cam.kind === null) {
      cam.ok = false; cam.t = 2.0 + 0.6 * Math.random();
      const side0 = Math.random() < 0.5 ? 1 : -1;
      for (const strict of [true, false]) for (let k = 0; k < cam.order.length && !cam.ok; k++) for (const side of [side0, -side0]) {
        if (cam.ok) break;
        camAt(cam.order[k], side, T, camE, camT);
        if (!camClear(camE, camT, strict)) continue;
        cam.kind = cam.order[k]; cam.side = side; cam.ok = true; cam.shots++;
        const z = CAM_ZOOM[cam.kind]; cam.zoom = z[0] + (z[1] - z[0]) * Math.random();
        cam.order.splice(k, 1); if (!cam.order.length) cam.order = CAMS.filter((c) => c !== cam.kind);
        // (a cut: the eye is there at once, not carried there through whatever stands between)
        view.eye.copy(camE); view.target.copy(camT); view.k = 1; view.loose = true; cam.live = true;
        break;
      }
      if (!cam.ok) cam.kind = 'none';
    }
    if (!cam.ok) return false;
    camAt(cam.kind, cam.side, T, camE, camT);
    view.eye.lerp(camE, Math.min(1, realDt * 6)); view.target.lerp(camT, Math.min(1, realDt * 6));
    // (something built come to where the eye is, as what the Shrine has cut flies about: another picture)
    if (ruin?.touches?.(view.eye, 0.5)) { cam.bad = (cam.bad ?? 0) + realDt; if (cam.bad > 0.12) { cam.t = 0; cam.bad = 0; } } else cam.bad = 0;
    // (drawn in a little, all through each)
    cam.zoom += realDt * 0.35;
    return true;
  }
  function marchFrame(realDt, live) {
    for (const tr of tears) tr.t += realDt;
    // (a Shrine gone a while: the next one has its walk)
    if (domFor <= 0) { march.away += realDt; if (march.away > 2) { march.done = false; march.leapt = false; } } else march.away = 0;
    if (!march.on) {
      // (the end of it is held a moment, slowest of all, he already on his way; then the world is let go, quickly)
      if (march.hold > 0) march.hold -= realDt; else { march.k = Math.max(0, march.k - realDt * 2.2); march.last = Math.max(0, march.last - realDt * 2.5); }
      // (Owed to every Shrine from his third step toward it on, the fourth too. And it waits its turn: whatever he is
      // doing is done first, to its end. A blow is not broken off for it, nor a string of them between one and the
      // next, nor the moment he stands planted after one: he has done nothing for a little while when it begins.)
      march.idle = act || air2 || aloft ? 0 : march.idle + realDt;
      const T = live && !march.done && inDomain() && adapt.level('shrine') >= 3 && !sundered.on && march.idle > 0.25 && !seizedBy ? target() : null;
      // (Too near them for a walk, which is where he mostly is: he goes back from them in one leap first, once, as far
      // as the Shrine has room for; and the walk begins when he has landed.)
      if (T && !march.leapt && Math.hypot(T.p.x - me.pos.x, T.p.z - me.pos.z) <= MARCH.near + 2) {
        march.leapt = true;
        let dx = me.pos.x - T.p.x, dz = me.pos.z - T.p.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
        let best = null, room = -1;
        for (const a of [0, 0.7, -0.7, 1.4, -1.4, 2.4, -2.4, Math.PI]) {
          const c = Math.cos(a), s2 = Math.sin(a), x = T.p.x + (dx * c - dz * s2) * 16, z = T.p.z + (dx * s2 + dz * c) * 16;
          const inside = domR - Math.hypot(x - domAt.x, z - domAt.z), fits = Math.hypot(x - world.home[0], z - world.home[1]) < world.edge - 4 && Math.abs(ground(x, z) - me.pos.y) < 4 && !ruin?.touches?.(tmp.set(x, ground(x, z) + 2.5, z), 2.2);
          if (fits && inside > 3 && inside > room) { room = inside; best = [x, z]; if (a === 0) break; }
        }
        if (best) { leapTo(V(best[0], 0, best[1]), 0.85); march.idle = 0; return; }
      }
      if (T && Math.hypot(T.p.x - me.pos.x, T.p.z - me.pos.z) > MARCH.near + 2) { march.on = true; march.t = 0; march.last = 0; march.hold = 0; inkFor = 0; cam.order = CAMS.slice().sort(() => Math.random() - 0.5); cam.kind = null; cam.t = 0; cam.shots = 0; march.step = 0.25; march.cut = 0.5; white = Math.max(white, 0.3); shake = Math.max(shake, 0.9); punch = Math.max(punch, 0.8); say('sever', { p: me.pos.clone() }); }
      return;
    }
    march.t += realDt; march.k = Math.min(1, march.k + realDt * 2.4);
    const T = target(), far = T ? Math.hypot(T.p.x - me.pos.x, T.p.z - me.pos.z) : 0;
    march.last = Math.max(march.last, smooth(march.t, MARCH.lasts - 1.9, MARCH.lasts), T ? 1 - smooth(far, MARCH.near, MARCH.near + 3.5) : 0);
    // (each footfall: the ground shakes, and one frame in two inks; and now and again the worst of the cuts, drawn across him)
    march.step -= realDt; march.cut -= realDt; march.tear -= realDt;
    // (rents in him, one after another, fast)
    if (march.tear <= 0) { march.tear = 0.06 + 0.07 * Math.random(); tearNow(); }
    if (march.step <= 0) { march.step = 0.78; shake = Math.max(shake, 0.55); punch = Math.max(punch, 0.35); say('step', { p: me.pos.clone(), w: 1.4, wet: false }); }
    if (march.cut <= 0) {
      march.cut = 0.16 + 0.22 * Math.random();
      const p = tmp.set(me.pos.x + rnd(0.9), me.pos.y + 0.8 + 4.6 * Math.random(), me.pos.z + rnd(0.9)), n = tmp2.set(Math.random() - 0.5, (Math.random() - 0.5) * 1.3, Math.random() - 0.5).normalize();
      const along = tmp3.crossVectors(n, Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize();
      for (let i = 0; i <= 22; i++) fx.spawn({ kind: 3, x: p.x + along.x * (i / 22 - 0.5) * 3.4, y: p.y + along.y * (i / 22 - 0.5) * 3.4, z: p.z + along.z * (i / 22 - 0.5) * 3.4, life: 0.2, size: [0.4, 0.07], colour: i % 3 ? [1, 0.14, 0.1] : [1, 0.96, 0.9] });
      for (let i = 0; i < 5; i++) fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: n.x * 5 + rnd(3), vy: 2 + 3 * Math.random(), vz: n.z * 5 + rnd(3), life: 0.5 + 0.4 * Math.random(), size: [0.09, 0.03], colour: [0.75, 0.04, 0.05], grav: -12, drag: 0.6 });
      wound = Math.min(1, wound + 0.05); heal = 1;
    }
    // (an instant the world is held still in, as the slow Shrine's cuts hold it, is not the end of it)
    if (march.t >= MARCH.lasts || !inDomain() || !T || far < MARCH.near || sundered.on || seizedBy) {
      march.on = false; march.done = true; march.last = 1; march.hold = 0.55;
      // (the end of it: white, a frame, and he is on them)
      white = Math.max(white, 0.45); shake = Math.max(shake, 1.2); punch = Math.max(punch, 1);
      // (and not near enough yet: the rest of the way at once)
      if (live && T && far > NEAR + BURST.least && inDomain() && !sundered.on && !seizedBy && !act) begin('burst');
    }
  }
  let shrineAt = null, shrineR = 0, shrineFor = 0, shredCool = 0, shredNext = 0, shredLeft = 0;
  /** The Shrine stands about C, so wide (domain.js, while it cuts): told each frame it does. */
  function shrine(C, R) { shrineAt = C; shrineR = R; shrineFor = 0.15; }
  const inShrine = () => shrineFor > 0 && shrineAt && Math.hypot(me.pos.x - shrineAt.x, me.pos.z - shrineAt.z) < shrineR;
  const Mi = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), dC = new THREE.Vector3();
  /** He is in pieces from now on: to begin with, one piece, all of him, held as he stands. */
  function toPieces(shadow) {
    body.root.updateMatrixWorld(true);
    const seam = { v: new THREE.Vector4(0, 1, 0, 1e4), k: sundered.seamK };
    sundered.skel ??= body.freeze();
    const piece = body.piece([], seam, shadow, sundered.skel);
    scene.add(piece);
    const joints = piece.userData.joints.map((_, i) => i), C = V(); for (const i of joints) C.add(piece.userData.joints[i]); C.divideScalar(joints.length);
    const feetIdx = ['LFoot', 'RFoot'].map((nm) => body.joints.indexOf(nm));
    sundered.feet = feetIdx;
    const inAir = Boolean(air2) || aloft || rootY - ground(me.pos.x, me.pos.z) > 0.8;
    sundered.drop = inAir ? ground(me.pos.x, me.pos.z) - rootY : 0;
    sundered.halves = [{ piece, bases: [], seam, joints, C, P: V(), Q: new THREE.Quaternion(), v: going.clone().clampLength(0, 20), w: V(), stands: !inAir, P0: V(), Q0: new THREE.Quaternion(), rest: 0 }];
    place(sundered.halves[0]);
    body.mesh.visible = false;
    sundered.on = true; sundered.t = 0; sundered.mendFrom = -1; sundered.seamK.value = 0; sundered.rest = null; sundered.quick = 0; sundered.wasMend = false; sundered.hold = false; sundered.scars = new Set();
    sendOff(sundered.halves[0], inAir ? sundered.halves[0].v : V(), V(), OUT_SHRED);
    sundered.at.copy(me.pos).setY(me.pos.y + me.height * 0.5);
    act = null; air2 = null; aloft = false; slide.on = false; letGo(); dropJuggle(); vel.set(0, 0, 0); going.set(0, 0, 0);
  }
  /**
   * A cut along `plane` (the world) through whatever of him it meets, where each piece of him is now: each it goes
   * through is two, one each side of it, and they come apart along it as the Cleave's halves do; the one with his
   * feet under it stands. Says how many it went through.
   */
  function split(plane, { push = 1, slip = 2.2, bleed = 18, fling = null } = {}) {
    let n = 0;
    const down = V(0, -1, 0), slope = down.clone().addScaledVector(plane.normal, -plane.normal.dot(down));
    const slopeOk = slope.lengthSq() > 0.04; if (slopeOk) slope.normalize();
    for (const h of sundered.halves.slice()) {
      if (h.live || h.orbit || h.back >= 0) continue;
      if (sundered.halves.length >= PIECES) break;
      if ((h.bases ?? [h.base]).length >= PIECE_PLANES) continue;
      // (the cut, as it lies on the piece as he stood when he was taken apart. A piece cut off him this very frame
      // has not been put anywhere yet: it is where it was cut)
      if (!h.M) place(h);
      Mi.copy(h.M).invert();
      const local = plane.clone().applyMatrix4(Mi), J = h.piece.userData.joints;
      const a = h.joints.filter((i) => local.distanceToPoint(J[i]) > 0.02), b = h.joints.filter((i) => local.distanceToPoint(J[i]) < -0.02);
      if (!a.length || !b.length) continue;
      n++;
      scene.remove(h.piece); h.piece.userData.dispose();
      const at = sundered.halves.indexOf(h); sundered.halves.splice(at, 1);
      const cut = {};
      for (const [sg, joints] of [[1, a], [-1, b]]) {
        const keep = sg > 0 ? local.clone() : local.clone().negate(), bases = [...(h.bases ?? [h.base]), keep];
        const piece = body.piece(bases, h.seam, false, h.skel ?? sundered.skel, partOf(h));
        scene.add(piece);
        const C = V(); for (const i of joints) C.add(J[i]); C.divideScalar(joints.length);
        // (where it is is where the piece it was cut from was: only the point it turns about is its own)
        dC.copy(h.C).sub(C);
        const P = h.P.clone().add(dC).sub(dC.clone().applyQuaternion(h.Q));
        const stands = h.stands && sundered.feet.every((f) => joints.includes(f));
        const out = plane.normal.clone().multiplyScalar(sg);
        const c = { piece, bases, base: keep, seam: h.seam, joints, C, P, Q: h.Q.clone(), v: h.v.clone().multiplyScalar(0.3), w: h.w.clone().multiplyScalar(0.5), stands, P0: V(), Q0: new THREE.Quaternion(), rest: 0, skel: h.skel, by: h.by, cut, part: h.part, root: h.root, seamLocal: h.seamLocal, crumble: h.crumble, s: h.s };
        if (!stands) {
          // (off along the cut and down it, a little apart, and over, away from it)
          c.v.addScaledVector(slopeOk ? slope : out, slopeOk ? slip : 0.5).addScaledVector(out, push);
          const axis = V(0, 1, 0).cross(out); if (axis.lengthSq() < 0.05) axis.set(0, 1, 0).cross(slopeOk ? slope : V(1, 0, 0));
          c.w.addScaledVector(axis.normalize(), 1.2 + Math.random() * 1.6);
          // (the Shrine's cuts never throw it hard, nor up: what they cut falls off him. A Cleave's throws it the way it came)
          if (fling) c.v.add(fling);
          if (c.v.length() > (fling ? 10 : 4)) c.v.setLength(fling ? 10 : 4);
          c.v.y = Math.min(c.v.y, fling ? 4.5 : 1.2);
          if (c.w.length() > 3.5) c.w.setLength(3.5);
        }
        place(c);
        sundered.halves.push(c);
        sendOff(c, c.v, c.w, fling ? OUT_CUT : OUT_SHRED);
      }
      // (what comes out of him where he is cut)
      const mid = V(); for (const i of h.joints) mid.add(J[i]); mid.divideScalar(h.joints.length).applyMatrix4(h.M); plane.projectPoint(mid, mid);
      for (let i = 0; i < bleed; i++) { const p = tmp.copy(mid).add(tmp2.set(rnd(0.9), rnd(0.4), rnd(0.9))); plane.projectPoint(p, p); const o = (i % 2 ? 1 : -1) * (1 + Math.random() * 3), nn = plane.normal; fx.spawn({ kind: 4, x: p.x, y: p.y, z: p.z, vx: nn.x * o + rnd(1.5), vy: nn.y * o + 1 + Math.random() * 3, vz: nn.z * o + rnd(1.5), life: 0.8 + 0.7 * Math.random(), size: [0.05 + 0.08 * Math.random(), 0.05], colour: i % 3 ? [0.012, 0.01, 0.018] : [0.012, 0.01, 0.018], grav: -12, drag: 0.4, rot: Math.random() * TAU, spin: rnd(10) }); if (Math.random() < 0.25) fx.spawn({ kind: 4, x: p.x + rnd(0.3), y: p.y + rnd(0.3), z: p.z + rnd(0.3), vx: rnd(0.6), vy: 0.6 + Math.random() * 1.2, vz: rnd(0.6), life: 1.4 + Math.random(), size: [0.12, 0.22], colour: [0.01, 0.008, 0.016], alpha: 0.45, grav: 0.5, drag: 0.8, spin: rnd(3) }); }
    }
    return n;
  }
  /** One of the Shrine's cuts through him, wherever it falls on what is left of him. */
  function shrineCut() {
    // (through a piece of him, somewhere along it, at any slant)
    const h = sundered.halves[Math.floor(Math.random() * sundered.halves.length)];
    const J = h.piece.userData.joints, j = J[h.joints[Math.floor(Math.random() * h.joints.length)]];
    const p = j.clone().applyMatrix4(h.M).add(tmp.set(rnd(0.35), rnd(0.35), rnd(0.35)));
    const n = V(Math.random() - 0.5, (Math.random() - 0.5) * 1.6, Math.random() - 0.5).normalize();
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, p);
    const cut = split(plane, { push: 0.8, slip: 2.6, bleed: 7 });
    if (cut) {
      // (the line of it, drawn across him, red and white)
      const along = V().crossVectors(n, Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize();
      for (let i = 0; i <= 24; i++) { const q = tmp.copy(p).addScaledVector(along, (i / 24 - 0.5) * 3.2); fx.spawn({ kind: 3, x: q.x, y: q.y, z: q.z, life: 0.22, size: [0.35, 0.08], colour: i % 3 ? [1, 0.18, 0.12] : [1, 0.95, 0.9] }); }
      takes({ kind: 'shrine', amount: 28, at: p.clone() });
      shake = Math.max(shake, 0.35); if (Math.random() < 0.6) say('break', { p: p.clone() });
    }
    return cut;
  }
  /** Each frame in the Shrine: cut, and cut again, and once it is done (or he is out of it) put together. */
  function shrineFrame(dt) {
    const lvS = Math.min(4, adapt.level('shrine'));
    if (!sundered.on) {
      if (!SHRINE_CUTS[lvS] || shredCool > 0 || !inShrine()) return;
      toPieces(false);
      sundered.shred = true; sundered.grave = 1; sundered.hold = true;
      shredLeft = SHRINE_CUTS[lvS]; shredNext = 0;
      say('sever', { p: sundered.at.clone() });
    }
    if (!sundered.shred || sundered.mendFrom >= 0) return;
    shredNext -= dt;
    if (shredLeft > 0 && inShrine() && shredNext <= 0) { shredNext = CUT_EVERY * (0.6 + 0.8 * Math.random()); if (shrineCut()) shredLeft--; else shredLeft -= 0.5; }
    // (no more to come: a breath, and he is put together, quickly)
    if ((shredLeft <= 0 || !inShrine()) && sundered.hold) { sundered.hold = false; shredCool = 1.55; }
  }
  // ---- put together ----
  const Mt = new THREE.Matrix4(), Mti = new THREE.Matrix4(), Mb = new THREE.Matrix4(), Pt = new THREE.Vector3(), Qt = new THREE.Quaternion(), St = new THREE.Vector3(), Qi = new THREE.Quaternion();
  const Qa = new THREE.Quaternion(), wAx = V(), Pt2 = V(), plSeam = new THREE.Plane();
  let liveSkin = null;
  /** What part of him a piece is drawn with, for one cut from it to be drawn with the same (or nothing: all he was). */
  function partOf(h) { const u = h.piece.userData.part; return u && (u.uPartOff.value || u.uPartOnly.value) ? { off: u.uPartOff.value, only: u.uPartOnly.value } : null; }
  /** A piece of him sent off by the law of his pieces: from where it is now, going so (m/s) and turning so (rad/s), its way out so long (s). */
  function sendOff(h, v, w, out) {
    h.t0 = sundered.t; h.out = Math.max(0.25, out);
    (h.Ps ??= V()).copy(h.P); (h.Qs ??= new THREE.Quaternion()).copy(h.Q);
    (h.v0 ??= V()).copy(v); (h.w0 ??= V()).copy(w);
    h.v.copy(v); h.w.copy(w); h.back = -1; h.on = false; h.stopped = false; h.orbit = null; h.sStop = h.s ?? 1;
  }
  /**
   * Where a piece is on its way out, so long (s) after it was sent: its speed falling evenly from what it was sent at
   * to nothing at the end of it, where it is at rest; and its turning slowing so. Crumbling, smaller as it goes.
   */
  function goneOut(h, tau) {
    tau = Math.min(tau, h.out);
    const f = tau - (tau * tau) / (2 * h.out);
    h.P.copy(h.Ps).addScaledVector(h.v0, f);
    h.Q.copy(h.Qs); const wl = h.w0.length(); if (wl > 1e-4) h.Q.premultiply(Qa.setFromAxisAngle(wAx.copy(h.w0).divideScalar(wl), wl * f));
    h.v.copy(h.v0).multiplyScalar(1 - tau / h.out);
    if (h.crumble) { const k = tau / h.out; h.s = 1 - h.crumble * CRUMBLE * k * (2 - k); }
  }
  /** A piece turns back: from where it hangs; with a part of him still him, its bones its own from now (they go from how they were to his as they are). */
  function homeSetup(h) {
    const S2 = sundered, L = liveHalf();
    h.P0.copy(h.P); h.Q0.copy(h.Q); h.on = false; h.sStop = h.s ?? 1;
    const bases = h.bases ?? (h.base ? [h.base] : []);
    h.edge = h.root ? h.root.clone() : bases.length ? bases[bases.length - 1].projectPoint(h.C, V()) : h.C.clone();
    if (L && h.by && !h.own) {
      const from = h.skel ?? S2.skel;
      h.from = from; h.own = new THREE.Skeleton(from.bones, from.boneInverses); h.own.update = () => {};
      h.own.boneMatrices.set(from.boneMatrices.subarray(0, h.own.boneMatrices.length));
      h.piece.skeleton = h.own;
    }
    if (S2.mendFrom < 0) S2.mendFrom = S2.t;
    S2.scars ??= new Set();
    if (!S2.wasMend) { S2.wasMend = true; say('mend', { p: S2.at.clone(), big: 0.9 }); say('notch', { p: me.pos }); }
  }
  /** Shadow between a piece and where it goes: reaching out to it before it stirs, drawn in with it as it comes. */
  function threads(h, e, dt, to) {
    // (a piece with no joint of his in it, as a sliver cut off a piece already cut may be, has nowhere to draw one from:
    // it threw here, and stopped the frame, with him cut over and over while his wheel was carried for him)
    if (e >= 1 || !h.joints.length || Math.random() > (e > 0 ? 75 : 26) * dt) return;
    const j = h.piece.userData.joints[h.joints[Math.floor(Math.random() * h.joints.length)]], p = tmp.copy(j).applyMatrix4(h.M), T = 0.22 + 0.2 * Math.random();
    const a = e > 0 ? p : to, b = e > 0 ? to : p;
    fx.spawn({ kind: 4, x: a.x + rnd(0.15), y: a.y + rnd(0.15), z: a.z + rnd(0.15), vx: (b.x - a.x) / T, vy: (b.y - a.y) / T, vz: (b.z - a.z) / T, life: T, size: [0.07, 0.05], colour: [0.015, 0.012, 0.02], alpha: 0.8, drag: 0.1, spin: rnd(4) });
  }
  /** A piece has come to where it was cut from: light along the cut, a little of the dark thrown out of it, and it is heard. */
  function joined(h, scar) {
    const S2 = sundered, bases = h.bases ?? [h.base];
    const at = tmp2.copy(h.edge).applyMatrix4(h.M).clone(), n = h.seamLocal ? plSeam.copy(h.seamLocal).applyMatrix4(h.M).normal.clone() : bases.length && bases[0] ? new THREE.Plane().copy(bases[bases.length - 1]).applyMatrix4(h.M).normal : V(0, 1, 0);
    // (the cut itself, on him: a thread of gold, closing. One for each cut, however many pieces it made)
    const key = h.cut ?? h;
    if (scar && S2.scars && !S2.scars.has(key)) { S2.scars.add(key); const on = onHim(n.clone(), at.clone()); woundAt(on.n, on.d, on.c, h.joints.length > 14 ? 3 : 0.3 + 0.035 * h.joints.length, 0.5, 0.3, 1); }
    const side = V().crossVectors(n, Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), up = V().crossVectors(side, n), wide = Math.min(1.5, 0.25 + 0.05 * h.joints.length) * S;
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * TAU, c = Math.cos(a), s = Math.sin(a), r = wide * (0.5 + 0.5 * Math.random());
      fx.spawn({ kind: 3, x: at.x + (side.x * c + up.x * s) * r, y: at.y + (side.y * c + up.y * s) * r, z: at.z + (side.z * c + up.z * s) * r, vx: (side.x * c + up.x * s) * 2.5, vy: (side.y * c + up.y * s) * 2.5, vz: (side.z * c + up.z * s) * 2.5, life: 0.2 + 0.15 * Math.random(), size: [0.22, 0.05], colour: i % 3 ? [1, 0.78, 0.36] : [1, 0.95, 0.85] });
      if (i % 2) fx.spawn({ kind: 4, x: at.x, y: at.y, z: at.z, vx: (side.x * c + up.x * s) * 3 + rnd(1), vy: (side.y * c + up.y * s) * 3 + 1, vz: (side.z * c + up.z * s) * 3 + rnd(1), life: 0.4 + 0.3 * Math.random(), size: [0.05, 0.04], colour: [0.012, 0.01, 0.018], grav: -10, drag: 0.5, spin: rnd(6) });
    }
    say('land', { p: at, big: 0.14 + 0.012 * h.joints.length });
    // (what Limitless took off him comes back without a tremor of the eye: it never had one)
    if (!h.part) shake = Math.max(shake, 0.12 + 0.012 * h.joints.length);
  }
  /**
   * With a part of him still him: each piece on its way back to him, or on him, as he is this frame (after he has
   * moved: it is set against a bone of his). Where it goes is where it was cut from, taken as that bone has gone since;
   * it comes from rest, quicker and quicker, as it went out slower and slower; its own bones go from how they were
   * when it was cut to his as they are, so that once it is on him it is drawn exactly as that part of him is.
   */
  function rejoin(dt) {
    const S2 = sundered, sk = body.skeleton, n = sk.bones.length;
    if (!S2.halves.some((h) => !h.live && !h.orbit && h.back >= 0)) return;
    if (!liveSkin || liveSkin.length < n * 16) liveSkin = new Float32Array(n * 16);
    for (let i = 0; i < n; i++) Mb.multiplyMatrices(sk.bones[i].matrixWorld, sk.boneInverses[i]).toArray(liveSkin, i * 16);
    for (const h of S2.halves) {
      if (h.live || h.orbit || h.back < 0) continue;
      const e = clamp((S2.t - h.back) / h.out, 0, 1), ep = e * e;
      // (where it goes: with that bone, turned as it has turned; and no greater nor less than it was)
      if (h.by) { Mt.multiplyMatrices(body.bound(h.by.bone, Mb), h.by.inv).decompose(Pt, Qt, St); Pt.copy(h.C).applyMatrix4(Mt).sub(h.C); } else { Pt.set(0, 0, 0); Qt.identity(); }
      h.v.copy(Pt).sub(h.P0).multiplyScalar((2 * e) / h.out);
      h.P.copy(h.P0).lerp(Pt, ep);
      h.Q.copy(h.Q0).slerp(Qt, ep);
      if (h.crumble) h.s = e >= 1 ? undefined : h.sStop + (1 - h.sStop) * ep;
      place(h);
      // (the piece, set where it goes)
      Mt.makeRotationFromQuaternion(Qt).setPosition(tmp.copy(h.C).applyQuaternion(Qt).negate().add(h.C).add(Pt));
      if (h.own) {
        const k = smooth(e, 0.4, 0.92), src = h.from.boneMatrices, out = h.own.boneMatrices;
        if (k > 0) {
          // (his bones, as they would have to be for the piece, set there, to be drawn as he is)
          Mti.copy(Mt).invert();
          for (let i = 0; i < n; i++) { const o = i * 16, el = Mb.fromArray(liveSkin, o).premultiply(Mti).elements; for (let j = 0; j < 16; j++) out[o + j] = src[o + j] + (el[j] - src[o + j]) * k; }
          if (h.own.boneTexture) h.own.boneTexture.needsUpdate = true;
        }
      }
      threads(h, e, dt, tmp3.copy(h.edge).applyMatrix4(Mt).clone());
      if (e >= 1 && !h.on) { h.on = true; joined(h, true); }
    }
  }
  /** With nothing of him still him: a piece on its way back to where it was cut from as he stood (and on the ground under that, if it was in the air), quicker and quicker. */
  function homeFree(h, e, dt) {
    const ep = e * e;
    Pt2.set(0, sundered.drop ?? 0, 0);
    h.v.copy(Pt2).sub(h.P0).multiplyScalar((2 * e) / h.out);
    h.P.copy(h.P0).lerp(Pt2, ep); h.Q.copy(h.Q0).slerp(Qi.identity(), ep);
    if (h.crumble) h.s = e >= 1 ? undefined : h.sStop + (1 - h.sStop) * ep;
    place(h);
    threads(h, e, dt, tmp3.copy(h.edge).add(Pt2).clone());
    if (e >= 1 && !h.on) { h.on = true; joined(h, false); }
  }
  /** Dust off a piece crumbling as it goes: it hangs where it is shed, drifting, slow. */
  function dustOff(h, dt) {
    const n = 20 * h.crumble * dt * (grade?.name === 'low' ? 0.5 : 1);
    for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) {
      const p = tmp.copy(h.piece.userData.joints[h.joints[Math.floor(Math.random() * h.joints.length)]]).applyMatrix4(h.M), soft = Math.random() < 0.65;
      fx.spawn({ kind: soft ? 2 : 4, x: p.x + rnd(0.45), y: p.y + rnd(0.45), z: p.z + rnd(0.45), vx: h.v.x * 0.22 + rnd(0.5), vy: h.v.y * 0.22 + rnd(0.35), vz: h.v.z * 0.22 + rnd(0.5), life: 1.3 + 0.9 * Math.random(), size: soft ? [0.45, 1.5] : [0.05, 0.035], colour: soft ? [0.11, 0.095, 0.1] : Math.random() < 0.2 ? [0.6, 0.06, 0.03] : [0.02, 0.016, 0.02], alpha: soft ? 0.26 : 1, drag: 1.5, grav: soft ? 0.04 : -0.35, rot: Math.random() * TAU, spin: rnd(1.5) });
    }
  }
  /** And drawn back into it as it comes back: the dust it was, quick. */
  function dustIn(h, dt) {
    const n = 46 * h.crumble * dt * (grade?.name === 'low' ? 0.5 : 1);
    for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) {
      const p = tmp.copy(h.piece.userData.joints[h.joints[Math.floor(Math.random() * h.joints.length)]]).applyMatrix4(h.M);
      const o = tmp2.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.8 + 1.6 * Math.random()), T = 0.2 + 0.12 * Math.random();
      fx.spawn({ kind: 4, x: p.x + o.x, y: p.y + o.y, z: p.z + o.z, vx: -o.x / T, vy: -o.y / T, vz: -o.z / T, life: T, size: [0.07, 0.03], colour: [0.025, 0.02, 0.026], rot: Math.random() * TAU, spin: rnd(6) });
    }
  }
  /** The pieces, a frame at a time: out, slower and slower; at rest; back, quicker and quicker; and on him. */
  function sunderFrame(dt) {
    const S2 = sundered;
    S2.t += dt * (1 + 0.45 * (S2.quick ?? 0));
    const L = liveHalf();
    let sum = 0, n = 0, eMax = 0;
    for (const h of S2.halves) {
      // (the part that is still him, and what goes round Blue: theirs to place)
      if (h.live || h.orbit) continue;
      n++;
      if (h.back < 0) {
        const tau = S2.t - h.t0;
        if (tau < h.out) {
          goneOut(h, tau); place(h);
          if (h.crumble && dt > 0) dustOff(h, dt);
          // (a little dark welling out of where it was cut, all the while)
          if (Math.random() < 10 * dt) { const p = tmp.copy(h.root ?? h.C).applyMatrix4(h.M); fx.spawn({ kind: 4, x: p.x + rnd(0.4), y: p.y, z: p.z + rnd(0.4), vx: rnd(0.3), vy: -0.2, vz: rnd(0.3), life: 1.1, size: [0.05, 0.04], colour: [0.012, 0.01, 0.018], grav: -1.5, drag: 1.2 }); }
        } else {
          // (stopped, it hangs where it is; and, unless it is held there (the Shrine still cutting), it turns back)
          if (!h.stopped) { h.stopped = true; goneOut(h, h.out); h.v.set(0, 0, 0); place(h); }
          if (!S2.hold && tau >= h.out + HANG) { h.back = S2.t; homeSetup(h); }
        }
        continue;
      }
      const e = clamp((S2.t - h.back) / h.out, 0, 1);
      sum += e; if (e < 1) eMax = Math.max(eMax, e);
      if (h.crumble && e < 1 && dt > 0) dustIn(h, dt);
      // (with a part of him still him, `rejoin` brings it, once he has moved this frame)
      if (!L) homeFree(h, e, dt);
    }
    S2.u = n ? sum / n : 1;
    // (the part that is still him: where he is; and he is up off what is left of his legs before they come to him)
    for (const h of S2.halves) if (h.live) { h.grow = 0; stumpWant = (h.sink ?? 0) * (1 - ease(S2.u / 0.4)); placeLive(h); }
    // the seam: alight as the pieces come, brightest as they close
    S2.seamK.value = eMax > 0 ? smooth(eMax, 0.3, 0.92) : 0;
    if (S2.halves.every((h) => h.live || h.on)) whole();
  }
  /** Where a half is now, from how far it has gone and how it has turned about its middle. */
  function place(h) {
    h.M ??= new THREE.Matrix4();
    M4b.makeRotationFromQuaternion(h.Q);
    if (h.s !== undefined) M4b.scale(tmp3.set(h.s, h.s, h.s));
    h.M.makeTranslation(h.C.x + h.P.x, h.C.y + h.P.y, h.C.z + h.P.z).multiply(M4b).multiply(M4.makeTranslation(-h.C.x, -h.C.y, -h.C.z));
    h.piece.matrixWorld.copy(h.M);
    // (what it is cut off by, and its seam, go with it)
    const pls = h.piece.material.clippingPlanes, bases = h.bases ?? [h.base];
    for (let i = 0; i < bases.length; i++) if (bases[i]) pls[i].copy(bases[i]).applyMatrix4(h.M);
    if (h.seamLocal) { plSeam.copy(h.seamLocal).applyMatrix4(h.M); h.seam.v.set(plSeam.normal.x, plSeam.normal.y, plSeam.normal.z, plSeam.constant); }
    else if (!h.bases && bases.length && bases[0]) h.seam.v.set(pls[0].normal.x, pls[0].normal.y, pls[0].normal.z, pls[0].constant);
  }
  /** Whole again: the halves gone, he as he was, a thread of gold where he was cut, closing. */
  function whole() {
    const S2 = sundered, lived = S2.halves.some((h) => h.live);
    stumpWant = 0;
    for (const h of S2.halves) { scene.remove(h.piece); h.piece.userData.dispose(); h.skel?.dispose(); h.own?.dispose(); }
    S2.skel?.dispose(); S2.skel = null;
    const scarred = (S2.scars?.size ?? 0) > 0; S2.scars = null; S2.u = 0; S2.hold = false;
    S2.halves = []; S2.on = false; S2.wasMend = false; S2.seamK.value = 0; S2.shred = false;
    // (put together under where he was cut, if that was in the air: he stands there)
    if (S2.drop) { rootY = ground(me.pos.x, me.pos.z); for (const f of feet) { f.at.copy(me.pos).addScaledVector(left(V()), f.k * 0.16 * S); f.at.y = ground(f.at.x, f.at.z); f.t = 1; f.pitch = 0; } }
    S2.drop = 0; if (!lived) { wasAt.set(me.pos.x, rootY, me.pos.z); going.set(0, 0, 0); }
    if (body) {
      body.mesh.visible = true;
      if (S2.rest && !scarred) woundAt(S2.rest.n, S2.rest.d, S2.rest.c, 3, 0.55 * (1 + adapt.level('slash')), 0.15, 1);
      adaptBand = FRONT; adaptPow = Math.max(adaptPow, 0.7);
    }
    if (!S2.quiet) { white = Math.max(white, 0.15); shake = Math.max(shake, 0.5); }
    S2.quiet = false;
  }

  // ===================================================================================== what Limitless does to his body
  // Each of its five uses does its own thing to him, his body and not only his life ("adapte les dégats visuels à
  // mahoraga aussi", 2026-12-06), and every piece of him it takes off goes by the law of his pieces:
  //   Red clicked (`redshot`): one part of him (an arm with its shoulder, a leg) is sent flying the way the shot went.
  //   Red held and let go (`red`): he is cut up, the more and the further thrown the more it was charged; at its
  //     greatest all of him, eleven pieces, crumbling to dust as they go, the dust hanging in the air, slow; and he is
  //     put back very fast, the dust drawn back into him. How charged it was is read from what it dealt him (18 to 96
  //     of the spell's, times ten, less the further off he was): `RED_GRADES`.
  //   Blue held (`blue`): parts of him are torn off as Blue draws him, and go round it as what it has torn up goes
  //     round it (ruin.js `orbit`: from one and a half to four of its widths out, the nearer in the faster); let go,
  //     they are thrown out from it, and come back.
  //   Blue clicked (`lapse`): one part of him is drawn toward whoever cast it, and torn off.
  //   The two made one (`nuke`): erased. What of him is inside the ball is not there, no pieces, no dust; when it has
  //     gone he comes back from the edge of what is left of him (from his far side, if nothing is), quicker and quicker.
  // What he has learned of each counts as it does for the Cleave (`grave`): learned well, fewer parts and thrown less
  // far, a smaller bite of him erased; learned through, a scratch.
  const LIMITLESS = new Set(['redshot', 'red', 'lapse', 'nuke']);
  /** His parts, by their bones (mahoraga-body.js PART_BITS): whole limbs, and, for Red at its greatest, each in two. */
  const PART = {
    armR: ['RClav', 'RArm', 'RFore', 'RHand', 'RHandEnd'], armL: ['LClav', 'LArm', 'LFore', 'LHand', 'LHandEnd'],
    legR: ['RUpLeg', 'RLeg', 'RFoot', 'RToe', 'RToeEnd'], legL: ['LUpLeg', 'LLeg', 'LFoot', 'LToe', 'LToeEnd'], head: ['Neck', 'Head', 'HeadEnd'],
    upR: ['RClav', 'RArm'], foreR: ['RFore', 'RHand', 'RHandEnd'], upL: ['LClav', 'LArm'], foreL: ['LFore', 'LHand', 'LHandEnd'],
    thighR: ['RUpLeg'], shinR: ['RLeg', 'RFoot', 'RToe', 'RToeEnd'], thighL: ['LUpLeg'], shinL: ['LLeg', 'LFoot', 'LToe', 'LToeEnd'],
    chest: ['Chest', 'Upper'], hips: ['Hips', 'Spine'],
  };
  const LIMBS = ['armR', 'armL', 'legR', 'legL'], ALL_OF_HIM = ['foreR', 'upR', 'foreL', 'upL', 'shinR', 'thighR', 'shinL', 'thighL', 'head', 'chest', 'hips'];
  // (Red clicked: how hard the part is sent (m/s), and its way out; Blue clicked: its way out, and at the most how far toward whoever cast it)
  const SHOT_THROW = 30, SHOT_OUT = 1.0, LAPSE_OUT = 0.75, LAPSE_FAR = 16;
  // (Red held, by how charged it was, from 0 to 1: from what charge, how many parts, how hard (m/s), the way out (s),
  // how much they crumble. A light charge throws a couple of parts a little way; the greatest takes all of him apart)
  const RED_GRADES = [
    { at: 0, n: 2, speed: 16, out: 0.5, crumble: 0.3 },
    { at: 0.34, n: 4, speed: 20, out: 0.55, crumble: 0.6 },
    { at: 0.7, n: 99, speed: 16, out: 0.62, crumble: 0.9 },
  ];
  // (Blue held: a part torn off every so often while he is near it (s, at its least); their way out when it ends; how
  // long the erased take to come back once the ball has gone; and below what `grave` a use only scratches him)
  const BLUE_EVERY = 0.3, BLUE_OUT = 0.9, ERASE_BACK = 1.1, SCRATCH = 0.2;
  const wayOf = { kind: '', t: -9, d: V() };
  let lapseT = 0, blueK = 0, blueFor = 0, blueWas = false, blueTorn = 0, blueNext = 0;
  const blueP = V();
  const erase = { on: false, told: 0, off: V(), Rt: 0, R: 0, back: -1, from: 0, depth: 1e3, all: false, near: 0, far: 0 };
  // (how near to C, and how far from it, the nearest and the furthest of him are: his ends, his trunk, and his wheel; less and more how thick he is)
  const ERASE_BY = ['HeadEnd', 'Head', 'Chest', 'Hips', 'LHandEnd', 'RHandEnd', 'LFore', 'RFore', 'LToeEnd', 'RToeEnd', 'LLeg', 'RLeg'], eraseP = V();
  function eraseSpan(C) {
    let lo = Infinity, hi = 0;
    for (const nm of ERASE_BY) { const d = body.at(nm, eraseP).distanceTo(C); if (d < lo) lo = d; if (d > hi) hi = d; }
    if (body.wheel.visible) { body.wheel.getWorldPosition(eraseP); hi = Math.max(hi, eraseP.distanceTo(C) + 1.2); }
    erase.near = Math.max(0, lo - 0.18 * S); erase.far = hi + 0.18 * S;
  }
  /** Where whoever cast at him is (a point), or before him if none can be told. */
  function casterAt(out) { const c = wild ? (player?.pos ?? target()?.p) : target()?.p; return c ? out.copy(c) : fwd(out).multiplyScalar(10).add(me.pos); }
  /** The way a blow of this kind went (flat), from its knock if it came with one just now; else from whoever cast it, out through him. */
  function wayFor(kind, out) {
    if (wayOf.kind === kind && air.uniforms.uNow.value - wayOf.t < 0.4) return out.copy(wayOf.d);
    casterAt(out); out.set(me.pos.x - out.x, 0, me.pos.z - out.z);
    return out.lengthSq() > 1e-4 ? out.normalize() : fwd(out).negate();
  }
  /** Of the part named, the joints he still has of it. */
  function partLeft(name) {
    const L = liveHalf(), idx = PART[name].map((nm) => body.joints.indexOf(nm));
    return sundered.on ? (L ? idx.filter((i) => L.joints.includes(i)) : []) : idx;
  }
  /** Of the parts named that he still has, the `n` lying most toward `toward` (a way, from his middle); not quite always the same. */
  function pickParts(names, toward, n) {
    const mid = V(me.pos.x, me.pos.y + me.height * 0.5, me.pos.z);
    return names.filter((nm) => partLeft(nm).length).map((nm) => { const p = body.at(PART[nm][Math.min(1, PART[nm].length - 1)], V()).sub(mid); return [nm, p.normalize().dot(toward) + Math.random() * 0.5]; })
      .sort((a, b) => b[1] - a[1]).slice(0, n).map((x) => x[0]);
  }
  /** Out from his middle to a piece (flat), so long. */
  const outOf = (h, k, out) => { out.set(h.C.x - me.pos.x, 0, h.C.z - me.pos.z); return out.lengthSq() > 1e-4 ? out.normalize().multiplyScalar(k) : out.set(0, 0, 0); };
  const spinAbout = (way, k, out) => { out.crossVectors(V(0, 1, 0), way); if (out.lengthSq() < 0.05) out.set(1, 0, 0); return out.normalize().multiplyScalar(k).add(tmp3.set(rnd(1), rnd(1), rnd(1))); };
  /** Learned through: the part only scratched, where it was struck. */
  function scratchOn(name, way) {
    const p = body.at(PART[name][Math.min(1, PART[name].length - 1)], V()), n = V().crossVectors(way, V(0, 1, 0)); if (n.lengthSq() < 1e-4) n.set(1, 0, 0);
    const on = onHim(n.normalize(), p); woundAt(on.n, on.d, on.c, 0.22, 0.9, 0.7, 0.5);
    chips(p, tmp3.copy(way).negate(), 5, false);
    say('deflect', { p });
  }
  /**
   * Parts of him torn off whole (`names`, of PART), each sent off as `how(h)` says ({ v, w, out, crumble }); `all`:
   * with nothing left of him that is still him (every part of him named). The rest of him goes on, drawn without them,
   * with what limbs he has left. Says the pieces made.
   */
  function tearOff(names, how, all = false) {
    if (!body || (sundered.on && !liveHalf())) return [];
    body.root.updateMatrixWorld(true);
    let L = liveHalf();
    if (!sundered.on) {
      sundered.halves = [];
      Object.assign(sundered, { on: true, t: 0, mendFrom: -1, rest: null, quick: 0, wasMend: false, shred: false, hold: false, drop: 0, scars: new Set(), grave: 1, quiet: true });
      sundered.seamK.value = 0; sundered.at.copy(me.pos).setY(me.pos.y + me.height * 0.5);
      if (!all) {
        // (what is still him: himself, drawn by his own bones, less what is torn off him)
        const seam = { v: new THREE.Vector4(0, 1, 0, 1e9), k: sundered.seamK };
        const piece = body.piece([], seam, true, body.skeleton, { off: 0, only: 0 });
        scene.add(piece);
        L = { piece, bases: [], seam, joints: body.joints.map((_, i) => i), C: V(), P: V(), Q: new THREE.Quaternion(), v: V(), w: V(), stands: true, P0: V(), Q0: new THREE.Quaternion(), rest: 0, live: true, pins: [], sink: 0 };
        sundered.halves.push(L);
      } else {
        const inAir = Boolean(air2) || aloft || rootY - ground(me.pos.x, me.pos.z) > 0.8;
        sundered.drop = inAir ? ground(me.pos.x, me.pos.z) - rootY : 0;
        act = null; air2 = null; aloft = false; slide.on = false; letGo(); dropJuggle(); vel.set(0, 0, 0); going.set(0, 0, 0);
      }
      body.mesh.visible = false;
    }
    const skel = body.freeze(), J = skel.joints, made = [];
    for (const name of names) {
      if (sundered.halves.length >= PARTS_MOST) break;
      const idx = PART[name].map((nm) => body.joints.indexOf(nm)).filter((i) => !L || L.joints.includes(i));
      if (!idx.length) continue;
      const mask = idx.reduce((m, i) => m | (1 << i), 0), par = body.parents[idx[0]];
      const bases = L ? L.piece.material.clippingPlanes.slice(0, L.pins.length).map((q) => q.clone()) : [];
      // (its seam: across where it was joined to him, the way out along it)
      const root = J[idx[0]].clone(), n0 = root.clone().sub(par >= 0 ? J[par] : V(root.x, root.y - 1, root.z)); if (n0.lengthSq() < 1e-6) n0.set(0, 1, 0);
      const seamLocal = new THREE.Plane().setFromNormalAndCoplanarPoint(n0.normalize(), root);
      const seam = { v: new THREE.Vector4(), k: sundered.seamK };
      const piece = body.piece(bases, seam, false, skel, { off: 0, only: mask });
      scene.add(piece);
      const C = V(); for (const i of idx) C.add(J[i]); C.divideScalar(idx.length);
      const h = { piece, bases, seam, seamLocal, joints: idx, C, P: V(), Q: new THREE.Quaternion(), v: V(), w: V(), stands: false, P0: V(), Q0: new THREE.Quaternion(), rest: 0, skel, part: name, root };
      if (L) { h.by = heldBy(body.joints[Math.max(0, par)]); L.piece.userData.part.uPartOff.value |= mask; L.joints = L.joints.filter((i) => !idx.includes(i)); }
      place(h); sundered.halves.push(h);
      const o = how(h);
      sendOff(h, o.v, o.w, o.out); h.crumble = o.crumble ?? 0;
      // (where it comes off him: red, and dark, out of it)
      for (let i = 0; i < 10; i++) fx.spawn({ kind: 4, x: root.x + rnd(0.3), y: root.y + rnd(0.3), z: root.z + rnd(0.3), vx: o.v.x * 0.3 + rnd(2), vy: 1 + Math.random() * 2.5, vz: o.v.z * 0.3 + rnd(2), life: 0.8 + 0.6 * Math.random(), size: [0.05 + 0.07 * Math.random(), 0.04], colour: [0.012, 0.01, 0.018], grav: -10, drag: 0.5, rot: Math.random() * TAU, spin: rnd(8) });
      made.push(h);
    }
    if (!made.length) skel.dispose();
    if (L) {
      const feet2 = ['LFoot', 'RFoot'].map((nm) => body.joints.indexOf(nm));
      if (!feet2.some((f) => L.joints.includes(f))) L.sink = Math.min(L.sink ?? 0, -0.4 * me.height);
      if (!made.length && L.joints.length === body.joints.length) { whole(); return []; }
      placeLive(L);
      lostIt();
    }
    return made;
  }
  /** A part of him taken by Red and sent flying: it is that part that is thrown, not he ("le clic normal de rouge envoie valser qu'une partie de mahoraga"): the throw its knock began this very frame is let go, and he is rocked where he stands. */
  function notThrown() { if (act?.kind === 'thrown' && air2 && air2.t < 0.05 && liveHalf()) { air2 = null; act = null; aloft = false; begin('stagger', { heavy: false }); } }
  /** Red clicked: one part of him sent flying the way the shot went. */
  function shotOff() {
    const g = grave('redshot'), way = wayFor('redshot', V());
    const [name] = pickParts(LIMBS, tmp.copy(way).negate(), 1);
    if (!name) return;
    if (g < SCRATCH) { scratchOn(name, way); return; }
    if (tearOff([name], (h) => ({ v: way.clone().multiplyScalar((SHOT_THROW * g + 2) * (0.85 + 0.3 * Math.random())).add(outOf(h, 2.5 * g, V())).setY(2 + 2.5 * Math.random() * g), w: spinAbout(way, 5 + 3 * Math.random(), V()), out: SHOT_OUT })).length) notThrown();
    say('sever', { p: me.pos.clone() });
  }
  /** Red held and let go: cut up, by how charged it was (from what it dealt: `raw`), and to dust at its greatest. */
  function redApart(raw) {
    const q = clamp((raw - 110) / 850, 0, 1), g = grave('red'), way = wayFor('red', V());
    let G = RED_GRADES.filter((r) => q >= r.at).pop();
    if (g < 0.75 && G === RED_GRADES[2]) G = RED_GRADES[1];
    const mid = V(me.pos.x, me.pos.y + me.height * 0.5, me.pos.z);
    // (the dust of him at the instant: out of where it struck him, hanging, slow)
    const nd = Math.round((10 + 30 * q) * g * (grade?.name === 'low' ? 0.5 : 1));
    for (let i = 0; i < nd; i++) { const a = Math.random() * TAU, sp = 0.6 + 2.2 * Math.random(); fx.spawn({ kind: 2, x: mid.x + rnd(1.2), y: mid.y + rnd(1.6), z: mid.z + rnd(1.2), vx: way.x * sp * 1.5 + Math.cos(a) * sp * 0.6, vy: rnd(0.8), vz: way.z * sp * 1.5 + Math.sin(a) * sp * 0.6, life: 1.8 + Math.random(), size: [0.8, 2.6], colour: [0.11, 0.095, 0.1], alpha: 0.24, drag: 1.3, grav: 0.03, spin: rnd(1) }); }
    if (g < SCRATCH) { for (const nm of pickParts(LIMBS, tmp.copy(way).negate(), 2)) scratchOn(nm, way); return; }
    const speed = G.speed * (0.75 + 0.45 * q) * g, crumble = G.crumble * (0.6 + 0.4 * q);
    const how = (h) => ({ v: way.clone().multiplyScalar(speed * (0.65 + 0.55 * Math.random())).add(outOf(h, speed * 0.5, V())).setY(2 + 3 * Math.random() + 3 * q), w: V(rnd(6), rnd(6), rnd(6)), out: G.out, crumble });
    // (struck again while all of him is in pieces: what is still going out, or hanging, is sent out anew from where it is)
    if (sundered.on && !liveHalf()) {
      for (const h of sundered.halves) if (!h.live && !h.orbit && h.back < 0) { const o = how(h); sendOff(h, o.v.add(h.v), o.w, G.out); h.crumble = Math.max(h.crumble ?? 0, crumble); }
      return;
    }
    if (G.n >= 99 && !sundered.on) tearOff(ALL_OF_HIM, how, true);
    else if (tearOff(pickParts([...LIMBS, 'head'], tmp.copy(way).negate(), G.n >= 99 ? 5 : Math.max(1, Math.round(G.n * Math.sqrt(g)))), how).length) notThrown();
    say('sever', { p: mid });
  }
  /** Blue clicked: one part of him drawn toward whoever cast it, and torn off. */
  function lapseOff() {
    if (lapseT > 0) return;
    lapseT = 0.45;
    const g = grave('lapse'), c = casterAt(V()), mid = V(me.pos.x, me.pos.y + me.height * 0.5, me.pos.z), to = V(c.x - mid.x, 0, c.z - mid.z);
    if (to.lengthSq() < 1e-4) fwd(to); to.normalize();
    const [name] = pickParts([...LIMBS, 'head'], to, 1);
    if (!name) return;
    if (g < SCRATCH) { scratchOn(name, tmp.copy(to).negate()); return; }
    tearOff([name], (h) => { const w = V(c.x, c.y + 1.4, c.z).sub(h.C), far = w.length() || 1, D = Math.min(LAPSE_FAR, far * 0.8) * g; return { v: w.multiplyScalar((2 * D) / LAPSE_OUT / far), w: spinAbout(to, 4, V()), out: LAPSE_OUT }; });
    // (the blue it is drawn by, from where it comes off him toward them)
    for (let i = 0; i < 26; i++) { const p = tmp.copy(mid).add(tmp2.set(rnd(1), rnd(1.4), rnd(1))), sp = 8 + 10 * Math.random(); fx.spawn({ kind: 3, x: p.x, y: p.y, z: p.z, vx: to.x * sp, vy: rnd(1), vz: to.z * sp, life: 0.25 + 0.2 * Math.random(), size: [0.1, 0.02], colour: Math.random() < 0.5 ? [0.3, 0.6, 1] : [0.85, 0.94, 1] }); }
    say('sever', { p: mid });
  }
  /** Blue held, each frame: parts of him torn off and taken round it; let go of, thrown out from it, and back by the law of his pieces. */
  function blueFrame(dt, realDt) {
    blueFor = Math.max(0, blueFor - realDt);
    const on = blueFor > 0 && blueK > 0 && me.alive && (phase === 'fight' || phase === 'ally') && body;
    const R = lerp(2.2, 3.8, blueK), base = R * 1.4;
    if (on) {
      blueWas = true;
      const g = grave('blue'), mid = V(me.pos.x, me.pos.y + me.height * 0.5, me.pos.z);
      blueNext -= dt;
      if (dt > 0 && blueNext <= 0 && g >= SCRATCH && mid.distanceTo(blueP) < R + 7 + 5 * blueK && blueTorn < Math.ceil(5 * g) && !seizedBy && !clutched && !caught && !juggle.who) {
        blueNext = BLUE_EVERY / (0.6 + blueK);
        const [name] = pickParts([...LIMBS, 'head'], tmp.copy(blueP).sub(mid).setY(0).normalize(), 1);
        if (name) { for (const h of tearOff([name], () => ({ v: V(), w: V(), out: BLUE_OUT }))) startOrbit(h); blueTorn++; say('sever', { p: mid }); }
      }
      // (and whatever of him is off him already and near it, going out or hanging, is taken round it too)
      if (sundered.on) for (const h of sundered.halves) if (!h.live && !h.orbit && h.back < 0 && tmp2.copy(h.C).add(h.P).distanceTo(blueP) < base * 4.5) startOrbit(h);
      if (sundered.on && dt > 0) for (const h of sundered.halves) if (h.orbit) roundBlue(h, dt, base);
      return;
    }
    if (!blueWas) return;
    blueWas = false; blueTorn = 0;
    // (let go of: out from it as it shuts, as fast as they went round, and back)
    for (const h of sundered.halves) {
      if (!h.orbit) continue;
      const v = h.v.clone().add(tmp.copy(h.C).add(h.P).sub(blueP).setY(0).normalize().multiplyScalar(5)); v.y += 1.5;
      if (v.length() > 24) v.setLength(24);
      sendOff(h, v, tmp2.copy(h.orbit.ax).multiplyScalar(h.orbit.spin), BLUE_OUT);
    }
  }
  /** A piece of him taken round Blue (as ruin.js takes what it tears up): so far out, at so high, turning so. */
  function startOrbit(h) {
    const c = V().copy(h.C).add(h.P);
    h.orbit = { t: 0, rho: 1.5 + 2.5 * Math.random() ** 1.4, ang: Math.atan2(c.z - blueP.z, c.x - blueP.x), hh: (Math.random() - 0.5) * 0.6, T: 0.9 + 0.6 * Math.random(), from: c, Q0: h.Q.clone(), ax: V(rnd(1), rnd(1), rnd(1)).normalize(), spin: 1.5 + 2.5 * Math.random() };
    h.back = -1; h.stopped = false; h.on = false;
  }
  function roundBlue(h, dt, base) {
    const o = h.orbit;
    o.t += dt; o.ang += (dt * 3.2) / o.rho ** 1.5;
    const r = base * o.rho, e = Math.min(1, o.t / o.T), ez = e * e * (3 - 2 * e);
    Pt2.set(blueP.x + Math.cos(o.ang) * r, blueP.y + o.hh * base, blueP.z + Math.sin(o.ang) * r);
    const was = tmp3.copy(h.P);
    h.P.copy(o.from).lerp(Pt2, ez).sub(h.C);
    h.v.copy(h.P).sub(was).divideScalar(dt);
    h.Q.copy(o.Q0).premultiply(Qa.setFromAxisAngle(o.ax, o.spin * o.t));
    place(h);
  }
  /** The two made one about C, so great (r): what of him is within it is not there. */
  function erasing(C, r) {
    // (brought down by it, he is erased all the same as he falls, and comes back out of it falling)
    if (!body || (phase !== 'fight' && phase !== 'ally' && phase !== 'fall')) return;
    const off = V().copy(C).sub(me.pos);
    if (!erase.on || erase.back >= 0) { eraseSpan(C); if (r <= erase.near) return; startErase(off, r); }
    erase.Rt = r; erase.told = Math.max(erase.told, 0.15);
  }
  function startErase(off, r) {
    const g = grave('nuke');
    if (!erase.on) erase.R = 0;
    erase.on = true; erase.back = -1; erase.off.copy(off); erase.Rt = r;
    // (how deep into him it may eat, by what he has learned of it: all of him, not learned; a bite; a scratch)
    erase.depth = g >= 0.999 ? 1e3 : g * me.height * 1.3;
    say('sever', { p: me.pos.clone() });
  }
  /** Each frame: what of him is erased (it only grows while the ball stands); and once it has gone, back out of the edge of what is left, quicker and quicker. */
  function eraseFrame(dt) {
    if (!body) return;
    const U2 = body.own.uErase.value;
    if (!erase.on) { if (U2.w !== 0) U2.w = 0; erase.all = false; return; }
    erase.told -= dt;
    eraseSpan(tmp2.copy(me.pos).add(erase.off));
    const near = erase.near, far = erase.far;
    if (erase.back < 0) {
      erase.R = Math.max(erase.R, Math.min(erase.Rt, near + erase.depth));
      // (back out of the edge of what is left of him: from the furthest of him, at once, if nothing is)
      if (erase.told <= 0) { erase.back = 0; erase.from = Math.min(erase.R, far); say('mend', { p: me.pos.clone(), big: 0.8 }); }
    } else {
      erase.back += dt; const e = clamp(erase.back / ERASE_BACK, 0, 1);
      erase.R = lerp(erase.from, Math.max(0, near - 0.4), e * e);
      if (e >= 1) { erase.on = false; erase.R = 0; erase.back = -1; }
    }
    const was = erase.all;
    // (all of him gone: nothing of him does anything until something of him is back)
    erase.all = erase.on && erase.R >= far;
    if (erase.all && !was && !air2 && !aloft) { act = null; slide.on = false; letGo(); dropJuggle(); vel.set(0, 0, 0); }
    U2.set(me.pos.x + erase.off.x, me.pos.y + erase.off.y, me.pos.z + erase.off.z, erase.on && erase.R > near ? erase.R : 0);
    body.own.uEraseK.value = erase.back >= 0 ? 1 : 0.3;
  }
  /** Whoever cast the two made one at him and no ball was told (the rival's): one that takes all of him, from their side, as long as theirs stands. */
  function eraseFallback() {
    const c = casterAt(V()), to = V(c.x - me.pos.x, 0, c.z - me.pos.z); if (to.lengthSq() < 1e-4) fwd(to); to.normalize();
    startErase(to.multiplyScalar(me.height * 0.8).setY(me.height * 0.5), me.height * 1.7);
    erase.told = 1.6;
  }
  /** What one of Limitless's uses does to his body (`raw`: what it dealt, before he resists it; a knock deals nothing and says the way). */
  function limbs(kind, h, raw) {
    if (h.dir) { wayOf.kind = kind; wayOf.t = air.uniforms.uNow.value; wayOf.d.set(h.dir.x, 0, h.dir.z); if (wayOf.d.lengthSq() > 1e-4) wayOf.d.normalize(); }
    if (!body || !me.alive || (phase !== 'fight' && phase !== 'ally') || seizedBy || clutched || caught || juggle.who) return;
    if (kind === 'lapse') lapseOff();
    else if (raw <= 0) return;
    else if (kind === 'redshot') shotOff();
    else if (kind === 'red') redApart(raw);
    else if (kind === 'nuke' && !erase.on) eraseFallback();
  }
  function unsunder() { if (sundered.on) whole(); }

  const fwd = (out = tmp) => out.set(Math.sin(yaw), 0, Math.cos(yaw));
  const left = (out = tmp2) => out.set(Math.cos(yaw), 0, -Math.sin(yaw));

  // ===================================================================================== taken hold of
  // Another can take hold of him (Sister Lize: her hands, her bident, her chains), as he takes hold of whoever plays.
  // `me.prey` is him as one to be held: the shape of the one who plays (entities.js createPlayer) and of their feet
  // (player.js Walker), so that whatever knows how to seize a player can seize him. Held, he does nothing of his own:
  // he is where he is put, and strains against it: for ten seconds at most, and less the more he has learned of her
  // hands, until they cannot take him at all. Let go, he is thrown the way he was sent (`vel`, set by whoever
  // let him go, a moment after), or falls where he is.
  let seizedBy = null, seizedFor = 0, freedT = 0, seizedAs = 'ash', thrownAt = -99;
  // He strikes as he goes. Asked for: "fais en sorte que mahoraga puisse taper en plein mouvement, ou en plein dash,
  // ça eviterais les successions de dash - pause - attaque - dash". It was: anything begun stopped a burst dead, so he
  // came, stood, and only then drew back and struck (a cut 0.28 s after he had stopped, a fist 0.53 s); out of the
  // shadow he stood a fifth of a second and then began his blow, some 0.7 s from being there to its landing; and a
  // first blow begun as he walked stopped his walk. Now:
  //   dash    the blow is begun as the burst leaves, `dashAt` s into its slide, drawn back so far already that it
  //           lands `land` s after he arrives: he draws back as he comes, and the slide is not stopped for it (`carry`)
  //   blink   he comes out of the shadow striking: the blow begun the instant he is there (`blinkAt` of the blink),
  //           so far through that it lands `blinkHit` s after
  //   stride  as he draws back for a first blow he comes on at his walk, until he is `strideTo` m from them
  // Each of the three is as it was with its flag false.
  const FLOW = { dash: true, blink: true, stride: true, dashAt: 0.08, land: 0.06, blinkAt: 0.5, blinkHit: 0.4, strideTo: 3.0 };
  /** Thrown off his feet, he is not thrown again for so long (s), whatever strikes him. */
  const THROW_REST = 3.2;
  // ---- theirs, and his burden shared (burden.js) ----
  // `bearer`: whoever carries his wheel for him says so here: asked of each thing another does to him (what it is, how
  // much of him it would have taken, the blow), and where it answers true they have taken it, and he takes none.
  // `linkK`: how far his wheel is lit for it and stands larger over him, so that it is seen whose it is.
  // `BORNE_STEPS`: how many steps the wheel turns at the most for one thing borne that would have ended him.
  const BORNE_STEPS = 2;
  let bearer = null, linkK = 0, linkWant = 0;
  const wheelSaid = { at: null, angle: 0, yaw: 0, size: 1, shown: 0 };
  // ---- their protector (burden.js). Asked for: « mahoraga doit se mettre devant le curseur, à la manière du sort de
  // protection, possibilité de tourner la souris pour changer l'angle, la durée 3 secondes max, puis il redash sur
  // l'ennemi, dash de la deuxieme phase pour les deux phases de la protection » (2026-12-07). Called, he is before
  // them at once, `post` m out along their look, gone there as he goes once he has learned two things through
  // (`flit`: shadows of him left all the way between), his arms across him, facing out the way they look; as they
  // turn their look he keeps that place, going round them to it and never through them (`turn`, a second; nearer or
  // further at `glide` m a second; gone there anew if they have left him `again` m behind); and while he is within `near` m of them, what would have struck them strikes him (`shield`). For `long` s
  // at the most as first asked, and now with no end of its own (`long`: « au lieu de 3 secondes, enleve la limite »,
  // « juste un cooldown de 10 secondes », 2026-12-07), until the button is let go (`unward`); then he is gone back at
  // whoever he is against, the same way, and comes out of it striking (his `blink`). (He stood 3.2 m toward whoever was against them and 2.4 to one
  // side, for 8 s, walking after them: `aside`, and `WARD_AIMS` false, give that back.)
  const WARD = { long: Infinity, held: 2.5, grip: 40, high: 1.2, under: 1.6, rise: 30, post: 4.6, aside: 0, near: 9, again: 5.5, glide: 26, turn: 12 }, WARD_AIMS = true;
  // A hold meant for them (« et c'est quoi les interactions avec les grabs des boss, quand on se protege avec mahoraga, faut que ça soit lui qui se prenne l'attaque et que le joueur perde la garde et que le sort par en cooldown » (2026-12-07)): it closes on him:
  // he stands for them no longer (their guard is gone, and its wait begins: spells.js), he is held by whoever
  // reached for them, `held` s (or as long as he would be held by it anyway, if that is less), and takes a blow of
  // `grip` from it, learned as that one's holds are (`HELD_AS`).
  const HELD_AS = { Lize: 'ash', Gilgamesh: 'chain', Ansel: 'briar', Carmilla: 'blood', Mahoraga: 'impact' };
  let wardFor = 0, wardRest = 0, wardTook = 0, wardSide = 1, wardYaw = 0, heldFor = 0, wardHeld = 0;
  const wardP = V(), wardFace = V(), wardTo = V(), WARD_ROUND = [0, 0.9, -0.9, 1.8, -1.8, Math.PI], wardO = V(), wardD = V();
  // (`wardHigh`: whoever plays is off the ground; `wardUp`: he is hung in the air for them, his feet at `rootY`)
  let wardsWas = false, wardHigh = false, wardUp = false;
  /** Where he stands for them now, and what he faces from there. */
  function wardPost() {
    const f = walker.feet, foe = WARD_AIMS ? null : entities.nearest(player, 80);
    let dx = Math.sin(walker.yaw), dz = Math.cos(walker.yaw);
    if (foe) { const x = foe.pos.x - f.x, z = foe.pos.z - f.z, d = Math.hypot(x, z); if (d > 0.5) { dx = x / d; dz = z / d; } }
    wardYaw = Math.atan2(dx, dz);
    // (whoever plays off the ground, leapt, thrown, or carried up: he stands for them in the air, before them still,
    // his feet `under` m below theirs so that his chest is before them: « fais en sorte que la protection marche meme
    // dans les airs », 2026-12-07. His place was found on the ground only, and a place more than 3 m under them was
    // refused as a bank is: so that with them in the air he stayed where he was and they went out from behind him.)
    wardHigh = f.y - ground(f.x, f.z) > WARD.high;
    // (nearer them where what is built stands in his place, or water, or a bank, or the meadow ends; and where no place
    // before them will do, as when they face a wall, round to one side of them, and so on round; failing all, where he is)
    let found = false;
    for (let k = 0; k < WARD_ROUND.length && !found; k++) {
      const c = Math.cos(WARD_ROUND[k]), n = Math.sin(WARD_ROUND[k]), ax = dx * c + dz * n, az = dz * c - dx * n;
      for (const far of [WARD.post, WARD.post * 0.66, WARD.post * 0.4]) {
        wardP.set(f.x + ax * far + az * WARD.aside * wardSide, 0, f.z + az * far - ax * WARD.aside * wardSide); wardP.y = ground(wardP.x, wardP.z);
        const at = wardHigh ? Math.max(wardP.y, f.y - WARD.under) : wardP.y;
        if (Math.hypot(wardP.x - world.home[0], wardP.z - world.home[1]) < world.edge - 2 && (wardHigh || (wardP.y > (world.water ?? -1e9) + 0.05 && Math.abs(wardP.y - f.y) < 3)) && !(ruin?.touches(tmp3.set(wardP.x, at + 2, wardP.z), 1.4))
          // (nor with anything built between them and it: past a wall they faced he stood inside the house)
          && (ruin?.ray?.(wardO.set(f.x, f.y + 1.5, f.z), wardD.set(ax, 0, az), far + 1.2) ?? null) === null) { found = true; break; }
      }
    }
    if (!found) wardP.copy(me.pos);
    wardFace.set(f.x + dx * 40, 0, f.z + dz * 40);
  }
  /** How high his feet are to be now, where he is: on the ground, or `under` m below theirs while they are off it. */
  const wardLevel = () => { const gy = ground(me.pos.x, me.pos.z); return wardHigh ? Math.max(gy, walker.feet.y - WARD.under) : gy; };
  /** He is gone to his place before them, as he goes in his second phase. */
  function wardGo() {
    if (Math.hypot(wardP.x - me.pos.x, wardP.z - me.pos.z) > 1.2) {
      air2 = null; aloft = false; slide.on = false; flit(wardP, { p: wardFace }, true); yaw = wardYaw;
      // (and up to them at once, where they are off the ground)
      if (wardHigh) { rootY = wardLevel(); wardUp = rootY - ground(me.pos.x, me.pos.z) > 0.4; }
    }
    wardRest = 0.3;
  }
  /** Hung in the air for them and standing for them no longer: he comes down. */
  function wardDown() {
    if (!wardUp) return;
    wardUp = false;
    if (!air2 && !seizedBy && rootY - ground(me.pos.x, me.pos.z) > 0.5) fallFrom();
  }
  /** It is over: his arms come down; and if he is let go from it (not brought down, nor they), he is gone back at whoever he is against. */
  function wardEnd(back) {
    wardFor = 0; vel.set(0, 0, 0);
    if (act?.kind === 'guard' && act.ward) act = null;
    const T = back && phase === 'ally' && me.alive && !seizedBy && !sundered.on && !clutched && !air2 ? target() : null;
    // (his blink, begun at the moment he goes: there, and out of it striking. From the air he goes straight from where
    // he hangs: `wardUp` is kept until he is gone, `wardFrame`)
    if (T?.e) begin('blink', { t: 0.16, was: 0.16, clear: true });
    else wardDown();
  }
  function wardFrame(dt) {
    // (hung in the air, his standing for them over: down, once his going back at his foe has taken him from there, or at once if there is none)
    if (wardFor <= 0) { if (wardUp && !(act?.kind === 'blink' && !act.went)) wardDown(); return; }
    wardFor -= dt;
    if (phase !== 'ally' || !me.alive || player.felled) { wardEnd(false); return; }
    if (wardFor <= 0) { wardEnd(true); return; }
    if (seizedBy || sundered.on || clutched) return;
    wardPost(); wardRest -= dt;
    const d = Math.hypot(walker.feet.x - me.pos.x, walker.feet.z - me.pos.z);
    if (d > WARD.post + WARD.again && wardRest <= 0 && !rush.on && (!act || act.kind === 'guard')) wardGo();
    // (his arms across him for as long as he stands for them: what he has learned, from before him, gets through the less)
    if (!act && !air2) begin('guard', { dur: 99, ward: true });
    // (he faces out the way they look: what he is set against is what they are looking at)
    if (act?.kind === 'guard') yaw += wrap(wardYaw - yaw) * Math.min(1, dt * 12);
    // (and he keeps their height: up with them as they leave the ground, down with them as they come to it)
    if (!air2) {
      const gy = ground(me.pos.x, me.pos.z), to = wardLevel();
      if (to - gy > 0.4 || wardUp) { if (!wardUp) { wardUp = true; rootY = Math.max(rootY, gy); } rootY += clamp(to - rootY, -WARD.rise * dt, WARD.rise * dt); if (rootY <= gy + 0.05 && to <= gy + 0.05) { wardUp = false; rootY = gy; } }
    }
  }
  // (another that he has in his left hand, lifted before his face: Sister Lize, who is where his hand is the while; and
  // which of the things he does are a blow that can be met)
  let clutched = null;
  const STRIKES = new Set(['swing', 'chop', 'punch', 'backhand', 'whirl', 'lunge', 'rise', 'kick']);
  // (what whoever plays has taken from him, and what another has; how he was ended: by another, and whether burnt to ash at a stroke)
  let tookYours = 0, tookOthers = 0, slain = false, ashen = false, won = false;
  const others = (h) => Boolean(h?.from && h.from !== player && h.from.faction !== 'player' && entities.list.includes(h.from));
  const preyVel = V();
  me.prey = {
    name: 'Mahoraga', of: me, most: 100,
    get pos() { return me.pos; }, get alive() { return me.alive; },
    get felled() { return !me.alive || (phase !== 'fight' && phase !== 'ally'); },
    get held() { return seizedBy !== null; }, get locked() { return seizedBy !== null; },
    /** Whether he has learned two things through, and is awake. */
    get awake() { return awake(); },
    get life() { return (100 * life) / LIFE; }, get hurt() { return 0; },
    hold(by, as = 'ash') {
      // (what he has learned to its end has no hold on him: her hands close on nothing, and so do his canes. `as`: what the hold is learned as)
      // (nor on him while he stands for whoever plays, his arms across him: set against it, he is not taken from before them)
      if (seizedBy || wardFor > 0 || !me.alive || (phase !== 'fight' && phase !== 'ally') || sundered.on || !body || adapt.level(as) >= STEPS) return false;
      seizedBy = by; seizedFor = 0; freedT = 0; seizedAs = as; heldFor = 0; preyVel.set(0, 0, 0);
      dropJuggle(); dropSlab(); letGo(); spiked.who = null; air2 = null; aloft = false; slide.on = false; vel.set(0, 0, 0);
      act = null; begin('seized');
      return true;
    },
    release(by) { if (seizedBy !== by) return; seizedBy = null; freedT = 0.07; },
    /**
     * A cut of another's through him (a sheet, as their Cleave's is; `kind`, what he learns it as): by what he has
     * learned of it he is taken apart, or only opened, or it is turned. Says whether it went through him.
     */
    cut(sheet, kind, amount, by) {
      if (seizedBy || clutched || caught || juggle.who) return false;
      return sunder(sheet, kind, amount, { kind: 'blow', phenomenon: kind, from: by });
    },
    /** He takes hold of another in his left hand and lifts them before his face (it is theirs to be where his hand is: `fist`). Says whether he does. */
    clutch(who) {
      // (nor does he take another in his hand while he stands for whoever plays: his arms are across him)
      if (seizedBy || clutched || wardFor > 0 || !me.alive || (phase !== 'fight' && phase !== 'ally') || sundered.on || !body || armOff || armGrow >= 0 || air2 || aloft || juggle.who || caught) return false;
      act = null; begin('clutch'); if (act?.kind !== 'clutch') return false;
      clutched = who; yaw = Math.atan2(who.pos.x - me.pos.x, who.pos.z - me.pos.z); vel.set(0, 0, 0);
      say('swing', { p: me.pos, big: 0.7 });
      return true;
    },
    get clutching() { return clutched !== null && act?.kind === 'clutch'; },
    get fist() { return fistL; },
    /** What he had in his hand is out of it: his arm torn off by it at the elbow (`torn`: the way it went), or only let go. */
    unclutch(torn = null) {
      if (!clutched) return;
      clutched = null; if (act?.kind === 'clutch') act = null;
      if (torn) { tearArm({ dir: torn }); begin('stagger', { heavy: true }); shake = Math.max(shake, 0.6 * Math.max(0, 1 - camera.position.distanceTo(me.pos) / 50)); }
    },
    /** Whether a blow of his is on its way just now (to be met by another's). */
    get striking() { return Boolean(act) && STRIKES.has(act.kind) && act.t / act.dur > 0.2 && act.t / act.dur < 0.55; },
    /** Met, blade on blade: what he was doing is over, and he is driven back by it. */
    parried(dir) { act = null; vel.addScaledVector(dir, 16); begin('stagger', { heavy: false }); if (act) act.dur = 0.6; },
    /** Burnt in the hold: her fire, to be learned as hers. */
    burn(n, by) { takes({ kind: 'fire', phenomenon: 'ember', amount: n * 11, from: by ?? seizedBy }); },
    walker: {
      get feet() { return me.pos; }, vel: preyVel, flying: false, air: 0,
      get yaw() { return yaw; },
      get grounded() { return !seizedBy && freedT <= 0 && !air2 && !aloft; }, set grounded(v) { /* (hers to say of a player; of him it is what he is doing) */ },
    },
  };
  function thrownOff() {
    const sp = Math.hypot(preyVel.x, preyVel.z), up = preyVel.y, gy = ground(me.pos.x, me.pos.z), high = me.pos.y - gy;
    act = null;
    if (sp > 2 || Math.abs(up) > 3 || high > 0.6) {
      const T = clamp(0.45 + Math.max(0, up) / 28 + high / 30, 0.45, 1.5), far = Math.min(22, sp * T);
      const to = V(me.pos.x + (sp > 0.01 ? (preyVel.x / sp) * far : 0), 0, me.pos.z + (sp > 0.01 ? (preyVel.z / sp) * far : 0));
      const hx = to.x - world.home[0], hz = to.z - world.home[1], hd = Math.hypot(hx, hz), edge = world.edge - 3;
      if (hd > edge) { to.x = world.home[0] + (hx / hd) * edge; to.z = world.home[1] + (hz / hd) * edge; }
      leapTo(to, T, 'thrown');
    } else { me.pos.y = gy; rootY = gy; }
    preyVel.set(0, 0, 0);
  }

  // ===================================================================================== being struck, and adapting
  function takes(h) {
    if (!me.alive || (phase !== 'fight' && phase !== 'ally')) return;
    // (a blow or a shock, from another like him: he is shown that too, and learns it as he learns any of it)
    const body2 = h.kind === 'blow' || h.kind === 'shock', kind = h.phenomenon ?? (body2 ? 'impact' : h.kind), raw = Math.max(0, h.amount) * (body2 ? 7 : 1);
    if (!PHENOMENA[kind]) return;
    // A General who has learned the same phenomenon can change how he delivers it.
    const rival = h.from?.adaptation;
    const refinement = rival ? rival.level(kind) : 0;
    // (with his arms across him, what comes from before him gets through the less)
    const guarded = act?.kind === 'guard' && act.t > 0.1 && GUARDS.has(kind) && adapt.level(kind) > 0 && before(h);
    const res = RESIST[Math.max(0, adapt.level(kind) - refinement)] * (guarded ? GUARDED : 1), full = raw * res;
    // (theirs, and whoever plays carrying his wheel for him (burden.js): what another does to him is theirs to take, by
    // how much of him it would have taken, and none of it his; he is shown it all the same, and learns it. Not what he
    // took in their place as their protector, `warded`: that is his.)
    const borne = Boolean(bearer) && !h.warded && h.from !== player && h.from?.faction !== 'player' && bearer(kind, full / LIFE, h) === true, dealt = borne ? 0 : full;
    if (raw > THROWN && !rival) { mind.saw(kind); if (adapt.level(kind) >= 3) mind.punish(kind); }
    if (guarded && raw > THROWN) { say('deflect', { p: me.pos }); shake = Math.max(shake, 0.2); }
    life -= dealt;
    if (others(h)) tookOthers += Math.min(dealt, LIFE); else tookYours += Math.min(dealt, LIFE);
    if (dealt > 0) broken(kind, h);
    if (dealt >= TEAR && TEARS.has(kind)) tearArm(h);
    // (borne for him, what would have ended him or all but: the wheel turns `BORNE_STEPS` for it at the most, so that
    // it is borne more than once before he withstands it himself)
    adapt.expose(kind, raw * ADAPT_PACE * (SLOWLY[kind] ?? 1), dealt, borne && (h.ashen || full >= LIFE * 0.5) ? BORNE_STEPS : 0);
    if (dealt > 2) hit = Math.min(1, Math.max(hit, 0.2 + dealt / 300));
    stainAt(kind, h, dealt);
    if (kind === 'fire' || kind === 'ember' || kind === 'blast' || kind === 'nova' || kind === 'red' || kind === 'redshot' || kind === 'zoltraak' || kind === 'scorpius' || kind === 'helix') burn = Math.min(1, burn + dealt / (kind === 'nova' ? 1600 : 900));
    if (kind === 'cold' && !borne) { rime = Math.min(1, rime + raw / 220 * res); status.chill = Math.min(1, status.chill + (raw / 160) * res); }
    // (growth: it grows over him and holds him back, until he has learned to tear out of it)
    if (kind === 'growth' && !borne) { moss = Math.min(1, moss + (raw / 150) * res); status.chill = Math.min(0.85, status.chill + (raw / 110) * res); }
    if (!borne) {
      if (kind === 'pillars') flatten(Math.min(0.85, raw / 320) * res);
      else if (h.crush || kind === 'ursa') flatten((h.crush ?? Math.min(0.85, raw / 320)) * res);
    }
    if (kind === 'slash' || kind === 'void' || kind === 'blast' || kind === 'shrine' || kind === 'lattice' || kind === 'zoltraak' || kind === 'cosmos' || kind === 'orion') wound = Math.min(1, wound + dealt / 650);
    // driven: by wind, a blast or a pull, so far as he has not learned to stand against it
    // (and by what Gilgamesh throws at him, his blade, his chains: each thing of the king's that he has learned moves him the less)
    const brace = ['wind', 'gravity', 'blast', 'impact', 'stone', 'space', 'cloth', 'red', 'redshot', 'blue', 'lapse', 'stand', 'barrage', 'treasure', 'sickle', 'chain', 'parting', 'briar', 'thicket', 'cosmos', 'orion', 'ursa', 'cassiopeia', 'scorpius', 'draco', 'helix', 'pillars'].includes(kind) ? adapt.resist(kind) : 1;
    // (standing for whoever plays, he is set against it: driven a quarter as far, and not taken off his feet, or he
    // would be thrown from before them by the first blow he took there, as Sister Lize's threw him eleven metres off)
    if (h.push && h.dir) vel.addScaledVector(h.dir, h.push * brace * 0.6 * (wardFor > 0 ? 0.25 : 1));
    // (Gilgamesh's things come many to the second: only the great ones take him off his feet, not each blade of them)
    const kings = kind === 'treasure' || kind === 'sickle' || kind === 'chain' || kind === 'parting';
    // (and so with Brother Ansel's briar, whose canes and great briars come at him one after another: each of them
    // took him off his feet, and he was in the air for most of a fight with him, thrown again as he came down. Only
    // his club does now, and the great blow; and not twice in a breath)
    const briars = kind === 'briar' || kind === 'thicket';
    if (briars && (thrownAt > air.uniforms.uNow.value - 3.2 || dealt <= 150)) h = { ...h, lift: 0 };
    else if (briars && h.lift >= 7) thrownAt = air.uniforms.uNow.value;
    // (And so with every other who is against him. Carmilla's claws, her needles and her lunge each lift a little, and
    // each took him off his feet: against her he was thrown 28 times in 46 seconds and in the air for half of them,
    // thrown again as he came down, so that he seemed to leap over and over ("regle le probleme des sauts en boucle sur
    // mahoraga"). Of another's blows only the great ones throw him now, as of the king's; whoever plays' own throw him
    // as they did, a gust's among them; and nothing throws him twice in a breath, `THROW_REST`, whoever it is.)
    const theirs = others(h), great = h.lift >= 7 && dealt > 150, nowT = air.uniforms.uNow.value;
    if (h.lift && kind !== 'pillars' && wardFor <= 0 && (kings || briars ? great : rival ? h.lift >= 7 && dealt > 65 : theirs ? great : true) && brace > 0.3 && !air2 && !aloft && (briars || nowT - thrownAt > THROW_REST)) {
      thrownAt = nowT;
      leapTo(tmp3.copy(me.pos).addScaledVector(h.dir ?? fwd(), 4 + h.lift), 0.5 + 0.1 * h.lift, 'thrown');
    }
    if (dealt > 30) say('hurt', { p: me.pos, kind, big: Math.min(1, dealt / 600) });
    if (LIMITLESS.has(kind) && life > 0) limbs(kind, h, raw);
    // (what hurt him badly, and that he has not learned to stand against, rocks him)
    if (dealt > 240 && !unshaken && !march.on && adapt.level(kind) < 2 && (!act || !['leap', 'stagger', 'thrown', 'aerial'].includes(act.kind))) begin('stagger', { heavy: dealt > 700 });
    // (the world held a moment at a great blow: one of whoever plays'. Struck so by another, it only shakes, the less the further off)
    if (dealt > 140) { const theirs = others(h); if (!theirs) slow = Math.max(slow, 0.07); shake = Math.max(shake, Math.min(1.3, 0.4 + dealt / 900) * (theirs ? 0.5 * Math.max(0, 1 - camera.position.distanceTo(me.pos) / 32) : 1)); }
    if (life <= 0) die(h);
  }
  /** Whether what struck him came from before him. */
  function before(h) {
    let x = 0, z = 0;
    if (h.at) { x = h.at.x - me.pos.x; z = h.at.z - me.pos.z; } else if (h.dir) { x = -h.dir.x; z = -h.dir.z; }
    return x * Math.sin(yaw) + z * Math.cos(yaw) > 0.2 * Math.hypot(x, z);
  }
  // ---- what is done to him, seen: it comes of what life he has lost, and goes only as the wheel turns ----
  function chips(p, way, n, inward) {
    if (grade?.name === 'low') n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const x = way.x + rnd(0.9), y = way.y + rnd(0.9), z = way.z + rnd(0.9), far = 1.1 + 1.3 * Math.random(), T = 0.28 + 0.16 * Math.random();
      if (inward) fx.spawn({ kind: i % 2 ? 3 : 4, x: p.x + x * far, y: p.y + y * far, z: p.z + z * far, vx: -x * far / T, vy: -y * far / T, vz: -z * far / T, life: T, size: i % 2 ? [0.2, 0.1] : [0.11, 0.07], colour: i % 2 ? [1, 0.86, 0.5] : [0.84, 0.82, 0.78], rot: Math.random() * TAU, spin: rnd(9) });
      else fx.spawn({ kind: 4, x: p.x + rnd(0.2), y: p.y + rnd(0.2), z: p.z + rnd(0.2), vx: x * 6, vy: y * 5 + 3, vz: z * 6, life: 1.0 + 0.6 * Math.random(), size: [0.06 + 0.1 * Math.random(), 0.06], colour: i % 3 ? [0.8, 0.78, 0.74] : [0.2, 0.04, 0.05], grav: -15, drag: 0.3, rot: Math.random() * TAU, spin: rnd(12) });
    }
  }
  /** Where a piece is (or was) out of him, in the world now, and the way out of him there. */
  function breakAt(i) {
    const b = body.sites[i];
    body.on(b.bone, b.at, chipAt);
    chipWay.set(chipAt.x - me.pos.x, 0, chipAt.z - me.pos.z).normalize();
  }
  const elbowAt = () => body.at('LFore', chipAt);
  function broken(kind, h) {
    const gone2 = clamp(1 - life / LIFE, 0, 1);
    damTo = Math.max(damTo, gone2);
    if (mending) damShown = Math.max(damShown, gone2);
    if (!body) return;
    const want2 = BREAKS.filter((x) => gone2 >= x).length;
    for (let n = breaks.filter((b) => b.open && !b.shut).length; n < want2; n++) {
      // (of those that are whole, the one that faces what struck him most; the next of them, if it came from nowhere)
      let wx = 0, wz = 0;
      if (h.at) { wx = h.at.x - me.pos.x; wz = h.at.z - me.pos.z; } else if (h.dir) { wx = -h.dir.x; wz = -h.dir.z; }
      const bx = wx * Math.cos(yaw) - wz * Math.sin(yaw), bz = wx * Math.sin(yaw) + wz * Math.cos(yaw);
      let best = -1, bd = -Infinity;
      breaks.forEach((b, i) => {
        if (b.open && !b.shut) return;
        const a = body.sites[i].at, d = (a.x * bx + a.z * bz) / (Math.hypot(a.x, a.z) * (Math.hypot(bx, bz) || 1)) - i * 1e-3;
        if (d > bd) { bd = d; best = i; }
      });
      const b = breaks[best];
      b.open = true; b.shut = false; b.kind = kind;
      breakAt(best); chips(chipAt, chipWay, 20, false);
      say('break', { p: chipAt.clone() });
    }
  }
  /** His left forearm is taken off at the elbow; whatever he was doing with it, he is not. */
  function tearArm(h) {
    if (armOff && armGrow < 0 || !body) return;
    armOff = true; armGrow = -1;
    dropSlab();
    letGo();
    if (act && MOVES[act.kind]?.left || act?.kind === 'hold') act = null;
    elbowAt();
    if (h.dir) chipWay.set(h.dir.x, 0.3, h.dir.z); else left(chipWay).setY(0.3);
    chips(chipAt, chipWay, 30, false);
    say('sever', { p: chipAt.clone() });
  }
  function dropSlab() { if (thrown.held) { thrown.held = false; slab.visible = false; } }
  /** The wheel has turned, and he is mended of what it has undone, from his crown down. */
  function mend(kind, restored) {
    // (one that was still going is done with)
    damShown = damTo; damTo = clamp(1 - life / LIFE, 0, 1); mending = true;
    let over = breaks.filter((b) => b.open && !b.shut).length - BREAKS.filter((x) => damTo >= x).length;
    for (const own of [true, false]) for (const b of breaks) if (over > 0 && b.open && !b.shut && (b.kind === kind) === own) { b.shut = true; over--; }
    if (armOff && armGrow < 0) armGrow = 0;
    lifeHold = 0.2;
    if (wild && restored >= LIFE * 0.1) slow = Math.max(slow, 0.12);
    if (restored > LIFE * 0.02 || armOff) say('mend', { p: me.pos, big: Math.min(1, restored / 700 + (armOff ? 0.4 : 0)) });
  }
  function turned(kind, level, healed) {
    // (two of its eight handles, one after the other: four steps, and it has gone all the way round)
    wheelWant += TAU / 8; notch = 0.12;
    adaptBand = FRONT; adaptPow = 1; haloT = 0; analysing = null;
    const was2 = life, grows = armOff && armGrow < 0;
    life = Math.min(LIFE, life + healed);
    if (kind === 'fire' || kind === 'blast' || kind === 'nova' || kind === 'red' || kind === 'redshot' || kind === 'zoltraak' || kind === 'helix') burnLess = burn * 0.85;
    if (kind === 'cold') { rime = 0; status.chill = 0; }
    if (kind === 'growth') { moss = 0; status.chill = 0; }
    if (kind === 'slash' || kind === 'void' || kind === 'blast' || kind === 'shrine' || kind === 'lattice' || kind === 'zoltraak') { heal = 1; woundLess = wound * 0.8; }
    stainsOf(kind);
    mend(kind, life - was2);
    // (he stands while it mends him; and what he has not committed himself to, he leaves)
    if (mind.mend(grows) && act && !air2 && !slide.on && (act.kind === 'guard' || act.kind === 'burst' || MOVES[act.kind] && act.t / act.dur < MOVES[act.kind].commit)) { dropSlab(); letGo(); act = null; }
    fury = 1 + 0.06 * adapt.turns;
    shake = Math.max(shake, 0.35);
    say('turn', { p: me.pos, level, kind });
    // what comes off him as he adapts: steam for fire, the rime shattering for cold; a breath of light for the rest
    const h = me.pos.y + 0.5 * me.height;
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * TAU, y = me.pos.y + Math.random() * me.height;
      if (kind === 'cold') fx.spawn({ kind: 3, x: me.pos.x + Math.cos(a) * 1.1, y, z: me.pos.z + Math.sin(a) * 1.1, vx: Math.cos(a) * 4, vy: 1 + 3 * Math.random(), vz: Math.sin(a) * 4, life: 0.8, size: [0.12, 0.04], colour: [0.8, 0.95, 1], grav: -9 });
      else if (kind === 'fire' || kind === 'nova' || kind === 'blast') fx.spawn({ kind: 2, x: me.pos.x + Math.cos(a) * 0.9, y, z: me.pos.z + Math.sin(a) * 0.9, vx: Math.cos(a) * 0.6, vy: 1.5 + Math.random(), vz: Math.sin(a) * 0.6, life: 1.6, size: [0.5, 2.2], colour: [0.92, 0.92, 0.95], alpha: 0.3, wind: 0.5 });
      else fx.spawn({ kind: 3, x: me.pos.x + Math.cos(a) * 1.2, y, z: me.pos.z + Math.sin(a) * 1.2, vx: Math.cos(a) * 1.5, vy: 0.5, vz: Math.sin(a) * 1.5, life: 0.7, size: [0.1, 0.03], colour: [1, 0.9, 0.6] });
    }
    void h;
  }
  function die(h = null) {
    if (phase !== 'fight' && phase !== 'ally') return;
    // (ended by another: the world is not stopped for whoever plays, nor their eye taken; and he is theirs to keep
    // only if most of what he took was theirs. Burnt through at a stroke: he is ash where he stands.)
    slain = others(h); ashen = Boolean(h?.ashen);
    // (theirs from this moment, and kept at once: whoever leaves while he is still falling has brought him down all the same)
    if (wild && !ashen && (!slain || tookYours >= tookOthers)) { won = !kept.tamed; kept.tamed = true; kept.ritual = false; keep(); }
    life = 0; act = null; air2 = null; slide.on = false; letGo(); dropJuggle(); notch = 0; wardFor = 0; wardUp = false;
    phase = 'fall'; t = 0; beats.clear();
    // (the wheel will not turn for this: he stays as broken as he is)
    mending = false; damShown = damTo = 1; burnLess = woundLess = 0;
    for (const b of breaks) b.shut = false;
    if (armGrow < GROW[0]) armGrow = -1;
    me.alive = false; entities.remove(me);
    if (wild) hud?.show(false);
    say('fall', { p: me.pos });
    slow = slain ? 0 : 0.6;
    if (ashen) { burn = 1; say('dissolve', { p: me.pos }); }
    dropSlab();
  }

  // ===================================================================================== the ground he goes over
  /** How much it costs to go a little way from p along way w: what stands in it, water, the meadow's edge, a cliff. */
  function costOf(px, pz, wx, wz) {
    let cost = 0;
    for (const d of [2.5, 5, 8]) {
      const x = px + wx * d, z = pz + wz * d;
      const hx = x - world.home[0], hz = z - world.home[1];
      if (Math.hypot(hx, hz) > world.edge - 2) cost += 40;
      for (const c of world.colliders) { if (c.tree?.down) continue; const dd = Math.hypot(c.x - x, c.z - z); if (dd < c.r + 1.1) cost += c.tree ? 1.6 : 4; }
      if (world.ground(x, z) < world.water - 0.2) cost += 0.8;
      if (Math.abs(world.ground(x, z) - world.ground(px, pz)) > 1.8 * (d / 2.5)) cost += 2.5;
      if (ruin && d < 6 && ruin.touches(tmp3.set(x, world.ground(x, z) + 2.5, z), 1.1)) cost += 0.5;
    }
    return cost;
  }
  /** The way to go toward a place: straight, unless something better lies a little to one side. */
  let steerT = 0;
  const steered = V();
  function steer(to, out) {
    if (steerT > 0) return out.copy(steered);
    steerT = 0.2;
    const dx = to.x - me.pos.x, dz = to.z - me.pos.z, l = Math.hypot(dx, dz) || 1, a0 = Math.atan2(dx / l, dz / l);
    let best = Infinity, ba = a0;
    for (const off of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6]) {
      const a = a0 + off, c = costOf(me.pos.x, me.pos.z, Math.sin(a), Math.cos(a)) + Math.abs(off) * 1.2;
      if (c < best) { best = c; ba = a; }
    }
    return out.copy(steered.set(Math.sin(ba), 0, Math.cos(ba)).multiplyScalar(best > 30 ? 0.3 : 1));
  }
  /** Whatever is built in his way, as he goes: broken through; and the trees he walks into, broken down. */
  function smash(dt) {
    smashCool -= dt;
    const sp = Math.hypot(vel.x, vel.z);
    if (smashCool > 0 || sp < 1.5) return;
    const f = fwd(V());
    for (const h of [1.2, 2.8, 4.4]) {
      const p = tmp3.copy(me.pos).addScaledVector(f, 1.6).setY(me.pos.y + h);
      if (ruin?.touches(p, 1.2)) {
        ruin.blast(p, 3.2, 1.2 + 0.25 * sp);
        smashCool = 0.22;
        say('crash', { p: p.clone(), big: 0.5 });
        for (let i = 0; i < 14; i++) fx.spawn({ kind: 2, x: p.x + rnd(1), y: p.y, z: p.z + rnd(1), vx: f.x * 3 + rnd(2), vy: 1 + Math.random(), vz: f.z * 3 + rnd(2), life: 1.6, size: [0.8, 3], colour: [0.62, 0.56, 0.48], alpha: 0.35, drag: 1.2 });
        vel.multiplyScalar(0.8);
        break;
      }
    }
    for (const c of (world.collidersNear ? [...world.collidersNear(me.pos.x + f.x * 1.2, me.pos.z + f.z * 1.2, 1.4)] : world.colliders)) {
      if (!c.tree || c.tree.down) continue;
      if (Math.hypot(c.x - me.pos.x - f.x * 1.2, c.z - me.pos.z - f.z * 1.2) < c.r + 1.3) {
        ruin?.blast(tmp3.set(c.x, world.ground(c.x, c.z) + 1.5, c.z), 2.6, 1.8);
        c.tree.shake = 1; world.treeChanged?.(c.tree);
        smashCool = 0.3;
      }
    }
  }

  // ===================================================================================== what he does
  // Each thing he does is a move with a length (s, at his own pace), what he does with his body as it goes (`pose`, from
  // 0 to 1 through it), and what happens at its moments (`tick`, from the last frame's moment to this one's).
  const ACTS = {
    swing: { dur: 1.5, track: 0.38 }, chop: { dur: 1.9, track: 0.42 }, punch: { dur: 1.15, track: 0.36 }, stomp: { dur: 1.3, track: 0.3 },
    leap: { dur: 0, track: 0 }, throw: { dur: 2.3, track: 0.62 }, worldcut: { dur: 2.6, track: 0.36 },
    parry: { dur: 0.85, track: 0.4 }, dodge: { dur: 0.75, track: 0 }, guard: { dur: 1.25, track: 1 }, burst: { dur: BURST.coil + BURST.takes + 0.05, track: 0.35 },
    grab: { dur: 2.2, track: 0.24 }, hold: { dur: 1.35, track: 0 }, stagger: { dur: 1.3, track: 0 }, thrown: { dur: 0, track: 0 }, seized: { dur: 99, track: 0 }, clutch: { dur: 99, track: 0 }, howl: { dur: 1.6, track: 0 },
    backhand: { dur: 1.1, track: 0.3 }, whirl: { dur: 1.5, track: 0.3 }, lunge: { dur: 1.25, track: 0.34 }, rise: { dur: 1.2, track: 0.36 }, wave: { dur: 1.3, track: 0.36 }, kick: { dur: 1.1, track: 0.36 },
    aerial: { dur: 99, track: 0 },
    blink: { dur: 0.4, track: 0 }, flip: { dur: 1.3, track: 0.12 },
  };
  // (where in each blow it may run on into another; and how far into the next it is begun, being begun from a blow and not from standing)
  // (a chop and a whirl run on into nothing; but he is asked all the same, for the blow a string of his ends on: `follow`)
  const CHAIN = { swing: 0.7, backhand: 0.56, punch: 0.68, lunge: 0.66, rise: 0.66, kick: 0.64, chop: 0.74, whirl: 0.76 };
  const START = { swing: 0.16, backhand: 0.1, chop: 0.2, rise: 0.14, whirl: 0.14, lunge: 0.14, kick: 0.12 };
  // (what goes by its own clock, whatever he has learned)
  const STEADY = new Set(['leap', 'thrown', 'burst', 'guard', 'hold', 'aerial', 'blink', 'flip']);
  const AMPLE = new Set(['swing', 'backhand', 'chop', 'rise', 'whirl', 'lunge', 'kick', 'punch', 'aerial']), STROKES = new Set(['swing', 'backhand', 'chop', 'rise', 'whirl', 'lunge', 'aerial', 'flip']);
  const BLADED = new Set(['swing', 'chop', 'parry', 'worldcut', 'backhand', 'wave', 'whirl', 'lunge', 'rise', 'aerial', 'flip']);
  function begin(kind, o = {}) {
    kind = fit(kind);
    // (rocked while he held it up, he lets it go; and whoever he had hold of)
    dropSlab();
    if (kind !== 'hold') letGo();
    // (struck out of the air, or turned to something else there: whoever he had up there is let go, and he comes down)
    if (kind !== 'aerial') { dropJuggle(); if (aloft) fallFrom(); }
    if (!o.carry) slide.on = false;
    mind.began(kind);
    act = { kind, t: 0, dur: (ACTS[kind]?.dur ?? 1) * (o.heavy ? 1.6 : 1), was: 0, hits: new Set(), after: last === 'burst' && kind !== 'burst', found: false, n: 0, tempo: 1, ...o };
    // (how wide he goes about it, and how this one differs from the last of its kind: wider, once he has learned two things to their end)
    const up2 = awake();
    act.amp = AMPLE.has(kind) ? (up2 ? 1.34 : 1.16) : 1; act.vary = [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1];
    // (and the stroke his blade leaves then: every blow's, faint; or only the one a string ends on, full. `markFrame`)
    if (up2 && STROKES.has(kind)) {
      if (irisMode === 'each') { act.iris = 0.6; act.surge = 1.2; } else if (o.finisher) { act.iris = 1; act.surge = 1.6; }
    }
    last = kind;
    if (BLADED.has(kind)) trail.length = 0;
    if (kind === 'guard') say('guard', { p: me.pos });
    if (kind === 'stagger') say('stagger', { p: me.pos, heavy: o.heavy });
  }
  /** What he was doing is over: his mind is told, and may have a second blow to follow it. */
  function over() {
    const a = act;
    act = null; letGo();
    const o = mind.ended(a.kind, Boolean(a.found || a.hits.size), sense, Boolean(a.after), a.n ?? 0);
    if (o) begin(o.move, { second: o.second });
  }
  /** Part-way through a blow it may run on into another: begun from where this one has got to, and quicker than it. */
  function follow() {
    const at = CHAIN[act.kind];
    if (!at || stillChain || act.asked || act.t / act.dur < at || air2 || slide.on || aloft || juggle.who || act.launched) return;
    act.asked = true;
    const o = mind.follow(act.kind, Boolean(act.found || act.hits.size), sense, act.n ?? 0);
    if (!o) {
      // (two things learned to their end: a string of his does not simply stop. It ends on one blow more, and that one is the worst of them)
      if (!awake() || irisMode !== 'last' || (act.n ?? 0) < 1 || act.finisher || !sense.any || sense.up > 3 || !has('RHand') || sense.dist > 70) return;
      // (however far the last blow threw them: he is beside them of a sudden for it; or, with nowhere to stand there, he goes at them along his point)
      const T = target(), n = (act.n ?? 0) + 1, to = sense.dist > 5.5 && T?.e ? about(T, 3.4) : null;
      const kind = sense.dist > 5.5 && !to ? 'lunge' : act.kind === 'chop' ? 'whirl' : 'chop', from = (START[kind] ?? 0) * (ACTS[kind]?.dur ?? 1);
      if (to) { flitAt = realClock; flit(to, T); }
      begin(kind, { second: true, n, tempo: quicken(n), t: from, was: from, finisher: true, asked: true });
      if (!to) stepIn(kind);
      return;
    }
    const n = (act.n ?? 0) + 1, from = (START[o.move] ?? 0) * (ACTS[o.move]?.dur ?? 1);
    begin(o.move, { second: true, n, tempo: quicken(n), t: from, was: from });
    stepIn(o.move);
  }
  /** He comes on after them as he goes into a blow of a string: a step that takes him to where it will find them. */
  function stepIn(move) {
    const T = target();
    if (!T || move === 'lunge' || move === 'flip' || move === 'blink') return;
    // (two things learned to their end: where a step would not bring him to them, he is simply there, at their side.
    // Only then, and once to a string: a thing that is elsewhere at every blow cannot be fought, nor looked at.)
    { const reach = move === 'kick' ? 2.9 : move === 'punch' ? 2.6 : 3.4, far = Math.hypot(T.p.x - me.pos.x, T.p.z - me.pos.z);
      if (awake() && T.e && far > reach + 2.2 && realClock - flitAt > 2.4 && Math.random() < 0.6) { const to = about(T, reach); if (to) { flitAt = realClock; flit(to, T); return; } } }
    const dx = T.p.x - me.pos.x, dz = T.p.z - me.pos.z, d = Math.hypot(dx, dz), want = d - (move === 'kick' ? 2.9 : move === 'punch' ? 2.6 : 3.4);
    if (d > 0.5) yaw += wrap(Math.atan2(dx, dz) - yaw) * 0.75;
    if (want > 0.6) {
      const dir = V(dx / d, 0, dz / d), far = clearWay(dir, Math.min(want, 7));
      if (far > 0.5) { slide.on = true; slide.light = true; slide.t = 0; slide.takes = 0.12 + 0.012 * far; slide.from.copy(me.pos); slide.to.copy(dir).multiplyScalar(far).add(me.pos); }
    }
  }
  /** Up, over, and down on a place, landing in so many seconds. */
  function leapTo(to, T, kind = 'leap') {
    const from = me.pos.clone(), gy = ground(to.x, to.z), top = Math.max(from.y, gy) + Math.max(3.5, Math.min(22, (to.y ?? gy) - gy + 3)) + 0.4 * Math.hypot(to.x - from.x, to.z - from.z) * 0.15;
    air2 = { from, to: V(to.x, gy, to.z), T, t: 0, top };
    if (kind === 'leap') { begin('leap', { dur: 0.42 + T + 0.75, crouch: 0.42 }); air2.wait = 0.42; say('leap', { p: me.pos }); }
    else { begin('thrown', { dur: T + 0.9, crouch: 0 }); air2.wait = 0; }
  }
  /** The point of his blade, its root, and his fists, in the world now. */
  const blade0 = V(), blade1 = V(), fistL = V(), fistR = V();

  /** Whoever is struck by him there: a blow, which fells (the blade, a fist, a landing), or a shock, which throws. */
  function strike(kind, at, r, amount, push, lift, to = null) {
    const blade = Boolean(to);
    const sustained = blade || act?.kind === 'punch' && at === fistL;
    return entities.harm({ kind, at, r, amount: amount * might() * (act?.surge ?? 1), to, push, lift, from: me,
      // (the blade cuts as deep wherever along it they are: by how near they were, the first touch of it was all they had)
      phenomenon: blade ? 'slash' : null, exclude: sustained ? act?.hits : null, falloff: !blade });
  }
  /** What breaks where he strikes: whatever is built, the ground, the grass and the trees about it. */
  function ruinAt(p, r, power, dig = 0, line = null) {
    ruin?.blast(tmp3.copy(p).setY(p.y + 0.8), r, power);
    if (dig && world.digs && ground(p.x, p.z) > world.water) {
      world.dig(p.x, p.z, dig, dig * 0.35);
      ruin?.heave?.(p.x, p.z, dig, { sods: Math.round(6 + dig * 3), clods: Math.round(14 + dig * 7), power: 0.6 + 0.1 * dig });
    }
    if (line && world.digs && line.length > 1) world.gash(line, 0.8, 0.9);
    for (const tr of world.trees) if (tr && Math.hypot(tr.x - p.x, tr.z - p.z) < r * 3) { tr.shake = 1; world.treeChanged(tr); }
  }
  /** A ring of dust and earth out of the ground at p, and a shock through the grass and the air. */
  function burstAt(p, big, wet = false) {
    const n = Math.round(30 + 40 * big);
    // (a ring of dust that runs out low along the ground, and does not hang in the eye)
    for (let i = 0; i < n * 0.6; i++) { const a = (i / (n * 0.6)) * TAU + rnd(0.1), s = (7 + 8 * Math.random()) * (0.6 + big); fx.spawn({ kind: 2, x: p.x + Math.cos(a) * 1.4, y: p.y + 0.3, z: p.z + Math.sin(a) * 1.4, vx: Math.cos(a) * s, vy: 0.3 + 0.8 * Math.random(), vz: Math.sin(a) * s, life: 1.4 + 1.2 * Math.random(), size: [0.9 + 0.6 * big, 2.6 + 2.2 * big], colour: wet ? [0.86, 0.9, 0.96] : [0.44, 0.39, 0.33], alpha: 0.34, drag: 1.9 }); }
    for (let i = 0; i < n * 2; i++) { const a = Math.random() * TAU, s = 3 + 12 * Math.random() * (0.5 + big); fx.spawn({ kind: 4, x: p.x + rnd(1.5), y: p.y + 0.3, z: p.z + rnd(1.5), vx: Math.cos(a) * s, vy: 5 + 14 * Math.random() * (0.4 + big), vz: Math.sin(a) * s, life: 1.6 + Math.random(), size: [0.1 + 0.12 * Math.random(), 0.12], colour: Math.random() < 0.5 ? [0.3, 0.2, 0.1] : [0.18, 0.12, 0.07], grav: -16, drag: 0.4, rot: Math.random() * 6.3, spin: rnd(12) }); }
    fx.spawn({ kind: 6, x: p.x, y: p.y + 1, z: p.z, life: 0.25, size: [6 + 8 * big, 14 + 20 * big], colour: [1, 0.93, 0.8], alpha: 0.35 });
    shock.centre.copy(p); shock.r = 0; shock.p = 0.6 + 0.6 * big; shock.on = true;
    U.uShock.value.set(p.x, p.z, 0, 2.2 * big + 0.8);
    U.uPush.value[0].set(p.x, p.z, 4 + 18 * big, 2.2 + 2 * big);
    pushT = 0;
    shake = Math.max(shake, 0.6 + 1.4 * big * Math.max(0.2, 1 - camera.position.distanceTo(p) / 60));
    punch = Math.max(punch, 0.4 + 0.6 * big);
  }
  let pushT = 9;

  // ---- each move: what he does with himself, and what happens ----
  // (his body is described as he faces, in units: +x his left, +y up, +z ahead)
  function actPose(P, u, k = act.kind) {
    if (k === 'worldcut') {
      // (He makes ready, and is seen to: his feet set wide and his weight sunk between them, turned away to his left
      // with the blade drawn back level past his left hip, his free hand held out before him at what he will cut,
      // open; and he is still. Then it is across, level, all at once, and he stays as it ended, the blade out at his right.)
      const c = 0.22, h = 0.575, x = 0.61, e = 0.82;
      const wind = flow(u, [[0, 0], [c, 0.9], [h, 1], [x, 0], [1, 0]]), out = flow(u, [[0, 0], [h, 0], [x, 1], [e, 1], [1, 0]]);
      P.armR = { at: flow(u, [[0, P.armR.at], [c, [0.6, 0.84, -0.16]], [h, [0.7, 0.8, -0.34]], [0.592, [0.1, 0.98, 1.12]], [x, [-0.98, 0.96, 0.22]], [e, [-1.0, 0.92, 0.12]], [1, P.armR.at]]), bend: flow(u, [[0, [-0.4, -1, -0.3]], [c, [0.2, -1, 0.5]], [h, [0.3, -1, 0.6]], [x, [-0.2, -1, 0.1]], [1, [-0.4, -1, -0.3]]]) };
      P.armL = { at: flow(u, [[0, P.armL.at], [c, [0.16, 1.3, 0.86]], [h, [0.12, 1.34, 0.92]], [x, [0.66, 1.0, -0.34]], [e, [0.64, 1.0, -0.3]], [1, P.armL.at]]), bend: [0.5, -0.6, -0.4] };
      const tw = 56 * wind - 42 * out;
      P.chest[1] += tw * 0.55; P.upper[1] += tw * 0.45; P.hipTurn[1] += tw * 0.3; P.neck[1] -= tw * 0.8; P.head[1] -= tw * 0.12;
      const sink = wind + 0.8 * out;
      P.hips[1] -= 0.3 * sink; P.hips[2] += -0.06 * wind + 0.1 * out;
      P.spine[0] += 14 * sink; P.chest[0] += 8 * sink; P.neck[0] -= 16 * sink;
      P.wide = sink;
    } else if (k === 'swing' || k === 'parry') {
      const w = 0.38, s = 0.52, e = 0.62;
      // (a cut down and across, from high over his left shoulder to low at his right: he is far taller than what he
      // cuts at, and stoops into it, so that the blade comes through at the height of a man)
      const lv = false;
      P.armR = { at: flow(u, [[0, P.armR.at], [w, [0.3, 1.38, 0.12]], [s, [-0.16, lv ? 1.1 : 0.56, 0.92]], [e, [-0.82, lv ? 1.0 : 0.46, 0.3]], [1, P.armR.at]]), bend: flow(u, [[0, [-0.4, -1, -0.3]], [w, [0, -1, 0.6]], [s, [-0.3, -1, 0]], [e, [0, -1, 0.2]], [1, [-0.4, -1, -0.3]]]) };
      const tw = flow(u, [[0, 0], [w, 30], [s, -5], [e, -34], [1, 0]]), stoop = flow(u, [[0, 0], [w, 4], [s, lv ? 10 : 26], [e, lv ? 10 : 24], [1, 0]]);
      P.chest[1] += tw * 0.6; P.upper[1] += tw * 0.4; P.hipTurn[1] += tw * 0.25; P.neck[1] -= tw * 0.5;
      P.spine[0] += stoop * 0.55; P.chest[0] += stoop * 0.45; P.neck[0] -= stoop * 0.6;
      P.armL.at = flow(u, [[0, P.armL.at], [w, [0.52, 1.2, -0.1]], [e, [0.42, 0.95, 0.5]], [1, P.armL.at]]);
      P.hips[1] += flow(u, [[0, 0], [w, -0.04], [s, lv ? -0.1 : -0.24], [e, lv ? -0.1 : -0.22], [1, 0]]);
    } else if (k === 'chop') {
      P.armR = { at: flow(u, [[0, P.armR.at], [0.42, [-0.18, 2.12, 0.02]], [0.55, [-0.16, 0.9, 0.78]], [0.78, [-0.16, 0.92, 0.76]], [1, P.armR.at]]), bend: flow(u, [[0, [-0.4, -1, -0.3]], [0.42, [-1, 0.1, -0.3]], [0.55, [-0.6, -0.4, -0.2]], [1, [-0.4, -1, -0.3]]]) };
      P.armL.at = flow(u, [[0, P.armL.at], [0.42, [0.45, 1.4, 0.2]], [0.55, [0.42, 0.95, 0.35]], [1, P.armL.at]]);
      const p2 = flow(u, [[0, 0], [0.42, -12], [0.55, 32], [0.78, 30], [1, 0]]);
      P.spine[0] += p2 * 0.35; P.chest[0] += p2 * 0.35; P.upper[0] += p2 * 0.3; P.neck[0] -= p2 * 0.4;
      P.hips[1] += flow(u, [[0, 0], [0.42, 0.02], [0.55, -0.2], [0.78, -0.18], [1, 0]]);
    } else if (k === 'punch') {
      // (his left fist raised high, and brought down like a hammer on what is before him)
      P.armL = { at: flow(u, [[0, P.armL.at], [0.36, [0.46, 1.62, -0.08]], [0.48, [0.12, 0.34, 0.98]], [0.66, [0.14, 0.36, 0.95]], [1, P.armL.at]]), bend: flow(u, [[0, [0.4, -1, -0.3]], [0.36, [0.8, 0.2, -0.6]], [0.48, [0.4, -0.6, -0.4]], [1, [0.4, -1, -0.3]]]) };
      const tw = flow(u, [[0, 0], [0.36, -22], [0.48, 20], [0.66, 18], [1, 0]]), stoop = flow(u, [[0, 0], [0.36, -6], [0.48, 34], [0.66, 32], [1, 0]]);
      P.chest[1] += tw * 0.6; P.upper[1] += tw * 0.4; P.hipTurn[1] += tw * 0.3; P.neck[1] -= tw * 0.5;
      P.armR.at = flow(u, [[0, P.armR.at], [0.36, [-0.4, 1.2, 0.4]], [0.48, [-0.55, 0.8, 0.1]], [1, P.armR.at]]);
      P.spine[0] += stoop * 0.55; P.chest[0] += stoop * 0.45; P.neck[0] -= stoop * 0.5;
      P.hips[1] += flow(u, [[0, 0], [0.36, 0.02], [0.48, -0.26], [0.66, -0.24], [1, 0]]);
    } else if (k === 'stomp') {
      P.armL.at = [0.66, 1.3, 0.12]; P.armR.at = [-0.66, 1.25, 0.15];
      const lift = flow(u, [[0, 0], [0.42, 1], [0.5, 0], [1, 0]]);
      P.liftR = lift; P.hips[1] -= 0.12 * smooth(u, 0.45, 0.55) * (1 - smooth(u, 0.7, 1));
      P.spine[0] += 10 * lift; P.neck[0] -= 6 * lift;
    } else if (k === 'leap' || k === 'thrown') {
      const c = act.crouch ?? 0, inAir = air2 && air2.t > 0 && air2.t < air2.T ? 1 : 0, land = act.landed ? Math.exp(-(act.t - act.landed) * 3.2) : 0;
      const crouch = c ? (act.t < c ? smooth(act.t, 0, c) : 0) : 0;
      P.hips[1] -= 0.28 * crouch + 0.36 * land;
      P.spine[0] += 20 * crouch + 26 * land - 6 * inAir; P.neck[0] -= 12 * (crouch + land);
      P.armL.at = crouch > 0.01 ? [0.36, 1.0, -0.36] : inAir ? [0.62, 1.62, 0.2] : land > 0.05 ? [0.36, 0.42, 0.62] : P.armL.at;
      P.armR = inAir ? { at: [-0.18, 2.12, 0.08], bend: [-1, 0.1, -0.3] } : land > 0.05 ? { at: [-0.2, 0.62, 0.8], bend: [-0.6, -0.4, -0.2] } : crouch > 0.01 ? { at: [-0.36, 1.0, -0.36], bend: [-0.4, -1, -0.3] } : P.armR;
      P.tuck = inAir;
    } else if (k === 'throw') {
      const lift = flow(u, [[0, 0], [0.3, 1], [0.45, 1], [0.62, 0], [1, 0]]);
      P.armL = { at: flow(u, [[0, P.armL.at], [0.28, [0.3, 0.3, 0.72]], [0.42, [0.32, 0.55, 0.6]], [0.6, [0.48, 2.02, -0.28]], [0.7, [0.12, 1.55, 0.98]], [1, P.armL.at]]), bend: flow(u, [[0, [0.4, -1, -0.3]], [0.42, [0.6, -0.4, -0.5]], [0.6, [1, 0.2, -0.4]], [0.7, [0.3, -1, 0]], [1, [0.4, -1, -0.3]]]) };
      P.hips[1] -= 0.34 * lift; P.spine[0] += 34 * lift + flow(u, [[0, 0], [0.6, -10], [0.7, 18], [1, 0]]); P.neck[0] -= 18 * lift;
      P.chest[1] += flow(u, [[0, 0], [0.6, 22], [0.7, -24], [1, 0]]);
    } else if (k === 'guard') {
      // (his forearm and the flat of the blade across him, his chin down behind them, his feet set)
      const d = smooth(act.t, 0, 0.15) * (1 - smooth(act.t, act.dur - 0.3, act.dur));
      P.armL = { at: [lerp(P.armL.at[0], 0.06, d), lerp(P.armL.at[1], 1.5, d), lerp(P.armL.at[2], 0.46, d)], bend: [0.9, -0.5, 0.1] };
      P.armR = { at: [lerp(P.armR.at[0], 0.02, d), lerp(P.armR.at[1], 1.28, d), lerp(P.armR.at[2], 0.44, d)], bend: [-0.9, -0.5, 0.1] };
      P.hips[1] -= 0.14 * d; P.spine[0] += 12 * d; P.neck[0] += 4 * d; P.head[0] += 6 * d;
    } else if (k === 'burst') {
      // (gathered down over his hips, and then all of him thrown forward, the blade trailing; and planted)
      const c = smooth(act.t, 0, BURST.coil) * (1 - smooth(act.t, BURST.coil, BURST.coil + 0.08)), go = smooth(act.t, BURST.coil, BURST.coil + 0.1) * (1 - smooth(act.t, BURST.coil + BURST.takes * 0.7, act.dur));
      P.hips[1] -= 0.26 * c + 0.2 * go; P.hips[2] -= 0.06 * c;
      P.spine[0] += 18 * c + 20 * go; P.chest[0] += 8 * go; P.chest[1] -= 22 * c; P.neck[0] -= 10 * c + 18 * go; P.head[0] -= 4 * go;
      const a = Math.max(c, go);
      P.armR.at = [lerp(P.armR.at[0], -0.5, a), lerp(P.armR.at[1], 0.82, a), lerp(P.armR.at[2], -0.42, a)];
      P.armL.at = [lerp(P.armL.at[0], 0.42, a), lerp(P.armL.at[1], 0.95, a), lerp(P.armL.at[2], 0.42 * go - 0.1 * c, a)];
      // (and, as he comes, the blade drawn up over him for the cut)
      const up = smooth(act.t, BURST.coil + 0.22, act.dur);
      P.armR = { at: [lerp(P.armR.at[0], 0.3, up), lerp(P.armR.at[1], 1.38, up), lerp(P.armR.at[2], 0.12, up)], bend: [lerp(-0.4, 0, up), -1, lerp(-0.3, 0.6, up)] };
      P.chest[1] += 18 * up; P.upper[1] += 12 * up; P.neck[1] -= 15 * up;
    } else if (k === 'grab') {
      // (his hand drawn back open by his ribs, and then put out for them, as low or as high as they stand, all of him behind it)
      if (u < 0.3) { const T = target(); act.high = T ? clamp((T.p.y + 1.1 - rootY) / S, 0.15, 1.0) : 0.45; }
      const gh = act.high ?? 0.45;
      P.armL = { at: flow(u, [[0, P.armL.at], [0.24, [0.5, 1.02, -0.2]], [0.33, [0.06, gh, 1.04]], [0.5, [0.04, gh, 1.0]], [1, P.armL.at]]), bend: flow(u, [[0, [0.4, -1, -0.3]], [0.24, [0.8, -0.3, -0.8]], [0.33, [0.6, -0.6, -0.2]], [1, [0.4, -1, -0.3]]]) };
      P.armR.at = flow(u, [[0, P.armR.at], [0.24, [-0.42, 0.95, 0.3]], [0.33, [-0.6, 0.9, -0.3]], [1, P.armR.at]]);
      const tw = flow(u, [[0, 0], [0.24, 24], [0.33, -22], [0.55, -18], [1, 0]]), d = flow(u, [[0, 0], [0.24, 0.5], [0.33, 1], [0.6, 0.8], [1, 0]]);
      P.chest[1] += tw * 0.6; P.upper[1] += tw * 0.4; P.neck[1] -= tw * 0.6;
      P.hips[1] -= 0.26 * d; P.spine[0] += 30 * d; P.chest[0] += 10 * d; P.neck[0] -= 22 * d;
    } else if (k === 'hold') {
      // (lifted before his face, and looked at; and then hurled)
      P.armL = { at: flow(act.t, act.low ? [[0, [0.08, 0.5, 1.0]], [0.28, [0.16, 1.62, 0.66]], [0.5, [0.18, 1.66, 0.64]], [0.62, [0.52, 1.7, -0.1]], [0.72, [0.02, 1.35, 0.98]], [1.35, P.armL.at]] : [[0, [0.08, 0.5, 1.0]], [0.28, [0.16, 1.62, 0.66]], [0.5, [0.2, 1.3, 0.7]], [0.62, [0.24, 0.9, 0.7]], [0.72, [0.2, 2.2, 0.42]], [1.35, P.armL.at]]), bend: [0.8, -0.5, -0.2] };
      P.chest[1] += flow(act.t, [[0, 0], [0.5, 6], [0.62, 26], [0.72, -26], [1.35, 0]]);
      P.spine[0] += flow(act.t, [[0, 26], [0.28, 2], [0.62, -8], [0.72, 20], [1.35, 0]]);
      P.hips[1] -= flow(act.t, [[0, 0.24], [0.28, 0.06], [0.72, 0.16], [1.35, 0]]);
    } else if (k === 'dodge') {
      const d = Math.sin(Math.PI * u);
      P.hips[1] -= 0.18 * d; P.spine[0] += 14 * d; P.spine[2] += 14 * d * (act.side ?? 1);
    } else if (k === 'clutch') {
      // (his hand put out and closed on her; she is lifted before his face, and he looks at her, his hand closing the harder)
      const tr = 0.014 * Math.sin(act.t * 33) * smooth(act.t, 0.8, 1.4);
      P.armL = { at: flow(act.t, [[0, P.armL.at], [0.16, [0.1, 0.88, 1.05]], [0.5, [0.16, 1.5, 0.74]], [0.85, [0.17, 1.63, 0.68]], [99, [0.17, 1.63, 0.68]]]).map((x, i) => x + (i === 1 ? tr : 0)), bend: [0.8, -0.5, -0.2] };
      P.spine[0] += flow(act.t, [[0, 0], [0.16, 24], [0.5, 4], [99, 2]]); P.hips[1] -= flow(act.t, [[0, 0], [0.16, 0.22], [0.5, 0.05], [99, 0.05]]);
      P.chest[1] += flow(act.t, [[0, 0], [0.16, -14], [0.6, 4], [99, 4]]); P.neck[0] += 5 * smooth(act.t, 0.5, 0.9); P.head[0] += 7 * smooth(act.t, 0.5, 0.9);
      P.armR.at = [-0.5, 0.86, -0.2];
    } else if (k === 'seized') {
      // (held: his back arched against it, his arms forced wide, his head thrown from side to side as he strains)
      const s1 = Math.sin(act.t * 9), s2 = Math.sin(act.t * 6.3 + 1), on = smooth(act.t, 0, 0.25);
      P.spine[0] -= (16 + 5 * s2) * on; P.chest[0] -= 8 * on; P.neck[0] -= (10 - 8 * s1) * on; P.head[1] += 16 * s2 * on;
      P.armL.at = [0.78, 1.25 + 0.08 * s1, -0.15]; P.armR.at = [-0.8, 1.2 + 0.08 * s2, -0.1];
    } else if (k === 'stagger') {
      const h = act.heavy ? 1 : 0.5, d = flow(u, [[0, 0], [0.18, 1], [0.6, 0.7], [1, 0]]);
      P.hips[1] -= (0.1 + 0.3 * h) * d; P.spine[0] += -14 * d + 30 * h * smooth(u, 0.2, 0.5) * (1 - smooth(u, 0.75, 1)); P.neck[0] -= 12 * d; P.head[0] -= 16 * d;
      P.armL.at = [0.55, 1.1 - 0.3 * h * d, 0.1]; P.armR.at = [-0.58, 1.05 - 0.3 * h * d, 0.15];
      if (act.heavy) P.kneel = d;
    } else if (k === 'howl') {
      const d = Math.sin(Math.PI * Math.min(1, u * 1.4));
      P.hips[1] -= 0.16 * d; P.spine[0] += 10 * d; P.neck[0] += 6 * d; P.head[0] -= 8 * d; P.armL.at = [0.78, 1.1 + 0.1 * d, 0.3]; P.armR.at = [-0.8, 1.05 + 0.1 * d, 0.36];
    } else if (k === 'backhand' || k === 'wave') {
      // (the cut come back: from low at his right, behind him, up and across to high over his left shoulder)
      const c = 0.24, m = 0.38, e = 0.5;
      P.armR = { at: flow(u, [[0, P.armR.at], [c, [-0.84, 0.5, 0.04]], [m, [-0.1, 0.72, 0.95]], [e, [0.5, 1.3, 0.3]], [0.66, [0.54, 1.36, 0.24]], [1, P.armR.at]]), bend: flow(u, [[0, [-0.4, -1, -0.3]], [c, [-0.2, -1, -0.4]], [m, [-0.3, -1, 0]], [e, [0.2, -0.6, 0.6]], [1, [-0.4, -1, -0.3]]]) };
      const tw = flow(u, [[0, 0], [c, -36], [m, 2], [e, 34], [0.66, 30], [1, 0]]), stoop = flow(u, [[0, 0], [c, 22], [m, 16], [e, -4], [1, 0]]);
      P.chest[1] += tw * 0.6; P.upper[1] += tw * 0.4; P.hipTurn[1] += tw * 0.25; P.neck[1] -= tw * 0.5;
      P.spine[0] += stoop * 0.55; P.chest[0] += stoop * 0.45; P.neck[0] -= stoop * 0.6;
      P.armL.at = flow(u, [[0, P.armL.at], [c, [0.5, 1.0, 0.35]], [e, [0.62, 1.05, -0.25]], [1, P.armL.at]]);
      P.hips[1] += flow(u, [[0, 0], [c, -0.22], [m, -0.16], [e, -0.04], [1, 0]]);
    } else if (k === 'whirl') {
      // (wound up across himself, and then all the way round, the blade out level at the height of a man; and set down)
      const c = 0.34, e = 0.68;
      P.armR = { at: flow(u, [[0, P.armR.at], [c, [0.34, 0.95, 0.3]], [0.42, [-0.8, 0.62, 0.5]], [e, [-0.84, 0.6, 0.45]], [1, P.armR.at]]), bend: flow(u, [[0, [-0.4, -1, -0.3]], [c, [0, -1, 0.6]], [0.42, [-0.3, -1, 0]], [e, [-0.2, -1, 0.1]], [1, [-0.4, -1, -0.3]]]) };
      const tw = flow(u, [[0, 0], [c, 40], [0.42, -10], [e, -18], [1, 0]]), d = flow(u, [[0, 0], [c, 0.7], [0.42, 1], [e, 1], [1, 0]]);
      P.chest[1] += tw * 0.6; P.upper[1] += tw * 0.4; P.hipTurn[1] += tw * 0.25; P.neck[1] -= tw * 0.3;
      P.spine[0] += 16 * d; P.chest[0] += 8 * d; P.neck[0] -= 12 * d; P.hips[1] -= 0.24 * d;
      P.armL.at = flow(u, [[0, P.armL.at], [c, [0.55, 0.9, -0.2]], [e, [0.72, 1.1, 0.1]], [1, P.armL.at]]);
    } else if (k === 'lunge') {
      // (the blade drawn back by his ribs, his shoulder behind it; and then all of him driven out along it)
      const c = 0.36, m = 0.46;
      P.armR = { at: flow(u, [[0, P.armR.at], [c, [-0.52, 0.92, -0.38]], [m, [-0.1, 0.62, 1.3]], [0.62, [-0.1, 0.62, 1.28]], [1, P.armR.at]]), bend: flow(u, [[0, [-0.4, -1, -0.3]], [c, [-1, -0.3, -0.4]], [m, [-0.3, -1, 0]], [1, [-0.4, -1, -0.3]]]) };
      const tw = flow(u, [[0, 0], [c, -40], [m, 26], [0.62, 22], [1, 0]]), stoop = flow(u, [[0, 0], [c, 10], [m, 30], [0.62, 28], [1, 0]]);
      P.chest[1] += tw * 0.6; P.upper[1] += tw * 0.4; P.hipTurn[1] += tw * 0.3; P.neck[1] -= tw * 0.6;
      P.spine[0] += stoop * 0.55; P.chest[0] += stoop * 0.45; P.neck[0] -= stoop * 0.7;
      P.hips[1] += flow(u, [[0, 0], [c, -0.2], [m, -0.3], [0.62, -0.28], [1, 0]]); P.hips[2] += flow(u, [[0, 0], [c, -0.08], [m, 0.12], [0.62, 0.1], [1, 0]]);
      P.armL.at = flow(u, [[0, P.armL.at], [c, [0.3, 1.0, 0.55]], [m, [0.62, 0.95, -0.3]], [1, P.armL.at]]);
    } else if (k === 'rise') {
      // (down over his knees, the blade low behind him, and then up through the ground before him and on over his head)
      const c = 0.34, m = 0.46, e = 0.56;
      P.armR = { at: flow(u, [[0, P.armR.at], [c, [-0.5, 0.3, -0.3]], [m, [-0.12, 0.5, 0.95]], [e, [-0.2, 2.05, 0.35]], [0.72, [-0.22, 2.1, 0.28]], [1, P.armR.at]]), bend: flow(u, [[0, [-0.4, -1, -0.3]], [c, [-0.6, -0.6, -0.6]], [m, [-0.4, -1, 0]], [e, [-1, 0.1, -0.3]], [1, [-0.4, -1, -0.3]]]) };
      const p2 = flow(u, [[0, 0], [c, 30], [m, 24], [e, -14], [0.72, -10], [1, 0]]), tw = flow(u, [[0, 0], [c, -28], [m, -6], [e, 10], [1, 0]]);
      P.spine[0] += p2 * 0.4; P.chest[0] += p2 * 0.35; P.upper[0] += p2 * 0.25; P.neck[0] -= p2 * 0.6;
      P.chest[1] += tw * 0.6; P.upper[1] += tw * 0.4; P.neck[1] -= tw * 0.5;
      P.hips[1] += flow(u, [[0, 0], [c, -0.3], [m, -0.24], [e, 0.04], [1, 0]]);
      P.armL.at = flow(u, [[0, P.armL.at], [c, [0.4, 0.7, 0.5]], [e, [0.62, 1.2, -0.2]], [1, P.armL.at]]);
    } else if (k === 'kick') {
      // (his weight back on his left leg, his right knee up, and his foot driven out flat before him)
      const c = 0.34, m = 0.46;
      P.kick = flow(u, [[0, 0], [c, 0.22], [m, 1], [0.6, 0.92], [1, 0]]);
      const back = flow(u, [[0, 0], [c, 8], [m, -16], [0.6, -14], [1, 0]]);
      P.spine[0] += back * 0.6; P.chest[0] += back * 0.4; P.neck[0] -= back * 0.8;
      P.hips[1] += flow(u, [[0, 0], [c, -0.1], [m, -0.04], [1, 0]]); P.hips[2] += flow(u, [[0, 0], [c, -0.05], [m, 0.08], [1, 0]]);
      P.hipTurn[1] += flow(u, [[0, 0], [c, -10], [m, 14], [1, 0]]);
      P.armL.at = flow(u, [[0, P.armL.at], [m, [0.7, 1.2, 0.2]], [1, P.armL.at]]); P.armR.at = flow(u, [[0, P.armR.at], [m, [-0.72, 1.1, -0.2]], [1, P.armR.at]]);
    } else if (k === 'blink') {
      // (drawn in on himself as he goes, and out of it as he comes)
      const d = Math.sin(Math.PI * clamp(u, 0, 1));
      P.hips[1] -= 0.2 * d; P.spine[0] += 16 * d; P.neck[0] -= 10 * d; P.armL.at = lerp3(P.armL.at, [0.3, 1.0, 0.4], d); P.armR.at = lerp3(P.armR.at, [-0.3, 1.0, 0.4], d);
    } else if (k === 'flip') {
      // (Gathered, and over: head over heels, turning about as he goes, his knees drawn up, the blade thrown out across
      // him again and again as he turns, a cut each time, one way and then the other. At the top of it he is head
      // down, and there he stays, turned to them: the blade drawn back past his shoulder, his free hand out at them,
      // open, and he is still. Then it is across, all at once; and he goes on over and comes down on his feet, low.)
      const fl = act.fl ?? 0, N = act.N ?? 2, air = smooth(fl, 0.02, 0.1) * (1 - smooth(fl, 0.9, 1)), c = smooth(u, 0, 0.09) * (1 - air) * (act.landed ? 0 : 1), down = act.landed ? Math.exp(-(act.t - act.landed) * 5) : 0;
      const hk = act.hung ? clamp((act.hang ?? 0) / FLIP.ready, 0, 1) : 0, since = act.cut ? act.t - act.cut : -1;
      const wind = act.hung ? smooth(hk, 0, 0.5) * (since >= 0 ? 0 : 1) : 0, out = since >= 0 ? smooth(since, 0, 0.07) : 0, rest = since >= 0 ? smooth(since, 0.22, 0.6) : 0, held = since >= 0 ? out * (1 - rest) : 0;
      // (the more cuts he has to throw, the more times over on the way up: always head down at the top, and facing them)
      const up2 = (act.turns ?? 0) + 0.5, turned = fl < 0.5 ? up2 * ease(fl / 0.5) : up2 + 0.5 * ease((fl - 0.5) / 0.5);
      P.flip = (act.way ?? -1) * TAU * turned; P.twist = TAU * (fl < 0.5 ? 0.5 * ease(fl / 0.5) : 0.5 + 0.5 * ease((fl - 0.5) / 0.5));
      P.tuck = air > 0.3 ? 1 : 0;
      P.hips[1] -= 0.3 * c + 0.34 * down; P.spine[0] += 20 * c + 26 * down + 12 * air * (1 - wind) + 16 * wind + 22 * held; P.chest[0] += 8 * air; P.neck[0] -= 12 * c + 12 * down + 14 * wind;
      // (each cut: the blade from high at one side to low at the other, and back the other way for the next)
      const sw = Math.min(fl / 0.5, 1) * N, tri = Math.cos(Math.PI * sw), going2 = smooth(fl, 0.02, 0.08);
      let arm = lerp3(P.armR.at, [0.8 * tri, 1.05 + 0.45 * tri, 0.35 + 0.4 * (1 - Math.abs(tri))], going2);
      arm = lerp3(arm, [0.74, 1.5, -0.34], wind);
      if (since >= 0) arm = lerp3(lerp3([0.74, 1.5, -0.34], [-0.98, 0.5, 0.5], out), [-0.4, 0.95, 0.4], rest);
      P.armR = { at: arm, bend: [lerp(-0.3, 0.3, wind), -1, lerp(0.2, 0.6, wind)] };
      P.armL.at = lerp3(lerp3(lerp3(P.armL.at, [0.66, 1.2, 0.0], going2), [0.14, 1.3, 0.92], wind), [0.66, 1.0, -0.3], held);
      const tw = 32 * tri * going2 * (1 - wind) * (since >= 0 ? 0 : 1) + 54 * wind - 44 * held;
      P.chest[1] += tw * 0.6; P.upper[1] += tw * 0.4; P.neck[1] -= tw * 0.7;
    } else if (k === 'aerial') {
      const a = act;
      if (a.st === 'leap' || !a.st) {
        // (gathered, and gone up after them, the blade drawn back over his shoulder as he goes)
        const tl = a.tl ?? 0, cr = a.crouch ?? 0.1, c = smooth(tl, 0, cr) * (1 - smooth(tl, cr, cr + 0.1)), up = smooth(tl, cr, cr + 0.14);
        P.hips[1] -= 0.3 * c; P.spine[0] += 22 * c - 8 * up; P.neck[0] -= 12 * c - 10 * up;
        P.armR = { at: lerp3(P.armR.at, [0.3, 1.38, 0.12], up), bend: [lerp(-0.4, 0, up), -1, lerp(-0.3, 0.6, up)] };
        P.armL.at = lerp3(P.armL.at, [0.55, 1.2, 0.3], up);
        P.chest[1] += 18 * up; P.upper[1] += 12 * up; P.neck[1] -= 15 * up;
        P.tuck = up > 0.3 ? 1 : 0;
      } else if (a.st === 'cut' || a.st === 'spike') {
        // (each cut of it as he cuts on the ground, his legs drawn up under him)
        actPose(P, a.cu ?? 0.3, a.cut);
        P.tuck = 1;
      } else if (a.st === 'fall') {
        P.armL.at = [0.62, 1.62, 0.2]; P.armR = { at: [-0.18, 2.12, 0.08], bend: [-1, 0.1, -0.3] };
        P.spine[0] -= 8; P.neck[0] += 14; P.tuck = 1;
      } else {
        const land = Math.exp(-(a.tl ?? 0) * 3.2);
        P.hips[1] -= 0.36 * land; P.spine[0] += 26 * land; P.neck[0] -= 12 * land;
        if (land > 0.05) { P.armL.at = lerp3(P.armL.at, [0.36, 0.42, 0.62], land); P.armR = { at: lerp3(P.armR.at, [-0.2, 0.62, 0.8], land), bend: [-0.6, -0.4, -0.2] }; }
      }
    }
  }
  function actTick(dt) {
    const k = act.kind, d = ACTS[k] ?? { dur: 1, track: 0 }, u = act.t / act.dur, w = act.was / act.dur;
    const past = (x) => w < x && u >= x;
    const f = fwd(V());
    if (k === 'worldcut') {
      // (as he makes ready the air is drawn in about him, and the ground under him hums)
      if (past(0.04)) say('plant', { p: me.pos.clone() });
      if (u > 0.1 && u < 0.58) {
        const gy = ground(me.pos.x, me.pos.z), n = 60 * dt * smooth(u, 0.1, 0.5);
        for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = 5 + 6 * Math.random(); fx.spawn({ kind: 3, x: me.pos.x + Math.cos(a) * r, y: gy + 0.2 + 3.4 * Math.random(), z: me.pos.z + Math.sin(a) * r, vx: -Math.cos(a) * 15, vy: 0, vz: -Math.sin(a) * 15, life: 0.3, size: [0.5, 0.05], colour: [1, 0.92, 0.7] }); }
        if (Math.random() < 30 * dt) { const a = Math.random() * TAU; fx.spawn({ kind: 2, x: me.pos.x + Math.cos(a) * 3.4, y: gy + 0.3, z: me.pos.z + Math.sin(a) * 3.4, vx: -Math.cos(a) * 3, vy: 0.4, vz: -Math.sin(a) * 3, life: 0.9, size: [0.7, 1.8], colour: [0.5, 0.44, 0.36], alpha: 0.24, drag: 1.4 }); }
        shake = Math.max(shake, 0.35 * smooth(u, 0.2, 0.58) * Math.max(0, 1 - camera.position.distanceTo(me.pos) / 60));
      }
      if (past(0.56)) say('swing', { p: me.pos, big: 1 });
      if (u >= 0.58 && w <= 0.64) bladeHit(26, 22, 6);
      // (where it will go: followed and drawn as he makes ready, then settled, and held lit till it goes)
      if (u >= 0.1 && u < 0.6) {
        if (!wAim.set) { cutPlane({}, wAim); if (u >= WCUT.set) wAim.set = true; }
        wAim.on = true; wAim.k = smooth(u, 0.1, WCUT.set); wAim.lit = wAim.set ? clamp((u - WCUT.set) / (0.6 - WCUT.set), 0, 1) : 0;
      }
      // (and all of it is cut in the one instant)
      if (past(0.6)) { worldCut({ plane: wAim.set ? wAim : null }); wAim.on = false; wAim.set = false; wAim.show = 0; }
    } else if (k === 'swing' || k === 'parry') {
      const [a, b] = [0.42, 0.62];
      // (out of a burst, he drives on into the cut)
      if (act.after && k === 'swing' && u < 0.5 && sense.dist > 4.2) vel.addScaledVector(f, 52 * dt);
      if (past(a - 0.06)) say('swing', { p: me.pos, big: 0.6 });
      if (u >= a && w <= b) {
        // the blade: whoever is in its way is struck; whatever is built in it, broken; the air about it torn
        const hits = strike('blow', blade0, 1.3, 26, 22, 6, blade1);
        if (hits.length) { hits.forEach((h) => act.hits.add(h)); act.found = true; impact(blade1, 0.7); }
        if (!act.smashed && ruin) {
          const contact = ruin.touches(blade1, 0.9) ? blade1 : blade0.clone().lerp(blade1, 0.5);
          if (contact === blade1 || ruin.touches(contact, 0.9)) {
            act.smashed = true;
            ruinAt(contact, 2.8, 2.4);
            say('crash', { p: contact.clone(), big: 0.8 });
            impact(contact, 0.4);
          }
        }
        if (k === 'parry' && act.on) act.on();
      }
    } else if (k === 'chop') {
      if (past(0.44)) say('swing', { p: me.pos, big: 0.9 });
      if (past(0.55)) {
        const p = V(blade1.x, ground(blade1.x, blade1.z), blade1.z), line = [];
        for (let s = 0; s <= 6; s++) { const x = p.x + f.x * s * 1.2, z = p.z + f.z * s * 1.2; line.push([x, z]); }
        ruinAt(p, 6.5, 3, 2.6, line);
        strike('blow', blade0, 1.2, 32, 26, 8, blade1); strike('shock', p, 8, 17, 16, 7);
        burstAt(p, 0.85, world.ground(p.x, p.z) < world.water);
        say('impact', { p, big: 0.9 });
        impact(p, 1);
      }
    } else if (k === 'punch') {
      if (past(0.38)) say('swing', { p: me.pos, big: 0.4 });
      if (u > 0.36 && u < 0.5) vel.addScaledVector(f, 26 * dt);
      if (u >= 0.44 && w <= 0.56) {
        const hits = strike('blow', fistL, 1.35, 38, 30, 9);
        if (hits.length) { hits.forEach((h) => act.hits.add(h)); act.found = true; impact(fistL, 1); say('impact', { p: fistL.clone(), big: 1 }); }
        // (the fist comes down on the ground: it breaks)
        if (!act.grounded && fistL.y - ground(fistL.x, fistL.z) < 1.1) { act.grounded = true; const g = V(fistL.x, ground(fistL.x, fistL.z), fistL.z); ruinAt(g, 4.5, 2, 1.8); strike('shock', g, 6, 14, 14, 6); burstAt(g, 0.45); say('impact', { p: g, big: 0.6 }); impact(g, 0.6); }
        if (ruin?.touches(fistL, 1.0) && !act.smashed) { act.smashed = true; ruinAt(fistL, 4, 3.4); say('crash', { p: fistL.clone(), big: 1 }); impact(fistL, 0.6); }
      }
    } else if (k === 'stomp') {
      if (past(0.5)) {
        const p = V(me.pos.x + f.x * 0.6, me.pos.y, me.pos.z + f.z * 0.6);
        p.y = ground(p.x, p.z);
        ruinAt(p, 7, 1.8, 2.2);
        strike('blow', p, 1.6, 30, 20, 10); strike('shock', p, 10, 18, 18, 8);
        burstAt(p, 0.7, world.ground(p.x, p.z) < world.water);
        say('impact', { p, big: 0.8 });
        impact(p, 0.8);
      }
    } else if (k === 'throw') {
      if (past(0.3)) {
        // (he tears a slab of the meadow out of the ground)
        const p = V(fistL.x, ground(fistL.x, fistL.z), fistL.z);
        if (world.digs) world.dig(p.x, p.z, 2.2, 0.9);
        ruin?.heave?.(p.x, p.z, 2, { sods: 10, clods: 20, power: 0.7 });
        burstAt(p, 0.35); say('tear', { p });
        thrown.held = true; slab.visible = true; slab.scale.set(1.5, 1.2, 1.4);
      }
      if (past(0.7) && thrown.held) {
        thrown.held = false; thrown.on = true; thrown.t = 0;
        const T = target(), to = T ? T.p.clone() : me.pos.clone().addScaledVector(f, 30);
        if (T?.e) to.addScaledVector(T.v ?? V(), Math.min(1.2, fistL.distanceTo(to) / 38));
        thrown.p.copy(fistL);
        const dx = to.x - fistL.x, dz = to.z - fistL.z, flat2 = Math.hypot(dx, dz), sp = 40, tt = Math.max(0.25, flat2 / sp);
        thrown.v.set(dx / tt, (to.y + 0.8 - fistL.y) / tt + 0.5 * 14 * tt, dz / tt);
        thrown.spin.set(rnd(6), rnd(6), rnd(6));
        say('throw', { p: fistL.clone() });
      }
    } else if (k === 'guard') {
      // (what he has learned all but the last of, he does not only stand against: he cuts it aside as it comes to him)
      const b = sense.threat;
      if (b && sense.threatLevel >= 3 && sense.threatIn < 0.22) { aside(b); act.t = Math.max(act.t, act.dur - 0.3); } else if (!b && act.t > 0.5 && !act.ward) act.t = Math.max(act.t, act.dur - 0.3);
    } else if (k === 'burst') {
      if (act.was < BURST.coil && act.t >= BURST.coil) {
        const far = burstTo(BURST.takes);
        slide.on = far > 0.5; slide.light = false; slide.t = 0; slide.takes = BURST.takes; slide.from.copy(me.pos); slide.to.copy(burstWay).multiplyScalar(far).add(me.pos);
        yaw = Math.atan2(burstWay.x, burstWay.z);
        say('burst', { p: me.pos });
        burstAt(V(me.pos.x, ground(me.pos.x, me.pos.z), me.pos.z), 0.18);
      }
      // (and he strikes as he comes: his fist now and then, else his blade; FLOW)
      if (FLOW.dash && slide.on && !slide.light && !act.tried && !stillChain && act.t >= BURST.coil + FLOW.dashAt && target()) {
        act.tried = true;
        const kind = sense.up < 2 && !sense.fleeing && has('LHand') && (!has('RHand') || Math.random() < 0.4) ? 'punch' : has('RHand') && sense.up < 2.5 ? 'swing' : '';
        if (kind) {
          const from = Math.max(0, MOVES[kind].at - (slide.takes ?? BURST.takes) * (1 - slide.t) - FLOW.land);
          begin(kind, { t: from, was: from, carry: true });
          return;
        }
      }
    } else if (k === 'grab') {
      if (past(0.25)) say('swing', { p: me.pos, big: 0.5 });
      if (u > 0.24 && u < 0.36) vel.addScaledVector(f, 20 * dt);
      if (u >= 0.29 && w <= 0.42 && player && entities.hostile(me, player) && !walker.flying && reachOf(player, fistL) < 1.35 && player.hold(me)) {
        caught = player;
        impact(fistL, 0.5); say('seize', { p: fistL.clone() });
        // (hurled along the ground, as he did; or, more often, up, and he goes up after them)
        begin('hold', { low: act.low ?? Math.random() < 0.35 });
        act.found = true;
        return;
      }
    } else if (k === 'hold') {
      if (act.was < 0.68 && act.t >= 0.68 && caught) {
        // (at whatever is built near, if there is anything; else the way he faces)
        if (!act.low && caught === player) {
          // (up, hard: and he is after them before they are at the top of it)
          launch(player, f, 26, 5); player.burn(10 * might(), me);
          say('throw', { p: fistL.clone() }); say('swing', { p: me.pos, big: 0.8 }); impact(fistL, 0.9);
          begin('aerial', { n: 1, tempo: quicken(1) });
          return;
        }
        const who = caught; letGo();
        who.takes({ kind: 'blow', amount: 20, at: fistL, dir: V(f.x, 0, f.z), push: 26, lift: 7, from: me });
        say('throw', { p: fistL.clone() }); say('swing', { p: me.pos, big: 0.8 }); impact(fistL, 0.8);
      }
    } else if (k === 'dodge') {
      if (u < 0.55) vel.addScaledVector(left(V()), (act.side ?? 1) * 40 * dt);
    } else if (k === 'backhand' || k === 'wave') {
      if (past(0.24)) say('swing', { p: me.pos, big: 0.6 });
      // (he comes on into it)
      if (k === 'backhand' && u > 0.16 && u < 0.4 && sense.dist > 4) vel.addScaledVector(f, 26 * dt);
      if (u >= 0.28 && w <= 0.5) bladeHit(24, 22, 7);
      if (k === 'wave' && past(0.4)) throwWave(f);
    } else if (k === 'whirl') {
      if (past(0.3)) say('swing', { p: me.pos, big: 0.9 });
      // (all the way round, to his right, as the cut goes)
      const turn = (x) => smooth(x, 0.36, 0.68);
      yaw -= TAU * (turn(u) - turn(w));
      if (u >= 0.38 && w <= 0.7) {
        bladeHit(28, 26, 8, 3);
        if (Math.random() < 70 * dt) { const a = Math.random() * TAU, gy = ground(me.pos.x, me.pos.z); fx.spawn({ kind: 2, x: me.pos.x + Math.cos(a) * 1.2, y: gy + 0.3, z: me.pos.z + Math.sin(a) * 1.2, vx: Math.cos(a) * 6, vy: 0.5, vz: Math.sin(a) * 6, life: 1.1, size: [0.7, 2.2], colour: [0.5, 0.44, 0.36], alpha: 0.28, drag: 1.8 }); }
      }
      if (past(0.7)) { const p = V(me.pos.x, ground(me.pos.x, me.pos.z), me.pos.z); burstAt(p, 0.3); say('plant', { p }); settle = 1; }
    } else if (k === 'lunge') {
      if (past(0.36)) {
        // (as far as brings his point through them, and no further than he can go)
        // (at where they will be when it gets there, if they go on as they are: he turns to that as he goes)
        const T = target(), d = fwd(V());
        const ax = T ? T.p.x + (T.v?.x ?? 0) * 0.28 - me.pos.x : d.x * 8, az = T ? T.p.z + (T.v?.z ?? 0) * 0.28 - me.pos.z : d.z * 8;
        if (T && Math.abs(wrap(Math.atan2(ax, az) - yaw)) < 0.9) { yaw = Math.atan2(ax, az); fwd(d); }
        const far = clearWay(d, clamp(Math.hypot(ax, az) - 3.4, 0, 8.5));
        slide.on = far > 0.5; slide.light = false; slide.t = 0; slide.takes = 0.2; slide.from.copy(me.pos); slide.to.copy(d).multiplyScalar(far).add(me.pos);
        say('burst', { p: me.pos }); say('swing', { p: me.pos, big: 0.8 });
        burstAt(V(me.pos.x, ground(me.pos.x, me.pos.z), me.pos.z), 0.15);
      }
      if (u >= 0.4 && w <= 0.64) bladeHit(28, 28, 6, 3);
    } else if (k === 'rise') {
      if (past(0.36)) say('swing', { p: me.pos, big: 0.9 });
      if (u > 0.3 && u < 0.48 && sense.dist > 3.6) vel.addScaledVector(f, 24 * dt);
      if (past(0.44)) {
        // (the blade comes up through the ground)
        const p = V(blade1.x, ground(blade1.x, blade1.z), blade1.z), line = [];
        for (let s2 = 0; s2 <= 4; s2++) line.push([p.x + f.x * s2 * 1.1, p.z + f.z * s2 * 1.1]);
        ruinAt(p, 3.5, 1.6, 1.2, line); burstAt(p, 0.4, world.ground(p.x, p.z) < world.water); say('impact', { p, big: 0.5 });
      }
      if (u >= 0.42 && w <= 0.58 && !act.launched) {
        // (whoever it finds is taken off the ground; whoever plays, he has, up there)
        const hits = bladeHit(18, 6, 17, 2.6);
        if (hits.includes(player) && entities.hostile(me, player) && player.hold(me)) { act.launched = true; launch(player, f, 23, 3); }
      }
      if (act.launched && u >= 0.62) { const n = act.n + 1; begin('aerial', { n, tempo: quicken(n) }); return; }
    } else if (k === 'kick') {
      if (past(0.36)) say('swing', { p: me.pos, big: 0.5 });
      if (u > 0.34 && u < 0.48) vel.addScaledVector(f, 18 * dt);
      if (u >= 0.42 && w <= 0.58) {
        // (his foot: it does not cut, it sends them)
        const foot = body.at('RFoot', V()), hits = entities.harm({ kind: 'blow', at: foot, r: 1.9, amount: 22 * might(), dir: V(f.x, 0, f.z), push: 44, lift: 11, from: me, exclude: act.hits, falloff: false });
        if (hits.length) { hits.forEach((h) => act.hits.add(h)); act.found = true; impact(foot, 1); say('impact', { p: foot.clone(), big: 0.9 }); }
        if (ruin?.touches(foot, 1.2) && !act.smashed) { act.smashed = true; ruinAt(foot, 4, 3.2); say('crash', { p: foot.clone(), big: 0.9 }); }
      }
    } else if (k === 'blink') {
      // (he goes to shadow; is there; and comes out of it striking)
      const T = target();
      if (u < 0.45 && !act.went) blinkK = Math.max(blinkK, smooth(u, 0, 0.4));
      if (past(0.45) && T) { const to = about(T, 3.5 + Math.random()); if (to) flit(to, T, Boolean(act.clear)); act.went = true; }
      if (u >= (FLOW.blink ? FLOW.blinkAt : 0.98) && T && act.went && !act.struck) {
        act.struck = true;
        const pick = ['swing', 'backhand', 'chop', 'whirl'][Math.floor(Math.random() * 4)];
        // (begun from where a string's blow is; or, striking as he comes out, from so far through it that it lands `blinkHit` after)
        const from = Math.max((START[pick] ?? 0) * ACTS[pick].dur, FLOW.blink ? (MOVES[pick]?.at ?? 0) - FLOW.blinkHit : 0);
        begin(pick, { second: true, n: 1, tempo: quicken(1), t: from, was: from });
        return;
      }
    } else if (k === 'flip') {
      if (act.was === 0 && !act.set) {
        // (back from them if they are near, on toward them if they are far; over backward, or forward. So many cuts
        // thrown on the way up, two to five: the more of them, the higher and the longer he goes, and the more times over)
        act.set = true;
        const d = fwd(V()), near = sense.dist < 11, far = clearWay(near ? d.clone().negate() : d, near ? 7.5 : Math.min(9, Math.max(0, sense.dist - 9)));
        const to = V(me.pos.x + d.x * far * (near ? -1 : 1), 0, me.pos.z + d.z * far * (near ? -1 : 1));
        act.N = act.N ?? 2 + Math.floor(Math.random() * 4); act.turns = act.N >= 4 ? 1 : 0; act.thrown = 0;
        act.way = near ? -1 : 1; act.fl = 0;
        air2 = { from: V(me.pos.x, rootY, me.pos.z), to: V(to.x, ground(to.x, to.z), to.z), T: 0.8 + 0.1 * (act.N - 2), t: 0, top: Math.max(rootY, ground(to.x, to.z)) + 7 + 0.9 * (act.N - 2), wait: 0.11 };
      }
      // (how far through the air he is; turned to them the while)
      act.fl = air2 ? clamp(air2.t / air2.T, 0, 1) : act.landed ? 1 : act.fl ?? 0;
      { const T = target(); if (T) yaw += wrap(Math.atan2(T.p.x - me.pos.x, T.p.z - me.pos.z) - yaw) * Math.min(1, dt * 9); }
      // (as he turns, a cut thrown along the ground each time his blade comes across: a little to one side and then the other)
      while (act.thrown < act.N && act.fl >= 0.5 * (act.thrown + 0.5) / act.N) {
        const side = (act.thrown % 2 ? 1 : -1) * 0.07 * Math.ceil(act.thrown / 2);
        throwWave(f, 0.55, side); say('swing', { p: me.pos, big: 0.6 }); act.thrown++;
      }
      // (at the top of it he stays where he is, in the air, and makes ready: and is seen to)
      if (!act.hung && air2 && act.fl >= 0.5) { act.hung = true; act.hang = 0; air2.wait = FLIP.ready + FLIP.after; say('plant', { p: me.pos.clone() }); }
      if (act.hung && !act.cut) {
        act.hang += dt;
        const k2 = clamp(act.hang / FLIP.ready, 0, 1), at = V(me.pos.x, rootY + 0.5 * me.height, me.pos.z), n = 70 * dt * k2;
        // (the air is drawn in about him as he does)
        for (let i = 0; i < n; i++) { const a = Math.random() * TAU, b = (Math.random() - 0.5) * 2.4, r = 5 + 6 * Math.random(); fx.spawn({ kind: 3, x: at.x + Math.cos(a) * Math.cos(b) * r, y: at.y + Math.sin(b) * r, z: at.z + Math.sin(a) * Math.cos(b) * r, vx: -Math.cos(a) * Math.cos(b) * 16, vy: -Math.sin(b) * 16, vz: -Math.sin(a) * Math.cos(b) * 16, life: 0.3, size: [0.5, 0.05], colour: [1, 0.92, 0.7] }); }
        shake = Math.max(shake, 0.3 * k2 * Math.max(0, 1 - camera.position.distanceTo(me.pos) / 60));
        if (act.hang >= FLIP.ready - 0.08 && !act.called) { act.called = true; say('swing', { p: me.pos, big: 1 }); }
        // (and then the cut itself: through them, at whatever angle his blade has)
        // (where it will go, settled a while before, and shown)
        // (steep: a step to either side of its line is out of it)
        act.roll ??= (Math.random() < 0.5 ? 1 : -1) * (0.8 + 0.4 * Math.random());
        if (!wAim.set) { cutPlane({ at, roll: act.roll }, wAim); if (act.hang >= FLIP.set) wAim.set = true; }
        wAim.on = true; wAim.k = smooth(act.hang, 0, FLIP.set); wAim.lit = wAim.set ? clamp((act.hang - FLIP.set) / (FLIP.ready - FLIP.set), 0, 1) : 0;
        if (act.hang >= FLIP.ready) { act.cut = act.t; worldCut({ at, plane: wAim.set ? wAim : null }); wAim.on = false; wAim.set = false; wAim.show = 0; }
      }
      // (down: and that is the end of it, a moment after)
      if (act.landed && act.t - act.landed > 0.3) act.dur = act.t;
    } else if (k === 'aerial') {
      aerialTick(dt);
      if (act) act.was = act.t;
      return;
    } else if (k === 'howl') {
      if (past(0.2)) say('howl', { p: me.pos });
    }
    act.was = act.t;
    if (act.kind === 'stagger' && act.heavy && past(0.3)) burstAt(V(me.pos.x, ground(me.pos.x, me.pos.z), me.pos.z), 0.3);
    void d;
  }
  /** The blade, while it cuts: whoever is in its way is struck, once; what is built in it is broken. Says whom it struck. */
  function bladeHit(amount, push, lift, power = 2.4) {
    const hits = strike('blow', blade0, 1.3, amount, push, lift, blade1);
    if (hits.length) { hits.forEach((h) => act.hits.add(h)); act.found = true; impact(blade1, 0.7); }
    if (!act.smashed && ruin) {
      const contact = ruin.touches(blade1, 0.9) ? blade1 : blade0.clone().lerp(blade1, 0.5);
      if (contact === blade1 || ruin.touches(contact, 0.9)) { act.smashed = true; ruinAt(contact, 2.8, power); say('crash', { p: contact.clone(), big: 0.8 }); impact(contact, 0.4); }
    }
    return hits;
  }
  /** How far he can go along d, of `far`: not up a bank, nor over the edge of the meadow. */
  function clearWay(d, far) {
    for (let s2 = 1; s2 <= far; s2++) {
      const x = me.pos.x + d.x * s2, z = me.pos.z + d.z * s2;
      if (Math.abs(ground(x, z) - ground(x - d.x, z - d.z)) > 2.6 || Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 2) return s2 - 1;
    }
    return far;
  }

  // ===================================================================================== in the air
  // He is as much at home off the ground as on it. Whoever he has cut up off it (a rising cut, or his hand, that had
  // them and threw them up) he goes up after: cut after cut, each sending them another way across the sky, each quicker
  // than the last, and the last straight down; and he comes down after them. Whoever is up there of themselves, he goes
  // up to, and cuts at as he would on the ground; and if a cut finds them, it goes on as the other does.
  //
  // While he has them up there they go as a thrown thing goes (`juggle`): nothing they press does anything, as when he
  // has them in his hand. Each cut but the last burns them (it cannot fell them); the last is a blow.
  // (what his cuts in the air take, each: a little, and a little more each time)
  /** (going over in the air: how long he stays at the top of it making ready, and how long after the cut before he falls) */
  const FLIP = { ready: 0.9, after: 0.16, set: 0.24 };
  const AIR_BURN = (k) => (5 + k) * might();
  const AIR_G = 22, HOLDS = 1.02, CUTS = { swing: [0.3, 0.52, 0.68], backhand: [0.14, 0.38, 0.54], chop: [0.3, 0.55, 0.72] };
  /** Whoever he has is thrown: up so fast, out along `dir` so fast; and goes as a thrown thing goes until let go. */
  function launch(who, dir, up, out = 3) { juggle.who = who; juggle.v.set(dir.x * out, up, dir.z * out); if (caught === who) caught = null; }
  /** Let go of, in the air: they go on as they were going. */
  function dropJuggle() {
    const who = juggle.who; if (!who) return;
    juggle.who = null; who.release(me);
    walker.vel.copy(juggle.v); walker.grounded = false;
  }
  function juggleFrame(dt) {
    const who = juggle.who; if (!who) return;
    if (!who.held || who.felled || (other.time && other.time.phase !== 'idle') || !act || !['aerial', 'rise', 'hold'].includes(act.kind)) { dropJuggle(); return; }
    juggle.v.y -= AIR_G * dt;
    const ft = walker.feet; ft.addScaledVector(juggle.v, dt);
    // (never out of the meadow; and the ground ends it)
    const hx = ft.x - world.home[0], hz = ft.z - world.home[1], hd = Math.hypot(hx, hz);
    if (hd > world.edge - 2) { ft.x = world.home[0] + (hx / hd) * (world.edge - 2); ft.z = world.home[1] + (hz / hd) * (world.edge - 2); }
    if (ft.y < ground(ft.x, ft.z) && juggle.v.y < 0) { ft.y = ground(ft.x, ft.z); juggle.v.set(0, 0, 0); dropJuggle(); return; }
    walker.vel.set(0, 0, 0); walker.flying = false; walker.grounded = false;
  }
  /** Whoever he struck down out of the air comes to the ground: it breaks under them. */
  function spikedFrame(dt) {
    if (!spiked.who) return;
    spiked.t += dt;
    if (walker.grounded && spiked.t > 0.05) {
      const p = V(walker.feet.x, ground(walker.feet.x, walker.feet.z), walker.feet.z);
      ruinAt(p, 5, 2, 1.9); burstAt(p, 0.6, world.ground(p.x, p.z) < world.water); say('impact', { p, big: 0.9 }); impact(p, 0.7);
      spiked.who = null;
    } else if (spiked.t > 2.5) spiked.who = null;
  }
  /** Off the ground with nothing to do there (struck out of what he was doing): he comes down. */
  function fallFrom() {
    aloft = false;
    const gy = ground(me.pos.x, me.pos.z), h = rootY - gy;
    if (h > 0.5) air2 = { from: V(me.pos.x, rootY, me.pos.z), to: V(me.pos.x, gy, me.pos.z), T: clamp(Math.sqrt(h / 22), 0.18, 0.75), t: 0, top: rootY, wait: 0 };
    else rootY = gy;
  }
  function aerialTick(dt) {
    const a = act, T = target(), tempo = a.tempo ?? 1;
    // (whom he is after up there: whoever he has thrown, or whoever he came up for)
    const prey2 = juggle.who ? walker.feet : a.down ?? T?.p ?? null;
    if (!a.st) {
      a.st = 'leap'; a.tl = 0; a.crouch = a.hunt ? 0.2 : 0.1; a.k = 0; a.side = Math.random() < 0.5 ? 1 : -1; a.vy = 0; a.to = V();
      const d0 = prey2 ? Math.hypot(prey2.x - me.pos.x, prey2.y - rootY, prey2.z - me.pos.z) : 10;
      a.fly = (a.hunt ? clamp(d0 / 42, 0.34, 0.95) : 0.3) / Math.min(1.4, tempo);
      // (how many cuts before the last: more, the bolder he is. Come up for them of himself: so many tries)
      a.N = a.hunt ? 2 : 2 + Math.round(3 * bold());
      a.from = V(me.pos.x, rootY, me.pos.z);
      say('leap', { p: me.pos });
    }
    a.tl += dt;
    /** Where he holds himself: off them a little, the way he came at them, his blade at their height; brought there so fast. */
    const hold = (rate) => {
      if (!prey2) return;
      const dx = prey2.x - me.pos.x, dz = prey2.z - me.pos.z, d = Math.hypot(dx, dz) || 1;
      a.to.set(prey2.x - (dx / d) * HOLDS * S, prey2.y + 1.0 - 0.5 * S, prey2.z - (dz / d) * HOLDS * S);
      a.to.y = Math.max(a.to.y, ground(a.to.x, a.to.z));
      yaw += wrap(Math.atan2(dx, dz) - yaw) * Math.min(1, dt * 12);
      if (rate) { const k2 = 1 - Math.exp(-dt * rate); me.pos.x += (a.to.x - me.pos.x) * k2; me.pos.z += (a.to.z - me.pos.z) * k2; rootY += (a.to.y - rootY) * k2; }
    };
    const nextCut = () => {
      // (the last of them, with whoever he has: down)
      a.st = a.k >= a.N && juggle.who ? 'spike' : 'cut'; a.tl = 0;
      a.cut = a.st === 'spike' ? 'chop' : a.k % 2 ? 'backhand' : 'swing';
      // (each quicker than the one before)
      a.T = Math.max(0.2, (0.46 * 0.86 ** a.k) / tempo) * (a.st === 'spike' ? 1.3 : 1);
      a.cu = CUTS[a.cut][0]; a.done = false; trail.length = 0; a.hits = new Set();
      if (awake() && irisMode === 'last') a.iris = a.st === 'spike' ? 1 : 0;
      say('swing', { p: me.pos, big: a.st === 'spike' ? 1 : 0.6 });
    };
    const fall = () => { a.st = 'fall'; a.tl = 0; a.vy = Math.min(0, a.vy); if (!a.down && prey2) a.down = V(prey2.x, 0, prey2.z); };
    if (a.st === 'leap') {
      hold(0);
      if (a.tl >= a.crouch) {
        if (!aloft) { aloft = true; a.from.set(me.pos.x, rootY, me.pos.z); burstAt(V(me.pos.x, ground(me.pos.x, me.pos.z), me.pos.z), 0.3); say('jump', { p: me.pos }); }
        if (!prey2) { fall(); return; }
        // (awake: he does not fly to them through the air. He is there: in the air beside them if they are up in it,
        // over them and a little behind if they stand on the ground, to come down on them. Shadows of him all the way.
        // Not in time that is stopped, where he is seen to go)
        if (a.hunt && awake() && !a.flit && !(other.time && other.time.phase !== 'idle')) {
          a.flit = true;
          const low = prey2.y - ground(prey2.x, prey2.z) < 2.5, dx = prey2.x - me.pos.x, dz = prey2.z - me.pos.z, d = Math.hypot(dx, dz) || 1;
          if (low) a.to.set(prey2.x + (dx / d) * 2.2, prey2.y + 6.2, prey2.z + (dz / d) * 2.2);
          darkAt(V(me.pos.x, rootY, me.pos.z)); ghostTrail(a.to.x, a.to.y, a.to.z, true);
          me.pos.x = a.to.x; me.pos.z = a.to.z; rootY = a.to.y; vel.set(0, 0, 0);
          yaw = Math.atan2(prey2.x - me.pos.x, prey2.z - me.pos.z);
          wasAt.set(me.pos.x, rootY, me.pos.z); going.set(0, 0, 0); trail.length = 0; tipWas = null;
          darkAt(V(me.pos.x, rootY - 2, me.pos.z)); blinkK = 1; say('burst', { p: V(me.pos.x, rootY, me.pos.z) });
          nextCut(); return;
        }
        const u = Math.min(1, (a.tl - a.crouch) / a.fly), e = 1 - (1 - u) ** 2.2;
        me.pos.x = lerp(a.from.x, a.to.x, e); me.pos.z = lerp(a.from.z, a.to.z, e); rootY = lerp(a.from.y, a.to.y, e);
        if (u >= 1) nextCut();
      }
    } else if (a.st === 'cut' || a.st === 'spike') {
      // (thrown and lost, they came down or got free: he has nothing up here)
      if (!juggle.who && !a.hunt) { fall(); return; }
      const [c0, cHit, c1] = CUTS[a.cut], tau = Math.min(1, a.tl / a.T);
      a.cu = lerp(c0, c1, tau);
      hold(juggle.who ? (a.done ? 5 : lerp(6, 26, tau * tau)) : lerp(4, 9, tau));
      if (!a.done && a.cu >= cHit) {
        a.done = true;
        if (juggle.who) airHit(a);
        else {
          // (whoever is up there of themselves: the blade, as on the ground; and if it finds whoever plays, he has them)
          const hits = strike('blow', blade0, 1.6, 18, 14, 9, blade1);
          if (hits.length) {
            hits.forEach((h) => a.hits.add(h)); a.found = true; impact(blade1, 0.7);
            if (hits.includes(player) && entities.hostile(me, player) && player.hold(me)) { const f = fwd(V()); launch(player, f, 11, 5); a.hunt = false; a.N = a.k + 1 + Math.round(1 + 2 * bold()); }
          }
        }
      }
      if (tau >= 1) {
        a.k++;
        if (a.st === 'spike' || (!juggle.who && a.k >= a.N)) fall(); else nextCut();
      }
    } else if (a.st === 'fall') {
      // (down after them, faster and faster, toward where they came down)
      a.vy -= 70 * dt; rootY += a.vy * dt;
      const to = a.down ?? prey2;
      if (to) {
        const dx = to.x - me.pos.x, dz = to.z - me.pos.z, d = Math.hypot(dx, dz);
        if (d > 2.6) { const sp = Math.min(18, d * 3) * dt / d; me.pos.x += dx * sp; me.pos.z += dz * sp; }
        if (d > 0.5) yaw += wrap(Math.atan2(dx, dz) - yaw) * Math.min(1, dt * 6);
      }
      const gy = ground(me.pos.x, me.pos.z);
      if (rootY <= gy) { rootY = gy; aloft = false; touchDown(V(me.pos.x, gy, me.pos.z), 0.8, true); a.st = 'land'; a.tl = 0; a.landed = a.t; }
    } else if (a.tl > 0.55) a.dur = a.t;
    // (never off the meadow)
    const hx = me.pos.x - world.home[0], hz = me.pos.z - world.home[1], hd = Math.hypot(hx, hz);
    if (hd > world.edge - 1.5) { me.pos.x = world.home[0] + (hx / hd) * (world.edge - 1.5); me.pos.z = world.home[1] + (hz / hd) * (world.edge - 1.5); }
  }
  /** A cut of his finds whoever he has in the air: sent another way, across and up again; or, the last, straight down. */
  function airHit(a) {
    const f = fwd(V()), l = left(V()), who = juggle.who, p = V(walker.feet.x, walker.feet.y + 1, walker.feet.z);
    a.found = true;
    if (a.st === 'spike') {
      juggle.who = null; who.release(me);
      who.takes({ kind: 'blow', amount: 22 * might() * (a.iris === 1 ? 1.6 : a.surge ?? 1), at: p, dir: V(f.x, 0, f.z), push: 6, lift: 0, from: me });
      walker.vel.set(f.x * 9, -48, f.z * 9); walker.grounded = false;
      spiked.who = who; spiked.t = 0;
      a.down = V(walker.feet.x + f.x * 3, 0, walker.feet.z + f.z * 3);
      impact(p, 1.3); say('impact', { p, big: 1 }); slow = Math.max(slow, 0.16);
      for (let i = 0; i < 16; i++) { const an = (i / 16) * TAU; fx.spawn({ kind: 3, x: p.x + Math.cos(an) * 0.6, y: p.y, z: p.z + Math.sin(an) * 0.6, vx: Math.cos(an) * 16, vy: 0, vz: Math.sin(an) * 16, life: 0.3, size: [0.5, 0.06], colour: [1, 0.95, 0.85], drag: 2 }); }
    } else {
      a.side = -a.side;
      juggle.v.set(f.x * 7 + l.x * a.side * 9.5, 13.5 + 2 * Math.random(), f.z * 7 + l.z * a.side * 9.5);
      who.burn(AIR_BURN(a.k), me);
      impact(p, 0.75); say('impact', { p, big: 0.7 });
    }
  }

  // ===================================================================================== a cut thrown
  // What he has learned of the Cleave, thrown: a blade of light that runs along the ground the way it was thrown, taller
  // than a man, and cuts whoever and whatever it comes to; the ground is scored under it.
  const WAVE = { n: 9, speed: 46, far: 58, takes: 20 };
  const waveGeo = (() => {
    const N = 20, R = 3.4, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const a = lerp(-1.05, 1.05, i / N), wd = 1.25 * (1 - (a / 1.05) ** 2) + 0.04;
      pos.push((R - wd) * Math.cos(a) - R, (R - wd) * Math.sin(a), 0, R * Math.cos(a) - R, R * Math.sin(a), 0); uv.push(i / N, 0, i / N, 1);
      if (i < N) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  })();
  const waves = Array.from({ length: WAVE.n }, () => {
    const m = new THREE.Mesh(waveGeo, glowMat('void main() { float edge = pow(vUv.y, 5.0), ends = pow(max(sin(3.1416 * vUv.x), 0.0), 0.7); gl_FragColor = vec4(mix(uCol, vec3(1.0), edge) * (edge * 2.8 + 0.3 * vUv.y) * ends * uPower, 1.0); }'));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 9; m.matrixAutoUpdate = false; scene.add(m);
    return { m, on: false, p: V(), d: V(), far: 0, laid: 0, last: null, hits: new Set() };
  });
  const waveX = V(), waveY = V(), waveZ = V();
  /** A cut thrown along the ground the way f (or at whoever he is after, turned aside by `aside` radians), taking so much of what one takes. */
  function throwWave(f, power = 1, aside = 0) {
    const w = waves.find((o) => !o.on) ?? waves[0], T = target();
    w.on = true; w.far = 0; w.laid = 9; w.last = null; w.hits = new Set();
    w.d.copy(f);
    // (at where they will be, a little)
    if (T) { const tt = Math.hypot(T.p.x - me.pos.x, T.p.z - me.pos.z) / WAVE.speed; w.d.set(T.p.x + (T.v?.x ?? 0) * tt * 0.6 - me.pos.x, 0, T.p.z + (T.v?.z ?? 0) * tt * 0.6 - me.pos.z).normalize(); }
    w.p.set(me.pos.x + w.d.x * 3, (air2 ? rootY : ground(me.pos.x, me.pos.z)) + 2.3, me.pos.z + w.d.z * 3);
    if (aside) w.d.applyAxisAngle(tmp3.set(0, 1, 0), aside);
    w.power = power;
    w.roll = (Math.random() < 0.5 ? 1 : -1) * (0.3 + 0.25 * Math.random());
    say('cut', { p: w.p.clone() }); shake = Math.max(shake, 0.5);
  }
  function waveFrame(dt) {
    for (const w of waves) {
      if (!w.on) { w.m.visible = false; continue; }
      const step = WAVE.speed * dt; w.p.addScaledVector(w.d, step); w.far += step; w.laid += step;
      const gy = ground(w.p.x, w.p.z);
      w.p.y += (gy + 2.3 - w.p.y) * Math.min(1, dt * 10);
      // whoever is in its way: cut, once
      const hits = entities.harm({ kind: 'blow', phenomenon: 'slash', at: tmp.set(w.p.x, gy + 0.3, w.p.z), to: tmp2.set(w.p.x, gy + 4.8, w.p.z), r: 1.3, amount: WAVE.takes * (w.power ?? 1) * might(), dir: w.d, push: 16, lift: 6, from: me, exclude: w.hits, falloff: false });
      if (hits.length) { hits.forEach((h) => w.hits.add(h)); impact(w.p, 0.5); }
      // what is built in its way, broken; the ground scored under it; the trees it passes, shaken
      if (w.laid > 3) {
        w.laid = 0;
        const q = V(w.p.x, gy + 1.6, w.p.z);
        if (ruin?.touches(q, 2.2)) { ruin.blast(q, 2.8, 2.4); if (!w.crashed) { w.crashed = true; say('crash', { p: q, big: 0.6 }); } }
        if (w.last && world.digs && gy > world.water + 0.05) world.gash([w.last, [w.p.x, w.p.z]], 0.45, 0.45, { relay: false });
        w.last = [w.p.x, w.p.z];
        for (const tr of world.trees) if (tr && Math.hypot(tr.x - w.p.x, tr.z - w.p.z) < 3) { tr.shake = 1; world.treeChanged(tr); }
        for (let i = 0; i < 4; i++) fx.spawn({ kind: 2, x: w.p.x + rnd(0.5), y: gy + 0.3, z: w.p.z + rnd(0.5), vx: rnd(2), vy: 1 + Math.random(), vz: rnd(2), life: 1, size: [0.5, 1.8], colour: [0.5, 0.44, 0.36], alpha: 0.26, drag: 1.6 });
      }
      // (seen from before it too, where it is all but a line: light along its edge)
      for (let i = 0; i < 3; i++) { const a = rnd(1); fx.spawn({ kind: 3, x: w.p.x + w.d.x * 3.4 * (Math.cos(a) - 1), y: w.p.y + 3.4 * Math.sin(a), z: w.p.z + w.d.z * 3.4 * (Math.cos(a) - 1), vx: w.d.x * 6, vy: 0, vz: w.d.z * 6, life: 0.16, size: [0.5, 0.07], colour: [1, 0.9, 0.7] }); }
      const out = Math.hypot(w.p.x - world.home[0], w.p.z - world.home[1]) > world.edge + 4;
      if (w.far > WAVE.far || out) { w.on = false; w.m.visible = false; w.crashed = false; continue; }
      // (it stands along the way it goes, leaning to one side)
      waveX.copy(w.d); waveZ.set(-w.d.z, 0, w.d.x); waveY.set(0, 1, 0).applyAxisAngle(waveX, w.roll); waveZ.crossVectors(waveX, waveY);
      w.m.matrix.makeBasis(waveX, waveY, waveZ).setPosition(w.p); w.m.matrixWorldNeedsUpdate = true; w.m.visible = true;
      w.m.material.uniforms.uPower.value = 1.5 * smooth(w.far, 0, 4) * (1 - smooth(w.far, WAVE.far - 12, WAVE.far));
    }
  }

  // ===================================================================================== shadows of him, left behind
  // When he goes fast (a burst, a thrust, round on himself, through the air) a shadow of him is left where he was, a few
  // times a second, all black, and goes out in a third of a second.
  const GHOSTS = 14, GHOST_LIFE = 0.34, ghosts = [];
  let ghostT = 0, ghostN = 0;
  function ghostFrame(dt, realDt) {
    if (!body) return;
    const sp = going.length(), fast = me.alive && body.mesh.visible && (slide.on || aloft || sp > 13 || (act?.kind === 'whirl' && act.t / act.dur > 0.36 && act.t / act.dur < 0.7) || (air2 && sp > 16));
    ghostT -= dt;
    if (fast && ghostT <= 0) {
      ghostT = 0.05;
      if (ghosts.length < GHOSTS) { const g = body.ghost(); scene.add(g); ghosts.push(g); }
      const g = ghosts[ghostN++ % ghosts.length];
      g.userData.take(); g.userData.t = 0; g.userData.strong = 0; g.visible = true;
    }
    for (const g of ghosts) {
      if (!g.visible) continue;
      g.userData.t += realDt;
      // (one left along a way he went all at once is there a little longer the further along it: `t` begun below nought)
      const k = Math.max(0, g.userData.t) / GHOST_LIFE;
      if (k >= 1) { g.visible = false; continue; }
      g.material.opacity = (g.userData.strong ? 0.82 : 0.62) * (1 - k) ** 1.5;
    }
  }
  function ghostsOff() { for (const g of ghosts) g.visible = false; }

  /** A bolt struck out of its way with the flat of the blade: he is shown something of it all the same. */
  function aside(b) {
    const l = left(V());
    if (!mine?.turnAside(b, l.multiplyScalar(Math.random() < 0.5 ? 16 : -16).setY(13))) return;
    adapt.expose('fire', 25);
    swat = 0;
    say('deflect', { p: b.p.clone() });
    for (let i = 0; i < 14; i++) fx.spawn({ kind: 1, x: b.p.x, y: b.p.y, z: b.p.z, vx: rnd(7), vy: 2 + rnd(5), vz: rnd(7), life: 0.35, size: [0.07, 0.02], colour: [1, 0.93, 0.75], grav: -8 });
    shake = Math.max(shake, 0.25);
    mind.punish('fire');
  }
  /** Whoever he has hold of hangs from his hand, while he has: not through time stopped, nor once they are felled. */
  function carry() {
    if (!caught) return;
    if (!caught.held || caught.felled || (other.time && other.time.phase !== 'idle')) { letGo(); if (act?.kind === 'hold') act = null; return; }
    walker.feet.set(fistL.x, fistL.y - 1.1, fistL.z); walker.vel.set(0, 0, 0); walker.flying = false; walker.grounded = false;
  }
  /** Whoever he has hold of, let go. */
  function letGo() { if (caught) { caught.release(me); caught = null; } }
  /** The instant a blow lands: the world all but stops, the eye is shaken. */
  function impact(p, big) {
    slow = Math.max(slow, 0.05 + 0.06 * big);
    const near = Math.max(0, 1 - camera.position.distanceTo(p) / 70);
    shake = Math.max(shake, (0.5 + 1.6 * big) * (0.3 + 0.7 * near));
    punch = Math.max(punch, 0.6 * big);
    for (let i = 0; i < 26 * big; i++) { const a = Math.random() * TAU, b = Math.random() * Math.PI; fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: Math.sin(b) * Math.cos(a) * 14, vy: Math.cos(b) * 10 + 3, vz: Math.sin(b) * Math.sin(a) * 14, life: 0.35 + 0.4 * Math.random(), size: [0.08, 0.025], colour: [1, 0.92, 0.75], drag: 2, grav: -10 }); }
  }
  // ---- two things learned to their end: he is somewhere else of a sudden, and goes over in the air ----
  // He goes to shadow where he stands and is whole again somewhere about whoever he is after, a blade's length off
  // them, at their side or behind them: of his own accord from far off (and strikes at once), or in the middle of a
  // string, in place of the step that would have taken him to them. A shadow of him is left where he was.
  let blinkK = 0;
  /**
   * Shadows of him along the way from where he is to (x, y, z): the one where he is, and six more toward there, each as
   * he is now, on the ground where it is (or, `air`, on the straight way through the air); lines of the air after him.
   */
  function ghostTrail(x, y, z, air, clear = false) {
    const ghostNew = () => { if (ghosts.length < GHOSTS) { const g = body.ghost(); scene.add(g); ghosts.push(g); } const g = ghosts[ghostN++ % ghosts.length]; g.userData.take(); g.userData.t = 0; g.userData.strong = 1; g.visible = true; return g; };
    ghostNew();
    const fx0 = me.pos.x, fy0 = rootY, fz0 = me.pos.z, wx = x - fx0, wy = y - fy0, wz = z - fz0, far = Math.hypot(wx, wy, wz) || 1, N = 6;
    const yAt = (f) => (air ? fy0 + wy * f : ground(fx0 + wx * f, fz0 + wz * f));
    // (`clear`: none of them where the eye of whoever plays is, nor on them: gone to his place before them from behind
    // them, the way lies through both, and a shadow of him five metres tall about the eye was the whole view, black)
    for (let i = 1; i <= N; i++) { const f = i / (N + 0.6); if (clear && (Math.hypot(fx0 + wx * f - camera.position.x, fz0 + wz * f - camera.position.z) < 3.2 || Math.hypot(fx0 + wx * f - walker.feet.x, fz0 + wz * f - walker.feet.z) < 2.2)) continue; const g = ghostNew(); g.userData.shift(wx * f, yAt(f) - fy0, wz * f); g.userData.t = -0.055 * i; }
    for (let i = 0, n = Math.min(70, 12 + far * 3); i < n; i++) { const f = Math.random(); fx.spawn({ kind: 1, x: fx0 + wx * f + rnd(1), y: yAt(f) + 0.5 + 4.8 * Math.random(), z: fz0 + wz * f + rnd(1), vx: (wx / far) * 60, vy: (wy / far) * 60, vz: (wz / far) * 60, life: 0.16 + 0.14 * Math.random(), size: [0.13, 0.02], colour: [0.95, 0.95, 1.1] }); }
  }
  /** Dark thrown off about a place: where he went from, where he comes to. */
  function darkAt(p) { for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, r = 0.4 + 1.4 * Math.random(); fx.spawn({ kind: 4, x: p.x + Math.cos(a) * r, y: p.y + 0.3 + 5 * Math.random(), z: p.z + Math.sin(a) * r, vx: Math.cos(a) * (2 + 5 * Math.random()), vy: 1 + 4 * Math.random(), vz: Math.sin(a) * (2 + 5 * Math.random()), life: 0.5 + 0.4 * Math.random(), size: [0.16 + 0.2 * Math.random(), 0.05], colour: [0.012, 0.01, 0.02], alpha: 0.85, drag: 1.6, rot: Math.random() * TAU, spin: rnd(8) }); } }
  /** A place about whoever he is after, so far off them, round from where he is by somewhat: where he can stand. */
  let flitAt = -9;
  function about(T, far) {
    const bx = me.pos.x - T.p.x, bz = me.pos.z - T.p.z, base = Math.atan2(bx, bz);
    for (let i = 0; i < 6; i++) {
      // (to one side of where he was, as they see it: most often not far round, so that he is still before them; now and then behind)
      const a = base + (Math.random() < 0.5 ? 1 : -1) * (Math.random() < 0.78 ? 0.35 + 0.75 * Math.random() : 1.3 + 1.4 * Math.random()), x = T.p.x + Math.sin(a) * far, z = T.p.z + Math.cos(a) * far;
      if (Math.hypot(x - world.home[0], z - world.home[1]) < world.edge - 3 && Math.abs(ground(x, z) - T.p.y) < 3 && !(ruin?.touches(tmp3.set(x, ground(x, z) + 2, z), 1.6))) return V(x, ground(x, z), z);
    }
    return null;
  }
  /**
   * Gone from where he is, and there: not as one who was in one place and is in another, but as one gone too fast to
   * be seen going. Shadows of him are left all along the way between, the one where he stood and six more to where
   * he comes, each as he was when he went; they go out one after another, from where he was toward where he is, so
   * that the eye is taken along the way he went; lines of the air drawn after him; dark thrown off at both ends.
   */
  function flit(to, T, clear = false) {
    // (in time that is stopped, he in it: there is no being somewhere else of a sudden where nothing else moves. He is
    // seen to go, very fast: rushFrame)
    if (other.time && other.time.phase !== 'idle') {
      rush.on = true; rush.t = 0; rush.n = 0; rush.T = T; rush.from.copy(me.pos); rush.to.set(to.x, ground(to.x, to.z), to.z);
      rush.dur = clamp(rush.from.distanceTo(rush.to) / 105, 0.14, 0.3);
      vel.set(0, 0, 0); slide.on = false; say('burst', { p: me.pos.clone() });
      return;
    }
    ghostTrail(to.x, ground(to.x, to.z), to.z, false, clear);
    const dark = (p) => { for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, r = 0.4 + 1.4 * Math.random(); fx.spawn({ kind: 4, x: p.x + Math.cos(a) * r, y: p.y + 0.3 + 5 * Math.random(), z: p.z + Math.sin(a) * r, vx: Math.cos(a) * (2 + 5 * Math.random()), vy: 1 + 4 * Math.random(), vz: Math.sin(a) * (2 + 5 * Math.random()), life: 0.5 + 0.4 * Math.random(), size: [0.16 + 0.2 * Math.random(), 0.05], colour: [0.012, 0.01, 0.02], alpha: 0.85, drag: 1.6, rot: Math.random() * TAU, spin: rnd(8) }); } };
    dark(me.pos);
    me.pos.set(to.x, ground(to.x, to.z), to.z); rootY = me.pos.y; vel.set(0, 0, 0); slide.on = false;
    yaw = Math.atan2(T.p.x - me.pos.x, T.p.z - me.pos.z);
    for (const f of feet) { f.at.copy(me.pos).addScaledVector(left(V()), f.k * 0.16 * S); f.at.y = ground(f.at.x, f.at.z); f.t = 1; f.pitch = 0; }
    wasAt.set(me.pos.x, rootY, me.pos.z); going.set(0, 0, 0); SOFT.on = false; trail.length = 0; tipWas = null;
    dark(me.pos); blinkK = 1;
    say('burst', { p: me.pos.clone() });
  }

  // ---- the same, in time that is stopped: gone there as fast as can be seen, and seen ----
  // A hundred metres a second: there in a fifth of a second or so, his own. A shadow of him left at every seventh of
  // the way, lines of the air after him, his feet under him all the while; turned the way he goes, and to them as he
  // comes.
  const rush = { on: false, t: 0, dur: 0.2, n: 0, T: null, from: V(), to: V() };
  function rushFrame(realDt) {
    rush.t += realDt;
    const u = Math.min(1, rush.t / rush.dur), e = u * u * (3 - 2 * u), wx = rush.to.x - rush.from.x, wz = rush.to.z - rush.from.z, far = Math.hypot(wx, wz) || 1;
    me.pos.x = rush.from.x + wx * e; me.pos.z = rush.from.z + wz * e; me.pos.y = ground(me.pos.x, me.pos.z); rootY = me.pos.y; vel.set(0, 0, 0);
    const T = rush.T, toThem = T ? Math.atan2(T.p.x - me.pos.x, T.p.z - me.pos.z) : yaw, along = Math.atan2(wx, wz);
    yaw = u < 0.7 ? along : along + wrap(toThem - along) * smooth(u, 0.7, 1);
    for (const f of feet) { f.at.copy(me.pos).addScaledVector(left(V()), f.k * 0.16 * S); f.at.y = ground(f.at.x, f.at.z); f.t = 1; f.pitch = 0; }
    while (rush.n < Math.floor(e * 7) && body) {
      rush.n++;
      if (ghosts.length < GHOSTS) { const g = body.ghost(); scene.add(g); ghosts.push(g); }
      const g = ghosts[ghostN++ % ghosts.length]; g.userData.take(); g.userData.t = -0.04 * rush.n; g.userData.strong = 1; g.visible = true;
    }
    for (let i = 0; i < 6; i++) fx.spawn({ kind: 1, x: me.pos.x + rnd(1), y: me.pos.y + 0.5 + 4.8 * Math.random(), z: me.pos.z + rnd(1), vx: (-wx / far) * 40, vy: 0, vz: (-wz / far) * 40, life: 0.16 + 0.12 * Math.random(), size: [0.13, 0.02], colour: [0.95, 0.95, 1.1] });
    if (u >= 1) {
      rush.on = false; yaw = toThem;
      wasAt.set(me.pos.x, rootY, me.pos.z); going.set(0, 0, 0); SOFT.on = false; trail.length = 0; tipWas = null;
    }
  }

  // ---- learned to the end, twice over: the stroke his blade leaves ----
  // Once two things have been learned to their end (two spells he has nothing more to fear from), the blows of his
  // strings are another thing: wider, and no two quite alike; and where his blade goes fast it leaves a stroke in the
  // air, as long as his arm swept: a thin white line as drawn with a brush, light split about it as through a prism,
  // each colour a little further out and all of it running, and a glint that goes along it the way the blow went. It is
  // there half a second and goes breaking up. Nothing of it is on the picture: it is in the world, where the blade was.
  // Two ways of it (`iris`): 'each', every blow of a string leaves one, faint, and takes a fifth more; 'last', only the
  // blow a string ends on, which is added to it for that, leaves one, full, and takes three fifths more.
  let irisMode = (() => { try { return new URLSearchParams(location.search).get('iris') === 'each' ? 'each' : 'last'; } catch { return 'last'; } })();
  // (awake: two things learned to their third step of four, and not only to their end)
  const awake = () => Object.keys(PHENOMENA).filter((k) => adapt.level(k) >= STEPS - 1).length >= 2;
  const MARKS = 5, MARK_N = 30, MARK_LIFE = 0.62;
  /** (the part of each blow in which the blade is going through: of the blow's length) */
  const CUTTING = { swing: [0.4, 0.66], backhand: [0.25, 0.54], chop: [0.44, 0.6], rise: [0.4, 0.6], whirl: [0.36, 0.72], lunge: [0.36, 0.66], flip: [0.08, 0.5] };
  const markIdx = []; for (let i = 0; i < MARK_N - 1; i++) { const q = i * 2; markIdx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  const marks = Array.from({ length: MARKS }, () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MARK_N * 2 * 3), 3)); geo.setAttribute('aTan', new THREE.BufferAttribute(new Float32Array(MARK_N * 2 * 3), 3)); geo.setAttribute('aAt', new THREE.BufferAttribute(new Float32Array(MARK_N * 2 * 2), 2));
    geo.setIndex(markIdx); geo.setDrawRange(0, 0);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uAge: { value: 0 }, uK: { value: 1 }, uLen: { value: 1 }, uSeed: { value: 0 }, uWide: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aTan; attribute vec2 aAt; uniform float uWide; varying vec2 vAt;
        void main() {
          // (a ribbon along where the blade's point went, turned to face the eye: so wide to either side of that line)
          vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 tv = normalize((modelViewMatrix * vec4(aTan, 0.0)).xyz + vec3(1e-5, 0.0, 0.0));
          vec3 side = normalize(cross(tv, normalize(-mv.xyz)) + vec3(0.0, 1e-4, 0.0));
          mv.xyz += side * aAt.y * uWide; vAt = aAt; gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uAge, uK, uLen, uSeed; varying vec2 vAt;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float vn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
        float fbm2(vec2 p) { return 0.55 * vn2(p) + 0.3 * vn2(p * 2.1 + 7.3) + 0.15 * vn2(p * 4.3 + 19.1); }
        void main() {
          // x: how far along the stroke (0 to 1, the way the blow went); m: the same in metres; y: across it (-1 to 1)
          float m = vAt.x, x = m / max(uLen, 0.001), y = vAt.y, taper = pow(max(sin(3.1416 * clamp(x, 0.0, 1.0)), 0.0), 0.45);
          float n1 = fbm2(vec2(m * 0.9 + uSeed, y * 2.0 + uAge * 1.2)), n2 = fbm2(vec2(m * 1.7 - uAge * 0.8 + uSeed * 3.0, y * 3.0 + 5.0)), n3 = fbm2(vec2(m * 2.6 + uSeed * 7.0, uAge * 1.5));
          float yw = y + (n3 - 0.5) * 0.16;
          // the line: thick and thin, wandering a hair; as it goes it breaks up along its length
          float w = (0.016 + 0.05 * vn2(vec2(m * 3.0 + uSeed, 2.0))) * taper + 0.0005;
          float left = smoothstep(0.0, 0.25, (1.0 - uAge) * 1.25 - 0.75 * vn2(vec2(m * 4.0, 11.0 + uSeed)) * smoothstep(0.45, 1.0, uAge));
          float line = (1.0 - smoothstep(w * 0.6, w * 1.5, abs(yw))) * left;
          // the light split about it: each colour a little further out, their order turning about, a film of them that runs, tongues off it
          float wv = (0.3 + 0.75 * n2) * taper + 0.001, q = yw / wv, aq = abs(q);
          vec3 split = vec3(exp(-pow((q - 0.3) / 0.17, 2.0)), exp(-pow((aq - 0.47) / 0.16, 2.0)), exp(-pow((q + 0.32) / 0.17, 2.0)));
          split = mix(split, split.brg, smoothstep(0.42, 0.58, n1));
          vec3 film = 0.5 + 0.5 * cos(6.2832 * (aq * 1.1 + x * 1.6 + uAge * 0.8 + 1.1 * n1 + 0.7 * n3 + vec3(0.0, 0.33, 0.67)));
          split = mix(split, film * exp(-pow((aq - 0.55) / 0.36, 2.0)), 0.72) * (0.55 + 0.9 * n3);
          split += film * smoothstep(0.5, 0.76, n3) * exp(-abs(yw) / 0.45) * 0.8;
          split *= taper * uK * pow(1.0 - uAge, 1.3) * (1.0 - smoothstep(0.7, 1.0, abs(y)));
          // the glint: along it once, the way the blow went
          float gs = x - (uAge * 2.2 - 0.15);
          float glint = (exp(-gs * gs / 0.003) * (exp(-abs(yw) / 0.12) * 1.1 + line * 1.4) + exp(-gs * gs / 0.03) * exp(-abs(yw) / 0.03) * 0.5) * taper * (1.0 - smoothstep(0.45, 0.6, uAge)) * (0.5 + 0.5 * uK);
          vec3 col = split * 1.5 + vec3(1.0) * (line + glint);
          float a = clamp(max(max(split.r, split.g), split.b) * 0.9 + line + glint, 0.0, 1.0);
          gl_FragColor = vec4(col / max(a, 0.001), a);
        }`,
    });
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 10; scene.add(mesh);
    return { mesh, geo, mat, on: false, age: 0, n: 0, len: 0, slow: 0, pts: [], last: V() };
  });
  let marking = null, tipWas = null;
  function markLay(m) {
    const P2 = m.geo.attributes.position, T2 = m.geo.attributes.aTan, A2 = m.geo.attributes.aAt, n = m.pts.length;
    let len = 0;
    for (let i = 0; i < n; i++) {
      const p = m.pts[i], a = m.pts[Math.max(0, i - 1)], c = m.pts[Math.min(n - 1, i + 1)];
      if (i) len += p.distanceTo(a);
      tmp.copy(c).sub(a); if (tmp.lengthSq() < 1e-8) tmp.set(1, 0, 0); tmp.normalize();
      for (let k = 0; k < 2; k++) { P2.setXYZ(i * 2 + k, p.x, p.y, p.z); T2.setXYZ(i * 2 + k, tmp.x, tmp.y, tmp.z); A2.setXY(i * 2 + k, len, k ? 1 : -1); }
    }
    P2.needsUpdate = T2.needsUpdate = A2.needsUpdate = true;
    m.geo.setDrawRange(0, Math.max(0, n - 1) * 6); m.len = len; m.mat.uniforms.uLen.value = Math.max(len, 0.01);
  }
  function markFrame(dt) {
    for (const m of marks) {
      if (!m.on) continue;
      if (m !== marking) { m.age += dt / MARK_LIFE; if (m.age >= 1) { m.on = false; m.mesh.visible = false; continue; } }
      m.mat.uniforms.uAge.value = m === marking ? 0 : m.age;
    }
    if (!body || dt <= 0) return;
    // (how fast the point of his blade is going)
    const sp = tipWas ? blade1.distanceTo(tipWas) / dt : 0; (tipWas ??= V()).copy(blade1);
    // (only while the blow itself is going through: not as he draws back for it, nor as he comes out of it)
    const u = act ? act.t / act.dur : 0, span = act ? CUTTING[act.kind] : null;
    const inCut = act?.kind === 'aerial' ? act.st === 'cut' || act.st === 'spike' : Boolean(span) && u >= span[0] && u <= span[1];
    const k = act?.iris ?? 0, cutting = k > 0 && inCut && me.alive && has('RHand') && sp > 9 && sp < 600 && (!marking || marking.pts.length < MARK_N);
    if (cutting) {
      if (!marking) {
        marking = marks.find((m) => !m.on) ?? marks.reduce((a, c) => (c.age > a.age ? c : a));
        marking.on = true; marking.age = 0; marking.pts.length = 0; marking.slow = 0; marking.mesh.visible = true;
        marking.mat.uniforms.uK.value = k; marking.mat.uniforms.uSeed.value = Math.random() * 50; marking.mat.uniforms.uWide.value = 0.75 + 0.75 * k;
      }
      const m = marking; m.slow = 0;
      if (m.pts.length < MARK_N && (!m.pts.length || blade1.distanceTo(m.pts[m.pts.length - 1]) > 0.22)) { m.pts.push(blade1.clone()); markLay(m); }
    } else if (marking) {
      marking.slow += dt;
      if (marking.slow > 0.06 || !act) { if (marking.pts.length < 3 || marking.len < 1.2) { marking.on = false; marking.mesh.visible = false; } marking = null; }
    }
  }
  function marksOff() { marking = null; tipWas = null; for (const m of marks) { m.on = false; m.mesh.visible = false; } }

  // ---- the instant of the world-cutting slash, on the picture ----
  // Thirty frames of it, half a second, and nothing is stopped for them: the fight goes on under it. The picture goes to
  // two tones as the line of the cut is drawn across it, the way his blade went; a blink of white; then black, in
  // charcoal, the picture itself cut along the line and its upper part lifted off it, splinters and rays thrown from
  // the line in every colour, further each frame; a blink again; and the day comes back through white. The eye is
  // drawn in a little as it lands, the picture is drawn out toward its edges, and all of it shakes.
  // And after it, to mark the blow: a thin white line on the world itself, wherever the sheet went through something
  // (a wall, a trunk, a rise of the ground), as drawn with a brush; a glint goes along it the way his blade went, from
  // his left round to his right; it stays a little over a second, and breaks up as it goes.
  // (The Cleave's own instant, page.js, in a palette of its own: `red` 2.)
  // (SLOW: the instant is played so many times as long as it was made, 0.7 s where it was half a second: « fait le meme patch sur les
  // impact frames des world slashs de mahoraga [...] 0.7 secondes également », 2026-12-06. The mark after it keeps its own while.)
  const INSTANT = 0.5, MARK = 1.3, SLOW = 1.4;
  const post = { on: false, red: 2, a: new THREE.Vector2(), b: new THREE.Vector2(), up: 1, mode: 0, k: 0, lens: 0, fringe: 0, ring: 0, ringPower: 0, focus: 0, pulse: 0, written: 0, split: 0, atlas: null, C: V(), N: V(0, 1, 0), M: V(0, 0, 1), age: 0, haze: 0, frame: 0, circle: 0, camera, mark: 0, shine: -1, half: 1.5, reach: 140 };
  let cutT = -1, blurK = 0, zoomK = 0; const drainP = new THREE.Vector3();
  const cutL = V(), cutP0 = V(), cutA = V(), cutB = V(), cutEnds = new THREE.Vector4();
  /** The line of the cut across the picture: where the sheet goes through whoever it was for, from his left to his right. */
  function cutLine() {
    const p0 = tmp.copy(cutP0);
    cutA.copy(p0).addScaledVector(cutL, 26).applyMatrix4(camera.matrixWorldInverse); cutB.copy(p0).addScaledVector(cutL, -26).applyMatrix4(camera.matrixWorldInverse);
    // (what of it is behind the eye is left off; all of it behind, or seen end on: straight across, a little under the middle)
    const near = -0.6;
    let ok = cutA.z < near || cutB.z < near;
    if (ok) {
      if (cutA.z > near) cutA.lerp(cutB, (cutA.z - near) / (cutA.z - cutB.z)); else if (cutB.z > near) cutB.lerp(cutA, (cutB.z - near) / (cutB.z - cutA.z));
      cutA.applyMatrix4(camera.projectionMatrix); cutB.applyMatrix4(camera.projectionMatrix);
      ok = Math.hypot((cutB.x - cutA.x) * camera.aspect, cutB.y - cutA.y) > 0.5 && Number.isFinite(cutA.x + cutA.y + cutB.x + cutB.y);
    }
    if (!ok) { const sg = tmp2.set(1, 0, 0).applyQuaternion(camera.quaternion).dot(cutL) > 0 ? 1 : -1; cutA.set(sg * 1.3, -0.12, 0); cutB.set(-sg * 1.3, -0.12, 0); }
    // (and it runs right across the picture, whatever length of it was before the eye)
    // (from one side of it to the other, about the point of the line nearest the middle of the picture)
    const asp = camera.aspect, dx = cutB.x - cutA.x, dy = cutB.y - cutA.y, l = Math.hypot(dx * asp, dy) || 1, ux = (dx * asp) / l, uy = dy / l;
    const along = -(cutA.x * asp * ux + cutA.y * uy), mx = cutA.x + (ux * along) / asp, my = cutA.y + uy * along, half = asp * 1.1 + 0.25;
    const ax = mx - (ux * half) / asp, ay = my - uy * half, bx = mx + (ux * half) / asp, by = my + uy * half;
    cutEnds.set(ax * 0.5 + 0.5, ay * 0.5 + 0.5, bx * 0.5 + 0.5, by * 0.5 + 0.5);
    post.up = dx >= 0 ? 1 : -1;
  }
  function instantFrame(realDt) {
    if (cutT < 0) {
      if (post.on) { post.on = false; post.mode = 0; post.split = 0; post.fringe = 0; post.mark = 0; post.shine = -1; }
      blurK = Math.max(0, blurK - realDt * 6); zoomK = Math.max(0, zoomK - realDt * 5);
      return;
    }
    cutT += realDt;
    const t = cutT / SLOW;
    post.camera = camera;
    // (the line: where it was on the picture when he cut, and it stays there; drawn across in three frames)
    if (!post.on) cutLine();
    { const s2 = smooth(t, 0, 0.05); post.a.set(cutEnds.x, cutEnds.y); post.b.set(cutEnds.x + (cutEnds.z - cutEnds.x) * s2, cutEnds.y + (cutEnds.w - cutEnds.y) * s2); }
    // (a new beat of it every four frames: the shapes laid anew, the rays new; what is thrown, and the colours about the line, go on smoothly between)
    post.on = true;
    post.frame = 5 + t * 15;
    if (t < 0.05) { post.mode = 1; post.k = t / 0.05; }
    else if (t < 0.085) { post.mode = 2; post.k = 0.1; }
    else if (t < 0.335) { post.mode = 3; post.k = (t - 0.085) / 0.25; }
    else if (t < 0.385) { post.mode = 2; post.k = 1.1; }
    else if (t < INSTANT) { post.mode = 4; post.k = 0.3 + 0.7 * smooth(t, 0.385, INSTANT); }
    else { post.mode = 0; post.k = 0; }
    // (the mark of it: there as the day comes back; the glint along it once; gone, breaking up, most of a second after)
    post.mark = smooth(t, 0.36, 0.5) * (1 - smooth(cutT, INSTANT * SLOW + MARK - 0.5, INSTANT * SLOW + MARK));
    post.shine = -0.15 + 1.3 * ease(clamp((t - 0.46) / 0.46, 0, 1)) + (t > 0.92 ? 9 : 0);
    post.split = smooth(t, 0.04, 0.2) * (1 - smooth(t, 0.33, 0.46));
    post.fringe = 0.9 * (1 - smooth(t, 0.3, INSTANT));
    blurK = 0.8 * smooth(t, 0, 0.04) * (1 - smooth(t, 0.1, 0.45));
    zoomK = smooth(t, 0, 0.07) * (1 - smooth(t, 0.14, INSTANT));
    shake = Math.max(shake, 1.5 * (1 - smooth(t, 0.25, INSTANT)));
    if (cutT >= INSTANT * SLOW + MARK) cutT = -1;
  }

  // ---- what the cut leaves on the ground: laid a few stretches a frame ----
  const scars = [];
  function scarFrame() {
    for (let n = 0; n < 5 && scars.length; n++) {
      const s = scars.shift();
      if (world.digs) world.gash(s.pts, s.wide, s.deep, { later: true, relay: false });
      const [x, z] = s.pts[s.pts.length - 1], gy = world.ground(x, z);
      if (s.heave) ruin?.heave?.(x, z, 1.2 + s.wide, { sods: 3, clods: 6, power: 0.9 });
      for (const [px, pz] of s.pts) {
        const py = world.ground(px, pz);
        for (let i = 0; i < 2; i++) fx.spawn({ kind: 2, x: px + rnd(1.2), y: py + 0.4, z: pz + rnd(1.2), vx: rnd(3), vy: 2 + 3 * Math.random(), vz: rnd(3), life: 1.5 + Math.random(), size: [1.0, 3.2], colour: [0.46, 0.4, 0.33], alpha: 0.3, drag: 1.4 });
        for (let i = 0; i < 3; i++) fx.spawn({ kind: 4, x: px + rnd(0.8), y: py + 0.3, z: pz + rnd(0.8), vx: rnd(6), vy: 5 + 9 * Math.random(), vz: rnd(6), life: 1.3 + Math.random(), size: [0.1 + 0.12 * Math.random(), 0.12], colour: Math.random() < 0.5 ? [0.3, 0.2, 0.1] : [0.18, 0.12, 0.07], grav: -16, drag: 0.4, rot: Math.random() * 6.3, spin: rnd(12) });
      }
      if (s.blast && ruin?.touches(tmp3.set(x, gy + 1.5, z), 4)) ruin.blast(tmp3, 6, 3.4);
    }
    if (world.dugLater?.length) world.tellDug?.(2);
  }
  /** A scar along the ground from (x, z) the way d, so far: its line wandering a little, cut into stretches; not through water. */
  function scar(x0, z0, d, far, wide, deep, wander, blast = false) {
    let line = [[x0, z0]], n = 0;
    const lay = () => { if (line.length > 1) scars.push({ pts: line, wide, deep, heave: n++ % 2 === 0, blast }); line = [line[line.length - 1]]; };
    const ph = Math.random() * 6.3;
    for (let s2 = 4; s2 <= far; s2 += 4) {
      const wob = (Math.sin(s2 * 0.21 + ph) * 0.55 + Math.sin(s2 * 0.057 + 1 + ph)) * wander * Math.min(1, s2 / 12);
      const x = x0 + d.x * s2 - d.z * wob, z = z0 + d.z * s2 + d.x * wob;
      if (Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 1) break;
      if (world.ground(x, z) > world.water + 0.1) line.push([x, z]); else { lay(); line = [[x, z]]; continue; }
      if (line.length >= 5) lay();
    }
    lay();
  }

  // The world-cutting slash: what he learned of the Cleave turned on the world. He makes ready (he is seen to: actPose),
  // and then, in one instant, a level sheet a little above the ground, over all of the meadow before him and to either
  // side of him, and everything in it is cut: whatever is built, every tree, and the land itself, every rise that
  // stood above it, whose top is taken off and slides. What is cut off does not hang: it goes at once, and is thrown
  // outward. And the ground under the middle of it is split, as far as the cut reached, in the same instant.
  // Where it goes is settled before it goes (`set`: how far through his making ready), and is shown from then: a white
  // line drawn through the air where the sheet will be (drawAim). The sheet is low: `over` the ground under whoever it is
  // for, which a jump clears; whoever is over it when it goes, or under it, or beside its fan, is not cut.
  const WCUT = { reach: 140, half: 1.3, takes: 70, wide: 1.6, deep: 2.6, over: 0.4, set: 0.36, slack: 0.08 };
  const wAim = { on: false, set: false, tilted: false, c: V(), d: V(), eR: V(), p0: V(), half: 1.3, reach: 140, takes: 70, k: 0, lit: 0, show: 0 };
  let arcT = 9, arcHalf = 1.5, arcReach = 140;
  const arcC = V(), arcA = V(), arcB = V(), arcN = V();
  /**
   * The cut. Level, from where he stands, over all that is before him (nothing given); or, thrown from the air as he
   * goes over, a sheet through `at` and through whoever it is for, tilted about the line between them by `roll`: narrower,
   * not so far, and it takes less. Everything else of it is the same: what the sheet goes through is cut and does not
   * hang, the ground is scored where the sheet meets it, and its instant on the picture lies along it.
   */
  /**
   * Where the cut would go, made now: into `out` (c: where it is from; d: the middle of its fan; eR: across it, the way
   * the blade goes; p0: through whom). Level: over the ground under whoever it is for, not over their feet, so that one
   * who has jumped has not carried it up with them; over their feet only if they stand well off the ground.
   */
  function cutPlane(o, out) {
    const f = fwd(V()), T = target(), up = V(0, 1, 0), tilted = Boolean(o.at);
    out.tilted = tilted;
    if (tilted) {
      out.c.copy(o.at);
      if (T) out.p0.set(T.p.x, T.p.y + 1.1, T.p.z); else out.p0.copy(out.c).addScaledVector(f, 12).setY(ground(out.c.x + f.x * 12, out.c.z + f.z * 12) + 1.1);
      out.d.copy(out.p0).sub(out.c).normalize();
      const side = up.clone().cross(out.d); if (side.lengthSq() < 0.01) side.copy(left(V())); side.normalize();
      const over = out.d.clone().cross(side).normalize(), roll = o.roll ?? (Math.random() < 0.5 ? 1 : -1) * (0.8 + 0.4 * Math.random());
      out.eR.copy(side).multiplyScalar(-Math.cos(roll)).addScaledVector(over, Math.sin(roll)).normalize();
      out.half = 0.8; out.reach = 110; out.takes = 30;
    } else {
      let y = me.pos.y + 2.5;
      if (T) { const g = ground(T.p.x, T.p.z); y = (T.p.y - g < 2.4 ? g : T.p.y) + WCUT.over; }
      const h = clamp(y - me.pos.y, WCUT.over, 6);
      out.c.set(me.pos.x, me.pos.y + h, me.pos.z); left(out.eR).negate();
      if (T) out.p0.set(T.p.x, y, T.p.z); else out.p0.copy(out.c).addScaledVector(f, 9);
      // (level, where they are not far over him or under him; else it leans up or down to them, and goes through at the
      // same height over their ground)
      const flat = Math.max(3, Math.hypot(out.p0.x - out.c.x, out.p0.z - out.c.z)), pitch = clamp(Math.atan2(out.p0.y - out.c.y, flat), -0.5, 0.5);
      out.d.copy(f).multiplyScalar(Math.cos(pitch)); out.d.y = Math.sin(pitch);
      out.half = WCUT.half; out.reach = WCUT.reach; out.takes = WCUT.takes;
    }
    return out;
  }
  const planeNow = { tilted: false, c: V(), d: V(), eR: V(), p0: V(), half: 1.3, reach: 140, takes: 70 };
  function worldCut(o = {}) {
    // (as it was settled and shown, if it was; else as it would go now)
    const pl = o.plane ?? cutPlane(o, planeNow), tilted = pl.tilted, up = V(0, 1, 0);
    // (c: where it is from; d: the middle of its fan; eR: across it, the way the blade goes; n: what the sheet faces)
    const c = pl.c.clone(), d = pl.d.clone(), eR = pl.eR.clone(), p0 = pl.p0.clone(), half = pl.half, reach = pl.reach, takes = pl.takes;
    const f = tilted ? fwd(V()) : d.clone().setY(0).normalize();
    const n = eR.clone().cross(d).normalize();
    const e1 = d.clone().multiplyScalar(Math.cos(half)).addScaledVector(eR, -Math.sin(half)), e2 = d.clone().multiplyScalar(Math.sin(half)).addScaledVector(eR, Math.cos(half));
    arcC.copy(c); arcA.copy(e1); arcB.copy(e2); arcN.copy(n); arcT = 0; arcHalf = half; arcReach = reach;
    ruin?.cleave?.({ eye: c, n: n.clone(), e1: e1.clone(), e2: e2.clone(), theta: half * 2, reach, slide: d.clone().setY(0).normalize(), hang: false });
    // (the land: every rise that stood above the sheet has its top taken off; if the sheet is not too steep for that)
    if (world.digs && Math.abs(n.y) >= 0.3) { const nn = n.y < 0 ? n.clone().negate() : n.clone(); world.cap?.({ eye: c.clone(), n: nn, e1: e1.clone(), e2: e2.clone(), theta: half * 2, reach, slide: d.clone().setY(0).normalize() }); }
    // whoever the sheet goes through is cut
    for (const e of entities.list) {
      if (!entities.hostile(me, e)) continue;
      const v = tmp.copy(e.pos).sub(c), s1 = v.dot(n), s2 = s1 + e.height * n.y, far = v.length();
      const along = v.dot(d), across = v.dot(eR), ang = Math.atan2(Math.abs(across), along);
      // (cut: only whom the sheet goes through, between their feet and their head, and by more than a hand's breadth;
      // one who is over it, having jumped, or under it, or outside its fan, is not, however near)
      const lo = Math.min(s1, s2) + WCUT.slack, hi = Math.max(s1, s2) - WCUT.slack;
      if (far < reach && ang < half && lo < 0 && hi > 0) e.takes({ kind: 'blow', phenomenon: 'slash', big: true, amount: takes * (wild ? MIGHT_CUT : 1), at: c, dir: V(v.x, 0, v.z).normalize(), push: 26, lift: 9, from: me });
    }
    // (every tree in it shakes as it goes through)
    for (const tr of world.trees) { if (!tr) continue; const v = tmp.set(tr.x - c.x, 0, tr.z - c.z), far = v.length() || 1; if (far < reach && v.dot(d) / far > Math.cos(half)) { tr.shake = 1; world.treeChanged(tr); } }
    // (what was cut off, and whatever lies loose, thrown outward, all of it at once)
    ruin?.puff?.(c, 0, reach, 30, reach);
    // (and the ground is cut with it. Level: split under the middle of it from his feet as far as it reached, and scored
    // in a fan to either side. Tilted: one great scar where the sheet meets the ground, through under whoever it was for,
    // both ways. Seen within a few frames; the physics' ground laid again for it a stretch at a time after)
    scars.length = 0;
    if (tilted) {
      const rise = up.clone().addScaledVector(n, -n.y); // (up the sheet)
      const gy = ground(p0.x, p0.z), q = rise.lengthSq() > 1e-4 && rise.y > 0.05 ? p0.clone().addScaledVector(rise, -(p0.y - gy) / rise.y) : V(p0.x, gy, p0.z);
      const along = n.clone().cross(up); along.y = 0; if (along.lengthSq() < 1e-4) along.copy(d).setY(0); along.normalize();
      // (away from him first)
      if (along.dot(d) < 0) along.negate();
      scar(q.x, q.z, along, reach * 0.6, WCUT.wide * 0.85, WCUT.deep * 0.85, 1.4, true);
      scar(q.x, q.z, along.clone().negate(), Math.min(40, Math.hypot(q.x - me.pos.x, q.z - me.pos.z) + 12), WCUT.wide * 0.85, WCUT.deep * 0.85, 1.4, true);
      scars.sort((a2, b2) => Math.hypot(a2.pts[0][0] - q.x, a2.pts[0][1] - q.z) - Math.hypot(b2.pts[0][0] - q.x, b2.pts[0][1] - q.z));
    } else {
      scar(me.pos.x + f.x * 2, me.pos.z + f.z * 2, f, WCUT.reach * 0.88, WCUT.wide, WCUT.deep, 2.4, true);
      for (const a of [-1.25, -0.95, -0.68, -0.44, -0.2, 0.2, 0.44, 0.68, 0.95, 1.25]) {
        const dd = f.clone().applyAxisAngle(V(0, 1, 0), a + rnd(0.07)), k = 1 - Math.abs(a) / 1.6;
        scar(me.pos.x + dd.x * 2.5, me.pos.z + dd.z * 2.5, dd, (26 + 50 * k) * (0.8 + 0.4 * Math.random()), 0.5 + 0.5 * k, 0.75 + 0.6 * k, 1.1);
      }
      // (the longest of them first, and the nearest stretches of each before the far ones)
      scars.sort((p, q) => Math.hypot(p.pts[0][0] - me.pos.x, p.pts[0][1] - me.pos.z) - Math.hypot(q.pts[0][0] - me.pos.x, q.pts[0][1] - me.pos.z));
    }
    say('cut', { p: c.clone() });
    shake = Math.max(shake, 2.4);
    // (its instant on the picture: nothing is stopped for it. Its line: through whoever it was for, the way the blade went)
    cutT = 0; cutP0.copy(p0); cutL.copy(eR).negate(); post.on = false;
    // (where the sheet was, what it faced, and the middle of its fan: the line it leaves is on the world, page.js)
    post.C.copy(c); post.M.copy(d); post.N.copy(n); post.half = half; post.reach = reach;
  }

  // ===================================================================================== what he is after
  /** What he means to strike now: whoever he is against, nearest; for a tamed one with none, where he was sent. */
  function target() {
    const e = role === 'wild' ? (prey && prey.alive && entities.hostile(me, prey) ? prey : entities.nearest(me, 140)) : entities.list.find((other) => other.adaptation && entities.hostile(me, other) && me.pos.distanceToSquared(other.pos) < 140 ** 2) ?? entities.nearest(me, 140);
    if (e) return { p: e.pos, e, v: e === player ? walker.vel : null };
    if (order && realClock - order.at > 9) order = null;
    if (order) return { p: order.p, e: null };
    return null;
  }

  /** Untamed, he is after whoever living is nearest: and goes on being, until another has been a good deal nearer for a while. */
  function choose(dt) {
    if (role !== 'wild') return;
    const near = entities.nearest(me, 140);
    if (!prey || !prey.alive || !entities.hostile(me, prey)) { prey = near; preyOther = 0; return; }
    if (!near || near === prey) { preyOther = 0; return; }
    preyOther = Math.hypot(near.pos.x - me.pos.x, near.pos.z - me.pos.z) < 0.8 * Math.hypot(prey.pos.x - me.pos.x, prey.pos.z - me.pos.z) ? preyOther + dt : 0;
    if (preyOther > 1.5) { prey = near; preyOther = 0; }
  }
  /** What he knows of it all, now: whoever he is after, what they are doing, and what is in the air toward him. */
  function senses(dt) {
    const s = sense, T = target(), { blast, purple, atomic, cleave } = other;
    s.awake = awake(); s.any = Boolean(T?.e); s.hurt = 1 - life / LIFE; s.learned = adapt.turns; s.slash = adapt.level('slash'); s.armOff = armOff; s.busy = Boolean(act) || Boolean(air2); s.tamed = !wild;
    s.threat = null; s.threatLevel = 0; s.threatIn = 9; s.casting = s.fleeing = false;
    s.nearOwn = !wild && Math.hypot(walker.feet.x - (T?.p.x ?? me.pos.x), walker.feet.z - (T?.p.z ?? me.pos.z)) < 8;
    if (!T) return;
    s.player = T.e === player; s.general = Boolean(T.e?.adaptation);
    s.tx = T.p.x - me.pos.x; s.tz = T.p.z - me.pos.z; s.vx = T.v?.x ?? 0; s.vz = T.v?.z ?? 0;
    s.dist = Math.hypot(s.tx, s.tz); s.up = T.p.y - ground(T.p.x, T.p.z); s.face = Math.abs(wrap(Math.atan2(s.tx, s.tz) - yaw)); s.flying = s.player && walker.flying;
    s.fleeing = (s.tx * s.vx + s.tz * s.vz) / (s.dist || 1) > 1.8;
    // (whether a wall stands between: looked for now and then)
    lookFor -= dt;
    if (lookFor <= 0) { lookFor = 0.4; const far = s.dist; s.hidden = Boolean(ruin && far > 2 && far < 12 && (() => { const h = ruin.ray(tmp3.set(me.pos.x, me.pos.y + 2.6, me.pos.z), V(s.tx / far, (T.p.y + 1.2 - me.pos.y - 2.6) / far, s.tz / far).normalize(), far); return h !== null && h < far - 1; })()); }
    if (!s.player || !wild) return;
    const c = mine?.cast;
    s.casting = Boolean(c?.holding && c.charge > 0.25 || c?.pour || blast?.phase === 'gather' || purple?.phase === 'form' || atomic?.phase === 'gather' || cleave?.phase === 'draw');
    if (!mine) return;
    // (the bolt that would come soonest to him, if it goes on as it goes)
    const lvF = adapt.level('fire');
    for (const b of mine.bolts) {
      const rx = me.pos.x - b.p.x, ry = me.pos.y + 3 - b.p.y, rz = me.pos.z - b.p.z, vv = b.v.lengthSq(), at = (rx * b.v.x + ry * b.v.y + rz * b.v.z) / (vv || 1);
      if (at <= 0 || at >= s.threatIn || b.life > 3) continue;
      if (Math.hypot(rx - b.v.x * at, rz - b.v.z * at) > 2.2 || Math.abs(ry - b.v.y * at) > 4) continue;
      // (from his skin, not from the middle of him)
      s.threat = b; s.threatIn = Math.max(0, at - 1.4 / Math.sqrt(vv)); s.threatLevel = lvF;
    }
    const lvW = adapt.level('wind');
    for (const b of mine.gusts) {
      const rx = me.pos.x - b.x, rz = me.pos.z - b.z, along = rx * b.dx + rz * b.dz;
      if (along <= 0 || along / b.speed >= s.threatIn || Math.abs(rx * b.dz - rz * b.dx) > b.wide) continue;
      s.threat = b; s.threatIn = along / b.speed; s.threatLevel = lvW;
    }
  }

  // What he sees of the spells: each read off as it goes; what he has learned of each changes what he does about it.
  function watchSpells(dt) {
    const { blast, hole, twister, purple, atomic, cleave, time } = other;
    // an explosion going off: a blast, and fire
    if (blast && blast.phase === 'boom' && watch.boomWas !== 'boom') {
      const d = reachOf(me, blast.centre);
      if (d < 18) { const k = 1 - Math.max(0, d) / 18; takes({ kind: 'blast', amount: 560 * k, dir: tmp3.set(me.pos.x - blast.centre.x, 0, me.pos.z - blast.centre.z).normalize(), push: 20 * k }); takes({ kind: 'fire', amount: 120 * k }); status.burning = 40 * k; }
    }
    watch.boomWas = blast?.phase ?? 'idle';
    // a singularity: it draws him in and grinds him while it is open; its going off throws him
    if (hole && hole.phase === 'open') {
      // (it stands high over the place it was opened on: it has him from the ground under it)
      const d = reachOf(me, hole.centre), reach2 = Math.max(hole.reach + 4, 26);
      if (d < reach2) {
        const k = 1 - Math.max(0, d) / reach2, r = adapt.resist('gravity');
        takes({ kind: 'gravity', amount: 55 * k * dt });
        // (and he is drawn out toward it, a thread of him going in: the less the more he knows of it)
        drawTo(hole.centre, Math.min(1, k * 1.5) * r, hole.radius * 2.3 + 1.2, 'gravity');
        tmp3.set(hole.centre.x - me.pos.x, 0, hole.centre.z - me.pos.z).normalize();
        vel.addScaledVector(tmp3, 30 * k * r * dt);
      }
    }
    if (hole && hole.phase === 'burst' && watch.holeWas !== 'burst') { const d = reachOf(me, hole.centre); if (d < 22) takes({ kind: 'gravity', amount: 300 * (1 - Math.max(0, d) / 22), dir: tmp3.set(me.pos.x - hole.centre.x, 0, me.pos.z - hole.centre.z).normalize(), push: 18 }); }
    watch.holeWas = hole?.phase ?? 'idle';
    // a whirlwind: it tears at him and drives him round
    if (twister && twister.down) {
      const d = Math.hypot(twister.base.x - me.pos.x, twister.base.z - me.pos.z);
      if (d < 11) {
        const k = 1 - d / 11, r = adapt.resist('wind');
        takes({ kind: 'wind', amount: 50 * k * dt });
        // (and wrung by it, as a cloth is)
        wringWant = 0.55 * Math.min(1, k * 1.6) * r;
        if (twister.fire > 0.3) takes({ kind: 'fire', amount: 40 * k * dt });
        tmp3.set(-(twister.base.z - me.pos.z), 0, twister.base.x - me.pos.x).normalize();
        vel.addScaledVector(tmp3, 22 * k * r * dt);
        watch.twistT += dt * k;
        if (r > 0.3 && watch.twistT > 1.6 && !air2) { watch.twistT = 0; leapTo(tmp3.copy(me.pos).add(V(rnd(9), 0, rnd(9))), 1.1, 'thrown'); }
      }
    }
    // the Void Lance: what it passes through is not there; he is, less of him
    const lanceWasFlying = watch.purpleWas === 'fly';
    if (purple && (purple.phase === 'fly' || (lanceWasFlying && purple.phase === 'fade'))) {
      const c = purple.centre;
      if (lanceWasFlying) watch.purpleV.copy(c).sub(watch.purpleP).divideScalar(Math.max(dt, 1e-3));
      else { watch.purpleHit = false; watch.purpleSeen = false; watch.purpleV.set(0, 0, 0); }
      if (!watch.purpleHit) {
        const distance = lanceWasFlying ? segReachOf(me, watch.purpleP, c) : reachOf(me, c);
        if (distance < purple.radius + 0.4) {
          watch.purpleHit = true;
          const lvVoid = adapt.level('void');
          takes({ kind: 'void', amount: 1000, dir: watch.purpleV.clone().setY(0).normalize(), push: 10 });
          void lvVoid; if (me.alive) holed(c.clone(), watch.purpleV.lengthSq() > 1e-4 ? watch.purpleV : (purple.way ?? fwd(V())), purple.radius * 2);
        }
      }
      watch.purpleP.copy(c);
    }
    watch.purpleWas = purple?.phase ?? 'idle';
    // Nova Within: the dome reaches him as it widens
    if (atomic && atomic.phase === 'boom') {
      if (watch.atomicWas !== 'boom') watch.atomicHit = false;
      const d = Math.hypot(me.pos.x - atomic.centre.x, me.pos.z - atomic.centre.z);
      if (!watch.atomicHit && atomic.shockR > d && d < (atomic.range > 0.5 ? 95 : 46) + 4) { watch.atomicHit = true; takes({ kind: 'nova', amount: atomic.range > 0.5 ? 2900 : 1650, dir: tmp3.set(me.pos.x - atomic.centre.x, 0, me.pos.z - atomic.centre.z).normalize(), push: 26 }); burn = Math.min(1, burn + 0.6); }
    }
    watch.atomicWas = atomic?.phase ?? 'idle';
    // the Cleave: the sheet it cut along, if it passed through him
    const cut = cleave?.lastCut;
    if (cut && cut.id !== watch.cutSeen) {
      watch.cutSeen = cut.id;
      const n = cut.n, top = tmp3.copy(me.pos).setY(me.pos.y + me.height), sa = n.dot(tmp.copy(me.pos).sub(cut.eye)), sb = n.dot(tmp.copy(top).sub(cut.eye));
      const mid = tmp2.copy(me.pos).setY(me.pos.y + me.height * 0.5).sub(cut.eye), along = mid.length(), ang = Math.atan2(mid.dot(cut.e2), mid.dot(cut.e1));
      if (sa * sb < 0 && along < cut.reach && ang > -0.12 && ang < cut.theta + 0.12) takes({ kind: 'slash', amount: 480 });
    }
    // time stopped: he is shown it the whole while it holds him
    if (time && time.phase !== 'idle') takes({ kind: 'time', amount: 32 * dt });
    // fire under his feet, if he has not learned to put it out
    if (fire && adapt.level('fire') < 2 && fire.near(me.pos.x, me.pos.z, 1.6) > 0) takes({ kind: 'fire', amount: 24 * dt });
    if (fire && adapt.level('fire') >= 2) fire.quench(me.pos.x, me.pos.z, 2.2);
    if (status.burning > 0) takes({ kind: 'fire', amount: status.burning * dt * 0.5 });
  }

  // What he does about what he sees coming, once he knows it.
  function react() {
    const { blast, hole, twister, purple } = other;
    // the Void Lance on its way to him: first he gets out of its way; then he cuts it in two
    if (purple && purple.phase === 'fly' && !watch.purpleSeen && watch.purpleV.lengthSq() > 4) {
      const lv = adapt.level('void'), rel = tmp.copy(me.pos).setY(me.pos.y + 2.5).sub(watch.purpleP), v = watch.purpleV, sp = v.length(), tHit = rel.dot(v) / (sp * sp);
      if (lv > 0 && tHit > 0 && tHit < 1.2) {
        const miss = rel.clone().addScaledVector(v, -tHit).length();
        if (miss < purple.radius + 2.5) {
          watch.purpleSeen = true;
          if (lv >= 3 && tHit < 0.6) { begin('parry', { on: () => { if (purple.phase === 'fly' && watch.purpleP.distanceTo(blade1) < purple.radius + 3) { purple.clear(); impact(watch.purpleP, 1); say('parried', { p: watch.purpleP.clone() }); burstAt(V(watch.purpleP.x, ground(watch.purpleP.x, watch.purpleP.z), watch.purpleP.z), 0.6); } } }); faceTo(watch.purpleP); return true; }
          const side = Math.sign(left(V()).dot(v.clone().normalize().cross(V(0, 1, 0)))) || 1;
          begin('dodge', { side: -side });
          return true;
        }
      }
    }
    // a singularity, once he has learned it: he cuts it shut; a whirlwind, once he has learned it all, likewise
    if (hole && hole.phase === 'open' && adapt.level('gravity') >= 3 && reachOf(me, hole.centre) < 7 && coolOf.parry <= 0) { coolOf.parry = 2; faceTo(hole.centre); begin('parry', { on: () => { if (hole.phase === 'open') { hole.release(); say('parried', { p: hole.centre.clone() }); } } }); return true; }
    if (twister && twister.down && adapt.level('wind') >= 4 && Math.hypot(twister.base.x - me.pos.x, twister.base.z - me.pos.z) < 7 && coolOf.parry <= 0) { coolOf.parry = 2; faceTo(twister.base); begin('parry', { on: () => { if (twister.down) { twister.release(); say('parried', { p: twister.base.clone() }); } } }); return true; }
    // an explosion being gathered where he stands: once he knows it, he is not there when it goes
    if (blast && blast.phase === 'gather' && adapt.level('blast') >= 1 && Math.hypot(blast.centre.x - me.pos.x, blast.centre.z - me.pos.z) < 18) {
      avoid.set(me.pos.x - blast.centre.x, 0, me.pos.z - blast.centre.z).normalize();
      if (blast.charge > 0.5 && coolOf.leap <= 0 && !air2) { coolOf.leap = 2; leapTo(tmp3.copy(me.pos).addScaledVector(avoid, 22), 0.9); return true; }
    } else avoid.set(0, 0, 0);
    return false;
  }
  const avoid = V();
  function faceTo(p) { yaw = Math.atan2(p.x - me.pos.x, p.z - me.pos.z); }

  /** What to do next: he is still for most of it. */
  function think(dt) {
    // (held, or just let go: nothing is his to decide)
    if (seizedBy || freedT > 0) return;
    // (walking through the Shrine: he does nothing else)
    if (march.on) return;
    // (another in his hand: he has no mind for anything else, the little while it lasts)
    if (clutched) { if (act?.kind !== 'clutch' || !clutched.alive || act.t > 5) { clutched = null; if (act?.kind === 'clutch') act = null; } return; }
    if (stillMind && !act) return;
    // (what he has learned all of, he walks through, and strikes it aside as he goes)
    if (sense.threat && sense.threatLevel >= 4 && sense.threatIn < 0.18 && sense.threat.p) aside(sense.threat);
    const T = target();
    if (act) {
      // (gone out of its reach before he has committed himself: he lets his arm down)
      // (a blow of a string is not given up for their being out of reach: he comes on after them into it)
      if (T && !air2 && !act.second && !slide.on && mind.aborts(act.kind, act.t / act.dur, sense.dist)) { dropSlab(); letGo(); act = null; mind.plantFor(0.45); }
      mind.update(dt, sense);
      return;
    }
    if (T && wild && react()) return;
    const o = mind.update(dt, sense);
    if (!T) return;
    if (T.e === null) {
      // (tamed, sent somewhere: he goes, and strikes there)
      const dist = sense.dist, dx = sense.tx, dz = sense.tz;
      if (dist > LEAPS && coolOf.leap <= 0) { coolOf.leap = 3; leapTo(V(T.p.x - dx / dist * 3, 0, T.p.z - dz / dist * 3), clamp(dist / 20, 0.7, 1.3)); return; }
      if (dist > NEAR + BURST.least && coolOf.burst <= 0 && sense.face < 0.6) { begin('burst'); return; }
      if (dist < 6 && sense.face < 0.5) { begin(Math.random() < 0.5 ? 'chop' : 'stomp'); order = null; }
      return;
    }
    if (sense.general && mind.ready && duel(T)) return;
    if (o) obey(o, T);
  }
  /** How far a burst would carry him, and which way (`burstWay`): to where they will be in so long, as near as he comes; not up a bank nor over the edge of anything. */
  const burstWay = V();
  function burstTo(T2) {
    const T = target();
    if (T) burstWay.set(T.p.x + (T.v?.x ?? 0) * T2 - me.pos.x, 0, T.p.z + (T.v?.z ?? 0) * T2 - me.pos.z); else fwd(burstWay).multiplyScalar(8);
    const d2 = burstWay.length() || 1, far = clamp(d2 - NEAR, 0, BURST.far);
    burstWay.divideScalar(d2);
    for (let s = 1; s <= far; s++) {
      const x = me.pos.x + burstWay.x * s, z = me.pos.z + burstWay.z * s;
      if (Math.abs(ground(x, z) - ground(x - burstWay.x, z - burstWay.z)) > 2.6 || Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 2) return s - 1;
    }
    return far;
  }
  function obey(o, T) {
    // (nowhere to go that way: over it, or on as he was)
    if (o.move === 'burst' && burstTo(BURST.coil + BURST.takes) < 2) {
      if (coolOf.leap > 0 || sense.nearOwn) return;
      o.move = 'leap';
    }
    if (o.move === 'skyrush') { begin('aerial', { hunt: true }); return; }
    if (o.move === 'blink' || o.move === 'flip') { begin(o.move); return; }
    if (o.move === 'leap') {
      const { dist, tx, tz, up } = sense, T2 = clamp(dist / 22, 0.75, 1.5), lead = Math.min(0.42 + T2, 12 / (Math.hypot(sense.vx, sense.vz) || 1));
      if (up > 3.5) leapTo(V(T.p.x, T.p.y, T.p.z), 0.75 + up * 0.03);
      else leapTo(V(T.p.x + sense.vx * lead - tx / dist * 2.6, T.p.y, T.p.z + sense.vz * lead - tz / dist * 2.6), T2);
    } else if (o.move === 'dodge') begin('dodge', { side: o.side });
    else begin(o.move, { second: o.second, t: o.drawn, was: o.drawn });
  }
  /** What he does about another of him: he reads what it is about to do, and strikes it as it has learned least. */
  function duel(T) {
    const { dist, face } = sense;
    if (dist >= 8 || face >= 0.65) return false;
    const read = T.e.windingUp;
    if (read && adapt.level(read) >= 1 && coolOf.dodge <= 0) { coolOf.dodge = 4.5; begin('dodge', { side: Math.random() < 0.5 ? -1 : 1 }); return true; }
    if (last === 'stomp' && dist < 5 && coolOf.leap <= 0) {
      const side = role === 'ally' ? 1 : -1;
      leapTo(V(T.p.x + Math.cos(yaw) * side * 4, T.p.y, T.p.z - Math.sin(yaw) * side * 4), 0.65);
      return true;
    }
    const guard = T.e.adaptation;
    if (adapt.level('slash') >= 4 && coolOf.cut <= 0) { coolOf.cut = 20; begin('worldcut'); return true; }
    if (dist < 4.8 && guard.level('impact') > guard.level('slash') && last !== 'chop') { begin('chop'); return true; }
    if (dist < 5.5 && guard.level('slash') > guard.level('impact') && last !== 'stomp') { begin('stomp'); return true; }
    return false;
  }

  // ===================================================================================== how he goes
  function move(dt) {
    // (held: he is where whoever has him puts him; let go: thrown, a moment after, as he was sent)
    if (seizedBy) { vel.set(0, 0, 0); rootY = me.pos.y; seizedFor += dt; if (!seizedBy.alive || seizedFor > 2 + 8 * adapt.resist(seizedAs) || (heldFor > 0 && seizedFor > heldFor)) me.prey.release(seizedBy); return; }
    if (freedT > 0) { freedT -= dt; rootY = me.pos.y; if (freedT <= 0) thrownOff(); return; }
    if (clutched && act?.kind === 'clutch') { vel.x *= Math.exp(-dt * 12); vel.z *= Math.exp(-dt * 12); }
    steerT -= dt;
    // (in the air of his own accord: where he is, is what he is doing there)
    if (aloft) { vel.set(0, 0, 0); return; }
    // (another as solid as he is: they do not stand in one another)
    for (const o of entities.list) {
      if (o === me || !o.solid || !o.alive) continue;
      const dx = me.pos.x - o.pos.x, dz = me.pos.z - o.pos.z, d = Math.hypot(dx, dz), min = me.radius + o.radius;
      if (d < min && d > 1e-3) { me.pos.x += (dx / d) * (min - d) * 0.5; me.pos.z += (dz / d) * (min - d) * 0.5; }
    }
    const T = target();
    let wantSp = 0;
    want.set(0, 0, 0);
    const busy = Boolean(act);
    if (T && !busy && phase !== 'fall' && phase !== 'depart') {
      const dx = T.p.x - me.pos.x, dz = T.p.z - me.pos.z, dist = Math.hypot(dx, dz);
      const reach2 = T.e ? 3.6 : 4.5;
      if (phase === 'ally' && !order && !T.e) wantSp = 0;
      else if (dist > reach2) {
        // (he walks; he never runs. What he is not let walk by, his mind says: he reads them, is planted, is mended)
        steer(T.p, want);
        if (avoid.lengthSq() > 0.5) want.add(avoid.clone().multiplyScalar(1.4)).normalize();
        // (without let-up, he comes on faster than he walks)
        wantSp = march.on ? MARCH.speed : mind.walks || !T.e ? WALK * status.pace * (mind.relentless ? 1.85 : 1) : 0;
      }
      // he faces what he is after (or the way he goes, when it is not in front of him)
      const goal = Math.atan2(dx, dz), facing = want.lengthSq() > 0.01 && Math.abs(wrap(Math.atan2(want.x, want.z) - goal)) > 0.6 ? Math.atan2(want.x, want.z) : goal;
      yaw += wrap((wantSp > 0 ? facing : goal) - yaw) * Math.min(1, dt * (mind.mending ? 0.8 : mind.relentless ? 4.2 : 2.4));
    } else if (act && T) {
      // (until the moment he commits to it, he turns after whoever he is striking at)
      if (!act.ward && (act.t / act.dur) < (ACTS[act.kind]?.track ?? 0)) yaw += wrap(Math.atan2(T.p.x - me.pos.x, T.p.z - me.pos.z) - yaw) * Math.min(1, dt * 4.5);
      // (and as he draws back for a first blow he comes on at his walk, and does not stand to strike: FLOW)
      if (FLOW.stride && STRIKES.has(act.kind) && act.kind !== 'lunge' && !act.second && !act.carry && !slide.on && !air2 && !stillChain && phase !== 'fall' && phase !== 'depart' && act.t < (MOVES[act.kind]?.at ?? 0) - 0.04
        && Math.hypot(T.p.x - me.pos.x, T.p.z - me.pos.z) > FLOW.strideTo && !mind.mending) {
        steer(T.p, want);
        wantSp = (march.on ? MARCH.speed : WALK * status.pace * (mind.relentless ? 1.85 : 1));
      }
    }
    // (their protector keeps his place before them as their look turns: glided there, quickly, his feet set as in a
    // burst's slide; it is where they aim that he stands, and that is not walked after)
    const wards = wardFor > 0 && phase === 'ally' && act?.kind === 'guard' && act.ward && !slide.on && !rush.on && !seizedBy && !sundered.on;
    if (wards) {
      const f = walker.feet, rx = me.pos.x - f.x, rz = me.pos.z - f.z, r0 = Math.hypot(rx, rz) || 1, a0 = Math.atan2(rx, rz);
      const rP = Math.hypot(wardP.x - f.x, wardP.z - f.z), aP = Math.atan2(wardP.x - f.x, wardP.z - f.z);
      const a1 = a0 + clamp(wrap(aP - a0), -WARD.turn * dt, WARD.turn * dt), r1 = r0 + clamp(rP - r0, -WARD.glide * dt, WARD.glide * dt);
      wardTo.set(f.x + Math.sin(a1) * r1, 0, f.z + Math.cos(a1) * r1);
      wantSp = 0;
    }
    // tamed, with nothing to do: at their side, a little behind, facing the way they face
    if (phase === 'ally' && !order && wardFor <= 0 && !entities.nearest(me, 140)) {
      const side = tmp3.set(walker.feet.x - Math.sin(walker.yaw) * 4.5 + Math.cos(walker.yaw) * 4.2, 0, walker.feet.z - Math.cos(walker.yaw) * 4.5 - Math.sin(walker.yaw) * 4.2);
      const d = Math.hypot(side.x - me.pos.x, side.z - me.pos.z);
      if (d > 22 && coolOf.leap <= 0 && !act) { leapTo(V(side.x, 0, side.z), clamp(d / 22, 0.7, 1.3)); coolOf.leap = 2.5; }
      else if (d > 1.5) { steer(side, want); wantSp = clamp(d * 0.9, 0, d < 4 ? WALK : 4.6); }
      const face = d > 3 ? Math.atan2(side.x - me.pos.x, side.z - me.pos.z) : walker.yaw;
      if (!act) yaw += wrap(face - yaw) * Math.min(1, dt * 3);
    }
    // heavy: he gathers speed slowly and loses it slowly; drawn on by his feet, not slid
    // (without let-up he is quicker off the mark too)
    const k = 1 - Math.exp(-dt * (wantSp > Math.hypot(vel.x, vel.z) ? (mind.relentless ? 5.5 : 2.6) : 4));
    vel.x += (want.x * wantSp - vel.x) * k; vel.z += (want.z * wantSp - vel.z) * k;
    if (wards && dt > 1e-4) { vel.x = (wardTo.x - me.pos.x) / dt; vel.z = (wardTo.z - me.pos.z) / dt; }
    // (and the speed he was taken round them at is not his to keep once he is not: rocked or cut in the middle of it, he skated on)
    else if (wardsWas && !wards) vel.set(0, 0, 0);
    wardsWas = wards;
    if (air2) {
      // over the ground in a leap: the arc of it, from where he left to where he lands
      if (air2.wait > 0) { air2.wait -= dt; vel.multiplyScalar(Math.exp(-dt * 8)); }
      else {
        const was2 = air2.t;
        air2.t += dt;
        const u = Math.min(1, air2.t / air2.T);
        me.pos.x = lerp(air2.from.x, air2.to.x, u); me.pos.z = lerp(air2.from.z, air2.to.z, u);
        rootY = lerp(air2.from.y, air2.to.y, u) + (air2.top - Math.max(air2.from.y, air2.to.y)) * 4 * u * (1 - u);
        if (was2 === 0) { say('jump', { p: me.pos }); burstAt(V(me.pos.x, ground(me.pos.x, me.pos.z), me.pos.z), 0.25); }
        if (u >= 1) land();
        vel.set(0, 0, 0);
        return;
      }
    }
    if (slide.on) {
      // (a burst: the most of it at once)
      slide.t = Math.min(1, slide.t + dt / (slide.takes ?? BURST.takes));
      const u = 1 - (1 - slide.t) ** 2.4, x = lerp(slide.from.x, slide.to.x, u), z = lerp(slide.from.z, slide.to.z, u);
      vel.set((x - me.pos.x) / Math.max(dt, 1e-4), 0, (z - me.pos.z) / Math.max(dt, 1e-4));
      if (Math.random() < 40 * dt) fx.spawn({ kind: 2, x: me.pos.x + rnd(0.6), y: me.pos.y + 0.3, z: me.pos.z + rnd(0.6), vy: 0.6, life: 1, size: [0.7, 2.2], colour: [0.5, 0.44, 0.36], alpha: 0.26, drag: 1.6 });
    }
    me.pos.x += vel.x * dt; me.pos.z += vel.z * dt;
    if (slide.on) {
      smash(dt);
      if (slide.t >= 1) {
        slide.on = false; vel.set(0, 0, 0);
        const p = V(me.pos.x, ground(me.pos.x, me.pos.z), me.pos.z);
        // (a step taken in the middle of a string does not plant him)
        if (slide.light) slide.light = false;
        else { say('plant', { p }); settle = 1; shake = Math.max(shake, 0.5 * Math.max(0.2, 1 - camera.position.distanceTo(p) / 45)); U.uPush.value[0].set(p.x, p.z, 7, 2); pushT = 0; }
      } else vel.clampLength(0, 12);
      return;
    }
    // (never off the meadow)
    const hx = me.pos.x - world.home[0], hz = me.pos.z - world.home[1], hd = Math.hypot(hx, hz);
    if (hd > world.edge - 1.5) { me.pos.x = world.home[0] + (hx / hd) * (world.edge - 1.5); me.pos.z = world.home[1] + (hz / hd) * (world.edge - 1.5); }
    smash(dt);
  }
  function land() {
    const p = V(air2.to.x, ground(air2.to.x, air2.to.z), air2.to.z), thrown2 = act?.kind === 'thrown', flip2 = act?.kind === 'flip';
    me.pos.copy(p); rootY = p.y;
    air2 = null;
    if (act) act.landed = act.t;
    touchDown(p, thrown2 ? 0.4 : flip2 ? 0.3 : 1, !thrown2 && !flip2);
  }
  /** He comes down on a place: his feet under him, the ground broken, whoever is there struck, everything about it shaken. */
  function touchDown(p, big, strikes) {
    const wet = world.ground(p.x, p.z) < world.water;
    for (const f of feet) { f.at.copy(me.pos).addScaledVector(left(V()), f.k * 0.15 * S); f.at.y = ground(f.at.x, f.at.z); f.t = 1; f.pitch = 0; }
    ruinAt(p, 11 * big, 2.6 * big, 4.2 * big);
    if (strikes) { strike('blow', p, 2.8 * big, 30 * big, 24, 9); strike('shock', p, 13 * big, 14 * big, 20, 9); }
    burstAt(p, big, wet);
    say('land', { p, big });
    impact(p, big);
  }

  // ===================================================================================== how he stands, a frame at a time
  const P = { at: V(), yaw: 0, hips: [0, 0, 0], hipTurn: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], upper: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: null, armR: null, legL: null, legR: null };
  let breath = 0, lookYaw = 0, lookPitch = 0, loom = 0;
  /** His feet: each planted until his hips have gone far enough past it, then lifted and set down ahead. */
  function stepFeet(dt, run) {
    const L = left(V()), F = fwd(V()), sp = Math.hypot(vel.x, vel.z), dur = sp > 0.5 ? lerp(0.95, 0.5, smooth(sp, WALK, 6)) : 0.6;
    for (const f of feet) {
      const home = V(me.pos.x + L.x * f.k * 0.16 * S + vel.x * dur * 0.55, 0, me.pos.z + L.z * f.k * 0.16 * S + vel.z * dur * 0.55);
      home.y = ground(home.x, home.z);
      const other = feet.find((o) => o !== f);
      if (f.t >= 1) {
        const far = Math.hypot(f.at.x - home.x, f.at.z - home.z);
        if (far > 0.45 + 0.07 * sp && (other.t >= 1 || far > 2.6)) { f.from.copy(f.at); f.to.copy(home); f.t = 0; f.dur = dur; }
      } else {
        f.to.lerp(home, Math.min(1, dt * 6));
        f.t = Math.min(1, f.t + dt / f.dur);
        const u = ease(f.t);
        f.at.lerpVectors(f.from, f.to, u);
        f.at.y = lerp(f.from.y, f.to.y, u) + Math.sin(Math.PI * f.t) * (0.28 + 0.08 * sp) * (run ? 1.3 : 1);
        // (off his toes, and down on his heel)
        f.pitch = sp > 0.5 ? (f.t < 0.45 ? 30 * Math.sin(Math.PI * f.t / 0.45) : -20 * Math.sin(Math.PI * (f.t - 0.45) / 0.55)) : 0;
        if (f.t >= 1) { f.pitch = 0; footfall(f, sp); }
      }
    }
    gait += dt * sp / Math.max(0.5, 1.1 * S * 0.4);
    void F;
  }
  function footfall(f, sp) {
    f.at.y = ground(f.at.x, f.at.z);
    settle = Math.max(settle, 0.4 + 0.15 * sp);
    const near = Math.max(0, 1 - camera.position.distanceTo(f.at) / 45), wet = world.ground(f.at.x, f.at.z) < world.water;
    shake = Math.max(shake, (0.12 + 0.03 * sp) * near);
    say('step', { p: f.at.clone(), w: 0.6 + 0.06 * sp, wet });
    for (let i = 0; i < 6 + sp; i++) { const a = Math.random() * TAU; fx.spawn({ kind: 2, x: f.at.x + Math.cos(a) * 0.6, y: f.at.y + 0.2, z: f.at.z + Math.sin(a) * 0.6, vx: Math.cos(a) * (1.5 + 0.3 * sp), vy: 0.4 + 0.5 * Math.random(), vz: Math.sin(a) * (1.5 + 0.3 * sp), life: 1.3, size: [0.5, 1.8], colour: wet ? [0.85, 0.9, 1] : [0.6, 0.53, 0.43], alpha: 0.28, drag: 1.8 }); }
    U.uPush.value[0].set(f.at.x, f.at.z, 3 + 0.3 * sp, 1.6); pushT = 0;
  }
  function stand(dt, mode) {
    breath += dt;
    const b = Math.sin(breath * 1.6), sp = Math.hypot(vel.x, vel.z), run = smooth(sp, 3, 7);
    const fight = mode === 'fight' ? 1 : mode === 'ally' ? 0.55 : 0;
    // his stance: hunched, heavy, his chin down under the wheel; his arms hang, and the blade with them. He breathes, and
    // there is nothing else of him that moves but his head, after whoever he is looking at. (Walking, his weight goes down
    // on each foot as it lands, and his arms a little with it.)
    settle = Math.max(0, settle - dt * 2.6);
    const down = Math.sin(Math.min(1, settle) * Math.PI) * 0.045, go = Math.min(1, sp / WALK);
    // (walking, his shoulders turn against his hips and his weight goes from foot to foot. And the nearer whoever he is
    // after, the lower he comes over his knees, his blade drawn back and out behind him, his free hand out before him: `loom`)
    const sway = Math.sin(gait * Math.PI) * go, T0 = fight ? target() : null;
    loom += ((T0?.e ? 1 - smooth(Math.hypot(T0.p.x - me.pos.x, T0.p.z - me.pos.z), 5, 15) : 0) * fight - loom) * Math.min(1, dt * 2.2);
    P.hips = [0.018 * sway, -0.04 - 0.055 * fight - 0.03 * run - down + 0.005 * b - 0.05 * loom, 0];
    P.hipTurn = [4 * run, 5 * sway, 0];
    P.spine = [6 + 6 * fight + 6 * run + 40 * down + 7 * loom, -3 * sway, 1.5 * sway]; P.chest = [5 + 1.5 * b + 3 * loom, -6 * sway - 9 * loom, 0]; P.upper = [7 + 5 * fight + 3 * run, -4 * sway, 0];
    P.neck = [16 - 2 * fight - 6 * run - 4 * loom, 5 * loom, 0]; P.head = [-12 - 5 * fight - 4 * run - 5 * loom, 4 * loom, 0];
    const sw = sway * 0.11;
    P.armL = { at: [0.45 + 0.05 * loom, 0.85 + 0.004 * b + 0.07 * loom, lerp(0.1, 0.14, fight) - sw + 0.18 * loom], bend: [0.5, -0.2, -1] };
    P.armR = { at: [-0.45 - 0.1 * loom, 0.88 + 0.004 * b - 0.04 * loom, lerp(0.12, 0.16, fight) + sw - 0.3 * loom], bend: [-0.5, -0.2, -1] };
    P.kick = 0; P.wide = 0; P.flip = 0; P.twist = 0;
        P.liftR = 0; P.tuck = 0; P.kneel = 0; P.kneelAt = null;
    // his head turns after what he is looking at
    const T = target();
    const lookAt = mode === 'still' ? null : T ? T.p : null;
    if (lookAt) {
      const ly = wrap(Math.atan2(lookAt.x - me.pos.x, lookAt.z - me.pos.z) - yaw), lp = Math.atan2(lookAt.y + 1.2 - (me.pos.y + 5), Math.hypot(lookAt.x - me.pos.x, lookAt.z - me.pos.z));
      lookYaw += (clamp(ly, -1.1, 1.1) - lookYaw) * Math.min(1, dt * 5); lookPitch += (clamp(-lp, -0.6, 0.7) - lookPitch) * Math.min(1, dt * 4);
    } else { lookYaw *= Math.exp(-dt * 2); lookPitch *= Math.exp(-dt * 2); }
    P.neck[1] += lookYaw * 26; P.head[1] += lookYaw * 24; P.upper[1] += lookYaw * 10; P.chest[1] += lookYaw * 6;
    P.neck[0] += lookPitch * 20; P.head[0] += lookPitch * 18;
  }
  // (How he is drawn is brought toward how he is posed, not put to it: his arms quickest, his back after them, his head
  // last. So nothing of him jumps from one thing he does to the next, and what is heavy of him follows what leads.)
  const SOFT = { on: false, v: {} }, RATES = { hips: 20, hipTurn: 18, spine: 16, chest: 17, upper: 18, neck: 13, head: 12 };
  function soften(dt) {
    const v = SOFT.v, first = !SOFT.on, quick = act?.tempo ?? 1; SOFT.on = true;
    const to = (key, src, rate) => {
      const cur = v[key] ??= [0, 0, 0], k = first ? 1 : 1 - Math.exp(-dt * rate * quick);
      for (let i = 0; i < 3; i++) cur[i] += ((src[i] ?? 0) - cur[i]) * k;
      return [cur[0], cur[1], cur[2]];
    };
    for (const key in RATES) P[key] = to(key, P[key], RATES[key]);
    for (const s2 of ['armL', 'armR']) { const a = P[s2]; if (a) P[s2] = { ...a, at: to(s2 + 'a', a.at, 30), bend: to(s2 + 'b', a.bend ?? [0, -0.2, -1], 22) }; }
  }
  function pose(dt, mode = 'fight') {
    if (!body) return;
    stand(dt, mode);
    if (act) {
      // (as he stands, kept: what he does is then made wider about that, and each time a little its own)
      const k = act.amp ?? 1, was = k !== 1 ? { hips: [...P.hips], hipTurn: [...P.hipTurn], spine: [...P.spine], chest: [...P.chest], upper: [...P.upper], neck: [...P.neck], armL: [...P.armL.at], armR: [...P.armR.at] } : null;
      actPose(P, act.t / act.dur);
      if (was) {
        for (const key of ['hips', 'hipTurn', 'spine', 'chest', 'upper', 'neck']) { const kk = key === 'hips' ? 1 + (k - 1) * 0.6 : k; for (let i = 0; i < 3; i++) P[key][i] = was[key][i] + (P[key][i] - was[key][i]) * kk; }
        for (const sd of ['armL', 'armR']) { const a = P[sd].at, b0 = was[sd]; P[sd] = { ...P[sd], at: [b0[0] + (a[0] - b0[0]) * k, b0[1] + (a[1] - b0[1]) * k, b0[2] + (a[2] - b0[2]) * k] }; }
        const w = Math.sin(Math.PI * clamp(act.t / act.dur, 0, 1)), v = act.vary ?? [0, 0, 0], g = (k - 1) * 3;
        P.armR.at[0] += v[0] * 0.14 * w * g; P.armR.at[1] += v[1] * 0.12 * w * g; P.chest[1] += v[2] * 7 * w * g; P.spine[2] += v[0] * 4 * w * g; P.head[2] += v[1] * 5 * w * g; P.hips[0] += v[2] * 0.03 * w * g;
      }
    }
    // (a bolt struck aside as he walks: his blade up across him, and back)
    swat += dt;
    if (swat < 0.45 && (!act || act.kind === 'guard')) {
      const k = Math.sin(Math.PI * Math.min(1, swat / 0.45)), s2 = smooth(swat, 0.02, 0.2);
      P.armR = { at: [lerp(P.armR.at[0], lerp(0.3, -0.62, s2), k), lerp(P.armR.at[1], lerp(1.15, 1.45, s2), k), lerp(P.armR.at[2], 0.62, k)], bend: [-0.5, -0.9, 0] };
      P.chest[1] += 20 * k * (0.5 - s2);
    }
    if (mode === 'kneel' || P.kneel > 0) kneelPose(P, mode === 'kneel' ? 1 : P.kneel);
    // (a blow begun in a dash: all of him thrown forward under it, the less as he arrives)
    if (slide.on && !slide.light && act?.carry) { const g = 1 - slide.t; P.spine[0] += 16 * g; P.hips[1] -= 0.14 * g; P.neck[0] -= 10 * g; }
    const L = left(V()), F = fwd(V());
    if (slide.on) {
      // (one great stride of it: his left foot thrown out before him, his right driven from behind)
      const reach2 = 0.42 * S * Math.sin(Math.PI * Math.min(1, slide.t * 1.1));
      for (const f of feet) { f.at.copy(me.pos).addScaledVector(L, f.k * 0.15 * S).addScaledVector(F, f.k * reach2); f.at.y = ground(f.at.x, f.at.z) + (f.k > 0 ? 0.25 : 0) * (1 - slide.t); f.t = 1; f.pitch = f.k > 0 ? -14 : 30; if (slide.t >= 0.98) f.pitch = 0; }
    } else if (P.wide > 0.02) {
      // (his feet set wide under him, his left before, his right behind and out)
      for (const f of feet) { tmp.copy(me.pos).addScaledVector(L, f.k * (0.16 + 0.13 * P.wide) * S).addScaledVector(F, f.k * 0.16 * P.wide * S); tmp.y = ground(tmp.x, tmp.z); f.at.lerp(tmp, Math.min(1, dt * 9)); f.at.y = tmp.y; f.t = 1; f.pitch = 0; }
    } else if (act?.kind === 'whirl' && act.t / act.dur > 0.34 && act.t / act.dur < 0.72) {
      // (round on himself: his feet go round with him, the one he turns on set, the other skimming the ground)
      for (const f of feet) { f.at.copy(me.pos).addScaledVector(L, f.k * 0.17 * S).addScaledVector(F, f.k * 0.1 * S); f.at.y = ground(f.at.x, f.at.z) + (f.k < 0 ? 0.12 : 0); f.t = 1; f.pitch = f.k < 0 ? 12 : 0; }
    } else if (!air2 && !aloft && !wardUp) stepFeet(dt, Math.hypot(vel.x, vel.z) > 4);
    // the ground he stands on: between his feet, unless he is in the air
    const up = Boolean(air2) || aloft || wardUp;
    const gy = up ? rootY : Math.min(feet[0].at.y, feet[1].at.y) * 0.65 + Math.max(feet[0].at.y, feet[1].at.y) * 0.35;
    if (!up) rootY += (gy - rootY) * Math.min(1, dt * 14);
    me.pos.y = up ? rootY : ground(me.pos.x, me.pos.z);
    P.at.set(me.pos.x, (air2 ? rootY : rootY) + ((emergeY ?? 0) + stumpY), me.pos.z); P.yaw = yaw;
    const ankle = (f, i) => {
      if (P.tuck && up) return V(me.pos.x + L.x * f.k * 0.17 * S + F.x * (f.k > 0 ? 0.25 : -0.15) * S, rootY + (f.k > 0 ? 0.48 : 0.38) * S, me.pos.z + L.z * f.k * 0.17 * S + F.z * (f.k > 0 ? 0.25 : -0.15) * S);
      const a = f.at.clone();
      if (up) { a.set(me.pos.x + L.x * f.k * 0.16 * S, rootY + 0.12 * S, me.pos.z + L.z * f.k * 0.16 * S); }
      if (i === 1 && P.liftR) a.addScaledVector(F, 0.5 * P.liftR).y += 1.6 * P.liftR;
      if (i === 1 && P.kick) a.addScaledVector(F, 0.6 * S * P.kick).y += 0.36 * S * P.kick;
      a.y += 0.095 * S + ((emergeY ?? 0) + stumpY);
      return a;
    };
    P.legL = { at: ankle(feet[0], 0), bend: [0.12, 0, 1], pitch: P.tuck ? 30 : feet[0].pitch };
    P.legR = { at: ankle(feet[1], 1), bend: [-0.12, 0, 1], pitch: P.tuck ? 30 : feet[1].pitch };
    if (P.kneelAt) { P.legR.at = P.kneelAt; P.legR.pitch = 55; }
    if (P.kick) P.legR.pitch = -50 * P.kick;
    soften(dt);
    // (turned over in the air: his feet go round with the rest of him, about his middle)
    if (P.flip) {
      P.flipAt = 0.5 * me.height;
      const piv = tmp.set(me.pos.x, P.at.y + P.flipAt, me.pos.z), upY = tmp2.set(0, 1, 0);
      for (const lg of [P.legL, P.legR]) { lg.at = lg.at.clone().sub(piv).applyAxisAngle(L, P.flip); if (P.twist) lg.at.applyAxisAngle(upY, P.twist); lg.at.add(piv); }
      // (and turned about as he goes over)
      if (P.twist) P.yaw += P.twist;
    }
    body.pose(P);
    body.blade(blade0, blade1); body.on('LHand', V(1.08, 1.53, -0.03), fistL); body.on('RHand', V(-1.08, 1.53, -0.03), fistR);
  }
  // (down on his right knee, his left foot planted before him, his blade driven into the ground, his head bowed)
  function kneelPose(P2, k) {
    const L = left(V()), F = fwd(V());
    P2.hips[1] -= 0.42 * k; P2.spine[0] += 18 * k; P2.upper[0] += 6 * k; P2.neck[0] += 16 * k; P2.head[0] += 12 * k;
    if (k > 0.3) {
      const knee = me.pos.clone().addScaledVector(L, -0.16 * S).addScaledVector(F, -0.42 * S); knee.y = ground(knee.x, knee.z) + 0.12 * S;
      P2.kneelAt = knee;
      feet[0].at.copy(me.pos).addScaledVector(L, 0.17 * S).addScaledVector(F, 0.3 * S); feet[0].at.y = ground(feet[0].at.x, feet[0].at.z);
    }
    P2.armR = { at: [lerp(P2.armR.at[0], -0.28, k), lerp(P2.armR.at[1], 0.62, k), lerp(P2.armR.at[2], 0.62, k)], bend: [-0.6, -0.5, -0.4] };
    P2.armL = { at: [lerp(P2.armL.at[0], 0.24, k), lerp(P2.armL.at[1], 0.72, k), lerp(P2.armL.at[2], 0.4, k)], bend: [0.5, -0.4, -0.6] };
  }
  let emergeY = 0;

  // ===================================================================================== the wheel, and how he looks
  function dress(dt) {
    if (!body) return;
    // he grows as he adapts: each turn of the wheel a little more of him, and it shows as he swells to it
    { const want3 = Math.min(GROWN, 1 + GROWS * adapt.turns), was = size; size += (want3 - size) * Math.min(1, dt * 3.5); if (Math.abs(want3 - size) < 1e-4) size = want3;
      if (size !== was) { S = SCALE * size; body.size = size; me.height = 1.95 * S; me.radius = 1.25 * size; } }
    const o = body.own;
    hit = Math.max(0, hit - dt * 5); if (!mending) heal = Math.max(0, heal - dt * 0.7);
    if (phase === 'fight' || phase === 'ally') { burn = Math.max(0, burn - dt * 0.006); rime = Math.max(0, rime - dt * 0.05 * (1 + adapt.level('cold'))); }
    adaptBand -= dt * FRONT_SPEED; adaptPow = Math.max(0, adaptPow - dt * (mending ? 0.55 : 0.9));
    showBroken(dt);
    pullK += (pullWant - pullK) * Math.min(1, dt * (pullWant > pullK ? 3.2 : 7)); wringK += (wringWant - wringK) * Math.min(1, dt * (wringWant > wringK ? 2.4 : 5)); pullWant = 0; wringWant = 0;
    // (flat, he lies so a moment; then he comes up out of it as a thing does that was pressed: past how he stands, thin, and back)
    if (squashHold > 0) squashHold -= dt;
    else if (squash !== 0 || squashV !== 0) { const W2 = 12.5, Z = 0.3, h = Math.min(dt, 1 / 30); squashV += (-W2 * W2 * squash - 2 * Z * W2 * squashV) * h; squash = Math.max(-0.3, squash + squashV * h); if (Math.abs(squash) < 0.004 && Math.abs(squashV) < 0.05) { squash = 0; squashV = 0; } }
    // (where he stands about what draws him: the way round it begins from there; straight under it, from before him)
    { const dx = me.pos.x - pullAt.x, dz = me.pos.z - pullAt.z, rho = Math.hypot(dx, dz); if (pullK < 0.02 || rho > 0.8) pullPhi = rho > 0.8 ? Math.atan2(dz, dx) : pullPhi; o.uPullB.value.set(pullR, 5.4, pullPhi, rho); o.uPullCol.value.copy(pullCol); }
    moss = Math.max(0, moss - dt * 0.035 * (1 + adapt.level('growth')));
    o.uPull.value.set(pullAt.x, pullAt.y, pullAt.z, pullK * 0.9); o.uWring.value.set(me.pos.x, me.pos.y, me.pos.z, wringK); o.uSquash.value.set(me.pos.x, me.pos.y, me.pos.z, squash); o.uMoss.value = moss;
    o.uHit.value = hit; o.uBurn.value = burn; o.uRime.value = rime; o.uWound.value = wound; o.uHeal.value = heal;
    o.uAdapt.value.set(adaptBand, adaptPow); o.uEmerge.value.set(emerge, 0.9 * S * 0.5, 0); o.uInk.value = inkK; o.uGone.value = Math.max(gone, blinkK * 0.9);
    o.uGlow.value = glow + 0.8 * (act?.kind === 'worldcut' ? smooth(act.t / act.dur, 0.1, 0.55) * 3 : act?.kind === 'flip' && act.hung && !act.cut ? smooth(act.hang / FLIP.ready, 0, 0.8) * 3 : 0) + 0.6 * adaptPow;
    // (the blade alight as he draws it back, and through the cut; and, the more he has learned, the paler and colder)
    if (act?.kind === 'burst') o.uGlow.value += 1.6 * smooth(act.t, BURST.coil, act.dur);
    if (act && (act.kind === 'swing' || act.kind === 'chop')) o.uGlow.value += 1.6 * smooth(act.t / act.dur, 0.05, 0.38) * (1 - smooth(act.t / act.dur, 0.6, 0.85));
    { const k = Math.min(1, adapt.turns / 10); o.uGlowCol.value.setRGB(1 - 0.22 * k, 0.86 - 0.02 * k, 0.55 + 0.5 * k); }
    // (walking through the Shrine: pale, lit of himself, against the dark it has made)
    if (glowKick > 0) o.uGlow.value += 1.4 * glowKick;
    // (without let-up: lit, a slow beat in it, for as long)
    if (mind.relentless) o.uGlow.value += 0.3 + 0.14 * Math.sin(air.uniforms.uNow.value * 5.2);
    o.uPale.value = march.k; tearsFrame(o);
    if (march.k > 0) { o.uGlow.value += 0.62 * march.k; o.uGlowCol.value.lerp(tmpC.setRGB(1, 0.97, 0.93), march.k); }
    o.uLoyal.value = wild ? 0 : 1;
    // the wheel: over his head, a little behind it, lagging his movements; turning a notch at a time, overshooting and settling
    const w = body.wheelPivot, head = body.at('HeadEnd', tmp3);
    const want2 = tmp.set(head.x - Math.sin(yaw) * 0.25, head.y + 1.05 + 0.06 * Math.sin(breath * 1.3), head.z - Math.cos(yaw) * 0.25);
    // (while he is still under the shadow, or going back into it, the wheel stands over it where his head will be, or was)
    if (emergeY < -0.01) want2.y = Math.max(want2.y, me.pos.y + body.tall + 1.05 + 0.06 * Math.sin(breath * 1.3));
    if (wheelShown < 0.01) w.position.copy(want2); else w.position.lerp(want2, Math.min(1, dt * 9));
    if (notch > 0) { notch -= dt; if (notch <= 0) { wheelWant += TAU / 8; haloT = Math.min(haloT, 0.02); say('notch', { p: me.pos }); } }
    const acc = 260 * (wheelWant - wheelAngle) - 16 * wheelSpin;
    wheelSpin += acc * dt; wheelAngle += wheelSpin * dt;
    const tremble = analysing ? Math.sin(performance.now() * 0.09) * 0.012 * (0.4 + Math.min(1, (analysing.t ?? 0) / analysing.dur)) : 0;
    if (analysing) analysing.t = (analysing.t ?? 0) + dt;
    w.rotation.set(0.17 + 0.05 * Math.sin(breath * 0.7), yaw, 0.03 * Math.sin(breath * 0.9), 'YXZ');
    body.wheel.rotation.y = wheelAngle + tremble;
    // (whoever plays carrying it for him, or he standing for them: it stands larger over him, and is lit, a slow beat in it)
    linkK += (Math.max(linkWant, wardFor > 0 ? 0.6 : 0) - linkK) * Math.min(1, dt * 4);
    body.wheel.scale.setScalar(Math.max(0.001, wheelShown) * size * (1 + 0.3 * linkK));
    const wo = body.wheelOwn;
    wo.uAdapt.value.set(0.5, adaptPow * 1.5 + (analysing ? 0.25 + 0.25 * Math.sin(performance.now() * 0.02) : 0) + linkK * (0.34 + 0.14 * Math.sin(air.uniforms.uNow.value * 3.1)));
    wo.uInk.value = Math.max(0, 1 - wheelShown * 1.4) + (phase === 'fall' && t > 4 ? 0 : 0);
    wo.uGone.value = phase === 'fall' ? (ashen ? clamp((t - 0.5) / 1.5, 0, 1) : clamp((t - 4.2) / 2.5, 0, 1)) : phase === 'depart' || phase === 'dismiss' ? gone : 0;
    // (the ring that goes out from it as it turns)
    haloT += dt;
    halo.visible = haloT < 1.2;
    if (halo.visible) { halo.position.copy(w.position); const s = 1.2 + haloT * 16; halo.scale.set(s, s, 1); halo.material.uniforms.uPower.value = (1 - haloT / 1.2) ** 2 * 0.9; }
  }

  /** How broken he is, a frame at a time: and the repair coming down him. */
  function showBroken(dt) {
    const o = body.own;
    if (mending) {
      const b1 = Math.min(burnLess, dt * Math.max(0.3, burnLess * 3)), w1 = Math.min(woundLess, dt * Math.max(0.3, woundLess * 3));
      burn = Math.max(0, burn - b1); burnLess -= b1; wound = Math.max(0, wound - w1); woundLess -= w1;
      if (adaptBand < -0.1) { mending = false; damShown = damTo; }
    } else damShown += (damTo - damShown) * Math.min(1, dt * 12);
    o.uDam.value.set(damShown, mending ? damTo : damShown);
    o.uFront.value = mending ? adaptBand : 2;
    o.uPulse.value = analysing ? 0.12 + 0.1 * Math.sin(performance.now() * 0.012) : 0;
    for (let i = 0; i < breaks.length; i++) {
      const b = breaks[i];
      if (b.shut && (!mending || adaptBand <= body.sites[i].high)) {
        b.shut = b.open = false;
        breakAt(i); chips(chipAt, chipWay, 10, true);
      }
      b.k = clamp(b.k + dt * (b.open ? 14 : -5), 0, 1);
      o.uSites.value[i].w = body.sites[i].r * ease(b.k);
    }
    let whole = armOff ? 0 : 1;
    if (armGrow >= 0) {
      const was2 = armGrow;
      armGrow += dt;
      if (was2 < GROW[0] && armGrow >= GROW[0]) { elbowAt(); left(chipWay).setY(0.1); chips(chipAt, chipWay, 24, true); }
      const u = clamp((armGrow - GROW[0]) / (GROW[1] - GROW[0]), 0, 1);
      // (a little past itself, and back)
      whole = u + 0.24 * Math.sin(Math.PI * u) * u;
      if (u >= 1) { armOff = false; armGrow = -1; whole = 1; }
    }
    body.fore = whole; o.uArm.value = clamp(1 - whole, 0, 1);
  }
  /** Whole, as he comes up. */
  function unbroken() {
    damShown = damTo = 0; mending = false; armOff = false; armGrow = -1; burnLess = woundLess = 0; lifeHold = 0;
    tookYours = tookOthers = 0; slain = false; ashen = false; clutched = null;
    for (const b of breaks) { b.open = b.shut = false; b.k = 0; }
    if (body) { body.fore = 1; showBroken(0); }
  }

  // ===================================================================================== the summoning, and the eye
  function shotAt(n, k) {
    // (the eye for each part of the summoning: placed from whoever called him (C) and where he comes up (P))
    const C = caster, Pp = spawn, f = tmp.set(Pp.x - C.x, 0, Pp.z - C.z).normalize(), r = tmp2.set(f.z, 0, -f.x);
    const e = view.eye, g = view.target, th = me.height;
    if (n === 0) { e.set(C.x - f.x * 5 + r.x * 3.4, C.y + 2.6, C.z - f.z * 5 + r.z * 3.4); g.set(Pp.x, Pp.y + 1, Pp.z); }
    else if (n === 1) { e.set(Pp.x - f.x * 12 - r.x * 3.5, Pp.y + 1.6, Pp.z - f.z * 12 - r.z * 3.5); g.set(Pp.x, Pp.y + lerp(4.2, 6.6, k), Pp.z); }
    else if (n === 2) { e.set(Pp.x - f.x * 8.5 + r.x * 2.2, Pp.y + 0.5, Pp.z - f.z * 8.5 + r.z * 2.2); g.set(Pp.x, Pp.y + lerp(1.5, th * 0.82, k), Pp.z); }
    else if (n === 3) { const d = lerp(9.5, 6.4, k); e.set(Pp.x - f.x * d - r.x * 1.6, Pp.y + lerp(2.6, 4.2, k), Pp.z - f.z * d - r.z * 1.6); g.set(Pp.x, Pp.y + th * 0.86, Pp.z); }
    else { e.set(C.x - f.x * 3.6 + r.x * 1.3, C.y + 2.5, C.z - f.z * 3.6 + r.z * 1.3); g.set(Pp.x, Pp.y + th * 0.55, Pp.z); }
    e.y = Math.max(e.y, world.ground(e.x, e.z) + 0.35);
    // (never inside a wall: brought in toward what it looks at, short of the stone)
    if (ruin) { const way = tmp3.copy(e).sub(g), far = way.length(), hit2 = far > 0.1 ? ruin.ray(g, way.divideScalar(far), far) : null; if (hit2 !== null) e.copy(g).addScaledVector(way, Math.max(1.5, hit2 - 0.5)); }
  }
  function lift(dt, on, k) {
    // the stones and sods about the pool: lifted, hung, and dropped
    for (const s of stones) {
      if (s.state === 'gone') continue;
      if (s.state === 'rise') { s.hang = Math.min(1, s.hang + dt * (0.5 + s.delay) * k); s.p.y = s.base.y + s.hang * (0.6 + 3.6 * s.delay) + 0.15 * Math.sin(breath * 1.7 + s.i); s.rot.x += s.spin.x * dt * 0.3; s.rot.y += s.spin.y * dt * 0.3; }
      else if (s.state === 'fall') {
        s.v.y -= 22 * dt; s.p.addScaledVector(s.v, dt); s.rot.x += s.spin.x * dt; s.rot.z += s.spin.z * dt;
        const gy = Math.max(world.ground(s.p.x, s.p.z), world.water) + s.size * 0.4;
        if (s.p.y < gy) { s.p.y = gy; if (Math.abs(s.v.y) > 3) { s.v.y *= -0.25; s.v.x *= 0.5; s.v.z *= 0.5; } else { s.v.set(0, 0, 0); s.state = 'rest'; s.rest = 0; } }
      } else if (s.state === 'rest') { s.rest += dt; if (s.rest > 6) { s.size *= Math.exp(-dt * 3); if (s.size < 0.02) s.state = 'gone'; } }
      mtx.compose(s.p, qq.setFromEuler(s.rot), one.clone().multiplyScalar(s.size));
      rocks.setMatrixAt(s.i, s.state === 'gone' ? hid : mtx);
    }
    rocks.instanceMatrix.needsUpdate = true;
    rocks.visible = on || stones.some((s) => s.state !== 'gone');
  }
  function raiseStones(c) {
    for (const s of stones) {
      const a = Math.random() * TAU, r = 3 + 13 * Math.sqrt(Math.random());
      s.base.set(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r); s.base.y = Math.max(world.ground(s.base.x, s.base.z), world.water);
      s.p.copy(s.base); s.hang = 0; s.state = 'rise'; s.size = 0.15 + 0.55 * Math.random() ** 2; s.spin.set(rnd(2), rnd(2), rnd(2)); s.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); s.v.set(0, 0, 0);
    }
  }
  function dropStones(from) { for (const s of stones) if (s.state === 'rise') { s.state = 'fall'; const dx = s.p.x - from.x, dz = s.p.z - from.z, d = Math.hypot(dx, dz) || 1; s.v.set((dx / d) * (3 + 5 * Math.random()), -2 - 4 * Math.random(), (dz / d) * (3 + 5 * Math.random())); s.spin.multiplyScalar(4); } }

  /** Where he comes up: ahead of whoever calls him, on open ground, not in a house or in the river. */
  function placeFor(feet0, way) {
    for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 3.14]) {
      for (const d of [AHEAD, AHEAD - 3, AHEAD + 4]) {
        const a = way + turn, x = feet0.x + Math.sin(a) * d, z = feet0.z + Math.cos(a) * d, g = world.ground(x, z);
        if (g < world.water + 0.1 || Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 4) continue;
        if (ruin && (ruin.touches(V(x, g + 2, z), 3) || ruin.touches(V(x, g + 5, z), 3))) continue;
        if (world.colliders.some((c) => !c.tree?.down && Math.hypot(c.x - x, c.z - z) < c.r + 1.8)) continue;
        return V(x, g, z);
      }
    }
    return V(feet0.x + Math.sin(way) * AHEAD, 0, feet0.z + Math.cos(way) * AHEAD).setY(ground(feet0.x + Math.sin(way) * AHEAD, feet0.z + Math.cos(way) * AHEAD));
  }
  function stopWarm(hide = true) {
    warmFor = 0;
    if (body) {
      body.root.scale.setScalar(1);
      if (hide) {
        body.root.visible = false;
        body.wheel.visible = false;
        body.root.position.set(0, -500, 0);
        body.wheelPivot.position.set(0, -500, 0);
      }
    }
    if (warmPiece) warmPiece.visible = false;
    if (warmRest) {
      slab.scale.setScalar(1);
      for (const m of [slab, halo, arc, sweep]) m.visible = false;
      if (phase === 'idle') { rocks.visible = false; pool.visible = false; }
      warmRest = false;
    }
  }
  function manifest(p, faceYaw, mode) {
    if (warmFor > 0 || warmRest) stopWarm(false);
    prepared = true;
    me.pos.copy(p); yaw = faceYaw; rootY = p.y; vel.set(0, 0, 0); act = null; air2 = null; order = null;
    aloft = false; dropJuggle(); spiked.who = null; going.set(0, 0, 0); wasAt.copy(p); SOFT.on = false; loom = 0; stumpY = stumpWant = 0; cutT = -1; scars.length = 0; marksOff(); stainsOff(); blinkK = 0; rush.on = false; for (const w of waves) w.on = false; ghostsOff();
    for (const f of feet) { f.at.copy(p).addScaledVector(left(V()), f.k * 0.16 * S); f.at.y = ground(f.at.x, f.at.z); f.t = 1; }
    life = LIFE; lifeShown = LIFE; fury = 1; burn = rime = wound = heal = hit = 0; pullK = wringK = squash = squashV = squashHold = moss = 0; gone = 0; adaptPow = 0; adaptBand = 2;
    unbroken();
    adapt.clear(); wheelAngle = wheelWant = wheelSpin = 0; status.chill = status.burning = 0; wardFor = 0; wardUp = false; linkK = 0;
    watch.purpleWas = 'idle';
    mind.clear(mode !== 'wild'); notch = 0; settle = 0; swat = 9; prey = null; preyOther = 0; slide.on = false; letGo();
    for (const f of feet) f.pitch = 0;
    me.faction = mode === 'wild' ? 'wild' : 'ally'; wild = mode === 'wild';
    if (wild && player.most !== 300) { player.most = 300; gaveLife = true; }
    body.root.visible = true; body.wheel.visible = true;
  }

  // ===================================================================================== the button
  function start(feet0, way, eye) {
    if (warmFor > 0 || warmRest) stopWarm(true);
    phase = 'ritual'; held = 0; step = 0; t = 0;
    caster.copy(feet0); casterYaw.v = way;
    wild = role === 'wild';
    spawn.copy(wild ? placeFor(feet0, way) : (() => { const a = way + Math.PI * 0.75, x = feet0.x + Math.sin(a) * 5.5, z = feet0.z + Math.cos(a) * 5.5; return V(x, ground(x, z), z); })());
    layPool(feet0, spawn, wild ? 18 : 8);
    pool.visible = true; poolOwn.uPower.value = 0; poolOwn.uR.value = 0; poolOwn.uFeet.value = 0; poolOwn.uTrail.value = 0; poolOwn.uStir.value = 0;
    hud?.words(WORDS, 0);
    say('begin', { wild });
    void eye;
  }
  function fizzle() {
    phase = 'fizzle'; t = 0; hud?.quiet();
    say('fizzle');
  }
  let step2 = 0;
  function commit() {
    phase = wild ? 'summon' : 'rise'; t = 0; step2 = 0;
    say('commit', { wild });
    if (wild) raiseStones(spawn);
    if (windWas === null) windWas = U.uWind.value.z;
  }

  // ===================================================================================== each frame
  let realClock = 0;
  const api = {
    entity: me, adapt,
    get phase() { return phase; },
    get ready() { return Boolean(body); }, whenReady: ready,
    /** Whether the summoning is theirs (subjugated once), and whether it is to be the ritual all the same. */
    get tamed() { return Boolean(kept.tamed); },
    get ritual() { return Boolean(kept.ritual); }, set ritual(v) { kept.ritual = Boolean(v); keep(); },
    /** Once he is theirs: the summoning as theirs, or the ritual fought again (`=` pressed again while it is in hand). */
    toggle() { if (!kept.tamed) return false; kept.ritual = !kept.ritual; keep(); say('order', {}); return true; },
    /** What the spell is called where it is shown: which of the two it will be. */
    get label() { return !kept.tamed ? 'Mahoraga' : kept.ritual ? 'Mahoraga \u00b7 the ritual' : 'Mahoraga \u00b7 at your side'; },
    /** (for trying it: as if he had been subjugated, or never) */
    set tamed(v) { kept.tamed = Boolean(v); if (!v) kept.ritual = false; keep(); },
    get busy() { return phase !== 'idle'; },
    role,
    /** How much of him is there to be felt, for the sound (0 to 1). */
    get presence() { return phase === 'fight' ? 1 : phase === 'summon' ? 0.6 : phase === 'ally' || phase === 'rise' ? 0.3 : 0; },
    /** (for trying him: there at once, hunting, with no ritual; a thing begun; his mind stopped) */
    trial(p, faceYaw = 0) {
      manifest(V(p.x, ground(p.x, p.z), p.z), faceYaw, 'wild');
      phase = 'fight'; t = 0; emergeY = 0; emerge = -1e4; inkK = 0; wheelShown = 1; me.alive = true; entities.add(me); hud?.show(true); hud?.life(1);
    },
    force(kind, o = {}) {
      if (kind === 'skyrush') begin('aerial', { hunt: true });
      else if (kind === 'juggle') { if (player.hold(me)) { launch(player, fwd(V()), 23, 3); begin('aerial', o); } }
      else begin(kind, o);
    },
    /** (how the stroke his blade leaves is given, once he has learned two things to their end: 'each' blow, or the 'last' of a string) */
    get iris() { return irisMode; }, set iris(v) { irisMode = v === 'each' ? 'each' : 'last'; }, get awake() { return awake(); },
    get still() { return stillMind; }, set still(v) { stillMind = stillChain = Boolean(v); },
    /** (his mind his own, but no blow run on into another) */
    set single(v) { stillChain = Boolean(v); },
    get rushing() { return rush.on; },
    get trace() { return { act: act?.kind ?? '', u: act ? act.t / act.dur : 0, st: act?.st ?? '', k: act?.k ?? 0, n: act?.n ?? 0, tempo: act?.tempo ?? 1, aloft, juggle: Boolean(juggle.who), x: me.pos.x, y: rootY, z: me.pos.z, yaw, going: going.length(), ghosts: ghosts.filter((g) => g.visible).length, waves: waves.filter((w) => w.on).length, blade: [blade1.x, blade1.y, blade1.z], hand: P.armR?.at ?? null, awake: awake(), iris: act?.iris ?? 0, finisher: Boolean(act?.finisher), marks: marks.filter((m) => m.on).length, live: Boolean(liveHalf()), limbs: [has('RHand') ? 'blade' : '', has('LHand') ? 'fist' : '', has('RFoot') ? 'foot' : ''].filter(Boolean).join('+'), pieces: sundered.halves.map((h) => ({ up: +(h.C.y + h.P.y - ground(h.C.x + h.P.x, h.C.z + h.P.z)).toFixed(2), far: +Math.hypot(h.P.x, h.P.z).toFixed(2), x: h.P.x, z: h.P.z, live: Boolean(h.live), v: +h.v.length().toFixed(1), stands: Boolean(h.stands), on: Boolean(h.on), seen: h.piece.visible, s: h.s ?? 1, part: h.part ?? '', st: h.live ? 'live' : h.orbit ? 'orbit' : h.on ? 'on' : h.back >= 0 ? 'back' : h.stopped ? 'hang' : 'out', y: +h.P.y.toFixed(2), d: +h.P.length().toFixed(2) })), cut: sundered.on ? +sundered.t.toFixed(2) : -1, erased: erase.all }; },
    /** (for looking into what he is doing) */
    /** The Unlimited Void (void.js): he has stood in n of them this summoning; so far learned, and the wheel turns for it. */
    adapted(kind, n) { if (!me.alive || !PHENOMENA[kind]) return; adapt.teach(kind, n); turned(kind, adapt.level(kind), 0); },
    /** What is drawn of him (void.js shakes it while he is held). */
    get root() { return body?.root ?? null; },
    get debug() { return { act: act ? `${act.kind} ${(act.t / act.dur).toFixed(2)}` : '-', air: Boolean(air2), vel: Math.hypot(vel.x, vel.z).toFixed(1), yaw: yaw.toFixed(2), cool: JSON.stringify(coolOf), blade: [blade0.y.toFixed(1), blade1.y.toFixed(1)], fist: fistL.y.toFixed(1), state: mind.state, dist: sense.dist, face: sense.face, slide: slide.on, caught: Boolean(caught), wheel: wheelAngle, wheelWant, prey: prey?.name ?? '', threat: sense.threatLevel, vel2: Math.hypot(vel.x, vel.z), damage: damShown, out: breaks.filter((b) => b.open).length, armOff, mending, fore: body?.fore ?? 1 }; },
    get life() { return life / LIFE; },
    /** How far the words are said (0 to 1), for the spell's rim. */
    get charge() { return phase === 'ritual' ? clamp(held / (wild ? COMMIT : COMMIT_TAME), 0, 1) : 0; },
    /** Whoever calls him stands as they must for it: the stance (0 to 1). */
    get sign() { return signK; },
    /** Whoever plays has no say: while the words are said, while he comes, while he falls, while they are felled. */
    get locked() { return lockK || player.locked; },
    get pace() { return pace; }, get fov() { return -5 * fovK + 9 * punch - 7 * zoomK - (cam.ok ? cam.zoom : 8) * march.k; }, get shake() { return shake; },
    /** (the instant of his world-cutting slash, for the picture: page.js's `cleave`; and how far the picture is drawn out toward its edges) */
    get post() { return post; }, get blur() { return blurK; },
    /** As he makes ready the world-cutting slash, on the ground or hung in the air: how far the colours of all that is seen are drawn out of it and into him, nought to 1 (the page's `drain`: what is left is ink, black, whoever fights in white); below nought once he has cut, for the cut's own instant has the view then and lets them go. And where he is, for them to be drawn to. (« pendant la preparation des world slashs, en l'air comme au sol, je veux qu'il aspire progressivement les couleurs de l'écran », 2026-12-06) */
    get drain() { return cutT >= 0 ? -1 : act?.kind === 'worldcut' ? smooth(act.t / act.dur, 0.1, 0.56) : act?.kind === 'flip' && act.hung && !act.cut ? smooth(act.hang / FLIP.ready, 0, 0.85) : 0; },
    get drainAt() { return drainP.set(me.pos.x, me.pos.y + 0.55 * me.height, me.pos.z); },
    get dark() { return dark; }, get tint() { return tint; }, get white() { return white; },
    /** The grey over everything, the sky too: the light going out of the day as he comes, and while he is in it. */
    get gloom() { return dark * (phase === 'fight' || phase === 'ally' ? 0.55 : 0.95); },
    get ink() { return inkFor > 0.045 ? 1 : inkFor > 0 ? -1 : 0; },
    get shockR() { return shock.r; }, get shockP() { return shock.on ? shock.p : 0; }, get centre() { return shock.centre; },
    /** How hushed the meadow is (0 to 1), and where he is and how near the eye, for the sound. */
    get hush() { return hush; }, get near() { return body && me.alive ? Math.max(0, 1 - camera.position.distanceTo(me.pos) / 60) : 0; }, get at() { return me.pos; },
    view,
    /** The button, while it is in hand: held, the words; tamed and at their side, a press sends him where the staff points, and held, he goes. */
    hold(down, dt, realDt, feet0, way, aim) {
      if (phase === 'ally') {
        if (down && !pressed) { pressed = true; holdFor = 0; }
        if (down) holdFor += realDt;
        if (pressed && down && holdFor > 1.1) { pressed = false; wardFor = 0; wardUp = false; phase = 'dismiss'; t = 0; act = null; air2 = null; slide.on = false; letGo(); order = null; me.alive = false; entities.remove(me); say('depart', { p: me.pos }); return; }
        if (pressed && !down) {
          pressed = false;
          if (holdFor < 0.5 && aim) { order = { p: aim.clone(), at: realClock }; act = null; say('order', { p: aim }); }
        }
        return;
      }
      if (phase === 'idle') { if (!down || cool > 0 || !prepared) return; start(feet0, way); }
      if (phase !== 'ritual') return;
      if (!down) { fizzle(); return; }
      held += realDt;
      caster.copy(feet0);
      const said = wild ? SAID : SAID_TAME;
      while (step < said.length && held >= said[step]) { say('word', { n: step, wild }); step++; hud?.words(WORDS, step); }
      if (held >= (wild ? COMMIT : COMMIT_TAME)) commit();
    },
    /** Something else is taken in hand while the words are being said: they are left unsaid. */
    cancel() { if (phase === 'ritual') fizzle(); },
    /** The spells, once there are any: what is thrown, he can see coming. */
    attach(spells) { mine = spells; },
    /** A Cleave's sheet (cleave.onCut): through him, he is cut in two, and put back together. Says whether it was. */
    sunder(sheet, kind, amount) { return sunder(sheet, kind, amount); },
    /** A small cut across him from a to b (the Shrine's): a wound that closes. */
    gash(a, b, deep, kind) { gash(a, b, deep, kind); },
    slashed(sheet) { return slashed(sheet); },
    shrine(C, R) { shrine(C, R); },
    /** The Shrine, of either kind, stands about C, so wide: told each frame it does. */
    domainAt(C, R) { domAt = C; domR = R; domFor = 0.15; },
    /** Limitless's Blue, held: where, and how great (0 to 1); told each frame it is (main.js). */
    blueAt(p, k) { blueP.copy(p); blueK = k; blueFor = 0.15; },
    /** The two made one: the ball, about C so great (m); told each frame it stands (main.js). */
    erasing(C, r) { erasing(C, r); },
    /** (for the tools: how much of him is erased, and whether all of him) */
    get erased() { return { on: erase.on, all: erase.all, R: +erase.R.toFixed(2), back: +erase.back.toFixed(2), C: body ? body.own.uErase.value.toArray().map((x) => +x.toFixed(2)) : null }; },
    get holeOpen() { return hole.open; },
    get pieces() { return sundered.on ? sundered.halves.length : 0; },
    /** For the tools: whether he is drawn, and how. */
    get seen() { return body ? { root: body.root.visible, mesh: body.mesh.visible, sundered: sundered.on, shred: Boolean(sundered.shred), halves: sundered.halves.length, t: +sundered.t.toFixed(2), hole: +body.own.uHoleA.value.w.toFixed(3), emerge: +emerge.toFixed(1), emergeY: +emergeY.toFixed(2), size: +size.toFixed(2), y: +me.pos.y.toFixed(1), head: +body.at('HeadEnd', V()).y.toFixed(1), phase } : null; },
    /** Whoever carries his wheel for him (burden.js), or none: what it is asked, and what its answer does, is said at `bearer`. */
    set bearer(f) { bearer = typeof f === 'function' ? f : null; }, get bearer() { return bearer; },
    /** His wheel lit and larger for it, nought to 1. */
    set link(v) { linkWant = clamp(v, 0, 1); },
    /** His wheel, for whoever wears its like: where it is, how far it has turned, which way he faces, how great he is, how much of it is shown. */
    get wheel() { if (!body) return null; wheelSaid.at = body.wheelPivot.position; wheelSaid.angle = wheelAngle; wheelSaid.yaw = yaw; wheelSaid.size = size; wheelSaid.shown = wheelShown; return wheelSaid; },
    /** Another wheel like his, its own to turn and to light (mahoraga-body.js): for whoever carries his to wear. */
    wheelAgain() { return body?.wheelAgain?.() ?? null; },
    /** Called as their protector (`WARD`): he is gone to his place before them and stands for them. Says whether he does. */
    ward() {
      if (wild || phase !== 'ally' || !me.alive || !body || seizedBy || sundered.on || clutched || player.felled) return false;
      if (wardFor > 0) return true;
      wardFor = WARD.long; wardTook = 0; order = null;
      // (to the side of them he is already on, where he stands to one side: `aside`)
      { const f = walker.feet, dx = Math.sin(walker.yaw), dz = Math.cos(walker.yaw); wardSide = (me.pos.x - f.x) * dz - (me.pos.z - f.z) * dx < 0 ? -1 : 1; }
      dropSlab(); letGo(); dropJuggle(); act = null;
      wardPost(); wardGo();
      begin('guard', { dur: 99, ward: true });
      say('order', { p: me.pos });
      return true;
    },
    /** The button let go: he stands for them no longer, and is gone back at whoever he is against. */
    unward() { if (wardFor > 0) wardEnd(true); },
    /** How long he stands for them yet (s; nought: he does not); how many things he has taken for them this time; and where his place is. */
    get warding() { return phase === 'ally' && me.alive ? wardFor : 0; }, get wardTook() { return wardTook; }, get wardHeld() { return wardHeld; }, get wardAt() { return wardP; },
    /**
     * Their protector, and near enough to them: a thing that would have struck, burnt or taken hold of whoever plays
     * (entities.js `ward`) is his to take instead, as a thing done to him, learned as he learns any. Says whether he
     * took it: then none of it is theirs. Never what is of their own side.
     */
    shield(h) {
      // (cut apart, he stands for them still: what of him is left standing is before them)
      if (wardFor <= 0 || wild || phase !== 'ally' || !me.alive || seizedBy || clutched) return false;
      if (h.from === me || h.from === player || h.from?.faction === 'player' || h.from?.faction === 'ally') return false;
      if (Math.hypot(me.pos.x - walker.feet.x, me.pos.z - walker.feet.z) > WARD.near) return false;
      // (a hold: it closes on him; he stands for them no longer; see `HELD_AS`)
      if (h.hold) {
        const by = h.from, as = HELD_AS[by?.name] ?? 'impact';
        wardEnd(false); wardHeld++;
        if (by && me.prey.hold(by, as)) { heldFor = WARD.held; takes({ kind: 'blow', phenomenon: as, amount: WARD.grip, from: by, warded: true }); say('hurt', { p: me.pos, kind: as, big: 0.5 }); }
        return true;
      }
      if (h.burn != null) takes({ kind: 'fire', phenomenon: 'ember', amount: h.burn * 11, from: h.from, warded: true });
      else if ((h.amount ?? 0) > 0) {
        // (it does not lift him; and he is driven a quarter as far by it, as by all that strikes him while he stands for them: `takes`)
        takes({ ...h, lift: 0, warded: true });
        if (h.amount > 3 && me.alive) { say('deflect', { p: me.pos }); chips(tmp3.set(me.pos.x, me.pos.y + me.height * 0.6, me.pos.z), fwd(tmp2), 5, false); }
      }
      wardTook++;
      return true;
    },
    /** Hurt by a kind of thing (the phenomena of adaptation.js), so much, from a place. */
    harm(kind, amount, at = null, dir = null, push = 0, lift = 0, crush = 0) { takes({ kind, amount, at, dir, push, lift, crush }); },
    /** Something draws him out toward a place (0 to 1), as a singularity does: the less the more he has learned of it (`kind`). Said each frame it does. */
    drawn(place, k, kind = 'gravity', round = 3) { drawTo(place, k * adapt.resist(kind), round, kind); },
    /** Walking through the Shrine (0 to 1, eased): the Shrine's cuts in the air are drawn faint for as long (main.js). */
    get marching() { return march.k; },
    /** For the tools: where the world-cutting slash is going to go, as it is shown. */
    get cutAim() { return { on: wAim.on, set: wAim.set, tilted: wAim.tilted, k: +wAim.k.toFixed(2), lit: +wAim.lit.toFixed(2), y: +wAim.c.y.toFixed(2), show: +wAim.show.toFixed(2), c: wAim.c.toArray(), d: wAim.d.toArray(), eR: wAim.eR.toArray(), p0: wAim.p0.toArray() }; },
    /** The slab he threw, in the air and not held (null: none), for whatever would catch it (sky.js). */
    get rock() { return thrown.on && !thrown.held && !thrown.caught ? rockThing : null; },
    /** For the tools: the eye's picture of the walk now, and how many it has had. */
    get marchCam() { return { kind: cam.kind, side: cam.side, ok: cam.ok, shots: cam.shots, zoom: +cam.zoom.toFixed(1), k: +view.k.toFixed(2) }; },
    /** Without let-up: four phenomena learned half way. */
    get relentless() { return mind.relentless; },
    /** For the tools: what a spell is doing to the whole of his body now. */
    get warp() { return { pull: +pullK.toFixed(2), wring: +wringK.toFixed(2), squash: +squash.toFixed(2), moss: +moss.toFixed(2) }; },
    /** Where he can be struck, in the world: his middle, his chest and his head (or none while he is not there). */
    marks() { return me.alive && body ? [body.at('Hips', V()), body.at('Chest', V()), body.at('Head', V())] : []; },
    get sundered() { return sundered.on; },
    get adapt() { return adapt; },
    /** The world put back: he is gone, the shadow too, at once. */
    clear() {
      me.alive = false; entities.remove(me);
      if (warmFor > 0 || warmRest) stopWarm(true);
      if (body) prepared = true;
      if (phase === 'idle' && !pool.visible) return;
      phase = 'idle'; t = 0; act = null; air2 = null; order = null; wardFor = 0; wardUp = false;
      me.alive = false; entities.remove(me);
      unsunder(); dropJuggle(); aloft = false; spiked.who = null; for (const w of waves) { w.on = false; w.m.visible = false; } ghostsOff();
      erase.on = false; erase.all = false; erase.R = 0; blueFor = 0; blueWas = false; blueTorn = 0;
      if (body) { body.root.visible = false; body.wheel.visible = false; body.own.uErase.value.w = 0; }
      pool.visible = false; for (const s of stones) s.state = 'gone'; lift(0, false, 0);
      slab.visible = false; thrown.on = thrown.held = false; arc.visible = sweep.visible = halo.visible = false;
      dark = white = hush = 0; view.k = 0; viewWant = 0; signK = 0; lockK = false; shock.on = false; slow = 0; pace = 1; emerge = -1e4; emergeY = 0; inkK = 0; gone = 0;
      unbroken(); letGo(); slide.on = false; notch = 0; prey = null;
      if (windWas !== null) { U.uWind.value.z = windWas; windWas = null; }
      U.uPush.value[0].w = 0;
      hud?.show(false); hud?.quiet(); hud?.end(false);
      cool = 0.6;
    },
    /** Draws him once, small, out of sight, so that the card has built what he needs before he is wanted. */
    warm() { /* he is drawn as soon as his shape is ready: see update */ },
    update(dt, realDt) {
      realClock += realDt;
      cool = Math.max(0, cool - realDt);
      // (theirs: his own bar, while he is at their side)
      if (!wild && warmFor <= 0) hud?.ally(phase === 'ally' && me.alive, clamp(lifeShown / LIFE, 0, 1), adapt.known);
      // (his shape has just come: he is drawn small before the eye for a few frames, so the card builds him then)
      // (called before that was done: it is done with, and he is his own size)
      if (warmFor > 0 && body && phase !== 'idle') {
        stopWarm(phase === 'ritual' || phase === 'fizzle' || ((phase === 'summon' || phase === 'rise') && step < 10));
        prepared = true;
      }
      if (warmFor > 0 && body && phase === 'idle') {
        warmFor--;
        body.root.visible = warmFor > 0; body.wheel.visible = warmFor > 0;
        if (warmFor > 0) { camera.getWorldDirection(tmp).multiplyScalar(6).add(camera.position); body.root.position.copy(tmp); body.root.scale.setScalar(0.004); body.wheelPivot.position.copy(tmp); body.wheel.scale.setScalar(0.004); }
        else { body.root.position.set(0, -500, 0); body.wheelPivot.position.set(0, -500, 0); body.root.scale.setScalar(1); prepared = true; }
        // (and a piece of him beside, as small: the program the pieces of him are drawn with, built now)
        if (warmPiece) { warmPiece.visible = warmFor > 0; if (warmFor > 0) warmPiece.matrixWorld.makeTranslation(tmp.x, tmp.y, tmp.z).multiply(M4.makeScale(0.004, 0.004, 0.004)); }
        warmRest = true;
      }
      slow = Math.max(0, slow - realDt);
      shake = Math.max(0, shake - realDt * 2.2); punch = Math.max(0, punch - realDt * 3); inkFor = Math.max(0, inkFor - realDt);
      if (shock.on) { shock.r += (60 * Math.exp(-shock.r / 30) + 10) * realDt; shock.p *= Math.exp(-realDt * 1.6); U.uShock.value.z = shock.r; U.uShock.value.w *= Math.exp(-realDt * 2); if (shock.p < 0.02) { shock.on = false; U.uShock.value.w = 0; } }
      pushT += realDt; if (pushT > 0.4) U.uPush.value[0].w *= Math.exp(-realDt * 6);
      if (thrown.on || thrown.held) flyRock(dt);
      if (phase !== 'summon' && rocks.visible && warmFor <= 0) lift(realDt, false, 0);
      arcT += realDt;
      if (arcT < 0.9) drawArc(arcT); else arc.visible = false;
      drawAim(realDt);
      // (and with him all that goes with him, unlit or of no size: the stones' shadow, the pool, and the light of his
      // blade and wheel were each built when first seen, and the view stopped for a tenth of a second in mid-fight)
      if (warmRest) {
        const on = warmFor > 0;
        slab.position.copy(body.root.position); slab.scale.setScalar(on ? 0.001 : 1);
        // (what a summoning begun meanwhile shows is its own to show)
        if (phase === 'idle') {
          for (let i = 0; i < ROCKS; i++) rocks.setMatrixAt(i, hid);
          rocks.instanceMatrix.needsUpdate = true;
          for (const m of [halo, arc, sweep]) m.material.uniforms.uPower.value = 0;
          poolOwn.uPower.value = 0;
          for (const m of [rocks, pool, slab, halo, arc, sweep]) m.visible = on;
        } else for (const m of [slab, halo, arc, sweep]) m.visible = false;
        if (!on) warmRest = false;
      }
      t += realDt;
      let wantDark = 0, wantHush = 0, wantSign = 0, wantLock = false, wantView = 0, worldPace = 1;
      const wildK = wild ? 1 : 0.3;

      if (phase === 'ritual') {
        const k = clamp(held / (wild ? COMMIT : COMMIT_TAME), 0, 1);
        wantSign = 1; wantLock = true;
        wantDark = (0.2 + 0.55 * k) * wildK; wantHush = (0.25 + 0.55 * k) * wildK;
        fovK = Math.min(1, fovK + realDt * 2) * k;
        poolOwn.uPower.value = Math.min(1, held * 1.5); poolOwn.uFeet.value = 0.6 + 2.2 * ease(k); poolOwn.uStir.value = k;
        shake = Math.max(shake, 0.08 * k * wildK);
        if (windWas === null) windWas = U.uWind.value.z;
        U.uWind.value.z = lerp(windWas, 1.4, k * wildK);
        U.uPush.value[0].set(caster.x, caster.z, 3 + 5 * k, -0.9 * k); pushT = 0;
        // (motes of shadow drawn up out of it)
        if (Math.random() < 30 * realDt * k) { const a = Math.random() * TAU, r = poolOwn.uFeet.value * Math.random(); fx.spawn({ kind: 4, x: caster.x + Math.cos(a) * r, y: caster.y + 0.1, z: caster.z + Math.sin(a) * r, vx: rnd(0.3), vy: 0.6 + Math.random(), vz: rnd(0.3), life: 1.6, size: [0.05, 0.05], colour: [0.02, 0.015, 0.03], grav: 0.3, drag: 0.6, spin: rnd(4) }); }
      } else if (phase === 'fizzle') {
        poolOwn.uPower.value = Math.max(0, poolOwn.uPower.value - realDt * 1.5); poolOwn.uFeet.value *= Math.exp(-realDt * 2);
        if (windWas !== null) U.uWind.value.z = lerp(U.uWind.value.z, windWas, Math.min(1, realDt * 3));
        if (t > 1) { phase = 'idle'; pool.visible = false; if (body) { body.root.visible = false; body.wheel.visible = false; } cool = 0.5; if (windWas !== null) { U.uWind.value.z = windWas; windWas = null; } }
      } else if (phase === 'summon') summonFrame(realDt, (o) => { wantDark = o.dark; wantHush = o.hush; wantSign = o.sign; wantLock = o.lock; wantView = o.view; worldPace = o.pace; });
      else if (phase === 'rise') riseFrame(realDt, (o) => { wantDark = o.dark; wantHush = o.hush; wantSign = o.sign; wantLock = o.lock; });
      else if (phase === 'fight' || phase === 'ally') {
        // he: what he sees, what he does, how he goes, how he stands
        const timeHeld = other.time && other.time.phase !== 'idle';
        const myDt = timeHeld ? realDt * IN_STOPPED[adapt.level('time')] : dt;
        // (what the spells do, he is shown only while he is against whoever casts them: tamed, they are his own side's)
        if ((myDt > 0 || timeHeld) && wild) watchSpells(timeHeld ? realDt : dt);
        if (phase !== 'fight' && phase !== 'ally') { /* brought down by what he saw */ }
        else {
          adapt.update(myDt);
          choose(myDt);
          wardFrame(myDt);
          fury = Math.max(fury, 1 + 0.06 * adapt.turns + 0.3 * (1 - life / LIFE));
          // (four things learned half way: from then on he does not let up. Counted twice a second; the moment it comes, a frame of two inks and the day white an instant)
          if ((unrelentT -= realDt) <= 0) {
            unrelentT = 0.5;
            let half = 0; for (const k2 of adapt.known) if (k2.level >= 2) half++;
            const on = wild && half >= 4;
            if (on && !mind.relentless) { inkFor = Math.max(inkFor, 0.11); white = Math.max(white, 0.35); shake = Math.max(shake, 1.1); punch = Math.max(punch, 0.9); glowKick = 1; say('sever', { p: me.pos.clone() }); }
            mind.relentless = on;
          }
          if (mind.relentless) fury = Math.max(fury, 1.4);
          glowKick = Math.max(0, glowKick - realDt * 0.8);
          shrineFor = Math.max(0, shrineFor - realDt); domFor = Math.max(0, domFor - realDt); shredCool = Math.max(0, shredCool - myDt);
          if (!sundered.on || sundered.shred) shrineFrame(myDt);
          if (wild) marchFrame(realDt, myDt > 0);
          blueFrame(myDt, realDt); lapseT = Math.max(0, lapseT - realDt);
          if (sundered.on) sunderFrame(myDt);
          if ((!sundered.on || liveHalf()) && !erase.all && myDt > 0) {
            // (off the ground and doing nothing there: he comes down)
            if (aloft && act?.kind !== 'aerial') fallFrom();
            senses(myDt);
            think(myDt);
            if (act) {
              // (pressed, he is a little quicker about it: what he is about to do is still seen)
              // (and each blow of a string quicker than the one before: `tempo`)
              act.t += myDt * (STEADY.has(act.kind) ? 1 : Math.min(1.12, 1 + 0.3 * (fury - 1)) * status.pace * (act.tempo ?? 1) * (mind.relentless ? 1.18 : 1)); actTick(myDt);
              if (act) follow();
              if (act && act.t >= act.dur && !air2 && !slide.on) over();
            }
            move(myDt);
            // (how he is going, now)
            tmp3.set(me.pos.x - wasAt.x, rootY - wasAt.y, me.pos.z - wasAt.z).divideScalar(myDt);
            if (tmp3.lengthSq() < 6400) going.lerp(tmp3, Math.min(1, myDt * 14));
            wasAt.set(me.pos.x, rootY, me.pos.z);
            if (!sundered.on) stumpWant = 0;
            if (act?.kind !== 'blink' || act.went) blinkK = Math.max(0, blinkK - myDt * 7);
            stumpY += (stumpWant - stumpY) * Math.min(1, myDt * 9);
            pose(myDt, wild ? 'fight' : 'ally');
            // (and what he is cut off by goes where he has gone)
            { const L = liveHalf(); if (L) { body.root.updateMatrixWorld(true); placeLive(L); if (sundered.mendFrom >= 0) rejoin(myDt); } }
            if (has('RHand')) drawSweep(); else { sweep.visible = false; trail.length = 0; }
            markFrame(myDt);
          }
          carry(); juggleFrame(myDt); spikedFrame(myDt);
          // the felled summoner: the ritual is void, and he goes back into the shadow
          if (wild && player.felled) { phase = 'depart'; t = 0; act = null; air2 = null; slide.on = false; letGo(); dropJuggle(); me.alive = false; entities.remove(me); hud?.show(false); say('void', { p: me.pos }); }
          wantDark = wild ? 0.46 + 0.14 * (1 - life / LIFE) : 0; wantHush = wild ? 0.55 : 0.05;
          // (the bar fills again as his body does, not before)
          lifeHold = Math.max(0, lifeHold - realDt);
          if (lifeHold <= 0 || life < lifeShown) lifeShown += (life - lifeShown) * Math.min(1, realDt * 6);
          if (wild) { hud?.life(clamp(lifeShown / LIFE, 0, 1)); hud?.known(adapt.known); }
        }
        if (player.felled) { wantDark = Math.max(wantDark, 0.75); wantLock = true; }
      } else if (phase === 'fall') fallFrame(realDt, (o) => { wantDark = o.dark; wantHush = o.hush; wantLock = o.lock; wantView = o.view; worldPace = o.pace; });
      else if (phase === 'depart' || phase === 'dismiss') {
        const k = clamp((t - (phase === 'depart' ? 1.4 : 0.2)) / 2.4, 0, 1);
        if (phase === 'depart' && t < 1.4) pose(realDt, 'still');
        if (k > 0 && !pool.visible) { layPool(me.pos, me.pos, 8); pool.visible = true; poolOwn.uTrail.value = 0; poolOwn.uFeet.value = 0; say('sink', { p: me.pos }); }
        poolOwn.uPower.value = Math.min(1, k * 4) * (1 - smooth(t, 4.2, 5)); poolOwn.uR.value = 4.5 * Math.min(1, k * 3); poolOwn.uStir.value = 1;
        emergeY = -me.height * 1.1 * ease(k); emerge = ground(me.pos.x, me.pos.z) + 0.04;
        if (k > 0) pose(realDt, 'still');
        wheelShown = 1 - smooth(k, 0.55, 1);
        inkK = smooth(k, 0, 0.4);
        wantDark = phase === 'depart' ? 0.7 * (1 - smooth(t, 3, 6)) : 0; wantHush = phase === 'depart' ? 0.7 * (1 - smooth(t, 3.5, 6.5)) : 0;
        if (player.felled) wantLock = true;
        if (t > (phase === 'dismiss' ? 3.2 : 6.6)) { phase = 'idle'; pool.visible = false; body.root.visible = false; body.wheel.visible = false; emergeY = 0; emerge = -1e4; inkK = 0; cool = 1; restoreWind(); }
      }

      // what it all does to the world and the eye
      dark += (wantDark - dark) * Math.min(1, realDt * (wantDark > dark ? 2.2 : 0.8));
      hush += (wantHush - hush) * Math.min(1, realDt * 1.5);
      signK += ((wantSign ? 1 : 0) - signK) * Math.min(1, realDt * (wantSign ? 7 : 3));
      lockK = wantLock;
      // (walking through the Shrine: the eye is taken for it, where it can be)
      if ((march.on || march.hold > 0) && marchCam(realDt)) wantView = 1;
      else if (cam.live) { cam.live = false; view.k = 0; view.loose = false; }
      viewWant = wantView;
      view.k += (viewWant - view.k) * Math.min(1, realDt * (viewWant > view.k ? 6 : 2.2));
      if (view.k < 0.002) view.k = 0;
      if (phase !== 'ritual') fovK = Math.max(0, fovK - realDt * 2);
      white = Math.max(0, white - realDt * 3);
      // (walking through the Shrine: the world all but stopped, and the day gone to black and a dark red)
      if (march.k > 0) { const deep = MARCH.pace - (MARCH.pace - 0.11) * march.last; worldPace = Math.min(worldPace, 1 - (1 - deep) * march.k); dark = Math.max(dark, 0.86 * march.k); }
      pace = Math.min(worldPace, slow > 0 ? 0.08 : 1);
      // (grey, a little blue: the colour gone out of the day, and much of its light)
      tint[0] = 0.27; tint[1] = 0.28; tint[2] = 0.34; tint[3] = phase === 'fight' ? 0.3 : 0.16;
      if (march.k > 0) { const m = march.k; tint[0] += (0.34 - tint[0]) * m; tint[1] += (0.015 - tint[1]) * m; tint[2] += (0.03 - tint[2]) * m; tint[3] += (0.1 - tint[3]) * m; }
      dress(realDt);
      closeWounds(dt); closeStains(dt); closeHole(dt); eraseFrame(dt);
      // (brought down, sent back or cleared while in two: whole at once)
      if (gaveLife && phase === 'idle') { gaveLife = false; if (player.most === 300) player.most = 100; }
      if (sundered.on && phase !== 'fight' && phase !== 'ally') unsunder();
      // (and whoever he had in the air is let go; he is on the ground)
      if (phase !== 'fight' && phase !== 'ally') { dropJuggle(); spiked.who = null; if (aloft) { aloft = false; rootY = ground(me.pos.x, me.pos.z); } }
      // (what he has thrown and what he has split goes on, whatever he is doing; and the shadows he has left go out)
      if (rush.on) rushFrame(realDt);
      waveFrame(dt); scarFrame(); instantFrame(realDt); ghostFrame(dt, realDt);
      if (phase !== 'fight' && phase !== 'ally') { if (marking || marks.some((m) => m.on)) marksOff(); }
      if (body && me.alive) { tmp.copy(me.pos); }
    },
  };

  // ---- the summoning, after the last word ----
  function summonFrame(dt, set) {
    const o = { dark: 0.86, hush: 0.85, sign: t < BEAT.rise ? 1 : 0, lock: t < BEAT.free, view: t < BEAT.free - 0.5 ? 1 : 0, pace: 1 };
    const f = tmp.set(spawn.x - caster.x, 0, spawn.z - caster.z).normalize(), away = Math.atan2(f.x, f.z);
    // the shadow runs out from their feet to the place, and pools there
    poolOwn.uPower.value = 1; poolOwn.uStir.value = 1;
    poolOwn.uTrail.value = ease(t / 0.8); poolOwn.uR.value = 2 + 9 * ease((t - 0.3) / 1.4) + 1.2 * Math.sin(t * 2);
    poolOwn.uFeet.value = 2.8 * (1 - smooth(t, BEAT.arrive, BEAT.arrive + 1.5));
    if (t > BEAT.arrive) { poolOwn.uR.value *= 1 - ease((t - BEAT.arrive) / 1.6); poolOwn.uTrail.value = 1 - ease((t - BEAT.arrive) / 0.8); poolOwn.uPower.value = 1 - smooth(t, BEAT.arrive + 1, BEAT.arrive + 2.4); }
    // the wind gets up, the grass leans in toward the pool; the ground shakes harder and harder
    U.uWind.value.z = lerp(U.uWind.value.z, t < BEAT.still ? 2.2 : 0.05, Math.min(1, dt * 2));
    U.uPush.value[0].set(spawn.x, spawn.z, 16 + 6 * Math.sin(t), t < BEAT.still ? -1.6 : 0); pushT = 0;
    if (t < BEAT.still) shake = Math.max(shake, 0.12 + 0.35 * smooth(t, 0, BEAT.risen));
    lift(dt, true, t < BEAT.still ? 1 : 0);
    // the wheel: made over the pool out of shadow, and turned once
    if (t >= BEAT.wheel && step < 10) { step = 10; say('wheel', { p: spawn }); manifest(spawn, away, 'wild'); emergeY = -me.height * 1.08; emerge = spawn.y + 0.05; wheelShown = 0; inkK = 1; }
    if (t >= BEAT.wheel) {
      wheelShown = ease((t - BEAT.wheel) / 1.1);
      if (t >= BEAT.wheel + 1.0 && step < 11) { step = 11; wheelWant += TAU / 8; say('turn', { p: spawn, level: 0, first: true }); haloT = 0; }
    }
    // he rises out of it, his back to them, shadow running off him
    if (t >= BEAT.rise && step < 12) { step = 12; say('rise', { p: spawn }); }
    if (t >= BEAT.rise) {
      const k = ease((t - BEAT.rise) / (BEAT.risen - BEAT.rise));
      emergeY = -me.height * 1.08 * (1 - k);
      inkK = 1 - smooth(t, BEAT.rise + 0.8, BEAT.still + 1.2);
      if (Math.random() < 50 * dt * (1 - k * 0.6)) { const a = Math.random() * TAU; fx.spawn({ kind: Math.random() < 0.6 ? 4 : 2, x: spawn.x + Math.cos(a) * 1.4, y: spawn.y + 0.2 + Math.random() * me.height * k, z: spawn.z + Math.sin(a) * 1.4, vx: rnd(0.3), vy: -0.6 - Math.random(), vz: rnd(0.3), life: 1.4, size: [0.06, 0.04], colour: [0.015, 0.012, 0.02], alpha: 0.35, grav: -3, drag: 0.6, spin: rnd(4) }); }
    }
    // then all stops: he turns his head toward them, and then the rest of him
    let mode = 'still';
    if (t >= BEAT.still) {
      o.hush = 1; o.pace = t < BEAT.arrive ? 0.12 : 1;
      if (step < 13) { step = 13; say('hush'); }
      const turnHead = ease((t - BEAT.still - 0.2) / 0.7), turnBody = ease((t - BEAT.still - 0.8) / 1.0);
      yaw = away + Math.PI * turnBody;
      lookYaw = wrap(Math.PI * turnHead * (1 - turnBody)) * 0.62;
    }
    if (body) {
      if (t >= BEAT.wheel) { stand(dt, mode); act = null; poseStill(dt); }
    }
    // and arrives: his stance, his foot down, and the ground goes out from under it all
    if (t >= BEAT.arrive && step < 14) {
      step = 14; emergeY = 0; inkK = 0; emerge = -1e4;
      const p = V(spawn.x, ground(spawn.x, spawn.z), spawn.z);
      say('arrive', { p });
      dropStones(p);
      ruinAt(p, 12, 1.4, 3.4);
      entities.harm({ kind: 'shock', at: p, r: 16, amount: 6, push: 14, lift: 5, from: { faction: 'wild', alive: true } });
      burstAt(p, 1.2, world.ground(p.x, p.z) < world.water);
      inkFor = 0.1; white = 0.1; shake = 2.2; punch = 1.2;
      for (const tr of world.trees) if (tr && Math.hypot(tr.x - p.x, tr.z - p.z) < 45) { tr.shake = 1; world.treeChanged(tr); }
      me.alive = true; entities.add(me);
      begin('howl');
      hud?.quiet(); hud?.show(true); hud?.life(1); hud?.known([]);
      restoreWind();
    }
    if (t >= BEAT.arrive) { o.dark = 0.6; o.hush = 0.6; }
    // (the words go as he comes up, the last of them, his name, last of all)
    if (t >= BEAT.wheel && step2 < 1) { step2 = 1; hud?.words(WORDS, 4, 3); }
    if (t >= BEAT.rise + 1.2 && step2 < 2) { step2 = 2; hud?.quiet(); }
    // the eye: from behind them as it spreads; up at the wheel; up at him as he rises; in at him as he turns; and back behind them
    const n = t < BEAT.wheel ? 0 : t < BEAT.rise ? 1 : t < BEAT.still ? 2 : t < BEAT.arrive ? 3 : 4;
    const k = n === 1 ? (t - BEAT.wheel) / (BEAT.rise - BEAT.wheel) : n === 2 ? ease((t - BEAT.rise) / (BEAT.risen - BEAT.rise)) : n === 3 ? ease((t - BEAT.still) / (BEAT.arrive - BEAT.still)) : 0;
    shotAt(n, k);
    if (n !== shot) { shot = n; view.cut = true; }
    if (t >= BEAT.free) { phase = 'fight'; t = 0; }
    set(o);
  }
  function poseStill(dt) {
    // (risen: upright, arms hanging, head bowed, until he looks up)
    P.hips = [0, 0, 0]; P.spine = [3, 0, 0]; P.chest = [2, 0, 0]; P.upper = [4, 0, 0];
    const up = smooth(t, BEAT.still - 0.3, BEAT.still + 0.6);
    P.neck = [lerp(30, 14, up), lookYaw * 40, 0]; P.head = [lerp(18, -10, up), lookYaw * 40, 0];
    P.armL = { at: [0.43, 0.84, 0.06], bend: [0.4, -0.2, -1] }; P.armR = { at: [-0.43, 0.84, 0.08], bend: [-0.4, -0.2, -1] };
    if (t > BEAT.arrive - 0.5) { const s = smooth(t, BEAT.arrive - 0.5, BEAT.arrive); P.hips[1] -= 0.12 * s; P.spine[0] += 8 * s; P.armL.at = [0.4, lerp(0.84, 1.1, s), lerp(0.06, 0.36, s)]; P.armR.at = [-0.36, lerp(0.84, 1.06, s), lerp(0.08, 0.44, s)]; }
    const L = left(V());
    P.at.set(me.pos.x, rootY + emergeY, me.pos.z); P.yaw = yaw;
    for (const f of feet) { f.at.copy(me.pos).addScaledVector(L, f.k * 0.16 * S); f.at.y = ground(f.at.x, f.at.z); }
    P.legL = { at: feet[0].at.clone().setY(feet[0].at.y + 0.095 * S + emergeY), bend: [0.12, 0, 1] };
    P.legR = { at: feet[1].at.clone().setY(feet[1].at.y + 0.095 * S + emergeY), bend: [-0.12, 0, 1] };
    SOFT.on = false; soften(0);
    body.pose(P);
    body.blade(blade0, blade1); body.on('LHand', V(1.08, 1.53, -0.03), fistL);
  }
  // ---- tamed: he comes up at their side, quickly, out of a small shadow ----
  function riseFrame(dt, set) {
    const o = { dark: 0.12 * (1 - smooth(t, 1.5, 2.6)), hush: 0.2 * (1 - smooth(t, 1.5, 2.6)), sign: t < 0.8 ? 1 : 0, lock: false };
    if (step < 10) { step = 10; manifest(spawn, casterYaw.v, 'ally'); emergeY = -me.height * 1.08; emerge = spawn.y + 0.05; wheelShown = 0; inkK = 1; say('allyRise', { p: spawn }); }
    poolOwn.uPower.value = 1 - smooth(t, 2.0, 2.8); poolOwn.uTrail.value = ease(t / 0.4); poolOwn.uR.value = 3.2 * ease(t / 0.5); poolOwn.uFeet.value = 1.4 * (1 - smooth(t, 0.5, 1.2)); poolOwn.uStir.value = 1;
    const k = ease((t - 0.3) / 1.4);
    emergeY = -me.height * 1.08 * (1 - k); inkK = 1 - smooth(t, 1.0, 2.0);
    wheelShown = ease((t - 0.9) / 0.8);
    yaw = walker.yaw;
    stand(dt, 'still'); poseStill(dt);
    if (t > 1.9 && step < 11) { step = 11; wheelWant += TAU / 8; haloT = 0; say('turn', { p: spawn, level: 0, first: true }); }
    if (t > 1.3) hud?.quiet();
    if (t > 2.2) { phase = 'ally'; t = 0; emergeY = 0; emerge = -1e4; inkK = 0; me.alive = true; entities.add(me); pool.visible = false; }
    set(o);
  }
  // ---- brought down: he staggers, goes to one knee, the wheel spins and stops dead, and he goes into shadow ----
  function fallFrame(dt, set) {
    // (tamed, brought down by another: he goes, and the world is not stopped for it)
    const o = wild && !slain ? { dark: 0.55 * (1 - smooth(t, 5, 9.5)), hush: 0.9 * (1 - smooth(t, 6, 10.5)), lock: t > 0.2 && t < 6.2, view: t > 0.25 && t < 5.8 ? 1 : 0, pace: t < 1.0 ? 0.35 : 1 } : { dark: 0, hush: 0, lock: false, view: 0, pace: 1 };
    const L = left(V()), F = fwd(V());
    if (ashen) {
      // Burnt through: he stands as he was struck, arched back from it, black; and is ash, all of him at once, the
      // wind taking it, embers going up out of where he was. The wheel does not turn. Nothing is left to keep.
      vel.set(0, 0, 0); stand(dt, 'still'); lookYaw *= 0.9;
      const s2 = smooth(t, 0, 0.28);
      P.spine[0] -= 22 * s2; P.neck[0] -= 14 * s2; P.head[0] -= 24 * s2; P.armL.at = [0.8, 1.2 + 0.2 * s2, -0.12]; P.armR.at = [-0.8, 1.15 + 0.2 * s2, -0.12];
      P.at.set(me.pos.x, rootY, me.pos.z); P.yaw = yaw;
      const ank2 = (i) => { const f = feet[i]; return f.at.clone().setY(f.at.y + 0.095 * S); };
      P.legL = { at: ank2(0), bend: [0.12, 0, 1] }; P.legR = { at: ank2(1), bend: [-0.12, 0, 1] };
      if (body) { body.pose(P); body.blade(blade0, blade1); }
      burn = 1; gone = smooth(t, 0.35, 2.3); wheelShown = 1 - smooth(t, 0.9, 2.1);
      if (t < 2.6 && body) {
        const live = 1 - smooth(t, 1.8, 2.6), n = 190 * dt * live;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) {
          const y = me.pos.y + me.height * Math.random(), r = Math.random(), x = me.pos.x + rnd(1.1), z = me.pos.z + rnd(1.1);
          if (r < 0.5) fx.spawn({ kind: 2, x, y, z, vx: 1.5 + rnd(1.2), vy: 0.6 + 1.6 * Math.random(), vz: rnd(1.2), life: 1.6 + 1.6 * Math.random(), size: [0.3, 1.3], colour: [0.13, 0.12, 0.12], alpha: 0.7, drag: 0.8, grav: -0.5 });
          else if (r < 0.8) fx.spawn({ kind: 4, x, y, z, vx: 2 + rnd(2), vy: rnd(1.5), vz: rnd(2), life: 1.8 + 1.5 * Math.random(), size: [0.05 + 0.08 * Math.random(), 0.08], colour: [0.09, 0.08, 0.08], grav: -1.2, drag: 0.7, rot: Math.random() * 6.3, spin: rnd(9) });
          else fx.spawn({ kind: 1, x, y, z, vx: rnd(2.5), vy: 2 + 4 * Math.random(), vz: rnd(2.5), life: 0.6 + 0.9 * Math.random(), size: [0.06, 0.03], colour: [1.9, 0.8, 0.25], grav: -3, drag: 0.6 });
        }
      }
      if (t > 3.2) { phase = 'idle'; pool.visible = false; if (body) { body.root.visible = false; body.wheel.visible = false; } gone = 0; cool = 1; ashen = false; }
      set(o);
      return;
    }
    // (the eye: low, to his side, looking up at him on his knee)
    view.eye.copy(me.pos).addScaledVector(F, 7.5).addScaledVector(L, -5.5).setY(me.pos.y + 1.3); view.target.copy(me.pos).setY(me.pos.y + 3.2);
    view.eye.y = Math.max(view.eye.y, world.ground(view.eye.x, view.eye.z) + 0.4);
    if (ruin) { const way = tmp3.copy(view.eye).sub(view.target), far = way.length(), h = ruin.ray(view.target, way.divideScalar(far), far); if (h !== null) view.eye.copy(view.target).addScaledVector(way, Math.max(1.5, h - 0.5)); }
    const knee = smooth(t, 0.4, 1.6);
    vel.multiplyScalar(Math.exp(-dt * 4));
    stand(dt, 'still');
    lookYaw *= 0.9;
    P.neck[0] += 10; P.spine[0] += 4;
    if (t < 0.6) { P.spine[0] -= 14 * Math.sin(t / 0.6 * Math.PI); P.head[0] -= 20 * Math.sin(t / 0.6 * Math.PI); }
    kneelPose(P, knee);
    P.at.set(me.pos.x, rootY, me.pos.z); P.yaw = yaw;
    const ank = (i) => { const f = feet[i]; return f.at.clone().setY(f.at.y + 0.095 * S); };
    P.legL = { at: ank(0), bend: [0.12, 0, 1] }; P.legR = { at: P.kneelAt ?? ank(1), bend: [-0.12, 0, 1], pitch: P.kneelAt ? 55 : 0 };
    if (body) { body.pose(P); body.blade(blade0, blade1); }
    const once = (name, when) => { if (t > when && !beats.has(name)) { beats.add(name); return true; } return false; };
    if (once('kneel', 1.5)) { const p = V(blade1.x, ground(blade1.x, blade1.z), blade1.z); burstAt(p, 0.5); say('kneel', { p }); ruinAt(p, 4, 1.2, 1.4); }
    // the wheel: it spins, faster than it ever turned, and stops dead
    if (t > 1.8 && t < 3.6) { wheelWant += dt * 14 * (1 - smooth(t, 2.6, 3.6)); }
    if (once('halt', 3.6)) { wheelWant = Math.round(wheelAngle / (TAU / 8)) * (TAU / 8); wheelSpin = 0; wheelAngle = wheelWant; haloT = 0; adaptPow = 1; say('halt', { p: me.pos }); shake = Math.max(shake, 0.8); }
    if (once('spin', 1.85)) say('spin', { p: me.pos });
    // he goes into shadow from the feet up, as ash and dark
    gone = smooth(t, 4.0, 7.4);
    if (t > 3.8 && t < 7.6 && body) {
      const n = 60 * dt;
      for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const y = me.pos.y + me.height * (gone * 0.9 + Math.random() * 0.25), wisp = Math.random() < 0.12; fx.spawn({ kind: wisp ? 2 : 4, x: me.pos.x + rnd(1.3), y, z: me.pos.z + rnd(1.3), vx: rnd(0.8), vy: 1 + 2 * Math.random(), vz: rnd(0.8), life: 2.2 + Math.random(), size: wisp ? [0.3, 0.9] : [0.07, 0.05], colour: [0.02, 0.015, 0.03], alpha: wisp ? 0.22 : 0.6, grav: 0.4, drag: 0.5, spin: rnd(5) }); }
    }
    if (once('pool', 3.9)) { layPool(me.pos, me.pos, 8); pool.visible = true; poolOwn.uTrail.value = 0; poolOwn.uFeet.value = 0; say('dissolve', { p: me.pos }); }
    if (pool.visible) { poolOwn.uPower.value = smooth(t, 3.9, 4.6) * (1 - smooth(t, 7.5, 9)); poolOwn.uR.value = 4 + 2 * smooth(t, 4, 6); poolOwn.uStir.value = 1; }
    wheelShown = 1 - smooth(t, 5.5, 7.2);
    // subjugated: kept for good
    if (wild && (!slain || tookYours >= tookOthers) && once('end', 6.4)) {
      hud?.end(true);
      say('subjugated', { first: won }); won = false;
    }
    if (once('unend', 12.5)) hud?.end(false);
    if (t > 13) { phase = 'idle'; pool.visible = false; if (body) { body.root.visible = false; body.wheel.visible = false; } gone = 0; cool = 1; }
    if ((!wild || (slain && tookYours < tookOthers)) && t > 7.6) { phase = 'idle'; pool.visible = false; if (body) { body.root.visible = false; body.wheel.visible = false; } gone = 0; cool = 1; }
    set(o);
  }
  const beats = new Set();
  function restoreWind() { if (windWas !== null) { U.uWind.value.z = windWas; windWas = null; } }

  const rockThing = {
    get p() { return thrown.p; }, col: [0.9, 0.75, 0.55], big: 2,
    seize() { if (!thrown.on || thrown.held || thrown.caught) return false; thrown.caught = true; return true; },
    carry(p) { thrown.p.copy(p); thrown.v.set(0, 0, 0); },
    loose(way, speed) { thrown.caught = false; thrown.t = 0; if (way) { thrown.v.copy(way).normalize().multiplyScalar(Math.max(34, speed ?? 0)); thrown.v.y += 3; thrown.turned = true; } },
  };
  // ---- the slab he threw, on its way ----
  function flyRock(dt) {
    if (thrown.held) { slab.position.copy(fistL); slab.rotation.x += dt * 0.5; return; }
    // (held in a strand of the sky: it hangs there)
    if (thrown.caught) { slab.position.copy(thrown.p); slab.rotation.x += dt * 0.5; return; }
    thrown.t += dt;
    thrown.v.y -= 14 * dt;
    const hops = Math.max(1, Math.ceil(thrown.v.length() * dt / 0.8));
    for (let h = 0; h < hops && thrown.on; h++) {
      thrown.p.addScaledVector(thrown.v, dt / hops);
      const g = Math.max(world.ground(thrown.p.x, thrown.p.z), world.water);
      // (thrown back at him, it is he it lands on)
      const onMe = thrown.turned && reachOf(me, thrown.p) < 1.5;
      const struck = onMe || thrown.p.y < g + 0.6 || ruin?.touches(thrown.p, 1.2) || (!thrown.turned && entities.touches(thrown.p, 1.4, me, false)) || thrown.t > 5;
      if (struck) {
        thrown.on = false; slab.visible = false;
        const p = thrown.p.clone();
        if (onMe) takes({ kind: 'stone', amount: 520, at: p, dir: tmp3.copy(thrown.v).setY(0).normalize().clone(), push: 12, lift: 4, crush: 0.5 });
        thrown.turned = false;
        ruinAt(p, 6, 3.2, 1.8);
        strike('blow', p, 2.2, 30, 24, 8); strike('shock', p, 7, 8, 14, 5);
        burstAt(V(p.x, Math.max(g, p.y - 0.6), p.z), 0.6);
        for (let i = 0; i < 40; i++) fx.spawn({ kind: 4, x: p.x + rnd(1), y: p.y + rnd(0.5), z: p.z + rnd(1), vx: rnd(9), vy: 4 + 9 * Math.random(), vz: rnd(9), life: 1.8, size: [0.2, 0.25], colour: [0.42, 0.33, 0.24], grav: -16, drag: 0.3, spin: rnd(10) });
        say('rockHit', { p });
        impact(p, 0.7);
      }
    }
    slab.position.copy(thrown.p); slab.rotation.x += thrown.spin.x * dt; slab.rotation.y += thrown.spin.y * dt; slab.rotation.z += thrown.spin.z * dt;
    if (Math.random() < 20 * dt) fx.spawn({ kind: 2, x: thrown.p.x, y: thrown.p.y, z: thrown.p.z, life: 1, size: [0.6, 1.6], colour: [0.5, 0.44, 0.36], alpha: 0.3 });
  }
  /**
   * Where the world-cutting slash is going to go, drawn: arcs of the sheet, about where it is from. The chief of them
   * through whoever it is for; one nearer him and one further, fainter (level only). Drawn out from the side his blade
   * starts on as he makes ready; settled, it is whole, burns white, and a head of light runs down it and is at its end
   * as he cuts. Left off in the middle (he was struck out of it), it goes out.
   */
  function drawAim(realDt) {
    const k = act?.kind, mine = (k === 'worldcut' || k === 'flip') && wAim.on;
    if (!mine) { wAim.on = false; wAim.set = false; }
    wAim.show = mine ? Math.min(1, wAim.show + realDt * 7) : Math.max(0, wAim.show - realDt * 6);
    if (wAim.show <= 0) { aimLine.visible = false; return; }
    const A = wAim, p = aimGeo.attributes.position, eye = camera.position;
    const e1 = tmp.copy(A.d).multiplyScalar(Math.cos(A.half)).addScaledVector(A.eR, -Math.sin(A.half)), e2 = tmp2.copy(A.d).multiplyScalar(Math.sin(A.half)).addScaledVector(A.eR, Math.cos(A.half));
    const r0 = clamp(A.p0.distanceTo(A.c), 4, 90);
    for (let j = 0; j < AIM_S; j++) {
      const r = j === 0 ? r0 : A.tilted ? 0 : j === 1 ? Math.max(2.5, r0 * 0.5) : r0 + 16;
      for (let i = 0; i <= AIM_N; i++) {
        const a = (i / AIM_N) * A.half * 2, ca = Math.cos(a), sa = Math.sin(a), v = (j * (AIM_N + 1) + i) * 2;
        const dx = e1.x * ca + e2.x * sa, dy = e1.y * ca + e2.y * sa, dz = e1.z * ca + e2.z * sa;
        const x = A.c.x + dx * r, y = A.c.y + dy * r, z = A.c.z + dz * r;
        // (along it here, and across it as the eye sees it)
        const tx = -e1.x * sa + e2.x * ca, ty = -e1.y * sa + e2.y * ca, tz = -e1.z * sa + e2.z * ca;
        const vx = x - eye.x, vy = y - eye.y, vz = z - eye.z, far = Math.hypot(vx, vy, vz) || 1;
        let sx = ty * vz - tz * vy, sy = tz * vx - tx * vz, sz = tx * vy - ty * vx; const sl = Math.hypot(sx, sy, sz) || 1;
        const wide = r > 0 ? (0.035 + 0.02 * far) / sl : 0; sx *= wide; sy *= wide; sz *= wide;
        p.setXYZ(v, x - sx, y - sy, z - sz); p.setXYZ(v + 1, x + sx, y + sy, z + sz);
      }
    }
    p.needsUpdate = true; aimLine.visible = true;
    const u = aimMat.uniforms;
    u.uTrace.value = A.k * 1.04; u.uLock.value = A.set ? 1 : 0; u.uHead.value = A.set ? A.lit : -1;
    u.uPower.value = A.show * (A.set ? 1.5 + 1.2 * A.lit : 1.15);
  }
  function drawArc(k) {
    const R = arcReach, inner = R * (0.55 + 0.4 * smooth(k, 0, 0.5)), p = arcGeo.attributes.position;
    for (let i = 0; i <= ARC_N; i++) {
      const a = (i / ARC_N) * arcHalf * 2, cx = Math.cos(a), sx = Math.sin(a);
      const dx = arcA.x * cx + arcB.x * sx, dy = arcA.y * cx + arcB.y * sx, dz = arcA.z * cx + arcB.z * sx;
      p.setXYZ(i * 2, arcC.x + dx * inner, arcC.y + dy * inner, arcC.z + dz * inner); p.setXYZ(i * 2 + 1, arcC.x + dx * R, arcC.y + dy * R, arcC.z + dz * R);
    }
    p.needsUpdate = true; arc.visible = true;
    arc.material.uniforms.uPower.value = (1 - smooth(k, 0.04, 0.9)) * 2.6;
  }
  function drawSweep() {
    const k = act?.kind, on = (BLADED.has(k) && (k !== 'aerial' || act.st === 'cut' || act.st === 'spike')) || (k === 'leap' && act.landed);
    if (!on) { sweep.visible = false; trail.length = 0; return; }
    trail.push([blade0.clone().lerp(blade1, 0.2), blade1.clone()]);
    if (trail.length > SWEEP) trail.shift();
    if (trail.length < 2) return;
    const p = swGeo.attributes.position;
    for (let i = 0; i < SWEEP; i++) { const e = trail[Math.max(0, trail.length - SWEEP + i)] ?? trail[0]; p.setXYZ(i * 2, e[0].x, e[0].y, e[0].z); p.setXYZ(i * 2 + 1, e[1].x, e[1].y, e[1].z); }
    p.needsUpdate = true;
    const speed = trail.length > 1 ? trail[trail.length - 1][1].distanceTo(trail[trail.length - 2][1]) : 0;
    sweep.visible = speed > 0.12; sweep.material.uniforms.uPower.value = Math.min(1.4, speed * 1.6);
  }
  return api;
}

/**
 * The Ten Shadows, as the spell has it: two of him, one shape. The wild one is the ritual; the other is theirs, once
 * the wild one has been brought down. Which the button calls is which they have chosen (`=` again with it in hand, or
 * Settings): at their side, or the ritual. Both can be out at once, and then theirs fights the wild one.
 * What they do to the world and the eye is the stronger of the two; whatever is asked of "him" (his life, what he has
 * learned, where he is) is asked of the wild one, if he is there.
 */
export function createMahoraga(o) {
  // (his shape, worked out away from the page as soon as the meadow is up: once, for both)
  const shape = new Promise((resolve) => {
    try {
      const w = new Worker(new URL('./mahoraga-worker.js', import.meta.url), { type: 'module' });
      w.onmessage = (e) => { resolve(e.data); w.terminate(); };
      w.onerror = (e) => { console.warn('worked out on the page instead:', e.message); w.terminate(); setTimeout(() => resolve(null), 0); };
      setTimeout(() => w.postMessage(0), 600);
    } catch { setTimeout(() => resolve(null), 600); }
  });
  const wildOne = createShikigami({ ...o, role: 'wild', shape }), allyOne = createShikigami({ ...o, role: 'ally', shape });
  const both = [wildOne, allyOne];
  const asAlly = () => Boolean(kept.tamed) && !kept.ritual;
  // (the one the button is for: the one whose words are being said; else the one they have chosen)
  const active = () => both.find((m) => m.phase === 'ritual') ?? (asAlly() ? allyOne : wildOne);
  const most = (k) => Math.max(wildOne[k], allyOne[k]);
  const say = (what, x = {}) => o.heard?.('mahoraga', { what, ...x });
  return {
    wild: wildOne, ally: allyOne,
    get entity() { return wildOne.entity; }, get adapt() { return wildOne.adapt; },
    get phase() { return active().phase; },
    get ready() { return wildOne.ready && allyOne.ready; }, whenReady: Promise.all([wildOne.whenReady, allyOne.whenReady]),
    get tamed() { return Boolean(kept.tamed); }, set tamed(v) { kept.tamed = Boolean(v); if (!v) kept.ritual = false; keep(); },
    get ritual() { return Boolean(kept.ritual); }, set ritual(v) { kept.ritual = Boolean(v); keep(); },
    /** Once he is theirs: his coming as theirs, or the ritual fought again (not while words are being said). */
    toggle() { if (!kept.tamed || both.some((m) => m.phase === 'ritual')) return false; kept.ritual = !kept.ritual; keep(); say('order', {}); return true; },
    /** What the spell is called where it is shown; and what pressing its key again would do, for whoever has not found it out. */
    get label() { return !kept.tamed ? 'Mahoraga' : kept.ritual ? 'Mahoraga · the ritual' : 'Mahoraga · at your side'; },
    get tip() {
      if (!kept.tamed) return 'Hold through the four lines to call him';
      if (kept.ritual) return allyOne.phase === 'ally' ? 'Hold: the ritual, and yours will fight it · right button: yours' : 'Hold: the ritual, untamed · right button: at your side';
      return allyOne.phase === 'ally' ? 'Click: he strikes where you aim · hold: he goes · right button: the ritual' : 'Hold: he comes to your side · right button: the ritual, untamed';
    },
    get busy() { return both.some((m) => m.busy); },
    get debug() { return wildOne.debug; },
    get life() { return wildOne.life; },
    get charge() { return most('charge'); }, get sign() { return most('sign'); },
    get locked() { return wildOne.locked || allyOne.locked; },
    get pace() { return Math.min(wildOne.pace, allyOne.pace); }, get fov() { return wildOne.fov + allyOne.fov; }, get shake() { return wildOne.shake + allyOne.shake; },
    get post() { return wildOne.post.on ? wildOne.post : allyOne.post; }, get blur() { return most('blur'); },
    get drain() { const a = wildOne.drain, b = allyOne.drain; return a !== 0 ? a : b; }, get drainAt() { return wildOne.drain !== 0 ? wildOne.drainAt : allyOne.drainAt; },
    get dark() { return most('dark'); }, get tint() { return (wildOne.dark >= allyOne.dark ? wildOne : allyOne).tint; }, get gloom() { return most('gloom'); }, get white() { return most('white'); },
    get ink() { return wildOne.ink || allyOne.ink; },
    get shockP() { return most('shockP'); }, get shockR() { return (wildOne.shockP >= allyOne.shockP ? wildOne : allyOne).shockR; }, get centre() { return (wildOne.shockP >= allyOne.shockP ? wildOne : allyOne).centre; },
    get hush() { return most('hush'); }, get near() { return most('near'); }, get presence() { return most('presence'); },
    get at() { return wildOne.entity.alive || wildOne.busy ? wildOne.at : allyOne.at; },
    get view() { return wildOne.view.k >= allyOne.view.k ? wildOne.view : allyOne.view; },
    hold(...a) { active().hold(...a); },
    cancel() { for (const m of both) m.cancel(); },
    clear() { for (const m of both) m.clear(); },
    attach(spells) { for (const m of both) m.attach(spells); },
    sunder(sheet, kind, amount) { return wildOne.entity.alive ? wildOne.sunder(sheet, kind, amount) : false; },
    gash(a, b, deep, kind) { if (wildOne.entity.alive) wildOne.gash(a, b, deep, kind); },
    slashed(sheet) { return wildOne.entity.alive ? wildOne.slashed(sheet) : false; },
    shrine(C, R) { if (wildOne.entity.alive) wildOne.shrine(C, R); },
    domainAt(C, R) { if (wildOne.entity.alive) wildOne.domainAt(C, R); },
    blueAt(p, k) { if (wildOne.entity.alive) wildOne.blueAt(p, k); },
    erasing(C, r) { if (wildOne.entity.alive || wildOne.phase === 'fall') wildOne.erasing(C, r); },
    get holeOpen() { return wildOne.holeOpen; },
    get pieces() { return wildOne.pieces; },
    get seen() { return wildOne.seen; },
    harm(...a) { if (wildOne.entity.alive) wildOne.harm(...a); },
    drawn(...a) { if (wildOne.entity.alive) wildOne.drawn(...a); },
    get rock() { return wildOne.rock; },
    get marching() { return wildOne.marching; },
    marks() { return wildOne.entity.alive ? wildOne.marks() : []; },
    get sundered() { return wildOne.sundered; },
    warm() {},
    /** What is shown of him over the view, painted once while the game loads. */
    warmHud(on) { sharedHud?.warm(on); },
    update(dt, realDt) { for (const m of both) m.update(dt, realDt); },
  };
}
