// Red and Blue: the two opposites, each on its own.
//
// Red (Reversal) throws everything off. Pressed, a cone of it bursts out along the look: what is built is torn and
// thrown, the trees in it go over, the rival is thrown back through the air, what is flying in it is turned away; and
// its instant is drawn as impact frames. The other button: a small red light loosed far along the look, very fast,
// that turns after the rival as Zoltraak's shots do (if the rival was near the middle of the look as it went), and where
// it strikes, Red's cone bursts out again, on along the way it was going (an impact frame there too).
//
// Blue (Lapse) draws everything in. Pressed, it opens where the look meets something (or some way out along it) and
// stays five seconds, great and dark: loose stones, trees torn up, all go round it; spells in the air are drawn into it and are gone
// there (Red's light too, and then they are one); the rival is dragged toward it. The other button, held: the look draws a way through the air (shown as a
// line of blue motes); let go, Blue goes along it (opened at its start if there was none).
//
// Red meets Blue (the cone reaches it, or the red light passes through it): the two are one, and purple. The greatest
// impact frames, the world all but stopped for an instant, a burst that tears all round it apart, and out of it a
// Hollow Purple swells out of the place where they met, a sphere in which nothing is left, and is gone.
//
// Limitless (asked for: "rework rouge et bleu de gojo", then "tu peux meme faire un sort Limitless, combinant rouge et
// bleu et leurs utilisations, hold et click sorts differents, ce qui fait 4 sorts en un"): the two are one spell of
// whoever plays now (spells.js), each button a click and a hold, and what is above is what the rival still casts.
//   Blue clicked   `tug`: it opens a moment where the look is, and whoever is fought near it is drawn to before whoever
//                  cast it; with no one there, they are drawn to it themselves (`step`: spells.js moves them)
//   Blue held      `blue` then `feed` each frame: its greatest. It grows, is carried after the look, bends the view
//                  about it, wears a turning ring, draws harder and crushes what is at its heart; `implode` as it is let go
//   Red clicked    `red`: the cone, as it was
//   Red held       `gather` each frame: a small light, very bright, at the staff; `shoot(from, dir, charge)` as it is let
//                  go: where it strikes, all round it is thrown off, the wider and the harder the longer it was gathered
//   in hand        `guard`: what is thrown at whoever holds it slows as it nears them, and stops
import * as THREE from 'three';
import { createPurple } from './purple.js';

/** Red's cone: how far it reaches (m), how wide (half its angle, rad), how long before another (s). */
const RED_RANGE = 22, RED_HALF = 0.42, RED_WAIT = 0.7;
/** Red's light (the other button): how fast (m/s), how far (m), how wide it bursts (m), how long before another (s). */
const SHOT_SPEED = 100, SHOT_RANGE = 220, SHOT_BURST = 4, SHOT_WAIT = 0.8;
/** Red's light turning after the rival (as Zoltraak's shots): at first (rad/s), and more each second; straight in after so long (s) or so near (m). Its cone where it strikes: how far (m), how wide. */
const TURN = 3, TURN_MORE = 14, LONGEST = 2.2, CLOSE = 8, HIT_RANGE = 15, HIT_HALF = 0.5;
/** Blue: how long it stays (s), how big (m), how far it takes stones and trees (m), how far it draws spells and the rival (m), how fast it goes along a drawn way (m/s). */
const BLUE_LIFE = 5, BLUE_R = 2.2, BLUE_REACH = 18, BLUE_PULL = 30, BLUE_SPEED = 16;
/** The purple of the two made one: how wide it swells (m). */
const BLOOM_R = 9;
/** Blue held, its greatest: how long to it (s), how long it can be held, how fast it is carried after the look (m/s); then how big it is, how far it takes stones, how far it draws spells and whoever is fought; what its heart takes each half second (least, most), and what its shutting takes. */
const BLUE_GROW = 2.6, BLUE_HELD = 6, BLUE_CARRY = 20, BLUE_R2 = 3.8, BLUE_REACH2 = 27, BLUE_PULL2 = 48, BLUE_CRUSH = [4, 13], BLUE_SHUT = [18, 46];
/** Blue clicked: how far from where it opens it takes whoever is fought (m), how long it draws (s), how fast (m/s), what it takes. */
const TUG = { reach: 13, lasts: 0.5, speed: 34, hurt: 9 };
/** Red held: its burst from least to greatest: how wide (m), what it takes, how hard it throws (m/s). Twice Blue's, and more. */
const RED_WIDE = [5, 22], RED_HURT = [18, 96], RED_THROW = [24, 62];
const mix = (a, k) => a[0] + (a[1] - a[0]) * k;

