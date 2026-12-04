// The Cleave's other button: a barrage of cuts. Held, black cuts fall on what is aimed at, one after another and
// faster and faster: each a blade of black across it with every colour at its edges, there and gone in a quarter of
// a second; each strikes whoever is there and drives them back along the look, a little, and the more of them the
// further. They are thin: each does less than the one before it to what stands, and only now and then cuts it at all.
//
//   hold(down, dt, eye, dir, at)   each frame while the Cleave is in hand: the other button, the eye and the look, and
//                                  where the look meets something (null: nothing near)
//   update(dt)                     each frame, whatever is in hand (what is drawn goes out)
//   hooks: hit(at, a, b, dir, k)   a cut from a to b over `at`, along the look `dir`, k (1 the first, less after):
//                                  whoever it strikes is struck (main.js)
import * as THREE from 'three';

/** At most so many cuts drawn at once; how long each lasts (s); how long one is (m). */
const MAX = 72, LIFE = 0.34, LONG = [7, 13];
/** Between cuts (s): at first, and at the quickest; how fast it gets there (a second). */
const GAP0 = 0.32, GAP1 = 0.09, QUICKEN = 1.1;
/** How long it can be held before it stops by itself (s); how long it waits after (s). */
const MOST = 3.2, REST = 2.2;

