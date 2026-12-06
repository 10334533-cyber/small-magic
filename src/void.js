// The Unlimited Void: the Domain's fourth (domain.js), on 4 while the Domain is held.
//
// Asked for by the maker: "nouvelle extention de territoire, unlimited void du coup, visuel espace" (2026-12-06), with
// three pictures: a black disc in deep blue space, a ring of blue-white light turning round it, pale blue smoke drawn
// across behind it, white ink thrown over everything and a few black blots on the ring; and the instant it opens, a
// burst of white with a thin ring of light round it and the dark closing in from every side.
//
// Pressed, 4 calls it; the spell's button says which: let go at once (within CALL) and it is opened for a fifth of a
// second only, and falls (the brief one: whatever was in it is left senseless a while); held on, it stands its LIVE.
// A dome as wide as the Shrine's rises from whoever made it, white-hot as it comes, and they stand in space: no
// floor but a black glass that gives back the ring and the stars, no horizon, the land drained black and cold, motes
// drifting. While it stands, everything hostile in it is given everything at once and can do nothing (void-hold
// below): it stands where it was and shakes, and is slowly harmed. Whoever made it is spared, and anything touching
// them. It ends by cracking along lines of light, and the day comes back through the cracks.
//
// The sky is worked out for each look (the way the eye looks through each point of the dome), so it lies at no
// distance: the disc is as great from wherever in it one stands. Nothing is read from a picture: all of it is noise.
import * as THREE from 'three';
import { AIR } from './air.js';

/** How long the button may be let go after 4 for it to be the brief one (s); how long the brief one stands (s). */
export const CALL = 0.35, BRIEF = 0.2;
/** How long it takes to open (the burst and the dark closing in), to stand, and to crack and fall (s); the brief one's opening and falling. */
const OPEN = 1.0, LIVE = 7, FALL = 1.4, OPEN_BRIEF = 0.3, FALL_BRIEF = 0.6;
/** How wide it is unless changed (m): the Shrine's, and the wheel's bounds. */
const R0 = 48, R_MIN = 20, R_MAX = 120;
/** The disc: how far up the sky its middle is (radians), how wide it is (the tangent of its half-width); everything else about it is in its widths. */
const HOLE_UP = 0.3, HOLE_R = 0.14;

