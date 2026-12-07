// What lies on the land and hangs in the air of Astral Firmament (cosmos.js): the chart of the heavens written on the
// ground about whoever called it, the wave of starlight that runs out from it, a mist the colour of the night lying in
// the hollows, dust of stars that glints as each grain turns, the three great rings that stand over it all, the shafts
// of light a constellation lets down where it strikes, and the falling star of Antares.
//
// Every line of it is a hairline, as wide as a pixel allows and no wider (`cLine`), and nothing of it is a plain round or
// a plain cone: what is not a line is noise. All of it is a function of a few numbers set by cosmos.js, and of one clock
// (`uCT`, the Firmament's own, which stops when it is held still). None of the air's own numbers are written to here,
// so there is nothing of this file's to give back.
import * as THREE from 'three';
import { AIR } from './air.js';

// (light that is added, and light that is laid over: neither writes to the picture's alpha, where the figures' own mark
// is kept; a glow drawn across a figure with the common blending cut its silhouette in the ink frames)
export const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export const OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

/** How many sheets the mist is, how many grains the dust, how many shafts may stand at once. */
const LAYERS = 4, DUST = 3200, SHAFTS = 8;
/** How far out the chart on the ground is written (m), and how far the wave runs (m). */
export const MANDALA_R = 19.5, WAVE_R = 68;

const GROUND_Y = 'float gY(vec2 xz) { return texture2D(tHeight, (xz - uMap.xy) * uMap.z).r; }\n';
// (an angle that is never asked of nothing; a line no thinner than the picture can hold, and no brighter for being
// held wider than it is; the nearest of a stroke; a small star of four points; cloud)
export const COSMOS_TOOLS = /* glsl */ `
float cAtan(float y, float x) { return abs(x) < 1e-6 ? sign(y) * 1.5707963 : atan(y, x); }
float cLine(float d, float w, float px) { return (1.0 - smoothstep(w * 0.78, w * 0.78 + px, d)) * clamp(1.9 * w / (w + px), 0.20, 1.0); }
float cSeg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a, q = p - a; return length(q - d * clamp(dot(q, d) / max(dot(d, d), 1e-8), 0.0, 1.0)); }
float cGlint(vec2 q, float s) { q = abs(q) / max(s, 1e-5); return exp(-(q.x * 7.0 + q.y * 1.1)) + exp(-(q.y * 7.0 + q.x * 1.1)); }
vec2 cRot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
float cFbmA(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * aNoise(p); p = vec2(0.8 * p.x - 0.6 * p.y, 0.6 * p.x + 0.8 * p.y) * 2.07 + vec2(7.3, 11.1); a *= 0.5; } return s; }
`;

