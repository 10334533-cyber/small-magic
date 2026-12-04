// Sky Manipulation (Takako Uro's, in Jujutsu Kaisen): the space before you taken as a surface, as cloth, to be grabbed,
// drawn out, and let go.
//
// Held, the left button grabs the space where the look falls (or a way out along it), and turning the look then
// draws it out: what is seen through it is dragged along the way it is pulled, rippling, smeared (page.js). The
// rival caught in it is drawn along with it; what flies through it (Zoltraak's shots, fire) is turned the way it is
// pulled. The longer and the further it is pulled, the tighter it is: let go, it is sent off along the look as a
// strand of cloth, as far as the tighter it was drawn (and three times that, let go before it breaks), bending the view about it, until it strikes
// the rival, the ground, a tree or what is built, and breaks there, throwing whoever is in it. Pulled too far, it does not snap: it breaks, as glass breaks, and the world with it: cracks every colour at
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
/** The pane the cracks run in: how wide when taken (m), and more as it is drawn tight; when it breaks; for Thin Ice Breaker. */
const PANE_R0 = 9, PANE_RK = 20, PANE_BREAK = 34, PANE_ICE = 16;
/** After Thin Ice Breaker, the quake (as the Tremor-Tremor Fruit's): how long it goes on (s), when its aftershocks
 *  come (s), how far each reaches out (m, at its gathering's full), how fast its rings of air go (m/s). */
const QUAKE = 2.8, AFTER = [0.35, 0.8, 1.3, 1.9], AFTER_R = [14, 24, 36, 50], QUAKE_RING = 48;