/** The sky of it, for one look `d` (a unit vector). `fine` 0 leaves out what costs most (for what is seen in the floor). */
const SKY = /* glsl */ `
uniform float uVT; uniform vec3 uVHole; uniform vec3 uVU; uniform vec3 uVV; uniform float uVRb; uniform float uVThrow; uniform float uVAge;
float vFbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * aNoise3(p); p = p * 2.07 + 11.3; a *= 0.5; } return s; }
// (an ink blot: a field that is more than t inside the blot; its edge wobbles, and there are holes in it and bays)
float vInk(vec3 q) { float w = aNoise3(q * 0.7 + 3.1); return aNoise3(q + w * 1.7) * 0.62 + aNoise3(q * 2.9 + w) * 0.27 + aNoise3(q * 8.3) * 0.11; }
// (splashes of ink, flat, in cells of a plane q: a round blot with a ragged edge where a cell has one, and a few drops
// thrown off it in a line, smaller as they go. How much of q is under ink, 0 to 1)
float vSplat(vec2 q, float rare) {
  vec2 i = floor(q); float cov = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec2 c = i + vec2(float(x), float(y)); float h = aHash(c);
    if (h < rare) continue;
    vec2 o = c + 0.25 + 0.5 * vec2(aHash(c + 1.3), aHash(c + 2.7)), dv = q - o;
    float r = 0.12 + 0.24 * aHash(c + 5.1), a = atan(dv.y, dv.x);
    float wob = 1.0 + 0.13 * sin(a * 3.0 + h * 30.0) + 0.07 * sin(a * 7.0 + h * 17.0) + 0.025 * sin(a * 17.0 + h * 7.0);
    cov = max(cov, smoothstep(0.012, -0.012, length(dv) - r * wob));
    float ka = h * 40.0;
    for (int k = 0; k < 4; k++) { float fk = float(k), kb = ka + 0.35 * sin(fk * 2.3 + h * 9.0); vec2 so = o + vec2(cos(kb), sin(kb)) * r * (1.35 + 0.55 * fk); cov = max(cov, smoothstep(0.008, -0.008, length(q - so) - r * (0.3 - 0.06 * fk))); }
  }
  return cov;
}
vec3 vStars(vec3 d) {
  vec3 c = vec3(0.0);
  for (int l = 0; l < 2; l++) {
    float k = l == 0 ? 70.0 : 210.0, rare = l == 0 ? 0.94 : 0.86;
    vec3 q = d * k, id = floor(q), f = fract(q) - 0.5;
    float h = aHash3(id + float(l) * 17.0);
    if (h > rare) {
      vec3 o = vec3(aHash3(id + 3.1), aHash3(id + 7.7), aHash3(id + 1.9)) - 0.5;
      float r = length(f - o * 0.6), tw = 0.7 + 0.3 * sin(uVT * (1.3 + 3.0 * h) + h * 50.0);
      c += smoothstep(0.17, 0.0, r) * (h - rare) / (1.0 - rare) * tw * (l == 0 ? 2.2 : 0.9) * mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.9, 0.8), fract(h * 13.0));
    }
  }
  return c;
}
// (a far galaxy: a little spiral, tilted, at g)
vec3 vGalaxy(vec3 d, vec3 g, float size, float tilt, vec3 tint) {
  if (dot(d, g) < 0.985) return vec3(0.0);
  vec3 u = normalize(cross(g, vec3(0.0, 1.0, 0.0))), v = cross(u, g);
  vec2 p = vec2(dot(d, u), dot(d, v)) / size; float cs = cos(tilt), sn = sin(tilt);
  p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y); p.y *= 2.4;
  float r = length(p), a = atan(p.y, p.x), arms = 0.5 + 0.5 * sin(2.0 * a - 5.5 * log(r + 0.04));
  return tint * (exp(-r * r * 30.0) * 1.6 + exp(-r * 4.0) * arms * 0.45 * smoothstep(1.2, 0.2, r));
}
vec3 voidSky(vec3 d, float fine) {
  vec3 hk = vec3(dot(d, uVU), dot(d, uVV), dot(d, uVHole));
  vec2 p = hk.xy / max(hk.z, 0.05); float rr = hk.z > 0.05 ? length(p) / uVRb : 99.0;
  // (what is behind the disc is bent round it: seen as it would be from a little further out)
  vec3 ds = d;
  if (rr > 1.0 && rr < 8.0) { vec2 ps = p * (1.0 - 1.0 / (rr * rr)); ds = normalize(uVHole + uVU * ps.x + uVV * ps.y); }
  // the dark: deep blue, deeper below; a faint cloud over all of it
  vec3 c = mix(vec3(0.0015, 0.003, 0.009), vec3(0.004, 0.009, 0.024), smoothstep(-0.6, 0.7, ds.y));
  c += vec3(0.006, 0.014, 0.035) * aNoise3(ds * 2.2 + 4.0);
  // smoke: a band of it drawn across the sky behind the disc, streaming slowly, in threads
  float hb = dot(ds, uVV) - 0.04, band = exp(-hb * hb / 0.045);
  if (band > 0.01) {
    vec3 q = ds * 2.4 - uVU * (uVT * 0.05);
    float w = aNoise3(q * 1.3 + 5.0), s = fine > 0.5 ? vFbm(q * 2.1 + w * 1.4) : aNoise3(q * 2.1 + w * 1.4) * 0.9;
    float threads = aNoise3(vec3(dot(ds, uVU) * 2.5 - uVT * 0.06, hb * 30.0, 3.0));
    float sm = band * smoothstep(0.32, 0.75, s) * (0.45 + 0.55 * threads);
    c += vec3(0.2, 0.34, 0.52) * sm * 0.55 + vec3(0.012, 0.03, 0.07) * band;
  }
  c += vStars(ds);
  if (fine > 0.5) {
    c += vGalaxy(ds, normalize(vec3(-0.62, 0.55, 0.56)), 0.05, 0.6, vec3(0.55, 0.62, 0.9));
    c += vGalaxy(ds, normalize(vec3(0.7, 0.35, -0.62)), 0.035, -0.9, vec3(0.85, 0.75, 0.95));
    c += vGalaxy(ds, normalize(vec3(0.1, 0.82, 0.57)), 0.03, 2.1, vec3(0.6, 0.8, 1.0));
    // the white patches: ink thrown on it, of every size, in drifts; none on the disc or its ring
    float away = smoothstep(3.3, 4.6, rr), drift = aNoise3(d * 1.1 + 20.0);
    if (away > 0.0) {
      float b = vInk(d * 4.2 + 7.0), t = 0.79 - 0.3 * drift;
      float on = smoothstep(t, t + 0.003, b), glow = smoothstep(t - 0.05, t, b) * (1.0 - on);
      // (and splashes: flat blots with their drops, laid on the sky by its bearing from the disc, so that the one seam
      // where that bearing comes round lies on the disc, where none are)
      vec2 sq = vec2(atan(dot(d, uVU), -dot(d, uVHole)), asin(clamp(dot(d, uVV), -1.0, 1.0)));
      on = max(on, max(vSplat(sq * 2.6 + 4.0, 0.86 - 0.3 * drift), vSplat(sq * 7.0 + 1.0, 0.975 - 0.15 * drift)) * smoothstep(-0.95, -0.7, -abs(sq.y)));
      // (drops thrown off them)
      vec3 dq = d * 46.0, di = floor(dq), df = fract(dq) - 0.5; float dh = aHash3(di + 5.0);
      float drop = step(0.975 - 0.12 * drift, dh) * smoothstep(0.2 + 0.18 * fract(dh * 7.0), 0.15 + 0.18 * fract(dh * 7.0), length(df - (vec3(aHash3(di), aHash3(di + 2.0), aHash3(di + 4.0)) - 0.5) * 0.4)) * step(0.35, drift);
      float lit = 1.1 + 1.1 * smoothstep(0.55, 0.8, drift);
      c = mix(c, vec3(0.86, 0.9, 0.98) * lit, max(on, drop) * away);
      c += vec3(0.35, 0.5, 0.75) * glow * 0.2 * lit * away;
    }
  }
  // the disc, and its ring
  if (hk.z > 0.05 && rr < 4.5) {
    float th = atan(p.y, p.x), lr = log(max(rr, 0.02));
    float sw = th + 2.3 * lr - uVT * 0.2;
    vec3 sq = vec3(cos(sw) * 2.3, sin(sw) * 2.3, rr * 3.2);
    float st = aNoise3(sq * 1.6) * 0.6 + aNoise3(sq * 4.1 + 7.0) * 0.4;
    float fl = fine > 0.5 ? aNoise3(vec3(cos(sw) * 10.0, sin(sw) * 10.0, rr * 16.0)) : 0.5;
    float prof = smoothstep(1.1, 1.28, rr) * (1.0 - smoothstep(1.5, 2.6, rr));
    vec3 rc = mix(vec3(2.2, 2.45, 2.9), vec3(0.1, 0.38, 1.1), smoothstep(1.25, 2.35, rr));
    // (the gap between the ring and the thin one past it is darker than the rest)
    c *= 1.0 - 0.75 * smoothstep(2.3, 2.6, rr) * (1.0 - smoothstep(2.85, 3.05, rr));
    c += rc * prof * (0.3 + 1.0 * st * st + 0.35 * fl);
    c += vec3(0.4, 0.68, 1.4) * exp(-pow((rr - 2.95) / 0.045, 2.0)) * (0.65 + 0.35 * aNoise3(vec3(cos(th) * 7.0, sin(th) * 7.0, uVT * 0.15)));
    c += vec3(0.04, 0.12, 0.34) * exp(-pow((rr - 2.95) / 0.3, 2.0)) * 0.6 + vec3(0.03, 0.09, 0.26) * exp(-max(rr - 1.0, 0.0) * 1.1);
    // a few black blots spattered over the ring, in two drifts
    if (fine > 0.5 && rr > 1.0 && rr < 3.0) {
      float cl = smoothstep(0.4, 0.75, aNoise3(vec3(p / uVRb * 0.5, 9.0)));
      float onb = max(vSplat(p / uVRb * 1.3 + 3.0, 0.93 - 0.5 * cl), vSplat(p / uVRb * 3.6 + 11.0, 0.95 - 0.35 * cl)) * smoothstep(1.0, 1.15, rr);
      c = mix(c, vec3(0.0015, 0.002, 0.004), onb);
    }
    // the disc itself: nothing; and the thin line of light round it
    c *= smoothstep(0.985, 1.0, rr);
    c += vec3(0.9, 1.35, 2.3) * exp(-pow((rr - 1.025) / 0.028, 2.0));
  }
  // what is thrown across the view as it opens: white ink flung out from the disc, going, fading
  if (uVThrow > 0.01 && hk.z > 0.05) {
    vec2 tq = p / uVRb / (0.7 + 3.0 * uVAge);
    float on = max(vSplat(tq * 1.1 + 7.0, 0.8), vSplat(tq * 2.8 + 2.0, 0.88)) * smoothstep(1.3, 1.8, rr);
    c = mix(c, vec3(0.9, 0.93, 1.0) * 1.3, on * uVThrow);
  }
  return c;
}
`;