export function createBarrage({ scene, ruin, fx, heard }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  // ---- the cuts: a blade each, laid along its own way and turned to the eye ----
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const aC = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aA = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  for (const a of [aC, aA]) a.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aC', aC); g.setAttribute('aA', aA); g.instanceCount = MAX;
  const now = { value: 0 };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uT: now },
    vertexShader: /* glsl */ `
      attribute vec4 aC; attribute vec4 aA; uniform float uT; varying vec2 vUv; varying float vAge; varying float vSeed;
      void main() {
        // aC: its middle, and when it fell; aA: the way it lies (unit), and how long it is
        float age = (uT - aC.w) / ${LIFE.toFixed(3)};
        vAge = age; vUv = position.xy; vSeed = fract(aC.w * 17.3);
        if (age < 0.0 || age > 1.0 || aA.w <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
        vec3 along = aA.xyz, toEye = normalize(cameraPosition - aC.xyz), across = normalize(cross(along, toEye));
        // (it opens out from its middle, quicker than the eye, and thins as it goes)
        float open = smoothstep(0.0, 0.1, age), wide = 0.42 * (1.0 - 0.5 * age) + 0.1;
        vec3 p = aC.xyz + along * position.x * aA.w * 0.5 * (0.55 + 0.45 * open) + across * position.y * wide;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; varying float vAge; varying float vSeed;
      vec3 hue(float h) { return clamp(abs(fract(h + vec3(0.0, 0.333, 0.667)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
      void main() {
        // a blade: a thin edge of black, pointed at both ends; and about it light split into every colour, as
        // through a prism, soft and seen through, its colours running along it and shifting as it goes
        float x = vUv.x, half_ = pow(max(1.0 - x * x, 0.0), 0.7), y = vUv.y / max(half_, 0.001), ay = abs(y);
        if (ay > 1.0) discard;
        float core = 1.0 - smoothstep(0.06, 0.14, ay);
        // (the light: either side of the edge, each colour a little further out than the last, fading to nothing)
        float t = vAge * 2.0 + vSeed * 7.0;
        vec3 split = vec3(exp(-pow((y - 0.26) / 0.13, 2.0)), exp(-pow((y - 0.0) / 0.15, 2.0)) * 0.0 + exp(-pow((abs(y) - 0.36) / 0.13, 2.0)), exp(-pow((y + 0.28) / 0.13, 2.0)));
        split = mix(split, hue(x * 0.6 + y * 0.8 + t) * exp(-pow((ay - 0.42) / 0.22, 2.0)), 0.55);
        float glowA = max(max(split.r, split.g), split.b) * (0.45 + 0.35 * sin(x * 9.0 + t * 6.0) * sin(x * 3.0 - t * 4.0));
        vec3 c = mix(split * 2.2, vec3(0.0), core);
        // (as it falls, the first instant of it is white)
        float flash = 1.0 - smoothstep(0.0, 0.12, vAge);
        c = mix(c, vec3(1.8), flash * (1.0 - core) * 0.8);
        float a = max(core * 0.97, clamp(glowA + flash * 0.4, 0.0, 0.85)) * (1.0 - smoothstep(0.5, 1.0, vAge));
        gl_FragColor = vec4(c, a);
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = 8;
  scene.add(mesh);

  const hooks = { hit: null, target: null };
  let held = 0, next = 0, rest = 0, slot = 0, clock = 0, on = false, made = 0, shake = 0;
  const tmp = V(), side = V(), up = V(0, 1, 0);
  /** One cut, across `at`, square to the look `dir`, at a slant of its own. */
  function cut(at, dir, k, eye = null) {
    side.crossVectors(dir, up); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
    side.applyAxisAngle(dir, (Math.random() - 0.5) * Math.PI * 1.6);
    const L = LONG[0] + (LONG[1] - LONG[0]) * Math.random(), c = tmp.copy(at).add(V((Math.random() - 0.5) * 2.6, (Math.random() - 0.5) * 2.6, (Math.random() - 0.5) * 2.6));
    // (and as many again fall between the eye and what is aimed at, all along the way to it)
    if (eye && Math.random() < 0.5) { const far = eye.distanceTo(at); if (far > 5) c.copy(eye).lerp(at, (3.5 + Math.random() * (far - 5)) / far).add(V((Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 2.2)); }
    const i = slot++ % MAX;
    aC.array.set([c.x, c.y, c.z, clock], i * 4); aA.array.set([side.x, side.y, side.z, L], i * 4);
    aC.addUpdateRange(i * 4, 4); aA.addUpdateRange(i * 4, 4); aC.needsUpdate = aA.needsUpdate = true;
    const a = c.clone().addScaledVector(side, -L / 2), b = c.clone().addScaledVector(side, L / 2);
    hooks.hit?.(c.clone(), a, b, dir.clone(), k);
    // (what stands is cut now and then, thinly, the less the quicker it comes)
    if (ruin && Math.random() < 0.3 * k) ruin.slash?.(a, b, 0.18, 1.5 + 2 * k);
    // (sparks of every colour off it, and a little black)
    for (let q = 0; q < 5; q++) { const t = Math.random(), p = tmp.copy(a).lerp(b, t); const h = Math.random(); fx.spawn({ kind: 3, x: p.x, y: p.y, z: p.z, vx: dir.x * 4 + (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, vz: dir.z * 4 + (Math.random() - 0.5) * 3, life: 0.16 + 0.12 * Math.random(), size: [0.22, 0.04], colour: q === 0 ? [0.02, 0.02, 0.03] : [0.6 + h, 1.4 - h, 0.4 + 1.2 * Math.random()] }); }
    heard?.('domain', { what: 'cut' });
    shake = Math.max(shake, 0.12 + 0.12 * k);
    made++;
  }
  return {
    mesh,
    /** Whom a cut strikes: fn(at, a, b, dir, k) (main.js). */
    set hit(fn) { hooks.hit = fn; },
    /** What it falls on of itself, if it is before the eye: fn() → a point, or null (main.js). */
    set target(fn) { hooks.target = fn; },
    /** A black cut only laid: its middle, the way it lies, how long (m). Nothing is struck by it here: whoever lays it says what it does. */
    lay(c, along, L) {
      const i = slot++ % MAX;
      aC.array.set([c.x, c.y, c.z, clock], i * 4); aA.array.set([along.x, along.y, along.z, L], i * 4);
      aC.addUpdateRange(i * 4, 4); aA.addUpdateRange(i * 4, 4); aC.needsUpdate = aA.needsUpdate = true;
      for (let q = 0; q < 3; q++) { const t = Math.random() - 0.5, h = Math.random(); fx.spawn({ kind: 3, x: c.x + along.x * L * t, y: c.y + along.y * L * t, z: c.z + along.z * L * t, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, vz: (Math.random() - 0.5) * 4, life: 0.16 + 0.12 * Math.random(), size: [0.22, 0.04], colour: q === 0 ? [0.02, 0.02, 0.03] : [0.6 + h, 1.4 - h, 0.4 + 1.2 * Math.random()] }); }
      made++;
    },
    get on() { return on; }, get shake() { return shake; }, get made() { return made; },
    /** How much is left before it rests, 0 to 1 (for the spell's rim). */
    get charge() { return on ? 1 - held / MOST : 0; },
    hold(down, dt, eye, dir, at) {
      rest = Math.max(0, rest - dt);
      if (!down || rest > 0) { if (on) { on = false; rest = held > 0.6 ? REST : 0.3; } held = 0; next = 0; return; }
      on = true; held += dt; next -= dt;
      // (faster and faster: the gap closes the longer it is held)
      const gap = GAP1 + (GAP0 - GAP1) * Math.exp(-held * QUICKEN), k = Math.max(0.25, gap / GAP0);
      const where = hooks.target?.() ?? at ?? tmp.copy(eye).addScaledVector(dir, 18);
      while (next <= 0) { next += gap; cut(where.clone(), dir.clone().normalize(), k, eye.clone()); }
      if (held > MOST) { on = false; rest = REST; held = 0; }
    },
    update(dt) { clock += dt; now.value = clock; shake = Math.max(0, shake - dt * 4); },
    clear() { held = 0; on = false; rest = 0; aA.array.fill(0); aA.clearUpdateRanges(); aA.needsUpdate = true; },
  };
}
