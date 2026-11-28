// The Cleave's other button: a lattice of cuts, thrown: sixteen squares by sixteen.
//
// A net of thin bright lines, ten metres square, sixteen squares to a side, a little turned, is loosed from before the staff and goes out
// along the look very fast; not a cut made in an instant along a line, but a thing that travels, and as it goes every
// line of it cuts what it passes through, exactly along itself (ruin.lattice: what is joined across a line is cut
// there and parted along it; what lies between two lines stays whole; trees felled). Where its
// lowest lines go into the land, the land is scored. It goes so far, or until it is all under the ground.
//
// Several may be in the air at once, the rival's too (`owner`): what each passes through is told (`passed`).
import * as THREE from 'three';

/** How wide the net is (m), how many lines to a side, how fast it goes (m/s), how far (m), how wide each line cuts (m). */
const SIZE = 10, LINES = 17, SPEED = 60, RANGE = 90, BITE = 0.45;

export function createGrid({ scene, world, ruin, fx, heard }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = fx.rnd;
  const POOL = 34 * 8;
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const aA = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), aB = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), aO = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 2), 2);
  for (const a of [aA, aB, aO]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aA', aA); g.setAttribute('aB', aB); g.setAttribute('aO', aO);
  g.instanceCount = POOL;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 aA; attribute vec3 aB; attribute vec2 aO; varying float vY; varying float vOn; varying float vX; varying float vRed;
      void main() {
        vec3 p = mix(aA, aB, position.x);
        vec3 across = normalize(cross(aB - aA + 1e-4, cameraPosition - p));
        float w = 0.025 + 0.0025 * distance(cameraPosition, p);
        p += across * position.y * w * 2.5 * aO.x;
        vY = position.y; vOn = aO.x; vX = position.x; vRed = aO.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying float vY; varying float vOn; varying float vX; varying float vRed;
      void main() {
        float k = 1.0 - abs(vY); if (vOn <= 0.0 || k <= 0.0) discard;
        float ends = smoothstep(0.0, 0.06, vX) * smoothstep(1.0, 0.94, vX);
        vec3 glow = mix(vec3(1.4, 1.0, 0.45), vec3(1.6, 0.12, 0.08), vRed);
        gl_FragColor = vec4((glow * k * k + vec3(3.4, 3.2, 3.0) * pow(k, 9.0)) * ends * vOn, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 12;
  scene.add(mesh);

  const webs = [];
  let slot = 0, shake = 0;
  const tmp = V(), tmp2 = V(), A = V(), B = V();

  /** The lines of a web at so far out: [a, b] pairs, the first LINES running across and the rest up and down. */
  function lines(w, s, out) {
    const C = tmp.copy(w.o).addScaledVector(w.d, s), h = SIZE / 2;
    let n = 0;
    for (let i = 0; i < LINES; i++) {
      const f = (i / (LINES - 1) - 0.5) * SIZE;
      out[n++] = [V().copy(C).addScaledVector(w.u, f).addScaledVector(w.r, -h), V().copy(C).addScaledVector(w.u, f).addScaledVector(w.r, h)];
      out[n++] = [V().copy(C).addScaledVector(w.r, f).addScaledVector(w.u, -h), V().copy(C).addScaledVector(w.r, f).addScaledVector(w.u, h)];
    }
    return out;
  }

  const api = {
    get shake() { return shake; },
    /** How many are in the air. */
    get count() { return webs.length; },
    /** Whether a point p is in the net of web w (centred at C): its plane, and within its square. */
    within(p, C, w, slack = 0.9) { const v = tmp.copy(p).sub(C); return Math.abs(v.dot(w.d)) < slack && Math.abs(v.dot(w.r)) < SIZE / 2 && Math.abs(v.dot(w.u)) < SIZE / 2; },
    /** Loosed from `from` along `dir` (up: which way is up for it), a little turned; red: the Shrine's colours; owner: whose (told to `passed`). */
    fire(from, dir, up, { red = false, owner = 'them', passed = null } = {}) {
      const d = dir.clone().normalize(), r = V().crossVectors(d, up).normalize(), u = V().crossVectors(r, d).normalize(), turn = (Math.random() - 0.5) * 0.6;
      r.applyAxisAngle(d, turn); u.applyAxisAngle(d, turn);
      const base = slot; slot = (slot + LINES * 2) % POOL;
      webs.push({ o: from.clone().addScaledVector(d, 1.2).addScaledVector(u, SIZE / 2 - 1.5), d, r, u, s: 0, base, red: red ? 1 : 0, owner, passed, gashAt: 0, gone: false });
      heard?.('cleave', { what: 'release', span: 0.5 }); heard?.('grid', { what: 'fire' });
      shake = Math.max(shake, 0.25);
    },
    clear() { webs.length = 0; aO.array.fill(0); aO.needsUpdate = true; },
    update(dt) {
      shake = Math.max(0, shake - dt * 3);
      const out = [];
      for (let k = webs.length - 1; k >= 0; k--) {
        const w = webs[k], was = w.s;
        w.s = Math.min(RANGE, w.s + SPEED * dt);
        // (in steps of no more than a metre, so that it passes through nothing without cutting it)
        const n = Math.max(1, Math.ceil((w.s - was) / 0.9));
        let under = 0;
        for (let q = 1; q <= n; q++) {
          const s = was + ((w.s - was) * q) / n;
          lines(w, s, out);
          // (its lines are so close that all it passes through is cut: one sweep of the square for the lot)
          ruin?.lattice(tmp2.copy(w.o).addScaledVector(w.d, s), w.d, w.r, w.u, SIZE / 2, BITE + (w.s - was) / n / 2, SIZE / (LINES - 1), 4);
          // where its lowest lines go into the land, it is scored
          const lo = out[0], mid = A.copy(lo[0]).lerp(lo[1], 0.5), gy = world.ground(mid.x, mid.z);
          // (all of it gone into the land: its highest line under it too)
          const hi = out[2 * (LINES - 1)], top = B.copy(hi[0]).lerp(hi[1], 0.5);
          if (top.y < world.ground(top.x, top.z)) under++;
          if (world.digs && mid.y < gy + 0.25 && s - w.gashAt > 3 && gy > world.water) { w.gashAt = s; world.gash([[lo[0].x, lo[0].z], [lo[1].x, lo[1].z]], 0.2, 0.35, { lip: 0.05, small: 2 }); }
          w.passed?.(tmp2.copy(w.o).addScaledVector(w.d, s), w);
        }
        // seen: its lines, bright; sparks off them now and then
        for (let i = 0; i < out.length; i++) {
          const j = w.base + i, [a, b] = out[i], fade = 1 - Math.max(0, (w.s - RANGE * 0.85) / (RANGE * 0.15));
          aA.array.set([a.x, a.y, a.z], j * 3); aB.array.set([b.x, b.y, b.z], j * 3); aO.array.set([fade, w.red], j * 2);
          if (Math.random() < 0.06) { tmp2.copy(a).lerp(b, Math.random()); fx.spawn({ kind: 1, x: tmp2.x, y: tmp2.y, z: tmp2.z, vx: w.d.x * 20 + rnd(3), vy: rnd(3), vz: w.d.z * 20 + rnd(3), life: 0.2, size: [0.06, 0.015], colour: w.red ? [1, 0.25, 0.15] : [1, 0.9, 0.6], drag: 2 }); }
        }
        aA.needsUpdate = aB.needsUpdate = aO.needsUpdate = true;
        if (w.s >= RANGE || under >= n) {
          for (let i = 0; i < LINES * 2; i++) aO.array[(w.base + i) * 2] = 0;
          aO.needsUpdate = true;
          webs.splice(k, 1);
        }
      }
    },
  };
  return api;
}