export function createVoid({ air, world, fx, scene, camera, heard }) {
  let R = R0;
  const U = air.uniforms, rnd = fx.rnd, shared = () => Object.fromEntries(Object.keys(U).map((k) => [k, U[k]]));
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  // (the sky's own, shared by the dome and the floor)
  const sky = { uVT: { value: 0 }, uVHole: { value: V(0, 0, -1) }, uVU: { value: V(1, 0, 0) }, uVV: { value: V(0, 1, 0) }, uVRb: { value: HOLE_R }, uVThrow: { value: 0 }, uVAge: { value: 0 } };

  // --- the dome: the sky of it, from inside and out; white as it comes, the dark closing on it from the edges of the view;
  // cracked along lines of light at its end, and gone a piece at a time ---
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, side: THREE.DoubleSide,
    uniforms: { ...shared(), ...sky, uOn: { value: 0 }, uOpen: { value: 1 }, uCrack: { value: 0 }, uFrom: { value: V(0, 1, 0) }, uBias: { value: 0.3 }, uIn: { value: 1 } },
    vertexShader: /* glsl */ `varying vec3 vL; varying vec3 vW; varying vec3 vN; varying vec4 vClip;
      void main() { vL = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; vClip = gl_Position; }`,
    fragmentShader: AIR + SKY + /* glsl */ `
      uniform float uOn; uniform float uOpen; uniform float uCrack; uniform vec3 uFrom; uniform float uBias; uniform float uIn;
      varying vec3 vL; varying vec3 vW; varying vec3 vN; varying vec4 vClip;
      void main() {
        vec3 d = normalize(vW - cameraPosition);
        vec3 c = voidSky(d, 1.0);
        // (from outside: a window onto it, its edge alight in cold blue)
        if (uIn < 0.5) c += vec3(0.25, 0.55, 1.2) * pow(1.0 - abs(dot(normalize(vN), d)), 3.0);
        // Opening: white, streaked out from the middle of the view; the dark comes in from the edges as ink comes into
        // paper, its front ragged, with a thin line of light along it.
        if (uOpen < 1.0) {
          vec2 n = vClip.xy / vClip.w; float e = length(n * vec2(1.0, 0.62)), a = atan(n.y, n.x);
          float rag = aNoise3(vec3(cos(a) * 2.6, sin(a) * 2.6, uOpen * 1.5)) * 0.32 + aNoise3(vec3(cos(a) * 9.0, sin(a) * 9.0, 2.0)) * 0.12;
          float front = 0.95 - uOpen * 1.2, x = e + rag - front;
          float inked = smoothstep(-0.015, 0.015, x);
          float streak = aNoise3(vec3(cos(a) * 18.0, sin(a) * 18.0, e * 1.5 - uOpen * 6.0));
          vec3 burst = vec3(1.45, 1.55, 1.75) * (0.8 + 0.35 * streak) * (1.0 - 0.75 * smoothstep(0.72, 0.8, streak) * smoothstep(0.15, 0.5, e));
          c = mix(burst, c, inked) + vec3(1.4, 1.9, 2.6) * exp(-x * x / 0.0004) * (1.0 - smoothstep(0.85, 1.0, uOpen));
        }
        float alpha = uOn;
        // Falling: lines of light run along the cracks between its pieces, one piece's after another's; then piece by
        // piece it is gone, and the day is there.
        if (uCrack > 0.0) {
          vec3 q = normalize(vL) * 5.5; q += (vec3(aNoise3(q * 2.2), aNoise3(q * 2.2 + 5.0), aNoise3(q * 2.2 + 9.0)) - 0.5) * 0.45;
          vec3 i0 = floor(q), cell = i0; float f1 = 9.0, f2 = 9.0;
          for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
            vec3 o = i0 + vec3(float(x), float(y), float(z));
            vec3 pt = o + vec3(aHash3(o), aHash3(o + 1.7), aHash3(o + 3.3));
            float dd = length(q - pt);
            if (dd < f1) { f2 = f1; f1 = dd; cell = o; } else if (dd < f2) f2 = dd;
          }
          float e = f2 - f1, r = aHash3(cell + 9.1), near = acos(clamp(dot(normalize(vL), uFrom), -1.0, 1.0)) / 3.1416;
          float order = mix(r, near, uBias);
          float lit = smoothstep(order * 0.5, order * 0.5 + 0.08, uCrack), gone = smoothstep(0.32 + order * 0.58, 0.4 + order * 0.58, uCrack);
          float fork = aNoise3(q * 9.0) * 0.03;
          c += vec3(1.9, 2.4, 3.2) * smoothstep(0.03 + fork, 0.0, e) * lit * (1.0 - gone);
          c += vec3(0.4, 0.65, 1.2) * smoothstep(0.16, 0.0, e) * lit * (1.0 - gone) * 0.35;
          alpha *= 1.0 - gone;
        }
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(c, alpha);
      }`,
  }));
  dome.visible = false; dome.frustumCulled = false; dome.renderOrder = 8;
  scene.add(dome);

  // --- its floor: black glass laid over the land, giving back the sky (the ring and the stars, cold); nothing of it is
  // given to the picture's alpha, so the page puts in it what stands on it as it does for the Shrine's water ---
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 128, 128).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { ...shared(), ...sky, uF: { value: new THREE.Vector4(0, 0, 1, 0) }, uSink: { value: 0 } },
    vertexShader: AIR + /* glsl */ `
      uniform vec4 uF; uniform float uSink; varying vec3 vW;
      float landAt(vec2 xz) { return texture2D(tHeight, (xz - uMap.xy) * uMap.z).r; }
      void main() {
        vec2 xz = uF.xy + position.xz * uF.w; const float e = 1.2;
        float y = (landAt(xz) * 2.0 + landAt(xz + vec2(e, 0.0)) + landAt(xz - vec2(e, 0.0)) + landAt(xz + vec2(0.0, e)) + landAt(xz - vec2(0.0, e))) / 6.0;
        vW = vec3(xz.x, max(y, landAt(xz)) + 0.06 - uSink, xz.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      }`,
    fragmentShader: AIR + SKY + /* glsl */ `
      uniform vec4 uF; varying vec3 vW;
      void main() {
        float r = length(vW.xz - uF.xy) / uF.w; if (r > uF.z) discard;
        if (vW.y < texture2D(tHeight, (vW.xz - uMap.xy) * uMap.z).r - 0.02) discard;
        vec3 Vv = normalize(cameraPosition - vW);
        vec2 sw = vec2(aNoise(vW.xz * 0.5 + uVT * 0.15), aNoise(vW.xz * 0.5 - uVT * 0.12 + 9.0)) - 0.5;
        vec3 N = normalize(vec3(sw.x * 0.05, 1.0, sw.y * 0.05)), Rf = reflect(-Vv, N); Rf.y = abs(Rf.y) + 0.01; Rf = normalize(Rf);
        float fres = 0.1 + 0.9 * pow(1.0 - max(dot(Vv, N), 0.0), 4.0);
        vec3 col = vec3(0.0008, 0.0016, 0.0045) + voidSky(Rf, 0.0) * fres * 0.55;
        // (a breath of the ring's light lying on it, nearest the wall, and a faint edge where it meets the wall)
        col += vec3(0.01, 0.03, 0.08) * smoothstep(0.5, 1.0, r) + vec3(0.2, 0.4, 0.9) * smoothstep(uF.z - 0.012, uF.z, r);
        gl_FragColor = vec4(col, 0.0);
      }`,
  }));
  floor.visible = false; floor.frustumCulled = false;
  scene.add(floor);

  const C = V(), fwd = V(), from = V(0, 1, 0), tmp = V();
  const light = { x: 0, y: -999, z: 0, r: 1, c: [0.5, 0.8, 1.6], power: 0 };
  const du = dome.material.uniforms, fu = floor.material.uniforms;
  let phase = 'idle', brief = false, t = 0, clock = 0, down = false, halved = false, broken = false, epoch = 0;
  let white = 0, shake = 0, fov = 0, grade = 0, within = 0, size = 0, ink = 0, crack = 0, sink = 0;
  const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  // (what stands in it is lit coldly and little, through the dusk the domains share (air.js `uDuskMul`): its own part
  // is taken off again each frame before it is laid on, and only if no one else has changed it meanwhile)
  const DUSK = new THREE.Color(0.14, 0.22, 0.36), duskWas = new THREE.Color(), duskLast = new THREE.Color(), duskK = new THREE.Color();
  let duskOn = false;
  function dusk(k) {
    const m = U.uDuskMul?.value; if (!m) return;
    if (duskOn && m.equals(duskLast)) m.copy(duskWas);
    duskOn = k > 0.001;
    if (duskOn) { duskWas.copy(m); m.multiply(duskK.setRGB(1, 1, 1).lerp(DUSK, k)); duskLast.copy(m); }
  }

  /** Where the disc is to hang: before whoever made it, a little up. */
  function aimHole() {
    camera.getWorldDirection(fwd); fwd.y = 0; if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, -1); fwd.normalize();
    const h = sky.uVHole.value.copy(fwd).multiplyScalar(Math.cos(HOLE_UP)); h.y = Math.sin(HOLE_UP); h.normalize();
    sky.uVU.value.crossVectors(h, tmp.set(0, 1, 0)).normalize(); sky.uVV.value.crossVectors(sky.uVU.value, h).normalize();
  }
  function open(isBrief) {
    phase = 'open'; brief = isBrief; t = 0; broken = false; crack = 0; sink = 0; halved = isBrief;
    aimHole();
    white = 0.3; shake = 0.7; fov = -7; sky.uVThrow.value = 1; sky.uVAge.value = 0;
    du.uBias.value = 0.3;
    heard?.('domain', { what: 'expand', kind: 'void' });
    // (light thrown out from them: sparks white and blue, and white flecks of ink)
    for (let i = 0; i < 140; i++) { const a = Math.random() * 6.283, up = rnd(0.6), s = 10 + 26 * Math.random(); fx.spawn({ kind: 1, x: C.x, y: C.y + 1.1, z: C.z, vx: Math.cos(a) * s, vy: up * s * 0.6, vz: Math.sin(a) * s, life: 0.35 + 0.35 * Math.random(), size: [0.04, 0.01], colour: Math.random() < 0.6 ? [1, 1, 1] : [0.55, 0.8, 1], drag: 1.6 }); }
  }
  function fallNow(by = null) {
    phase = 'fall'; t = 0; crack = 0;
    if (by) {
      // (broken from within: the cracks run out from where he stands, light bursts off him, and it is gone the faster)
      from.copy(by).sub(C).normalize(); du.uFrom.value.copy(from); du.uBias.value = 0.85; broken = true; white = Math.max(white, 0.35); shake = 1; fov = 8;
      for (let i = 0; i < 220; i++) { const a = Math.random() * 6.283, up = Math.random(), s = 8 + 30 * Math.random(); fx.spawn({ kind: 1, x: by.x, y: by.y + 2 + 2 * Math.random(), z: by.z, vx: Math.cos(a) * s * (1 - up * 0.6), vy: up * s * 0.9, vz: Math.sin(a) * s * (1 - up * 0.6), life: 0.4 + 0.6 * Math.random(), size: [0.07, 0.015], colour: Math.random() < 0.6 ? [1, 1, 1] : [0.55, 0.8, 1], drag: 1.2 }); }
      for (let i = 0; i < 5; i++) fx.spawn({ kind: 6, x: by.x, y: by.y + 2.5 + i * 0.6, z: by.z, life: 0.35 + 0.1 * i, size: [2 + i, 7 + 2 * i], colour: [0.7, 0.88, 1], alpha: 0.5 });
    }
    else { camera.getWorldDirection(fwd); du.uFrom.value.copy(fwd).negate(); du.uBias.value = 0.3; shake = Math.max(shake, 0.45); }
    heard?.('domain', { what: 'shatter' }); heard?.('domain', { what: 'end' });
  }
  /** Its light: cold, over its middle (no new object each frame). */
  function lightAt(y, r, power) { light.x = C.x; light.y = y; light.z = C.z; light.r = r; light.power = power; }
  function hide() {
    dome.visible = false; floor.visible = false; light.power = 0; grade = 0; within = 0; size = 0; dusk(0);
    if (U.uFlood.value.w > 0 && phase !== 'idle') U.uFlood.value.w = 0;
  }

  const api = {
    /** idle; call (4 pressed, the button deciding); open; live; fall. */
    get phase() { return phase; }, get kind() { return phase === 'idle' ? null : 'void'; },
    get busy() { return phase !== 'idle'; },
    /** Whether the brief one; whether he broke it (Mahoraga, adapted); how many times it has been put away (R, time wound back). */
    get brief() { return brief; }, get broken() { return broken; }, get epoch() { return epoch; },
    /** Whether what is in it is held now (void-hold below); how long it has stood. */
    get holding() { return phase === 'live' || (phase === 'open' && t > OPEN * 0.3 && !brief); },
    get liveFor() { return phase === 'live' ? t : 0; },
    get charge() { return phase === 'call' ? 1 : phase === 'open' || phase === 'live' ? 1 : 0; },
    get centre() { return C; }, get radius() { return R; },
    get size() { return R; }, set size(v) { R = Math.max(R_MIN, Math.min(R_MAX, v)); },
    get white() { return white; }, get shake() { return shake; }, get fov() { return fov; }, get dark() { return 0; },
    /** How far whoever looks is in it and it is shut (0 to 1): the page drains what stands in it (page.js `shrine`). */
    get grade() { return grade; },
    /** Its floor is there (the page puts in it what stands on it). */
    get wet() { return phase !== 'idle' && phase !== 'call' && floor.visible; },
    get clock() { return clock; }, light,
    /** (the brief one was chosen: the spell waits half as long; said once) */
    get halved() { return halved; }, set halved(v) { halved = Boolean(v); },
    /** For probes. */
    get state() { return { phase, brief, t: Number(t.toFixed(3)), broken, grade: Number(grade.toFixed(3)), crack: Number(crack.toFixed(3)), R, epoch }; },
    /** 4 was pressed with the Domain held: from where they stand; the button still down or not. */
    call(feet, held) { C.copy(feet); C.y = Math.max(world.ground(C.x, C.z), world.water ?? -99); phase = 'call'; t = 0; down = held; },
    hold(isDown) { down = isDown; },
    /** At once, with no waiting on the button (tools: `lab.spells.domain.cast('void', feet)`). */
    cast(feet, isBrief = false) { if (phase !== 'idle') return false; C.copy(feet); C.y = Math.max(world.ground(C.x, C.z), world.water ?? -99); open(isBrief); return true; },
    /** Another spell taken in hand while the button decides: it is the whole of it. One that stands goes on. */
    cancel() { if (phase === 'call') open(false); },
    /** Broken from within, by one who has learned it (void-hold, Mahoraga): it falls now, from where he stands. */
    shatter(at) { if (phase === 'open' || phase === 'live') fallNow(at); },
    clear() { phase = 'idle'; brief = false; broken = false; t = 0; white = 0; shake = 0; fov = 0; crack = 0; halved = false; sky.uVThrow.value = 0; U.uFlood.value.w = 0; dome.visible = false; floor.visible = false; light.power = 0; grade = 0; within = 0; size = 0; dusk(0); epoch++; },
    update(dt, realDt, eye, held = false) {
      if (held) { dt = 0; realDt = 0; }
      clock += realDt; sky.uVT.value = clock;
      white = Math.max(0, white - realDt * 1.6); shake = Math.max(0, shake - realDt * 1.8); fov += (0 - fov) * Math.min(1, realDt * 3);
      if (phase === 'idle') { if (dome.visible || floor.visible) hide(); return; }
      t += realDt;
      if (phase === 'call') {
        // (the button's say: let go, the brief one; held on, the whole)
        if (!down) open(true); else if (t >= CALL) open(false);
        else {
          const n = 90 * realDt;
          for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const a = Math.random() * 6.283, r = 2 + 2 * Math.random(); fx.spawn({ kind: 3, x: C.x + Math.cos(a) * r, y: C.y + 0.2 + Math.random() * 1.8, z: C.z + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.4, vy: 0.3, vz: -Math.sin(a) * r * 2.4, life: 0.4, size: [0.1, 0.03], colour: Math.random() < 0.7 ? [0.6, 0.85, 1] : [1, 1, 1] }); }
          lightAt(C.y + 1.2, 6, 0.6);
          return;
        }
      }
      sky.uVAge.value = phase === 'open' ? t : sky.uVAge.value + realDt;
      sky.uVThrow.value = Math.max(0, sky.uVThrow.value - realDt / 0.9);
      let on = 1, openK = 1;
      if (phase === 'open') {
        const len = brief ? OPEN_BRIEF : OPEN;
        size = 0.06 + 0.94 * (1 - (1 - Math.min(1, t / (len * 0.6))) ** 2);
        // (its foot running out over the ground: a thin ring of white light)
        if (size < 0.995) { const n = (brief ? 900 : 600) * realDt; for (let q = Math.floor(n); q > 0; q--) { const a = Math.random() * 6.283, x = C.x + Math.cos(a) * R * size, z = C.z + Math.sin(a) * R * size; fx.spawn({ kind: 1, x, y: world.ground(x, z) + 0.15, z, vx: Math.cos(a) * 6, vy: 0.6 + Math.random(), vz: Math.sin(a) * 6, life: 0.22 + 0.15 * Math.random(), size: [0.07, 0.02], colour: Math.random() < 0.6 ? [1, 1, 1] : [0.6, 0.85, 1], drag: 2 }); } }
        openK = ease((t - len * 0.12) / (len * 0.88));
        ink = openK;
        if (t >= len) { phase = 'live'; t = 0; }
      } else if (phase === 'live') {
        size = 1; ink = 1;
        if (t >= (brief ? BRIEF : LIVE)) fallNow();
      } else if (phase === 'fall') {
        const len = brief ? FALL_BRIEF : FALL;
        crack = Math.min(1, t / len); size = 1;
        sink = ease((crack - 0.35) / 0.65) * 2;
        if (crack >= 1) { phase = 'idle'; hide(); U.uFlood.value.w = 0; return; }
      }
      const away = 1 - ease((crack - 0.3) / 0.6);
      within += ((eye.distanceTo(C) < R * size * 0.97 ? 1 : 0) - within) * Math.min(1, realDt * 8);
      grade = ink * away * within;
      dusk(grade);
      dome.visible = true; dome.position.copy(C); dome.scale.setScalar(Math.max(0.5, R * size));
      du.uOn.value = on; du.uOpen.value = phase === 'open' ? openK : 1; du.uCrack.value = crack; du.uIn.value = eye.distanceTo(C) < R * size ? 1 : 0;
      floor.visible = true; fu.uF.value.set(C.x, C.z, Math.min(0.995, size), R); fu.uSink.value = sink;
      U.uFlood.value.set(C.x, C.z, R * size, away);
      lightAt(C.y + 8, R * 1.5, 0.45 * away);
      // (motes drifting about whoever looks, and a little pale smoke low on its floor)
      if (phase === 'live' && dt > 0) {
        const n = 22 * realDt;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const a = Math.random() * 6.283, r = 1.5 + 13 * Math.random(); fx.spawn({ kind: 3, x: eye.x + Math.cos(a) * r, y: eye.y - 1.5 + Math.random() * 4, z: eye.z + Math.sin(a) * r, vx: rnd(0.15), vy: 0.12 + 0.2 * Math.random(), vz: rnd(0.15), life: 2.5 + 1.5 * Math.random(), size: [0.05, 0.02], colour: Math.random() < 0.75 ? [0.6, 0.82, 1] : [1, 1, 1], alpha: 0.8 }); }
        if (Math.random() < 1.6 * realDt) { const a = Math.random() * 6.283, r = 4 + 18 * Math.random(), x = eye.x + Math.cos(a) * r, z = eye.z + Math.sin(a) * r; fx.spawn({ kind: 2, x, y: world.ground(x, z) + 0.4, z, vx: rnd(0.4), vy: 0.05, vz: rnd(0.4), life: 4 + 2 * Math.random(), size: [2.5, 6], colour: [0.16, 0.27, 0.42], alpha: 0.1, drag: 0.5 }); }
      }
    },
  };
  return api;
}

