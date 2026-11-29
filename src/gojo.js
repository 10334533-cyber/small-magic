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
  const blueBall = ball([2.2, 3.2, 4.6], [0.1, 0.3, 2.8]);
  const redBalls = [0, 1, 2, 3].map(() => ball([4.6, 2.4, 2.0], [3.0, 0.1, 0.06]));

  const hooks = { rival: null, bolts: null, target: null, sigils: null };
  const blue = { on: false, p: V(), t: 0, path: null, s: 0, born: 0 };
  const shots = [], trace = [];
  let traced = false, redWait = 0, shotWait = 0;
  let ink = 0, inkLeft = 0, inkFlip = 0, white = 0, shake = 0, fov = 0, pace = 1, still = 0;
  const struck = V(), tmp = V(), tmp2 = V(), UP = V(0, 1, 0);
  const light = { x: 0, y: -999, z: 0, r: 1, c: [1, 1, 1], power: 0 };

  /** An instant drawn as impact frames: so long (s), turned about after `flip` of it; rays from p. */
  function frames(p, long, flip = 0.5) { struck.copy(p); ink = 1; inkLeft = long; inkFlip = long * flip; }

  /** Red meets Blue at p, Red going along dir: purple, and a burst that tears all round it apart. */
  function merge(p, dir) {
    blue.on = false; blue.path = null; blueBall.set(p, 0, 0);
    frames(p, 0.22, 0.45); white = 0.45; shake = 2.4; fov = -12; still = 0.18;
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
    shoot(from, dir) {
      if (shotWait > 0 || shots.length >= redBalls.length) return false;
      shotWait = SHOT_WAIT;
      const v = dir.clone().normalize(), lock = Boolean(hooks.target?.());
      // (going after the rival, it is loosed a little off the straight, its own way, and comes round)
      if (lock) { const side = V().crossVectors(v, UP); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize().applyAxisAngle(v, Math.random() * Math.PI * 2); if (side.y < 0) side.y = -side.y; v.addScaledVector(side, Math.tan(0.25 + 0.35 * Math.random())).normalize(); }
      shots.push({ p: from.clone(), v, went: 0, t: 0, lock });
      heard?.('gojo', { what: 'shot' });
      hooks.sigils?.add(V().copy(from).addScaledVector(dir, 0.5), dir, 0.55, [3.2, 0.35, 0.25], { life: 0.4, spin: 7 });
      shake = Math.max(shake, 0.35);
      for (let i = 0; i < 30; i++) fx.spawn({ kind: 1, x: from.x, y: from.y, z: from.z, vx: dir.x * 10 + rnd(5), vy: dir.y * 10 + rnd(5), vz: dir.z * 10 + rnd(5), life: 0.25, size: [0.06, 0.02], colour: [1, 0.3, 0.2], drag: 3 });
      return true;
    },
    /** Blue opened at p (one already open is moved there). */
    blue(p) {
      blue.on = true; blue.p.copy(p); blue.t = 0; blue.path = null;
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
    get ink() { return ink; }, get struck() { return struck; }, get white() { return Math.max(white, hollow.white); },
    get shake() { return shake + hollow.shake * 0.6; }, get fov() { return fov + hollow.fov; }, get pace() { return pace; },
    clear() { blue.on = false; blue.path = null; shots.length = 0; trace.length = 0; hollow.clear(); blueBall.set(blue.p, 0, 0); for (const b of redBalls) b.set(blue.p, 0, 0); ink = 0; inkLeft = 0; white = 0; shake = 0; fov = 0; pace = 1; still = 0; light.power = 0; },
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
        redBalls[k].set(s.p, 0.32 * (1 + 0.15 * Math.sin(U.uNow.value * 60)), 1);
        const n = 120 * dt;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 1, x: s.p.x - s.v.x * step * Math.random(), y: s.p.y - s.v.y * step * Math.random(), z: s.p.z - s.v.z * step * Math.random(), vx: rnd(3), vy: rnd(3), vz: rnd(3), life: 0.2 + 0.2 * Math.random(), size: [0.07, 0.02], colour: Math.random() < 0.5 ? [1, 0.2, 0.1] : [1, 0.7, 0.5], drag: 2 });
        Object.assign(light, { x: s.p.x, y: s.p.y, z: s.p.z, r: 8, c: [3, 0.5, 0.3], power: Math.max(light.power, 0.7) });
        if (end || s.went >= SHOT_RANGE) {
          const p = s.p;
          // it bursts: all round it thrown off
          frames(p, 0.1, 0.5); white = Math.max(white, 0.3);
          shake = Math.max(shake, 0.4 + 1.2 * Math.max(0, 1 - p.distanceTo(eye) / 40));
          heard?.('gojo', { what: 'burst', p: p.clone() });
          ruin?.blast(p, SHOT_BURST, 2.2);
          // (a crater, if it burst on the land or near it)
          if (world.digs && p.y < world.ground(p.x, p.z) + 2.5 && world.ground(p.x, p.z) > world.water) { world.dig(p.x, p.z, 3.2, 2); ruin?.heave?.(p.x, p.z, 3.2, { sods: 8, clods: 18, power: 1 }); }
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
        const p = blue.p, life = blue.t / BLUE_LIFE, open = Math.min(1, blue.t / 0.25) * (life > 0.92 ? (1 - life) / 0.08 : 1);
        blueBall.set(p, BLUE_R * (0.6 + 0.4 * open) * (1 + 0.08 * Math.sin(U.uNow.value * 30)), open);
        // stones and trees go round it
        if (dt > 0) ruin?.orbit(p, UP, BLUE_REACH, BLUE_R * 1.4, 0, dt);
        // (near the land, it tears it up: a pit opens under it, and the sods go up into it)
        if (dt > 0 && (blue.digT = (blue.digT ?? 0) - dt) <= 0) {
          blue.digT = 0.3;
          const g = world.ground(p.x, p.z);
          if (p.y - g < BLUE_R + 4 && g > world.water && world.chip?.(p.x + rnd(1.5), p.z + rnd(1.5), 2.6, 0.7, { lip: 0.05, rays: 0 })) ruin?.heave?.(p.x, p.z, 3, { sods: 3, clods: 8, power: 0.5, up: 2.2 });
        }
        // spells in the air are drawn into it, and are gone there
        boltsNear(p, BLUE_PULL, (b, off, d) => { b.v.addScaledVector(off.normalize(), -(60 + 140 * (1 - d / BLUE_PULL)) * dt); b.v.multiplyScalar(Math.exp(-dt * 1.5)); if (d < BLUE_R + 0.6) b.life = 99; });
        // the rival is dragged to it
        const r = hooks.rival;
        if (r?.present && dt > 0) { tmp.copy(p).sub(r.feet).setY(p.y - r.feet.y - 1); const d = tmp.length(); if (d < BLUE_PULL && d > 1.2) r.pull(tmp.normalize().multiplyScalar(14 * (1 - d / BLUE_PULL) + 3), dt); if (d < BLUE_R + 3) r.warded?.(3, 'blue', 0.5); }
        // motes drawn into it from all round, and a ring of them going round
        const n = 90 * realDt;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) {
          const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), d = 2 + 4 * Math.random(), lf = 0.35;
          const ox = Math.sin(b) * Math.cos(a) * d, oy = Math.cos(b) * d, oz = Math.sin(b) * Math.sin(a) * d;
          fx.spawn({ kind: Math.random() < 0.3 ? 5 : 3, x: p.x + ox, y: p.y + oy, z: p.z + oz, vx: -ox / lf, vy: -oy / lf, vz: -oz / lf, life: lf, size: [0.06, 0.02], colour: Math.random() < 0.5 ? [0.3, 0.6, 1] : [0.8, 0.92, 1], rot: 18 });
        }
        if (Math.random() < 6 * realDt) fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.3, size: [BLUE_R * 6, BLUE_R * 2], colour: [0.2, 0.45, 1], alpha: 0.4 });
        Object.assign(light, { x: p.x, y: p.y, z: p.z, r: 14, c: [0.4, 0.8, 3], power: Math.max(light.power, 0.9 * open) });
        if (blue.t >= BLUE_LIFE) {
          // it shuts: what it held is let go
          blue.on = false; blueBall.set(p, 0, 0);
          ruin?.fling(p, 10);
          heard?.('gojo', { what: 'shut' });
          for (let i = 0; i < 60; i++) fx.spawn({ kind: 3, x: p.x, y: p.y, z: p.z, vx: rnd(8), vy: rnd(8), vz: rnd(8), life: 0.4, size: [0.08, 0.02], colour: [0.4, 0.7, 1], drag: 2 });
        }
      }
    },
  };
  return api;
}
