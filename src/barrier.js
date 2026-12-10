// Defensive magic: a ward drawn in the air, cell by cell.
//
// Held, the world slows almost to a stop, the look is held where it was (they can still move: what is being drawn
// goes with them), and the look moves a brush over it (as the Cleave's does): wherever it goes, hexagons of pale blue light are laid, a few metres out, on a shell round where they
// stood when they began, each one facing them, fitting to its neighbours as the cells of a comb do. Let go, the ward
// is set: it flashes, and stands where it was drawn (it does not follow them) for LAST seconds, or until it is broken.
//
// Each cell stops what comes at them through it (the rival's: rival.js asks `between`): a bolt bursts on it, a gust
// breaks on it, a blow is turned. Each takes so much (HP) and cracks as it is struck, and at the last shatters into
// shards of light. Hollow Purple is another matter: what it passes through is not there afterwards, cells included
// (`ball`). To stop that, it must be cut.
import * as THREE from 'three';

const OUT = 4.2, CELL = 0.31, LAST = 2.5, HP = 5, POOL = 320, MOST = 140;
const TALL = 1.48;
const ORB_R = 1.75, ORB_LAST = 10, ORB_WAIT = 16;
const SLOW = 0.12;
const Q_OUT = 2.05, Q_WIDE = 2.15, Q_HIGH = 1.62, Q_LAST = 5, Q_WAIT = 0, Q_HEAL = 0.9;
const Q_AX = Q_WIDE / Q_OUT, Q_AY = Q_HIGH / Q_OUT, Q_CAP_AX = Math.max(Q_AX, 1.22), Q_CAP_AY = Math.max(Q_AY, 1.05), HIT_SLOT = POOL;

function makeOrbGeo() {
  const base = new THREE.IcosahedronGeometry(1, 2);
  const pos = base.getAttribute('position');
  const idx = base.index;
  const tris = idx ? idx.count / 3 : pos.count / 3;
  const SUB = 4;
  const perTri = SUB * SUB * 3;
  const positions = new Float32Array(tris * perTri * 3);
  const barys = new Float32Array(tris * perTri * 3);
  const seeds = new Float32Array(tris * perTri * 3);
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
  const b0 = new THREE.Vector3(), b1 = new THREE.Vector3(), b2 = new THREE.Vector3();
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
  const hash3 = (v) => {
    const qx = Math.round(v.x * 1e4), qy = Math.round(v.y * 1e4), qz = Math.round(v.z * 1e4);
    const s = Math.sin(qx * 0.0129898 + qy * 0.078233 + qz * 0.037719) * 43758.5453;
    return s - Math.floor(s);
  };
  let o = 0;
  const pushV = (p, b, sA, sB, sC) => {
    positions[o] = p.x; positions[o + 1] = p.y; positions[o + 2] = p.z;
    barys[o] = b.x; barys[o + 1] = b.y; barys[o + 2] = b.z;
    seeds[o] = sA; seeds[o + 1] = sB; seeds[o + 2] = sC;
    o += 3;
  };
  const pushTri = (a, b, c, sA, sB, sC) => {
    p0.copy(vA).multiplyScalar(a.x).addScaledVector(vB, a.y).addScaledVector(vC, a.z).normalize();
    p1.copy(vA).multiplyScalar(b.x).addScaledVector(vB, b.y).addScaledVector(vC, b.z).normalize();
    p2.copy(vA).multiplyScalar(c.x).addScaledVector(vB, c.y).addScaledVector(vC, c.z).normalize();
    pushV(p0, a, sA, sB, sC);
    pushV(p1, b, sA, sB, sC);
    pushV(p2, c, sA, sB, sC);
  };
  for (let t = 0; t < tris; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    vA.fromBufferAttribute(pos, i0).normalize();
    vB.fromBufferAttribute(pos, i1).normalize();
    vC.fromBufferAttribute(pos, i2).normalize();
    const sA = hash3(vA), sB = hash3(vB), sC = hash3(vC);
    for (let row = 0; row < SUB; row++) {
      const cols = SUB - row;
      for (let col = 0; col < cols; col++) {
        const u0 = row / SUB, v0 = col / SUB, w0 = 1 - u0 - v0;
        const u1 = (row + 1) / SUB, v1 = col / SUB, w1 = 1 - u1 - v1;
        const u2 = row / SUB, v2 = (col + 1) / SUB, w2 = 1 - u2 - v2;
        b0.set(u0, v0, w0); b1.set(u1, v1, w1); b2.set(u2, v2, w2);
        pushTri(b0, b1, b2, sA, sB, sC);
        if (col + 1 < cols) {
          const u3 = (row + 1) / SUB, v3 = (col + 1) / SUB, w3 = 1 - u3 - v3;
          b0.set(u1, v1, w1); b1.set(u3, v3, w3); b2.set(u2, v2, w2);
          pushTri(b0, b1, b2, sA, sB, sC);
        }
      }
    }
  }
  base.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aBary', new THREE.BufferAttribute(barys, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
  return geo;
}