export function createSky({ world, ruin, fx, camera, heard, impact, scene }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = fx.rnd;
  // ---- glass: the cracks, at the end, fall as shards of it: thin triangles, every colour as they turn, that go the
  // way the blow went, fall, bounce off the land, and are gone in a second or two ----
  const GLASS = 2600;
  // (each shard a piece of a thick pane, cut as a cell fracture cuts it: an irregular polygon of six sides, its two
  // faces and its cut edges; `bary`.x is how near the outline a point is, 1 on it, so that the edges are drawn bright)
  const gg = new THREE.BufferGeometry();
  { const P6 = [[0.05, 0.62], [-0.38, 0.4], [-0.52, -0.12], [-0.12, -0.5], [0.44, -0.36], [0.56, 0.18]], T = 0.035, pos = [], nor = [], bar = [], cor = [];
    const tri = (a, b, c, n, ba, bb, bc, ca, cb, cc) => { pos.push(...a, ...b, ...c); nor.push(...n, ...n, ...n); bar.push(ba, 0, 0, bb, 0, 0, bc, 0, 0); cor.push(ca, cb, cc); };
    for (let i = 0; i < 6; i++) { const a = P6[i], b = P6[(i + 1) % 6];
      const j = (i + 1) % 6;
      tri([0, 0, T], [a[0], a[1], T], [b[0], b[1], T], [0, 0, 1], 0, 1, 1, -1, i, j);
      tri([0, 0, -T], [b[0], b[1], -T], [a[0], a[1], -T], [0, 0, -1], 0, 1, 1, -1, j, i);
      const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey), sn = [ey / l, -ex / l, 0];
      tri([a[0], a[1], T], [a[0], a[1], -T], [b[0], b[1], -T], sn, 1, 1, 1, i, i, j); tri([a[0], a[1], T], [b[0], b[1], -T], [b[0], b[1], T], sn, 1, 1, 1, i, j, j); }
    gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    gg.setAttribute('bary', new THREE.Float32BufferAttribute(bar, 3));
    gg.setAttribute('corner', new THREE.Float32BufferAttribute(cor, 1)); }
  const gHue = new THREE.InstancedBufferAttribute(new Float32Array(GLASS * 2), 2); gHue.setUsage(THREE.DynamicDrawUsage);
  gg.setAttribute('aHue', gHue);
  const glassMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uSun: { value: SUN.clone() } },
    vertexShader: /* glsl */ `
      attribute vec3 bary; attribute vec2 aHue; attribute float corner; varying vec3 vB; varying vec2 vH; varying vec3 vN; varying vec3 vV;
      void main() {
        vB = bary; vH = aHue;
        // (its outline drawn in or out at each corner by the shard's own chance: no two shards alike, long splinters and stubby chips)
        vec3 pp = position;
        if (corner >= 0.0) { float h = fract(sin(corner * 12.9898 + aHue.x * 78.233 * 13.0) * 43758.5453); pp.xy *= 0.35 + 1.05 * h; }
        vec4 w = modelMatrix * instanceMatrix * vec4(pp, 1.0);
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
        float edge = 1.0 - vB.x, rim = 1.0 - smoothstep(0.0, 0.035, edge);
        // (a band of light across it, that runs as it turns: glass catching the day)
        float band = pow(max(0.0, sin(dot(vB.xy, vec2(9.0, 5.0)) + vH.x * 20.0 + dot(n, vec3(4.0, 3.0, 5.0)))), 12.0);
        float rim2 = 1.0 - smoothstep(0.0, 0.2, edge);
        vec3 film2 = mix(vec3(1.0), film, 0.55);
        vec3 c = env * film2 * (0.45 + 1.6 * fres) + vec3(1.0, 0.98, 0.94) * sun * 1.8 + mix(vec3(1.2, 1.25, 1.3), film * 1.5, 0.45) * band * (0.4 + fres)
          + mix(vec3(1.5, 2.0, 1.75), film * 2.0, 0.35) * rim;
        float a = clamp(0.12 + 0.8 * fres + 0.95 * rim + 0.5 * band + min(sun, 1.0), 0.0, 1.0) * vH.y;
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
    const L = from.distanceTo(toP), steps = Math.max(1, Math.round(L / 1.5));
    for (let k = 0; k <= steps; k++) { const u = k / steps, at = from.clone().lerp(toP, u), w = r * (1 - 0.8 * u) * 0.6; fallAsGlass(at, Math.max(0.3, w), way, speed * (0.7 + 0.3 * (1 - u)), Math.max(3, Math.round((n / (steps + 1)) * (1.4 - u)))); }
  }
  /** The cracks about `c`, so wide, fall as glass: thrown along `way` (or out from the middle), so hard. */
  function fallAsGlass(c, r, way, speed, n, pane = false) {
    const facing = pane ? paneQ : camera.quaternion, right = V(1, 0, 0).applyQuaternion(facing), up = V(0, 1, 0).applyQuaternion(facing);
    for (let k = 0; k < n; k++) {
      const g = pieces[nextGlass++ % GLASS], a = Math.random() * 6.283, d = r * Math.sqrt(Math.random()) * 0.95;
      g.live = true; glassLive = true; g.t = 0; g.life = 4.5 + 3.5 * Math.random(); g.hue = Math.random();
      g.p.copy(c).addScaledVector(right, Math.cos(a) * d).addScaledVector(up, Math.sin(a) * d);
      const out = V().addScaledVector(right, Math.cos(a)).addScaledVector(up, Math.sin(a));
      // (thrown the way the break went: along `way`, or with none, away from the eye along the look; and out from its middle)
      const brk = way ? way.clone().normalize() : V(0, 0, -1).applyQuaternion(facing);
      g.v.copy(brk).multiplyScalar(speed * (0.8 + 0.9 * Math.random())).addScaledVector(out, speed * (way ? 0.3 : 0.55) * (0.5 + Math.random())).add(V(rnd(2), rnd(2) + 1.5, rnd(2)));
      g.q.copy(facing).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.random() * 6.283));
      g.spin.set(rnd(2.4), rnd(2.4), rnd(2.4)); g.s = (0.14 + 1.0 * Math.random() ** 2.2) * Math.min(1.3, 0.35 + r * 0.1); g.sx = 0.5 + Math.random(); g.sy = 0.4 + 1.4 * Math.random();
    }
  }
  let glassLive = false;
  function glassStep(dt) {
    if (!glassLive) return;
    let any = false;
    for (let i = 0; i < GLASS; i++) {
      const g = pieces[i];
      if (!g.live) continue;
      g.t += dt;
      if (g.t >= g.life) { g.live = false; gM.makeScale(0, 0, 0); glass.setMatrixAt(i, gM); gHue.setXY(i, 0, 0); continue; }
      any = true;
      // (as in slow motion: thrown out, they are soon slowed by the air to a float, and fall at a metre a second or
      // less, each swaying and turning its own way, catching the light, so that every one of them is seen)
      g.v.y -= 1.7 * dt; g.v.multiplyScalar(Math.exp(-dt * 1.8)); g.p.addScaledVector(g.v, dt);
      { const ph = g.hue * 40, tt = g.t; g.p.x += Math.sin(tt * 1.3 + ph) * 0.35 * dt; g.p.z += Math.cos(tt * 1.1 + ph * 1.7) * 0.35 * dt; g.p.y += Math.sin(tt * 2.1 + ph) * 0.12 * dt; }
      const fl = Math.max(world.ground(g.p.x, g.p.z), world.water);
      if (g.p.y < fl + 0.03) { g.p.y = fl + 0.03; if (g.v.y < 0) g.v.y *= -0.3; g.v.x *= 0.6; g.v.z *= 0.6; g.spin.multiplyScalar(0.5); }
      gQ.setFromEuler(new THREE.Euler(g.spin.x * dt, g.spin.y * dt, g.spin.z * dt)); g.q.multiply(gQ);
      gS.set(g.s * g.sx, g.s * g.sy, g.s); gM.compose(g.p, g.q, gS); glass.setMatrixAt(i, gM);
      gHue.setXY(i, g.hue, Math.min(1, g.t * 6) * (1 - Math.max(0, (g.t / g.life - 0.7) / 0.3)));
    }
    glass.instanceMatrix.needsUpdate = true; gHue.needsUpdate = true;
    glassLive = any;
  }
  // ---- the quake's cracks in the air: not on the screen but in the world, about where it was struck, out to DEEP m
  // every way (mostly outward and level, some up, a few down), diverging as they go, jagged, branching; they run out
  // from it in half a second and stand a while, and go. Each a ribbon turned to the eye: a fine bright core, a glow. ----
  const DEEP = 30, CSEG = 1400;
  // (how long since the cracks were laid, -1 for none; how long they stand)
  let airT = -1, airLife = 2.8;
  const cg = new THREE.BufferGeometry();
  const cA = new Float32Array(CSEG * 4 * 3), cB = new Float32Array(CSEG * 4 * 3), cX = new Float32Array(CSEG * 4 * 4), cI = [];
  for (let i = 0; i < CSEG; i++) { const v = i * 4; cI.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); for (let j = 0; j < 4; j++) { cX[(v + j) * 4] = j & 1 ? 1 : -1; cX[(v + j) * 4 + 1] = j >> 1; } }
  cg.setAttribute('position', new THREE.BufferAttribute(cA, 3)); cg.setAttribute('aB', new THREE.BufferAttribute(cB, 3)); cg.setAttribute('aX', new THREE.BufferAttribute(cX, 4)); cg.setIndex(cI);
  const crackMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uRun: { value: 0 }, uOn: { value: 0 } },
    // aX: x the side (-1, 1), y which end (0 at position, 1 at aB), z how far out along its crack this end is (m), w its width (m)
    vertexShader: /* glsl */ `
      attribute vec3 aB; attribute vec4 aX; uniform float uRun; varying float vS; varying float vR; varying float vF;
      void main() {
        vec3 a = position, b = aB, p = mix(a, b, aX.y);
        vec4 va = viewMatrix * vec4(a, 1.0), vb = viewMatrix * vec4(b, 1.0), vp = mix(va, vb, aX.y);
        vec3 d = vb.xyz - va.xyz; vec3 side = normalize(cross(d, vp.xyz) + vec3(1e-5));
        // (never broad on the view, however near the eye it runs: a line, as a crack in glass is)
        float w = min(aX.w * 0.42 * (1.0 + 0.02 * length(vp.xyz)), 0.0045 * length(vp.xyz) + 0.003);
        vp.xyz += side * aX.x * w;
        vS = aX.x; vR = aX.z; vF = aX.z / ${DEEP.toFixed(1)};
        gl_Position = projectionMatrix * vp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uRun; uniform float uOn; varying float vS; varying float vR; varying float vF;
      void main() {
        // (only as far out as it has run; the newest stretch brightest)
        if (vR > uRun) discard;
        float lead = 1.0 - smoothstep(0.0, 4.0, uRun - vR);
        // (a hair of white light, and to either side of it the colours light is parted into by broken glass)
        float x = abs(vS), core = 1.0 - smoothstep(0.0, 0.16, x), glow = exp(-x * 2.6) * 0.3;
        vec3 prism = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + vR * 0.11 + vS * 0.35));
        vec3 c = vec3(1.9, 1.95, 2.1) * core + prism * glow * 1.6 + vec3(0.4, 0.6, 1.0) * glow * 0.4;
        gl_FragColor = vec4(c * uOn * (1.0 + lead) * (1.0 - 0.45 * vF), 1.0);
      }`,
  });
  const cracks3 = new THREE.Mesh(cg, crackMat); cracks3.frustumCulled = false; cracks3.visible = false; cracks3.renderOrder = 13; scene?.add(cracks3);
  /** Lay the cracks about c (hard: 0 to 1): forty from it every way, each jagged and bending, branching. Or, given
   *  `way` (points in order), all along it: from each stretch of it a few, out from it to either side and diverging,
   *  so far (m). They run from where each leaves. Their time is airT, how long they stand airLife. */
  function layCracks(c, hard, way = null, far = 14) {
    let n = 0;
    const put = (a, b, ra, rb, w) => { if (n >= CSEG) return; const v = n * 4; for (let j = 0; j < 4; j++) { const e = j >> 1, q = (v + j) * 3; cA[q] = a.x; cA[q + 1] = a.y; cA[q + 2] = a.z; cB[q] = b.x; cB[q + 1] = b.y; cB[q + 2] = b.z; cX[(v + j) * 4 + 2] = e ? rb : ra; cX[(v + j) * 4 + 3] = w; } n++; };
    const run = (from, dir, len, w, r0, depth) => {
      const p = from.clone(), d = dir.clone().normalize(); let r = r0;
      const steps = Math.max(3, Math.round(len / 1.3));
      for (let i = 0; i < steps && n < CSEG; i++) {
        // (it bends as it goes, and is jagged: each stretch a little off the last)
        d.add(V(rnd(0.5), rnd(0.35), rnd(0.5))).normalize();
        const step = len / steps * (0.7 + 0.6 * Math.random()), q = p.clone().addScaledVector(d, step);
        const g = world.ground(q.x, q.z) + 0.15; if (q.y < g) { q.y = g; d.y = Math.abs(d.y) * 0.5; }
        const wi = w * (1 - 0.7 * i / steps);
        put(p, q, r, r + step, wi);
        // (a branch now and then, off to one side, shorter, finer)
        if (depth < 2 && Math.random() < 0.28) run(q, d.clone().add(V(rnd(1.4), rnd(0.8), rnd(1.4))), len * (0.25 + 0.3 * Math.random()), wi * 0.6, r + step, depth + 1);
        p.copy(q); r += step;
      }
    };
    if (way && way.length > 1) {
      // (the way laid in stretches of about three metres; from each, two to four cracks out from it, mostly across it)
      let L = 0; for (let i = 1; i < way.length; i++) L += way[i].distanceTo(way[i - 1]);
      const stops = Math.max(2, Math.min(40, Math.round(L / 3))), per = Math.max(2, Math.min(5, Math.floor(CSEG / (stops * 9))));
      let j = 1, acc = 0;
      for (let k = 0; k <= stops && n < CSEG; k++) {
        const want = (L * k) / stops; while (j < way.length - 1 && acc + way[j].distanceTo(way[j - 1]) < want) { acc += way[j].distanceTo(way[j - 1]); j++; }
        const a = way[j - 1], b = way[j], seg = Math.max(1e-4, a.distanceTo(b)), at = a.clone().lerp(b, Math.min(1, (want - acc) / seg)), along = V().subVectors(b, a).normalize();
        const side = V().crossVectors(along, V(0, 1, 0)); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
        const up = V().crossVectors(side, along).normalize();
        for (let q = 0; q < per; q++) {
          const ang = Math.random() * 6.283, out = side.clone().multiplyScalar(Math.cos(ang)).addScaledVector(up, Math.sin(ang) * 0.8).addScaledVector(along, rnd(0.5));
          run(at, out, far * (0.4 + 0.6 * Math.random()) * (0.7 + 0.3 * hard), 0.045 + 0.04 * hard, 0, 1);
        }
      }
    } else {
      const N = Math.round(26 + 16 * hard);
      for (let k = 0; k < N; k++) {
        const a = (k / N) * 6.283 + rnd(0.15), up = Math.random() < 0.2 ? -0.35 * Math.random() : Math.random() * 0.75;
        run(c, V(Math.cos(a), up, Math.sin(a)), DEEP * (0.45 + 0.55 * Math.random()) * (0.7 + 0.3 * hard), 0.06 + 0.05 * hard, 0, 0);
      }
    }
    airT = 0;
    // (what is left unused, drawn nowhere)
    for (let i = n; i < CSEG; i++) { const v = i * 4; for (let j = 0; j < 4; j++) { const q = (v + j) * 3; cA[q] = cA[q + 1] = cA[q + 2] = cB[q] = cB[q + 1] = cB[q + 2] = 0; cX[(v + j) * 4 + 2] = 1e9; } }
    cg.attributes.position.needsUpdate = true; cg.attributes.aB.needsUpdate = true; cg.attributes.aX.needsUpdate = true;
  }
  // What is seen of the grab while it is held. It was all but nothing: a smear in the view. Now the piece of sky that
  // was taken is seen where it was taken (`taken`: a pane of rings running in to its middle, its rim bright), and what
  // is drawn out of it to the hand is seen (`band`: a ribbon, broad there and fine at the hand, lines of light running
  // down it to the hand): both pale while there is give in it, gold as it tightens, and red and trembling when it is
  // about to break.
  const heldMat = (frag) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uIn: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vP; uniform float uK; void main() { vP = uv; vec3 p = position; ${frag === 'band' ? 'p.x *= mix(0.14, 1.0, uv.y);' : ''} gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP; uniform float uT; uniform float uK; uniform float uIn;
      void main() {
        float tight = smoothstep(0.62, 1.0, uK), warm = smoothstep(0.3, 0.7, uK);
        vec3 col = mix(mix(vec3(0.7, 0.92, 1.25), vec3(1.4, 1.1, 0.5), warm), vec3(1.7, 0.22, 0.16), tight);
        float shiver = 1.0 + tight * 0.5 * sin(uT * 46.0);
        ${frag === 'band' ? `
        float x = vP.x * 2.0 - 1.0, edge = 1.0 - abs(x);
        float lines = pow(abs(sin(vP.x * 15.0 + sin(vP.y * 6.0 - uT * 5.0) * 0.9)), 9.0);
        float runs = pow(max(0.0, sin(vP.y * 11.0 + uT * (9.0 + 9.0 * uK))), 10.0);
        float a = (0.05 + 0.5 * lines + 0.55 * runs * edge) * smoothstep(0.0, 0.22, edge) * smoothstep(0.0, 0.08, vP.y) * smoothstep(0.0, 0.05, 1.0 - vP.y);` : `
        vec2 q = vP * 2.0 - 1.0; float r = length(q);
        float rim = exp(-pow((r - 0.9) / 0.035, 2.0)), rings = pow(max(0.0, sin(r * 24.0 + uT * (6.0 + 10.0 * uK))), 7.0) * (1.0 - r) * step(r, 0.9);
        float spokes = pow(abs(sin(atan(q.y, q.x) * 9.0 + uT * 0.7)), 30.0) * smoothstep(0.2, 0.9, r) * step(r, 0.9) * (0.2 + 0.8 * warm);
        float a = rim * 1.3 + rings * 0.7 + spokes * 0.5 + 0.05 * step(r, 0.9) + exp(-r * 9.0) * 0.5;`}
        gl_FragColor = vec4(col * a * uIn * shiver, 1.0);
      }`,
  });
  const taken = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), heldMat('pane')), band = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 14), heldMat('band'));
  for (const m of [taken, band]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 13; m.matrixAutoUpdate = false; scene?.add(m); }
  const bx = V(), by = V(), bz = V(), bm = V(), bM = new THREE.Matrix4();
  let heldIn = 0;
  /** The pane where it was taken and the ribbon to the hand, set for this frame (`on`: it is held). */
  function showHeld(on, realDt) {
    heldIn += ((on ? 1 : 0) - heldIn) * Math.min(1, realDt * (on ? 12 : 7));
    if (heldIn < 0.01) { taken.visible = band.visible = false; return; }
    const k = Math.min(1, tension / BREAK);
    for (const m of [taken, band]) { m.visible = true; m.material.uniforms.uT.value = clock; m.material.uniforms.uK.value = k; m.material.uniforms.uIn.value = heldIn; }
    // (the pane: where it was taken, facing whoever looks, come in from a little wider as it is taken)
    const r = 0.95 * (1 + 0.5 * (1 - heldIn)) * (1 - 0.12 * k);
    bx.set(1, 0, 0).applyQuaternion(camera.quaternion); by.set(0, 1, 0).applyQuaternion(camera.quaternion); bz.set(0, 0, 1).applyQuaternion(camera.quaternion);
    taken.matrix.makeBasis(bx.multiplyScalar(r), by.multiplyScalar(r), bz).setPosition(P); taken.matrixWorldNeedsUpdate = true;
    // (the ribbon: from the hand (or, with no hand to be seen, from below the eye) out to the pane)
    const from = handSeen ? hand : bm.copy(camera.position).addScaledVector(by.normalize(), -0.42).addScaledVector(bz.normalize(), -0.9);
    by.copy(P).sub(from); const L = by.length();
    if (L < 0.25) { band.visible = false; return; }
    by.divideScalar(L); bz.copy(camera.position).sub(from).normalize(); bx.crossVectors(by, bz).normalize(); bz.crossVectors(bx, by);
    bM.makeBasis(bx.multiplyScalar(1.5 * (1 - 0.35 * k)), by.multiplyScalar(L), bz).setPosition(bm.copy(from).addScaledVector(by, 0.5));
    band.matrix.copy(bM); band.matrixWorldNeedsUpdate = true;
  }
  // Over the view, about its middle, while it is held or gathered: a ring that fills as it tightens (pale, then gold,
  // then red where the next thing it does is break), how many things it has hold of, and a word for what letting go
  // will do. It was not said anywhere how tight it was, nor that anything had been caught.
  const ui = typeof document !== 'undefined' ? (() => {
    const css = document.createElement('style');
    css.textContent = `
      #skyui { position: fixed; left: 50%; top: 50%; width: 11vh; height: 11vh; margin: -5.5vh 0 0 -5.5vh; pointer-events: none; opacity: 0; transition: opacity 0.15s ease; z-index: 5; --c: #dff6ff; --k: 0; }
      #skyui.on { opacity: 1; }
      #skyui svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
      #skyui circle { fill: none; stroke-width: 2.6; }
      #skyui .bg { stroke: rgba(255, 255, 255, 0.16); }
      #skyui .arc { stroke: var(--c); stroke-dasharray: 1; stroke-dashoffset: calc(1 - var(--k)); stroke-linecap: round; filter: drop-shadow(0 0 0.6vh var(--c)); transition: stroke 0.2s ease; }
      #skyui b { position: absolute; left: 104%; top: 30%; font: 700 2.2vh Georgia, serif; color: #fff; text-shadow: 0 0 0.8vh #000, 0 0.1vh 0.3vh #000; white-space: nowrap; }
      #skyui i { position: absolute; top: 112%; left: 50%; transform: translateX(-50%); white-space: nowrap; font: 600 1.35vh Georgia, serif; font-style: normal; letter-spacing: 0.16em; text-transform: uppercase; color: var(--c); text-shadow: 0 0 0.8vh #000, 0 0.1vh 0.3vh #000; }
      #skyui b.got { animation: skyui-got 0.4s ease-out; }
      @keyframes skyui-got { 0% { transform: scale(2.4); color: #ffe9a8; } 100% { transform: none; } }
      #skyui.hot { animation: skyui-hot 0.12s linear infinite; }
      @keyframes skyui-hot { 50% { transform: translate(0.15vh, -0.1vh); } }
      body.shot #skyui, body.menued #skyui, body.titled #skyui, body.booked #skyui, body.filmed #skyui { display: none; }`;
    document.head.appendChild(css);
    const el = document.createElement('div'); el.id = 'skyui';
    el.innerHTML = '<svg viewBox="-50 -50 100 100"><circle class="bg" r="44"/><circle class="arc" r="44" pathLength="1" transform="rotate(-90)"/></svg><b></b><i></i>';
    document.body.appendChild(el);
    const n = el.querySelector('b'), say = el.querySelector('i');
    let on = false, kWas = -1, nWas = -1, sayWas = '', cWas = '';
    return (show, k, count, word) => {
      if (show !== on) { on = show; el.classList.toggle('on', on); }
      if (!on) return;
      const kk = Math.round(k * 100) / 100, c = k > 0.86 ? '#ff5a48' : k > 0.55 ? '#ffd98a' : '#dff6ff';
      if (kk !== kWas) { kWas = kk; el.style.setProperty('--k', kk); el.classList.toggle('hot', k > 0.86); }
      if (c !== cWas) { cWas = c; el.style.setProperty('--c', c); }
      if (count !== nWas) { if (count > nWas && nWas >= 0) { n.classList.remove('got'); void n.offsetWidth; n.classList.add('got'); } nWas = count; n.textContent = count > 0 ? `\u00d7${count}` : ''; }
      if (word !== sayWas) { sayWas = word; say.textContent = word; }
    };
  })() : () => {};
  const hooks = { rival: null, bolts: null, hand: null, zolts: null, mine: null, things: null };
  const to = new THREE.Vector2(0.5, 0.5), hand = V();
  let thin = 1, handSeen = false, d0 = 0;
  // ---- what the strand has caught: shots (fire bolts, Zoltraak's), held in it as it is drawn, and the one it caught,
  // held in it too and drawn out with it; all flung toward its tip when it snaps, and then theirs no more, but ours ----
  const held = [], heldPurples = [];
  // (what has been let go at whoever is fought, till it has come to them: it turns after them as it goes, and what it
  // does to them is said when it comes; `chase`: the strand itself, let go, goes after them)
  const sent = [], holdAt = V(), holdAx = V(), wantS = V(), dirS = V(), axS = V(), foeS = V();
  let chase = false;
  /** Something taken out of its flight, seen: light bursting where it was, sparks thrown off it, and the count struck. */
  function caughtAt(p, c, big = 1) {
    fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.26, size: [0.5 + 0.5 * big, 2.6 + 2.4 * big], colour: [c[0] * 1.5, c[1] * 1.5, c[2] * 1.5], alpha: 0.95 });
    fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.5, size: [1.3 * big + 0.4, 0.3], colour: [1.8, 1.8, 2], alpha: 0.8 });
    for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, b = (Math.random() - 0.5) * 2, s = 5 + 6 * Math.random(); fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * Math.cos(b) * s, vy: Math.sin(b) * s, vz: Math.sin(a) * Math.cos(b) * s, life: 0.28 + 0.2 * Math.random(), size: [0.06, 0.012], colour: c, drag: 3 }); }
    shake = Math.max(shake, 0.25);
    heard?.('zoltraak', { what: 'write' });
  }
  /**
   * What was let go at them, on its way: turned after them, ever harder the longer it has flown, so that it comes to
   * them wherever they have gone; and, come to them, a bolt of fire does what it does (said once) and bursts there.
   * (Zoltraak's shots say their own as they pass; a sun, an arrow, a blade, each its own when it lands.)
   */
  function homeSent(realDt) {
    if (!sent.length) return;
    const rv = hooks.rival, foe = rv?.present ? foeS.set(rv.feet.x, rv.feet.y + 1.1, rv.feet.z) : null;
    for (let i = sent.length - 1; i >= 0; i--) {
      const s = sent[i], o = s.o; s.t += realDt;
      const gone = s.kind === 'bolt' ? (o.life > 3.8 || !hooks.mine?.bolts?.includes(o)) : s.t > 2.3;
      if (!foe || gone) { sent.splice(i, 1); continue; }
      const far = wantS.copy(foe).sub(o.p).length(); wantS.divideScalar(far || 1);
      if (s.kind === 'bolt' && far < 1.6 + 0.5 * (o.big ?? 0)) {
        rv.warded?.(Math.round(7 + 8 * (o.big ?? 0)), 'sky', 0);
        rv.knock?.(V().copy(o.v).setY(0).normalize().multiplyScalar(5).setY(2));
        fx.spawn({ kind: 6, x: foe.x, y: foe.y, z: foe.z, life: 0.18, size: [1, 4], colour: [1.8, 1.2, 0.6], alpha: 0.9 });
        // (it bursts where they are: spells.js, on a bolt whose time is up; and is not said to them again)
        o.p.copy(foe); o.v.multiplyScalar(0.05); o.life = 99; sent.splice(i, 1); continue;
      }
      if (far < 2) { sent.splice(i, 1); continue; }
      const sp = s.kind === 'bolt' ? Math.min(70, Math.max(30, o.v.length()) + 26 * realDt) : 1;
      dirS.copy(o.v).normalize();
      const ang = Math.acos(Math.max(-1, Math.min(1, dirS.dot(wantS)))), most = far < 8 || s.t > 1.1 ? Math.PI : (3 + 16 * s.t) * realDt;
      if (ang > 1e-4) { axS.crossVectors(dirS, wantS); if (axS.lengthSq() < 1e-10) axS.set(0, 1, 0); dirS.applyAxisAngle(axS.normalize(), Math.min(ang, most)); }
      o.v.copy(dirS).multiplyScalar(sp);
      // (seen to turn: a line of light left behind it)
      fx.spawn({ kind: 1, x: o.p.x, y: o.p.y, z: o.p.z, vx: 0, vy: 0, vz: 0, life: 0.3, size: [0.07, 0.01], colour: [1.5, 1.5, 1.9] });
    }
  }
  let rivalHeld = false, rivalU = 0.4;
  // (sent off with the one it holds: they go with it, carried at its head, to whatever it strikes, and are thrown on from there)
  let rivalRide = false;
  const END = V(), segD = V(), tmp3 = V(), dirFor = V();
  /** How far p is from the strand (from where it was taken to end), and how far along it (0 to 1). */
  function onStrand(p, end) {
    segD.copy(end).sub(P); const L2 = Math.max(1e-6, segD.lengthSq());
    const u = Math.max(0, Math.min(1, tmp3.copy(p).sub(P).dot(segD) / L2));
    return { d: tmp3.copy(P).addScaledVector(segD, u).distanceTo(p), u };
  }
  /** The width of the strand there, in metres: broad where it was taken, thinner toward the hand. */
  const widthAt = (u) => (R * 0.55) * (1 - u * (1 - thin) * 0.8) + 1;
  const inStrand = (p, end) => { const o = onStrand(p, end); return o.d < widthAt(o.u) || p.distanceTo(P) < R * 1.4; };
  function catchWhat(end) {
    if (held.length < 48) for (const list of hooks.bolts?.() ?? []) for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      if (inStrand(b.p, end)) { const o = onStrand(b.p, end); list.splice(i, 1); caughtAt(b.p, [1.6, 0.8, 0.25], 0.8 + 0.6 * (b.big ?? 0)); held.push({ born: clock, kind: 'bolt', o: b, u: Math.min(0.9, Math.max(0.05, o.u)), off: V(rnd(1), rnd(1), rnd(1)), seed: Math.random() * 6.283 }); }
    }
    for (const z of hooks.zolts?.() ?? []) for (const s of z?.take?.((p) => inStrand(p, end)) ?? []) {
      const o = onStrand(s.p, end); caughtAt(s.p, [1.3, 1.0, 1.8], 0.7); held.push({ born: clock, kind: 'zolt', o: s, u: Math.min(0.9, Math.max(0.05, o.u)), off: V(rnd(1), rnd(1), rnd(1)), seed: Math.random() * 6.283 });
    }
    for (const pu of hooks.purples?.() ?? []) if (pu && pu.phase === 'fly' && !pu.held && !heldPurples.some((h) => h.pu === pu) && inStrand(pu.centre, end)) { const o = onStrand(pu.centre, end); heldPurples.push({ pu, u: Math.min(0.8, Math.max(0.15, o.u)) }); }
    // (and whatever else is in the air on its way to them, of anyone's: a sun, an arrow, a blade out of a treasury, a
    // slab of the meadow, a gust. Each says where it is (`p`), is taken out of its flight (`seize`), carried
    // (`carry(place)`), and sent on (`loose(way, speed)`), after which it is whoever held it's own: main.js `sky.things`.)
    if (held.length < 48) for (const o of hooks.things?.() ?? []) {
      if (!o || !inStrand(o.p, end) || !o.seize()) continue;
      const on = onStrand(o.p, end); caughtAt(o.p, o.col ?? [1.4, 1.3, 1.8], Math.min(2.5, o.big ?? 1)); held.push({ born: clock, kind: 'thing', o, u: Math.min(0.9, Math.max(0.05, on.u)), off: V(rnd(0.4), rnd(0.4), rnd(0.4)), seed: Math.random() * 6.283, at: o.p.clone() });
    }
    const rv = hooks.rival;
    if (rv?.present && !rivalHeld) { const c = V(rv.feet.x, rv.feet.y + 1.1, rv.feet.z), o = onStrand(c, end); if (o.d < widthAt(o.u) + 0.6 || c.distanceTo(P) < R * 1.4) { rivalHeld = true; rivalU = Math.min(0.75, Math.max(0.1, o.u)); } }
  }
  /** Each in its place in the strand: drawn along with it as it moves, a little astir. */
  function holdWhat(end, realDt) {
    const k = Math.min(1, tension / BREAK), stir = V(), len = Math.max(1e-3, P.distanceTo(end));
    holdAx.copy(end).sub(P).divideScalar(len);
    for (const h of held) {
      // (each is drawn in along the strand to the hand that has it, and kept there with the rest, going round the
      // strand: no nearer the hand than its own size and a little, so that it is before them and not in their eye)
      const big = h.kind === 'thing' ? (h.o.big ?? 1) : h.kind === 'bolt' ? 0.5 + 0.5 * (h.o.big ?? 0) : 0.35, in_ = Math.min(1, (clock - (h.born ?? clock)) / 0.7);
      const want = Math.max(0.08, Math.min(0.93, 1 - (2.2 + 2.6 * big) / len));
      h.u += (want - h.u) * Math.min(1, realDt * 3.4);
      const w = widthAt(h.u) * 0.5 * (1 - in_) + (0.75 + 0.16 * Math.sqrt(held.length)) * (0.6 + big) * in_;
      stir.set(Math.sin(clock * 3 + h.seed), Math.cos(clock * 2.3 + h.seed), Math.sin(clock * 2.7 + h.seed * 2)).multiplyScalar(0.12);
      holdAt.copy(h.off).applyAxisAngle(holdAx, clock * 1.8);
      tmp3.copy(P).lerp(end, h.u).addScaledVector(holdAt, w).add(stir); tmp3.y += (0.8 + 0.5 * big) * in_;
      // (seen to come: light running from it to the hand as it is drawn in, and a halo on it for as long as it is held)
      { const at = h.kind === 'thing' ? h.at : h.o.p, c = h.kind === 'thing' ? (h.o.col ?? [1.2, 1.1, 1.4]) : h.kind === 'bolt' ? [1.5, 0.8, 0.25] : [1.1, 0.9, 1.6];
        if (in_ < 1) for (let q = 0; q < 2; q++) { holdAt.copy(end).sub(at); const far = holdAt.length() || 1; fx.spawn({ kind: 1, x: at.x + rnd(0.2), y: at.y + rnd(0.2), z: at.z + rnd(0.2), vx: (holdAt.x / far) * 22, vy: (holdAt.y / far) * 22, vz: (holdAt.z / far) * 22, life: Math.min(0.35, far / 22), size: [0.07, 0.012], colour: c }); }
        fx.spawn({ kind: 6, x: at.x, y: at.y, z: at.z, life: 0.06, size: [(0.8 + 0.5 * big) * (1 + 0.15 * Math.sin(clock * 9 + h.seed)), 1.0 + 0.6 * big], colour: [1.5, 1.6, 2], alpha: 0.07 }); }
      if (h.kind === 'thing') {
        h.at.lerp(tmp3, Math.min(1, realDt * 9)); h.o.carry(h.at);
        const c = h.o.col ?? [1.2, 1.1, 1.4], big = h.o.big ?? 1;
        fx.spawn({ kind: 6, x: h.at.x, y: h.at.y, z: h.at.z, life: 0.05, size: [0.8 * big, 1.2 * big], colour: c, alpha: 0.6 });
        if (Math.random() < 30 * realDt) fx.spawn({ kind: 1, x: h.at.x, y: h.at.y, z: h.at.z, vx: rnd(2), vy: rnd(2), vz: rnd(2), life: 0.25, size: [0.05, 0.012], colour: c });
        continue;
      }
      h.o.p.lerp(tmp3, Math.min(1, realDt * 9));
      if (h.kind === 'bolt') { h.o.v.set(0, 0, 0); h.o.life = 0; }
      fx.spawn({ kind: 6, x: h.o.p.x, y: h.o.p.y, z: h.o.p.z, life: 0.05, size: h.kind === 'bolt' ? [0.7 + 0.5 * (h.o.big ?? 0), 0.7] : [0.35, 1.1], colour: h.kind === 'bolt' ? [1, 0.5, 0.12] : [0.85, 0.7, 1], alpha: 0.7 });
      if (Math.random() < 30 * realDt) fx.spawn({ kind: 1, x: h.o.p.x, y: h.o.p.y, z: h.o.p.z, vx: rnd(1.5), vy: rnd(1.5), vz: rnd(1.5), life: 0.2, size: [0.04, 0.01], colour: h.kind === 'bolt' ? [1, 0.6, 0.15] : [0.9, 0.75, 1] });
    }
    for (const h of heldPurples) h.pu.keep(tmp3.copy(P).lerp(end, h.u));
    const rv = hooks.rival;
    if (rivalHeld && rv?.present) {
      tmp3.copy(P).lerp(end, rivalU);
      // (never held on top of the one who holds it: kept two and a half metres out from the hand at least)
      { const away = V().copy(tmp3).sub(end); away.y = 0; const d = away.length(); if (d < 2.5) { if (d < 1e-3) away.copy(P).sub(end).setY(0); if (away.lengthSq() < 1e-6) away.set(0, 0, -1).applyQuaternion(camera.quaternion).setY(0); tmp3.copy(end).addScaledVector(away.normalize(), 2.5).setY(tmp3.y); } }
      rv.hold?.(tmp3, 1 + 1.6 * k, V().copy(end).sub(P).normalize());
    } else rivalHeld = false;
  }
  /** It snaps: all it held flung toward its tip, and ours now. (k: how tight it was.) */
  function flingWhat(end, k, purplesToo = true, purpleWay = null, shotsToo = true, home = false) {
    const dir = V().copy(end).sub(P);
    if (dir.lengthSq() < 0.25) dir.copy(worldDrag.lengthSq() > 1e-6 ? worldDrag : V(0, 0, -1).applyQuaternion(camera.quaternion));
    dir.normalize();
    // (what it caught is thrown at whoever is fought, if they are anywhere before the way it is sent: it is thrown
    // back, not merely thrown; with nobody there, the way the strand is sent)
    const foe = hooks.rival?.present ? V(hooks.rival.feet.x, hooks.rival.feet.y + 1.1, hooks.rival.feet.z) : null, aimed = V();
    if (shotsToo) for (const h of held) {
      const spread = V(rnd(0.12), rnd(0.12), rnd(0.12)), from = h.kind === 'thing' ? h.at : h.o.p;
      if (foe && aimed.copy(foe).sub(from).normalize().dot(dir) > 0.25) { spread.multiplyScalar(0.3); dirFor.copy(aimed); } else dirFor.copy(dir);
      if (h.kind === 'thing') { h.o.loose(V().copy(dirFor).add(spread).normalize(), 38 + 20 * k); fx.spawn({ kind: 6, x: h.at.x, y: h.at.y, z: h.at.z, life: 0.12, size: [0.8, 2.6], colour: [1.6, 1.6, 1.8], alpha: 0.9 }); continue; }
      if (h.kind === 'bolt') { h.o.v.copy(dirFor).add(spread).normalize().multiplyScalar(38 + 20 * k + 6 * Math.random()); h.o.v.y += 2; h.o.life = 0; hooks.mine?.bolts?.push(h.o); }
      else hooks.mine?.zolt?.give?.(Object.assign(h.o, { v: V().copy(dirFor).add(spread).normalize() }));
      if (home && foe) sent.push({ kind: h.kind, o: h.o, t: 0 });
      fx.spawn({ kind: 6, x: h.o.p.x, y: h.o.p.y, z: h.o.p.z, life: 0.12, size: [0.6, 2], colour: [1.6, 1.6, 1.8], alpha: 0.9 });
    }
    if (shotsToo) held.length = 0;
    if (purplesToo) { const way = purpleWay ?? V(0, 0, -1).applyQuaternion(camera.quaternion); for (const h of heldPurples) h.pu.keep(null, way); heldPurples.length = 0; }
    else for (const h of heldPurples) h.u = 0.97;
    const rv = hooks.rival;
    if (rivalHeld && rv?.present) {
      rv.hold?.(null);
      rv.knock(V().copy(dir).multiplyScalar(18 + 26 * k).setY(5 + 8 * k));
      rv.warded?.(Math.round(10 + 25 * k), null, 0);
    }
    rivalHeld = false;
  }
  const paneQ = new THREE.Quaternion(), paneU = V(1, 0, 0), paneV = V(0, 1, 0);
  /** The pane the cracks run in faces the eye as it was when taken, and keeps that way however the eye turns after. */
  let paneSeed = 0;
  // (Thin Ice Breaker's pane is turned to the eye always: it is struck before them)
  let paneFollow = false;
  const grabUp = V(0, 1, 0), grabRight = V(1, 0, 0), ribW = V();
  const setPane = (fresh = true) => { if (fresh) paneSeed = Math.random() * 40; paneQ.copy(camera.quaternion); paneU.set(1, 0, 0).applyQuaternion(paneQ); paneV.set(0, 1, 0).applyQuaternion(paneQ); };
  /** Glass coming loose from the cracked pane: a few pieces at a time from where the cracks have run, drifting off it. */
  function shed(n, far) {
    const nrm = V(0, 0, 1).applyQuaternion(paneQ);
    for (let k = 0; k < n; k++) {
      const g = pieces[nextGlass++ % GLASS], a = Math.random() * 6.283, d = far * (0.15 + 0.85 * Math.sqrt(Math.random()));
      g.live = true; glassLive = true; g.t = 0; g.life = 4 + 3 * Math.random(); g.hue = Math.random();
      g.p.copy(crackAt).addScaledVector(paneU, Math.cos(a) * d).addScaledVector(paneV, Math.sin(a) * d);
      g.v.copy(nrm).multiplyScalar((Math.random() - 0.3) * 1.6).addScaledVector(paneU, Math.cos(a) * 0.5).addScaledVector(paneV, Math.sin(a) * 0.5 - 0.2);
      g.q.copy(paneQ).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.random() * 6.283));
      g.spin.set(rnd(1.6), rnd(1.6), rnd(1.6)); g.s = 0.12 + 0.75 * Math.random() ** 1.8; g.sx = 0.5 + Math.random(); g.sy = 0.4 + 1.4 * Math.random();
    }
  }
  let crackGrow = 0, crackWant = 0;
  // (taken at a distance, in Uro's domain: where it was clicked, and drawn out to where the cursor is, not to the hand)
  let farMode = false, farDist = 40;
  const P = V(), crackAt = V(), drag = new THREE.Vector2(), worldDrag = V(), tmp = V(), tmp2 = V(), proj = V();
  // let go before it breaks: the strand is sent off as it is, floating out slowly from the hand, and drifts back to
  // where it was taken after a while, there to fall apart; whoever it passes is struck
  let flying = false, flyT = 0, flyK = 0, flyHit = false;
  const tipF = V(), tipV = V(), tailF = V(), flyWay = V(), flyGoal = V(), flyFrom = V(), axisF = V(), wantF = V();
  // (its way, as it goes: kept, that it be drawn bent as it went; and laid in sixty-four points along it)
  const flyTrail = [], FPATH = Array.from({ length: 64 }, () => V());
  let flyDone = false, flySpeed = 40;
  function layFlight() {
    // (the last CLOTH metres of the way it went, back from its tip)
    const all = [flyFrom, ...flyTrail, tipF]; let from = all.length - 1, back = 0;
    while (from > 0 && back < CLOTH) { back += all[from].distanceTo(all[from - 1]); from--; }
    // (rounded: each corner cut, three times over, so that it is drawn as one smooth curve and never as a line of angles)
    let pts = all.slice(from);
    for (let it = 0; it < 3 && pts.length > 2; it++) { const q = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) q.push(pts[i].clone().lerp(pts[i + 1], 0.25), pts[i].clone().lerp(pts[i + 1], 0.75)); q.push(pts[pts.length - 1]); pts = q; }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const L = cum[cum.length - 1];
    for (let k = 0, j = 1; k < 64; k++) { const s = (L * k) / 63; while (j < pts.length - 1 && cum[j] < s) j++; const seg = Math.max(1e-6, cum[j] - cum[j - 1]); FPATH[k].copy(pts[j - 1]).lerp(pts[j], Math.max(0, Math.min(1, (s - cum[j - 1]) / seg))); }
  }
  // (it goes on until it strikes the rival, the ground, a tree or what is built, or has gone as far as it was sent;
  // its cloth, drawn in the view, is all of its way)
  const FLY_OUT = 60, FLY_FADE = 0.4, CLOTH = Infinity, TUBE = 0.7, TUBE_BASE = 6;
  // (how far it goes, sent off: by how tight it was drawn, FLY_R0 m and FLY_RK m more at its tightest; let go before it
  // breaks, three times that)
  const FLY_R0 = 12, FLY_RK = 28, FLY_LET = 3;
  let flyRange = 0, flyGone = 0, airLaid = false, flyTn = 0;
  let homing = true, struckBy = '', cruise = false;
  const TW = new Float32Array(64);
  const prevF = V(), stepD = V();
  let punch = 0;
  // (the quake after Thin Ice Breaker: how long since it was struck, -1 for none; how far it was gathered; which aftershock is next)
  let quakeT = -1, quakeK = 0, quakeN = 0, quakeS = 1;
  const quakeAt = V();
  /** An aftershock: so far out from where it was struck, so hard. What is built shaken and thrown down in a ring there,
   *  the trees in it thrown down, the land split along it, the water thrown up, dust rolling out low; whoever stands
   *  in it knocked off their feet. */
  function aftershock(R, hard) {
    const c = quakeAt, g0 = world.ground(c.x, c.z);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + rnd(0.3), p = V(c.x + Math.cos(a) * R, 0, c.z + Math.sin(a) * R); p.y = world.ground(p.x, p.z) + 1.2;
      ruin?.blast(p, 5 + 3 * hard, 1.6 + 2.2 * hard);
      ruin?.flatten?.(p, 6 + 4 * hard);
      // (the land split along the ring, a short way, here and there)
      if (world.digs && Math.random() < 0.6 && p.y - 1.2 > world.water) { const b = a + 0.35; world.gash?.([[p.x, p.z], [c.x + Math.cos(b) * R, c.z + Math.sin(b) * R]], 0.3 + 0.2 * hard, 0.5 + 0.6 * hard, { later: true }); }
      const fl = world.ground(p.x, p.z);
      if (fl <= world.water + 0.05) for (let k = 0; k < 10; k++) fx.spawn({ kind: 2, x: p.x + rnd(2), y: world.water + 0.2, z: p.z + rnd(2), vx: rnd(2), vy: 6 + 9 * Math.random(), vz: rnd(2), life: 1.2 + Math.random(), size: [0.8, 3.2], colour: [0.85, 0.92, 1], alpha: 0.5, drag: 0.5 });
      else for (let k = 0; k < 6; k++) { const out = 6 + 8 * Math.random(); fx.spawn({ kind: 2, x: p.x + rnd(2), y: fl + 0.4, z: p.z + rnd(2), vx: Math.cos(a) * out, vy: 0.4 + Math.random(), vz: Math.sin(a) * out, life: 1.8 + Math.random(), size: [2, 6], colour: [0.6, 0.52, 0.42], alpha: 0.32, drag: 0.6 }); }
    }
    // (whoever stands within it is thrown, not far, and hurt a little)
    throwFrom(V(c.x, g0 + 1, c.z), R + 4, 7 + 6 * hard, 5 + 3 * hard, Math.round(3 + 6 * hard));
    impact?.hit(c.clone(), 0.03 + 0.03 * hard);
    shake = Math.max(shake, 0.5 + 0.7 * hard);
    heard?.('golem', { what: 'slam', x: c.x + rnd(R), z: c.z + rnd(R) });
  }
  let flyFadeT = 0;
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
    crackAt.copy(P); crackAmt = 1; crackR = PANE_BREAK; crackLife = 2.2; crackWant = 1.3;
    fallAsGlass(P, CRACK_R * 0.8, worldDrag.lengthSq() > 1e-6 ? worldDrag : null, 16, 520, true);
    // (and out across the whole cracked pane: pieces of sky everywhere about it, coming loose and floating down)
    shed(520, PANE_BREAK * 0.75);
    if (handSeen) strandAsGlass(P, hand, R, worldDrag.lengthSq() > 1e-6 ? worldDrag : null, 13, 320);
    burst(P, 9, 3.2, true);
    // and all along the strand, from where it was taken to the hand that drew it: what was in it torn apart, broad at
    // its foot and finer toward the hand; the trees in it thrown down; the land under it ploughed along its length
    { const end = handSeen ? hand.clone() : camera.position.clone(), L = P.distanceTo(end), steps = Math.max(2, Math.round(L / 2.5)), line = [];
      for (let i = 1; i <= steps; i++) {
        const u = i / steps, p = P.clone().lerp(end, u);
        if (p.distanceTo(camera.position) < 2.5 || p.distanceTo(end) < 2) continue;
        const r = 6.5 * (1 - u) + 2.5 * u;
        ruin?.blast(p, r, 3.4 * (1 - 0.5 * u)); ruin?.flatten?.(p, r + 1.5);
        throwFrom(p, r * 0.8, 20 * (1 - 0.4 * u), 7, Math.round(10 * (1 - 0.5 * u)));
        const g = world.ground(p.x, p.z);
        if (p.y - g < r) line.push([p.x, p.z]);
        fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.16, size: [r * 0.5, r * 1.6], colour: [1.5, 1.55, 1.7], alpha: 0.6 });
      }
      if (world.digs && line.length > 1) world.gash?.([[P.x, P.z], ...line], 0.7, 1.1, { later: true });
      layCracks(null, 1, [P.clone(), end], 16); airLife = 2.6;
    }
    flingWhat(handSeen ? hand : camera.position, 1);
    throwFrom(P, 13, 32, 10, 30);
    endBurst(1, worldDrag.lengthSq() > 1e-6 ? worldDrag : null);
    impact?.hit(P.clone(), 0.14);
    shake = 1.8;
    shards(P, 160, 22);
    heard?.('purple', { what: 'cut', p: P.clone() }); heard?.('golem', { what: 'slam', x: P.x, z: P.z });
    return 'broken';
  }

  /** Where it was taken, as it is drawn tighter (tn: how tight): no cracks while it is barely drawn; past a third of the
   *  way to breaking they run out over its pane, wider the tighter, and pieces come loose and float off. The same held
   *  and sent off (sent off, it goes on tightening there until it strikes). */
  function baseAt(tn, realDt) {
    const k = Math.max(0, Math.min(1, (tn / BREAK - 0.35) / 0.65)); crackAt.copy(P); crackR = PANE_R0 + PANE_RK * k; crackLife = 0.6; crackAmt = Math.max(crackAmt, Math.min(1, k * 3)); crackWant = Math.max(crackWant, Math.min(1.15, k * 1.25));
    const nn = 26 * k * k * realDt; for (let q = Math.floor(nn) + (Math.random() < nn % 1 ? 1 : 0); q > 0; q--) shed(1, crackR * crackGrow * 0.8);
  }
  /** Across the strand, in the world: as the eye's up was when it was taken, square to the strand (its turn about itself kept). */
  function ribbon(end) {
    tmp3.subVectors(end, P); const L = tmp3.length(); if (L < 1e-4) return ribW.copy(grabUp);
    tmp3.divideScalar(L); ribW.copy(grabUp).addScaledVector(tmp3, -grabUp.dot(tmp3));
    if (ribW.lengthSq() < 0.04) ribW.copy(grabRight).addScaledVector(tmp3, -grabRight.dot(tmp3));
    return ribW.normalize();
  }
  const api = {
    get grabbing() { return grabbing; },
    /** How tight it is drawn (0 to BREAK). */
    get tension() { return tension; },
    get shake() { return shake; },
    /** What the eye sees of it (page.js sky, skyCrack). */
    get place() { return P; }, get radius() { return charging ? R * 1.3 : flying ? TUBE * 2 : 22; },
    /** Sent off: how wide its tube is (m). */
    get tube() { return TUBE; },
    /** How wide it is (m) at each of the sixty-four points of its way, from where it was taken (broad) to its head (fine). */
    get tubeWidths() { for (let i = 0; i < 64; i++) { const u = i / 63; TW[i] = TUBE + (TUBE_BASE - TUBE) * Math.pow(1 - u, 2.2); } return TW; },
    /** How much of the strand has cracked (0 to 1). */
    get strandCracked() { return grabbing ? Math.max(0, Math.min(1, (tension / BREAK - 0.62) / 0.38)) ** 1.3 : 0; }, get power() { return power; }, get drag() { return drag; }, get t() { return clock; },
    get crackAt() { return crackAt; }, get crackR() { return crackR; }, get crackAmt() { return crackAmt; },
    /** How far the cracks have run across their pane (0 to about 1.3), and the pane's two ways (its across and its up). */
    /** How many pieces of glass are in the air (for checks). */
    get glassCount() { let n = 0; for (const g of pieces) if (g.live) n++; return n; },
    get crackGrow() { return crackGrow; }, get paneSeed() { return paneSeed; }, get paneU() { return paneU; }, get paneV() { return paneV; },
    /** Whom it drags and throws: { present, feet, knock(v), pull(v, dt), warded(n) }. */
    set rival(r) { hooks.rival = r; },
    /** What flies, to be turned as it passes through: fn() gives lists of { p, v }. */
    set bolts(fn) { hooks.bolts = fn; },
    /** The hollow purples there are: fn() gives a list of them (purple.js), each with bend(at, r, way, k). */
    set purples(fn) { hooks.purples = fn; },
    /** The Zoltraaks whose shots it may catch: fn() gives a list of them (each with take(test) and give(shot)). */
    set zolts(fn) { hooks.zolts = fn; },
    /** How tight it is drawn, 0 to 1 (1: it breaks). */
    get tight() { return grabbing ? Math.min(1, tension / BREAK) : 0; },
    /** Whatever else flies and may be caught: fn() gives those in the air now and not yet caught, each { p, seize(), carry(place), loose(way, speed), col, big } (way null: let go where it is). */
    set things(fn) { hooks.things = fn; },
    /** Ours, to whom what it caught goes when it snaps: { bolts (the list), zolt (our Zoltraak) }. */
    set mine(o) { hooks.mine = o; },
    /** Where the hand that holds it is: fn(out) gives it, or nothing (seen from the eye: the middle of the view). */
    set hand(fn) { hooks.hand = fn; },
    /** Where on the screen the strand is drawn to (0 to 1), and how thin it is there. */
    get to() { return to; }, get thin() { return thin; },
    /** How wide it is seen at the hand, against where it was taken: as wide (nearer the eye, wider), barely thinner as it tightens. */
    get thinSeen() { if (!grabbing || !handSeen) return thin; const a = camera.position.distanceTo(P), b = Math.max(0.5, camera.position.distanceTo(hand)); return thin * Math.max(1, Math.min(2.2, a / b)); },
    /** For Zoltraak's shots (zoltraak.js sink): a shot in the grabbed space is turned to go the way it is pulled. */
    sink(p) { void p; return null; },
    /**
     * Each frame it is in hand: the left button, and where the look falls. Says 'released' as it is let go, 'broken'
     * as it breaks, else nothing.
     */
    hold(down, at, realDt, distant = false) {
      // (taken at a distance, and the domain gone: it is let go)
      if (grabbing && farMode && !distant) down = false;
      const pressed = down && !wasDown; wasDown = down;
      if (pressed && !grabbing && !flying) {
        grabbing = true; t = 0; tension = 0; setPane(); paneFollow = false; grabUp.copy(paneV); grabRight.copy(paneU); crackGrow = 0; crackWant = 0; farMode = distant;
        // (taken right before the hand that takes it: a pace out from it, along the look)
        const hh = distant ? null : hooks.hand?.(hand); tmp.set(0, 0, -1).applyQuaternion(camera.quaternion);
        // (at a distance: taken where it was clicked)
        if (distant) { P.copy(at); farDist = Math.max(4, camera.position.distanceTo(at)); hand.copy(at); }
        else if (hh) P.copy(hh).addScaledVector(tmp, 1.3); else P.copy(camera.position).addScaledVector(tmp, 2.6);
        void at; d0 = (hh ?? camera.position).distanceTo(P);
        heard?.('zoltraak', { what: 'gather' });
      }
      if (!grabbing) return null;
      t += realDt;
      // drawn: where the grabbed place is on the screen now, from the middle of the view (where it was taken), is how far it is pulled
      proj.copy(P).project(camera);
      // (behind the eye now: drawn as far as it can be across the view, and held still)
      const behind = proj.z > 1;
      const asp = camera.aspect;
      drag.set(-proj.x * asp * 0.5, -proj.y * 0.5);
      if (behind) drag.set(-Math.sign(proj.x || 1) * 0.7, 0);
      // how far it is drawn: by how far they have turned from where they took it (it is taken right before them, so
      // it is turning away that pulls it), and by walking off from it; a little by how long it is held
      tmp.set(0, 0, -1).applyQuaternion(camera.quaternion);
      // (from the one holding it, not from the eye: the eye swinging round them on its arm is not drawing it)
      const me0 = hooks.hand?.(V()) ?? camera.position;
      tmp.y = 0; tmp.normalize(); tmp2.copy(P).sub(me0); tmp2.y = 0; tmp2.normalize();
      const ang = Math.acos(Math.max(-1, Math.min(1, tmp.dot(tmp2))));
      const far = ang / 1.3 + Math.max(0, me0.distanceTo(P) - d0) * 0.08;
      tension = Math.min(BREAK + 0.01, farMode ? P.distanceTo(at) / 15 + t * 0.01 : far * 0.5 + t * 0.01);
      thin = 1 - 0.15 * Math.max(0, (tension / BREAK - 0.6) / 0.4) ** 2;
      // the hand that holds it, and the strand from it to where it was taken
      const h = farMode ? hand.copy(at) : hooks.hand?.(hand); handSeen = Boolean(h);
      if (h) { proj.copy(h).project(camera); to.set(proj.x * 0.5 + 0.5, proj.y * 0.5 + 0.5); } else to.set(0.5, 0.5);
      if (h) {
        fx.spawn({ kind: 6, x: h.x, y: h.y, z: h.z, life: 0.06, size: [0.12, 0.5], colour: [1.6, 1.5, 1.2], alpha: 0.6 });
      }
      proj.copy(P).project(camera);
      // (the way it is pulled, in the world: across the view as the screen's x, up it as its y)
      tmp.set(1, 0, 0).applyQuaternion(camera.quaternion); tmp2.set(0, 1, 0).applyQuaternion(camera.quaternion);
      worldDrag.copy(tmp).multiplyScalar(drag.x).addScaledVector(tmp2, drag.y);
      // what the eye sees: smeared along the pull (a slant, when it has hardly been pulled yet)
      if (farMode) { tmp.copy(P).project(camera); tmp2.copy(at).project(camera); drag.set((tmp2.x - tmp.x) * asp, tmp2.y - tmp.y); worldDrag.subVectors(at, P); }
      const dir = (farMode ? drag.lengthSq() > 1e-6 : far > 0.02) ? drag.clone().normalize() : new THREE.Vector2(0.8, -0.35).normalize();
      drag.copy(dir).multiplyScalar(0.11);
      power = Math.min(1.0, 0.22 + 0.5 * tension);
      // (cracks begin to run in it as it nears breaking)
      // (where it was taken, cracks run out early and far, the further the tighter it is)
      baseAt(tension, realDt);
      // the rival in it drawn along; what flies through it turned
      const rv = hooks.rival;
      void rv;
      // (what flies into it, or stands in it, is caught and held in it)
      END.copy(h ?? V().copy(camera.position).add(V(0, -0.4, 0)));
      catchWhat(END); holdWhat(END, realDt);
      // (the hollow purple too, turned the way it is pulled as it passes)
      // a shimmer where it is held
      shake = Math.max(shake, 0.05 + 0.45 * (tension / BREAK) ** 2);
      if (tension >= BREAK) return shatter();
      if (!down) {
        // let go: the strand is sent off along the look, slowly, the tighter it was the further, floating; what it
        // held is flung as it goes
        grabbing = false;
        const k = Math.min(1, tension / BREAK);
        if (rivalHeld) { rivalHeld = false; rivalRide = true; }
        flingWhat(handSeen ? hand : camera.position, k, false, null, false);
        flying = true; airLaid = false; flyT = 0; flyK = k; flyTn = tension; flyHit = false; homing = true; struckBy = ''; flyRange = FLY_LET * (FLY_R0 + FLY_RK * k); flyGone = 0;
        tipF.copy(handSeen ? hand : camera.position); flyFrom.copy(P); flyTrail.length = 0; flyDone = false;
        { const look = V(0, 0, -1).applyQuaternion(camera.quaternion), d = at ? at.distanceTo(camera.position) : 0;
          // (where the look is: the place it meets, or far out along it; carrying someone, along the look, not at them)
          flyGoal.copy(at && d > 4 && d < 420 && !rivalRide ? at : V().copy(camera.position).addScaledVector(look, 240));
          if (farMode) { const w = V().subVectors(hand, P); if (w.lengthSq() < 1) w.copy(look); flyGoal.copy(hand).addScaledVector(w.normalize(), 240); }
          cruise = world.ground(flyGoal.x, flyGoal.z) > flyGoal.y - 3;
          const to = V().copy(flyGoal).sub(tipF).normalize(), side = V().crossVectors(to, V(0, 1, 0));
          if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
          side.normalize().applyAxisAngle(to, Math.random() * Math.PI * 2); if (side.y < 0) side.y = -side.y;
          flySpeed = 15 + 9 * k;
          tipV.copy(to).addScaledVector(side, Math.tan(0.08 + Math.random() * 0.08)).normalize().multiplyScalar(flySpeed); flyWay.copy(to);
          // (whoever is fought, if they are anywhere before the look: it goes after them, wherever they go, and as far)
          const rv1 = hooks.rival; chase = false;
          if (rv1?.present && !rivalRide && !farMode) { foeS.set(rv1.feet.x, rv1.feet.y + 1.1, rv1.feet.z); const d1 = foeS.distanceTo(tipF); if (d1 < 220 && to.copy(foeS).sub(camera.position).normalize().dot(look) > 0.35) { chase = true; flyRange = Math.max(flyRange, d1 * 1.4 + 8); } } }
        power = Math.min(1.0, 0.22 + 0.5 * tension);
        shake = Math.max(shake, 0.2 + 0.3 * k);
        heard?.('zoltraak', { what: 'fire' });
        return 'released';
      }
      return null;
    },
    get charging() { return charging; },
    /** Taken at a distance (Uro's domain): whether, and how far from the eye it was taken. */
    /** Held: the strand's way across, in the world (fixed as it was taken), or null. */
    get across() { return grabbing ? ribbon(hand) : null; },
    get far() { return grabbing && farMode; }, get farDist() { return farDist; },
    /** Whether it has been sent off, and floats yet. */
    get flying() { return flying; },
    /** What it holds now (for checks): shots, Hollow Purples, the one it caught. */
    get holding() { return { shots: held.length, purples: heldPurples.length, rival: rivalHeld || rivalRide }; },
    /** The quake (after Thin Ice Breaker): where it was struck, how long ago (s, -1 for none), how hard (0 to 1). */
    get quakeAt() { return quakeAt; }, get quakeT() { return quakeT; }, get quakeK() { return quakeK; },
    /** Its rings of air going out over the land: how far out, how strong. */
    get quakeR() { return quakeT < 0 ? 0 : (quakeT % 0.95) * QUAKE_RING; }, get quakeP() { return quakeT < 0 ? 0 : (1 - (quakeT % 0.95) / 0.95) * 0.7 * Math.exp(-quakeT * 0.5); },
    /** The world tilted as it is struck, and rocking back, less and less (radians, about the look). */
    get tilt() { if (quakeT < 0) return 0; const t = quakeT; return (0.05 + 0.08 * quakeK) * Math.sin(t * 3.1 + 0.4) * Math.exp(-t * 1.1) * Math.min(1, t * 12); },
    /** What the strand last struck (for checks): 'rival', 'built', 'tree', 'stone', 'ground', or ''. */
    get struckBy() { return struckBy; },
    /** Space broken as glass all along a line, from a to b: its shards thrown out from it, so hard, so many. */
    glassLine(a, b, speed, n) { const L = a.distanceTo(b), steps = Math.max(2, Math.round(L / 0.8)); for (let k = 0; k <= steps; k++) fallAsGlass(V().copy(a).lerp(b, k / steps), 0.7, null, speed, Math.max(2, Math.round(n / (steps + 1)))); },
    /** Its way while sent off: sixty-four points along it, from where it left the hand to its tip. */
    get flightPath() { return FPATH; },
    /** Where its tip is: the hand, or where it floats. */
    get tipAt() { return flying || (grabbing && handSeen) ? hand : P; },
    /** How far it is gathered or drawn, 0 to 1: for the view opening and focusing as the Cleave's does. */
    get k() { return charging ? Math.min(1, cT / ICE_GATHER) : grabbing ? Math.min(1, tension / BREAK) : 0; },
    get fov() { const k = api.k; return 14 * k * k - 11 * punch * punch; },
    get focus() { const k = api.k; return k > 0 ? 0.62 + 0.38 * k : 0; },
    /**
     * Each frame it is in hand: the other button, and where the look falls. Held, Thin Ice Breaker is gathered; let
     * go, it is struck. Says 'released' as it is struck, else nothing.
     */
    charge(down, at, realDt) {
      if (down && !charging && !grabbing && !flying) { charging = true; cT = 0; P.copy(at); setPane(); paneFollow = true; crackGrow = 0; crackWant = 0; heard?.('zoltraak', { what: 'gather' }); }
      if (!charging) return null;
      cT += realDt;
      const k = Math.min(1, cT / ICE_GATHER);
      P.lerp(at, Math.min(1, realDt * 8));
      // the space there warping, then cracking, more and more; the view shaking
      proj.copy(P).project(camera); to.set(proj.x * 0.5 + 0.5, proj.y * 0.5 + 0.5); thin = 1;
      drag.set(Math.cos(clock * 3), Math.sin(clock * 3)).multiplyScalar(0.05 * k);
      power = 0.7 * k * k;
      crackAt.copy(P); crackR = PANE_ICE * (0.8 + 0.6 * k); crackLife = 0.5; crackAmt = Math.max(crackAmt, Math.min(1, k * 3)); crackWant = Math.max(crackWant, Math.max(0, (k - 0.05) / 0.95) ** 1.2 * 0.9);
      { const nn = 14 * k * k * realDt; for (let q = Math.floor(nn) + (Math.random() < nn % 1 ? 1 : 0); q > 0; q--) shed(1, crackR * crackGrow * 0.7); }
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
      if (!charging && crackGrow <= 0) setPane(); paneFollow = true;
      crackAt.copy(at); crackAmt = 1; crackR = PANE_ICE * (1.1 + 1.2 * k); crackLife = 2; crackWant = 1.3;
      fallAsGlass(at, ICE_R * s * 0.85, null, 8 + 8 * k, Math.round(160 + 360 * k), true);
      shed(Math.round(160 + 260 * k), crackR * 0.7);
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
      // and the quake: the sky itself cracked across, the world tilted, aftershock after aftershock going out from it
      quakeT = 0; quakeK = k; quakeN = 0; quakeAt.copy(at); quakeS = s;
      layCracks(at, k); airLife = QUAKE;
      heard?.('blocked'); heard?.('golem', { what: 'slam', x: at.x, z: at.z });
      return true;
    },
    cancel() { if (grabbing) { grabbing = false; power = 0; flingWhat(handSeen ? hand : camera.position, 0); } if (charging) { charging = false; power = 0; } },
    clear() { sent.length = 0; chase = false; quakeT = -1; airT = -1; crackGrow = 0; crackWant = 0; cracks3.visible = false; if (rivalRide) hooks.rival?.hold?.(null); rivalRide = false; flying = false; grabbing = false; charging = false; power = 0; crackAmt = 0; tension = 0; for (const h of held) if (h.kind === 'thing') h.o.loose(null, 0); held.length = 0; for (const h of heldPurples) h.pu.keep(null); heldPurples.length = 0; if (rivalHeld) hooks.rival?.hold?.(null); rivalHeld = false; },
    update(realDt) {
      clock += realDt;
      homeSent(realDt);
      showHeld(grabbing, realDt);
      { const k = charging ? Math.min(1, cT / ICE_GATHER) : Math.min(1, tension / BREAK), count = held.length + heldPurples.length + (rivalHeld ? 1 : 0);
        ui(grabbing || charging, k, grabbing ? count : 0, charging ? (k > 0.98 ? 'release to strike' : 'gathering') : k > 0.86 ? 'about to break' : count ? 'release to throw it back' : k < 0.12 ? 'turn away to pull' : 'release to throw'); }
      if (quakeT >= 0) {
        quakeT += realDt;
        while (quakeN < AFTER.length && quakeT >= AFTER[quakeN]) { aftershock(AFTER_R[quakeN] * (0.55 + 0.45 * quakeK) * Math.min(1.4, quakeS / 1.4), (1 - quakeN / AFTER.length) * (0.5 + 0.5 * quakeK)); quakeN++; }
        // (the ground trembling under it all the while, less and less)
        shake = Math.max(shake, (0.35 + 0.55 * quakeK) * Math.exp(-quakeT * 0.7));
        if (quakeT > QUAKE) quakeT = -1;
      }
      // the cracks in the air: running out from it at sixty metres a second, standing, then going out
      if (airT >= 0) { airT += realDt; if (airT > airLife) airT = -1; }
      cracks3.visible = airT >= 0;
      if (cracks3.visible) { crackMat.uniforms.uRun.value = Math.min(DEEP + 5, airT * 60); crackMat.uniforms.uOn.value = Math.min(1, airT * 30) * (1 - Math.max(0, (airT - (airLife - 1.2)) / 1.2)); }
      shake = Math.max(0, shake - realDt * 2.5);
      glassStep(realDt);
      punch = Math.max(0, punch - realDt * 2.8);
      // (while it flies, where it was taken is as it was while it was held: cracked, the cracks running on, pieces coming loose)
      if (flying && !flyDone) { flyTn = Math.min(BREAK * 0.98, flyTn + realDt * 0.5); baseAt(flyTn, realDt); shake = Math.max(shake, 0.05 + 0.45 * (flyTn / BREAK) ** 2); }
      else if (crackAmt > 0 && !charging && !grabbing) crackAmt = Math.max(0, crackAmt - realDt / crackLife);
      // (the cracks run out across the pane as far as they are let, quickly at first; gone, they are laid again from nothing)
      if (paneFollow && crackAmt > 0) setPane(false);
      if (crackAmt <= 0) { crackGrow = 0; crackWant = 0; } else crackGrow += (crackWant - crackGrow) * Math.min(1, realDt * (crackWant > 1 ? 2.2 : 3.2));
      if (flying) {
        flyT += realDt;
        if (!flyDone && flyT < FLY_OUT) {
          // out: slowing, rising and falling a little, swaying, as cloth on the air
          // (turned toward where it goes, ever harder the longer it flies: it cannot miss)
          if (chase && homing) { const rv1 = hooks.rival; if (rv1?.present && !rivalRide) { flyGoal.set(rv1.feet.x, rv1.feet.y + 1.1, rv1.feet.z); flySpeed = Math.min(62, flySpeed + 30 * realDt); } else chase = false; }
          wantF.copy(flyGoal).sub(tipF); const far = wantF.length(); wantF.normalize(); const gnd0 = world.ground(tipF.x, tipF.z);
          // (once it has come to where it was sent and found nothing there, it goes straight on: level, if it was going down)
          if (homing && far < 3) { homing = false; if (false && cruise && tipV.y < 0) { tipV.y = 0; if (tipV.lengthSq() < 1e-4) tipV.copy(flyWay).setY(0); tipV.normalize().multiplyScalar(flySpeed); } }
          const v = tmp.copy(tipV).normalize(), ang = homing ? Math.acos(Math.max(-1, Math.min(1, v.dot(wantF)))) : 0, most = far < 9 || flyT > 1.6 ? Math.PI : (2.5 + 12 * flyT) * realDt;
          if (ang > 1e-4) { axisF.crossVectors(v, wantF); if (axisF.lengthSq() < 1e-10) axisF.set(0, 1, 0); v.applyAxisAngle(axisF.normalize(), Math.min(ang, most)); }
          tipV.copy(v).multiplyScalar(flySpeed);
          // (gone on past where it was sent: it keeps two metres and more over the land, rising with it where it rises
          // gently; a steep rise, a tree, a wall, it strikes)
          if (false && !homing && cruise) { const ahead = world.ground(tipF.x + tipV.x * 0.15, tipF.z + tipV.z * 0.15), want = Math.max(gnd0, ahead) + 2.2; tipV.y = tipF.y < want ? Math.min(flySpeed * 0.45, (want - tipF.y) * 6) : Math.max(-flySpeed * 0.2, (want + 1 - tipF.y) * 2); }
          prevF.copy(tipF);
          tipF.addScaledVector(tipV, realDt); flyGone += flySpeed * realDt;
          // (leaving the hand it may dip: it is kept off the ground a moment, and not after)
          if (flyT < 0.3 && tipF.y < gnd0 + 0.6) { tipF.y = gnd0 + 0.6; if (tipV.y < 0) tipV.y = 0; }
          if (!flyTrail.length || flyTrail[flyTrail.length - 1].distanceTo(tipF) > 1.2) { flyTrail.push(tipF.clone()); if (flyTrail.length > 60) flyTrail.splice(0, 2, flyTrail[0].clone().lerp(flyTrail[1], 0.5)); }
          const gnd = world.ground(tipF.x, tipF.z);
          // what it strikes, first: the rival; what is built; a tree; the ground
          let hitAt = null;
          const rv0 = hooks.rival;
          if (!rivalHeld && !rivalRide && rv0?.present) { tmp2.set(rv0.feet.x, rv0.feet.y + 1.1, rv0.feet.z); if (tmp2.distanceTo(tipF) < 2.4) { hitAt = tmp2.clone(); struckBy = 'rival'; if (!flyHit) { flyHit = true; rv0.knock(V().copy(tipV).setY(0).normalize().multiplyScalar(14 + 16 * flyK).setY(5 + 4 * flyK)); rv0.warded?.(Math.round(10 + 18 * flyK), null, 0); } } }
          if (!hitAt && flyT > 0.15) {
            stepD.subVectors(tipF, prevF); const L = stepD.length();
            if (L > 1e-4) { const t0 = ruin?.ray?.(prevF, stepD.clone().divideScalar(L), L + 0.6); if (t0 !== null && t0 !== undefined) { hitAt = prevF.clone().addScaledVector(stepD, t0 / L); struckBy = 'built'; } }
          }
          const rf = hooks.rival?.present ? hooks.rival.feet : null;
          if (!hitAt && flyT > 0.15) for (const c of world.colliders ?? []) { if (c.tree?.down || (rf && Math.hypot(c.x - rf.x, c.z - rf.z) < 2)) continue; if (Math.hypot(tipF.x - c.x, tipF.z - c.z) < c.r + 0.7 && tipF.y - gnd < 10) { hitAt = tipF.clone(); struckBy = c.tree ? 'tree' : 'stone'; break; } }
          // (the ground: struck going steeply down into it, or a rise too steep to go over; met grazing, it is gone over)
          // (the ground, as anything else: where it goes into it, it strikes it)
          if (!hitAt && flyT > 0.3 && tipF.y < gnd + 0.15) { hitAt = tipF.clone().setY(gnd + 0.3); struckBy = 'ground'; }
          // (gone as far as it was sent: spent, it lets go of what it carries, thrown on)
          if (!hitAt && flyGone > flyRange) { flyDone = true; flyWay.copy(tipV).normalize(); }
          if ((hitAt || flyDone) && rivalRide) { rivalRide = false; const r = hooks.rival; if (r?.present) { r.hold?.(null); r.knock(V().copy(tipV).setY(0).normalize().multiplyScalar(22 + 26 * flyK).setY(6 + 6 * flyK)); r.warded?.(Math.round(16 + 26 * flyK), null, 0); flyHit = true; } }
          if (hitAt || (flyDone && !airLaid)) { airLaid = true; layCracks(null, 0.4 + 0.6 * flyK, [flyFrom, ...flyTrail, hitAt ?? tipF], 10 + 8 * flyK); airLife = 2.4; }
          if (hitAt) {
            flyDone = true; flyWay.copy(tipV).normalize(); tipF.copy(hitAt);
            const e = tipF.clone(), kk = flyK;
            burst(e, 2.2 + 2.5 * kk, 1.4 + 1.6 * kk, true);
            throwFrom(e, 3 + 3 * kk, 14 + 12 * kk, 5 + 4 * kk, Math.round(8 + 14 * kk), flyWay);
            shards(e, Math.round(40 + 60 * kk), 9 + 8 * kk);
            fallAsGlass(e, 1.2 + 1.8 * kk, flyWay, 7 + 6 * kk, Math.round(50 + 90 * kk));
            setPane(); paneFollow = false; crackGrow = 0.2; crackAt.copy(e); crackR = 8 + 8 * kk; crackAmt = 1; crackLife = 1.2; crackWant = 1.1;
            impact?.hit(e, 0.12 + 0.1 * kk, 0.45);
            shake = Math.max(shake, 1.2 + 0.8 * kk); punch = 1;
            heard?.('golem', { what: 'slam', x: e.x, z: e.z }); heard?.('purple', { what: 'cut', p: e });
          }
          catchWhat(tipF); if (rivalHeld) { rivalHeld = false; rivalRide = true; } holdWhat(tipF, realDt);
          if (rivalRide && hooks.rival?.present) hooks.rival.hold?.(tmp2.copy(tipF).addScaledVector(tmp.copy(tipV).normalize(), 0.6), 2.5, tmp.clone());
        } else {
          if (rivalRide) { rivalRide = false; const r = hooks.rival; if (r?.present) { r.hold?.(null); r.knock(V().copy(flyWay).setY(0).normalize().multiplyScalar(20).setY(6)); } }
          if (held.length || rivalHeld || heldPurples.length) flingWhat(tipF, Math.max(0.5, flyK), true, flyWay, true, true);
          // (spent: it drifts on a little, and fades)
          tipV.multiplyScalar(Math.exp(-realDt * 4)); tipF.addScaledVector(tipV, realDt);
        }
        if (flyDone || flyT >= FLY_OUT) { const g = world.ground(tipF.x, tipF.z) + 0.4; if (tipF.y < g) { tipF.y = g; if (tipV.y < 0) tipV.y = 0; } }
        { const back = flyT < FLY_OUT && tipV.lengthSq() > 0.01 ? tmp.copy(tipV).negate().normalize() : tmp.copy(P).sub(tipF).normalize(); tailF.copy(tipF).addScaledVector(back, Math.min(5, tipF.distanceTo(P))); }
        proj.copy(tipF).project(camera); to.set(proj.x * 0.5 + 0.5, proj.y * 0.5 + 0.5); hand.copy(tipF); handSeen = true;
        drag.set(proj.x, proj.y); tmp2.copy(P).project(camera); drag.sub(tmp.set(tmp2.x, tmp2.y, 0)); drag.x *= camera.aspect; if (drag.lengthSq() > 1e-8) drag.normalize().multiplyScalar(0.11);
        if (flyDone && !flyFadeT) flyFadeT = flyT;
        const fade = !flyDone && flyT < FLY_OUT ? 1 : Math.max(0, 1 - (flyT - (flyFadeT || FLY_OUT)) / FLY_FADE);
        layFlight();
        power = Math.min(1.45, 1.05 + 0.4 * flyK) * fade;
        // whoever it passes is struck, once
        const rv = hooks.rival;
        if (false && !flyHit && !rivalHeld && rv?.present) { tmp.set(rv.feet.x, rv.feet.y + 1.1, rv.feet.z); const o = onStrand(tmp, tipF); if (o.d < 1.2 + 1.5 * (1 - o.u)) { flyHit = true; rv.knock(tmp2.copy(tipV.lengthSq() > 0.01 ? tipV : tmp.sub(P)).setY(0).normalize().multiplyScalar(10 + 14 * flyK).setY(4 + 4 * flyK)); rv.warded?.(Math.round(8 + 16 * flyK), null, 0); impact?.hit(tmp.clone(), 0.04 + 0.05 * flyK); } }
        // spent: gone
        if (fade <= 0) { flying = false; power = 0; flyFadeT = 0; }
      }
    },
  };
  return api;
}