export function createGojo({ air, world, fx, ruin, scene, heard }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = fx.rnd, U = air.uniforms;
  const hollow = createPurple({ air, world, fx, ruin, scene, heard });
  const geo = new THREE.IcosahedronGeometry(1, 4);
  // A light that is a ball: white where it faces the eye, coloured to its rim, stirring.
  const ballMat = (core, rim, back) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: back ? THREE.BackSide : THREE.FrontSide,
    uniforms: { uNow: U.uNow, uCore: { value: V(...core) }, uRim: { value: V(...rim) }, uOn: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vW; varying vec3 vL; varying vec3 vC; varying float vR;
      void main() { vL = position; vC = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vR = length(modelMatrix[0].xyz); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `uniform float uNow; uniform vec3 uCore; uniform vec3 uRim; uniform float uOn; varying vec3 vN; varying vec3 vW; varying vec3 vL; varying vec3 vC; varying float vR;
      void main() {
        float f = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
        ${back ? 'gl_FragColor = vec4(uRim * pow(f, 3.0) * 0.6 * uOn * smoothstep(0.6, 1.05, distance(cameraPosition, vC) / vR), 1.0);' : `
        float n = 0.5 + 0.5 * sin(vL.x * 7.0 + uNow * 9.0) * sin(vL.y * 6.0 - uNow * 7.0) * sin(vL.z * 8.0 + uNow * 5.0);
        vec3 c = mix(uRim, uCore, smoothstep(0.25, 0.95, f + 0.3 * (n - 0.5)));
        gl_FragColor = vec4(c * (0.35 + 0.65 * f) * uOn * mix(0.12, 1.0, smoothstep(1.15, 2.6, distance(cameraPosition, vC) / vR)), 1.0);`}
      }`,
  });
  const ball = (core, rim) => {
    const g = new THREE.Group(), c = new THREE.Mesh(geo, ballMat(core, rim, false)), h = new THREE.Mesh(geo, ballMat(core, rim, true));
    h.scale.setScalar(2.2); c.renderOrder = 10; h.renderOrder = 9; g.add(c, h); g.visible = false;
    g.frustumCulled = c.frustumCulled = h.frustumCulled = false; scene.add(g);
    return { set(p, r, on) { g.visible = on > 0.004; if (!g.visible) return; g.position.copy(p); g.scale.setScalar(r); c.material.uniforms.uOn.value = on; h.material.uniforms.uOn.value = on; } };
  };
  const blueBall = ball([1.3, 2.4, 4.8], [0.05, 0.25, 3.2]);
  const redBalls = [0, 1, 2, 3].map(() => ball([4.6, 2.4, 2.0], [3.0, 0.1, 0.06]));

  const hooks = { rival: null, bolts: null, target: null, sigils: null };
  const blue = { on: false, p: V(), t: 0, path: null, s: 0, born: 0, k: 0, held: 0, fed: false, want: V() };
  const tug = { on: false, p: V(), to: V(), t: 0 }, orb = { p: V(), k: 0, on: 0 }, shock = { at: V(), r: 0, p: 0, t: 9, far: 0, k: 0 }, inf = { p: V(), on: 0 };
  const shell = { at: V(), t: 9, r: 1 }, way = V();
  let hasWay = false, lens = 0, lensR = BLUE_R, warmed = 0;
  const blueTug = ball([2.2, 3.2, 4.6], [0.1, 0.3, 2.8]), tipBall = ball([5.2, 2.2, 1.6], [3.4, 0.12, 0.05]);
  // (Blue's ring, turning about it: a flat thing that faces the eye. Red's light at the staff: a star of it. Red's burst: a shell of light that runs out.)
  const flat = new THREE.PlaneGeometry(2, 2);
  const flatMat = (frag) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uNow: U.uNow, uOn: { value: 0 }, uK: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vQ; void main() { vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uNow; uniform float uOn; uniform float uK; varying vec2 vQ; void main() { float r = length(vQ), a = atan(vQ.y, vQ.x); ${frag} }` });
  const ring = new THREE.Mesh(flat, flatMat(/* glsl */ `
      float turn = uNow * (2.2 + 4.5 * uK), s1 = 0.5 + 0.5 * sin(a * 3.0 + r * 17.0 - turn * 2.0), s2 = 0.5 + 0.5 * sin(a * 7.0 - r * 9.0 + turn), s3 = 0.5 + 0.5 * sin(a * 13.0 + r * 31.0 - turn * 3.0);
      float band = smoothstep(0.30, 0.44, r) * (1.0 - smoothstep(0.58, 0.97, r));
      float inner = exp(-pow((r - 0.37) / 0.03, 2.0)), outer = exp(-pow((r - 0.9) / 0.018, 2.0)) * (0.35 + 0.4 * s2);
      float v = band * (0.16 + 0.95 * s1 * (0.35 + 0.65 * s2) + 0.25 * s3 * s1) + inner * 1.5 + outer;
      vec3 c = mix(vec3(0.03, 0.2, 1.9), vec3(0.9, 1.9, 3.4), s1 * s2) + vec3(0.7, 1.3, 2.4) * inner;
      gl_FragColor = vec4(c * v * uOn, 1.0);`));
  const flare = new THREE.Mesh(flat, flatMat(/* glsl */ `
      float core = exp(-r * r * 46.0), beat = 0.85 + 0.15 * sin(uNow * 70.0);
      float star = exp(-abs(vQ.y) * 70.0) * exp(-abs(vQ.x) * 2.6) + exp(-abs(vQ.x) * 70.0) * exp(-abs(vQ.y) * 2.6);
      vec2 d = vec2(vQ.x + vQ.y, vQ.x - vQ.y) * 0.7071; float star2 = (exp(-abs(d.y) * 90.0) * exp(-abs(d.x) * 5.0) + exp(-abs(d.x) * 90.0) * exp(-abs(d.y) * 5.0)) * uK;
      float halo = exp(-r * 4.5) * 0.3, rim = exp(-pow((r - 0.55 * uK) / 0.02, 2.0)) * 0.25 * uK;
      gl_FragColor = vec4(vec3(4.4, 0.75, 0.38) * (core * 2.4 + star * beat + star2 * 0.6 + halo + rim) * uOn, 1.0);`));
  const shellMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uNow: U.uNow, uOn: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vW; varying vec3 vL; void main() { vL = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `uniform float uNow; uniform float uOn; varying vec3 vN; varying vec3 vW; varying vec3 vL; void main() { float f = abs(dot(normalize(vN), normalize(cameraPosition - vW))); float n = 0.6 + 0.4 * sin(vL.x * 9.0 + uNow * 20.0) * sin(vL.y * 11.0 - uNow * 16.0) * sin(vL.z * 8.0); gl_FragColor = vec4(mix(vec3(3.2, 0.25, 0.1), vec3(4.0, 2.2, 1.4), pow(1.0 - f, 6.0)) * pow(1.0 - f, 2.6) * n * uOn, 1.0); }` });
  const shellMesh = new THREE.Mesh(geo, shellMat);
  // (and Blue's ring again, lying tilted about it as a disc does, wider: the two together are seen to turn in depth;
  // and where Red bursts, a great star of light that is there a third of a second)
  const disc = new THREE.Mesh(flat, ring.material);
  const flash = new THREE.Mesh(flat, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uNow: U.uNow, uOn: { value: 0 }, uK: { value: 1 } }, vertexShader: flare.material.vertexShader, fragmentShader: flare.material.fragmentShader }));
  const burst = { at: V(), t: 9, r: 1 };
  disc.rotation.set(-1.18, 0, 0.32);
  for (const m of [ring, flare, shellMesh, disc, flash]) { m.visible = false; m.frustumCulled = false; m.renderOrder = 11; scene.add(m); }
  const shots = [], trace = [];
  let traced = false, redWait = 0, shotWait = 0;
  let ink = 0, inkLeft = 0, inkFlip = 0, white = 0, shake = 0, fov = 0, pace = 1, still = 0;
  const lerp = THREE.MathUtils.lerp;
  const struck = V(), tmp = V(), tmp2 = V(), UP = V(0, 1, 0);
  const light = { x: 0, y: -999, z: 0, r: 1, c: [1, 1, 1], power: 0 };

  /** An instant drawn as impact frames: so long (s), turned about after `flip` of it; rays from p. */
  function frames(p, long, flip = 0.5) { struck.copy(p); ink = 1; inkLeft = long; inkFlip = long * flip; }

  /** Red meets Blue at p, Red going along dir: purple, and a burst that tears all round it apart. */
  function merge(p, dir) {
    blue.on = false; blue.path = null; blue.k = 0; blueBall.set(p, 0, 0);
    hasWay = false; frames(p, 0.22, 0.45); white = 0.45; shake = 2.4; fov = -12; still = 0.18;
    heard?.('purple', { what: 'merge' });
    hooks.sigils?.add(p, dir, 7, [2.4, 0.9, 3.4], { life: 0.9, spin: 3 });
    hooks.sigils?.add(V().copy(p).setY(p.y - 2), UP, 11, [1.8, 0.6, 2.8], { life: 1.2, spin: -1.5 });
    ruin?.blast(p, BLOOM_R + 7, 3.2);
    const r = hooks.rival;
    if (r?.present) { tmp.copy(r.feet).setY(r.feet.y + 1.1).sub(p); const d = tmp.length(); if (d < BLOOM_R + 15) { tmp.normalize().multiplyScalar(36 * (1 - d / (BLOOM_R + 15)) + 8); tmp.y = Math.max(tmp.y, 10); r.knock(tmp); r.warded?.(d < BLOOM_R + 1 ? 50 : 25, 'bloom', 1); } }
    for (let i = 0; i < 260; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = 10 + 40 * Math.random(); fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: Math.sin(b) * Math.cos(a) * s, vy: Math.cos(b) * s, vz: Math.sin(b) * Math.sin(a) * s, life: 0.4 + 0.6 * Math.random(), size: [0.12, 0.03], colour: Math.random() < 0.33 ? [0.5, 0.6, 1] : Math.random() < 0.5 ? [1, 0.3, 0.2] : [0.85, 0.5, 1], drag: 1.2 }); }
    for (let i = 0; i < 18; i++) fx.spawn({ kind: 2, x: p.x + rnd(3), y: p.y + rnd(2), z: p.z + rnd(3), vx: rnd(6), vy: 2 + 4 * Math.random(), vz: rnd(6), life: 2 + Math.random(), size: [2, 6], colour: [0.3, 0.15, 0.4], alpha: 0.35, drag: 1 });
    fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.5, size: [2, 9], colour: [0.85, 0.55, 1], alpha: 0.4 });
    hollow.bloom(p, BLOOM_R);
  }

  /** What is flying within `far` of c (fire, of either side): fn(bolt, offset from c, distance). */
  function boltsNear(c, far, fn) {
    for (const list of hooks.bolts?.() ?? []) for (const b of list) { tmp2.copy(b.p).sub(c); const d = tmp2.length(); if (d < far) fn(b, tmp2, d); }
  }

  const api = {
    hollow,
    light,
    /** Whom it throws and drags: { present, feet, knock(v), pull(v, dt), warded() }. */
    set rival(r) { hooks.rival = r; },
    /** Whom Red's light goes after, if anyone, as it is loosed: fn() gives a point or nothing (the rival, near the middle of the look). */
    set target(fn) { hooks.target = fn; },
    /** Where its circles are drawn (sigils.js). */
    set sigils(s) { hooks.sigils = s; },
    /** What is flying that Blue draws in and Red turns away: fn() gives lists of { p, v, life }. */
    set bolts(fn) { hooks.bolts = fn; },
    /** Blue, if it is open: where, for whatever flies near it to be drawn in (zoltraak.js asks this). */
    sink(p) { if (!blue.on) return null; const d = p.distanceTo(blue.p); return d < BLUE_PULL ? { at: blue.p, r: BLUE_R + 0.4, d } : null; },
    get blueOpen() { return blue.on; }, get blueAt() { return blue.p; },
    /** Blue kept open while what it gathers is still held (spells.js, gather.js): it does not run out meanwhile. */
    keepBlue() { if (blue.on) blue.t = Math.min(blue.t, 1); },
    get tracing() { return trace.length > 0; },
    /** The cone, from the eye along the look. Says whether it went. */
    red(eye, dir) {
      if (redWait > 0) return false;
      redWait = RED_WAIT;
      const d = dir.clone().normalize();
      way.copy(d); hasWay = true;
      frames(tmp.copy(eye).addScaledVector(d, 5), 0.12, 0.5); white = Math.max(white, 0.35); shake = Math.max(shake, 1.3); fov = Math.min(fov, -7);
      heard?.('gojo', { what: 'red' });
      hooks.sigils?.add(V().copy(eye).addScaledVector(d, 1.6), d, 0.95, [3.2, 0.35, 0.25], { life: 0.5, spin: 6 });
      hooks.sigils?.add(V().copy(eye).addScaledVector(d, 3.4), d, 1.8, [2.6, 0.3, 0.2], { life: 0.45, spin: -4 });
      ruin?.cone(eye, d, RED_HALF, RED_RANGE, 2.6);
      // (the land under the cone is ploughed away from it: a furrow where it runs low, clods thrown on along it)
      if (world.digs) {
        const furrow = [];
        for (let s = 3; s <= RED_RANGE; s += 1.5) { const x = eye.x + d.x * s, z = eye.z + d.z * s, y = eye.y + d.y * s, g = world.ground(x, z), wide = Math.tan(RED_HALF) * s; if (y - g < wide * 0.9 && g > world.water) furrow.push([x, z, wide, y - g]); }
        if (furrow.length >= 2) {
          world.gash(furrow.map((f) => [f[0], f[1]]), Math.min(3.5, 0.9 + furrow[furrow.length >> 1][2] * 0.35), 1.4, { lip: 0.35, small: 2 });
          const m = furrow[furrow.length - 1]; ruin?.heave?.(m[0], m[1], 3, { sods: 8, clods: 20, power: 1.1 });
        }
      }
      // the rival, if it is in it: thrown back and up
      const r = hooks.rival;
      if (r?.present) {
        tmp.copy(r.feet).setY(r.feet.y + 1.1).sub(eye); const far = tmp.length();
        if (far < RED_RANGE && tmp.normalize().dot(d) > Math.cos(RED_HALF + 0.08)) { const k = 1 - far / RED_RANGE; tmp.copy(d).multiplyScalar(18 + 26 * k); tmp.y = Math.max(tmp.y, 7 + 6 * k); r.knock(tmp); r.warded?.(22, 'red', 0.5); }
      }
      // what is flying in it is turned away
      boltsNear(eye, RED_RANGE, (b, off, far) => { if (off.normalize().dot(d) > Math.cos(RED_HALF)) b.v.copy(off).multiplyScalar(45); });
      // Blue in it: they are one
      if (blue.on) { tmp.copy(blue.p).sub(eye); const far = tmp.length(); if (far < RED_RANGE + BLUE_R && tmp.normalize().dot(d) > Math.cos(RED_HALF + 0.1)) merge(blue.p.clone(), d); }
      // seen: a burst of red out along the cone, and a flash at the staff
      for (let i = 0; i < 260; i++) {
        const a = Math.random() * 6.283, w = Math.sqrt(Math.random()) * Math.tan(RED_HALF), s = 30 + 40 * Math.random();
        tmp.set(Math.cos(a) * w, Math.sin(a) * w, -1).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), d); tmp.applyQuaternion(q);
        const at = 0.8 + 2 * Math.random();
        fx.spawn({ kind: i % 3 ? 1 : 5, x: eye.x + d.x * at, y: eye.y - 0.2 + d.y * at, z: eye.z + d.z * at, vx: tmp.x * s, vy: tmp.y * s, vz: tmp.z * s, life: 0.25 + 0.3 * Math.random(), size: i % 3 ? [0.1, 0.025] : [0.03, 0.03], colour: Math.random() < 0.6 ? [1, 0.2, 0.12] : [1, 0.75, 0.6], drag: 2.5, rot: 20 });
      }
      for (let k = 1; k <= 5; k++) fx.spawn({ kind: 6, x: eye.x + d.x * k * 3.5, y: eye.y - 0.2 + d.y * k * 3.5, z: eye.z + d.z * k * 3.5, vx: d.x * 20, vy: d.y * 20, vz: d.z * 20, life: 0.2, size: [0.8 * k, 1.6 * k], colour: [1, 0.25, 0.15], alpha: 0.5 });
      Object.assign(light, { x: eye.x + d.x * 4, y: eye.y + d.y * 4, z: eye.z + d.z * 4, r: 20, c: [3, 0.6, 0.4], power: 1 });
      return true;
    },
    /** Red's light, loosed from `from` along dir. Says whether it went. */
    shoot(from, dir, charge = 0) {
      if (shotWait > 0 || shots.length >= redBalls.length) return false;
      shotWait = SHOT_WAIT;
      const v = dir.clone().normalize(), lock = Boolean(hooks.target?.());
      // (going after the rival, it is loosed a little off the straight, its own way, and comes round)
      if (lock) { const side = V().crossVectors(v, UP); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize().applyAxisAngle(v, Math.random() * Math.PI * 2); if (side.y < 0) side.y = -side.y; v.addScaledVector(side, Math.tan(0.25 + 0.35 * Math.random())).normalize(); }
      shots.push({ p: from.clone(), v, went: 0, t: 0, lock, k: Math.max(0, Math.min(1, charge)) });
      heard?.('gojo', { what: 'shot' });
      hooks.sigils?.add(V().copy(from).addScaledVector(dir, 0.5), dir, 0.55, [3.2, 0.35, 0.25], { life: 0.4, spin: 7 });
      shake = Math.max(shake, 0.35);
      for (let i = 0; i < 30; i++) fx.spawn({ kind: 1, x: from.x, y: from.y, z: from.z, vx: dir.x * 10 + rnd(5), vy: dir.y * 10 + rnd(5), vz: dir.z * 10 + rnd(5), life: 0.25, size: [0.06, 0.02], colour: [1, 0.3, 0.2], drag: 3 });
      return true;
    },
    /** Blue opened at p (one already open is moved there). */
    blue(p) {
      blue.on = true; blue.p.copy(p); blue.t = 0; blue.path = null; blue.k = 0; blue.held = 0; blue.fed = false; blue.want.copy(p);
      heard?.('gojo', { what: 'blue' });
      // (a great circle under it, and one standing about it, that go with it)
      hooks.sigils?.add(V().copy(p).setY(p.y - BLUE_R), UP, BLUE_R * 1.9, [0.35, 0.8, 3.2], { life: BLUE_LIFE, spin: 1.4, follow: () => (blue.on ? tmp2.copy(blue.p).setY(blue.p.y - BLUE_R) : null) });
      hooks.sigils?.add(p, V(0.3, 0.2, 1), BLUE_R * 1.5, [0.3, 0.6, 2.6], { life: BLUE_LIFE, spin: -2, follow: () => (blue.on ? tmp2.copy(blue.p) : null) });
      for (let i = 0; i < 50; i++) fx.spawn({ kind: 3, x: p.x + rnd(3), y: p.y + rnd(3), z: p.z + rnd(3), vx: 0, vy: 0, vz: 0, life: 0.4, size: [0.08, 0.02], colour: [0.4, 0.7, 1] });
    },
    /** Each frame Blue is in hand: the other button, and where the look is. Held, it draws a way; let go, Blue goes along it. */
    trace(down, at) {
      traced = true;
      if (down) {
        if (!trace.length || trace[trace.length - 1].distanceTo(at) > 0.7) trace.push(at.clone());
        return;
      }
      if (trace.length >= 2) {
        if (!blue.on) api.blue(trace[0]);
        blue.path = trace.slice(); blue.s = 0; blue.t = 0;
        heard?.('gojo', { what: 'go' });
      }
      trace.length = 0;
    },
    /** Blue, open and held: it grows to its greatest and is carried after the look. Says whether it can be held longer. */
    feed(at, dt) { if (!blue.on) return false; blue.fed = true; blue.held += dt; blue.k = Math.min(1, blue.held / BLUE_GROW); blue.want.copy(at); blue.t = Math.min(blue.t, 1); return blue.held < BLUE_HELD; },
    get blueK() { return blue.on ? blue.k : 0; },
    /** Blue let go: it shuts on itself. What it held is crushed and thrown out, whoever is at its heart is taken for it, the land under it is pitted. Says how great it was (0 to 1), or -1 if there was none. */
    implode() {
      if (!blue.on) return -1;
      const p = blue.p.clone(), k = blue.k, R = lerp(BLUE_R, BLUE_R2, k);
      blue.on = false; blue.path = null; blue.k = 0; blueBall.set(p, 0, 0);
      hasWay = false; frames(p, 0.09 + 0.09 * k, 0.5); white = Math.max(white, 0.15 + 0.3 * k); shake = Math.max(shake, 0.7 + 1.7 * k); fov = Math.min(fov, -3 - 7 * k); if (k > 0.6) still = Math.max(still, 0.07);
      heard?.('gojo', { what: 'shut' });
      ruin?.blast(p, R + 2 + 6 * k, 1.6 + 1.6 * k);
      const g = world.ground(p.x, p.z);
      if (world.digs && p.y - g < R + 3 && g > world.water) { world.dig(p.x, p.z, 2.4 + 4.5 * k, 1.2 + 2.2 * k); ruin?.heave?.(p.x, p.z, 3 + 4 * k, { sods: 6 + Math.round(8 * k), clods: 14 + Math.round(22 * k), power: 0.9 + 0.8 * k }); }
      const r = hooks.rival;
      if (r?.present) { tmp.copy(p).sub(r.feet).setY(p.y - r.feet.y - 1.1); const d = tmp.length(); if (d < R + 4 + 6 * k) { r.warded?.(mix(BLUE_SHUT, k), 'bluecrush', 0); tmp.normalize().multiplyScalar(-(10 + 14 * k)); tmp.y = 6 + 7 * k; r.knock(tmp); } }
      Object.assign(shock, { t: 0, far: R * 3 + 12 * k, k: 0.35 + 0.4 * k }); shock.at.copy(p);
      const n = 120 + Math.round(240 * k);
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), sp = 8 + 30 * Math.random(); fx.spawn({ kind: i % 3 ? 3 : 1, x: p.x, y: p.y, z: p.z, vx: Math.sin(b) * Math.cos(a) * sp, vy: Math.cos(b) * sp, vz: Math.sin(b) * Math.sin(a) * sp, life: 0.3 + 0.5 * Math.random(), size: [0.1, 0.025], colour: Math.random() < 0.5 ? [0.3, 0.6, 1] : [0.85, 0.94, 1], drag: 2 }); }
      fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.4, size: [R * 5, R], colour: [0.25, 0.5, 1], alpha: 0.6 });
      Object.assign(light, { x: p.x, y: p.y, z: p.z, r: 26, c: [0.5, 0.9, 3], power: 1 });
      return k;
    },
    /** Blue clicked: opened a moment at p. Whoever is fought, if near it, is drawn to `to` and taken for it; says whether anyone was. */
    tug(p, to, eye = null) {
      tug.on = true; tug.t = 0; tug.p.copy(p); tug.to.copy(to); tug.who = false;
      const r = hooks.rival;
      if (r?.present) {
        // (whoever is fought is taken if they are near where it opened, or near the line of the look out to it: then it opens between the two of them)
        tmp.copy(r.feet).setY(r.feet.y + 1.1);
        let near = tmp.distanceTo(p) < TUG.reach;
        if (!near && eye) { const d = tmp2.copy(p).sub(eye), far = d.length() || 1; d.divideScalar(far); const t = THREE.MathUtils.clamp(V().copy(tmp).sub(eye).dot(d), 0, far); near = V().copy(eye).addScaledVector(d, t).distanceTo(tmp) < 4.5; }
        if (near) {
          tug.who = true; tug.p.copy(to).lerp(tmp, 0.4); r.warded?.(TUG.hurt, 'tug', 0.2);
          // (thrown at where it was asked, to come down there)
          const v = V().copy(to).sub(tmp), far = v.length() || 1; v.multiplyScalar(Math.min(TUG.speed, far / 0.42) / far); v.y = Math.max(v.y, 4.5); r.knock(v);
        }
      }
      if (!tug.who) tug.on = false;
      else { heard?.('gojo', { what: 'blue' }); hooks.sigils?.add(tug.p, V(0.3, 0.2, 1), 1.6, [0.3, 0.6, 2.6], { life: TUG.lasts, spin: -5 }); }
      return tug.who;
    },
    /** Whoever cast it drawn from a to b by Blue (spells.js moves them): seen, heard, and whoever is fought struck if they stand in the way. */
    step(a, b) {
      heard?.('gojo', { what: 'go' });
      const d = tmp.copy(b).sub(a), far = d.length() || 1; d.divideScalar(far);
      for (let i = 0; i < 70; i++) { const t = Math.random() * far; fx.spawn({ kind: 3, x: a.x + d.x * t + rnd(0.5), y: a.y + d.y * t + rnd(0.7), z: a.z + d.z * t + rnd(0.5), vx: d.x * 6, vy: d.y * 6, vz: d.z * 6, life: 0.25 + 0.2 * Math.random(), size: [0.1, 0.02], colour: Math.random() < 0.5 ? [0.3, 0.6, 1] : [0.85, 0.94, 1] }); }
      hooks.sigils?.add(V().copy(b), d.clone(), 1.2, [0.3, 0.6, 2.6], { life: 0.35, spin: 6 });
      const r = hooks.rival;
      if (r?.present) { tmp2.copy(r.feet).setY(r.feet.y + 1.1).sub(a); const t = THREE.MathUtils.clamp(tmp2.dot(d), 0, far); if (tmp2.addScaledVector(d, -t).length() < 2.2) { const v = d.clone().multiplyScalar(26); v.y = 9; r.knock(v); r.warded?.(14, 'step', 0.3); way.copy(d); hasWay = true; frames(V().copy(a).addScaledVector(d, t), 0.09, 0.5); shake = Math.max(shake, 1); return true; } }
      return false;
    },
    /** Red gathering at the staff, so much gathered (0 to 1): each frame it is held. */
    gather(tip, k) { orb.p.copy(tip); orb.k = k; orb.on = 1.5; },
    /** In hand: what is thrown at whoever stands at p slows as it nears them. Each frame. */
    guard(p) { inf.p.copy(p).setY(p.y + 1.1); inf.on = 1; },
    /** Its lights made once before they are wanted, at a place out before the eye (the first cast must build nothing). */
    warm(at) { warmed = 3; for (const m of [ring, flare, shellMesh, disc, flash]) { m.visible = true; m.position.copy(at); m.scale.setScalar(0.01); } ring.material.uniforms.uOn.value = flare.material.uniforms.uOn.value = flash.material.uniforms.uOn.value = shellMat.uniforms.uOn.value = 0.004; tipBall.set(at, 0.01, 0.004); blueTug.set(at, 0.01, 0.004); },
    /** To the eye: the ring a burst sends through the view; how the view bends about Blue held; which way the last blow went (or nothing: all round). */
    get shockAt() { return shock.at; }, get shockR() { return shock.r; }, get shockP() { return shock.p; },
    get lens() { return lens; }, get lensR() { return lensR; }, get lensHole() { return lensR * 0.015; }, get lensPull() { return 0.07 * blue.k; },
    get way() { return hasWay ? way : null; },
    get ink() { return ink; }, get struck() { return struck; }, get white() { return Math.max(white, hollow.white); },
    get shake() { return shake + hollow.shake * 0.6; }, get fov() { return fov + hollow.fov; }, get pace() { return pace; },
    clear() { tug.on = false; orb.on = 0; shock.p = 0; shock.t = 9; shell.t = 9; lens = 0; blue.k = 0; inf.on = 0; hasWay = false; blueTug.set(blue.p, 0, 0); tipBall.set(blue.p, 0, 0); ring.visible = flare.visible = shellMesh.visible = disc.visible = flash.visible = false; burst.t = 9; blue.on = false; blue.path = null; shots.length = 0; trace.length = 0; hollow.clear(); blueBall.set(blue.p, 0, 0); for (const b of redBalls) b.set(blue.p, 0, 0); ink = 0; inkLeft = 0; white = 0; shake = 0; fov = 0; pace = 1; still = 0; light.power = 0; },
    update(dt, realDt, eye) {
      redWait = Math.max(0, redWait - realDt); shotWait = Math.max(0, shotWait - realDt);
      white = Math.max(0, white - realDt * 2.4); shake = Math.max(0, shake - realDt * 3); fov += (0 - fov) * Math.min(1, realDt * 4);
      light.power = Math.max(0, light.power - realDt * 4);
      if (inkLeft > 0) { inkLeft -= realDt; ink = inkLeft > inkFlip ? 1 : inkLeft > 0 ? -1 : 0; } else ink = 0;
      // (the instant they are one, the world all but stops)
      if (still > 0) { still -= realDt; pace = 0.05; } else pace = 1;
      hollow.update(dt, realDt, eye);

      // ---- the way being drawn for Blue: a line of motes ----
      if (!traced) trace.length = 0;
      traced = false;
      if (trace.length) {
        const n = Math.min(40, trace.length * 2);
        for (let i = 0; i < n; i++) { const k = Math.random() * (trace.length - 1), a = trace[Math.floor(k)], b = trace[Math.min(trace.length - 1, Math.floor(k) + 1)]; tmp.copy(a).lerp(b, k % 1); fx.spawn({ kind: 3, x: tmp.x, y: tmp.y, z: tmp.z, life: 0.08, size: [0.09, 0.03], colour: [0.35, 0.65, 1] }); }
      }

      // ---- Red's lights ----
      for (let k = shots.length - 1; k >= 0; k--) {
        const s = shots[k], step = SHOT_SPEED * dt, from = s.p.clone();
        let end = null;
        s.t += dt;
        // (turned: into Blue, if it is near; after the rival, if it was loosed at it)
        const r0 = hooks.rival, goal = blue.on && blue.p.distanceTo(s.p) < BLUE_PULL ? blue.p : s.lock && r0?.present ? tmp.copy(r0.feet).setY(r0.feet.y + 1.1) : null;
        if (goal && dt > 0) {
          const to = tmp2.copy(goal).sub(s.p), far = to.length(); to.normalize();
          const ang = Math.acos(THREE.MathUtils.clamp(s.v.dot(to), -1, 1)), most = goal === blue.p ? 9 * dt : s.t > LONGEST || far < CLOSE ? Math.PI : (TURN + TURN_MORE * s.t) * dt;
          if (ang > 1e-4) { const ax = V().crossVectors(s.v, to); if (ax.lengthSq() < 1e-10) ax.set(0, 1, 0); s.v.applyAxisAngle(ax.normalize(), Math.min(ang, most)).normalize(); }
        }
        if (step > 0) {
          const hit = world.aim(from, s.v, step), block = ruin ? ruin.ray(from, s.v, hit.dist) : null;
          if (block !== null) end = from.clone().addScaledVector(s.v, block);
          else if (!hit.none && hit.dist < step) end = hit.point.clone();
          const to = end ?? from.clone().addScaledVector(s.v, step);
          // (through Blue: they are one)
          if (blue.on) { const t = THREE.MathUtils.clamp(tmp.copy(blue.p).sub(from).dot(s.v) / Math.max(1e-4, to.distanceTo(from)), 0, 1); if (tmp2.copy(from).lerp(to, t).distanceTo(blue.p) < BLUE_R + 1.2) { merge(blue.p.clone(), s.v); redBalls[k].set(s.p, 0, 0); shots.splice(k, 1); continue; } }
          // (the rival in its way)
          const r = hooks.rival;
          if (!end && r?.present) { tmp.copy(r.feet).setY(r.feet.y + 1.1); const t = THREE.MathUtils.clamp(tmp2.copy(tmp).sub(from).dot(s.v) / step, 0, 1); if (tmp2.copy(from).lerp(to, t).distanceTo(tmp) < 1.4) end = tmp2.clone(); }
          s.p.copy(end ?? to); s.went += step;
        }
        redBalls[k].set(s.p, (0.32 + 0.1 * s.k) * (1 + 0.15 * Math.sin(U.uNow.value * 60)), 1 + 2.2 * s.k);
        const n = 120 * dt;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 1, x: s.p.x - s.v.x * step * Math.random(), y: s.p.y - s.v.y * step * Math.random(), z: s.p.z - s.v.z * step * Math.random(), vx: rnd(3), vy: rnd(3), vz: rnd(3), life: 0.2 + 0.2 * Math.random(), size: [0.07, 0.02], colour: Math.random() < 0.5 ? [1, 0.2, 0.1] : [1, 0.7, 0.5], drag: 2 });
        Object.assign(light, { x: s.p.x, y: s.p.y, z: s.p.z, r: 8, c: [3, 0.5, 0.3], power: Math.max(light.power, 0.7) });
        if (end || s.went >= SHOT_RANGE) {
          const p = s.p;
          // it bursts: all round it thrown off
          const wide = s.k > 0 ? mix(RED_WIDE, s.k) : SHOT_BURST, near = Math.max(0, 1 - p.distanceTo(eye) / (40 + 60 * s.k));
          way.copy(s.v); hasWay = true;
          frames(p, 0.1 + 0.12 * s.k, 0.5); white = Math.max(white, 0.3 + 0.5 * s.k * near);
          shake = Math.max(shake, 0.4 + 1.2 * Math.max(0, 1 - p.distanceTo(eye) / 40));
          heard?.('gojo', { what: 'burst', p: p.clone() });
          ruin?.blast(p, wide, 2.2 + 1.8 * s.k);
          // (a crater, if it burst on the land or near it)
          if (world.digs && p.y < world.ground(p.x, p.z) + 2.5 && world.ground(p.x, p.z) > world.water) { world.dig(p.x, p.z, 3.2 + 3.6 * s.k, 2 + 1.3 * s.k); ruin?.heave?.(p.x, p.z, 3.2 + 5 * s.k, { sods: 8 + Math.round(10 * s.k), clods: 18 + Math.round(30 * s.k), power: 1 + 0.8 * s.k }); }
          // (Red's cone, out of it, on along the way it went)
          const back = V().copy(p).addScaledVector(s.v, -1.5);
          ruin?.cone(back, s.v, HIT_HALF, HIT_RANGE, 2.6);
          const r = hooks.rival;
          if (r?.present) {
            tmp.copy(r.feet).setY(r.feet.y + 1.1).sub(back); const d = tmp.length();
            if (d < 3.5 || (d < HIT_RANGE && tmp.normalize().dot(s.v) > Math.cos(HIT_HALF + 0.1))) { const k2 = 1 - Math.min(1, d / HIT_RANGE); tmp.copy(s.v).multiplyScalar(20 + 24 * k2); tmp.y = Math.max(tmp.y, 7 + 6 * k2); r.knock(tmp); r.warded?.(18, 'redshot', 0.3); }
          }
          for (let i = 0; i < 140; i++) { const a = Math.random() * 6.283, w = Math.sqrt(Math.random()) * Math.tan(HIT_HALF), sp = 25 + 35 * Math.random(); tmp.set(Math.cos(a) * w, Math.sin(a) * w, -1).normalize().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), s.v)); fx.spawn({ kind: i % 3 ? 1 : 5, x: p.x, y: p.y, z: p.z, vx: tmp.x * sp, vy: tmp.y * sp, vz: tmp.z * sp, life: 0.25 + 0.25 * Math.random(), size: i % 3 ? [0.1, 0.025] : [0.03, 0.03], colour: Math.random() < 0.6 ? [1, 0.2, 0.12] : [1, 0.75, 0.6], drag: 2.5, rot: 20 }); }
          boltsNear(p, SHOT_BURST, (b, off) => b.v.copy(off.normalize()).multiplyScalar(40));
          for (let i = 0; i < 160; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), sp = 8 + 26 * Math.random(); fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: Math.sin(b) * Math.cos(a) * sp, vy: Math.cos(b) * sp, vz: Math.sin(b) * Math.sin(a) * sp, life: 0.3 + 0.4 * Math.random(), size: [0.1, 0.025], colour: Math.random() < 0.6 ? [1, 0.2, 0.12] : [1, 0.8, 0.6], drag: 1.5 }); }
          for (let i = 0; i < 8; i++) fx.spawn({ kind: 2, x: p.x + rnd(1.5), y: p.y + rnd(1), z: p.z + rnd(1.5), vx: rnd(4), vy: 1 + 2 * Math.random(), vz: rnd(4), life: 1.5 + Math.random(), size: [1, 4], colour: [0.35, 0.2, 0.2], alpha: 0.3, drag: 1 });
          fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.3, size: [1, 9], colour: [1, 0.3, 0.2], alpha: 0.9 });
          Object.assign(light, { x: p.x, y: p.y, z: p.z, r: 24, c: [3, 0.6, 0.4], power: 1 });
          // (gathered: all round it thrown off, not only on along its way; the view rung by it; a shell of light run out)
          if (s.k > 0) {
            const r2 = hooks.rival;
            if (r2?.present) {
              tmp.copy(r2.feet).setY(r2.feet.y + 1.1).sub(p); const d = tmp.length();
              if (d < wide + 2) { const kk = 1 - d / (wide + 2); if (d < 0.3) tmp.copy(s.v); tmp.normalize().multiplyScalar(mix(RED_THROW, s.k) * (0.4 + 0.6 * kk)); tmp.y = Math.max(tmp.y, 8 + 10 * s.k * kk); r2.knock(tmp); r2.warded?.(mix(RED_HURT, s.k) * (0.5 + 0.5 * kk), 'redburst', 0.3); }
            }
            boltsNear(p, wide, (b, off) => b.v.copy(off.normalize()).multiplyScalar(50));
            shake = Math.max(shake, (1 + 2.2 * s.k) * near); fov = Math.min(fov, -5 - 9 * s.k * near); if (s.k > 0.5) still = Math.max(still, 0.05 + 0.07 * s.k);
            Object.assign(shock, { t: 0, far: wide * 1.5, k: (0.45 + 0.5 * s.k) }); shock.at.copy(p);
            Object.assign(shell, { t: 0, r: wide }); shell.at.copy(p);
            Object.assign(burst, { t: 0, r: wide * (0.8 + 0.9 * s.k) }); burst.at.copy(p);
            const n2 = Math.round(420 * s.k);
            for (let i = 0; i < n2; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), sp = 30 + 60 * Math.random(); fx.spawn({ kind: i % 4 ? 1 : 5, x: p.x, y: p.y, z: p.z, vx: Math.sin(b) * Math.cos(a) * sp, vy: Math.abs(Math.cos(b)) * sp * 0.8, vz: Math.sin(b) * Math.sin(a) * sp, life: 0.3 + 0.5 * Math.random(), size: [0.13, 0.03], colour: Math.random() < 0.55 ? [1, 0.22, 0.12] : [1, 0.8, 0.62], drag: 1.6, rot: 20 }); }
            for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, sp = 10 + 16 * s.k; fx.spawn({ kind: 2, x: p.x + Math.cos(a) * 2, y: p.y + 0.4, z: p.z + Math.sin(a) * 2, vx: Math.cos(a) * sp, vy: 1 + 2 * Math.random(), vz: Math.sin(a) * sp, life: 1.6 + Math.random(), size: [2, 7 + 5 * s.k], colour: [0.42, 0.24, 0.2], alpha: 0.32, drag: 1.4 }); }
            fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.45, size: [2, wide * 2.2], colour: [1, 0.3, 0.18], alpha: 0.8 });
          }
          redBalls[k].set(p, 0, 0);
          shots.splice(k, 1);
        }
      }
      for (let k = shots.length; k < redBalls.length; k++) redBalls[k].set(blue.p, 0, 0);

      // ---- Blue ----
      if (blue.on) {
        blue.t += dt;
        // (along the way drawn for it, if there is one)
        if (blue.path) {
          blue.s += BLUE_SPEED * dt;
          let s = blue.s, i = 0;
          for (; i < blue.path.length - 1; i++) { const l = blue.path[i].distanceTo(blue.path[i + 1]); if (s <= l) break; s -= l; }
          if (i >= blue.path.length - 1) { blue.p.copy(blue.path[blue.path.length - 1]); blue.path = null; }
          else blue.p.copy(blue.path[i]).lerp(blue.path[i + 1], s / Math.max(1e-4, blue.path[i].distanceTo(blue.path[i + 1])));
        }
        // (held: carried after the look)
        if (blue.fed && !blue.path) { tmp.copy(blue.want).sub(blue.p); const far = tmp.length(); if (far > 1e-3) blue.p.addScaledVector(tmp, Math.min(1, (BLUE_CARRY * dt) / far)); }
        blue.fed = false;
        const p = blue.p, life = blue.t / BLUE_LIFE, open = Math.min(1, blue.t / 0.25) * (life > 0.92 ? (1 - life) / 0.08 : 1);
        const kb = blue.k, bR = lerp(BLUE_R, BLUE_R2, kb), bReach = lerp(BLUE_REACH, BLUE_REACH2, kb), bPull = lerp(BLUE_PULL, BLUE_PULL2, kb);
        lens = open * (0.14 + 0.38 * kb); lensR = bR;
        ring.visible = true; ring.position.copy(p); ring.scale.setScalar(bR * (2.5 + 1.6 * kb)); ring.lookAt(eye); ring.material.uniforms.uOn.value = open * (0.4 + 0.8 * kb); ring.material.uniforms.uK.value = kb;
        disc.visible = true; disc.position.copy(p); disc.scale.setScalar(bR * (4 + 2.4 * kb));
        // (light drawn in to it along its arms: round it and inward, the more the greater it is)
        { const n3 = (50 + 190 * kb) * realDt;
          for (let q = Math.floor(n3) + (Math.random() < n3 % 1 ? 1 : 0); q > 0; q--) { const a = Math.random() * 6.283, rr = bR * (2 + 2.6 * Math.random()), ca = Math.cos(a), sa = Math.sin(a); fx.spawn({ kind: Math.random() < 0.25 ? 5 : 3, x: p.x + ca * rr, y: p.y + rnd(0.5) - sa * rr * 0.3, z: p.z + sa * rr, vx: -sa * 15 - ca * 10, vy: sa * 3, vz: ca * 15 - sa * 10, life: 0.32 + 0.12 * Math.random(), size: [0.1, 0.02], colour: Math.random() < 0.6 ? [0.3, 0.62, 1] : [0.85, 0.95, 1], rot: 14 }); } }
        blueBall.set(p, bR * (0.6 + 0.4 * open) * (1 + 0.08 * Math.sin(U.uNow.value * 30)), open * (1 - 0.12 * kb));
        // stones and trees go round it
        if (dt > 0) ruin?.orbit(p, UP, bReach, bR * 1.4, 0, dt);
        // (near the land, it tears it up: a pit opens under it, and the sods go up into it)
        if (dt > 0 && (blue.digT = (blue.digT ?? 0) - dt) <= 0) {
          blue.digT = 0.3;
          const g = world.ground(p.x, p.z);
          if (p.y - g < BLUE_R + 4 && g > world.water && world.chip?.(p.x + rnd(1.5), p.z + rnd(1.5), 2.6, 0.7, { lip: 0.05, rays: 0 })) ruin?.heave?.(p.x, p.z, 3, { sods: 3, clods: 8, power: 0.5, up: 2.2 });
        }
        // spells in the air are drawn into it, and are gone there
        boltsNear(p, bPull, (b, off, d) => { b.v.addScaledVector(off.normalize(), -(60 + 140 * (1 - d / bPull)) * dt); b.v.multiplyScalar(Math.exp(-dt * 1.5)); if (d < bR + 0.6) b.life = 99; });
        // the rival is dragged to it
        const r = hooks.rival;
        if (r?.present && dt > 0) { tmp.copy(p).sub(r.feet).setY(p.y - r.feet.y - 1); const d = tmp.length(); if (d < bPull && d > 1.2) r.pull(tmp.normalize().multiplyScalar((14 * (1 - d / bPull) + 3) * (1 + 2.2 * kb)), dt); if (d < bR + 3) r.warded?.(kb > 0 ? mix(BLUE_CRUSH, kb) : 3, 'blue', 0.5); }
        // motes drawn into it from all round, and a ring of them going round
        const n = 90 * realDt;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) {
          const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), d = 2 + 4 * Math.random(), lf = 0.35;
          const ox = Math.sin(b) * Math.cos(a) * d, oy = Math.cos(b) * d, oz = Math.sin(b) * Math.sin(a) * d;
          fx.spawn({ kind: Math.random() < 0.3 ? 5 : 3, x: p.x + ox, y: p.y + oy, z: p.z + oz, vx: -ox / lf, vy: -oy / lf, vz: -oz / lf, life: lf, size: [0.06, 0.02], colour: Math.random() < 0.5 ? [0.3, 0.6, 1] : [0.8, 0.92, 1], rot: 18 });
        }
        if (Math.random() < 6 * realDt) fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.3, size: [BLUE_R * 6, BLUE_R * 2], colour: [0.2, 0.45, 1], alpha: 0.4 });
        Object.assign(light, { x: p.x, y: p.y, z: p.z, r: 14 + 10 * kb, c: [0.4, 0.8, 3], power: Math.max(light.power, 0.9 * open * (1 - 0.35 * kb)) });
        if (blue.t >= BLUE_LIFE) {
          // it shuts: what it held is let go
          blue.on = false; blueBall.set(p, 0, 0);
          ruin?.fling(p, 10);
          heard?.('gojo', { what: 'shut' });
          for (let i = 0; i < 60; i++) fx.spawn({ kind: 3, x: p.x, y: p.y, z: p.z, vx: rnd(8), vy: rnd(8), vz: rnd(8), life: 0.4, size: [0.08, 0.02], colour: [0.4, 0.7, 1], drag: 2 });
        }
      }
      if (!blue.on) { lens = 0; if (warmed <= 0) ring.visible = disc.visible = false; }
      // ---- Blue clicked: a moment of it, and whoever is fought drawn to where it was asked ----
      if (tug.on) {
        tug.t += dt; const u = Math.min(1, tug.t / TUG.lasts), on = Math.sin(Math.PI * Math.min(1, u * 1.15));
        blueTug.set(tug.p, 0.95 * (0.5 + 0.5 * on), on);
        if (dt > 0) ruin?.orbit(tug.p, UP, TUG.reach * 0.7, 1.3, 0, dt);
        boltsNear(tug.p, TUG.reach, (b, off, d) => { b.v.addScaledVector(off.normalize(), -(80 + 160 * (1 - d / TUG.reach)) * dt); if (d < 1.4) b.life = 99; });
        const r = hooks.rival;
        if (r?.present && dt > 0 && tug.who) { tmp.copy(tug.to).sub(r.feet).setY(tug.to.y - r.feet.y - 1.1); const d = tmp.length(); if (d > 3) r.pull(tmp.normalize().multiplyScalar(12), dt); else tug.who = false; }
        const n = 140 * realDt;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), d = 2 + 5 * Math.random(), lf = 0.22, ox = Math.sin(b) * Math.cos(a) * d, oy = Math.cos(b) * d, oz = Math.sin(b) * Math.sin(a) * d; fx.spawn({ kind: 3, x: tug.p.x + ox, y: tug.p.y + oy, z: tug.p.z + oz, vx: -ox / lf, vy: -oy / lf, vz: -oz / lf, life: lf, size: [0.07, 0.02], colour: Math.random() < 0.5 ? [0.3, 0.6, 1] : [0.8, 0.92, 1] }); }
        Object.assign(light, { x: tug.p.x, y: tug.p.y, z: tug.p.z, r: 10, c: [0.4, 0.8, 3], power: Math.max(light.power, 0.8 * on) });
        if (u >= 1) { tug.on = false; blueTug.set(tug.p, 0, 0); }
      }
      // ---- Red gathering at the staff: small, and very bright ----
      if (orb.on > 0) {
        const k = orb.k, on = Math.min(1, orb.on);
        tipBall.set(orb.p, (0.06 + 0.07 * k) * (1 + 0.12 * Math.sin(U.uNow.value * 80)), on * (0.8 + 2.6 * k));
        flare.visible = true; flare.position.copy(orb.p); flare.scale.setScalar(0.5 + 2.4 * k); flare.lookAt(eye); flare.material.uniforms.uOn.value = on * (0.5 + 0.9 * k); flare.material.uniforms.uK.value = k;
        const n = (30 + 170 * k) * realDt;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), d = 0.7 + 1.6 * Math.random(), lf = 0.16 + 0.1 * Math.random(), ox = Math.sin(b) * Math.cos(a) * d, oy = Math.cos(b) * d, oz = Math.sin(b) * Math.sin(a) * d; fx.spawn({ kind: 1, x: orb.p.x + ox, y: orb.p.y + oy, z: orb.p.z + oz, vx: -ox / lf, vy: -oy / lf, vz: -oz / lf, life: lf, size: [0.05, 0.015], colour: Math.random() < 0.6 ? [1, 0.2, 0.12] : [1, 0.8, 0.6] }); }
        Object.assign(light, { x: orb.p.x, y: orb.p.y, z: orb.p.z, r: 6 + 12 * k, c: [3.2, 0.5, 0.3], power: Math.max(light.power, on * (0.4 + 0.6 * k)) });
        orb.on -= realDt * 9;
        if (orb.on <= 0) { tipBall.set(orb.p, 0, 0); flare.visible = false; }
      }
      // ---- the burst: the view rung by it, and a shell of light run out and gone ----
      if (shock.t < 0.7) { shock.t += realDt; const u = Math.min(1, shock.t / 0.7); shock.r = shock.far * (1 - (1 - u) ** 2); shock.p = (1 - u) * shock.k; } else shock.p = 0;
      if (shell.t < 0.5) { shell.t += realDt; const u = Math.min(1, shell.t / 0.5); shellMesh.visible = true; shellMesh.position.copy(shell.at); shellMesh.scale.setScalar(shell.r * (0.12 + 0.88 * (1 - (1 - u) ** 3))); shellMat.uniforms.uOn.value = (1 - u) ** 1.4 * 1.5; } else if (warmed <= 0) shellMesh.visible = false;
      if (burst.t < 0.32) { burst.t += realDt; const u = Math.min(1, burst.t / 0.32); flash.visible = true; flash.position.copy(burst.at); flash.scale.setScalar(burst.r * (0.45 + 0.75 * u)); flash.lookAt(eye); flash.material.uniforms.uOn.value = (1 - u) * (1 - u) * 1.25; } else if (warmed <= 0) flash.visible = false;
      // ---- in hand: what is thrown at them slows as it nears them, and stops ----
      if (inf.on > 0) {
        inf.on -= realDt * 6;
        boltsNear(inf.p, 3.4, (b, off, d) => { if (b.v.dot(off) >= 0) return; b.v.multiplyScalar(Math.exp(-dt * (6 + 22 * (1 - d / 3.4)))); if (b.v.lengthSq() < 6) b.life = 99; if (Math.random() < 30 * realDt) fx.spawn({ kind: 3, x: b.p.x, y: b.p.y, z: b.p.z, life: 0.25, size: [0.09, 0.02], colour: [0.6, 0.85, 1] }); });
      }
      if (warmed > 0 && --warmed <= 0) { ring.visible = flare.visible = shellMesh.visible = disc.visible = flash.visible = false; tipBall.set(orb.p, 0, 0); blueTug.set(orb.p, 0, 0); }
    },
  };
  return api;
}
