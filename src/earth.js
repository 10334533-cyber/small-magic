// Earth magic: circles written on the ground, and out of each a pillar of rock that goes after the rival.
//
// Held, the look writes circles of runes on the ground where it falls, one wherever it has gone far enough from the
// last (as many as eight), each glowing the colour of hot earth. Let go, and out of each, one after another, a pillar
// of rock breaks from the ground: it rises, and bends after the rival wherever it goes, and does not stop until it
// reaches it (or, with no rival, the place the look was on), and there it strikes and throws it. Through what is
// built it smashes its way.
//
// The pillars are of rock: pieces of the physics, laid one on the next as each grows (ruin.rock). They stand until
// something breaks them, and are never taken away by time; and broken somewhere along its length, all of a pillar
// comes down: on its way to its mark as well (a pillar coming at you can be struck down), and then it goes no further.
import * as THREE from 'three';

/** Circles: how big (m), how far apart at least (m), how many at most. */
const CIRCLE_R = 1.5, APART = 3.2, MOST = 8;
/** Pillars: how fast each grows (m/s), how hard it turns after its mark (rad/s at first, and more each second), how long each piece is (m), how many pieces at most, how near is a strike (m), how far apart they start (s). */
const SPEED = 34, TURN = 2.5, TURN_MORE = 9, SEG = 2.4, LONGEST = 45, NEAR = 2, STAGGER = 0.09;
/** The spike at a pillar's head: how long, how broad at its foot (m). */
const SPIKE_L = 4.2, SPIKE_R = 1.35;