// ---- who is held in it: each one hostile in it, frozen where it stands (its own clock stopped: main.js passes it no
// time, as the spell of Time does), shaking, slowly harmed; dazed a while after it falls. Not whoever made it, nor
// their Mahoraga, nor anything touching them. Mahoraga learns it: each one he has stood in holds him less, and the
// fourth he breaks from within. ----
/** What it takes from each one held in it, a second (a boss's life; the rival is given a tenth, as every spell is). */
export const VOID_HURT = 60;
/** How near whoever made it something is to be touching them (m), and how long after it steps away it is held again (s). */
export const TOUCH = 2.4, TOUCH_AFTER = 0.4;
/** How long whoever was held is senseless after it falls (s): the whole one, the brief one. */
export const DAZE = 1.5, DAZE_BRIEF = 2.6;
/** How much of it holds Mahoraga, by how many he has stood in this summoning; at the end of the list he is not held, and breaks it after BREAK_AFTER (s) in it. */
export const MAHORAGA_HOLD = [1, 0.55, 0.25], BREAK_AFTER = 1.2;
/** How far a held one shakes (m). */
const JIG = 0.03;

/**
 * targets: [{ name, on() (out and fighting), at() (where it stands), root() (what is drawn of it, to shake), hurt(n, at),
 * adapts (Mahoraga: true), turn(n) }]. you: whoever made it ({ feet }); player: them as the bosses see them ({ held }).
 */
