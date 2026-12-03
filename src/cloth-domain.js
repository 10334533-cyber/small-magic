// (What was the Domain, before the parent's Shrine took its place: kept for Takako Uro's Cloth of the Sky alone, its
// third kind, cast here by domain.js. Its first two are the parent's now.)
// Domain Expansion: a world of one's own, laid over this one.
//
// Held, the staff gathers it: a dark ring is written round their feet and the motes of it turn there. While it is
// held, the key of another spell says whose domain it is (DOMAINS): let go without one, and it comes to nothing.
//   Cleave (9)  the Shrine. A dome of dark crimson rises from where they stand and closes over everything near; the
//               day goes red and black. For some seconds everything inside it is cut, over and over: every second
//               second or so a great Cleave where they look (cleave.js `strike`), with all of the Cleave's instant
//               (its impact frames, the world parted along the line, its circle round the view and its rings) in the
//               Shrine's black and red; and nothing else, no small cuts. A great circle of runes lies on the ground
//               under it all the while (spells.js). Then the dome falls away.
import * as THREE from 'three';
import { AIR } from './air.js';

/** Which spell's key makes which domain. */
// (chosen by the key held with it: 1, the Shrine as it first was, its great Cleaves only, each with its whole instant, slower and
// heavier; 2, as it is now, its cuts beyond number)
// (3, Sky Manipulation's: Takako Uro's Cloth of the Sky, raised here and worked by cloth.js: no dome, no cuts)
export const OLD_DOMAINS = { earth: { kind: 'classic', name: 'Malevolent Shrine (first)', n: 1 }, barrier: { kind: 'shrine', name: 'Malevolent Shrine', n: 2 }, sky: { kind: 'cloth', name: 'Cloth of the Sky', n: 3 } };
/** The dome's radius (m); how long it takes to rise, how long it stands, how long it takes to fall (s). */
/** How wide it is: so wide unless changed (Domain held, and the wheel), between these. */
const R0 = 48, R_MIN = 20, R_MAX = 120;
const RISE = 1.1, LIVE = 7, LIVE_CLOTH = 12, FALL = 0.9, CUTS = 110, POOL = 3072, CUT_LIFE = 0.28;
/** The Shrine's slashes, a hundred to each great Cleave there was (s⁻¹), and how long each is (m). */
const SLASHES = 2600, SLASH_LEN = [2, 6];
/** What a slash takes from whom it crosses; how many of them are aimed through someone (the rest anywhere). */
const SLASH_DMG = 1, AIMED = 0.006;

/** How long between the Shrine's Cleaves (s of real time; the first comes as the dome closes); how wide each is (radians each side of what it is aimed at). */
/** The two kinds of the Shrine's cuts: a true Cleave where they look, with its instant, every STRIKE seconds; and
 * everywhere, every SLICE seconds, a cut as the Cleave's that only cuts (cleave.slice: nothing stops), drawn as a
 * line. How wide each is (radians each side), and how far from its mark a slice is made from (m). */
const STRIKE = 0.38, SLICE = 0.16, SPAN = [0.22, 0.42], SLICE_SPAN = [0.25, 0.4], NEAR = 3.5;

