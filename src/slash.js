// Flying slashes: the Cleave's other button. A crescent of the Cleave's own colours (red and black, or white and red)
// sent off from the staff, that goes on of itself, cutting what it passes through; whoever it meets is struck. The
// rival throws them too, and where two of opposite hands meet, they clash.
//
//   fire(from, dir, roll, owner)   one sent off ('me' or 'rival'), tilted by `roll` about its way
//   update(dt, realDt)             each frame
//   hooks: hit(owner, a, b) → true when it struck someone across its edge a–b (main.js); clash(at) when two meet
import * as THREE from 'three';

const MAX = 24, SPEED = 42, LIFE = 1.5, SPAN = 2.6, BOW = 0.9, THICK = 0.32, CUT_EVERY = 0.05;

export function createSlashes({ scene, ruin, world, fx, heard }) {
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
  const aM0 = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aM1 = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aM2 = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aS = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2), 2);
  for (const a of [aM0, aM1, aM2, aS]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aM0', aM0); g.setAttribute('aM1', aM1); g.setAttribute('aM2', aM2); g.setAttribute('aS', aS); g.instanceCount = MAX;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 aM0; attribute vec4 aM1; attribute vec4 aM2; attribute vec2 aS; varying vec2 vUv; varying vec2 vS;
      void main() {
        vUv = uv; vS = aS;
        // (its place and its turn: three rows of a matrix, the fourth its place)
        vec3 p = vec3(dot(aM0.xyz, position), dot(aM1.xyz, position), dot(aM2.xyz, position)) + vec3(aM0.w, aM1.w, aM2.w);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying vec2 vS;
      void main() {
        if (vS.y <= 0.0) discard;
        float k = 1.0 - abs(vUv.y);
        // the Cleave's two: red edged in black, or white-hot edged in red
        vec3 red = mix(vec3(0.015, 0.0, 0.004), vec3(3.2, 0.12, 0.06), smoothstep(0.3, 0.65, k)) + vec3(2.0, 0.5, 0.35) * pow(k, 8.0);
        vec3 white = mix(vec3(1.4, 0.06, 0.04), vec3(3.4, 3.2, 3.1), smoothstep(0.4, 0.8, k));
        vec3 c = vS.x < 0.5 ? red : white;
        gl_FragColor = vec4(c, smoothstep(0.0, 0.2, k) * vS.y);
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 11; scene.add(mesh);
  const live = Array.from({ length: MAX }, () => ({ on: false, p: V(), dir: V(), side: V(), up: V(), t: 0, owner: 'me', kind: 0, cutT: 0, struck: false }));
  let next = 0;
  const hooks = { hit: null, clash: null };
  const tipA = V(), tipB = V(), m = new THREE.Matrix4();
  for (let i = 0; i < MAX; i++) aS.setXY(i, 0, 0);
  /** Where its two tips are now. */
  const tips = (s) => { tipA.copy(s.p).addScaledVector(s.side, -SPAN); tipB.copy(s.p).addScaledVector(s.side, SPAN); };
  function write(i, s) {
    // (its frame: across, its breadth, forward)
    m.makeBasis(s.side, s.up, s.dir); const e = m.elements;
    aM0.setXYZW(i, e[0], e[4], e[8], s.p.x); aM1.setXYZW(i, e[1], e[5], e[9], s.p.y); aM2.setXYZW(i, e[2], e[6], e[10], s.p.z);
    const fade = Math.min(1, s.t / 0.05) * (1 - Math.max(0, (s.t - LIFE + 0.25) / 0.25));
    aS.setXY(i, s.kind, Math.max(0, fade));
  }
  function end(i, s) { s.on = false; aS.setXY(i, 0, 0); }
  return {
    set hit(fn) { hooks.hit = fn; }, set clash(fn) { hooks.clash = fn; },
    /** One sent off from `from` along `dir`, tilted by `roll` (radians) about it; whose it is. */
    fire(from, dir, roll = 0, owner = 'me') {
      const i = next++ % MAX, s = live[i];
      s.on = true; s.t = 0; s.cutT = 0; s.owner = owner; s.struck = false; s.kind = Math.random() < 0.6 ? 0 : 1;
      s.p.copy(from); s.dir.copy(dir).normalize();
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
        s.p.addScaledVector(s.dir, SPEED * dt);
        // it cuts what it passes through, edge to edge, a few times a second
        if ((s.cutT -= dt) <= 0) {
          s.cutT = CUT_EVERY; tips(s);
          ruin?.slash(tipA, tipB, 0.4, 7);
          const ga = world.ground(tipA.x, tipA.z), gb = world.ground(tipB.x, tipB.z);
          if (world.digs && (tipA.y < ga + 0.2 || tipB.y < gb + 0.2) && Math.max(ga, gb) > world.water) world.gash([[tipA.x, tipA.z], [tipB.x, tipB.z]], 0.3, 0.6, { lip: 0.08, small: 2, later: true, relay: false });
        }
        // whoever it meets
        if (!s.struck) { tips(s); if (hooks.hit?.(s.owner, tipA, tipB, s)) s.struck = true; }
        // its wake: a glow behind it
        if (Math.random() < 30 * dt) fx.spawn({ kind: 6, x: s.p.x, y: s.p.y, z: s.p.z, life: 0.12, size: [SPAN * 0.8, SPAN * 1.6], colour: s.kind ? [1.4, 1.2, 1.1] : [1.4, 0.2, 0.1], alpha: 0.25 });
        write(i, s);
      }
      // two of opposite hands, meeting: they clash, and both are gone
      for (let i = 0; i < MAX; i++) for (let j = i + 1; j < MAX; j++) {
        const a = live[i], b = live[j];
        if (!a.on || !b.on || a.owner === b.owner) continue;
        if (a.p.distanceTo(b.p) < SPAN * 1.2) { const at = a.p.clone().lerp(b.p, 0.5); end(i, a); end(j, b); hooks.clash?.(at, a, b); }
      }
      aM0.needsUpdate = aM1.needsUpdate = aM2.needsUpdate = aS.needsUpdate = true;
    },
    clear() { for (let i = 0; i < MAX; i++) end(i, live[i]); aS.needsUpdate = true; },
  };
}
