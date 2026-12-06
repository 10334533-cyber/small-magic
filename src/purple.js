// Hollow Purple: two opposites made one.
//
// Held, two lights are gathered before the eye: at the left a blue one that draws everything to it (motes stream in),
// at the right a red one that throws everything off (sparks fly out). The longer it is held the nearer they come, and
// when they meet they are one, and purple: it stands there humming, crackling, ready.
// Let go before they meet, and both go out. Let go once they are one, and it goes: a sphere, small at first and
// swelling as it leaves, straight out along the look and never turning, and what it passes through is not there
// afterwards. Blocks and the trees are simply gone (taken out of the world: `ruin.erase`), and where it runs low the
// meadow is cut away under it in a long trench. It goes on for some way, then comes apart in a last flash.
import * as THREE from 'three';
import { AIR } from './air.js';

/** How long the two take to meet (s); how fast it goes (m/s); how far (m); how big it grows (radius, m), and how soon. */
const GATHER = 1.7, SPEED = 62, RANGE = 190, RMAX = 3.4, GROW = 0.35, FADE = 0.5;

export function createPurple({ air, world, fx, ruin, scene, heard }) {
  const U = air.uniforms, rnd = fx.rnd, shared = () => Object.fromEntries(Object.keys(U).map((k) => [k, U[k]]));
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const geo = new THREE.IcosahedronGeometry(1, 5);

  // A light that is a ball: hottest where it faces the eye, coloured at its rim, and stirring inside.
  const coreMat = (core, rim, swirl) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared(), uCore: { value: V(...core) }, uRim: { value: V(...rim) }, uOn: { value: 0 }, uSeed: { value: Math.random() * 20 }, uSwirl: { value: swirl }, uHuge: { value: 0 }, uClip: { value: new THREE.Vector4(0, 1, 0, -1e9) } },
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vW; varying vec3 vL; varying float vNear;
      void main() { vL = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vNear = smoothstep(1.15, 2.6, distance(cameraPosition, c) / length(modelMatrix[0].xyz)); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: AIR + /* glsl */ `
      uniform vec3 uCore; uniform vec3 uRim; uniform float uOn; uniform float uSeed; uniform float uSwirl; uniform vec4 uClip; uniform float uHuge;
      varying vec3 vN; varying vec3 vW; varying vec3 vL; varying float vNear;
      void main() {
        // (cut in two: what is on the far side of the cut is not there; at the cut, a rim of white)
        float cutD = dot(uClip.xyz, vW) - uClip.w;
        if (cutD < 0.0) discard;
        float f = clamp(dot(normalize(vN), normalize(cameraPosition - vW)), 0.0, 1.0);
        float t = uNow * uSwirl;
        float n = aNoise3(vL * 2.3 + vec3(t * 1.7 + uSeed, -t * 1.1, uSeed)) * 0.6 + aNoise3(vL * 5.5 - vec3(t * 3.1, uSeed, t * 2.3)) * 0.4;
        vec3 c = mix(uRim, uCore, smoothstep(0.2, 0.95, f + 0.35 * (n - 0.5)));
        // (veins of white run through it)
        c += uCore * 0.6 * smoothstep(0.72, 0.8, n);
        float a = (0.3 + 0.7 * f) * (0.7 + 0.6 * n);
        // (great, and near: lit at its rim and along its veins, and seen through at its middle, where it would be a wall of white)
        float rimK = pow(1.0 - f, 2.2);
        vec3 ch = uRim * (0.5 + 1.7 * rimK) + uCore * (1.1 * rimK * rimK + 0.55 * smoothstep(0.64, 0.8, n) * (0.3 + 0.7 * (1.0 - f)));
        c = mix(c, ch, uHuge); a = mix(a, 0.2 + 0.9 * rimK + 0.25 * n, uHuge);
        c += vec3(4.0, 3.4, 4.6) * (1.0 - smoothstep(0.0, 0.12, cutD)) * step(-1e8, uClip.w);
        // (close to the eye it would be a wall of white over the whole view: it thins as the eye comes near it)
        gl_FragColor = vec4(c * a * uOn * mix(mix(0.12, 1.0, vNear), 1.0, uHuge), 1.0);
      }`,
  });
  // and the glow round it, seen from inside a larger ball: brightest toward its middle, nothing at its edge
  const haloMat = (rim) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    uniforms: { uRim: { value: V(...rim) }, uOn: { value: 0 }, uClip: { value: new THREE.Vector4(0, 1, 0, -1e9) } },
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vR;
      void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vC = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vR = length(modelMatrix[0].xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uRim; uniform float uOn; uniform vec4 uClip; varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vR;
      void main() {
        if (dot(uClip.xyz, vW) - uClip.w < 0.0) discard;
        // (seen from inside the glow it would fill the whole view: it goes as the eye comes into it)
        float out_ = smoothstep(0.6, 1.05, distance(cameraPosition, vC) / vR);
        float f = abs(dot(normalize(vN), normalize(cameraPosition - vW))); gl_FragColor = vec4(uRim * pow(f, 3.0) * 0.55 * uOn * out_, 1.0);
      }`,
  });
  const ball = (core, rim, swirl) => {
    const g = new THREE.Group(), c = new THREE.Mesh(geo, coreMat(core, rim, swirl)), h = new THREE.Mesh(geo, haloMat(rim));
    h.scale.setScalar(1.9); g.add(c, h); g.visible = false; g.frustumCulled = c.frustumCulled = h.frustumCulled = false;
    c.renderOrder = 10; h.renderOrder = 9;
    scene.add(g);
    return { g, set(p, r, on) { g.visible = on > 0.004 && r > 0.001; if (!g.visible) return; g.position.copy(p); g.scale.setScalar(r); c.material.uniforms.uOn.value = on; h.material.uniforms.uOn.value = on; },
      huge(v) { c.material.uniforms.uHuge.value = v; },
      /** Only what is on the side of the plane (normal n, through a point at n·x = d) that n points to; or all of it (n null). */
      clip(n, d) { for (const m of [c, h]) { if (n) m.material.uniforms.uClip.value.set(n.x, n.y, n.z, d); else m.material.uniforms.uClip.value.set(0, 1, 0, -1e9); } } };
  };
  const blue = ball([2.0, 3.0, 4.4], [0.1, 0.35, 2.6], 1.4), red = ball([4.4, 2.4, 2.0], [2.8, 0.12, 0.08], 1.8), purple = ball([2.7, 1.5, 3.9], [1.5, 0.15, 3.2], 1.2), other = ball([2.7, 1.5, 3.9], [1.5, 0.15, 3.2], 1.2);
  // (cut in two by a Cleave: the way across the cut, the cut's plane, how long since, and where each half is)
  const cutN = V(), H1 = V(), H2 = V(), tmp2 = V();
  let cutOff = 0;

  const A = V(), P = V(), D = V(), R_ = V(), UP_ = V(), LB = V(), LR = V(), tmp = V(), WORLD_UP = V(0, 1, 0);
  const light = { x: 0, y: -999, z: 0, r: 1, c: [1, 1, 1], power: 0 };
  const VIOLET = [[0.75, 0.35, 1], [1, 0.85, 1], [0.55, 0.2, 1], [0.9, 0.6, 1]];
  const pick = (l) => l[Math.floor(Math.random() * l.length)];
  let phase = 'idle', t = 0, charge = 0, since = 0, R = 0, went = 0, buried = 0, cool = 0, fired = false;
  let shake = 0, fov = 0, white = 0, flash = 0, eaten = 0, heardAt = 0;
  let trench = [];
  /** The sphere of the two made one: how wide it swells (m), how long it takes, how long it stands. */
  let RB = 9, eatT = 0;
  // (and, for one that is great: how long it swells and stands, how far it is carried as it swells and which way from
  // where it began, whether the land under it is taken as cleanly as the rest, and whether it is drawn as a great one)
  let BS = 0.45, BT = 0.35, BF = 0, BC = false, BH = false, dugB = false;
  const B0 = V(), BW = V();
  /** How bright it is drawn: less for the sphere of the two made one, which is great and near, and was a blaze of white. */
  let dim = 1;
  const BLOOM = 0.45, STAND = 0.35;
  let held = null;

  /** The ground it ran through, cut away: what has been gathered of its path is gashed all at once. */
  function cut() {
    if (trench.length >= 2 && world.digs) {
      let w = 0, d = 0;
      for (const p of trench) { w += p[2]; d += p[3]; }
      w /= trench.length; d /= trench.length;
      world.gash(trench.map((p) => [p[0], p[1]]), w, d, { lip: 0.1 * d, small: 2 });
      const m = trench[Math.floor(trench.length / 2)];
      ruin?.heave(m[0], m[1], w, { sods: 5, clods: 12, power: 0.55, up: 0.8 });
    }
    trench = trench.length ? [trench[trench.length - 1]] : [];
  }

  /** It is at p, so big: what is there is not there any more. */
  function eat(p, r) {
    if (ruin) eaten += ruin.erase(p, r, { dir: D });
    const g = world.ground(p.x, p.z), pen = g - (p.y - r);
    // (not under their own feet: the ground is cut only once it is a few metres out)
    if (pen > 0 && went > 5) {
      const above = p.y - g, chord = above > 0 ? Math.sqrt(Math.max(0, r * r - above * above)) : r;
      if (g > world.water && chord > 0.4) {
        const last = trench[trench.length - 1];
        if (!last || Math.hypot(last[0] - p.x, last[1] - p.z) > 2) trench.push([p.x, p.z, Math.max(0.8, chord), Math.min(pen, r * 1.1, 3.6)]);
        if (trench.length >= 6) cut();
      }
      // (and the dust of it, thrown up off the ground to either side)
      if (Math.random() < 0.6) { const s = Math.random() < 0.5 ? -1 : 1; fx.spawn({ kind: 2, x: p.x + R_.x * s * chord, y: g + 0.3, z: p.z + R_.z * s * chord, vx: R_.x * s * (2 + 4 * Math.random()), vy: 2 + 3 * Math.random(), vz: R_.z * s * (2 + 4 * Math.random()), life: 1.6 + Math.random(), size: [0.8, 3.2], colour: g > world.water ? [0.55, 0.46, 0.4] : [0.9, 0.93, 1], alpha: 0.35, drag: 1.1 }); }
      buried = above < -r ? buried + 1 : 0;
    } else buried = 0;
  }

  function fizzle() {
    phase = 'idle'; charge = 0; cool = 0.5;
    heard?.('purple', { what: 'fizzle' });
    for (const [o, c] of [[LB, [0.4, 0.7, 1]], [LR, [1, 0.35, 0.2]]]) for (let i = 0; i < 18; i++) fx.spawn({ kind: 1, x: o.x, y: o.y, z: o.z, vx: rnd(1.5), vy: rnd(1.5), vz: rnd(1.5), life: 0.3 + 0.2 * Math.random(), size: [0.025, 0.008], colour: c, drag: 2 });
  }

  function launch(dir) {
    phase = 'fly'; since = 0; went = 0; buried = 0; eaten = 0; trench = []; fired = true; dim = 1; BH = false; purple.huge(0);
    P.copy(A); D.copy(dir).normalize(); R = 0.3;
    white = 0.45; flash = 1; fov = -6;
    heard?.('purple', { what: 'fire' });
    // (it leaves with a ring of light and a spray of sparks backward)
    for (let i = 0; i < 90; i++) { const a = Math.random() * 6.283, s = 3 + 9 * Math.random(); tmp.copy(R_).multiplyScalar(Math.cos(a)).addScaledVector(UP_, Math.sin(a)); fx.spawn({ kind: 1, x: A.x, y: A.y, z: A.z, vx: tmp.x * s - D.x * 3, vy: tmp.y * s - D.y * 3, vz: tmp.z * s - D.z * 3, life: 0.4 + 0.5 * Math.random(), size: [0.05, 0.012], colour: pick(VIOLET), drag: 2.2 }); }
    fx.spawn({ kind: 6, x: A.x, y: A.y, z: A.z, life: 0.25, size: [0.6, 5], colour: [0.85, 0.6, 1], alpha: 0.9 });
  }

  function end() {
    cut();
    phase = 'fade'; since = 0;
    heard?.('purple', { what: 'end', p: P.clone() });
    for (let i = 0; i < 160; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = 6 + 22 * Math.random(); fx.spawn({ kind: 1, x: P.x, y: P.y, z: P.z, vx: Math.sin(b) * Math.cos(a) * s, vy: Math.cos(b) * s, vz: Math.sin(b) * Math.sin(a) * s, life: 0.6 + 0.8 * Math.random(), size: [0.1, 0.03], colour: pick(VIOLET), drag: 1.2 }); }
    fx.spawn({ kind: 6, x: P.x, y: P.y, z: P.z, life: 0.4, size: [R, R * (dim < 1 ? 1.6 : 5)], colour: [0.85, 0.6, 1], alpha: dim < 1 ? 0.25 : 0.8 });
  }

  const api = {
    /** idle, gather (the two coming together), ready (one, and purple), fly, fade. */
    get phase() { return phase; },
    get busy() { return phase !== 'idle'; },
    /** How far the two have come together (0 to 1). */
    get charge() { return phase === 'gather' ? charge : phase === 'ready' ? 1 : 0; },
    /** Whether it went this frame (once). */
    get fired() { const f = fired; fired = false; return f; },
    get centre() { return phase === 'fly' || phase === 'fade' || phase === 'split' || phase === 'bloom' ? P : A; },
    /** Which way it flies. */
    get way() { return D; },
    /** In flight within r of `at`, it is turned toward `way` by k (0 to 1): Sky Manipulation drawing it aside. */
    /** Held at 'at' (Sky Manipulation's strand has it): it neither goes on nor eats; null: let go, along 'way' (if given). */
    keep(at, way = null) { if (phase !== 'fly') return false; if (at) { if (!held) held = V(); held.copy(at); } else { held = null; if (way) D.copy(way).normalize(); } return true; },
    get held() { return Boolean(held); },
    bend(at, r, way, k) { if (phase !== 'fly' || P.distanceTo(at) > r + R) return false; D.lerp(tmp.copy(way).normalize(), k).normalize(); return true; },
    /** Its radius now (m), as it flies. */
    get radius() { return phase === 'fly' || phase === 'bloom' ? R : 0; },
    /**
     * A cut is made (cleave.js onCut: the sheet through `eye` with normal `n`, from e1 round theta, out to reach). If it
     * passes through it in flight, it is cut in two: the halves part across the cut and go out, and erase nothing
     * more. Says whether it was cut.
     */
    cutBy({ eye: E, n, e1, e2, theta, reach }) {
      if (phase !== 'fly') return false;
      tmp.copy(P).sub(E);
      const off = tmp.dot(n), far = tmp.length();
      if (Math.abs(off) > R * 0.95 || far > reach + R) return false;
      const a = Math.atan2(tmp.dot(e2), tmp.dot(e1)), lo = Math.min(0, theta) - 0.12, hi = Math.max(0, theta) + 0.12;
      if (a < lo || a > hi) return false;
      phase = 'split'; since = 0; cutN.copy(n); cutOff = off; H1.copy(P); H2.copy(P);
      fired = false; flash = 1; white = Math.max(white, 0.25);
      heard?.('purple', { what: 'cut', p: P.clone() });
      // (light along the cut, where it passed through)
      for (let i = 0; i < 120; i++) { const t = Math.random() * 6.283, u = Math.sqrt(Math.random()) * R; tmp2.copy(e1).multiplyScalar(Math.cos(t) * u).addScaledVector(V().crossVectors(n, e1), Math.sin(t) * u); fx.spawn({ kind: 1, x: P.x + tmp2.x - n.x * off, y: P.y + tmp2.y - n.y * off, z: P.z + tmp2.z - n.z * off, vx: n.x * (Math.random() < 0.5 ? -8 : 8) + rnd(3), vy: rnd(3), vz: n.z * (Math.random() < 0.5 ? -8 : 8) + rnd(3), life: 0.4 + 0.5 * Math.random(), size: [0.08, 0.02], colour: Math.random() < 0.5 ? [1, 0.9, 1] : [0.75, 0.35, 1], drag: 1.8 }); }
      return true;
    },
    light,
    get shake() { return shake; }, get fov() { return fov; }, get white() { return white; },
    /**
     * Each frame while it is the spell in hand: the button, the eye and the way it looks. Held, the two are gathered
     * before the eye; let go, it goes if they have met, and comes to nothing if not.
     */
    hold(down, eye, dir, dt) {
      R_.crossVectors(dir, WORLD_UP); if (R_.lengthSq() < 1e-4) R_.set(1, 0, 0); R_.normalize();
      UP_.crossVectors(R_, dir).normalize();
      if (phase === 'gather' || phase === 'ready' || phase === 'idle') A.copy(eye).addScaledVector(dir, 1.55).addScaledVector(UP_, -0.2);
      cool = Math.max(0, cool - dt);
      if (phase === 'idle' && down && cool <= 0) { phase = 'gather'; t = 0; charge = 0; heard?.('purple', { what: 'gather' }); }
      if (phase === 'gather') {
        if (!down) return fizzle();
        t += dt; charge = Math.min(1, t / GATHER);
        if (charge >= 1) {
          phase = 'ready'; flash = 1; white = Math.max(white, 0.2);
          heard?.('purple', { what: 'merge' });
          for (let i = 0; i < 70; i++) fx.spawn({ kind: 1, x: A.x, y: A.y, z: A.z, vx: rnd(4), vy: rnd(4), vz: rnd(4), life: 0.3 + 0.3 * Math.random(), size: [0.04, 0.01], colour: pick(VIOLET), drag: 3 });
        }
      } else if (phase === 'ready' && !down) launch(dir);
    },
    /** Loosed at once from `at` along dir, gathered or not (Red and Blue have met there). Says whether it went. */
    loose(at, dir) {
      if (phase === 'fly' || phase === 'split') return false;
      A.copy(at); R_.crossVectors(dir, WORLD_UP); if (R_.lengthSq() < 1e-4) R_.set(1, 0, 0); R_.normalize(); UP_.crossVectors(R_, dir).normalize();
      launch(dir); went = 6;
      return true;
    },
    /**
     * It swells out of `at`, as wide as r, all at once (Red and Blue have met there): a sphere in which nothing is left.
     * `way`, `far`: carried so far that way as it swells, by the same easing, so that where it ends holds all it was
     * (far no more than r); `swell`, `stand`: how long (s); `clean`: the land in it is taken with the rest as it
     * reaches its greatest, with no bank and nothing thrown; `huge`: drawn as a great one, by its rim.
     */
    bloom(at, r, { way = null, far = 0, swell = BLOOM, stand = STAND, clean = false, bright = 0.36, huge = false } = {}) {
      phase = 'bloom'; since = 0; P.copy(at); RB = r; R = 0.5; eatT = 0; fired = true; dim = bright;
      B0.copy(at); BF = way ? far : 0; if (way) BW.copy(way).normalize(); BS = swell; BT = stand; BC = clean; BH = huge; dugB = false; purple.huge(huge ? 1 : 0);
      white = 0.3; flash = 1; fov = -10;
      heard?.('purple', { what: 'fire' });
    },
    /** It is put away (another spell is taken up): one gathered comes to nothing; one on its way goes on. */
    cancel() { if (phase === 'gather' || phase === 'ready') fizzle(); },
    /** It is all gone at once (the meadow is put back, or time wound back over it). */
    clear() { phase = 'idle'; charge = 0; trench = []; BH = false; purple.huge(0); shake = 0; white = 0; fov = 0; light.power = 0; blue.set(A, 0, 0); red.set(A, 0, 0); purple.set(A, 0, 0); other.set(A, 0, 0); purple.clip(null); other.clip(null); },
    update(dt, realDt, eye) {
      light.power = 0; shake = 0;
      flash = Math.max(0, flash - realDt * 4);
      white = Math.max(0, white - realDt * 2.2);
      fov += (0 - fov) * Math.min(1, realDt * 5);
      if (phase === 'gather') {
        // the two, coming together, and turning about one another as they come
        const e = charge * charge * (3 - 2 * charge), sep = 0.62 * (1 - e), turn = 2.2 * charge * charge, r = 0.07 + 0.08 * charge;
        tmp.copy(R_).multiplyScalar(Math.cos(turn)).addScaledVector(UP_, Math.sin(turn));
        LB.copy(A).addScaledVector(tmp, -sep); LR.copy(A).addScaledVector(tmp, sep);
        const pulse = 1 + 0.12 * Math.sin(U.uNow.value * 30);
        blue.set(LB, r * pulse, 1); red.set(LR, r * (2 - pulse), 1); purple.set(A, 0, 0);
        // Blue draws in: motes stream to it from all round
        const n = (40 + 60 * charge) * realDt;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) {
          const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), d = 0.35 + 0.5 * Math.random(), life = 0.3;
          const ox = Math.sin(b) * Math.cos(a) * d, oy = Math.cos(b) * d, oz = Math.sin(b) * Math.sin(a) * d;
          fx.spawn({ kind: 3, x: LB.x + ox, y: LB.y + oy, z: LB.z + oz, vx: -ox / life, vy: -oy / life, vz: -oz / life, life, size: [0.035, 0.012], colour: Math.random() < 0.5 ? [0.35, 0.65, 1] : [0.8, 0.92, 1] });
        }
        // Red throws out: sparks fly off it
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) {
          const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = 1.2 + 1.6 * Math.random();
          fx.spawn({ kind: 1, x: LR.x, y: LR.y, z: LR.z, vx: Math.sin(b) * Math.cos(a) * s, vy: Math.cos(b) * s, vz: Math.sin(b) * Math.sin(a) * s, life: 0.25 + 0.15 * Math.random(), size: [0.025, 0.008], colour: Math.random() < 0.5 ? [1, 0.3, 0.15] : [1, 0.7, 0.5], drag: 1.5 });
        }
        // and as they come near, the air between them crackles
        if (charge > 0.55) { const m = 40 * (charge - 0.55) * realDt * 4; for (let q = Math.floor(m) + (Math.random() < m % 1 ? 1 : 0); q > 0; q--) { const u = Math.random(); tmp.copy(LB).lerp(LR, u); fx.spawn({ kind: 1, x: tmp.x, y: tmp.y, z: tmp.z, vx: rnd(1.2), vy: rnd(1.2), vz: rnd(1.2), life: 0.12, size: [0.03, 0.01], colour: pick(VIOLET) }); } }
        Object.assign(light, { x: A.x, y: A.y, z: A.z, r: 7, c: [0.6 + 0.8 * charge, 0.3, 1.6], power: 0.4 + 0.5 * charge });
      } else if (phase === 'ready') {
        // one, and purple: humming, crackling
        const r = 0.2 + 0.025 * Math.sin(U.uNow.value * 40) + 0.12 * flash;
        blue.set(A, 0, 0); red.set(A, 0, 0); purple.set(A, r, 1);
        const n = 70 * realDt;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = 0.6 + 1.2 * Math.random(); fx.spawn({ kind: 1, x: A.x, y: A.y, z: A.z, vx: Math.sin(b) * Math.cos(a) * s, vy: Math.cos(b) * s, vz: Math.sin(b) * Math.sin(a) * s, life: 0.18 + 0.12 * Math.random(), size: [0.025, 0.008], colour: pick(VIOLET) }); }
        Object.assign(light, { x: A.x, y: A.y, z: A.z, r: 10, c: [1.4, 0.4, 2.4], power: 1 });
        shake = 0.04;
      } else if (phase === 'fly') {
        since += dt;
        R = 0.3 + (RMAX - 0.3) * (1 - (1 - Math.min(1, since / GROW)) ** 3);
        // (in steps no longer than a metre, so that it passes through nothing without touching it)
        // (held in a strand of grabbed space: drawn along with it, eating nothing)
        if (held) { P.lerp(held, Math.min(1, realDt * 10)); }
        const step = held ? 0 : SPEED * dt, n = held ? 0 : Math.max(1, Math.ceil(step / 1));
        for (let i = 0; i < n && phase === 'fly'; i++) {
          P.addScaledVector(D, step / n); went += step / n;
          eat(P, R);
          if (went >= RANGE || buried > 10 || P.y < world.water - 30) end();
        }
        if (eaten > 0 && realDt > 0 && (heardAt -= realDt) <= 0) { heard?.('purple', { what: 'eat', n: eaten, p: P.clone() }); eaten = 0; heardAt = 0.18; }
        purple.set(P, R * (1 + 0.03 * Math.sin(U.uNow.value * 50)), 1);
        // what streams off it: a wake of violet light, sparks, a darker haze behind
        const m = 260 * dt;
        for (let q = Math.floor(m) + (Math.random() < m % 1 ? 1 : 0); q > 0; q--) {
          const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), rr = R * (0.6 + 0.4 * Math.random()), back = R * 2.5 * Math.random();
          const ox = Math.sin(b) * Math.cos(a), oy = Math.cos(b), oz = Math.sin(b) * Math.sin(a), x = P.x + ox * rr - D.x * back, y = P.y + oy * rr - D.y * back, z = P.z + oz * rr - D.z * back, k = Math.random();
          if (k < 0.45) fx.spawn({ kind: 1, x, y, z, vx: ox * (3 + 6 * Math.random()), vy: oy * (3 + 6 * Math.random()), vz: oz * (3 + 6 * Math.random()), life: 0.4 + 0.5 * Math.random(), size: [0.08, 0.02], colour: pick(VIOLET), drag: 1.5 });
          else if (k < 0.75) fx.spawn({ kind: 6, x, y, z, vx: ox * 1.5, vy: oy * 1.5, vz: oz * 1.5, life: 0.35 + 0.3 * Math.random(), size: [R * 0.4, R * 1.2], colour: [0.6, 0.25, 1], alpha: 0.12 });
          else fx.spawn({ kind: 2, x, y, z, vx: ox * 0.8, vy: 0.4 + oy * 0.8, vz: oz * 0.8, life: 1.2 + 0.8 * Math.random(), size: [R * 0.3, R * 1.1], colour: [0.22, 0.1, 0.35], alpha: 0.28, drag: 0.8 });
        }
        Object.assign(light, { x: P.x, y: P.y, z: P.z, r: 34, c: [1.7, 0.55, 2.8], power: Math.min(1, since * 6) });
        const near = Math.max(0, 1 - P.distanceTo(eye) / 70);
        shake = 0.18 + 0.6 * near;
      } else if (phase === 'bloom') {
        // swelling out of the place where they met, and what is in it is not there afterwards
        since += dt;
        const u = Math.min(1, since / BS), e = 1 - (1 - u) ** 3;
        R = 0.5 + (RB - 0.5) * e; if (BF > 0) P.copy(B0).addScaledVector(BW, BF * e);
        if (BC && !dugB && u >= 1) {
          // (the land in it is gone as the rest is, cut as a ball cuts it, no bank, nothing thrown: seven hollows laid over
          // one another, one at its middle and six round it, each as deep as the ball goes there and only where there is
          // land; one hollow at its middle alone dug nothing at all when its middle stood over water)
          dugB = true;
          const g0 = world.ground(P.x, P.z), above = P.y - g0, chord = above > 0 ? Math.sqrt(Math.max(0, R * R - above * above)) : R;
          // (where the land can be cut as a ball cuts it, it is: the ball's own shape, as deep as it goes)
          if (world.digs && world.scoop) { if (world.scoop(P.x, P.y, P.z, R * 0.985, { later: true }) > 0) world.tellDug?.(Infinity, 3); }
          else if (world.digs && chord > 1) {
            let any = false;
            for (let i = 0; i < 7; i++) {
              const a = i * 1.0472, d = i ? chord / 3 : 0, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, g = world.ground(x, z), pen = g - (P.y - Math.sqrt(Math.max(0, R * R - d * d)));
              if (pen > 0.3 && g > world.water) { world.dig(x, z, chord * 0.43, Math.min(pen, 14) / 4.7, { lip: 0, rays: 0, spread: 1.25, later: true }); any = true; }
            }
            if (any) world.tellDug?.(Infinity, 3);
          }
        }
        if ((eatT -= dt) <= 0) { eatT = 0.05; if (ruin) eaten += ruin.erase(P, R, {}); }
        purple.set(P, R * (1 + 0.03 * Math.sin(U.uNow.value * 50)), dim);
        const m = (BH ? 140 + RB * 16 : 140) * dt;
        for (let q = Math.floor(m) + (Math.random() < m % 1 ? 1 : 0); q > 0; q--) {
          const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), ox = Math.sin(b) * Math.cos(a), oy = Math.cos(b), oz = Math.sin(b) * Math.sin(a), k = Math.random();
          // (a great one draws light in to itself from round it: it takes, and throws nothing)
          if (BH && k < 0.72) { const o = R * (1.08 + 0.45 * Math.random()), s = -(9 + 16 * Math.random()), x = P.x + ox * o, z = P.z + oz * o; fx.spawn({ kind: 1, x, y: Math.max(P.y + oy * o, world.ground(x, z) + 0.2), z, vx: ox * s, vy: oy * s, vz: oz * s, life: 0.35 + 0.4 * Math.random(), size: [0.18, 0.035], colour: pick(VIOLET), drag: 0.4 }); }
          else if (k < 0.6) fx.spawn({ kind: 1, x: P.x + ox * R, y: P.y + oy * R, z: P.z + oz * R, vx: ox * (6 + 12 * Math.random()), vy: oy * (6 + 12 * Math.random()), vz: oz * (6 + 12 * Math.random()), life: 0.4 + 0.5 * Math.random(), size: [0.1, 0.025], colour: pick(VIOLET), drag: 1.5 });
          else fx.spawn({ kind: 2, x: P.x + ox * R, y: P.y + oy * R, z: P.z + oz * R, vx: ox * 3, vy: 0.5 + oy * 3, vz: oz * 3, life: 1.5 + Math.random(), size: [R * 0.2, R * 0.7], colour: [0.22, 0.1, 0.35], alpha: 0.3, drag: 0.8 });
        }
        if (eaten > 0 && realDt > 0 && (heardAt -= realDt) <= 0) { heard?.('purple', { what: 'eat', n: eaten, p: P.clone() }); eaten = 0; heardAt = 0.15; }
        Object.assign(light, { x: P.x, y: P.y, z: P.z, r: Math.max(40, RB * 3.4), c: [1.9, 0.7, 3], power: BH ? 1.25 : 0.55 });
        shake = 0.5 + 1.2 * Math.max(0, 1 - P.distanceTo(eye) / Math.max(60, RB * 4));
        if (since >= BS + BT) {
          // (the land under it is gone too: a hollow where it touched)
          const g = world.ground(P.x, P.z), pen = g - (P.y - R);
          if (!BC && world.digs && pen > 0.3 && g > world.water) { const above = P.y - g, chord = above > 0 ? Math.sqrt(Math.max(0, R * R - above * above)) : R; world.gash([[P.x - chord * 0.5, P.z], [P.x + chord * 0.5, P.z]], chord, Math.min(pen, R), { lip: 0.1 * pen, small: 2 }); ruin?.heave(P.x, P.z, chord, { sods: 10, clods: 24, power: 0.8, up: 1 }); }
          end();
        }
      } else if (phase === 'split') {
        // the two halves of it, parting across the cut and going on a little, fading; each only its own side of the cut
        since += dt;
        const u = Math.min(1, since / 0.75), part = 9 * since * (1 - 0.35 * u), on = (1 - u) ** 1.5;
        P.addScaledVector(D, SPEED * 0.25 * dt * (1 - u));
        H1.copy(P).addScaledVector(cutN, part); H2.copy(P).addScaledVector(cutN, -part);
        // (the cut goes with it: through it where it was cut through it)
        const plane = cutN.dot(P) - cutOff;
        purple.clip(cutN, plane + part); other.clip(tmp.copy(cutN).negate(), -(plane - part));
        purple.set(H1, R * (1 - 0.25 * u), on); other.set(H2, R * (1 - 0.25 * u), on);
        Object.assign(light, { x: P.x, y: P.y, z: P.z, r: 30, c: [1.7, 0.55, 2.8], power: on });
        if (u >= 1) { phase = 'idle'; cool = 0.6; purple.set(P, 0, 0); other.set(P, 0, 0); purple.clip(null); other.clip(null); }
      } else if (phase === 'fade') {
        since += dt;
        const u = Math.min(1, since / FADE);
        purple.set(P, R * (BH ? 1 - 0.35 * u : 1 + 0.6 * u), dim * (1 - u) ** 2);
        Object.assign(light, { x: P.x, y: P.y, z: P.z, r: 40, c: [1.9, 0.7, 3], power: (1 - u) ** 2 });
        shake = 0.3 * (1 - u) * Math.max(0, 1 - P.distanceTo(eye) / 90);
        if (u >= 1) { phase = 'idle'; cool = 0.6; purple.set(P, 0, 0); }
      } else { blue.set(A, 0, 0); red.set(A, 0, 0); purple.set(A, 0, 0); }
    },
  };
  return api;
}
