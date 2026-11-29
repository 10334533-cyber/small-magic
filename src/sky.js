// Sky Manipulation (Takako Uro's, in Jujutsu Kaisen): the space before you taken as a surface, as cloth, to be grabbed,
// drawn out, and let go.
//
// Held, the left button grabs the space where the look falls (or a way out along it), and turning the look then
// draws it out: what is seen through it is dragged along the way it is pulled, rippling, smeared (page.js). The
// rival caught in it is drawn along with it; what flies through it (Zoltraak's shots, fire) is turned the way it is
// pulled. The longer and the further it is pulled, the tighter it is: let go, it snaps back, and throws whoever is in
// it. Pulled too far, it does not snap: it breaks, as glass breaks, and the world with it: cracks every colour at
// once across the view, a blow that tears all round it apart and throws the rival far.
//
// The other button: Thin Ice Breaker. Held, it is gathered (wider the longer, to twice as wide), the view opened and
// focused and shaking as the Cleave's is, the space where the look falls warping and cracking more and more; let go,
// the surface of the sky is struck with the fist there, as thin ice is: it breaks, and the blow goes through whatever
// stands in it. The grab does the same as it is drawn tighter: the warp, then the cracks, come on by degrees.
import * as THREE from 'three';
import { SUN } from './air.js';

/** The grab: how wide the space taken is (m), how far it is taken (m at most), how tight before it breaks. */
const R = 7, REACH = 35, BREAK = 1.7;
/** The break: how wide the cracks are (m), how long they stay (s). Thin Ice Breaker: how wide, how long. */
const CRACK_R = 10, CRACK_T = 1.3, ICE_R = 5.5, ICE_T = 0.8, ICE_GATHER = 1.6;