export function createEarth({ scene, world, ruin, fx, camera, heard }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = fx.rnd;
  // ---- the spikes: a point of rock at each pillar's head, going with it as it grows, gone when it comes down ----
  const spikeGeo = new THREE.ConeGeometry(SPIKE_R, SPIKE_L, 6, 1); spikeGeo.translate(0, SPIKE_L / 2, 0);
  const spikeMat = new THREE.MeshStandardMaterial({ color: '#7d6c58', roughness: 0.95, flatShading: true });
  const spikes = Array.from({ length: MOST * 2 }, () => { const m = new THREE.Mesh(spikeGeo, spikeMat); m.visible = false; m.castShadow = true; scene?.add(m); return m; });
  let spikeNext = 0;
  const UPV = V(0, 1, 0);
  const placeSpike = (P) => { if (!P.spike) return; P.spike.position.copy(P.head); P.spike.quaternion.setFromUnitVectors(UPV, P.v); P.spike.visible = true; };
  // ---- the circles: flat quads on the ground, each drawn with its runes ----
  const POOL = MOST * 2;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  const aC = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 4), 4), aS = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3);
  for (const a of [aC, aS]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aC', aC); g.setAttribute('aS', aS);
  g.instanceCount = POOL;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uNow: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec4 aC; attribute vec3 aS; uniform float uNow; varying vec2 vP; varying vec3 vS; varying float vAge;
      void main() {
        // (aC: where, and how big; aS: when it was written, when it broke (or -99), its seed)
        vP = position.xz; vS = aS; vAge = uNow - aS.x;
        float grow = smoothstep(0.0, 0.18, vAge);
        vec3 p = aC.xyz + vec3(position.x, 0.0, position.z) * aC.w * mix(0.4, 1.0, grow);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNow; varying vec2 vP; varying vec3 vS; varying float vAge;
      float hash(float x) { return fract(sin(x * 91.7 + vS.z) * 43758.5); }
      void main() {
        if (vS.x < -50.0) discard;
        float r = length(vP), a = atan(vP.y, vP.x);
        if (r > 1.0) discard;
        // rings, an outer band of runes, spokes, a square turned within: drawn in light
        float ring = 1.0 - smoothstep(0.0, 0.025, abs(r - 0.95)) + 1.0 - smoothstep(0.0, 0.02, abs(r - 0.72)) + 1.0 - smoothstep(0.0, 0.02, abs(r - 0.3));
        float slot = floor((a + 3.14159) / 6.28318 * 28.0), u = fract((a + 3.14159) / 6.28318 * 28.0);
        float rune = step(0.78, r) * step(r, 0.9) * step(0.2, u) * step(u, 0.8) * step(0.45, hash(slot)) * (1.0 - step(0.35, abs(fract((r - 0.78) / 0.12 * (1.0 + floor(hash(slot + 9.0) * 3.0))) - 0.5) * 2.0 - 0.6));
        float spoke = (1.0 - smoothstep(0.0, 0.03, abs(fract((a + uNow * 0.3) / 6.28318 * 6.0) - 0.5) * 2.0 * r * 3.0)) * step(0.3, r) * step(r, 0.72);
        vec2 q = mat2(cos(uNow * 0.4), -sin(uNow * 0.4), sin(uNow * 0.4), cos(uNow * 0.4)) * vP;
        float sq = (1.0 - smoothstep(0.0, 0.02, abs(max(abs(q.x), abs(q.y)) - 0.5))) * step(r, 0.72);
        float m = clamp(ring + rune + spoke * 0.6 + sq, 0.0, 1.5);
        float on = smoothstep(0.0, 0.18, vAge);
        // (as its pillar breaks out of it, it flares and goes out)
        float gone = vS.y > -50.0 ? clamp((uNow - vS.y) / 0.6, 0.0, 1.0) : 0.0, flare = vS.y > -50.0 ? exp(-(uNow - vS.y) * 6.0) : 0.0;
        vec3 col = vec3(1.6, 0.9, 0.35) * m * (1.0 + 2.5 * flare) + vec3(0.6, 0.3, 0.1) * (1.0 - r) * 0.25;
        gl_FragColor = vec4(col * on * (1.0 - gone), 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 6;
  scene.add(mesh);
  aS.array.fill(-99); aS.needsUpdate = true;

  const hooks = { rival: null, block: null, impact: null };
  const circles = [], pillars = [];
  let phase = 'idle', clock = 0, slot = 0, shake = 0, wait = 0;
  const mark = V(), tmp = V(), tmp2 = V();

  function writeCircle(c) { aC.array.set([c.p.x, c.p.y, c.p.z, CIRCLE_R], c.i * 4); aS.array.set([c.born, c.broke, c.seed], c.i * 3); aC.needsUpdate = aS.needsUpdate = true; }
  /** Where the look meets the ground, near enough to write on (or nothing). */
  function onGround(eye, dir) {
    const hit = world.aim(eye, dir, 60);
    if (hit.none || hit.dist > 60) return null;
    return V(hit.point.x, Math.max(world.ground(hit.point.x, hit.point.z), world.water) + 0.08, hit.point.z);
  }
  /** What a pillar goes after now: the rival, if there is one; else the place the look was on. */
  const goal = (out) => { const r = hooks.rival; return r?.present ? out.set(r.feet.x, r.feet.y + 1.1, r.feet.z) : out.copy(mark); };

  /** A pillar breaks out of a circle. */
  function rise(c) {
    c.broke = clock; writeCircle(c);
    heard?.('golem', { what: 'step', x: c.p.x, z: c.p.z });
    shake = Math.max(shake, 0.5);
    // (the ground round it breaks, and is thrown: not dug, since digging lets go of all that stands near, its neighbours' pillars too)
    ruin?.heave(c.p.x, c.p.z, 2.2, { sods: 4, clods: 10, power: 0.45 });
    for (let k = 0; k < 30; k++) fx.spawn({ kind: 2, x: c.p.x + rnd(1.6), y: c.p.y + 0.3, z: c.p.z + rnd(1.6), vx: rnd(3), vy: 1 + 3 * Math.random(), vz: rnd(3), life: 1.2 + Math.random(), size: [0.6, 2.4], colour: [0.55, 0.45, 0.36], alpha: 0.35, drag: 1 });
    pillars.push({ head: c.p.clone().setY(c.p.y - 0.15), v: V(0, 1, 0), t: 0, since: 0, segs: [], done: false, broken: -1, spike: spikes[spikeNext++ % spikes.length] });
  }
  /** A pillar reaches what it went after: it strikes. */
  function strike(P) {
    P.done = true;
    const p = P.head;
    heard?.('golem', { what: 'slam', x: p.x, z: p.z });
    shake = Math.max(shake, 0.9 * Math.max(0.3, 1 - p.distanceTo(camera.position) / 50));
    // (only what is built is broken where it strikes; and its own pieces, roused by that, are kept standing)
    if (ruin?.touches(p, 1.2)) { ruin.blast(p, 2.2, 1.6); for (const sg of P.segs) ruin.keep(sg.k); }
    const r = hooks.rival;
    if (r?.present && p.distanceTo(tmp.set(r.feet.x, r.feet.y + 1.1, r.feet.z)) < NEAR + 1 && !hooks.block?.(V().copy(p).addScaledVector(P.v, -3), p)) { tmp2.copy(P.v).multiplyScalar(22); tmp2.y = Math.max(tmp2.y, 8); r.knock(tmp2); r.warded?.(8); hooks.impact?.(p.clone()); }
    for (let k = 0; k < 40; k++) fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: P.v.x * 6 + rnd(7), vy: 2 + rnd(6), vz: P.v.z * 6 + rnd(7), life: 0.4 + 0.4 * Math.random(), size: [0.08, 0.02], colour: [1, 0.75, 0.4], grav: -9, drag: 1 });
    for (let k = 0; k < 10; k++) fx.spawn({ kind: 2, x: p.x + rnd(1), y: p.y, z: p.z + rnd(1), vx: rnd(3), vy: 1 + 2 * Math.random(), vz: rnd(3), life: 1.5 + Math.random(), size: [0.8, 2.6], colour: [0.55, 0.47, 0.4], alpha: 0.35, drag: 1 });
  }

  const api = {
    get phase() { return phase; },
    /** While it is held: circles being written. */
    get drawing() { return phase === 'draw'; },
    get charge() { return circles.filter((c) => c.broke < -50).length / MOST; },
    get shake() { return shake; },
    /** The pillars as they are (for checks): where each head is, how many pieces, whether it has struck. */
    get pillars() { return pillars.map((P) => ({ head: P.head.clone(), segs: P.segs.length, done: P.done, broken: P.broken, mid: P.segs.length ? P.head.clone().addScaledVector(P.v, -SEG * P.segs.length * 0.5) : null })); },
    /** Whom the pillars go after: { present, feet, knock(v), warded() }. */
    set rival(r) { hooks.rival = r; },
    /** A ward between: fn(a, b) says whether one stands between a and b (then the blow is taken by it). */
    set block(fn) { hooks.block = fn; },
    /** Told where a pillar's blow lands on whom it went after: fn(p). */
    set impact(fn) { hooks.impact = fn; },
    /** A circle written at p, by one who has no look to write with (the rival). */
    circleAt(p) {
      const at = V(p.x, Math.max(world.ground(p.x, p.z), world.water) + 0.08, p.z), c = { i: slot++ % POOL, p: at, born: clock, broke: -99, seed: Math.random() * 50, at: 0 };
      circles.push(c); writeCircle(c); heard?.('zoltraak', { what: 'write' });
    },
    /** Every circle written and not yet broken opens, one after another. */
    loose() { circles.filter((c) => c.broke < -50 && !c.waiting).forEach((c, n) => { c.at = clock + n * STAGGER; c.waiting = true; }); },
    /** Each frame while it is in hand: the button, the eye and the way it looks. Held, it writes; let go, the pillars rise. */
    hold(down, eye, dir) {
      if (down && phase === 'idle' && wait <= 0) { phase = 'draw'; heard?.('zoltraak', { what: 'begin' }); }
      if (phase !== 'draw') return;
      const at = onGround(eye, dir);
      if (at) {
        mark.copy(at);
        const fresh = circles.filter((c) => c.broke < -50);
        if (fresh.length < MOST && !fresh.some((c) => c.p.distanceTo(at) < APART)) {
          const c = { i: slot++ % POOL, p: at, born: clock, broke: -99, seed: Math.random() * 50, at: 0 };
          circles.push(c); writeCircle(c);
          heard?.('zoltraak', { what: 'write' });
          for (let k = 0; k < 16; k++) fx.spawn({ kind: 3, x: at.x + rnd(CIRCLE_R), y: at.y + 0.1, z: at.z + rnd(CIRCLE_R), vy: 0.6 + Math.random(), life: 0.5, size: [0.08, 0.02], colour: [1, 0.7, 0.35] });
        }
      }
      if (!down) {
        // let go: each circle in turn breaks open and its pillar rises
        phase = 'idle'; wait = 0.3;
        circles.filter((c) => c.broke < -50).forEach((c, n) => { c.at = clock + n * STAGGER; c.waiting = true; });
      }
    },
    /** It is put away (another spell taken up) while circles are being written: they rise as they are. */
    cancel() { if (phase === 'draw') api.hold(false, camera.position, camera.getWorldDirection(tmp)); },
    clear() { phase = 'idle'; circles.length = 0; pillars.length = 0; for (const m of spikes) m.visible = false; aS.array.fill(-99); aS.needsUpdate = true; },
    update(dt, realDt) {
      clock += realDt; mat.uniforms.uNow.value = clock;
      shake = Math.max(0, shake - realDt * 2.5); wait = Math.max(0, wait - realDt);
      for (const c of circles) if (c.waiting && clock >= c.at) { c.waiting = false; rise(c); }
      // (circles whose pillars rose a while ago are forgotten)
      for (let i = circles.length - 1; i >= 0; i--) if (circles[i].broke > -50 && clock - circles[i].broke > 1) { aS.array[circles[i].i * 3] = -99; aS.needsUpdate = true; circles.splice(i, 1); }
      // ---- the pillars ----
      for (let n = pillars.length - 1; n >= 0; n--) {
        const P = pillars[n];
        // broken somewhere: it comes down whole, in pieces, and goes after no one any more: as it grows and turns
        // after its mark as well as once it has struck (so that it can be struck down on its way: parried)
        // (but not by what it smashes through itself: its two head pieces are not counted while its head is in what is built)
        // (broken anywhere: it does not stand on what is left, it comes down whole, in pieces)
        if (P.broken < 0) for (let i = 0; i < P.segs.length; i++) if (!(!P.done && clock - (P.smashT ?? -9) < 0.4 && i >= P.segs.length - 2) && ruin?.loose(P.segs[i].k)) { P.broken = i; for (let j = 0; j < P.segs.length; j++) ruin.drop(P.segs[j].k); if (P.spike) { P.spike.visible = false; for (let q = 0; q < 14; q++) fx.spawn({ kind: 2, x: P.head.x + rnd(1), y: P.head.y + rnd(1), z: P.head.z + rnd(1), vx: rnd(3), vy: rnd(3), vz: rnd(3), life: 1.2, size: [0.6, 2], colour: [0.5, 0.43, 0.36], alpha: 0.35, drag: 1 }); } break; }
        if (P.broken >= 0) { pillars.splice(n, 1); continue; }
        if (P.done) continue;
        if (dt <= 0) continue;
        P.t += dt;
        const g0 = goal(tmp), to = tmp2.copy(g0).sub(P.head), far = to.length(); to.normalize();
        // (it breaks out straight up, then bends after its mark, ever harder)
        if (P.t > 0.12) {
          const ang = Math.acos(THREE.MathUtils.clamp(P.v.dot(to), -1, 1)), most = (TURN + TURN_MORE * P.t) * dt * (far < 6 ? 3 : 1);
          if (ang > 1e-4) { const ax = V().crossVectors(P.v, to); if (ax.lengthSq() < 1e-10) ax.set(1, 0, 0); P.v.applyAxisAngle(ax.normalize(), Math.min(ang, most)).normalize(); }
        }
        const step = Math.min(SPEED * dt, far);
        P.head.addScaledVector(P.v, step);
        // (never into the land: it runs along it instead)
        const gy = Math.max(world.ground(P.head.x, P.head.z), world.water) + 0.4;
        if (P.head.y < gy && P.t > 0.3) { P.head.y = gy; if (P.v.y < 0) { P.v.y = 0; P.v.normalize(); } }
        // (through what is built it smashes its way)
        if (ruin?.touches(P.head, 1.2)) { P.smashT = clock; ruin.blast(P.head, 2.6, 1.6); for (const sg of P.segs) ruin.keep(sg.k); }
        P.since += step;
        // a piece of rock laid for each stretch it has grown
        while (P.since >= SEG && P.segs.length < LONGEST) {
          P.since -= SEG;
          const end = P.head.clone().addScaledVector(P.v, -P.since), mid = end.clone().addScaledVector(P.v, -SEG / 2);
          const k = ruin ? ruin.rock(mid, P.v, P.segs.length > 0) : -1;
          if (k >= 0) P.segs.push({ k });
          if (Math.random() < 0.5) fx.spawn({ kind: 2, x: mid.x + rnd(0.5), y: mid.y, z: mid.z + rnd(0.5), vx: rnd(1), vy: 0.5, vz: rnd(1), life: 1, size: [0.4, 1.4], colour: [0.55, 0.47, 0.4], alpha: 0.25, drag: 1 });
        }
        for (let k = 0; k < 3; k++) fx.spawn({ kind: 1, x: P.head.x + rnd(0.5), y: P.head.y + rnd(0.5), z: P.head.z + rnd(0.5), vx: rnd(3), vy: rnd(3), vz: rnd(3), life: 0.3, size: [0.06, 0.02], colour: [1, 0.7, 0.35], grav: -6, drag: 1 });
        placeSpike(P);
        if (far <= NEAR || P.segs.length >= LONGEST) strike(P);
      }
    },
  };
  return api;
}
