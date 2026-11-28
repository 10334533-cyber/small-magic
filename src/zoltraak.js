// Zoltraak: the ordinary offensive magic, drawn and let loose all at once.
//
// Held, the world all but stops, the view is held, and the look moves a brush over it (as Defensive Magic's does):
// wherever it goes small circles of light are written in the air a few metres out, each turning, each facing where
// the eye was looking as it began. Let go, they fire, one after another, as fast as they were written: each a beam,
// white at its heart and edged in pale violet, straight from its circle to the place the eye was on (the mark: what
// the middle of the view rested on as the brush came out), so that all of them close on it. A beam goes until it
// meets something, and there it bores in: the ground is scored, what is built is broken where it strikes, a tree is
// split. The rival's ward flares where a beam meets it.
import * as THREE from 'three';

/** How far out the circles are written (m); how far apart (m); their radius (m); the most to a volley; how fast they go one after another (s); how far a beam reaches (m). */
const OUT = 3.4, APART = 0.55, RING = 0.2, MOST = 48, EVERY = 0.045, REACH = 140;
/** How slow the world goes while they are drawn; how long a beam is seen (s). */
const SLOW = 0.12, BEAM = 0.22;

export function createZoltraak({ scene, camera, world, ruin, fx, heard }) {
  let rival = null;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = fx.rnd;
  // ---- the circles: quads facing the eye, a ring with marks round it and a small star at its middle ----
  const cg = new THREE.InstancedBufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  cg.setIndex([0, 1, 2, 0, 2, 3]);
  const POOL = 96, cC = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), cR = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), cU = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), cS = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3).fill(-99), 3);
  for (const a of [cC, cR, cU, cS]) a.setUsage(THREE.DynamicDrawUsage);
  cg.setAttribute('aC', cC); cg.setAttribute('aR', cR); cg.setAttribute('aU', cU); cg.setAttribute('aS', cS);
  cg.instanceCount = POOL;
  const circleMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uNow: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec3 aC; attribute vec3 aR; attribute vec3 aU; attribute vec3 aS; uniform float uNow; varying vec2 vP; varying vec3 vS;
      void main() {
        // (aS: when it was written, when it fired (or -99), and how far it has gone out after (0 to 1))
        vS = aS; vP = position.xy;
        float grow = smoothstep(0.0, 0.1, uNow - aS.x) * (1.0 + 0.6 * aS.z);
        vec3 p = aC + (aR * position.x + aU * position.y) * ${RING.toFixed(2)} * grow;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP; varying vec3 vS; uniform float uNow;
      void main() {
        if (vS.x < -50.0) discard;
        float r = length(vP), a = atan(vP.y, vP.x) + uNow * 3.0;
        float ring = exp(-pow((r - 0.86) / 0.05, 2.0)) + 0.6 * exp(-pow((r - 0.62) / 0.03, 2.0));
        float ticks = step(0.7, r) * step(r, 0.82) * step(0.75, fract(a / 6.2832 * 12.0));
        // (a star of six points at its middle)
        float b = atan(vP.y, vP.x) - uNow * 2.0, star = step(r, 0.42 * (0.55 + 0.45 * pow(abs(cos(b * 3.0)), 6.0)));
        float I = ring + ticks * 0.8 + star * 0.7;
        if (r > 1.0 || I < 0.02) discard;
        float fired = vS.y > -50.0 ? 1.0 : 0.0, after = clamp(vS.z, 0.0, 1.0);
        vec3 col = mix(vec3(0.75, 0.6, 1.6), vec3(2.2, 2.0, 2.6), 0.5 + 0.5 * fired * exp(-(uNow - vS.y) * 8.0));
        gl_FragColor = vec4(col * I * (1.0 - after), 1.0);
      }`,
  });
  const circles = new THREE.Mesh(cg, circleMat);
  circles.frustumCulled = false; circles.renderOrder = 11;
  scene.add(circles);

  // ---- the beams: long quads from a circle to where it struck, turned to the eye ----
  const bg = new THREE.InstancedBufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  bg.setIndex([0, 1, 2, 0, 2, 3]);
  const BP = 96, bA = new THREE.InstancedBufferAttribute(new Float32Array(BP * 3), 3), bB = new THREE.InstancedBufferAttribute(new Float32Array(BP * 3), 3), bT = new THREE.InstancedBufferAttribute(new Float32Array(BP).fill(-99), 1);
  for (const a of [bA, bB, bT]) a.setUsage(THREE.DynamicDrawUsage);
  bg.setAttribute('aA', bA); bg.setAttribute('aB', bB); bg.setAttribute('aT', bT);
  bg.instanceCount = BP;
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uNow: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec3 aA; attribute vec3 aB; attribute float aT; uniform float uNow; varying float vY; varying float vOn; varying float vX;
      void main() {
        float age = uNow - aT, u = age / ${BEAM.toFixed(2)};
        // (it is out to where it struck in a few hundredths of a second; then it thins and is gone)
        float head = clamp(age / 0.03, 0.0, 1.0), on = step(0.0, age) * step(u, 1.0) * (1.0 - smoothstep(0.3, 1.0, u));
        vec3 p = mix(aA, mix(aA, aB, head), position.x);
        vec3 across = normalize(cross(aB - aA + 1e-4, cameraPosition - p));
        float w = (0.12 + 0.005 * distance(cameraPosition, p)) * (1.0 + 1.4 * (1.0 - smoothstep(0.0, 0.25, u))) * (0.6 + 0.4 * (1.0 - position.x));
        p += across * position.y * w * on;
        vY = position.y; vOn = on; vX = position.x;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying float vY; varying float vOn; varying float vX;
      void main() { float k = 1.0 - abs(vY); if (vOn <= 0.0 || k <= 0.0) discard; gl_FragColor = vec4((vec3(0.7, 0.45, 1.6) * k * k + vec3(3.0, 2.9, 3.2) * pow(k, 6.0)) * vOn, 1.0); }`,
  });
  const beams = new THREE.Mesh(bg, beamMat);
  beams.frustumCulled = false; beams.renderOrder = 12;
  scene.add(beams);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2, 3.4) }));
  dot.visible = false; dot.renderOrder = 13; scene.add(dot);

  // ---- state ----
  let phase = 'idle', clock = 0, aimT = 0, nextC = 0, nextB = 0, written = 0, fireAt = 0, heardAt = 0;
  const brush = { x: 0, y: 0 }, E0 = V(), Q0 = new THREE.Quaternion(), U0 = V(), mark = V(), dir = V(), tmp = V(), tmp2 = V(), last = { x: 1e9, y: 1e9 };
  /** The circles of the volley being written or fired: { i, c, fired } */
  const volley = [];
  const way = (x, y, out) => out.set(Math.sin(x) * Math.cos(y), Math.sin(y), -Math.cos(x) * Math.cos(y)).applyQuaternion(Q0);

  function writeCircle(i, c, r, u, born, fired, after) {
    cC.array.set([c.x, c.y, c.z], i * 3); cR.array.set([r.x, r.y, r.z], i * 3); cU.array.set([u.x, u.y, u.z], i * 3); cS.array.set([born, fired, after], i * 3);
    cC.needsUpdate = cR.needsUpdate = cU.needsUpdate = cS.needsUpdate = true;
  }
  /** A circle is written where the brush is. */
  function write() {
    if (written >= MOST) return;
    way(brush.x, -brush.y, dir);
    const c = E0.clone().addScaledVector(dir, OUT), i = nextC++ % POOL;
    // (it faces the mark, so that what it looses goes there)
    const to = tmp.copy(mark).sub(c).normalize(), r = V().crossVectors(to, U0).normalize(), u = V().crossVectors(r, to).normalize();
    volley.push({ i, c, r, u, fired: false });
    writeCircle(i, c, r, u, clock, -99, 0);
    written++;
    heard?.('zoltraak', { what: 'write' });
    for (let k = 0; k < 5; k++) fx.spawn({ kind: 3, x: c.x + rnd(0.15), y: c.y + rnd(0.15), z: c.z + rnd(0.15), vx: rnd(0.5), vy: rnd(0.5), vz: rnd(0.5), life: 0.35, size: [0.07, 0.025], colour: [0.85, 0.7, 1] });
  }
  /** A circle looses its beam at the mark: to the first thing in its way, and there it bores in. */
  function fire(o) {
    o.fired = true;
    dir.copy(mark).sub(o.c).normalize();
    const hit = world.aim(o.c, dir, REACH), block = ruin ? ruin.ray(o.c, dir, hit.dist) : null;
    const far = block ?? (hit.none ? REACH : hit.dist), end = tmp.copy(o.c).addScaledVector(dir, far);
    const j = nextB++ % BP;
    bA.array.set([o.c.x, o.c.y, o.c.z], j * 3); bB.array.set([end.x, end.y, end.z], j * 3); bT.array[j] = clock;
    bA.needsUpdate = bB.needsUpdate = bT.needsUpdate = true;
    writeCircle(o.i, o.c, o.r, o.u, clock - 1, clock, 0);
    if (clock - heardAt > 0.03) { heardAt = clock; heard?.('zoltraak', { what: 'fire' }); }
    // the rival's ward, if the beam passes by it
    if (rival?.present) { const f = rival.feet, ch = tmp2.set(f.x, f.y + 1.1, f.z), t = Math.max(0, Math.min(far, ch.clone().sub(o.c).dot(dir))), d = o.c.clone().addScaledVector(dir, t).distanceTo(ch); if (d < 1.1) rival.warded?.(); }
    if (hit.none && block === null) return;
    // where it struck: what is built broken there, the ground scored, sparks and dust
    ruin?.blast(end, 1.35, 1.6);
    if (block === null && hit.ground && !hit.water) world.mark(end.x, end.z, 0.35, 0, 0.9);
    for (let k = 0; k < 12; k++) fx.spawn({ kind: 1, x: end.x, y: end.y, z: end.z, vx: -dir.x * 4 + rnd(5), vy: 2 + rnd(4), vz: -dir.z * 4 + rnd(5), life: 0.3 + 0.4 * Math.random(), size: [0.06, 0.015], colour: Math.random() < 0.5 ? [1, 0.95, 1] : [0.8, 0.6, 1], grav: -8, drag: 1 });
    for (let k = 0; k < 3; k++) fx.spawn({ kind: 2, x: end.x + rnd(0.3), y: end.y + 0.2, z: end.z + rnd(0.3), vx: rnd(1), vy: 0.8 + Math.random(), vz: rnd(1), life: 1 + Math.random(), size: [0.4, 1.6], colour: [0.7, 0.65, 0.62], alpha: 0.3, drag: 1 });
    fx.spawn({ kind: 6, x: end.x, y: end.y + 0.2, z: end.z, life: 0.12, size: [0.4, 2.2], colour: [0.85, 0.7, 1], alpha: 0.8 });
  }

  const api = {
    /** The rival, whose ward flares where a beam meets it. */
    set rival(r) { rival = r; },
    get phase() { return phase; },
    get locked() { return phase === 'draw'; },
    get pace() { return phase === 'draw' ? 1 - (1 - SLOW) * Math.min(1, aimT / 0.15) : 1; },
    get charge() { return phase === 'draw' ? Math.min(1, written / 24) : phase === 'fire' ? 1 : 0; },
    steer(dx, dy) {
      if (phase !== 'draw') return false;
      const half = (camera.fov * Math.PI) / 360, wide = Math.atan(Math.tan(half) * camera.aspect);
      brush.x = THREE.MathUtils.clamp(brush.x + dx, -wide * 0.95, wide * 0.95);
      brush.y = THREE.MathUtils.clamp(brush.y + dy, -half * 0.92, half * 0.92);
      return true;
    },
    /** Each frame while it is the spell in hand: held, circles are written where the brush goes; let go, they fire. */
    hold(down, dt) {
      if (down && phase === 'idle') {
        phase = 'draw'; aimT = 0; written = 0; volley.length = 0; brush.x = brush.y = 0; last.x = last.y = 1e9;
        E0.copy(camera.position); Q0.copy(camera.quaternion); U0.set(0, 1, 0).applyQuaternion(Q0);
        // the mark: what the middle of the view rests on
        camera.getWorldDirection(dir);
        const hit = world.aim(E0, dir, REACH), block = ruin ? ruin.ray(E0, dir, hit.dist) : null;
        mark.copy(E0).addScaledVector(dir, block ?? (hit.none ? 60 : hit.dist));
        heard?.('zoltraak', { what: 'begin' });
      }
      if (phase === 'draw') {
        aimT += dt;
        // (a circle wherever the brush has gone far enough from the last)
        if (Math.hypot(brush.x - last.x, brush.y - last.y) * OUT > APART) { write(); last.x = brush.x; last.y = brush.y; }
        way(brush.x, -brush.y, dir); dot.position.copy(E0).addScaledVector(dir, OUT - 0.05); dot.visible = true;
        if (!down) { phase = volley.length ? 'fire' : 'idle'; fireAt = 0; dot.visible = false; }
      }
    },
    cancel() { if (phase === 'draw') { phase = volley.length ? 'fire' : 'idle'; dot.visible = false; } },
    clear() { phase = 'idle'; volley.length = 0; dot.visible = false; cS.array.fill(-99); cS.needsUpdate = true; bT.array.fill(-99); bT.needsUpdate = true; },
    update(realDt) {
      clock += realDt; circleMat.uniforms.uNow.value = clock; beamMat.uniforms.uNow.value = clock;
      if (phase === 'fire') {
        fireAt -= realDt;
        while (fireAt <= 0) {
          const o = volley.find((v) => !v.fired);
          if (!o) { phase = 'idle'; break; }
          fire(o); fireAt += EVERY;
        }
      }
      // the circles that have fired go out
      for (const o of volley) if (o.fired) { const s = cS.array[o.i * 3 + 1]; const after = Math.min(1, (clock - s) / 0.35); cS.array[o.i * 3 + 2] = after; if (after >= 1) cS.array[o.i * 3] = -99; cS.needsUpdate = true; }
      if (phase === 'idle' && volley.length && volley.every((o) => cS.array[o.i * 3] < -50)) volley.length = 0;
    },
  };
  return api;
}
