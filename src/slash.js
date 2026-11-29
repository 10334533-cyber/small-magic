// Flying slashes: the Cleave's other button. A crescent of the Cleave's own colours (red and black, or white and red)
// sent off from the staff, that goes on of itself, cutting what it passes through; whoever it meets is struck. The
// rival throws them too, and where two of opposite hands meet, they clash.
//
//   fire(from, dir, roll, owner)   one sent off ('me' or 'rival'), tilted by `roll` about its way
//   update(dt, realDt)             each frame
//   hooks: hit(owner, a, b) → true when it struck someone across its edge a–b (main.js); clash(at) when two meet
import * as THREE from 'three';

// (how far apart, along its way, its clean cuts are laid: each a sheet as a Cleave's is, from a little behind it)
const MAX = 24, SPEED = 72, LIFE = 2.1, SPAN = 4.6, BOW = 1.6, THICK = 0.62, STEP = 7, BACK = 12;

export function createSlashes({ scene, ruin, world, fx, heard, cleave }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  // the crescent: an arc bowed forward, thick in its middle and drawn to a point at either tip; laid in its own
  // x (across) and z (forward), its breadth in y
  const N = 24, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N, a = (s - 0.5) * 2, x = a * SPAN, z = BOW * (1 - a * a), w = THICK * Math.pow(Math.sin(Math.PI * s), 0.8);
    pos.push(x, -w, z, x, w, z); uv.push(s, -1, s, 1);
  }
  for (let i = 0; i < N; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 1);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const aM0 = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aM1 = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aM2 = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aS = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  for (const a of [aM0, aM1, aM2, aS]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aM0', aM0); g.setAttribute('aM1', aM1); g.setAttribute('aM2', aM2); g.setAttribute('aS', aS); g.instanceCount = MAX;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 aM0; attribute vec4 aM1; attribute vec4 aM2; attribute vec4 aS; varying vec2 vUv; varying vec2 vS;
      void main() {
        vUv = uv; vS = aS.xy;
        // (a half cut off is only its half: the other drawn to nothing at the cut)
        vec3 q = position; if (aS.w != 0.0 && q.x * aS.w < 0.0) q = vec3(0.0, 0.0, q.z);
        // (its place and its turn: three rows of a matrix, the fourth its place)
        vec3 p = vec3(dot(aM0.xyz, q), dot(aM1.xyz, q), dot(aM2.xyz, q)) + vec3(aM0.w, aM1.w, aM2.w);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying vec2 vS;
      void main() {
        if (vS.y <= 0.0) discard;
        float k = 1.0 - abs(vUv.y);
        // the Cleave's two: red edged in black, or white-hot edged in red
        vec3 red = mix(vec3(0.02, 0.0, 0.005), vec3(4.6, 0.18, 0.08), smoothstep(0.25, 0.6, k)) + vec3(3.2, 1.0, 0.7) * pow(k, 6.0);
        vec3 white = mix(vec3(2.0, 0.08, 0.05), vec3(5.0, 4.7, 4.5), smoothstep(0.35, 0.75, k));
        vec3 c = vS.x < 0.5 ? red : white;
        gl_FragColor = vec4(c, smoothstep(0.0, 0.15, k) * vS.y);
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 11; scene.add(mesh);
  const live = Array.from({ length: MAX }, () => ({ on: false, p: V(), dir: V(), side: V(), up: V(), t: 0, owner: 'me', kind: 0, struck: false, cutFrom: V(), lowWas: V(), lowOn: false, half: 0, drift: V(), speed: SPEED }));
  let next = 0;
  const hooks = { hit: null, clash: null, cut: null };
  let cutting = false, cutCount = 0;
  const tipA = V(), tipB = V(), m = new THREE.Matrix4();
  for (let i = 0; i < MAX; i++) aS.setXYZW(i, 0, 0, 1, 0);
  /** Where its two tips are now. */
  const tips = (s) => { tipA.copy(s.p).addScaledVector(s.side, -SPAN); tipB.copy(s.p).addScaledVector(s.side, SPAN); };
  function write(i, s) {
    // (its frame: across, its breadth, forward)
    m.makeBasis(s.side, s.up, s.dir); const e = m.elements;
    aM0.setXYZW(i, e[0], e[4], e[8], s.p.x); aM1.setXYZW(i, e[1], e[5], e[9], s.p.y); aM2.setXYZW(i, e[2], e[6], e[10], s.p.z);
    const fade = Math.min(1, s.t / 0.05) * (1 - Math.max(0, (s.t - LIFE + 0.25) / 0.25));
    aS.setXYZW(i, s.kind, Math.max(0, fade) * (s.half ? Math.max(0, 1 - s.t / 0.6) : 1), 1, s.half);
  }
  function end(i, s) { s.on = false; aS.setXYZW(i, 0, 0, 1, 0); }
  return {
    set hit(fn) { hooks.hit = fn; }, set clash(fn) { hooks.clash = fn; },
    /** What is to be seen where a Cleave cuts one in two: fn(at, sheet, slash). */
    set cutSeen(fn) { hooks.cut = fn; }, get cutCount() { return cutCount; },
    /** Whole slashes of 'owner' within r of p (for whoever would meet them): each { p, dir }. */
    near(p, r, owner) { return live.filter((s) => s.on && !s.half && s.owner === owner && s.p.distanceTo(p) < r); },
    /**
     * A Cleave's sheet (cleave.js onCut): any slash in it is cut in two, the Cleave being the stronger; its halves fly
     * apart either side of the cut and are gone. (Not their own clean cuts as they go.)
     */
    cutBy(sheet) {
      if (cutting) return;
      const { eye: E, n, e1, e2, theta, reach } = sheet, t = V();
      for (let i = 0; i < MAX; i++) {
        const s = live[i];
        if (!s.on || s.half || s.owner === (sheet.by ?? 'me')) continue;
        t.copy(s.p).sub(E);
        const off = t.dot(n), far = t.length();
        if (Math.abs(off) > SPAN * 0.9 || far > reach + SPAN) continue;
        const a = Math.atan2(t.dot(e2), t.dot(e1)), lo = Math.min(0, theta) - 0.15, hi = Math.max(0, theta) + 0.15;
        if (a < lo || a > hi) continue;
        const at = s.p.clone();
        end(i, s);
        for (const h of [-1, 1]) {
          const j = next++ % MAX, q = live[j];
          q.on = true; q.t = 0; q.owner = s.owner; q.struck = true; q.kind = s.kind; q.half = h; q.speed = SPEED * 0.35;
          q.p.copy(at); q.dir.copy(s.dir); q.side.copy(s.side); q.up.copy(s.up);
          q.drift.copy(s.side).multiplyScalar(h * 9).addScaledVector(n, (off >= 0 ? 1 : -1) * h * 3).add(V(0, 4, 0));
        }
        cutCount++; hooks.cut?.(at, sheet, s);
      }
    },
    /** One sent off from `from` along `dir`, tilted by `roll` (radians) about it; whose it is. */
    fire(from, dir, roll = 0, owner = 'me') {
      const i = next++ % MAX, s = live[i];
      s.on = true; s.t = 0; s.owner = owner; s.struck = false; s.kind = Math.random() < 0.6 ? 0 : 1; s.lowOn = false; s.half = 0; s.speed = SPEED; s.drift.set(0, 0, 0);
      s.p.copy(from); s.dir.copy(dir).normalize(); s.cutFrom.copy(from);
      s.side.crossVectors(s.dir, V(0, 1, 0)); if (s.side.lengthSq() < 1e-4) s.side.set(1, 0, 0); s.side.normalize().applyAxisAngle(s.dir, roll);
      s.up.crossVectors(s.dir, s.side).normalize();
      heard?.('cleave', { what: 'release', span: 0.5 });
      return s;
    },
    update(dt) {
      for (let i = 0; i < MAX; i++) {
        const s = live[i];
        if (!s.on) continue;
        s.t += dt;
        if (s.t > LIFE) { end(i, s); continue; }
        if (s.half) {
          s.p.addScaledVector(s.dir, s.speed * dt).addScaledVector(s.drift, dt); s.speed *= Math.exp(-dt * 2.5); s.drift.y -= 6 * dt;
          s.side.applyAxisAngle(s.dir, s.half * dt * 2.2); s.up.crossVectors(s.dir, s.side).normalize();
          if (s.t > 0.6) { end(i, s); continue; }
          write(i, s); continue;
        }
        s.p.addScaledVector(s.dir, SPEED * dt);
        // it cuts what it passes through as a Cleave does, clean: a sheet across its way, from a little behind it, every
        // few metres it goes
        if (s.p.distanceTo(s.cutFrom) >= STEP || s.t + dt > LIFE) {
          const eye = V().copy(s.cutFrom).addScaledVector(s.dir, -BACK), d0 = V().copy(s.dir).multiplyScalar(BACK).addScaledVector(s.side, -SPAN).normalize(), d1 = V().copy(s.dir).multiplyScalar(BACK).addScaledVector(s.side, SPAN).normalize();
          if (cleave?.slice) { cutting = true; cleave.slice(eye, d0, d1, BACK + s.p.distanceTo(s.cutFrom) + 1); cutting = false; } else { tips(s); ruin?.slash(tipA, tipB, 0.4, 7); }
          s.cutFrom.copy(s.p);
        }
        // and where its edge runs into the ground, a clean furrow along its way
        { tips(s); const lo = tipA.y < tipB.y ? tipA : tipB, g = world.ground(lo.x, lo.z);
          if (world.digs && lo.y < g + 0.1 && g > world.water) { if (s.lowOn && s.lowWas.distanceTo(lo) > 1.5) { { const deep = Math.min(2.6, 0.9 + (g - lo.y) * 0.8); world.gash([[s.lowWas.x, s.lowWas.z], [lo.x, lo.z]], 0.55, deep, { lip: 0.22, small: 2, later: true }); const mx = (s.lowWas.x + lo.x) / 2, mz = (s.lowWas.z + lo.z) / 2; ruin?.heave?.(mx, mz, 1.2, { sods: 5, clods: 12, power: 1.1 }); for (let q = 0; q < 6; q++) fx.spawn({ kind: 2, x: mx + (Math.random() - 0.5) * 1.5, y: g + 0.3, z: mz + (Math.random() - 0.5) * 1.5, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random() * 2, vz: (Math.random() - 0.5) * 2, life: 1.2, size: [0.6, 2.2], colour: [0.55, 0.45, 0.36], alpha: 0.35, drag: 1 }); } s.lowWas.copy(lo); } else if (!s.lowOn) { s.lowOn = true; s.lowWas.copy(lo); } } else s.lowOn = false; }
        // whoever it meets
        if (!s.struck) { tips(s); if (hooks.hit?.(s.owner, tipA, tipB, s)) s.struck = true; }
        // its wake: a glow behind it
        if (Math.random() < 45 * dt) fx.spawn({ kind: 6, x: s.p.x, y: s.p.y, z: s.p.z, life: 0.14, size: [SPAN * 0.9, SPAN * 1.8], colour: s.kind ? [1.6, 1.4, 1.3] : [1.6, 0.22, 0.1], alpha: 0.4 });
        write(i, s);
      }
      // two of opposite hands, meeting: they clash, and both are gone
      for (let i = 0; i < MAX; i++) for (let j = i + 1; j < MAX; j++) {
        const a = live[i], b = live[j];
        if (!a.on || !b.on || a.owner === b.owner || a.half || b.half) continue;
        if (a.p.distanceTo(b.p) < SPAN * 1.2) { const at = a.p.clone().lerp(b.p, 0.5); end(i, a); end(j, b); hooks.clash?.(at, a, b); }
      }
      aM0.needsUpdate = aM1.needsUpdate = aM2.needsUpdate = aS.needsUpdate = true;
    },
    clear() { for (let i = 0; i < MAX; i++) end(i, live[i]); aS.needsUpdate = true; },
  };
}
