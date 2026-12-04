// Doom: a hole opened in the sky over a place, held open, and shut.
//
// It is a spell like the rest, and not a thing that is watched. Held, a red hole opens high over the place looked at
// and grows; the day goes to blood under it; and for as long as it is held it takes what stands under it: the grass
// leans to it, what is built comes apart and goes up into it stone by stone, and whoever is fought and stands there
// is drawn up toward it and ground. Let go (or held to its end), it shuts: what it took is thrown back out of it and
// comes down over the place, and whoever stood under it is thrown. Whoever cast it stands where they stood, sees it
// from where they are, and may walk while they hold it. Then it waits, as the great spells do.
//
// (The game this one was made from has a Doom that is a scene: a word said, an answer, the eye taken, and everything
// gone into the sky, whoever said it too. This is not that one, and has nothing of it but the name and the red.)
//
// What is seen of the hole itself is the page's (page.js `hole`: the black of it, and the light bent round it); its
// red, its ring and its light are drawn here. What it takes of the buildings is ruin.js `moon`, as Blue's bead takes
// them, and `moonBurst` throws them out again.
import * as THREE from 'three';

/** How high over the place it opens (m); how big it opens and how big it gets (m); how long it takes to be that (s). */
const HIGH = 30, R0 = 1.6, R1 = 7.5, GROW = 4.5;
/** How long it can be held (s). How far about the place under it it takes things, at first and at last (m). */
const LAST = 9, REACH0 = 14, REACH1 = 34;
/** How long it takes to shut (s). */
const SHUT = 1.1;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createDoom({ air, world, fx, ruin, scene, heard = null }) {
  const U = air.uniforms, rnd = fx.rnd;
  const say = (what, o) => heard?.(what, o);
  const C = V(0, -999, 0), G = V(), tmp = V();
  // (what it draws the sparks and the dust to: fx.js `attract`)
  const pull = { x: 0, y: 0, z: 0, pull: 0, swirl: 0.5, kill: 1.2, range: 80 };
  const light = { x: 0, y: 0, z: 0, r: 60, c: [2.6, 0.22, 0.12], power: 0 };

  // ---- its ring: a red corona about the black of it, that turns and flickers; always facing whoever looks ----
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uShut: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP; uniform float uT; uniform float uK; uniform float uShut;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        // (the black of it is at a third of the way out: the page draws that)
        float r = length(vP) * 3.0, a = atan(vP.y, vP.x);
        float tongues = n(vec2(a * 5.0 + uT * 0.7, r * 2.2 - uT * 1.9)) * 0.65 + n(vec2(a * 11.0 - uT * 1.3, r * 4.0 - uT * 3.1)) * 0.35;
        float edge = smoothstep(0.96, 1.04, r), out1 = 1.0 - smoothstep(1.0, 1.5 + 1.3 * tongues, r);
        float rim = exp(-pow((r - 1.04) / 0.07, 2.0));
        float glow = edge * out1 * (0.35 + 0.9 * tongues) + rim * 1.6 + exp(-max(r - 1.0, 0.0) * 1.6) * 0.16 * edge;
        vec3 col = mix(vec3(1.0, 0.07, 0.03), vec3(1.0, 0.5, 0.28), rim * 0.8) * glow * uK * (1.0 + 2.5 * uShut);
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  ring.frustumCulled = false; ring.visible = false; ring.renderOrder = 6; scene.add(ring);

  let phase = 'idle', t = 0, k = 0, R = 0, reach = 0, shake = 0, white = 0, kick = 0, dark = 0, power = 0, held = 0, shockR = 0, shockP = 0, took = 0;

  const api = {
    get phase() { return phase; }, get busy() { return phase !== 'idle'; },
    /** Whoever cast it is not held by it: they walk, look, and may let go when they will. */
    get locked() { return false; },
    get centre() { return C; }, get ground() { return G; }, get radius() { return R; },
    /** How far about the place under it it takes things now (m). */
    get reach() { return reach; },
    /** How far open, 0 to 1; and how long it has been held of how long it may be. */
    get heat() { return phase === 'open' ? Math.max(k, held / LAST) : 0; }, get grown() { return k; },
    /** How hard it has hold of what is under it, 0 to 1 (nothing once it is shutting). */
    get grip() { return phase === 'open' ? 0.35 + 0.65 * k : 0; },
    /** For the page: how plainly the hole is seen and how far it smears what is round it; how dark the day is; the rest as the other great spells have them. */
    get power() { return power; }, get blur() { return 0.1 * power; }, get dark() { return dark; },
    get shake() { return shake; }, get white() { return white; }, get kick() { return kick; }, get fov() { return 3.5 * power; },
    get shockR() { return shockR; }, get shockP() { return shockP; }, get shockAt() { return C; },
    /** How many pieces of what is built it has. */
    get took() { return took; },
    light,
    get state() { return { phase, t: +t.toFixed(2), k: +k.toFixed(2), R: +R.toFixed(1), reach: +reach.toFixed(1), took, C: C.toArray().map((v) => +v.toFixed(1)) }; },

    /** Opened over a place on the ground. */
    begin(place) {
      if (phase !== 'idle') return false;
      G.copy(place); G.y = world.ground(G.x, G.z);
      C.set(G.x, G.y + HIGH, G.z);
      phase = 'open'; t = 0; held = 0; k = 0; R = R0; reach = REACH0; took = 0; shockP = 0; white = 0.35;
      ring.visible = true;
      say('doomOpen', { x: C.x, y: C.y, z: C.z });
      return true;
    },
    /** Held on, a frame more. Says when it has been held as long as it can be. */
    hold(dt) { if (phase !== 'open') return true; held += dt; return held >= LAST; },
    /** Let go: it shuts, and what it took comes back out of it. */
    release() {
      if (phase !== 'open') return;
      phase = 'shut'; t = 0; white = 0.5 + 0.4 * k; shake = Math.max(shake, 0.5 + 0.5 * k); kick = 1.2;
      shockR = R; shockP = 1;
      ruin?.moonBurst?.(C, 16 + 10 * k, 1);
      // (a ring of red goes out from it, and embers down)
      for (let i = 0, n = 90 + 160 * k; i < n; i++) { const a = Math.random() * 6.283, up = rnd(0.5), sp = 14 + 30 * Math.random(); fx.spawn({ kind: 1, x: C.x + Math.cos(a) * R, y: C.y + up * R, z: C.z + Math.sin(a) * R, vx: Math.cos(a) * sp, vy: up * sp * 0.6 - 4, vz: Math.sin(a) * sp, life: 0.9 + 1.4 * Math.random(), size: [0.07, 0.02], colour: [1, 0.2, 0.08], grav: -7, drag: 0.6 }); }
      fx.spawn({ kind: 6, x: C.x, y: C.y, z: C.z, life: 0.5, size: [R * 3, R * 16], colour: [1, 0.25, 0.12], alpha: 0.9 });
      say('doomShut', { x: C.x, y: C.y, z: C.z, k });
    },
    /** It comes to nothing, at once (the world is being put back). */
    clear() {
      if (phase === 'open') ruin?.moonBurst?.(C, 0);
      phase = 'idle'; ring.visible = false; power = 0; dark = 0; shake = 0; white = 0; kick = 0; shockP = 0; light.power = 0; pull.pull = 0;
      if (fx.attract === pull) fx.attract = null;
    },
    update(dt, realDt, camera) {
      white = Math.max(0, white - realDt * 1.6); kick = Math.max(0, kick - realDt * 3); shake *= Math.exp(-realDt * 3.2);
      if (shockP > 0) { shockR += dt * 70; shockP = Math.max(0, shockP - dt * 0.9); }
      if (phase === 'idle') { if (dark > 0) dark = Math.max(0, dark - realDt * 1.5); if (power > 0) power = Math.max(0, power - realDt * 3); light.power = Math.max(0, light.power - realDt * 3); return; }
      t += dt;
      const now = U.uNow.value;
      if (phase === 'open') {
        k = sstep(0, GROW, t); R = R0 + (R1 - R0) * k; reach = REACH0 + (REACH1 - REACH0) * k;
        power = Math.min(1, power + realDt * 2.5); dark = Math.min(0.78, dark + realDt * 0.9);
        shake = Math.max(shake, 0.05 + 0.13 * k);
        // (what is built under it goes up into it: the nearest first, faster the longer it is open; nothing of it is kept in sight)
        took = ruin?.moon?.(C, R * 0.45, [0, 1, 0, now * 0.7], G, reach, 0.22 + 0.75 * k, dt, false, 1, 0) ?? 0;
        // (the grass leans to it, and what is in the air goes to it)
        U.uHole.value.set(C.x, C.y, C.z, 0.5 + 0.9 * k);
        Object.assign(pull, { x: C.x, y: C.y, z: C.z, pull: 26 + 40 * k }); if (!fx.attract) fx.attract = pull;
        // (dust and red sparks, taken up from the ground under it)
        for (let i = 0, n = Math.floor((10 + 26 * k) * dt * 6 + Math.random()); i < n; i++) {
          const a = Math.random() * 6.283, d = reach * Math.sqrt(Math.random()), x = G.x + Math.cos(a) * d, z = G.z + Math.sin(a) * d, y = world.ground(x, z);
          if (Math.random() < 0.6) fx.spawn({ kind: 1, x, y: y + 0.3, z, vx: rnd(1.5), vy: 5 + 9 * Math.random(), vz: rnd(1.5), life: 1.6 + 1.6 * Math.random(), size: [0.05, 0.015], colour: [1, 0.16, 0.07], grav: 3, drag: 0.2 });
          else fx.spawn({ kind: 2, x, y: y + 0.4, z, vx: rnd(1), vy: 3 + 4 * Math.random(), vz: rnd(1), life: 2.2 + 1.5 * Math.random(), size: [0.8, 2.6], colour: [0.2, 0.05, 0.05], alpha: 0.3, grav: 2 });
        }
      } else {
        // shutting: it closes on itself, and the day comes back
        const u = Math.min(1, t / SHUT);
        R = (R0 + (R1 - R0) * k) * (1 - u) ** 2; power = 1 - u; dark = Math.max(0, dark - realDt * 0.9);
        U.uHole.value.w = 0; pull.pull = 0; if (fx.attract === pull) fx.attract = null;
        if (u >= 1) { phase = 'idle'; ring.visible = false; power = 0; }
      }
      // (its ring, facing whoever looks, three times as far across as the black of it)
      ring.position.copy(C); if (camera) ring.quaternion.copy(camera.quaternion); ring.scale.setScalar(Math.max(0.01, R * 3));
      ring.material.uniforms.uT.value = now; ring.material.uniforms.uK.value = phase === 'open' ? Math.min(1, t * 2) : 1 - Math.min(1, t / SHUT); ring.material.uniforms.uShut.value = phase === 'shut' ? 1 - Math.min(1, t / SHUT) : 0;
      Object.assign(light, { x: C.x, y: C.y - R, z: C.z, r: 40 + 50 * k, power: (0.5 + 0.9 * k) * power * (0.9 + 0.1 * Math.sin(now * 17)) });
      void tmp;
    },
  };
  return api;
}