export function createBarrier({ scene, camera, fx, heard, tint = [1, 1, 1], brushDot = true, quick = false }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = fx.rnd;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const aC = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), aR = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), aU = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), aS = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 4), 4);
  const aO = new THREE.InstancedBufferAttribute(new Float32Array(POOL), 1);
  for (const a of [aC, aR, aU, aS, aO]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aC', aC); g.setAttribute('aR', aR); g.setAttribute('aU', aU); g.setAttribute('aS', aS); g.setAttribute('aO', aO);
  g.instanceCount = POOL;
  const blend = {
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendEquationAlpha: THREE.AddEquation,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, ...blend,
    uniforms: { uNow: { value: 0 }, uTint: { value: new THREE.Vector3(...tint) } },
    vertexShader: `
      attribute vec3 aC; attribute vec3 aR; attribute vec3 aU; attribute vec4 aS; attribute float aO; uniform float uNow;
      varying vec2 vP; varying vec4 vS; varying float vAge; varying float vNear;
      void main() {
        vS = aS; vAge = uNow - aS.x; vP = position.xy;
        if (aS.x < -50.0 || aS.w >= 1.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
        float grow = smoothstep(0.0, 0.12, vAge) * (1.0 - aS.w);
        vec3 p = aC + (aR * position.x * (aO > 0.05 ? aO : 1.0) + aU * position.y * ${TALL.toFixed(2)}) * ${CELL.toFixed(3)} * 0.985 * mix(0.6, 1.0, grow);
        vNear = mix(0.24, 1.0, smoothstep(1.0, 2.5, distance(cameraPosition, p)));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vP; varying vec4 vS; varying float vAge; varying float vNear; uniform float uNow; uniform vec3 uTint;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        if (vS.x < -50.0) discard;
        vec2 q = abs(vP);
        float m = max(q.x, q.x * 0.5 + q.y * 0.866) / 0.866;
        if (m > 1.0) discard;
        float on = smoothstep(0.0, 0.12, vAge) * (1.0 - vS.w);
        float edge = smoothstep(0.78, 0.97, m), inner = smoothstep(0.55, 0.62, m) * (1.0 - smoothstep(0.62, 0.7, m));
        float hit = exp(-(uNow - vS.z) * 7.0);
        float crack = 0.0;
        if (vS.y < 0.99) { vec2 c = vP * 5.0; float a = atan(vP.y, vP.x), l = length(vP); crack = step(0.93 - 0.25 * (1.0 - vS.y), hash(vec2(floor(a * 3.0 + hash(floor(c)) * 2.0), floor(l * 4.0)))) * step(0.1, l); }
        vec3 col = vec3(0.06, 0.32, 0.58) * (0.18 + 0.08 * sin(uNow * 3.0 + vS.x * 7.0)) + vec3(0.50, 1.65, 2.25) * edge + vec3(0.28, 0.95, 1.35) * inner * 0.7;
        col += vec3(2.2, 2.6, 3.0) * hit * (0.45 + edge) + vec3(1.1, 1.6, 2.1) * crack;
        col *= 1.0 + 1.8 * exp(-vAge * 3.2) * step(0.0, vAge);
        float alpha = clamp((0.20 + 0.64 * edge + 0.24 * inner + 0.52 * hit + 0.36 * crack) * on * vNear, 0.0, 0.94);
        gl_FragColor = vec4(col * uTint, alpha);
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 11;
  scene.add(mesh);

  const orbHits = [new THREE.Vector4(0, 1, 0, -99), new THREE.Vector4(0, 1, 0, -99), new THREE.Vector4(0, 1, 0, -99), new THREE.Vector4(0, 1, 0, -99)];
  const orbMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, ...blend,
    uniforms: {
      uNow: { value: 0 },
      uTint: { value: new THREE.Vector3(...tint) },
      uOrbAt: { value: new THREE.Vector3() },
      uOrbR: { value: ORB_R },
      uBorn: { value: -99 },
      uEnd: { value: -99 },
      uFade: { value: 0 },
      uBreak: { value: 0 },
      uHits: { value: orbHits },
    },
    vertexShader: `
      attribute vec3 aBary; attribute vec3 aSeed;
      uniform vec3 uOrbAt; uniform float uOrbR; uniform float uBreak; uniform float uFade;
      varying vec3 vLocal; varying vec3 vWorld; varying vec3 vBary; varying vec3 vSeed;
      void main() {
        vLocal = normalize(position);
        vBary = aBary;
        vSeed = aSeed;
        float expand = 1.0 + uBreak * uFade * 0.24;
        vec3 worldP = uOrbAt + vLocal * (uOrbR * expand);
        vWorld = worldP;
        gl_Position = projectionMatrix * viewMatrix * vec4(worldP, 1.0);
      }`,
    fragmentShader: `
      uniform float uNow; uniform vec3 uTint; uniform vec3 uOrbAt; uniform float uOrbR;
      uniform float uBorn; uniform float uEnd; uniform float uFade; uniform float uBreak; uniform vec4 uHits[4];
      varying vec3 vLocal; varying vec3 vWorld; varying vec3 vBary; varying vec3 vSeed;
      float hitWave(vec3 N, vec4 h, float now) {
        float dt = now - h.w;
        if (dt < 0.0 || dt >= 0.8) return 0.0;
        float ang = acos(clamp(dot(N, normalize(h.xyz)), -0.9999, 0.9999));
        float d = ang - dt * 4.4;
        float ring = exp(-(d * d) * 27.0) * exp(-dt * 2.6);
        float flash = exp(-ang * 3.8) * exp(-dt * 5.5);
        return ring * 0.9 + flash * 1.4;
      }
      void main() {
        vec3 b = vBary;
        float hi = max(b.x, max(b.y, b.z));
        float lo = min(b.x, min(b.y, b.z));
        float mid = b.x + b.y + b.z - hi - lo;
        float hexM = clamp(1.0 - (hi - mid), 0.0, 1.0);
        float cellSeed = (b.x >= b.y && b.x >= b.z) ? vSeed.x : (b.y >= b.z ? vSeed.y : vSeed.z);
        float age = uNow - uBorn;
        float sweep = (vLocal.y * 0.5 + 0.5) * 0.30 + cellSeed * 0.14;
        float born = smoothstep(sweep, sweep + 0.12, age);
        if (born <= 0.001) discard;
        float birthCrest = exp(-abs(age - sweep) * 18.0) * smoothstep(0.95, 0.0, age);
        float dissolve = 1.0 - smoothstep(cellSeed * 0.45, cellSeed * 0.45 + 0.55, uFade);
        if (dissolve <= 0.001) discard;
        float edge = smoothstep(0.84, 0.96, hexM);
        float inner = smoothstep(0.55, 0.62, hexM) * (1.0 - smoothstep(0.62, 0.7, hexM));
        float wave = 0.5 + 0.5 * sin(vLocal.y * 9.0 - uNow * 2.4 + cellSeed * 6.283);
        float band = exp(-abs(vLocal.y) * 10.0) * 0.30;
        vec3 N = normalize(vLocal);
        float camDist = distance(cameraPosition, vWorld);
        float nearCam = smoothstep(0.55, 1.45, camDist);
        vec3 Vdir = normalize(cameraPosition - vWorld);
        float ndv = clamp(abs(dot(N, Vdir)), 0.0, 1.0);
        float fres = pow(max(0.0, 1.0 - ndv), 2.1);
        float camD = distance(cameraPosition, uOrbAt);
        float inside = 1.0 - smoothstep(uOrbR * 0.85, uOrbR * 1.35, camD);
        float viewMod = mix(1.0, mix(0.24, 0.88, fres), inside) * nearCam;
        float ripple = hitWave(N, uHits[0], uNow) + hitWave(N, uHits[1], uNow) + hitWave(N, uHits[2], uNow) + hitWave(N, uHits[3], uNow);
        float rem = uEnd - uNow;
        float warn = (1.0 - smoothstep(0.0, 1.8, rem)) * step(0.0, rem) * (1.0 - step(0.001, uFade));
        float pulse = 0.5 + 0.5 * sin(uNow * 14.0);
        float warnMix = warn * (0.45 + 0.55 * pulse);
        vec3 glass = vec3(0.05, 0.28, 0.56);
        vec3 warnCol = vec3(1.90, 1.42, 0.36);
        vec3 cyan = mix(vec3(0.30, 1.28, 1.90), warnCol, warnMix * 0.72);
        vec3 rimCol = mix(vec3(0.52, 1.68, 2.25), warnCol * 1.15, warnMix);
        vec3 col = glass * (0.50 + 0.35 * wave) + cyan * (edge * 0.85 + inner * 0.28 + band * 0.35) + rimCol * (fres * 1.20 + birthCrest * 1.6);
        col += vec3(2.2, 2.6, 3.0) * (ripple * 1.35 * (0.5 + edge) + uBreak * uFade * 1.4);
        float baseAlpha = mix(0.12, 0.03, inside) + 0.48 * fres + 0.44 * edge + 0.11 * inner + 0.10 * band + 0.45 * birthCrest + 0.65 * ripple;
        float alpha = clamp(baseAlpha * viewMod * born * dissolve * (1.0 - 0.14 * warn * pulse), 0.0, 0.92);
        gl_FragColor = vec4(col * uTint, alpha);
      }`,
  });
  const orbMesh = new THREE.Mesh(makeOrbGeo(), orbMat);
  orbMesh.frustumCulled = false; orbMesh.renderOrder = 11; orbMesh.visible = false;
  scene.add(orbMesh);

  let dot = { visible: false, position: V() };
  if (brushDot && !quick) {
    const dotMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, ...blend,
      uniforms: { uTint: { value: new THREE.Vector3(...tint) } },
      vertexShader: `varying vec2 vP; void main() { vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vP; uniform vec3 uTint; void main() { float r = length(vP); if (r > 1.0) discard; float a = smoothstep(1.0, 0.1, r); gl_FragColor = vec4(vec3(1.5, 2.6, 3.2) * uTint, a * 0.9); }`,
    });
    dot = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), dotMat);
    dot.visible = false; dot.renderOrder = 12; scene.add(dot);
  }

  const cells = Array.from({ length: POOL }, () => ({ live: false, c: V(), off: V(), n: V(), r: V(), u: V(), hp: HP, born: 0, until: 0, gone: 0, struck: -99, heal: 0, wScale: 1 }));
  let next = 0, clock = 0, phase = 'idle', t = 0, laid = 0, aimT = 0, orbWait = 0;
  let orbBorn = -99, orbEnd = -99, orbFade = 0, orbBroken = false, orbHitIdx = 0, lastHitCue = -99;
  let qSetEnd = -99, qReform = 0;
  const orbAt = V(), qSetE = V(), qSetQ = new THREE.Quaternion(), lastHitPos = V(), lastHitNorm = V(0, 1, 0);
  const brush = { x: 0, y: 0 }, E0 = V(), Q0 = new THREE.Quaternion(), R0 = V(), U0 = V(), F0 = V();
  const qR = V(), qU = V(), qF = V(), capV = V();
  const taken = new Set(), tmp = V(), tmp2 = V(), dir = V(), hP = V(), hN = V(), rVec = V();

  function write(i) {
    const c = cells[i];
    aC.array.set([c.c.x, c.c.y, c.c.z], i * 3); aR.array.set([c.r.x, c.r.y, c.r.z], i * 3); aU.array.set([c.u.x, c.u.y, c.u.z], i * 3);
    aS.array.set(c.live || c.gone > 0 ? [c.born, c.hp / HP, c.struck, c.gone] : [-99, 0, -99, 1], i * 4); aO.array[i] = c.wScale ?? 1; aO.needsUpdate = true;
    aC.needsUpdate = aR.needsUpdate = aU.needsUpdate = aS.needsUpdate = true;
  }
  const way = (x, y, out) => out.set(Math.sin(x) * Math.cos(y), Math.sin(y), -Math.cos(x) * Math.cos(y)).applyQuaternion(Q0);
  function lay(q, r) {
    const key = q + ',' + r;
    if (taken.has(key) || laid >= MOST) return;
    taken.add(key); laid++;
    const X = CELL * Math.sqrt(3) * (q + r / 2), Y = CELL * 1.5 * r * TALL;
    way(X / OUT, Y / OUT, dir);
    const i = next++ % POOL, c = cells[i];
    c.live = true; c.gone = 0; c.hp = HP; c.born = clock; c.until = Infinity; c.struck = -99; c.orb = false; c.quick = false; c.heal = 0; c.wScale = 1;
    c.off.copy(dir).multiplyScalar(OUT); c.c.copy(E0).add(c.off); c.n.copy(dir).negate();
    c.r.crossVectors(dir, U0).normalize(); c.u.crossVectors(c.r, dir).normalize();
    write(i);
    if (laid % 2 === 0) heard?.('barrier', { what: 'lay' });
    for (let k = 0; k < 4; k++) fx.spawn({ kind: 3, x: c.c.x + rnd(0.2), y: c.c.y + rnd(0.2), z: c.c.z + rnd(0.2), vx: rnd(0.6), vy: rnd(0.6), vz: rnd(0.6), life: 0.4, size: [0.08, 0.03], colour: [0.6, 1, 1] });
  }
  function paint() {
    const X = brush.x * OUT, Y = (-brush.y * OUT) / TALL;
    const fq = ((Math.sqrt(3) / 3) * X - Y / 3) / CELL, fr = ((2 / 3) * Y) / CELL;
    const q0 = Math.round(fq), r0 = Math.round(fr);
    for (let dq = -1; dq <= 1; dq++) for (let dr = -1; dr <= 1; dr++) {
      const q = q0 + dq, r = r0 + dr, cx = CELL * Math.sqrt(3) * (q + r / 2), cy = CELL * 1.5 * r;
      if (Math.hypot(cx - X, cy - Y) < CELL * 1.25) lay(q, r);
    }
    way(brush.x, -brush.y, dir); dot.position.copy(E0).addScaledVector(dir, OUT - 0.05);
  }
  function follow(eye) {
    E0.copy(eye);
    for (let i = 0; i < POOL; i++) { const c = cells[i]; if (c.live && c.until === Infinity) { c.c.copy(E0).add(c.off); write(i); } }
  }
  function strike(i, much = 1) {
    const c = cells[i];
    c.struck = clock; c.hp -= much;
    if (clock - lastHitCue > 0.08 || c.hp <= 0) { lastHitCue = clock; heard?.('barrier', { what: c.hp <= 0 ? 'break' : 'hit' }); }
    if (c.hp <= 0) {
      const heldQuick = c.quick && c.until === Infinity;
      shatter(i);
      if (heldQuick) c.heal = Q_HEAL;
    } else write(i);
  }
  function shatter(i) {
    const c = cells[i];
    if (!c.live) return;
    c.live = false; c.gone = 0.001;
    for (let k = 0; k < 14; k++) { const a = Math.random() * 6.283; tmp.copy(c.r).multiplyScalar(Math.cos(a)).addScaledVector(c.u, Math.sin(a) * TALL); fx.spawn({ kind: 3, x: c.c.x + tmp.x * CELL * 0.6, y: c.c.y + tmp.y * CELL * 0.6, z: c.c.z + tmp.z * CELL * 0.6, vx: tmp.x * 3 - c.n.x * 2 + rnd(1), vy: tmp.y * 3 - c.n.y * 2 + rnd(1), vz: tmp.z * 3 - c.n.z * 2 + rnd(1), life: 0.5 + 0.4 * Math.random(), size: [0.14, 0.04], colour: [0.6, 1.4, 1.8], grav: -4, drag: 1 }); }
    write(i);
  }

  let upFor = 0, qWait = 0;
  function quickLay() {
    for (let i = 0; i < POOL; i++) if (cells[i].live && cells[i].quick) { cells[i].live = false; cells[i].gone = 0.001; cells[i].heal = 0; write(i); }
    for (let r = -6; r <= 6; r++) for (let q = -9; q <= 9; q++) {
      const X = CELL * Math.sqrt(3) * (q + r / 2), Y = CELL * 1.5 * r * TALL;
      if ((X / Q_WIDE) ** 2 + (Y / Q_HIGH) ** 2 > 1) continue;
      let i = next++ % POOL; for (let n = 0; n < POOL && cells[i].live; n++) i = next++ % POOL;
      const c = cells[i];
      c.live = true; c.gone = 0; c.hp = HP; c.born = clock + Math.hypot(X, Y) * 0.04; c.until = Infinity; c.struck = -99; c.orb = false; c.quick = true; c.heal = 0; c.hx = X; c.hy = Y; c.wScale = Math.cos(Math.min(1.05, Math.abs(Y) / Q_OUT));
    }
    quickTurn();
  }
  function quickTurn() {
    R0.set(1, 0, 0).applyQuaternion(Q0); U0.set(0, 1, 0).applyQuaternion(Q0);
    let n = 0;
    for (let i = 0; i < POOL; i++) {
      const c = cells[i];
      if (!c.quick || c.until !== Infinity) continue;
      if (!c.live && c.heal <= 0) continue;
      way(c.hx / Q_OUT, c.hy / Q_OUT, dir);
      c.off.copy(dir).multiplyScalar(Q_OUT); c.c.copy(E0).add(c.off); c.n.copy(dir).negate();
      c.r.crossVectors(dir, U0).normalize(); c.u.crossVectors(c.r, dir).normalize();
      if (c.live) { write(i); n++; }
    }
    return n;
  }
  function quickSet(broken) {
    phase = 'idle'; qWait = Q_WAIT;
    if (broken) {
      qSetEnd = 0; qReform = 0.45;
      for (let i = 0; i < POOL; i++) { const c = cells[i]; if (c.quick && c.until === Infinity) { c.heal = 0; if (c.live) shatter(i); } }
      return;
    }
    qSetE.copy(E0); qSetQ.copy(Q0); qSetEnd = clock + Q_LAST;
    for (let i = 0; i < POOL; i++) {
      const c = cells[i];
      if (c.quick && c.until === Infinity) {
        c.heal = 0;
        if (c.live) { c.until = clock + Q_LAST; write(i); }
      }
    }
  }

  function orb(centre) {
    orbAt.copy(centre); orbBorn = clock; orbEnd = clock + ORB_LAST; orbFade = 0; orbBroken = false; orbHitIdx = 0;
    for (const h of orbHits) h.set(0, 1, 0, -99);
    orbMat.uniforms.uOrbAt.value.copy(orbAt);
    orbMat.uniforms.uNow.value = clock;
    orbMat.uniforms.uBorn.value = orbBorn;
    orbMat.uniforms.uEnd.value = orbEnd;
    orbMat.uniforms.uFade.value = 0;
    orbMat.uniforms.uBreak.value = 0;
    orbMesh.visible = true;
    heard?.('barrier', { what: 'set' });
  }
  function orbHit(norm) {
    orbHits[orbHitIdx % 4].set(norm.x, norm.y, norm.z, clock);
    orbHitIdx++;
    if (clock - lastHitCue > 0.08) { lastHitCue = clock; heard?.('barrier', { what: 'hit' }); }
  }
  function shatterOrb() {
    if (clock >= orbEnd) return;
    orbEnd = 0; orbFade = 0.001; orbBroken = true;
    orbMat.uniforms.uEnd.value = clock;
    orbMat.uniforms.uBreak.value = 1;
    for (let k = 0; k < 28; k++) {
      const y = 1 - (2 * (k + 0.5)) / 28, s = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996;
      tmp.set(Math.cos(a) * s, y, Math.sin(a) * s);
      fx.spawn({ kind: 3, x: orbAt.x + tmp.x * ORB_R, y: orbAt.y + tmp.y * ORB_R, z: orbAt.z + tmp.z * ORB_R, vx: tmp.x * 5 + rnd(1.5), vy: tmp.y * 5 + 1.2 + rnd(1.5), vz: tmp.z * 5 + rnd(1.5), life: 0.55 + 0.35 * Math.random(), size: [0.16, 0.04], colour: [0.6, 1.4, 1.8], grav: -4, drag: 1 });
    }
    heard?.('barrier', { what: 'break' });
  }

  function raySphere(a, center, R, onHit) {
    const dd = dir.lengthSq();
    if (dd < 1e-10) return;
    tmp.copy(a).sub(center);
    const hb = tmp.dot(dir), C = tmp.lengthSq() - R * R, disc = hb * hb - dd * C;
    if (disc < 0) return;
    const sq = Math.sqrt(disc), t0 = (-hb - sq) / dd, t1 = (-hb + sq) / dd;
    if (t0 >= 0 && t0 <= 1) onHit(t0);
    if (t1 >= 0 && t1 <= 1 && Math.abs(t1 - t0) > 1e-6) onHit(t1);
  }
  function inCap(point, center, quat) {
    qR.set(1, 0, 0).applyQuaternion(quat); qU.set(0, 1, 0).applyQuaternion(quat); qF.set(0, 0, -1).applyQuaternion(quat);
    capV.copy(point).sub(center);
    const fz = capV.dot(qF);
    if (fz <= 0) return false;
    const vx = capV.dot(qR), vy = capV.dot(qU);
    const ax = Math.atan2(vx, Math.max(1e-4, fz)), ay = Math.atan2(vy, Math.hypot(vx, Math.max(1e-4, fz)));
    return (ax / Q_CAP_AX) ** 2 + (ay / Q_CAP_AY) ** 2 <= 1.08;
  }

  const api = {
    get phase() { return phase; },
    sphere(centre) { if (clock < orbEnd || orbWait > 0 || phase === 'draw') return false; orbWait = ORB_WAIT; orb(centre); return true; },
    sphereAt(centre) { if (clock < orbEnd || orbFade > 0) { orbAt.copy(centre); orbMat.uniforms.uOrbAt.value.copy(orbAt); } },
    get locked() { return phase === 'draw'; },
    get pace() { return phase === 'draw' ? 1 - (1 - SLOW) * Math.min(1, aimT / 0.15) : 1; },
    get charge() { return phase === 'draw' ? Math.min(1, laid / 40) : phase === 'up' ? 1 : 0; },
    get ready() { return phase === 'idle' && qReform <= 0; },
    get standing() { return cells.reduce((n, c) => n + (c.live ? 1 : 0), 0) + (clock < orbEnd ? 92 : 0); },
    get sphereLeft() { return Math.max(0, orbEnd - clock); },
    get sphereWait() { return orbWait; },
    tip(wait = orbWait) {
      const left = Math.max(0, orbEnd - clock);
      if (left > 0.05) return `Sphere ${Math.ceil(left)} s`;
      if (wait > 0.05) return `Sphere ready in ${Math.ceil(wait)} s`;
      return 'Sphere ready';
    },
    steer(dx, dy) {
      if (phase !== 'draw') return false;
      const half = (camera.fov * Math.PI) / 360, wide = Math.atan(Math.tan(half) * camera.aspect);
      brush.x = THREE.MathUtils.clamp(brush.x + dx, -wide * 0.95, wide * 0.95);
      brush.y = THREE.MathUtils.clamp(brush.y + dy, -half * 0.92, half * 0.92);
      return true;
    },
    brushTo(x, y) { brush.x = x; brush.y = y; },
    hold(down, dt, frame = null) {
      const eye = frame?.eye ?? camera.position;
      if (quick) {
        const quat = frame?.quat ?? camera.quaternion;
        if (down && phase === 'idle' && qReform <= 0) { phase = 'up'; upFor = 0; qSetEnd = 0; E0.copy(eye); Q0.copy(quat); quickLay(); heard?.('barrier', { what: 'set' }); }
        if (phase === 'up') {
          upFor += dt; E0.copy(eye); Q0.slerp(quat, 1 - Math.exp(-dt * 24));
          for (let i = 0; i < POOL; i++) {
            const c = cells[i];
            if (!c.live && c.quick && c.until === Infinity && c.heal > 0) {
              c.heal -= dt;
              if (c.heal <= 0) { c.heal = 0; c.live = true; c.gone = 0; c.hp = HP; c.born = clock; c.struck = -99; }
            }
          }
          quickTurn();
          if (!down) quickSet(false);
        }
        return;
      }
      if (down && phase === 'idle') {
        phase = 'draw'; t = 0; aimT = 0; laid = 0; taken.clear(); brush.x = brush.y = 0;
        E0.copy(eye); Q0.copy(frame?.quat ?? camera.quaternion);
        R0.set(1, 0, 0).applyQuaternion(Q0); U0.set(0, 1, 0).applyQuaternion(Q0); F0.set(0, 0, -1).applyQuaternion(Q0);
        heard?.('barrier', { what: 'begin' });
      }
      if (phase === 'draw') {
        aimT += dt; t += dt;
        follow(eye);
        paint();
        dot.visible = brushDot;
        if (!down) api.set();
      }
    },
    set() {
      if (phase !== 'draw') return;
      phase = 'idle'; dot.visible = false;
      for (let i = 0; i < POOL; i++) { const c = cells[i]; if (c.live && c.until === Infinity) { c.until = clock + LAST; c.born = clock; write(i); } }
      if (laid) heard?.('barrier', { what: 'set' });
    },
    cancel() { if (phase === 'draw') api.set(); else if (phase === 'up') quickSet(false); },
    clear() {
      phase = 'idle'; orbWait = 0; qWait = 0; qReform = 0; qSetEnd = -99; orbEnd = -99; orbBorn = -99; orbFade = 0; orbBroken = false;
      orbMesh.visible = false; dot.visible = false;
      for (let i = 0; i < POOL; i++) { cells[i].live = false; cells[i].gone = 0; cells[i].heal = 0; write(i); }
    },
    between(a, b, much = 0) {
      let best = -1, bestT = Infinity, hitKind = 0;
      dir.copy(b).sub(a);
      if (clock < orbEnd) {
        let found = false;
        raySphere(a, orbAt, ORB_R, (s) => {
          if (found) return;
          found = true;
          if (s < bestT) {
            best = HIT_SLOT; bestT = s; hitKind = 1;
            hP.copy(a).addScaledVector(dir, s);
            hN.copy(hP).sub(orbAt).normalize();
          }
        });
        if (!found && b.distanceToSquared(orbAt) <= (ORB_R + 0.22) ** 2 && 0.01 < bestT) {
          hN.copy(a).sub(orbAt);
          if (hN.lengthSq() < 1e-6) hN.copy(a).sub(b);
          if (hN.lengthSq() < 1e-6) hN.set(0, 1, 0); else hN.normalize();
          hP.copy(orbAt).addScaledVector(hN, ORB_R);
          best = HIT_SLOT; bestT = 0.01; hitKind = 1;
        }
      }
      if (phase === 'up' || clock < qSetEnd) {
        const qE = phase === 'up' ? E0 : qSetE, qQ = phase === 'up' ? Q0 : qSetQ;
        let found = false;
        raySphere(a, qE, Q_OUT, (s) => {
          if (found) return;
          tmp2.copy(a).addScaledVector(dir, s);
          if (inCap(tmp2, qE, qQ)) {
            found = true;
            if (s < bestT) {
              best = HIT_SLOT; bestT = s; hitKind = 2;
              hP.copy(tmp2); hN.copy(hP).sub(qE).normalize();
            }
          }
        });
        if (!found && b.distanceToSquared(qE) <= (Q_OUT * 0.95) ** 2 && a.distanceToSquared(qE) > 0.01 && inCap(a, qE, qQ) && 0.02 < bestT) {
          hN.copy(a).sub(qE).normalize();
          hP.copy(qE).addScaledVector(hN, Q_OUT);
          best = HIT_SLOT; bestT = 0.02; hitKind = 2;
        }
      }
      for (let i = 0; i < POOL; i++) {
        const c = cells[i];
        if (!c.live || c.quick || c.orb) continue;
        const den = dir.dot(c.n);
        if (Math.abs(den) < 1e-6) continue;
        const s = tmp.copy(c.c).sub(a).dot(c.n) / den;
        if (s < 0 || s > 1 || s >= bestT) continue;
        tmp2.copy(a).addScaledVector(dir, s).sub(c.c);
        const ex = tmp2.dot(c.r) / CELL, ey = tmp2.dot(c.u) / (CELL * TALL);
        if (ex * ex + ey * ey < 1.12) { best = i; bestT = s; hitKind = 3; }
      }
      if (best === HIT_SLOT) {
        lastHitPos.copy(hP); lastHitNorm.copy(hN);
        if (much > 0) {
          if (hitKind === 1) orbHit(hN);
          else if (hitKind === 2) {
            let closest = -1, bd = Infinity;
            for (let i = 0; i < POOL; i++) { const c = cells[i]; if (c.live && c.quick) { const d = c.c.distanceToSquared(hP); if (d < bd) { bd = d; closest = i; } } }
            if (closest >= 0) strike(closest, much);
            else if (clock - lastHitCue > 0.08) { lastHitCue = clock; heard?.('barrier', { what: 'hit' }); }
          }
        }
      } else if (best >= 0 && much > 0) strike(best, much);
      return best;
    },
    where(i, out) { return out.copy(i === HIT_SLOT ? lastHitPos : cells[i].c); },
    normal(i, out) { return out.copy(i === HIT_SLOT ? lastHitNorm : cells[i].n); },
    ball(c, r) {
      for (let i = 0; i < POOL; i++) if (cells[i].live && cells[i].c.distanceTo(c) < r + CELL * TALL) shatter(i);
      if (clock < orbEnd && c.distanceTo(orbAt) < r + ORB_R) shatterOrb();
      if (phase === 'up' && c.distanceTo(E0) < r + Q_OUT) quickSet(true);
      if (clock < qSetEnd && c.distanceTo(qSetE) < r + Q_OUT) qSetEnd = 0;
    },
    update(dt, realDt) {
      clock += dt; mat.uniforms.uNow.value = clock; orbMat.uniforms.uNow.value = clock; orbMat.uniforms.uOrbAt.value.copy(orbAt);
      orbWait = Math.max(0, orbWait - realDt); qWait = 0; qReform = Math.max(0, qReform - realDt);
      if (orbEnd > 0 && clock >= orbEnd && orbFade === 0) { orbFade = 0.001; orbBroken = false; orbMat.uniforms.uBreak.value = 0; }
      if (orbFade > 0) { orbFade = Math.min(1, orbFade + realDt * (orbBroken ? 3.8 : 2.6)); if (orbFade >= 1) { orbFade = 0; orbEnd = -99; } }
      orbMat.uniforms.uFade.value = orbFade;
      orbMesh.visible = clock < orbEnd || orbFade > 0;
      for (let i = 0; i < POOL; i++) {
        const c = cells[i];
        if (c.live && clock > c.until) { c.live = false; c.gone = 0.001; c.heal = 0; }
        if (!c.live && c.gone > 0) { c.gone = Math.min(1, c.gone + realDt * 3); if (c.gone >= 1) c.gone = 0; write(i); }
      }
    },
  };
  return api;
}