export function createCosmosAir({ air, world, scene }) {
  const U = air.uniforms, R = Math.random;
  const own = {
    uCT: { value: 0 }, uWater: { value: world.water ?? -99 }, uPx: { value: 720 },
    // (the chart: where its middle is (x, z), how far out it is written, how bright; how much of it is written yet, from
    // the middle outward; how much of it is wound in again, from the rim inward)
    uMandala: { value: new THREE.Vector4(0, 0, MANDALA_R, 0) }, uMandalaT: { value: 0 }, uMandalaFold: { value: 0 },
    // (the wave: its middle, how far it has run; how bright)
    uWave: { value: new THREE.Vector4(0, 0, 0, 0) }, uWaveK: { value: 0 },
    // (the mist: where its middle is (x, z), how far it lies, how thick)
    uMist: { value: new THREE.Vector4(0, 0, 64, 0) },
    // (the dust: how much of it; how high off the land it has risen yet (0 to 1); where the light it glints in comes from)
    uDust: { value: 0 }, uDustLift: { value: 0 }, uDustFall: { value: 0 }, uGlintDir: { value: new THREE.Vector3(0.5, 0.6, -0.6).normalize() },
    // (the rings overhead: their middle, how bright; how much of each is drawn)
    uArm: { value: new THREE.Vector4(0, 0, 0, 0) }, uArmT: { value: 0 },
    // (Antares come down: where, how great; the way it falls; how bright)
    uNova: { value: new THREE.Vector4(0, -500, 0, 1) }, uNovaV: { value: new THREE.Vector3(0, -1, 0) }, uNovaK: { value: 0 },
  };
  const uniforms = { ...U, ...own };

  // ---- the chart on the ground: a celestial astrolabe laid polar upon the land's own height. From the center outward:
  // a starlight heart, twelve gothic rose arches, a turning ring of arcane runes, two wanderers' ellipses, an off-center
  // ecliptic, eight medallions of the moon's phases, a zodiacal dial, and a soft halo of stardust that dissolves outward.
  // A gentle light-veil stands a little over it to bathe tall grass without doubling any line.
  const mandala = (() => {
    const pos = [], idx = [];
    const ring = (radN, segN, layer) => {
      const b = pos.length / 3;
      for (let i = 0; i <= radN; i++) {
        const r = Math.pow(i / radN, layer ? 1.05 : 1.12);
        for (let j = 0; j <= segN; j++) {
          const a = (j / segN) * Math.PI * 2;
          pos.push(Math.cos(a) * r, layer, Math.sin(a) * r);
        }
      }
      for (let i = 0; i < radN; i++) {
        for (let j = 0; j < segN; j++) {
          const a = b + i * (segN + 1) + j, c = a + segN + 1;
          idx.push(a, c, a + 1, a + 1, c, c + 1);
        }
      }
    };
    ring(72, 160, 0);
    ring(32, 96, 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms,
      vertexShader: AIR + GROUND_Y + /* glsl */ `
        uniform vec4 uMandala; uniform float uWater; varying vec2 vQ; varying vec3 vW; varying float vL;
        void main() {
          vec2 xz = uMandala.xy + position.xz * uMandala.z; vQ = position.xz; vL = position.y;
          vW = vec3(xz.x, max(gY(xz), uWater) + (position.y < 0.5 ? 0.14 : 0.42), xz.y);
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: AIR + COSMOS_TOOLS + /* glsl */ `
        uniform sampler2D tRunes;
        uniform vec4 uMandala; uniform float uMandalaT; uniform float uMandalaFold; uniform float uCT;
        varying vec2 vQ; varying vec3 vW; varying float vL;
        float cGlyph(float id, vec2 uv) {
          if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
          float g = mod(floor(id), 32.0);
          return texture2D(tRunes, (vec2(mod(g, 8.0), 3.0 - floor(g / 8.0)) + uv) / vec2(8.0, 4.0)).r;
        }
        // (a star of the faint figures: one to each twelfth of the round, where its own number puts it)
        vec2 chartStar(float k) { float h1 = aHash(vec2(k, 3.7)), h2 = aHash(vec2(k, 9.1)); float a = (k + 0.5 + 0.42 * (h1 - 0.5)) * 0.5235988, r = 0.595 + 0.195 * h2; return vec2(cos(a), sin(a)) * r; }
        void main() {
          float r = length(vQ); if (r > 1.0) discard;
          float a = cAtan(vQ.y, vQ.x), px = 0.7 * length(vec2(fwidth(vQ.x), fwidth(vQ.y))) + 0.0007;
          float spin = uCT * 0.042;
          float sh = 0.5 + 0.5 * sin(a * 3.0 - uCT * 0.35 + r * 7.0);
          vec3 col = vec3(0.0);

          if (vL > 0.5) {
            // (upper veil: soft diffuse starlight bloom + faint rising dust motes over the rings, zero crisp lines)
            float wisp = cFbmA(vQ * 3.8 + vec2(uCT * 0.08, -uCT * 0.06));
            float ringsBloom = exp(-abs(r - 0.892) * 28.0) * 0.55 + exp(-abs(r - 0.570) * 34.0) * 0.45 + exp(-abs(r - 0.445) * 38.0) * 0.42 + exp(-r * r * 14.0) * 0.65;
            vec2 pg = vec2(a * 14.0, r * 22.0 + uCT * 0.35), pi = floor(pg), pf = fract(pg) - 0.5;
            float mh = aHash(pi + 19.3), tw = 0.5 + 0.5 * sin(uCT * (4.0 + 6.0 * mh) + mh * 40.0);
            float mote = step(0.88, mh) * exp(-dot(pf, pf) * 42.0) * tw * smoothstep(0.08, 0.25, r) * (1.0 - smoothstep(0.84, 0.96, r));
            float veilEnv = (0.45 + 0.75 * wisp) * (1.0 - smoothstep(0.80, 0.96, r));
            col = (mix(vec3(0.16, 0.42, 1.15), vec3(1.15, 0.92, 0.58), exp(-abs(r - 0.48) * 14.0) * 0.65) * ringsBloom * veilEnv + vec3(1.25, 1.30, 1.50) * mote) * 0.36;
          } else {
            float blue = 0.0, gold = 0.0, white = 0.0;
            float washN = cFbmA(vQ * 3.6 + vec2(uCT * 0.03, -uCT * 0.025)) * 0.65 + cFbmA(vQ * 7.8 - vec2(uCT * 0.05, 4.0)) * 0.35;
            float washEnv = (0.55 * exp(-r * r * 7.0) + 0.45 * smoothstep(0.10, 0.35, r) * (1.0 - smoothstep(0.75, 0.98, r))) * smoothstep(0.28, 0.78, washN);

            // (1. the heart: soft sapphire-white glow, 8-point spinning star, double hairline meridian)
            blue += cLine(abs(r - 0.125), 0.0016, px) + 0.65 * cLine(abs(r - 0.112), 0.0012, px) + 0.12 * exp(-abs(r - 0.125) * 65.0);
            white += 0.75 * cGlint(cRot(vQ, uCT * 0.08), 0.085) + 0.50 * cGlint(cRot(vQ, 0.7853982 - uCT * 0.06), 0.05) + 0.42 * exp(-r * r * 140.0) + 0.22 * exp(-r * r * 42.0);

            // (2. sacred-art rose-window lotus arches: 12 curved vesica-piscis petals + scalloped inner trefoil)
            { float a2 = a - spin * 0.45, band = smoothstep(0.122, 0.128, r) * (1.0 - smoothstep(0.442, 0.448, r));
              float f1 = mod(a2 + 0.5235988, 1.0471976) - 0.5235988; vec2 p1 = vec2(cos(f1), abs(sin(f1))) * r;
              float dArch1 = abs(length(p1 - vec2(0.285, -0.142)) - 0.214);
              float f2 = mod(a2, 1.0471976) - 0.5235988; vec2 p2 = vec2(cos(f2), abs(sin(f2))) * r;
              float dArch2 = abs(length(p2 - vec2(0.285, -0.142)) - 0.214);
              gold += (cLine(dArch1, 0.0018, px) + 0.12 * exp(-dArch1 * 45.0)) * band;
              blue += (0.85 * cLine(dArch2, 0.0015, px) + 0.09 * exp(-dArch2 * 48.0)) * band;
              gold += 0.42 * cLine(abs(r - (0.312 + 0.036 * cos(a2 * 6.0))), 0.0014, px) * band;
              blue += 0.35 * cLine(cSeg(p1, vec2(0.125, 0.0), vec2(0.444, 0.0)), 0.0011, px) * band;
              // (12 crisp diamond star-drops at the arch peaks)
              float sa12 = mod(a2 + 0.2617994, 0.5235988) - 0.2617994;
              vec2 lTip = vec2(sa12 * r, r - 0.444);
              white += 0.65 * (1.0 - smoothstep(0.007, 0.007 + px * 1.4, abs(lTip.x) + abs(lTip.y))) + 0.45 * cGlint(lTip, 0.032); }

            // (3. rotating celestial rune script band r = 0.450..0.570 with tRunes glyphs)
            blue += cLine(abs(r - 0.450), 0.0017, px) + cLine(abs(r - 0.570), 0.0017, px) + 0.14 * exp(-abs(r - 0.510) * 18.0);
            if (r > 0.456 && r < 0.564) {
              float rk = (a - spin * 0.72) * 3.8197186, id = floor(rk), cu = fract(rk);
              float gly = cGlyph(id * 5.0 + 7.0, vec2((cu - 0.16) / 0.68, (r - 0.464) / 0.092));
              gold += gly * 0.95; white += gly * 0.35;
            }

            // (4. off-center ecliptic, two wanderers' orbits, 8 lunar phase medallions, faint etched stars)
            { vec2 e = 0.085 * vec2(cos(spin * 2.0), sin(spin * 2.0)), q = vQ - e; float de = length(q), ea = cAtan(q.y, q.x);
              blue += 0.85 * cLine(abs(de - 0.685), 0.0016, px) + 0.08 * exp(-abs(de - 0.685) * 65.0);
              gold += 0.65 * cLine(abs(fract(ea * 3.8197186) - 0.5) * 0.2617994 * de, 0.0012, px) * smoothstep(0.665, 0.668, de) * (1.0 - smoothstep(0.683, 0.686, de)); }
            for (int i = 0; i < 2; i++) {
              float fi = float(i), sq = i == 0 ? 1.95 : 1.65, A = i == 0 ? 0.785 : 0.740, way = i == 0 ? 1.0 : -1.0;
              vec2 pr = cRot(vQ, way * uCT * 0.065 * (1.0 + 0.35 * fi) + fi * 1.15);
              float e = length(vec2(pr.x, pr.y * sq)), gl = length(vec2(pr.x, pr.y * sq * sq)) / max(e, 1e-4);
              blue += 0.72 * cLine(abs(e - A) / max(gl, 0.3), 0.0014, px);
              float th = -way * uCT * 0.28 + fi * 2.2; vec2 l = pr - vec2(A * cos(th), A * sin(th) / sq);
              white += 0.85 * (1.0 - smoothstep(0.008, 0.008 + px * 1.4, abs(l.x) + abs(l.y))) + 0.55 * cGlint(l, 0.036);
            }
            // (8 lunar phase medallions around r = 0.702)
            { float aM = a + spin * 0.35, mk = floor(aM * 1.2732395), ma = (mk + 0.5) * 0.7853982;
              vec2 mp = vQ - vec2(cos(ma), sin(ma)) * 0.702; float dm = length(mp);
              if (dm < 0.065) {
                float ph = mod(mk, 8.0) * 0.7853982, rm = dm / 0.031;
                blue += 0.90 * cLine(abs(dm - 0.044), 0.0014, px);
                float disc = 1.0 - smoothstep(0.88, 1.04, rm);
                vec2 shOff = vec2(cos(ph) * 0.68, sin(ph) * 0.26);
                float darkMask = (mod(mk, 8.0) > 3.5 && mod(mk, 8.0) < 4.5) ? 0.0 : (1.0 - smoothstep(0.84, 1.06, length(mp / 0.031 - shOff)));
                float crescent = max(0.0, disc - darkMask * 0.92);
                gold += crescent * 1.05 + 0.25 * exp(-rm * rm * 2.4);
                white += crescent * 0.55;
              }
            }
            { float k0 = floor(a * 1.9098593);
              for (int j = -1; j <= 0; j++) {
                float k = mod(k0 + float(j), 12.0); vec2 s0 = chartStar(k), s1 = chartStar(mod(k + 1.0, 12.0));
                if (aHash(vec2(k, 21.3)) > 0.32) blue += 0.38 * cLine(cSeg(vQ, s0, s1), 0.0012, px);
              }
              vec2 l = vQ - chartStar(mod(k0, 12.0));
              white += 0.62 * (1.0 - smoothstep(0.006, 0.006 + px * 1.4, length(l))) + 0.38 * cGlint(l, 0.028); }

            // (5. outer zodiacal dial r = 0.832..0.892 + soft noise-broken stardust dissolution outward)
            blue += cLine(abs(r - 0.892), 0.0020, px) + 0.85 * cLine(abs(r - 0.862), 0.0013, px) + cLine(abs(r - 0.832), 0.0016, px);
            blue += 0.16 * exp(-abs(r - 0.892) * 58.0);
            { float ta = a + spin, t72 = abs(fract(ta * 11.459156) - 0.5) * 0.0872665 * r, t12 = abs(fract(ta * 1.9098593) - 0.5) * 0.5235988 * r;
              gold += 0.82 * cLine(t72, 0.0012, px) * smoothstep(0.834, 0.837, r) * (1.0 - smoothstep(0.860, 0.863, r));
              gold += cLine(t12, 0.0018, px) * smoothstep(0.832, 0.835, r) * (1.0 - smoothstep(0.890, 0.893, r));
              float na = a - spin * 0.55, s = (fract(na * 1.9098593) - 0.5) * 0.5235988; vec2 l = vec2(s * r, r - 0.892);
              white += 0.95 * (1.0 - smoothstep(0.0085, 0.0085 + px * 1.5, abs(l.x) + abs(l.y))) + 0.85 * cGlint(l, 0.048); }
            float dustHalo = exp(-max(r - 0.892, 0.0) * 26.0) * step(0.885, r) * (0.45 + 0.65 * washN);
            vec2 dg = vec2(a * 24.0, r * 32.0), di = floor(dg), df = fract(dg) - 0.5; float dh = aHash(di + 5.7);
            float dustPts = step(0.84, dh) * exp(-dot(df, df) * 55.0) * smoothstep(0.86, 0.91, r) * (1.0 - smoothstep(0.94, 0.995, r));

            vec3 washCol = mix(vec3(0.10, 0.28, 0.85), vec3(0.45, 0.20, 0.72), sh) * 0.16 * washEnv;
            col = washCol + mix(vec3(0.20, 0.46, 1.32), vec3(0.68, 0.42, 1.25), sh * 0.30) * (blue + dustHalo * 0.35) + vec3(1.28, 1.00, 0.60) * gold + vec3(1.25, 1.32, 1.50) * (white + dustPts * 0.85);
          }

          // (etched smoothly from the middle outward, and wound back in from the rim)
          float got = uMandalaT * 1.06, left = (1.0 - uMandalaFold) * 1.06;
          float there = smoothstep(0.0, 0.08, got - r) * smoothstep(0.0, 0.08, left - r);
          float q1 = (got - r - 0.025) * 20.0, q2 = (left - r - 0.025) * 20.0;
          float tip = exp(-q1 * q1) * step(uMandalaT, 0.985) + exp(-q2 * q2) * step(0.015, uMandalaFold);
          col += vec3(1.25, 1.32, 1.50) * tip * 0.42 * (1.0 - 0.65 * vL);
          float k = uMandala.w * there * (0.88 + 0.12 * sin(uCT * 1.25 - r * 8.0)) * smoothstep(0.4, 2.4, distance(vW, cameraPosition)) * (1.0 - smoothstep(0.95, 0.995, r));
          gl_FragColor = vec4(min(col, vec3(2.1)) * k, 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); return m;
  })();

  // ---- the wave of starlight that runs out over the land as it opens: thin as gauze, combed outward, and behind it,
  // for a moment, small lights left in the grass
  const wave = (() => {
    const N = 128, K = 8, pos = [], idx = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) pos.push(i / N, j / K, 0);
    for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * (K + 1) + j, c = a + K + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, uniforms,
      vertexShader: AIR + GROUND_Y + /* glsl */ `
        uniform vec4 uWave; uniform float uWater; varying float vK; varying float vA; varying float vRad; varying vec3 vW;
        void main() {
          float a = position.x * 6.2831853, k = position.y, trail = min(11.0, uWave.w * 0.7);
          float rad = max(0.05, uWave.w - (1.0 - k) * trail); vec2 xz = uWave.xz + vec2(cos(a), sin(a)) * rad;
          vW = vec3(xz.x, max(gY(xz), uWater) + 0.22 + 0.55 * k * k, xz.y); vK = k; vA = a; vRad = rad;
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: AIR + COSMOS_TOOLS + /* glsl */ `
        uniform float uWaveK; uniform float uCT; varying float vK; varying float vA; varying float vRad; varying vec3 vW;
        void main() {
          float lead = pow(max(vK, 1e-5), 3.4) * (1.0 - smoothstep(0.93, 1.0, vK));
          float wisp = aNoise(vec2(vA * 26.0, vRad * 0.22 - uCT * 0.6)) * 0.6 + aNoise(vec2(vA * 71.0 + 3.0, vRad * 0.5)) * 0.4;
          float hair = cLine(abs(vK - 0.915), 0.012, fwidth(vK) + 0.002);
          vec2 g = vec2(vA * vRad, vRad) * 1.7, id = floor(g), f = fract(g) - 0.5 - (vec2(aHash(id + 3.1), aHash(id + 7.7)) - 0.5) * 0.6; float h = aHash(id);
          float mote = step(0.9, h) * exp(-dot(f, f) * 90.0) * (0.5 + 0.5 * sin(uCT * (6.0 + 9.0 * h) + h * 50.0)) * smoothstep(0.0, 0.3, vK) * (1.0 - vK);
          vec3 col = mix(vec3(0.20, 0.50, 1.40), vec3(1.30, 1.10, 0.80), smoothstep(0.6, 0.95, vK));
          float near = smoothstep(2.0, 6.0, distance(vW, cameraPosition));
          gl_FragColor = vec4((col * (lead * (0.3 + 0.7 * smoothstep(0.32, 0.8, wisp)) + hair * 0.55) + vec3(1.2, 1.25, 1.45) * mote * 1.4) * uWaveK * near, 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 8; m.visible = false; scene.add(m); return m;
  })();

  // ---- the night's own mist on the land: sheets of it one over another, laid on the land's height and a little over
  // the mean of the land about, so that the swells stand out of it and it lies thick in the hollows
  const mist = (() => {
    const RAD = 40, SEG = 64, pos = [], idx = [];
    for (let l = 0; l < LAYERS; l++) { const b = pos.length / 3; for (let i = 0; i <= RAD; i++) for (let j = 0; j <= SEG; j++) { const r = (i / RAD) ** 1.5, a = (j / SEG) * Math.PI * 2; pos.push(Math.cos(a) * r, l / (LAYERS - 1), Math.sin(a) * r); } for (let i = 0; i < RAD; i++) for (let j = 0; j < SEG; j++) { const a = b + i * (SEG + 1) + j, c = a + SEG + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...OVER, side: THREE.DoubleSide, uniforms,
      vertexShader: AIR + GROUND_Y + /* glsl */ `
        uniform vec4 uMist; uniform float uWater; varying vec3 vW; varying float vL; varying float vD; varying float vHollow;
        void main() {
          vec2 xz = uMist.xy + position.xz * uMist.z; float g = max(gY(xz), uWater);
          float mean = 0.25 * (max(gY(xz + vec2(7.0, 0.0)), uWater) + max(gY(xz - vec2(7.0, 0.0)), uWater) + max(gY(xz + vec2(0.0, 7.0)), uWater) + max(gY(xz - vec2(0.0, 7.0)), uWater));
          vHollow = clamp((mean - g) * 0.6, 0.0, 1.0);
          vec3 p = vec3(xz.x, max(g, mean - 0.3) + 0.12 + 1.4 * position.y * position.y + 0.15 * position.y, xz.y);
          vW = p; vL = position.y; vD = length(position.xz); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: AIR + /* glsl */ `
        uniform vec4 uMist; uniform float uCT; varying vec3 vW; varying float vL; varying float vD; varying float vHollow;
        void main() {
          float n = aNoise(vW.xz * 0.07 + vec2(uCT * 0.035, -uCT * 0.02) + vL * 3.0) * 0.55 + aNoise(vW.xz * 0.21 - vec2(uCT * 0.05, uCT * 0.03) + vL * 9.0) * 0.3 + aNoise(vW.xz * 0.6 + uCT * 0.04) * 0.15;
          float a = smoothstep(0.38 + 0.26 * vL - 0.14 * vHollow, 0.84, n) * (1.0 - smoothstep(0.7, 1.0, vD + 0.2 * (n - 0.5))) * (1.0 - 0.55 * vL) * (0.65 + 0.6 * vHollow);
          // (not in the eye: it thins out close by, or it would be a sheet across the view)
          a *= smoothstep(0.6, 5.0, distance(vW, cameraPosition));
          vec3 c = mix(vec3(0.030, 0.040, 0.130), vec3(0.110, 0.100, 0.300), n) + vec3(0.10, 0.16, 0.36) * pow(max(n, 1e-5), 3.0) * 0.6;
          gl_FragColor = vec4(c, clamp(a * 0.5 * uMist.w, 0.0, 0.6));
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 4; m.visible = false; scene.add(m); return m;
  })();

  // ---- dust of stars: grains too fine to see but when one turns its face to the light of the great cloud, and then it
  // is a small star of four points. It goes with the eye (a box of it, wrapped), and rises, slowly, as if it weighed nothing
  const dust = (() => {
    const p = new Float32Array(DUST * 3), s = new Float32Array(DUST * 4);
    for (let i = 0; i < DUST; i++) { p.set([R(), R(), R()], i * 3); s.set([R(), R(), R(), R()], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      ...ADD, uniforms,
      vertexShader: AIR + GROUND_Y + /* glsl */ `
        uniform float uCT; uniform float uDust; uniform float uDustLift; uniform float uDustFall; uniform float uPx; uniform float uWater; uniform vec3 uGlintDir; attribute vec4 aS; varying vec3 vC; varying float vSp;
        void main() {
          vec3 box = vec3(34.0, 16.0, 34.0), q = position * box + vec3(sin(uCT * 0.31 + aS.x * 40.0) * 0.6, uCT * (0.10 + 0.22 * aS.y), cos(uCT * 0.27 + aS.z * 40.0) * 0.6);
          vec3 lo = cameraPosition - box * 0.5, w = lo + mod(q - lo, box), e = abs(w - cameraPosition) / (box * 0.5);
          w.y -= uDustFall * (1.1 + 4.2 * aS.y);
          float h = w.y - max(gY(w.xz), uWater), top = uDustLift * 19.0;
          float here = smoothstep(0.0, 0.4, h) * (1.0 - smoothstep(top - 3.0, top, h)) * smoothstep(0.5, 1.6, distance(w, cameraPosition)) * (1.0 - smoothstep(0.75, 1.0, max(e.x, max(e.y, e.z))));
          // (each turns as it drifts, and flashes only at one turn of it)
          vec3 n = normalize(vec3(sin(aS.x * 60.0 + uCT * (1.1 + aS.w)), 1.2 + cos(aS.y * 50.0 + uCT * 1.5), cos(aS.z * 70.0 + uCT * (0.9 + aS.x)))), v = normalize(cameraPosition - w + 1e-5);
          float sp = pow(max(abs(dot(normalize(v + uGlintDir + 1e-4), n)), 1e-5), 70.0);
          vec3 tint = aS.w < 0.5 ? vec3(0.55, 0.78, 1.25) : aS.w < 0.82 ? vec3(1.15, 1.18, 1.30) : vec3(1.25, 1.02, 0.66);
          vC = (tint * 0.20 + (tint + vec3(0.6)) * sp * 2.6) * here * uDust; vSp = sp;
          vec4 c = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * c; gl_PointSize = clamp(uPx * (0.006 + 0.005 * aS.w + 0.016 * sp) / max(-c.z, 0.2), 1.2, 7.0);
          if (here * uDust < 0.01) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
        }`,
      fragmentShader: 'varying vec3 vC; varying float vSp; void main() { vec2 q = abs(gl_PointCoord * 2.0 - 1.0); float core = exp(-dot(q, q) * 8.0), star = exp(-(q.x * 8.0 + q.y)) + exp(-(q.y * 8.0 + q.x)); float a = clamp(core + star * (0.25 + 0.5 * vSp), 0.0, 1.0) * (1.0 - smoothstep(0.7, 1.0, max(q.x, q.y))); gl_FragColor = vec4(vC * (0.7 + core), a); }',
    }));
    m.frustumCulled = false; m.renderOrder = 9; m.visible = false; scene.add(m); return m;
  })();

  // ---- the rings overhead: an armillary of three, each tilted its own way and turning slowly against the others. Each
  // is two bands of one ring, one lying in its plane and one standing across it, so that it is a line from any side;
  // on each band two hairline tracks, the strokes of its degrees, and a small star at every so many of them. Each is
  // drawn round from one point of it, and wound back the same way.
  const armillary = (() => {
    const SEG = 180, pos = [], ring = [], idx = [];
    for (let i = 0; i < 3; i++) for (let kind = 0; kind < 2; kind++) { const b = pos.length / 3; for (let j = 0; j <= SEG; j++) for (const v of [-1, 1]) { pos.push(j / SEG, v, kind); ring.push(i); } for (let j = 0; j < SEG; j++) { const a = b + j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aRing', new THREE.Float32BufferAttribute(ring, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, uniforms,
      vertexShader: /* glsl */ `
        uniform vec4 uArm; uniform float uCT; attribute float aRing; varying vec2 vS; varying float vRing; varying float vKind; varying float vAng; varying vec3 vW;
        void main() {
          float Rr = aRing < 0.5 ? 26.0 : aRing < 1.5 ? 30.0 : 34.0, tilt = aRing < 0.5 ? 0.50 : aRing < 1.5 ? -0.34 : 0.19;
          float yaw = aRing * 2.1 + 0.4 + uCT * (aRing < 0.5 ? 0.050 : aRing < 1.5 ? -0.036 : 0.024);
          float a = position.x * 6.2831853, wv = position.y * 0.85;
          vec3 p = position.z < 0.5 ? vec3(cos(a) * (Rr + wv), 0.0, sin(a) * (Rr + wv)) : vec3(cos(a) * Rr, wv, sin(a) * Rr);
          float ct = cos(tilt), st = sin(tilt); p = vec3(p.x, p.y * ct - p.z * st, p.y * st + p.z * ct);
          float cy = cos(yaw), sy = sin(yaw); p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
          vW = uArm.xyz + p; vS = vec2(a * Rr, wv); vAng = position.x; vRing = aRing; vKind = position.z;
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: AIR + COSMOS_TOOLS + /* glsl */ `
        uniform vec4 uArm; uniform float uArmT; uniform float uCT; varying vec2 vS; varying float vRing; varying float vKind; varying float vAng; varying vec3 vW;
        void main() {
          float s = vS.x + uCT * (vRing < 0.5 ? 0.9 : vRing < 1.5 ? -0.7 : 0.5), v = vS.y, pxs = fwidth(vS.x) + 0.002, pxv = fwidth(vS.y) + 0.002;
          float tr = cLine(abs(abs(v) - 0.74), 0.016, pxv) + 0.38 * cLine(abs(v), 0.010, pxv) * (1.0 - vKind) + 0.075 * exp(-abs(abs(v) - 0.74) * 9.0);
          float d1 = abs(fract(s / 1.5) - 0.5) * 1.5, d2 = abs(fract(s / 7.5) - 0.5) * 7.5;
          float tk = 0.6 * cLine(d1, 0.014, pxs) * step(0.42, abs(v)) * step(abs(v), 0.74) + 0.9 * cLine(d2, 0.022, pxs) * step(abs(v), 0.74);
          vec2 b = vec2((fract(s / 15.0) - 0.5) * 15.0, v);
          float bead = (1.0 - smoothstep(0.10, 0.10 + pxs + pxv, abs(b.x) + abs(b.y))) + 0.9 * cGlint(b, 0.7);
          // (drawn round from its own point, the bright end of the stroke going before)
          float T = clamp(uArmT * 1.5 - vRing * 0.25, 0.0, 1.0), Tq = T * 1.04, da = abs(fract(vAng + 0.5 - (0.13 + 0.31 * vRing)) - 0.5) * 2.0;
          float drawn = 1.0 - smoothstep(Tq - 0.03, Tq, da), q = (da - Tq + 0.03) * 40.0, tip = exp(-q * q) * step(0.001, T) * step(T, 0.999);
          vec3 tint = vRing < 0.5 ? vec3(0.24, 0.52, 1.40) : vRing < 1.5 ? vec3(1.25, 0.98, 0.62) : vec3(0.82, 0.74, 1.30);
          vec3 col = tint * tr + vec3(1.20, 1.00, 0.70) * tk * 0.8 + vec3(1.25, 1.30, 1.50) * (bead + tip * 2.0);
          float k = uArm.w * drawn * 0.55 * smoothstep(4.0, 14.0, distance(vW, cameraPosition));
          gl_FragColor = vec4(min(col, vec3(2.0)) * k, 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 7; m.visible = false; scene.add(m); return m;
  })();

  // ---- shafts of starlight, let down from a constellation to where it strikes: a column of gauze that is seen by its
  // middle and not at all by its edges, streaked with what falls down it, gone at both its ends. Never a cone of light
  const shafts = (() => {
    const N = 24, H = 10, pos = [], idx = [];
    for (let j = 0; j <= H; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; pos.push(Math.cos(a), j / H, Math.sin(a)); }
    for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, c = a + N + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const top = new THREE.InstancedBufferAttribute(new Float32Array(SHAFTS * 4), 4), bot = new THREE.InstancedBufferAttribute(new Float32Array(SHAFTS * 4), 4), col = new THREE.InstancedBufferAttribute(new Float32Array(SHAFTS * 4), 4);
    for (const a of [top, bot, col]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aTop', top); g.setAttribute('aBot', bot); g.setAttribute('aCol', col); g.instanceCount = SHAFTS;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, uniforms,
      vertexShader: /* glsl */ `
        attribute vec4 aTop; attribute vec4 aBot; attribute vec4 aCol; varying vec3 vW; varying vec3 vN; varying vec3 vAx; varying vec3 vA; varying vec4 vCol; varying float vEnds;
        void main() {
          if (aCol.w <= 0.003) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
          vec3 ax = aBot.xyz - aTop.xyz; float L = max(length(ax), 1e-3); ax /= L;
          vec3 X = normalize(cross(ax, abs(ax.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), Z = cross(X, ax);
          vec3 o = X * position.x + Z * position.z; float h = position.y;
          vW = mix(aTop.xyz, aBot.xyz, h) + o * mix(aTop.w, aBot.w, h); vN = o; vAx = ax; vA = vec3(position.x, position.z, h * L); vCol = aCol;
          // (gone at both its ends: it neither begins nor lands as an edge)
          vEnds = smoothstep(0.0, 0.28, h) * pow(max(1.0 - h, 1e-4), 0.75) * (1.0 - smoothstep(0.86, 1.0, h));
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: AIR + /* glsl */ `
        uniform float uCT; varying vec3 vW; varying vec3 vN; varying vec3 vAx; varying vec3 vA; varying vec4 vCol; varying float vEnds;
        void main() {
          vec3 v = cameraPosition - vW; v -= vAx * dot(v, vAx); float f = abs(dot(normalize(vN), normalize(v + 1e-4)));
          float h = vA.z;
          float s1 = aNoise3(vec3(vA.xy * 3.6 + 9.0, h * 0.10 - uCT * 1.4)) * 0.6
                   + aNoise3(vec3(vA.xy * 11.0 - 4.0, h * 0.22 - uCT * 2.3)) * 0.4;
          float outer = pow(max(f, 1e-4), 3.0) * (0.35 + 0.75 * smoothstep(0.3, 0.8, s1)), core = pow(max(f, 1e-4), 9.0) * 0.6;
          gl_FragColor = vec4(mix(vCol.rgb, vec3(1.2, 1.25, 1.4), clamp(core * 1.3, 0.0, 1.0)) * (outer * 0.22 + core * 0.16) * vCol.w * vEnds * smoothstep(2.0, 8.0, length(cameraPosition - vW)), 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m);
    const ends = new Float32Array(SHAFTS);
    return {
      mesh: m, n: SHAFTS,
      /** One of them: from where, to where, how wide at each end (m), its colour, how bright (0: none). It is gone at both its ends. */
      set(i, a, b, ra, rb, c, k) {
        const j = i * 4;
        top.array[j] = a.x; top.array[j + 1] = a.y; top.array[j + 2] = a.z; top.array[j + 3] = ra;
        bot.array[j] = b.x; bot.array[j + 1] = b.y; bot.array[j + 2] = b.z; bot.array[j + 3] = rb;
        col.array[j] = c[0]; col.array[j + 1] = c[1]; col.array[j + 2] = c[2]; col.array[j + 3] = k;
        ends[i] = k;
        top.needsUpdate = bot.needsUpdate = col.needsUpdate = true;
      },
      off(i) { if (ends[i] === 0) return; ends[i] = 0; col.array[i * 4 + 3] = 0; col.needsUpdate = true; },
      get any() { for (let i = 0; i < SHAFTS; i++) if (ends[i] > 0.003) return true; return false; },
      clear() { ends.fill(0); for (let i = 0; i < SHAFTS; i++) col.array[i * 4 + 3] = 0; col.needsUpdate = true; },
    };
  })();

  // ---- Antares come down: a small sun falling, with its fire seen through the depth of the cloud and its tail laid
  // back along the way it came. Its edge is cloud; fire runs back along it and dark threads pass before its heart
  const nova = (() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 1, 1), new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, uniforms,
      vertexShader: /* glsl */ `
        uniform vec4 uNova; uniform vec3 uNovaV; varying vec2 vP;
        void main() {
          vec3 toCam = normalize(cameraPosition - uNova.xyz + 1e-5), back = -uNovaV - toCam * dot(-uNovaV, toCam); float bl = length(back);
          vec3 upv = bl > 1e-3 ? back / bl : normalize(cross(toCam, vec3(1.0, 0.0, 0.001))), rt = normalize(cross(upv, toCam));
          vec2 q = vec2(position.x, position.y * 2.0 + 1.0); vP = q;
          vec3 w = uNova.xyz + (rt * q.x + upv * (q.y > 0.0 ? q.y * max(bl, 0.3) : q.y)) * uNova.w;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: AIR + COSMOS_TOOLS + /* glsl */ `
        uniform float uNovaK; uniform float uCT; varying vec2 vP;
        void main() {
          vec2 p = vP; float t = uCT, yy = max(p.y, 0.0), wid = mix(0.62, 0.05, smoothstep(0.0, 3.0, yy));
          vec2 hp = vec2(p.x, min(p.y, 0.0)); float a = cAtan(p.y, p.x);
          float n1 = cFbmA(vec2(a * 1.6 + t * 0.8, length(p) * 2.2 - t * 3.0)), n2 = cFbmA(vec2(p.x * 3.0, p.y * 1.6 - t * 5.0) + n1 * 1.5);
          float body = length(vec2(p.x * 0.62 / max(wid, 1e-3), hp.y)), edge = 0.60 + 0.22 * (n2 - 0.5) + 0.10 * (n1 - 0.5);
          float shell = 1.0 - smoothstep(edge - 0.30, edge, body), heart = 1.0 - smoothstep(0.0, 0.45, body + 0.25 * (n1 - 0.5) + yy * 0.25);
          float flare = pow(max(aNoise(vec2(a * 5.0, t * 1.7)), 1e-5), 3.0) * exp(-max(length(hp) - 0.5, 0.0) * 4.0) * step(p.y, 0.4) * smoothstep(0.35, 0.6, length(p));
          float tail = 1.0 - smoothstep(1.1, 3.0, yy + 0.8 * (n2 - 0.5));
          float heat = clamp(heart * 0.93 + shell * (0.33 + 0.46 * n2), 0.0, 1.45) * tail + flare * 0.39;
          // (through the depth of the head: hot hollows show through the thinner parts of the fire before them)
          float rho = length(p - vec2(0.0, 0.04));
          if (rho < 0.83) {
            float span = sqrt(max(0.69 - rho * rho, 0.0));
            float T = 1.0, glow = 0.0;
            for (int j = 0; j < 6; j++) {
              vec3 q = vec3(p, span * (0.83 - float(j) * 0.33));
              vec3 w = q * 5.2 + vec3(5.2, -t * 2.7, t * 1.33);
              float n = aNoise3(w) * 0.71 + 0.29 * aNoise3(w * 2.7);
              float m = 1.0 - smoothstep(0.18, 0.79, length(q) + 0.24 * (n - 0.5));
              float density = m * smoothstep(0.24, 0.68, n) * span * 0.61;
              glow += T * density * (0.7 + 0.7 * n);
              T *= 1.0 - density * 0.57;
            }
            heat += glow * 0.62;
          }
          vec3 col = mix(vec3(0.55, 0.04, 0.02), vec3(1.60, 0.42, 0.10), smoothstep(0.15, 0.6, heat));
          col = mix(col, vec3(1.90, 1.25, 0.60), smoothstep(0.55, 0.95, heat)); col = mix(col, vec3(2.20, 2.10, 2.00), smoothstep(0.95, 1.35, heat));
          col *= 1.0 - 0.5 * smoothstep(0.55, 0.75, cFbmA(p * 4.0 + vec2(0.0, -t * 2.0))) * (1.0 - heart);
          gl_FragColor = vec4(col * clamp(heat, 0.0, 1.0) * uNovaK, 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 10; m.visible = false; scene.add(m); return m;
  })();

  const api = {
    own, shafts, meshes: [mandala, wave, mist, dust, armillary, shafts.mesh, nova],
    /** Every thing of it gone at once. */
    clear() {
      own.uMandala.value.w = own.uMandalaT.value = own.uMandalaFold.value = 0; own.uWaveK.value = 0; own.uMist.value.w = 0;
      own.uDust.value = own.uDustLift.value = own.uDustFall.value = 0; own.uArm.value.w = own.uArmT.value = 0; own.uNovaK.value = 0; shafts.clear();
      for (const m of api.meshes) m.visible = false;
    },
    /** Once a frame while it stands: the Firmament's clock, and what is to be seen of all this. */
    update(camera, clock, height = 720) {
      own.uCT.value = clock; own.uPx.value = height / (2 * Math.tan((camera.fov * Math.PI) / 360)); own.uWater.value = world.water ?? -99;
      mandala.visible = own.uMandala.value.w > 0.004 && own.uMandalaT.value > 0.001; wave.visible = own.uWaveK.value > 0.004;
      mist.visible = own.uMist.value.w > 0.004; dust.visible = own.uDust.value > 0.004 && own.uDustLift.value > 0.001;
      armillary.visible = own.uArm.value.w > 0.004 && own.uArmT.value > 0.001; shafts.mesh.visible = shafts.any; nova.visible = own.uNovaK.value > 0.004;
    },
  };
  return api;
}