export function createSky({ world, ruin, fx, camera, heard, impact, scene }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = fx.rnd;
  // ---- glass: the cracks, at the end, fall as shards of it: thin triangles, every colour as they turn, that go the
  // way the blow went, fall, bounce off the land, and are gone in a second or two ----
  const GLASS = 1100;
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.6, 0, -0.5, -0.35, 0, 0.55, -0.3, 0], 3));
  gg.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  gg.setAttribute('bary', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1], 3));
  const gHue = new THREE.InstancedBufferAttribute(new Float32Array(GLASS * 2), 2); gHue.setUsage(THREE.DynamicDrawUsage);
  gg.setAttribute('aHue', gHue);
  const glassMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uSun: { value: SUN.clone() } },
    vertexShader: /* glsl */ `
      attribute vec3 bary; attribute vec2 aHue; varying vec3 vB; varying vec2 vH; varying vec3 vN; varying vec3 vV;
      void main() {
        vB = bary; vH = aHue;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
        vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun; varying vec3 vB; varying vec2 vH; varying vec3 vN; varying vec3 vV;
      void main() {
        if (vH.y <= 0.0) discard;
        vec3 n = faceforward(vN, -vV, vN);
        float cosv = abs(dot(n, vV)), fres = 0.04 + 0.96 * pow(1.0 - cosv, 5.0);
        // what it reflects: the sky (paler at the horizon), the land below; the sun in it, sharp, as it turns into it
        vec3 r = reflect(-vV, n);
        vec3 sky = mix(vec3(0.78, 0.88, 1.0), vec3(0.32, 0.55, 0.95), smoothstep(0.0, 0.7, r.y));
        vec3 env = r.y > 0.0 ? sky : mix(vec3(0.3, 0.42, 0.22), vec3(0.7, 0.8, 0.9), smoothstep(-0.25, 0.0, r.y));
        float sun = pow(max(dot(r, uSun), 0.0), 220.0) * 14.0 + pow(max(dot(r, uSun), 0.0), 18.0) * 0.6;
        // (a thin film on it: every colour, faintly, as the light falls on it)
        vec3 film = 0.55 + 0.45 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + vH.x + cosv * 1.3));
        float edge = min(vB.x, min(vB.y, vB.z)), rim = 1.0 - smoothstep(0.0, 0.035, edge);
        // (a band of light across it, that runs as it turns: glass catching the day)
        float band = pow(max(0.0, sin(dot(vB.xy, vec2(9.0, 5.0)) + vH.x * 20.0 + dot(n, vec3(4.0, 3.0, 5.0)))), 12.0);
        float rim2 = 1.0 - smoothstep(0.0, 0.11, edge);
        vec3 c = env * film * (0.6 + 1.5 * fres) + vec3(1.0, 0.98, 0.94) * sun * 1.6 + vec3(1.2, 1.25, 1.3) * band * (0.5 + fres)
          + vec3(2.2, 2.25, 2.35) * rim + mix(vec3(1.1, 1.15, 1.2), film * 1.4, 0.3) * rim2 * 0.6;
        float a = clamp(0.18 + 0.75 * fres + 0.9 * rim + 0.35 * rim2 + 0.6 * band + min(sun, 1.0), 0.0, 1.0) * vH.y;
        gl_FragColor = vec4(c, a);
      }`,
  });
  const glass = new THREE.InstancedMesh(gg, glassMat, GLASS);
  glass.instanceMatrix.setUsage(THREE.DynamicDrawUsage); glass.frustumCulled = false; glass.renderOrder = 12; glass.count = GLASS;
  scene?.add(glass);
  const pieces = Array.from({ length: GLASS }, () => ({ live: false, p: V(), v: V(), q: new THREE.Quaternion(), spin: V(), s: 1, sx: 1, sy: 1, t: 0, life: 1, hue: 0 }));
  let nextGlass = 0;
  const gM = new THREE.Matrix4(), gS = V(), gQ = new THREE.Quaternion();
  for (let i = 0; i < GLASS; i++) { gM.makeScale(0, 0, 0); glass.setMatrixAt(i, gM); }
  /** The whole strand of grabbed space falls as glass: from where it was taken (broad) to the hand (fine), thrown along `way`. */
  function strandAsGlass(from, toP, r, way, speed, n) {
    let L = 0; for (let i = 0; i < 7; i++) L += PATH[i].distanceTo(PATH[i + 1]); void from; void toP;
    const steps = Math.max(1, Math.round(L / 1.5));
    for (let k = 0; k <= steps; k++) { const u = k / steps, at = pathAt(u, V()), w = r * (1 - 0.8 * u) * 0.6; fallAsGlass(at, Math.max(0.3, w), way, speed * (0.7 + 0.3 * (1 - u)), Math.max(3, Math.round((n / (steps + 1)) * (1.4 - u)))); }
  }
  /** The cracks about `c`, so wide, fall as glass: thrown along `way` (or out from the middle), so hard. */
  function fallAsGlass(c, r, way, speed, n) {
    const right = V(1, 0, 0).applyQuaternion(camera.quaternion), up = V(0, 1, 0).applyQuaternion(camera.quaternion), facing = camera.quaternion;
    for (let k = 0; k < n; k++) {
      const g = pieces[nextGlass++ % GLASS], a = Math.random() * 6.283, d = r * Math.sqrt(Math.random()) * 0.95;
      g.live = true; g.t = 0; g.life = 0.9 + 0.8 * Math.random(); g.hue = Math.random();
      g.p.copy(c).addScaledVector(right, Math.cos(a) * d).addScaledVector(up, Math.sin(a) * d);
      const out = V().addScaledVector(right, Math.cos(a)).addScaledVector(up, Math.sin(a));
      g.v.copy(way ? way.clone().normalize().multiplyScalar(speed * (0.6 + 0.8 * Math.random())) : out.clone().multiplyScalar(speed * (0.5 + Math.random()))).addScaledVector(out, speed * 0.25).add(V(rnd(2), rnd(2) + 1.5, rnd(2)));
      g.q.copy(facing).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.random() * 6.283));
      g.spin.set(rnd(9), rnd(9), rnd(9)); g.s = (0.08 + 1.4 * Math.random() ** 2.2) * Math.min(1.6, 0.35 + r * 0.1); g.sx = 0.5 + Math.random(); g.sy = 0.4 + 1.4 * Math.random();
    }
  }
  function glassStep(dt) {
    for (let i = 0; i < GLASS; i++) {
      const g = pieces[i];
      if (!g.live) continue;
      g.t += dt;
      if (g.t >= g.life) { g.live = false; gM.makeScale(0, 0, 0); glass.setMatrixAt(i, gM); gHue.setXY(i, 0, 0); continue; }
      g.v.y -= 14 * dt; g.v.multiplyScalar(Math.exp(-dt * 0.6)); g.p.addScaledVector(g.v, dt);
      const fl = Math.max(world.ground(g.p.x, g.p.z), world.water);
      if (g.p.y < fl + 0.03) { g.p.y = fl + 0.03; if (g.v.y < 0) g.v.y *= -0.3; g.v.x *= 0.6; g.v.z *= 0.6; g.spin.multiplyScalar(0.5); }
      gQ.setFromEuler(new THREE.Euler(g.spin.x * dt, g.spin.y * dt, g.spin.z * dt)); g.q.multiply(gQ);
      gS.set(g.s * g.sx, g.s * g.sy, g.s); gM.compose(g.p, g.q, gS); glass.setMatrixAt(i, gM);
      gHue.setXY(i, g.hue, 1 - Math.max(0, (g.t / g.life - 0.55) / 0.45));
    }
    glass.instanceMatrix.needsUpdate = true; gHue.needsUpdate = true;
  }
  const hooks = { rival: null, bolts: null, hand: null, zolts: null, mine: null };
  const to = new THREE.Vector2(0.5, 0.5), hand = V();
  let thin = 1, handSeen = false, d0 = 0;
  // the strand is drawn where the look leads it: its tip a metre before them along the look, the way it has come kept,
  // so that it bends as the look sweeps; how tight it is, is how long it has been drawn
  const PATH = Array.from({ length: 8 }, () => V()), RAW = Array.from({ length: 8 }, () => V()), tipWant = V(), trail = [], tip = V(), lastTip = V(), realHand = V(), lastDir = V(), lastAt = V();
  let travel = 0;
  /** The point so far along the strand (0: where it was taken; 1: its tip). */
  function pathAt(u, out) {
    const f = Math.max(0, Math.min(1, u)) * 7, i = Math.min(6, Math.floor(f));
    return out.copy(PATH[i]).lerp(PATH[i + 1], f - i);
  }
  /** The strand laid again through where it was taken, the way it came, and its tip: eight points, evenly along it. */
  function lay() {
    const pts = [P, ...trail, tip], cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const L = cum[cum.length - 1];
    for (let k = 0, j = 1; k < 8; k++) {
      const s = (L * k) / 7;
      while (j < pts.length - 1 && cum[j] < s) j++;
      const seg = Math.max(1e-6, cum[j] - cum[j - 1]);
      RAW[k].copy(pts[j - 1]).lerp(pts[j], Math.max(0, Math.min(1, (s - cum[j - 1]) / seg)));
    }
    return L;
  }
  // ---- what the strand has caught: shots (fire bolts, Zoltraak's), held in it as it is drawn, and the one it caught,
  // held in it too and drawn out with it; all flung toward its tip when it snaps, and then theirs no more, but ours ----
  const held = [];
  let rivalHeld = false, rivalU = 0.4;
  const END = V(), segD = V(), tmp3 = V();
  /** How far p is from the strand (from where it was taken to end), and how far along it (0 to 1). */
  function onStrand(p, end) {
    void end; let best = { d: Infinity, u: 0 };
    for (let i = 0; i < 7; i++) {
      segD.copy(PATH[i + 1]).sub(PATH[i]); const L2 = Math.max(1e-6, segD.lengthSq());
      const s = Math.max(0, Math.min(1, tmp3.copy(p).sub(PATH[i]).dot(segD) / L2)), d = tmp3.copy(PATH[i]).addScaledVector(segD, s).distanceTo(p);
      if (d < best.d) best = { d, u: (i + s) / 7 };
    }
    return best;
  }
  /** The width of the strand there, in metres: broad where it was taken, thinner toward the hand. */
  const widthAt = (u) => (R * 0.55) * (1 - u * (1 - thin) * 0.8) + 1;
  const inStrand = (p, end) => { const o = onStrand(p, end); return o.d < widthAt(o.u) || p.distanceTo(P) < R * 1.4; };
  function catchWhat(end) {
    if (held.length < 48) for (const list of hooks.bolts?.() ?? []) for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      if (inStrand(b.p, end)) { const o = onStrand(b.p, end); list.splice(i, 1); held.push({ kind: 'bolt', o: b, u: Math.min(0.9, Math.max(0.05, o.u)), off: V(rnd(1), rnd(1), rnd(1)), seed: Math.random() * 6.283 }); }
    }
    for (const z of hooks.zolts?.() ?? []) for (const s of z?.take?.((p) => inStrand(p, end)) ?? []) {
      const o = onStrand(s.p, end); held.push({ kind: 'zolt', o: s, u: Math.min(0.9, Math.max(0.05, o.u)), off: V(rnd(1), rnd(1), rnd(1)), seed: Math.random() * 6.283 });
    }
    const rv = hooks.rival;
    if (rv?.present && !rivalHeld) { const c = V(rv.feet.x, rv.feet.y + 1.1, rv.feet.z), o = onStrand(c, end); if (o.d < widthAt(o.u) + 0.6 || c.distanceTo(P) < R * 1.4) { rivalHeld = true; rivalU = Math.min(0.75, Math.max(0.1, o.u)); } }
  }
  /** Each in its place in the strand: drawn along with it as it moves, a little astir. */
  function holdWhat(end, realDt) {
    const k = Math.min(1, tension / BREAK), stir = V();
    for (const h of held) {
      const w = widthAt(h.u) * 0.5;
      stir.set(Math.sin(clock * 3 + h.seed), Math.cos(clock * 2.3 + h.seed), Math.sin(clock * 2.7 + h.seed * 2)).multiplyScalar(0.25);
      pathAt(h.u, tmp3).addScaledVector(h.off, w).add(stir);
      h.o.p.lerp(tmp3, Math.min(1, realDt * 9));
      if (h.kind === 'bolt') { h.o.v.set(0, 0, 0); h.o.life = 0; }
      fx.spawn({ kind: 6, x: h.o.p.x, y: h.o.p.y, z: h.o.p.z, life: 0.05, size: h.kind === 'bolt' ? [0.7 + 0.5 * (h.o.big ?? 0), 0.7] : [0.35, 1.1], colour: h.kind === 'bolt' ? [1, 0.5, 0.12] : [0.85, 0.7, 1], alpha: 0.7 });
      if (Math.random() < 30 * realDt) fx.spawn({ kind: 1, x: h.o.p.x, y: h.o.p.y, z: h.o.p.z, vx: rnd(1.5), vy: rnd(1.5), vz: rnd(1.5), life: 0.2, size: [0.04, 0.01], colour: h.kind === 'bolt' ? [1, 0.6, 0.15] : [0.9, 0.75, 1] });
    }
    const rv = hooks.rival;
    if (rivalHeld && rv?.present) {
      pathAt(rivalU, tmp3);
      rv.hold?.(tmp3, 1 + 1.6 * k, V().copy(pathAt(Math.min(1, rivalU + 0.1), V())).sub(pathAt(Math.max(0, rivalU - 0.1), V())).normalize());
    } else rivalHeld = false;
  }
  /** It snaps: all it held flung toward its tip, and ours now. (k: how tight it was.) */
  function flingWhat(end, k) {
    const dir = V().copy(end).sub(PATH[5]);
    if (dir.lengthSq() < 0.25) dir.copy(worldDrag.lengthSq() > 1e-6 ? worldDrag : V(0, 0, -1).applyQuaternion(camera.quaternion));
    dir.normalize();
    for (const h of held) {
      const spread = V(rnd(0.12), rnd(0.12), rnd(0.12));
      if (h.kind === 'bolt') { h.o.v.copy(dir).add(spread).normalize().multiplyScalar(38 + 20 * k + 6 * Math.random()); h.o.v.y += 2; h.o.life = 0; hooks.mine?.bolts?.push(h.o); }
      else hooks.mine?.zolt?.give?.(Object.assign(h.o, { v: V().copy(dir).add(spread).normalize() }));
      fx.spawn({ kind: 6, x: h.o.p.x, y: h.o.p.y, z: h.o.p.z, life: 0.12, size: [0.6, 2], colour: [1.6, 1.6, 1.8], alpha: 0.9 });
    }
    held.length = 0;
    const rv = hooks.rival;
    if (rivalHeld && rv?.present) {
      rv.hold?.(null);
      rv.knock(V().copy(dir).multiplyScalar(18 + 26 * k).setY(5 + 8 * k));
      rv.warded?.(Math.round(10 + 25 * k), null, 0);
    }
    rivalHeld = false;
  }
  const P = V(), crackAt = V(), drag = new THREE.Vector2(), worldDrag = V(), tmp = V(), tmp2 = V(), proj = V();
  let charging = false, cT = 0, lastK = 0, grabbing = false, t = 0, tension = 0, clock = 0, power = 0, crackAmt = 0, crackR = CRACK_R, crackLife = CRACK_T, shake = 0, wasDown = false;

  const rainbow = (k) => { const c = new THREE.Color().setHSL(k % 1, 0.9, 0.65); return [c.r * 2.4, c.g * 2.4, c.b * 2.4]; };
  /** Shards of broken space flung out from p: every colour. */
  function shards(p, n, speed) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = speed * (0.4 + Math.random()); fx.spawn({ kind: i % 2 ? 3 : 1, x: p.x, y: p.y, z: p.z, vx: Math.sin(b) * Math.cos(a) * s, vy: Math.cos(b) * s, vz: Math.sin(b) * Math.sin(a) * s, life: 0.5 + 0.6 * Math.random(), size: [0.14, 0.04], colour: Math.random() < 0.5 ? [1.6, 1.65, 1.75] : [0.9, 1.1, 1.4], drag: 1.5 }); }
  }
  /** Whoever is within r of p is thrown from it (or along `way`), and hurt. */
  function throwFrom(p, r, speed, up, dmg, way = null) {
    const rv = hooks.rival; if (!rv?.present) return false;
    tmp.set(rv.feet.x, rv.feet.y + 1.1, rv.feet.z); const d = tmp.distanceTo(p);
    if (d > r) return false;
    const k = 1 - d / r, v = way ? way.clone().normalize() : tmp.clone().sub(p).setY(0).normalize();
    v.multiplyScalar(speed * (0.5 + 0.5 * k)); v.y = up * (0.6 + 0.4 * k);
    rv.knock(v); rv.warded?.(Math.round(dmg * (0.5 + 0.5 * k)), null, 0);
    return true;
  }
  /** The blow of broken space at p: how wide. */
  function burst(p, r, power, crater) {
    ruin?.blast(p, r, power);
    const g = world.ground(p.x, p.z);
    if (crater && world.digs && p.y - g < r * 0.6 && g > world.water) { world.dig(p.x, p.z, r * 0.55, Math.min(2.5, r * 0.3)); ruin?.heave?.(p.x, p.z, r * 0.55, { sods: 8, clods: 18, power: 1 }); }
  }
  /** The strand's other end, at the hand, goes off as well: glass, a blow, a flash; so hard (0 to 1). */
  function endBurst(k, way) {
    if (!handSeen) return;
    const e = hand.clone();
    fallAsGlass(e, 1.2 + 2.8 * k, way, 8 + 8 * k, Math.round(50 + 150 * k));
    shards(e, Math.round(30 + 90 * k), 8 + 12 * k);
    ruin?.blast(e, 2.5 + 5 * k, 1.2 + 2 * k);
    throwFrom(e, 3 + 6 * k, 12 + 18 * k, 5 + 5 * k, Math.round(4 + 16 * k), way);
    impact?.hit(e, 0.03 + 0.08 * k);
    heard?.('golem', { what: 'slam', x: e.x, z: e.z });
  }
  /** It breaks: the cracks, the blow, the rival thrown far. */
  function shatter() {
    grabbing = false; power = 0;
    crackAt.copy(P); crackAmt = 1; crackR = CRACK_R; crackLife = 0.35;
    fallAsGlass(P, CRACK_R * 0.8, worldDrag.lengthSq() > 1e-6 ? worldDrag : null, 16, 380);
    if (handSeen) strandAsGlass(P, hand, R, worldDrag.lengthSq() > 1e-6 ? worldDrag : null, 13, 320);
    burst(P, 9, 3.2, true);
    flingWhat(handSeen ? hand : camera.position, 1);
    throwFrom(P, 13, 32, 10, 30);
    endBurst(1, worldDrag.lengthSq() > 1e-6 ? worldDrag : null);
    impact?.hit(P.clone(), 0.14);
    shake = 1.8;
    shards(P, 160, 22);
    heard?.('purple', { what: 'cut', p: P.clone() }); heard?.('golem', { what: 'slam', x: P.x, z: P.z });
    return 'broken';
  }

  const api = {
    get grabbing() { return grabbing; },
    /** How tight it is drawn (0 to BREAK). */
    get tension() { return tension; },
    get shake() { return shake; },
    /** What the eye sees of it (page.js sky, skyCrack). */
    get place() { return P; },
    /** Where the hand reaches: the strand's tip while it is drawn, else where it was taken. */
    get reachTo() { return grabbing ? tip : P; }, get travel() { return travel; },
    /** The strand: eight points along it, where it was taken to its tip (all where it was taken, when there is none). */
    get path() { if (!grabbing) for (const p of PATH) p.copy(P); return PATH; }, get radius() { return charging ? R * 1.3 : 2.6; },
    /** How much of the strand has cracked (0 to 1). */
    get strandCracked() { return grabbing ? Math.max(0, Math.min(1, (tension / BREAK - 0.62) / 0.38)) ** 1.3 : 0; }, get power() { return power; }, get drag() { return drag; }, get t() { return clock; },
    get crackAt() { return crackAt; }, get crackR() { return crackR; }, get crackAmt() { return crackAmt; },
    /** Whom it drags and throws: { present, feet, knock(v), pull(v, dt), warded(n) }. */
    set rival(r) { hooks.rival = r; },
    /** What flies, to be turned as it passes through: fn() gives lists of { p, v }. */
    set bolts(fn) { hooks.bolts = fn; },
    /** The hollow purples there are: fn() gives a list of them (purple.js), each with bend(at, r, way, k). */
    set purples(fn) { hooks.purples = fn; },
    /** The Zoltraaks whose shots it may catch: fn() gives a list of them (each with take(test) and give(shot)). */
    set zolts(fn) { hooks.zolts = fn; },
    /** Ours, to whom what it caught goes when it snaps: { bolts (the list), zolt (our Zoltraak) }. */
    set mine(o) { hooks.mine = o; },
    /** Where the hand that holds it is: fn(out) gives it, or nothing (seen from the eye: the middle of the view). */
    set hand(fn) { hooks.hand = fn; },
    /** Where on the screen the strand is drawn to (0 to 1), and how thin it is there. */
    get to() { return to; }, get thin() { return thin; },
    /** For Zoltraak's shots (zoltraak.js sink): a shot in the grabbed space is turned to go the way it is pulled. */
    sink(p) { void p; return null; },
    /**
     * Each frame it is in hand: the left button, and where the look falls. Says 'released' as it is let go, 'broken'
     * as it breaks, else nothing.
     */
    hold(down, at, realDt) {
      const pressed = down && !wasDown; wasDown = down;
      if (pressed && !grabbing) {
        grabbing = true; t = 0; tension = 0;
        // (taken right before the hand that takes it: a pace out from it, along the look)
        const hh = hooks.hand?.(hand); tmp.set(0, 0, -1).applyQuaternion(camera.quaternion);
        if (hh) P.copy(hh).addScaledVector(tmp, 1.3); else P.copy(camera.position).addScaledVector(tmp, 2.6);
        void at; d0 = camera.position.distanceTo(P); trail.length = 0; travel = 0; lastTip.set(0, NaN, 0);
        heard?.('zoltraak', { what: 'gather' });
      }
      if (!grabbing) return null;
      t += realDt;
      // its tip: a metre before them, along the look (never behind them); the way it has come kept, so that it bends
      const hr = hooks.hand?.(realHand);
      tmp.set(0, 0, -1).applyQuaternion(camera.quaternion);
      tipWant.copy(camera.position).addScaledVector(tmp, (hr ? camera.position.distanceTo(hr) : 0) + 2);
      if (Number.isNaN(lastTip.y)) tip.copy(tipWant); else tip.lerp(tipWant, 1 - Math.exp(-realDt * 9));
      // (drawn by the look's sweep about them, in turns, and by walking off)
      { const c = hr ?? camera.position, d = V(0, 0, -1).applyQuaternion(camera.quaternion);
        if (!Number.isNaN(lastTip.y)) { const ang = Math.acos(Math.max(-1, Math.min(1, d.dot(lastDir)))), walk = c.distanceTo(lastAt); if (walk < 3) travel += ang + walk * 0.12; }
        lastDir.copy(d); lastAt.copy(c); lastTip.copy(tip); }
      const last = trail.length ? trail[trail.length - 1] : P;
      if (tip.distanceTo(last) > 0.35) { trail.push(tip.clone()); if (trail.length > 80) trail.splice(0, 2, trail[0].clone().lerp(trail[1], 0.5)); }
      const fresh = Number.isNaN(PATH[0].y) || t <= realDt * 1.5;
      const L = lay();
      for (let pass = 0; pass < 2; pass++) for (let k = 1; k < 7; k++) tmp3.copy(RAW[k - 1]).add(RAW[k + 1]).addScaledVector(RAW[k], 2).multiplyScalar(0.25), RAW[k].copy(tmp3);
      { const a = fresh ? 1 : 1 - Math.exp(-realDt * 10); for (let k = 0; k < 8; k++) PATH[k].lerp(RAW[k], a); PATH[0].copy(P); }
      // how tight: by how far it has been drawn (the look's sweep, and walking), a little by how long it is held; the
      // same wherever it lies, before them or behind
      tension = Math.min(BREAK + 0.01, travel * 0.075 + t * 0.005);
      thin = 1 - 0.45 * Math.max(0, (tension / BREAK - 0.5) / 0.5) ** 1.5;
      // the strand ends at its tip, and the hand reaches for it
      hand.copy(tip); handSeen = true; const h = tip;
      proj.copy(tip).project(camera); to.set(proj.x * 0.5 + 0.5, proj.y * 0.5 + 0.5);
      if (hr) fx.spawn({ kind: 6, x: hr.x, y: hr.y, z: hr.z, life: 0.06, size: [0.12, 0.5], colour: [1.6, 1.5, 1.2], alpha: 0.6 });
      // the way it is pulled, in the world: as its tip points; and on the screen, the same
      worldDrag.copy(tip).sub(PATH[5]); if (worldDrag.lengthSq() > 1e-6) worldDrag.normalize().multiplyScalar(0.5);
      proj.copy(PATH[5]).project(camera); tmp2.copy(tip).project(camera);
      drag.set((tmp2.x - proj.x) * camera.aspect, tmp2.y - proj.y);
      const far = L;
      drag.copy(far > 0.3 && drag.lengthSq() > 1e-8 ? drag.normalize() : new THREE.Vector2(0.8, -0.35).normalize()).multiplyScalar(0.11);
      power = Math.min(1.0, 0.22 + 0.5 * tension);
      // (cracks begin to run in it as it nears breaking)
      // (where it was taken, cracks run out early and far, the further the tighter it is)
      { const k = Math.max(0, Math.min(1, (tension / BREAK - 0.45) / 0.55)); crackAt.copy(P); crackR = 2 + 7 * k; crackLife = 0.6; crackAmt = Math.max(crackAmt, Math.min(1, k * 1.3)); }
      // the rival in it drawn along; what flies through it turned
      const rv = hooks.rival;
      void rv;
      // (what flies into it, or stands in it, is caught and held in it)
      END.copy(h ?? V().copy(camera.position).add(V(0, -0.4, 0)));
      catchWhat(END); holdWhat(END, realDt);
      // (the hollow purple too, turned the way it is pulled as it passes)
      if (worldDrag.lengthSq() > 1e-6) for (const pu of hooks.purples?.() ?? []) pu?.bend?.(P, R * 2.2, worldDrag, Math.min(1, realDt * 12));
      // a shimmer where it is held
      shake = Math.max(shake, 0.05 + 0.45 * (tension / BREAK) ** 2);
      if (tension >= BREAK) return shatter();
      if (!down) {
        // let go: it snaps back, and throws whoever was in it the way it was pulled
        grabbing = false; power = 0;
        if (crackAmt > 0.05) fallAsGlass(P, crackR * 0.8, worldDrag.lengthSq() > 1e-6 ? worldDrag : null, 10, Math.round(60 + 240 * crackAmt));
        if (handSeen) strandAsGlass(P, hand, R, worldDrag.lengthSq() > 1e-6 ? worldDrag : null, 9, Math.round(40 + 260 * Math.min(1, tension / BREAK)));
        crackLife = 0.25;
        throwFrom(P, R + 1, 10 + 16 * tension, 4 + 4 * tension, 6 + 12 * tension, worldDrag.lengthSq() > 1e-6 ? worldDrag : null);
        burst(P, 2.5 + 3 * tension, 1 + 1.4 * tension, false);
        flingWhat(handSeen ? hand : camera.position, Math.min(1, tension / BREAK));
        endBurst(Math.min(1, tension / BREAK), worldDrag.lengthSq() > 1e-6 ? worldDrag : null);
        impact?.hit(P.clone(), 0.04 + 0.04 * tension);
        shake = Math.max(shake, 0.4 + 0.6 * tension);
        heard?.('zoltraak', { what: 'fire' });
        return 'released';
      }
      return null;
    },
    get charging() { return charging; },
    /** How far it is gathered or drawn, 0 to 1: for the view opening and focusing as the Cleave's does. */
    get k() { return charging ? Math.min(1, cT / ICE_GATHER) : grabbing ? Math.min(1, tension / BREAK) : 0; },
    get fov() { const k = api.k; return 14 * k * k; },
    get focus() { const k = api.k; return k > 0 ? 0.62 + 0.38 * k : 0; },
    /**
     * Each frame it is in hand: the other button, and where the look falls. Held, Thin Ice Breaker is gathered; let
     * go, it is struck. Says 'released' as it is struck, else nothing.
     */
    charge(down, at, realDt) {
      if (down && !charging && !grabbing) { charging = true; cT = 0; P.copy(at); heard?.('zoltraak', { what: 'gather' }); }
      if (!charging) return null;
      cT += realDt;
      const k = Math.min(1, cT / ICE_GATHER);
      P.lerp(at, Math.min(1, realDt * 8));
      // the space there warping, then cracking, more and more; the view shaking
      proj.copy(P).project(camera); to.set(proj.x * 0.5 + 0.5, proj.y * 0.5 + 0.5); thin = 1;
      drag.set(Math.cos(clock * 3), Math.sin(clock * 3)).multiplyScalar(0.05 * k);
      power = 0.7 * k * k;
      crackAt.copy(P); crackR = ICE_R * 2; crackLife = 0.5; crackAmt = Math.max(crackAmt, Math.max(0, (k - 0.08) / 0.92) ** 1.2);
      shake = Math.max(shake, 0.05 + 0.55 * k * k);
      if (Math.random() < 20 * realDt * k) shards(P, 2, 3 + 6 * k);
      if (down) return null;
      charging = false; power = 0;
      api.breaker(P.clone(), k);
      return 'released';
    },
    /** How far the last Thin Ice Breaker was gathered (0 to 1). */
    get lastK() { return lastK; },
    /** Thin Ice Breaker, at `at`, gathered so far (0 to 1: as wide again, and twice as wide): the sky struck as thin ice. Says whether it went. */
    breaker(at, k = 0.4) {
      lastK = k;
      const s = 0.6 + 1.4 * k, f = 0.7 + 0.6 * k;
      crackAt.copy(at); crackAmt = 1; crackR = ICE_R * s; crackLife = 0.3;
      fallAsGlass(at, ICE_R * s * 0.85, null, 8 + 8 * k, Math.round(120 + 300 * k));
      // what stands about it is torn apart and thrown, twice over; the land under it blown out in a crater, and split
      // in cracks that run out from it, longer the more it was gathered
      ruin?.blast(at, 8 * s, 4 * f); ruin?.blast(at, 4 * s, 3 * f);
      const g = world.ground(at.x, at.z);
      if (world.digs && at.y - g < 6 * s && g > world.water) {
        world.dig(at.x, at.z, 3.4 * s, Math.min(4.5, 1.6 * s));
        ruin?.heave?.(at.x, at.z, 3.4 * s, { sods: Math.round(10 + 14 * k), clods: Math.round(24 + 30 * k), power: 1.2 + 0.6 * k });
        const n = 5 + Math.round(4 * k), L = (6 + 10 * k) * s;
        for (let q = 0; q < n; q++) { const a = (q / n) * 6.283 + rnd(0.4), pts = []; for (let u = 0.25; u <= 1.001; u += 0.25) pts.push([at.x + Math.cos(a + rnd(0.25)) * L * u, at.z + Math.sin(a + rnd(0.25)) * L * u]); world.gash(pts, 0.35 + 0.25 * k, 0.8 + 0.8 * k, { lip: 0.12, small: 2, later: true }); }
      }
      throwFrom(at, 9 * s, 26 * f, 8 * f, 14 + 26 * k);
      impact?.hit(at.clone(), 0.05 + 0.08 * k);
      shake = Math.max(shake, 0.8 + 0.9 * k);
      shards(at, Math.round(40 + 90 * k), 10 + 10 * k);
      heard?.('blocked'); heard?.('golem', { what: 'slam', x: at.x, z: at.z });
      return true;
    },
    cancel() { if (grabbing) { grabbing = false; power = 0; flingWhat(handSeen ? hand : camera.position, 0); } if (charging) { charging = false; power = 0; } },
    clear() { grabbing = false; charging = false; power = 0; crackAmt = 0; tension = 0; held.length = 0; if (rivalHeld) hooks.rival?.hold?.(null); rivalHeld = false; },
    update(realDt) {
      clock += realDt;
      shake = Math.max(0, shake - realDt * 2.5);
      glassStep(realDt);
      if (crackAmt > 0 && !charging && !grabbing) crackAmt = Math.max(0, crackAmt - realDt / crackLife);
    },
  };
  return api;
}