export function createClothDomain({ air, world, fx, ruin, scene, camera, cleave, heard, strikes = true }) {
  let R = R0;
  const U = air.uniforms, rnd = fx.rnd, shared = () => Object.fromEntries(Object.keys(U).map((k) => [k, U[k]]));
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

  // --- the dome: dark crimson, seen through, brighter at its foot and where it is seen edge-on ---
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { ...shared(), uOn: { value: 0 }, uFlash: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vL; varying vec3 vW; varying vec3 vN;
      void main() { vL = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: AIR + /* glsl */ `
      uniform float uOn; uniform float uFlash; varying vec3 vL; varying vec3 vW; varying vec3 vN;
      void main() {
        float edge = 1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW)));
        float foot = 1.0 - smoothstep(0.0, 0.25, vL.y);
        // slow ragged bands of darker and redder over it, as of something moving behind the wall
        float n = aNoise3(vL * 3.0 + vec3(0.0, -uNow * 0.25, 0.0)) * 0.65 + aNoise3(vL * 9.0 + vec3(uNow * 0.4, 0.0, 0.0)) * 0.35;
        vec3 c = mix(vec3(0.12, 0.0, 0.015), vec3(0.9, 0.04, 0.05), smoothstep(0.3, 0.85, n));
        // (and on it, faint, the cuts of it: thin bright lines that come and go)
        vec2 g = vec2(atan(vL.z, vL.x) * 9.0, vL.y * 14.0);
        float sl = abs(fract(g.x * 0.7 + g.y * 0.45 + floor(uNow * 3.0 + aHash(floor(g * 0.5)) * 7.0) * 0.37) - 0.5);
        c += vec3(0.9, 0.12, 0.08) * smoothstep(0.03, 0.0, sl) * step(0.9, aHash(floor(g * 0.5) + floor(uNow * 4.0)));
        c += vec3(2.6, 0.2, 0.08) * (pow(edge, 3.0) * 0.9 + foot * 1.2) + vec3(2.4, 0.6, 0.5) * uFlash;
        float a = (0.32 + 0.3 * pow(edge, 2.0) + 0.25 * foot) * uOn;
        gl_FragColor = vec4(c, a);
      }`,
  }));
  dome.visible = false; dome.frustumCulled = false; dome.renderOrder = 8;
  scene.add(dome);

  // --- the cuts: thin lines, drawn out from one end in an instant, white-hot in the middle and red at their edges ---
  const cg = new THREE.InstancedBufferGeometry();
  // (a strip of a dozen pieces along it, so that it can be drawn thin at its ends and broad in its middle: a quad of
  // its two ends alone was nothing wide anywhere, and not one cut was ever seen)
  { const pos = [], idx = [], N = 12; for (let i = 0; i <= N; i++) pos.push(i / N, -1, 0, i / N, 1, 0); for (let i = 0; i < N; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 1); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setIndex(idx); }
  const aA = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), aB = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 3), 3), aT = new THREE.InstancedBufferAttribute(new Float32Array(POOL * 2), 2), aW = new THREE.InstancedBufferAttribute(new Float32Array(POOL).fill(1), 1), aK = new THREE.InstancedBufferAttribute(new Float32Array(POOL), 1);
  for (const a of [aA, aB, aT, aW, aK]) a.setUsage(THREE.DynamicDrawUsage);
  cg.setAttribute('aA', aA); cg.setAttribute('aB', aB); cg.setAttribute('aT', aT); cg.setAttribute('aW', aW); cg.setAttribute('aK', aK);
  cg.instanceCount = POOL;
  const cuts = new THREE.Mesh(cg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uNowCut: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec3 aA; attribute vec3 aB; attribute vec2 aT; attribute float aW; attribute float aK; uniform float uNowCut; varying float vY; varying float vOn; varying float vX; varying float vK;
      void main() {
        float age = uNowCut - aT.x, u = age / aT.y;
        // (drawn out from its first end in a few hundredths of a second; then thinning to nothing)
        float head = clamp(age / 0.035, 0.0, 1.0), on = step(0.0, age) * (1.0 - smoothstep(0.35, 1.0, u)) * step(u, 1.0);
        // (an empty place, written -99 when all was put away, is nothing)
        on *= step(-50.0, aT.x) * step(0.0, aT.y);
        vec3 p = mix(aA, aA + (aB - aA) * head, position.x);
        vec3 across = normalize(cross(aB - aA + 1e-4, cameraPosition - p));
        // (a blade's line, not a lens: thin, drawn to a point at either end)
        float w = aW * (0.022 + 0.0022 * distance(cameraPosition, p)) * pow(sin(3.14159 * position.x), 1.8) * (1.0 + 0.8 * (1.0 - smoothstep(0.0, 0.3, u)));
        p += across * position.y * w * on;
        vY = position.y; vOn = on; vX = position.x; vK = aK;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying float vY; varying float vOn; varying float vX; varying float vK;
      // (red hot at its heart, and edged in black, so that it is read against the day as well as against the dark)
      void main() {
        float k = 1.0 - abs(vY); if (vOn <= 0.0) discard;
        // three palettes: red edged in black; white-hot edged in red; black edged in red, a gash of night
        vec3 red = mix(vec3(0.015, 0.0, 0.004), vec3(3.2, 0.12, 0.06), smoothstep(0.35, 0.7, k)) + vec3(2.0, 0.5, 0.35) * pow(k, 8.0);
        vec3 white = mix(vec3(1.4, 0.06, 0.04), vec3(3.4, 3.2, 3.1), smoothstep(0.45, 0.8, k));
        vec3 black = mix(vec3(2.2, 0.08, 0.05), vec3(0.01, 0.0, 0.0), smoothstep(0.3, 0.6, k));
        vec3 c = vK < 0.5 ? red : vK < 1.5 ? white : black;
        gl_FragColor = vec4(c, smoothstep(0.0, 0.25, k) * vOn);
      }`,
  }));
  cuts.frustumCulled = false; cuts.visible = false; cuts.renderOrder = 10;
  scene.add(cuts);

  const C = V(), tmp = V(), A = V(), B = V(), D = V(), D2 = V(), struck = V();
  const hooks = { victims: null };
  // (asked once a frame: whoever may be hurt; the trees in the dome, once a second)
  let cutHeardAt = -9, frameVictims = [], domeTrees = [], treesAt = -9;
  const light = { x: 0, y: -999, z: 0, r: 1, c: [1, 1, 1], power: 0 };
  let phase = 'idle', kind = null, since = 0, real = 0, choosing = 0, next = 0, clock = 0, made = 0, lastCut = -99, gashes = 0, cool = 0, slashedAt = 0;
  let dark = 0, white = 0, shake = 0, fov = 0, flash = 0, nextStrike = 0, nextSlice = 0, struckN = 0, chosen = null;
  const fwd = V(), aimAt = V(), d0 = V(), d1 = V(), across = V();
  aT.array.fill(-99); for (let i = 0; i < POOL; i++) aT.array[i * 2 + 1] = CUT_LIFE;

  /**
   * One of the Shrine's Cleaves: a true Cleave from the eye, across something in the dome that is before it (a block,
   * a tree, else anywhere in it ahead), reaching no further than the dome. Says whether it went.
   */
  /** A true Cleave from the eye, across something in the dome before it (else anywhere ahead in it), with all of its instant and its circles, in black and red. Says whether it went. */
  function strike(eye) {
    if (!cleave || cleave.phase !== 'idle') return false;
    camera.getWorldDirection(fwd);
    // (the first Shrine's: where they look, as their own Cleave would go, as strong, as far)
    if (kind === 'classic') {
      across.crossVectors(fwd, V(0, 1, 0)).normalize().applyAxisAngle(fwd, Math.random() * Math.PI);
      const h = Math.tan(SPAN[0] + (SPAN[1] - SPAN[0]) * Math.random());
      d0.copy(fwd).addScaledVector(across, -h).normalize(); d1.copy(fwd).addScaledVector(across, h).normalize();
      cleave.strike(eye.clone(), d0, d1, { by: 'shrine', red: 1, circle: true, after: true, hold: false });
      struckN++;
      return true;
    }
    let ok = false;
    for (let n = 0; n < 14 && !ok; n++) {
      aim(aimAt);
      tmp.copy(aimAt).sub(eye);
      const d = tmp.length();
      ok = d > 4 && d < R * 2 && tmp.normalize().dot(fwd) > Math.cos(0.5);
    }
    if (!ok) { tmp.copy(fwd).applyAxisAngle(V(0, 1, 0), rnd(0.35)); tmp.y += rnd(0.2) - 0.12; tmp.normalize(); }
    across.crossVectors(tmp, V(0, 1, 0)).normalize().applyAxisAngle(tmp, Math.random() * Math.PI);
    const h = Math.tan(SPAN[0] + (SPAN[1] - SPAN[0]) * Math.random());
    d0.copy(tmp).addScaledVector(across, -h).normalize(); d1.copy(tmp).addScaledVector(across, h).normalize();
    // (no slowing of the world after it: with one every second the world would never be at its own pace)
    // (the first Shrine's: each with the whole of its instant, the world stopped for it and slow after; now's: quick, the world going on)
    cleave.strike(eye.clone(), d0, d1, { by: 'shrine', reach: R * 1.6, red: 1, circle: true, after: false, pace: 4, stops: false, hold: false });
    struckN++;
    return true;
  }

  /** A slice, at anything in the dome wherever it is: from close by, a way of its own; it cuts, and is drawn as a long line. */
  function slice() {
    if (!cleave?.slice) return false;
    aim(aimAt);
    const a = Math.random() * 6.283;
    tmp.set(Math.cos(a), rnd(0.45), Math.sin(a)).normalize();
    const from = aimAt.clone().addScaledVector(tmp, -NEAR);
    // (never from under the ground)
    from.y = Math.max(from.y, Math.max(world.ground(from.x, from.z), world.water) + 0.6);
    // (across it, at a slant of its own: never two alike)
    across.crossVectors(tmp, V(0, 1, 0)).normalize().applyAxisAngle(tmp, Math.random() * Math.PI);
    const h = Math.tan(SLICE_SPAN[0] + (SLICE_SPAN[1] - SLICE_SPAN[0]) * Math.random());
    d0.copy(tmp).addScaledVector(across, -h).normalize(); d1.copy(tmp).addScaledVector(across, h).normalize();
    const r = cleave.slice(from, d0, d1, NEAR * 2.4);
    // (seen as a line from end to end of it, where it passed its mark)
    A.copy(from).addScaledVector(d0, NEAR * 1.15); B.copy(from).addScaledVector(d1, NEAR * 1.15);
    cut(A, B, false, 2);
    if (r && r.welds + r.pieces > 3) heard?.('domain', { what: 'hit', n: r.welds + r.pieces });
    return true;
  }

  /** What one cut wrote, at i, is all of the lists that is sent to the card (not every list whole, a hundred times a second). */
  const sent = (i) => { for (const [at, n] of [[aA, 3], [aB, 3], [aT, 2], [aW, 1], [aK, 1]]) { at.addUpdateRange(i * n, n); at.needsUpdate = true; } };
  /** One cut, from a to b. */
  function cut(a, b, slash = true, thick = 1) {
    const i = made++ % POOL; lastCut = clock;
    aA.array.set([a.x, a.y, a.z], i * 3); aB.array.set([b.x, b.y, b.z], i * 3); aT.array[i * 2] = clock; aT.array[i * 2 + 1] = CUT_LIFE * (0.7 + 0.6 * Math.random());
    // what it crosses comes apart
    aW.array[i] = thick;
    // (whoever it passes through is hurt)
    if (thick < 1.5) for (const v of frameVictims) { const ab = tmp.copy(b).sub(a), t = Math.max(0, Math.min(1, D2.copy(v.p).sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq()))); if (D2.copy(a).addScaledVector(ab, t).distanceTo(v.p) < 0.9) v.hurt(SLASH_DMG); }
    const pick = Math.random(); aK.array[i] = pick < 0.5 ? 0 : pick < 0.8 ? 1 : 2; sent(i);
    const hit = slash && ruin ? ruin.slash(a, b, 0.35, 4 + 4 * Math.random()) : 0;
    // sparks off it, and dust where it met something
    tmp.copy(a).lerp(b, Math.random());
    if (Math.random() < 0.05) for (let q = 0; q < 2; q++) fx.spawn({ kind: 1, x: tmp.x, y: tmp.y, z: tmp.z, vx: rnd(5), vy: rnd(5), vz: rnd(5), life: 0.2 + 0.2 * Math.random(), size: [0.05, 0.012], colour: Math.random() < 0.5 ? [1, 0.25, 0.12] : [1, 0.9, 0.85], drag: 2 });
    if (hit && Math.random() < 0.3) for (let q = 0; q < 1; q++) fx.spawn({ kind: 2, x: tmp.x + rnd(0.6), y: tmp.y, z: tmp.z + rnd(0.6), vx: rnd(1), vy: 0.6 + Math.random(), vz: rnd(1), life: 1 + Math.random(), size: [0.4, 1.6], colour: [0.75, 0.68, 0.62], alpha: 0.3, drag: 1 });
    // where it runs into the ground, the turf is scored (a few times a second, no more: each is the ground laid again)
    const ga = world.ground(a.x, a.z), gb = world.ground(b.x, b.z);
    if (world.digs && (a.y < ga + 0.15 || b.y < gb + 0.15) && gashes > 0 && Math.max(ga, gb) > world.water) {
      gashes--;
      world.gash([[a.x, a.z], [b.x, b.z]], 0.3, 0.75, { lip: 0.08, small: 2, later: true, relay: false });
      for (let q = 0; q < 10; q++) { const t = Math.random(), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; fx.spawn({ kind: 4, x, y: world.ground(x, z) + 0.2, z, vx: rnd(2), vy: 1.5 + 2 * Math.random(), vz: rnd(2), life: 1 + Math.random(), size: [0.07, 0.07], colour: [0.3, 0.62, 0.12], grav: -5, drag: 0.8, rot: Math.random() * 6.283, spin: rnd(9) }); }
    }
    if (hit > 3 && clock - slashedAt > 0.12) { slashedAt = clock; heard?.('domain', { what: 'hit', n: hit }); }
    if (clock - cutHeardAt > 0.08) { cutHeardAt = clock; heard?.('domain', { what: 'cut', p: tmp.clone() }); }
    return hit;
  }

  /** Somewhere in the dome to cut: at a block or a tree, more often than not, else anywhere in it, never at their feet. */
  function aim(out) {
    const r = Math.random();
    if (r < 0.5 && ruin) { const p = ruin.someNear(C, R * 0.92); if (p) return out.set(p.x + rnd(0.6), p.y + rnd(0.6), p.z + rnd(0.6)); }
    if (r < 0.65) { const ts = domeTrees.length || clock - treesAt < 1 ? domeTrees : world.trees.filter((t, k) => k && !t.gone && Math.hypot(t.x - C.x, t.z - C.z) < R * 0.9); if (ts.length) { const t = ts[Math.floor(Math.random() * ts.length)]; return out.set(t.x + rnd(0.5), t.y + 0.5 + Math.random() * Math.min(6, t.h ?? 6), t.z + rnd(0.5)); } }
    for (let n = 0; n < 8; n++) {
      const a = Math.random() * 6.283, d = 3 + (R * 0.9 - 3) * Math.sqrt(Math.random()), x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d;
      out.set(x, Math.max(world.ground(x, z), world.water) + 0.1 + Math.random() * Math.random() * 7, z);
      if (Math.hypot(x - C.x, z - C.z) > 3) return out;
    }
    return out;
  }

  function start(k, feet) {
    kind = k; phase = 'rise'; since = 0; real = 0; next = 0; gashes = 0; nextStrike = 0; nextSlice = 0.2; struckN = 0;
    C.copy(feet); C.y = Math.max(world.ground(C.x, C.z), world.water);
    heard?.('domain', { what: 'expand', kind });
    const cloth = k === 'cloth';
    for (let i = 0; i < 160; i++) { const a = Math.random() * 6.283, s = 8 + 20 * Math.random(); fx.spawn({ kind: 1, x: C.x, y: C.y + 0.5, z: C.z, vx: Math.cos(a) * s, vy: rnd(3), vz: Math.sin(a) * s, life: 0.5 + 0.5 * Math.random(), size: [0.08, 0.02], colour: cloth ? [1.2 + rnd(0.4), 1.3, 1.7] : [1, 0.15, 0.08], drag: 1.5 }); }
  }

  const api = {
    /** idle, choose (held, waiting for whose domain), rise, live, fall. */
    get phase() { return phase; },
    get busy() { return phase !== 'idle'; },
    /** How it shows on the spell's rim: pulsing while it waits, full while it stands. */
    get charge() { return phase === 'choose' ? 0.5 + 0.5 * Math.sin(choosing * 6) ** 2 : phase === 'rise' || phase === 'live' ? 1 : 0; },
    get centre() { return C; }, get radius() { return R; },
    /** Its size, from the next (or this one, as it stands): between 10 and 60 m. */
    get size() { return R; }, set size(v) { R = Math.max(R_MIN, Math.min(R_MAX, v)); },
    /** Who its cuts hurt: fn() gives [{ p (their middle), hurt(n) }]. */
    set victims(fn) { hooks.victims = fn; }, get kind() { return kind; },
    /** A cut only seen, from a to b, as the domain's are drawn (no harm, nothing cut): so thick, so long lived. */
    mark(a, b, thick = 1, life = CUT_LIFE) {
      const i = made++ % POOL; lastCut = clock;
      aA.array.set([a.x, a.y, a.z], i * 3); aB.array.set([b.x, b.y, b.z], i * 3); aT.array[i * 2] = clock; aT.array[i * 2 + 1] = life * (0.7 + 0.6 * Math.random());
      aW.array[i] = thick; const pick = Math.random(); aK.array[i] = pick < 0.5 ? 0 : pick < 0.8 ? 1 : 2;
      sent(i); cuts.visible = true;
    },
    /** What the tip under the view says while it waits. */
    get tip() { return Object.entries(DOMAINS).map(([, d]) => `${d.n}: ${d.name}`).join('   '); },
    light,
    /** For the page and the eye. */
    /** How many cuts have been made (for looking into it). */
    get made() { return made; },
    get dark() { return dark; }, get white() { return white; }, get shake() { return shake; }, get fov() { return fov; },
    /** Each frame while it is the spell in hand: the button, and where they stand. */
    hold(down, feet, dt) {
      cool = Math.max(0, cool - dt);
      if (phase === 'idle' && down && cool <= 0) { phase = 'choose'; choosing = 0; chosen = null; C.copy(feet); heard?.('domain', { what: 'gather' }); }
      if (phase === 'choose') {
        if (!down) { phase = 'idle'; cool = 0.3; heard?.('domain', { what: 'none' }); return; }
        C.copy(feet); choosing += dt;
        if (chosen) start(chosen, feet);
      }
    },
    /**
     * Another spell's key, while it is held. Says whether it was taken (it always is while it waits: the spell in hand
     * is not changed by it). A spell with no domain is only refused.
     */
    choose(key) {
      if (phase !== 'choose') return false;
      if (DOMAINS[key]) chosen = DOMAINS[key].kind; else heard?.('domain', { what: 'none' });
      return true;
    },
    /** Called at once, with no waiting on a key (another's domain: rival.js), over where they stand. */
    cast(kind, feet) { if (phase !== 'idle') return false; start(kind, feet); return true; },
    /** Put away (another spell taken up): only while it waits. One that stands goes on. */
    cancel() { if (phase === 'choose') { phase = 'idle'; cool = 0.3; } },
    clear() { phase = 'idle'; kind = null; dark = 0; white = 0; shake = 0; fov = 0; light.power = 0; dome.visible = false; cuts.visible = false; aT.array.fill(-99); aT.clearUpdateRanges(); aT.needsUpdate = true; },
    /** `held`: the spell of time has the world (stopped, or going back): the domain is stopped with it, on every clock. */
    update(dt, realDt, eye, held = false) {
      if (held) { dt = 0; realDt = 0; }
      clock += dt; cuts.material.uniforms.uNowCut.value = clock;
      shake = 0; light.power = 0;
      flash = Math.max(0, flash - realDt * 6);
      white = Math.max(0, white - realDt * 3);
      fov += (0 - fov) * Math.min(1, realDt * 4);
      let wantDark = 0, on = 0;
      if (phase === 'choose') {
        // the motes of it turning round their feet, and a dark light
        const n = 60 * realDt;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const a = Math.random() * 6.283, r = 1.2 + 0.8 * Math.random(); fx.spawn({ kind: 3, x: C.x + Math.cos(a) * r, y: C.y + 0.1 + Math.random() * 1.8, z: C.z + Math.sin(a) * r, vx: -Math.sin(a) * 2.5, vy: 0.4, vz: Math.cos(a) * 2.5, life: 0.5, size: [0.09, 0.03], colour: Math.random() < 0.6 ? [1, 0.12, 0.08] : [0.2, 0.02, 0.04] }); }
        wantDark = 0.25;
        Object.assign(light, { x: C.x, y: C.y + 1.5, z: C.z, r: 8, c: [1.6, 0.2, 0.1], power: 0.5 });
      } else if (phase === 'rise' || phase === 'live' || phase === 'fall') {
        since += dt; real += realDt;
        let size = 1;
        if (phase === 'rise') {
          const u = Math.min(1, since / RISE);
          size = 1 - (1 - u) ** 3; on = Math.min(1, u * 3);
          shake = 0.5 * (1 - u) + 0.15; fov = Math.min(fov, -4 * (1 - u));
          // (the ground shakes, dust runs out ahead of its foot)
          const n = 140 * dt;
          for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const a = Math.random() * 6.283, x = C.x + Math.cos(a) * R * size, z = C.z + Math.sin(a) * R * size; fx.spawn({ kind: 2, x, y: world.ground(x, z) + 0.3, z, vx: Math.cos(a) * 6, vy: 1 + Math.random(), vz: Math.sin(a) * 6, life: 1.2, size: [0.8, 3], colour: kind === 'cloth' ? [0.75, 0.8, 0.95] : [0.3, 0.06, 0.06], alpha: 0.35, drag: 1.2 }); }
          if (u >= 1) { phase = 'live'; since = 0; real = 0; flash = 1; shake = 1; }
        } else if (phase === 'live') {
          on = 1;
          // slashes, a hundred for every great Cleave, everywhere in the dome, from every side, half of them before the eye; one in twelve cuts what it crosses
          next -= realDt; gashes = Math.min(30, gashes + realDt * 80);
          frameVictims = hooks.victims?.() ?? [];
          if (clock - treesAt > 1) { treesAt = clock; domeTrees = world.trees.filter((t, k) => k && !t.gone && Math.hypot(t.x - C.x, t.z - C.z) < R * 0.9); }
          while (kind !== 'classic' && kind !== 'cloth' && next <= 0) {
            next += 1 / SLASHES;
            const vs = frameVictims;
            if (vs.length && Math.random() < AIMED) { const v = vs[Math.floor(Math.random() * vs.length)]; A.copy(v.p).add(tmp.set(rnd(0.6), rnd(0.6), rnd(0.6))); }
            // (a third of them run along the ground, and score it)
            else if (Math.random() < 0.33) { const a = Math.random() * 6.283, d = 2 + (R * 0.9 - 2) * Math.sqrt(Math.random()), x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d; A.set(x, world.ground(x, z) - 0.2, z); }
            else if (Math.random() < 0.5) { camera.getWorldDirection(fwd); A.copy(camera.position).addScaledVector(fwd, 4 + 16 * Math.random()).add(tmp.set(rnd(7), rnd(3.5), rnd(7))); } else aim(A);
            D.set(rnd(1), rnd(0.6), rnd(1)).normalize();
            const len = SLASH_LEN[0] + (SLASH_LEN[1] - SLASH_LEN[0]) * Math.random();
            B.copy(A).addScaledVector(D, len / 2); A.addScaledVector(D, -len / 2);
            cut(A, B, Math.random() < 0.008, 0.55 + 0.45 * Math.random());
          }
          // and every second or so, a true Cleave (its instant stops the world: the dome is timed by the clock on the wall)
          if (strikes && kind !== 'cloth' && (nextStrike -= realDt) <= 0 && strike(eye)) nextStrike = (kind === 'classic' ? 1.1 : STRIKE) * (0.85 + 0.3 * Math.random());
          shake = Math.max(shake, 0.12);
          if (real >= (kind === 'cloth' ? LIVE_CLOTH : LIVE)) { phase = 'fall'; since = 0; heard?.('domain', { what: 'end' }); }
        } else {
          const u = Math.min(1, since / FALL);
          on = (1 - u) ** 2; size = 1 + 0.08 * u;
          if (u >= 1) { phase = 'idle'; cool = 1.5; kind = null; }
        }
        dome.visible = on > 0.01 && kind !== 'cloth'; dome.position.copy(C); dome.scale.setScalar(Math.max(0.01, R * size));
        dome.material.uniforms.uOn.value = on; dome.material.uniforms.uFlash.value = flash;
        cuts.visible = phase !== 'rise' && kind !== 'cloth';
        wantDark = kind === 'cloth' ? 0 : 0.6 * on;
        Object.assign(light, { x: C.x, y: C.y + 6, z: C.z, r: R * 1.6, c: kind === 'cloth' ? [1.2, 1.3, 1.7] : [2.2, 0.25, 0.12], power: on * (kind === 'cloth' ? 0.3 : 0.5 + 0.5 * flash) });
        const far = Math.max(0, 1 - Math.hypot(C.x - eye.x, C.z - eye.z) / (R * 3));
        shake *= far;
      } else { dome.visible = false; cuts.visible = clock - lastCut < 1; }
      dark += (wantDark - dark) * Math.min(1, realDt * (wantDark > dark ? 4 : 2));
    },
  };
  return api;
}