export function createVoidHold({ domain, you, player, targets }) {
  const S = {}; for (const T of targets) S[T.name] = { held: false, daze: 0, touch: 0, off: new THREE.Vector3(), shook: null, inside: false, heldFor: 0, hurt: 0 };
  let phaseWas = 'idle', epochWas = 0, count = 0, inThis = false, mahoragaWas = false;
  const vd = () => domain?.void;
  const api = {
    /** 0 if it is held (its clock is stopped), else 1. */
    k(name) { const s = S[name]; return s && (s.held || s.daze > 0) ? 0 : 1; },
    /** How many Voids Mahoraga has stood in this summoning. */
    get count() { return count; }, set count(v) { count = Math.max(0, v | 0); },
    get state() { return { count, ...Object.fromEntries(Object.entries(S).map(([k, s]) => [k, { held: s.held, daze: Number(s.daze.toFixed(2)), inside: s.inside, heldFor: Number(s.heldFor.toFixed(2)) }])) }; },
    /** Before the bosses are moved, each frame: who is held. `dt` the world's time (no harm while time is stopped), `realDt` the eye's. */
    frame(dt, realDt) {
      const v = vd();
      for (const T of targets) { const s = S[T.name]; if (s.shook) { s.shook.position.sub(s.off); s.shook = null; } }
      if (!v) return;
      // (put away: R, or time wound back; nobody is left held)
      if (v.epoch !== epochWas) { epochWas = v.epoch; for (const s of Object.values(S)) { s.held = false; s.daze = 0; s.heldFor = 0; s.inside = false; } inThis = false; }
      const ph = v.phase, holding = v.holding, C = v.centre, R = v.radius;
      // (Mahoraga's count goes with him: put back, or brought down, and it is gone)
      const M = targets.find((T) => T.adapts), mOn = Boolean(M?.on());
      if (!mOn && mahoragaWas) count = 0;
      mahoragaWas = mOn;
      const starting = (ph === 'open' || ph === 'live') && phaseWas !== 'open' && phaseWas !== 'live';
      if (starting) { inThis = false; for (const s of Object.values(S)) s.heldFor = 0; }
      for (const T of targets) {
        const s = S[T.name];
        if (!T.on()) { s.held = false; s.daze = 0; s.inside = false; continue; }
        const p = T.at();
        s.inside = (ph === 'open' || ph === 'live') && Math.hypot(p.x - C.x, p.y - C.y, p.z - C.z) < R;
        // (touching whoever made it: near them, or holding them)
        const d = Math.hypot(p.x - you.feet.x, p.z - you.feet.z);
        if (d < TOUCH || (player?.held && d < 6)) s.touch = TOUCH_AFTER; else s.touch = Math.max(0, s.touch - realDt);
        let held = holding && s.inside && s.touch <= 0;
        if (T.adapts && s.inside) {
          inThis = true;
          if (count >= MAHORAGA_HOLD.length) { held = false; if (ph === 'live' && (s.heldFor += dt) >= BREAK_AFTER) { v.shatter(p); T.turn?.(count + 1); } }
          else if (held) { s.heldFor += dt; if (MAHORAGA_HOLD[count] < 1 && s.heldFor > MAHORAGA_HOLD[count] * LIVE) held = false; }
        }
        // (the brief one: whoever is in it as it stands is left senseless)
        if (held && v.brief && s.daze <= 0) s.daze = DAZE_BRIEF * (T.adapts ? MAHORAGA_HOLD[count] ?? 0 : 1);
        if (s.held && !held && ph === 'fall' && !v.brief) s.daze = DAZE;
        s.held = held;
        if (!held) s.daze = Math.max(0, s.daze - dt);
        if (held && ph === 'live' && dt > 0) {
          s.hurt += VOID_HURT * dt;
          if (s.hurt >= (T.every ?? 0)) { T.hurt(s.hurt, p); s.hurt = 0; }
        }
      }
      // (it is over, and he was in it: he has learned it so much more, and the wheel turns)
      if (ph === 'fall' && phaseWas !== 'fall' && inThis && M && mOn) { if (!v.broken) { count++; M.turn?.(count); } else count++; inThis = false; }
      phaseWas = ph;
    },
    /** After the bosses are moved: whoever is held shakes. */
    after() {
      for (const T of targets) {
        const s = S[T.name];
        if (!(s.held || s.daze > 0) || !T.on()) continue;
        const r = T.root?.(); if (!r) continue;
        const k = s.held ? 1 : Math.min(1, s.daze);
        s.off.set((Math.random() - 0.5) * 2 * JIG * k, (Math.random() - 0.5) * JIG * k, (Math.random() - 0.5) * 2 * JIG * k);
        r.position.add(s.off); s.shook = r;
      }
    },
  };
  return api;
}
