// Her hall: the Masquerade's room, raised about whoever she is against, and built before their eyes.
//
// First the day goes out: the sky, the land, all that stands about them go to a dark in patches, as ink takes paper,
// until there is nothing but the dark and the two of them in it. Then the hall is built in that dark, a thing at a
// time, each thing coming as a thing comes and none of it behind a line of light: the floor runs out from her feet a
// board at a time, dark wood in squares, polished; where it reaches the wall the panelling comes up out of it; the
// columns stand up out of the floor one after another, two runs going round from either side of her window that meet
// behind whoever plays; the cornice is carved along from one column's head to the next; the hangings fall from it;
// the windows come alight pane by pane, the red moon last, rising into its own; the lights are let down from the dome
// on their chains; and the candles are lit one after another, on the columns first and then on the lights hung, and
// with them the dark lifts to a hall lit by candles. On the floor lie what is in the room: the windows and the moon
// thrown back from it, a long light under each candle that goes as the eye goes, and a dark soft shadow under each who
// stands on it.
//
// It ends (for now: glass and cloth come later) as it came, in a dark: what is built goes back to nothing from its
// crown down and from where she was found outward, over a while, never at once.
//
//   const hall = createHall({ scene, camera, fx, say })   once, with her (made hidden: warmed with the rest)
//   hall.start(C, { y, real, front, moon })   raise it about C (x, z), its floor at y; real(x, z) the land as it is,
//                                      under the levelling; front: the angle (atan2 z, x) of her window, behind her
//   hall.frame(dt, s)                  each frame, s = { t, flatK, flatY, you, her, herK, dancers } while it stands
//                                      (t: s since it was asked for; flatK: the levelling, eased), s = null when not
//   hall.darkWant(t)                   how dim the screen is to be, by its stage: the day out, then the build, then lit
//   hall.breakStart(from)              it goes: over BREAK s, from its crown down and from `from` outward
//   hall.end()                         whatever is left goes over END s (her hall cut short: the Court's coming, a reset)
//   hall.clear()                       gone at once (the module's own reset; nothing calls it in play)
//   hall.lights                        what lights it: [x, y, z, lit 0..1] from its middle, the candles on the columns
//                                      and the lights hung (for the light on the floor, and later what it lights)
//   hall.debug                         its stage, for the tools
import * as THREE from 'three';

const TAU = Math.PI * 2;
// (how it stands, m: the wall's round, how far out the floor goes (its rim under the panelling), the cornice, the dome
// over it; the columns' round, how thick, how tall to the cornice; the hangings' round, how wide, how far from the
// middle of a window to the middle of each; how high the hangings hang from)
const WALL = 21.2, FLOOR_R = 21.12, HIGH = 10, DOME = 7, COL_R = 20.35, COL_H = 9.3, DRAPE_R = 20.82, DRAPE_W = 2.15, DRAPE_X = 3.42, DRAPE_TOP = 9.22;
const BAYS = 12, BAY_W = WALL * TAU / BAYS;
// (the lights hung: [how far out, how high, how big]; one great one in the middle, four about it)
const LAMPS = [[0, 7.4, 2.3], [11.2, 6.7, 1.45], [11.2, 6.7, 1.45], [11.2, 6.7, 1.45], [11.2, 6.7, 1.45]];
// (when each thing comes, s from when the hall was asked for. The day out: the sky, then the dark about them, then the
// land under them laid bare; the floor run out, as fast as it runs and how long a board takes to come; the columns,
// the first pair and each pair after, and how long one takes to stand; the cornice after its two columns; the hangings,
// the first and each after, how long one falls; the windows, the first and each after, the moon's own, how long a pane
// takes to come alight; the lights hung let down, how long; the candles on the columns, the first pair and each after;
// the candles of the lights hung, the first light and each after; and when all of it is lit)
const T = {
  sky: [0.22, 0.62], dark: [0.25, 0.7], bare: 0.7,
  boards: 0.75, run: 34, form: 0.2,
  col: 1.05, colStep: 0.12, colRise: 0.5, cornice: 0.32,
  drape: 1.72, drapeStep: 0.07, fall: 0.5,
  win: 2.02, winStep: 0.09, moon: 2.58, pane: 0.3,
  lamp: 1.9, lampStep: 0.07, lower: 0.7,
  sconce: 2.42, sconceStep: 0.055, candle: 2.72, candleStep: 0.075,
  lit: 3.15,
};
// (the hush: the screen all but out before any of it is seen (as Lize's 0.86); while it is built, still dim; once lit,
// a hall lit by candles, where whoever is in it is to be seen)
const DARK = { hush: 0.9, build: 0.72, lit: 0.16 };
// (its going: how long it takes when it is broken; when it is cut short)
const BREAK = 1.6, END = 0.45;
// (the candles on each light hung: on its great ring and its small one; each light's chain, links and their spacing)
const RING_CANDLES = 12, INNER_CANDLES = 6, LINKS = 70, LINK = 0.085;
const CANDLES_A_LAMP = RING_CANDLES + INNER_CANDLES, FLAMES = BAYS + LAMPS.length * CANDLES_A_LAMP;
// (who may stand on its floor at once, and leave a shadow: whoever plays, she, her dancers)
const FEET = 48;

// ---- what its shaders share: noise, the wall as it is lit at any angle and height (the wall itself draws it, and the
// floor throws it back) ----
const NOISE = /* glsl */ `
  float hash1(float n) { return fract(sin(n) * 43758.5453); }
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y); }
  float vnoise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float n = i.x + i.y * 57.0 + i.z * 113.0;
    return mix(mix(mix(hash1(n), hash1(n + 1.0), f.x), mix(hash1(n + 57.0), hash1(n + 58.0), f.x), f.y), mix(mix(hash1(n + 113.0), hash1(n + 114.0), f.x), mix(hash1(n + 170.0), hash1(n + 171.0), f.x), f.y), f.z); }
  float wrapA(float a) { return a - 6.2831853 * floor(a / 6.2831853 + 0.5); }
`;
const WALLFN = /* glsl */ `
  uniform float uB; uniform float uA0; uniform float uLit; uniform float uAmb; uniform float uGo;
  // (which of the two runs a column or a window is in, and how far along it: 0 beside her window, 6 behind whoever plays)
  float bayStep(float a) { return abs(floor(wrapA(a - uA0) / ${(TAU / BAYS).toFixed(6)} + 0.5)); }
  float colStep(float a, out float dx) { float rel = wrapA(a - uA0) / ${(TAU / BAYS).toFixed(6)} - 0.5, ic = floor(rel + 0.5); dx = (rel - ic) * ${BAY_W.toFixed(4)}; return ic >= 0.0 ? ic : -ic - 1.0; }
  // (the light that falls on the wall: the candle on the nearest column, once lit; the lights hung, as they are lit)
  float wallLight(float a, float h) {
    float dx, st = colStep(a, dx);
    float lit = smoothstep(0.0, 0.35, uB - (${T.sconce.toFixed(3)} + st * ${T.sconceStep.toFixed(3)})) * (1.0 - smoothstep(0.0, 0.25, uGo));
    float sc = exp(-dx * dx / 4.5 - (h - 5.4) * (h - 5.4) / 7.0) * lit;
    return 0.04 + uAmb * 0.32 * (1.0 - smoothstep(6.0, 14.0, h) * 0.5) + uLit * (0.3 + 0.5 * smoothstep(-0.5, 5.0, h) * (1.0 - smoothstep(9.0, 16.0, h))) + 1.5 * sc;
  }
  // (the wall at angle a, height h: what it is (albedo), and what shines of it of itself (the glass of its windows))
  vec3 wallAt(float a, float h, out vec3 shine) {
    shine = vec3(0.0);
    float rel = wrapA(a - uA0) / ${(TAU / BAYS).toFixed(6)}, bi = floor(rel + 0.5), xm = (rel - bi) * ${BAY_W.toFixed(4)}, ax = abs(xm), st = abs(bi);
    // (a dark damask)
    vec3 c = vec3(0.05, 0.007, 0.016) * (0.78 + 0.22 * sin(h * 6.0 + sin(xm * 5.0) * 2.4) * sin(xm * 6.0 + cos(h * 3.0)));
    float hd = length(vec2(ax, h - 6.3));
    float win = (h > 1.7 && (h < 6.3 ? ax < 2.0 : hd < 2.0)) ? 1.0 : 0.0;
    float rim = h > 1.55 ? (h < 6.3 ? abs(ax - 2.0) : abs(hd - 2.0)) : 9.0;
    c = mix(c, vec3(0.3, 0.19, 0.07) * (0.75 + 0.25 * sin(h * 21.0)), smoothstep(0.17, 0.1, rim) * (1.0 - win));
    if (win > 0.5) {
      // (its panes come alight one after another, from the foot up; the moon's window last, the moon rising into it)
      float at = st < 0.5 ? ${T.moon.toFixed(3)} : ${T.win.toFixed(3)} + (st - 1.0) * ${T.winStep.toFixed(3)};
      vec2 pane = vec2(floor(xm / 0.8 + 0.5), floor((h - 1.7) / 1.15));
      float pk = smoothstep(0.0, ${T.pane.toFixed(3)}, uB - at - pane.y * 0.035 - hash2(pane + bi * 7.0) * 0.07) * (1.0 - smoothstep(0.0, 0.6, uGo - hash2(pane + 3.0) * 0.3));
      float v = (h - 1.7) / 6.6;
      vec3 sky = mix(vec3(0.15, 0.016, 0.045), vec3(0.018, 0.022, 0.075), smoothstep(0.0, 0.85, v));
      vec2 g = vec2(xm * 9.0 + bi * 13.0, h * 9.0), cell = floor(g);
      sky += vec3(0.7, 0.62, 0.55) * step(0.93, hash2(cell)) * smoothstep(0.3, 0.0, length(fract(g) - 0.5));
      if (st < 0.5) {
        float mk = smoothstep(${(T.moon + 0.12).toFixed(3)}, ${(T.moon + 0.55).toFixed(3)}, uB), md = length(vec2(xm, h - 5.15 + 1.5 * (1.0 - mk)));
        float sea = 0.75 + 0.25 * vnoise(vec2(xm, h) * 2.6);
        sky = mix(sky, vec3(0.95, 0.1, 0.09) * sea, smoothstep(1.18, 1.1, md) * mk);
        sky += vec3(0.4, 0.03, 0.05) * exp(-md * 0.8) * mk;
      }
      float lead = max(smoothstep(0.05, 0.02, abs(fract(xm / 0.8 + 0.5) - 0.5) * 0.8), smoothstep(0.05, 0.02, abs(fract((h - 1.7) / 1.15) - 0.5) * 1.15));
      c = vec3(0.008, 0.006, 0.008);
      shine = sky * pk * (1.0 - lead);
    }
    return c;
  }
`;
const FLOORFN = /* glsl */ `
  // (the floor: squares of four boards, each square across its neighbours; a border of long boards round its rim. Each
  // board: which it is, where its middle is (from the hall's middle), along it, across it)
  void board(vec2 p, out vec3 id, out vec2 mid, out vec2 uv, out float along) {
    float r = length(p);
    if (r > ${(FLOOR_R - 1.1).toFixed(3)}) {
      float a = atan(p.y, p.x), rr = r - ${(FLOOR_R - 1.1).toFixed(3)}, row = floor(rr / 0.22), arc = a * r / 1.7 + row * 0.37, seg = floor(arc);
      id = vec3(seg, row, 7.0); uv = vec2(fract(arc), fract(rr / 0.22)); along = 1.0;
      float am = (seg + 0.5 - row * 0.37) * 1.7 / r, rm = ${(FLOOR_R - 1.1).toFixed(3)} + (row + 0.5) * 0.22; mid = vec2(cos(am), sin(am)) * rm;
      return;
    }
    vec2 q = p / 0.96, cell = floor(q), f = fract(q);
    if (mod(cell.x + cell.y, 2.0) < 0.5) { float i = floor(f.y * 4.0); id = vec3(cell, i); uv = vec2(f.x, fract(f.y * 4.0)); mid = (cell + vec2(0.5, (i + 0.5) / 4.0)) * 0.96; along = 0.0; }
    else { float i = floor(f.x * 4.0); id = vec3(cell, i + 4.0); uv = vec2(f.y, fract(f.x * 4.0)); mid = (cell + vec2((i + 0.5) / 4.0, 0.5)) * 0.96; along = 0.0; }
  }
`;

export function createHall({ scene, camera, fx = null, say = () => {} }) {
  const group = new THREE.Group(); group.visible = false; group.matrixAutoUpdate = true; scene.add(group);
  const clockU = { value: 0 };
  // (what all its pieces are told: its build's clock (s since asked for), the angle of her window, how lit it is (0..1:
  // the candles), how far gone (0..1))
  const U = { uB: { value: -1 }, uA0: { value: 0 }, uLit: { value: 0 }, uAmb: { value: 0 }, uGo: { value: 0 }, uT: clockU };
  const st = { on: false, going: false, goT: 0, goLong: BREAK, rate: 1 / BREAK, t: -1, C: new THREE.Vector3(), from: new THREE.Vector2(), said: new Uint8Array(64), stage: '' };

  // ---- the dark about them: the night that the day goes out into (about the eye, as the sky is) ----
  const skyU = { ...U, uSky: { value: 0 }, uMoon: { value: new THREE.Vector3(0, 0.4, 1) } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: skyU,
    vertexShader: 'varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: NOISE + /* glsl */ `uniform float uSky; uniform float uGo; uniform vec3 uMoon; varying vec3 vL;
      void main() {
        vec3 d = normalize(vL);
        // (the day goes out in patches, as ink takes paper; and comes back so)
        float n = vnoise3(d * 5.0) * 0.7 + vnoise3(d * 23.0) * 0.3;
        float dz = (hash2(gl_FragCoord.xy) - 0.5) * 0.04;
        if (n > uSky * 1.35 - 0.2 + dz || n < uGo * 1.35 - 0.2 + dz) discard;
        float h = clamp(d.y, -1.0, 1.0);
        vec3 c = mix(vec3(0.05, 0.006, 0.02), vec3(0.006, 0.006, 0.02), smoothstep(-0.1, 0.5, h));
        float md = acos(clamp(dot(d, normalize(uMoon)), -1.0, 1.0));
        c = mix(c, vec3(0.6, 0.06, 0.06), smoothstep(0.1, 0.092, md) * smoothstep(0.6, 1.0, uSky));
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -1; sky.visible = false; sky.scale.setScalar(4500); scene.add(sky);

  // ---- its wall and dome: the dark first (it comes in patches out of the day, and is all there is), then a wall of
  // dark damask with tall arched windows, lit by what is lit in the hall; the dome night blue, ribbed in old gold ----
  const ep = [];
  const addE = (g) => { const n = g.index ? g.toNonIndexed() : g; ep.push(...n.attributes.position.array); };
  addE(new THREE.CylinderGeometry(WALL, WALL, HIGH + 9, 128, 1, true).translate(0, (HIGH - 9) / 2, 0));
  addE(new THREE.SphereGeometry(1, 128, 22, 0, TAU, 0, Math.PI / 2).scale(WALL, DOME, WALL).translate(0, HIGH, 0));
  const egeo = new THREE.BufferGeometry(); egeo.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3));
  const encU = { ...U, uDark: { value: 0 } };
  const enclosure = new THREE.Mesh(egeo, new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: encU,
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: NOISE + WALLFN + /* glsl */ `uniform float uDark; varying vec3 vP;
      void main() {
        float h = vP.y, a = atan(vP.z, vP.x);
        float n = vnoise3(vP * 0.18) * 0.72 + vnoise3(vP * 1.7) * 0.28;
        if (n > uDark * 1.35 - 0.2 + (hash2(gl_FragCoord.xy) - 0.5) * 0.04) discard;
        // (going: from its crown down, in patches)
        if (uGo > 0.0 && h + n * 6.0 > 20.0 - uGo * 34.0) discard;
        vec3 c;
        if (h < ${HIGH.toFixed(1)}) {
          vec3 shine; vec3 alb = wallAt(a, h, shine);
          c = alb * wallLight(a, h) + shine;
          c *= 0.35 + 0.65 * smoothstep(-2.0, 1.0, h);
        } else {
          float t = clamp((h - ${HIGH.toFixed(1)}) / ${DOME.toFixed(1)}, 0.0, 1.0), bay = wrapA(a - uA0) / ${(TAU / BAYS).toFixed(6)};
          c = mix(vec3(0.032, 0.012, 0.05), vec3(0.008, 0.006, 0.02), t);
          float rib = smoothstep(0.04, 0.015, abs(fract(bay + 0.5) - 0.5)) * (1.0 - 0.7 * t);
          float ring = smoothstep(0.03, 0.01, abs(fract(t * 3.0 + 0.5) - 0.5)) * step(t, 0.95);
          c = mix(c, vec3(0.3, 0.19, 0.07) * (0.25 + 0.75 * uLit), max(rib, ring * 0.8));
          vec2 g = vec2(bay * 7.0, t * 16.0), cell = floor(g);
          c += vec3(0.6, 0.45, 0.22) * step(0.9, hash2(cell)) * smoothstep(0.24, 0.0, length(fract(g) - 0.5)) * (1.0 - t) * uLit * 0.6;
          c *= 0.04 + 0.95 * uLit + 0.12 * uAmb;
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  enclosure.frustumCulled = false; group.add(enclosure);

  // ---- its floor: squares of dark wood, polished; the dark under it until each board comes ----
  const FN = 84, fgeo = new THREE.PlaneGeometry(FLOOR_R * 2, FLOOR_R * 2, FN, FN).rotateX(-Math.PI / 2);
  const aG = new Float32Array(fgeo.attributes.position.count); fgeo.setAttribute('aG', new THREE.BufferAttribute(aG, 1));
  const lightsU = Array.from({ length: BAYS + LAMPS.length }, () => new THREE.Vector4(0, -50, 0, 0));
  const feetU = Array.from({ length: FEET }, () => new THREE.Vector4(0, 0, 0, 0));
  const flU = { ...U, uDark: encU.uDark, uFlatY: { value: 0 }, uFlatK: { value: 0 }, uFrom: { value: st.from }, uC: { value: st.C }, uL: { value: lightsU }, uFeet: { value: feetU } };
  const floor = new THREE.Mesh(fgeo, new THREE.ShaderMaterial({
    uniforms: flU, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: /* glsl */ `attribute float aG; uniform float uFlatY; uniform float uFlatK; varying vec2 vP; varying vec3 vW;
      void main() { vec3 p = position; p.y = mix(aG - uFlatY, 0.0, uFlatK) + 0.012; vP = p.xz; vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: NOISE + WALLFN + FLOORFN + /* glsl */ `uniform float uDark; uniform vec2 uFrom; uniform vec3 uC; uniform vec4 uL[${BAYS + LAMPS.length}]; uniform vec4 uFeet[${FEET}]; varying vec2 vP; varying vec3 vW;
      void main() {
        vec2 p = vP; float r = length(p);
        if (r > ${FLOOR_R.toFixed(3)}) discard;
        float n0 = vnoise(p * 0.45) * 0.72 + vnoise(p * 4.1) * 0.28;
        if (n0 > uDark * 1.35 - 0.2 + (hash2(gl_FragCoord.xy) - 0.5) * 0.04) discard;
        vec3 id; vec2 mid, uv; float along; board(p, id, mid, uv, along);
        float h1 = hash2(id.xy * 1.37 + id.z * 3.1), h2 = hash2(id.xy + id.z * 7.7 + 4.0);
        // (each board comes in its own time: as far from her feet as it lies, and a little more or less)
        float at = ${T.boards.toFixed(3)} + length(mid - uFrom) / ${T.run.toFixed(1)} + h2 * 0.15;
        float k = smoothstep(at, at + ${T.form.toFixed(3)}, uB);
        // (going: from where she was found, outward, board by board)
        float gone = uGo > 0.0 ? step(length(mid - uFrom) / (length(uFrom) + ${FLOOR_R.toFixed(2)}) + h2 * 0.18, uGo * 1.2) : 0.0;
        if (gone > 0.5) discard;
        // (the wood: each board a shade of its own, its grain along it, the seams dark)
        float grain = 0.5 + 0.5 * sin(uv.y * 11.0 + h1 * 20.0 + sin(uv.x * 5.0 + h1 * 6.0) * 1.3 + vnoise(vec2(uv.x * 3.0 + h1 * 9.0, uv.y * 4.0)) * 2.0) * (0.6 + 0.4 * vnoise(vec2(uv.x * 14.0, uv.y * 3.0 + h1 * 30.0)));
        vec3 wood = mix(vec3(0.022, 0.011, 0.008), vec3(0.052, 0.026, 0.016), h1) * (0.84 + 0.22 * grain);
        float seam = max(smoothstep(0.07, 0.0, min(uv.y, 1.0 - uv.y)), smoothstep(0.012, 0.0, min(uv.x, 1.0 - uv.x)) * along);
        wood *= 1.0 - 0.6 * seam;
        // (a little lit by the lights hung, most under them)
        float pool = 0.45 + 0.7 * uAmb + 0.75 * uLit * (0.55 + 0.45 * exp(-r * r / 90.0));
        vec3 c = wood * pool;
        // (polished: what is about it is seen in it. Each board lies a hair out of true, so that what it throws back is
        // broken board by board; a look thrown back off it meets the wall, and shows what is there)
        vec3 N = normalize(vec3((h1 - 0.5) * 0.018 + (along > 0.5 ? 0.0 : 0.004 * sin(uv.x * 40.0)), 1.0, (h2 - 0.5) * 0.018));
        vec3 eye = cameraPosition - uC, P = vec3(p.x, vW.y - uC.y, p.y), V = normalize(eye - P), Rf = reflect(-V, N);
        Rf.y = max(Rf.y, 0.002);
        vec2 rd = normalize(Rf.xz + 1e-5); float b = dot(p, rd), s = -b + sqrt(max(b * b - dot(p, p) + ${(WALL * WALL).toFixed(2)}, 0.0));
        float hh = Rf.y * s / max(length(Rf.xz), 1e-4), ha = atan(p.y + rd.y * s, p.x + rd.x * s);
        vec3 seen;
        if (hh < ${HIGH.toFixed(1)}) { vec3 shine; vec3 alb = wallAt(ha, hh, shine); seen = alb * wallLight(ha, hh) + shine; }
        else seen = vec3(0.02, 0.01, 0.03) * (0.3 + uLit);
        float fres = 0.07 + 0.55 * pow(1.0 - max(dot(V, N), 0.0), 5.0);
        // (and under each candle and each light hung, a long light on it, that goes as the eye goes)
        vec3 glint = vec3(0.0);
        for (int i = 0; i < ${BAYS + LAMPS.length}; i++) {
          vec4 L = uL[i]; if (L.w <= 0.001) continue;
          vec3 Hh = normalize(normalize(L.xyz - P) + V);
          float sp = pow(max(dot(N, Hh), 0.0), 260.0) * L.w;
          glint += vec3(1.5, 0.82, 0.36) * sp;
        }
        // (a dark soft shadow under each who stands on it: none of them a true round, and what is under them throws
        // nothing back)
        float shade = 0.0, wob = 0.82 + 0.36 * vnoise(p * 2.3);
        for (int i = 0; i < ${FEET}; i++) {
          vec4 F = uFeet[i]; if (F.w <= 0.001) continue;
          vec2 d = p - F.xy; float q = dot(d, d); if (q > 4.4) continue;
          vec2 dd = vec2(d.x * cos(F.z) + d.y * sin(F.z), -d.x * sin(F.z) + d.y * cos(F.z)) / vec2(1.55, 1.2);
          shade = max(shade, F.w * (1.0 - smoothstep(0.22, 1.0, length(dd) / wob)));
        }
        float graze = 0.12 + 0.88 * pow(1.0 - max(dot(V, N), 0.0), 2.0);
        c += (seen * fres + glint * 0.6 * graze) * (1.0 - 0.9 * shade) * (1.0 - seam * 0.5);
        c *= 1.0 - 0.92 * shade;
        // (where no board is yet, the dark)
        c = mix(vec3(0.004, 0.002, 0.004), c, k);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  floor.frustumCulled = false; group.add(floor);

  // ---- the panelling at the wall's foot (dark wood, a rail of old gold) and the cornice at its head: one round ----
  const wp = [], wk = [];
  const ringOf = (prof, part, seg = 160) => { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); const n = g.toNonIndexed(); wp.push(...n.attributes.position.array); for (let i = 0; i < n.attributes.position.count; i++) wk.push(part); };
  ringOf([[WALL + 0.05, -0.6], [WALL - 0.16, -0.6], [WALL - 0.16, 0.12], [WALL - 0.1, 0.18], [WALL - 0.1, 1.05], [WALL - 0.2, 1.12], [WALL - 0.22, 1.2], [WALL - 0.2, 1.28], [WALL - 0.08, 1.33], [WALL + 0.05, 1.36]], 0);
  ringOf([[WALL + 0.05, 9.05], [WALL - 0.12, 9.08], [WALL - 0.22, 9.2], [WALL - 0.28, 9.4], [WALL - 0.42, 9.55], [WALL - 0.6, 9.75], [WALL - 0.62, 9.95], [WALL - 0.5, 10.05], [WALL - 0.55, 10.2], [WALL + 0.05, 10.3]], 1);
  const wgeo = new THREE.BufferGeometry(); wgeo.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wgeo.setAttribute('aPart', new THREE.Float32BufferAttribute(wk, 1)); wgeo.computeVertexNormals();
  const trim = new THREE.Mesh(wgeo, new THREE.ShaderMaterial({
    uniforms: flU, side: THREE.DoubleSide,
    vertexShader: NOISE + /* glsl */ `attribute float aPart; uniform float uB; uniform vec2 uFrom; uniform float uGo; varying vec3 vP; varying vec3 vN; varying float vPart; varying float vK;
      void main() {
        vec3 p = position; float a = atan(p.z, p.x); vPart = aPart; vN = normal;
        // (the panelling comes up out of the floor where the boards reach it)
        vec2 rim = vec2(cos(a), sin(a)) * ${FLOOR_R.toFixed(2)};
        float at = ${T.boards.toFixed(3)} + length(rim - uFrom) / ${T.run.toFixed(1)} + 0.12 + hash1(floor(a * 30.0)) * 0.05;
        float k = aPart < 0.5 ? smoothstep(at, at + 0.32, uB) : 1.0;
        float down = aPart < 0.5 ? (1.0 - smoothstep(0.0, 0.6, uGo - hash1(floor(a * 12.0)) * 0.3)) : 1.0;
        k *= down; vK = k;
        p.y -= (1.0 - k * (2.0 - k)) * 1.7;
        vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: NOISE + WALLFN + /* glsl */ `varying vec3 vP; varying vec3 vN; varying float vPart; varying float vK;
      void main() {
        float a = atan(vP.z, vP.x), h = vP.y;
        if (vPart < 0.5 && (h < 0.0 || vK <= 0.001)) discard;
        if (vPart > 0.5) {
          // (the cornice: carved along from each column's head to the next, once both stand)
          float dx, cs = colStep(a, dx), far = abs(dx) / ${(BAY_W / 2).toFixed(3)};
          float at = ${T.col.toFixed(3)} + cs * ${T.colStep.toFixed(3)} + ${T.colRise.toFixed(3)} * 0.75;
          float grow = (uB - at) / ${T.cornice.toFixed(3)} - (1.0 - far) - vnoise(vec2(a * 60.0, h * 6.0)) * 0.25;
          if (grow < 0.0) discard;
          if (uGo > 0.0 && h + vnoise(vec2(a * 20.0, 1.0)) * 4.0 > 20.0 - uGo * 34.0) discard;
        }
        vec3 n = normalize(vN); float up = abs(n.y), lit = wallLight(a, h);
        vec3 c;
        if (vPart < 0.5) {
          // (dark wood in panels; the rail old gold)
          float panel = smoothstep(0.03, 0.0, abs(fract(a * ${(WALL / 1.4).toFixed(3)}) - 0.5) - 0.44) * step(0.25, h) * step(h, 0.95);
          c = vec3(0.032, 0.014, 0.011) * (0.85 + 0.15 * sin(a * 900.0 + h * 3.0)) * (1.0 - 0.4 * panel);
          c = mix(c, vec3(0.32, 0.2, 0.07), smoothstep(1.1, 1.14, h) * smoothstep(1.32, 1.28, h));
        } else {
          c = mix(vec3(0.05, 0.03, 0.02), vec3(0.34, 0.22, 0.08), smoothstep(0.3, 0.8, up) * 0.6 + 0.4 * step(0.5, fract(h * 4.0)));
        }
        c *= lit * (0.55 + 0.45 * up);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  trim.frustumCulled = false; group.add(trim);

  // ---- its columns: pale stone, fluted, a foot and a head of old gold; a candle on each, toward the middle ----
  const cp = [], cn = [], ck = [];
  const addC = (g, part) => { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.normal) n.computeVertexNormals(); cp.push(...n.attributes.position.array); cn.push(...n.attributes.normal.array); for (let i = 0; i < n.attributes.position.count; i++) ck.push(part); };
  {
    const prof = [[0.001, 0], [0.62, 0], [0.62, 0.3], [0.55, 0.34], [0.57, 0.44], [0.47, 0.5], [0.44, 0.58], [0.42, 0.66]];
    for (let i = 0; i <= 24; i++) { const y = 0.66 + (i / 24) * (8.0 - 0.66); prof.push([0.42 - 0.05 * (i / 24) + 0.02 * Math.sin((i / 24) * Math.PI), y]); }
    prof.push([0.41, 8.1], [0.38, 8.18], [0.42, 8.26], [0.5, 8.5], [0.58, 8.72], [0.66, 8.86], [0.7, 8.9], [0.7, COL_H], [0.001, COL_H]);
    const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 64), pos = g.attributes.position;
    // (fluted: sixteen hollows down its shaft)
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (y > 0.7 && y < 7.98) { const th = Math.atan2(x, z), f = 1 - 0.07 * Math.pow(0.5 + 0.5 * Math.cos(th * 16), 2.5); pos.setXYZ(i, x * f, y, z * f); } }
    g.computeVertexNormals(); addC(g, 0);
    // (its candle: an arm of old gold out toward the middle, a cup, the candle)
    const arm = new THREE.CylinderGeometry(0.028, 0.034, 0.62, 8).rotateX(Math.PI / 2).translate(0, 4.72, 0.62); addC(arm, 1);
    const knee = new THREE.CylinderGeometry(0.024, 0.024, 0.3, 8).translate(0, 4.62, 0.44).rotateX(0); addC(knee, 1);
    addC(new THREE.LatheGeometry([[0.001, 0], [0.05, 0.0], [0.09, 0.07], [0.1, 0.1], [0.04, 0.09], [0.001, 0.09]].map(([r, y]) => new THREE.Vector2(r, y)), 14).translate(0, 4.74, 0.9), 1);
    addC(new THREE.CylinderGeometry(0.038, 0.04, 0.24, 10).translate(0, 4.95, 0.9), 2);
  }
  const cgeo = new THREE.BufferGeometry(); cgeo.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cgeo.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3)); cgeo.setAttribute('aPart', new THREE.Float32BufferAttribute(ck, 1));
  const colU = { ...U };
  const columns = new THREE.InstancedMesh(cgeo, new THREE.ShaderMaterial({
    uniforms: colU,
    vertexShader: /* glsl */ `attribute float aPart; varying vec3 vN; varying vec3 vL; varying vec3 vG; varying float vPart;
      void main() { vPart = aPart; vL = position; vec4 g = instanceMatrix * vec4(position, 1.0); vG = g.xyz; vN = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * g; }`,
    fragmentShader: NOISE + WALLFN + /* glsl */ `varying vec3 vN; varying vec3 vL; varying vec3 vG; varying float vPart;
      void main() {
        // (it stands up out of the floor: nothing of it under it)
        if (vG.y < 0.0) discard;
        vec3 n = normalize(vN), toMid = normalize(vec3(-vG.x, 6.5 - vG.y, -vG.z));
        float a = atan(vG.z, vG.x), lam = 0.5 + 0.5 * dot(n, toMid), lit = wallLight(a, vG.y) * (0.6 + 0.7 * lam);
        vec3 c;
        if (vPart < 0.5) {
          vec3 stone = vec3(0.15, 0.14, 0.16) * (0.9 + 0.1 * vnoise(vL.xy * vec2(9.0, 2.0)));
          float gold = step(vL.y, 0.32) + step(8.08, vL.y) * step(vL.y, 8.3) + step(8.86, vL.y);
          c = mix(stone, vec3(0.34, 0.21, 0.07) * (0.8 + 0.4 * abs(n.y)), clamp(gold, 0.0, 1.0));
        } else if (vPart < 1.5) c = vec3(0.34, 0.21, 0.07) * (0.7 + 0.5 * abs(n.y));
        else c = vec3(0.5, 0.46, 0.4);
        c *= lit;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }), BAYS);
  columns.frustumCulled = false; columns.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(columns);

  // ---- its hangings: crimson, heavy, in folds, a fringe of old gold at their head; two to each window ----
  const dgeo = new THREE.PlaneGeometry(1, 1, 20, 44).translate(0, 0.5, 0);
  const aD = new THREE.InstancedBufferAttribute(new Float32Array(BAYS * 2 * 4), 4); dgeo.setAttribute('aD', aD);
  const drU = { ...U, uFall: { value: T.fall } };
  const drapes = new THREE.InstancedMesh(dgeo, new THREE.ShaderMaterial({
    uniforms: drU, side: THREE.DoubleSide,
    vertexShader: NOISE + /* glsl */ `attribute vec4 aD; uniform float uB; uniform float uFall; uniform float uGo; varying vec2 vUv; varying float vFold; varying vec3 vG; varying float vHem;
      void main() {
        float u = clamp((uB - aD.x) / uFall, 0.0, 1.0);
        float go = clamp((uGo - aD.y * 0.35) / 0.5, 0.0, 1.0);
        if (u <= 0.0 || go >= 1.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
        float s = 1.0 - position.y, W = ${DRAPE_W.toFixed(2)}, HD = ${(DRAPE_TOP + 0.08).toFixed(2)};
        // (it falls from its head, unrolling: what is not yet let down is gathered at the hem as it goes)
        float e = 1.0 - pow(1.0 - u, 2.6), L = e, down = min(s, L), roll = max(s - L, 0.0);
        float x = position.x * W;
        float ph = x * 4.4 + aD.y * 9.0 + s * 0.9;
        float z = 0.14 * sin(ph) * (0.5 + 0.5 * s) + 0.045 * sin(x * 11.0 + aD.y * 5.0 + s * 2.0);
        // (and it swings a little once down, and settles)
        float since = uB - aD.x - uFall;
        z += since > 0.0 ? 0.22 * exp(-since * 2.6) * sin(since * 6.5 + aD.y * 3.0) * s * s : 0.0;
        z += roll * 0.55 + 0.03 * sin(roll * 40.0 + x * 3.0) * step(0.001, roll);
        float y = -down * HD + roll * 0.18;
        // (its foot a little heaped on the floor)
        z += smoothstep(0.985, 1.0, s) * 0.12 * (1.0 - roll);
        // (going: it sinks and folds)
        y -= go * go * HD * 0.4 * s;
        vec3 p = vec3(x * (1.0 - 0.06 * s * (1.0 - e)), ${DRAPE_TOP.toFixed(2)} + y, z);
        vUv = vec2(position.x, s); vFold = sin(ph); vHem = L;
        vec4 g = instanceMatrix * vec4(p, 1.0); vG = g.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * g;
      }`,
    fragmentShader: NOISE + WALLFN + /* glsl */ `varying vec2 vUv; varying float vFold; varying vec3 vG; varying float vHem;
      void main() {
        if (vG.y < -0.02) discard;
        float a = atan(vG.z, vG.x), lit = wallLight(a, vG.y);
        float sheen = pow(0.5 + 0.5 * vFold, 3.0);
        vec3 c = vec3(0.2, 0.01, 0.03) * (0.28 + 0.72 * (0.5 + 0.5 * vFold)) + vec3(0.12, 0.02, 0.03) * sheen;
        // (a fringe of old gold at its head)
        float fr = smoothstep(0.035, 0.025, vUv.y) * (0.6 + 0.4 * step(0.5, fract(vUv.x * 40.0)));
        c = mix(c, vec3(0.34, 0.21, 0.07), fr);
        c *= lit * (0.7 + 0.3 * smoothstep(1.0, 0.3, vUv.y));
        gl_FragColor = vec4(c, 1.0);
      }`,
  }), BAYS * 2);
  drapes.frustumCulled = false; group.add(drapes);

  // ---- its lights hung: a great ring of old gold and a small one over it, arms to a stem, a bowl under; candles on
  // both rings; a chain to the dome ----
  const lp = [], ln = [], lk = [];
  const addL = (g, part) => { const n = g.index ? g.toNonIndexed() : g; if (!n.attributes.normal) n.computeVertexNormals(); lp.push(...n.attributes.position.array); ln.push(...n.attributes.normal.array); for (let i = 0; i < n.attributes.position.count; i++) lk.push(part); };
  const tubeL = (a, b, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g; };
  const candleAt = [];
  addL(new THREE.TorusGeometry(1, 0.04, 7, 48).rotateX(Math.PI / 2), 0);
  addL(new THREE.TorusGeometry(0.6, 0.032, 7, 36).rotateX(Math.PI / 2).translate(0, 0.42, 0), 0);
  addL(new THREE.LatheGeometry([[0.001, -0.62], [0.08, -0.6], [0.16, -0.48], [0.2, -0.32], [0.14, -0.2], [0.06, -0.12], [0.05, 0.0], [0.07, 0.08], [0.04, 0.2], [0.05, 0.5], [0.08, 0.58], [0.04, 0.66], [0.035, 0.9], [0.001, 0.9]].map(([r, y]) => new THREE.Vector2(r, y)), 16), 0);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; addL(tubeL([0, 0.15, 0], [Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5], 0.018), 0); addL(tubeL([Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5], [Math.cos(a) * 0.98, 0.0, Math.sin(a) * 0.98], 0.018), 0); }
  for (let i = 0; i < RING_CANDLES + INNER_CANDLES; i++) {
    const inner = i >= RING_CANDLES, a = inner ? ((i - RING_CANDLES) / INNER_CANDLES) * TAU + 0.3 : (i / RING_CANDLES) * TAU, r = inner ? 0.6 : 1, y = inner ? 0.42 : 0;
    addL(new THREE.LatheGeometry([[0.001, 0], [0.03, 0], [0.065, 0.04], [0.07, 0.06], [0.03, 0.055], [0.001, 0.055]].map(([q, h]) => new THREE.Vector2(q, h)), 10).translate(Math.cos(a) * r, y + 0.02, Math.sin(a) * r), 0);
    addL(new THREE.CylinderGeometry(0.026, 0.028, 0.15, 8).translate(Math.cos(a) * r, y + 0.15, Math.sin(a) * r), 1);
    candleAt.push([Math.cos(a) * r, y + 0.235, Math.sin(a) * r]);
  }
  for (let i = 0; i < LINKS; i++) addL(new THREE.TorusGeometry(LINK * 0.55, 0.012, 5, 10).scale(1, 1.5, 1).rotateY(i % 2 ? Math.PI / 2 : 0).translate(0, 0.95 + i * LINK, 0), 0);
  const lgeo = new THREE.BufferGeometry(); lgeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lgeo.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3)); lgeo.setAttribute('aPart', new THREE.Float32BufferAttribute(lk, 1));
  const lamps = new THREE.InstancedMesh(lgeo, new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: /* glsl */ `attribute float aPart; varying vec3 vN; varying float vPart; varying vec3 vG;
      void main() { vPart = aPart; vec4 g = instanceMatrix * vec4(position, 1.0); vG = g.xyz; vN = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * g; }`,
    fragmentShader: NOISE + /* glsl */ `uniform float uLit; uniform float uAmb; uniform float uGo; varying vec3 vN; varying float vPart; varying vec3 vG;
      void main() {
        if (uGo > 0.0 && vnoise(vG.xz * 3.0 + vG.y) < uGo * 1.4 - 0.25) discard;
        vec3 n = normalize(vN);
        vec3 c = vPart < 0.5 ? vec3(0.3, 0.19, 0.06) * (0.4 + 0.6 * max(n.y, 0.0) + 0.3 * max(-n.y, 0.0)) : vec3(0.55, 0.5, 0.42);
        c *= 0.25 + 1.1 * uLit + 0.5 * uAmb;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }), LAMPS.length);
  lamps.frustumCulled = false; lamps.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(lamps);

  // ---- the candles' flames: each a flame's shape, alive, coming from a spark when lit (not a round glow) ----
  const flGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const igeo = new THREE.InstancedBufferGeometry(); igeo.index = flGeo.index; igeo.setAttribute('position', flGeo.attributes.position); igeo.setAttribute('uv', flGeo.attributes.uv);
  const aF = new THREE.InstancedBufferAttribute(new Float32Array(FLAMES * 4), 4); aF.setUsage(THREE.DynamicDrawUsage); igeo.setAttribute('aF', aF);
  const aS = new THREE.InstancedBufferAttribute(new Float32Array(FLAMES), 1); for (let i = 0; i < FLAMES; i++) aS.setX(i, Math.random()); igeo.setAttribute('aS', aS);
  igeo.instanceCount = FLAMES;
  const flames = new THREE.Mesh(igeo, new THREE.ShaderMaterial({
    uniforms: { uT: clockU }, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `attribute vec4 aF; attribute float aS; uniform float uT; varying vec2 vUv; varying float vS; varying float vK;
      void main() {
        vUv = uv; vS = aS; vK = aF.w;
        if (aF.w <= 0.002) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        float k = min(aF.w, 1.0), w = 0.075 * (0.5 + 0.5 * k), h = 0.2 * k * (0.9 + 0.12 * sin(uT * 13.0 + aS * 40.0));
        vec3 p = (modelMatrix * vec4(aF.xyz, 1.0)).xyz + right * (uv.x - 0.5) * w + vec3(0.0, uv.y * h, 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `uniform float uT; varying vec2 vUv; varying float vS; varying float vK;
      void main() {
        float y = vUv.y, x = (vUv.x - 0.5) * 2.0;
        float sway = (0.16 * sin(uT * 7.0 + vS * 30.0) + 0.08 * sin(uT * 17.0 + vS * 11.0)) * y * y;
        float w = 1.05 * pow(max(y, 0.0), 0.55) * pow(max(1.0 - y, 0.0), 0.9) + 0.02;
        float d = abs(x - sway) / w;
        float a = smoothstep(1.0, 0.55, d) * smoothstep(0.0, 0.06, y);
        if (a < 0.01) discard;
        float core = smoothstep(0.7, 0.1, d) * smoothstep(0.75, 0.25, y);
        vec3 c = mix(vec3(1.3, 0.32, 0.06), vec3(2.6, 1.5, 0.55), smoothstep(0.95, 0.4, d));
        c = mix(c, vec3(3.4, 2.7, 1.6), core);
        c = mix(c, vec3(0.3, 0.3, 0.8), smoothstep(0.12, 0.0, y) * 0.6);
        gl_FragColor = vec4(c, a * clamp(vK, 0.0, 1.0));
      }`,
  }));
  flames.frustumCulled = false; flames.renderOrder = 7; group.add(flames);

  // ---- where each piece is, and its times ----
  const colAt = [], colStepOf = [], drapeAt = [], lampPos = [];
  for (let i = 0; i < BAYS; i++) colStepOf.push(Math.min(i, BAYS - 1 - i));
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1), e3 = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
  const ease = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
  const out = (u) => { u = Math.min(1, Math.max(0, u)); return 1 - (1 - u) * (1 - u); };
  /** Lay it about C, its floor at y. */
  function lay(C, y, real) {
    st.C.set(C.x, y, C.z); group.position.copy(st.C);
    const pos = fgeo.attributes.position;
    for (let i = 0; i < pos.count; i++) aG[i] = real(C.x + pos.getX(i), C.z + pos.getZ(i));
    fgeo.attributes.aG.needsUpdate = true;
  }
  function place(a0) {
    colAt.length = 0; drapeAt.length = 0;
    for (let i = 0; i < BAYS; i++) colAt.push(a0 + (i + 0.5) * (TAU / BAYS));
    // (the hangings: in the order of the bay they hang in, the one nearer her window first)
    for (let i = 0; i < BAYS; i++) {
      const bayA = a0 + i * (TAU / BAYS), step = Math.min(i, BAYS - i);
      for (let side = -1; side <= 1; side += 2) {
        const j = i * 2 + (side > 0 ? 1 : 0), a = bayA + side * (DRAPE_X / WALL), toward = (i === 0 ? 0 : (side > 0) === (i <= 6) ? 0 : 1);
        drapeAt.push(a);
        aD.setXYZW(j, T.drape + step * T.drapeStep + toward * 0.03 + Math.random() * 0.02, Math.random(), side, 0);
        m4.compose(v3.set(Math.cos(a) * DRAPE_R, 0, Math.sin(a) * DRAPE_R), q4.setFromAxisAngle(UP, Math.atan2(-Math.cos(a), -Math.sin(a))), s3.set(1, 1, 1));
        drapes.setMatrixAt(j, m4);
      }
    }
    aD.needsUpdate = true; drapes.instanceMatrix.needsUpdate = true;
    // (the four lights about the great one: at the corners between her window and the sides)
    lampPos.length = 0;
    LAMPS.forEach(([r, y, s], i) => { const a = a0 + Math.PI / 4 + (i - 1) * (Math.PI / 2); lampPos.push([Math.cos(a) * r, y, Math.sin(a) * r, s]); });
  }
  const lampsT = (i) => T.lamp + i * T.lampStep, candleT = (i) => T.candle + i * T.candleStep, colT = (i) => T.col + colStepOf[i] * T.colStep, sconceT = (i) => T.sconce + colStepOf[i] * T.sconceStep;
  const winT = (step) => (step === 0 ? T.moon : T.win + (step - 1) * T.winStep);
  /** What is lit of it, 0 to 1 (the candles, lit one after another). */
  function litShare(t) { return ease((t - T.sconce) / (T.lit - T.sconce)); }
  let goK = 0;
  function pose(t) {
    // (the columns: each stands up out of the floor in its turn; going, each sinks back in its own)
    for (let i = 0; i < BAYS; i++) {
      const a = colAt[i], u = out((t - colT(i)) / T.colRise), sink = ease((goK - 0.2 - (i % 4) * 0.08) / 0.5);
      const y = -(COL_H + 0.3) * (1 - u) - (COL_H + 0.3) * sink;
      m4.compose(v3.set(Math.cos(a) * COL_R, y, Math.sin(a) * COL_R), q4.setFromAxisAngle(UP, Math.atan2(-Math.cos(a), -Math.sin(a))), s3.set(1, 1, 1));
      columns.setMatrixAt(i, m4);
      // (its candle, where the column stands now)
      tmp.set(0, 5.07, 0.9).applyMatrix4(m4);
      const lit = ease((t - sconceT(i)) / 0.25) * (1 - ease(goK / 0.15 - (i % 3) * 0.3));
      aF.setXYZW(i, tmp.x, tmp.y, tmp.z, lit * (u > 0.99 ? 1 : 0));
      lightsU[i].set(tmp.x, tmp.y + 0.1, tmp.z, lit * 0.8);
      if (u > 0 && u < 1 && !st.said[i] && fx) { st.said[i] = 1; for (let q = 0; q < 5; q++) { const r = Math.random() * 0.9; fx.spawn({ kind: 2, x: st.C.x + Math.cos(a) * COL_R + (Math.random() - 0.5) * r, y: st.C.y + 0.2, z: st.C.z + Math.sin(a) * COL_R + (Math.random() - 0.5) * r, vx: (Math.random() - 0.5) * 1.2, vy: 0.3 + Math.random() * 0.5, vz: (Math.random() - 0.5) * 1.2, life: 1.1 + Math.random() * 0.6, size: [0.5, 1.4], colour: [0.03, 0.018, 0.026], alpha: 0.55, drag: 1.6 }); } }
    }
    columns.instanceMatrix.needsUpdate = true;
    // (the lights hung: let down from the dome on their chains, swinging a little as they stop; then lit candle by candle)
    for (let i = 0; i < LAMPS.length; i++) {
      const [x, y, z, s] = lampPos[i], u = (t - lampsT(i)) / T.lower, e = out(u), since = t - lampsT(i) - T.lower;
      const sw = since > 0 ? 0.045 * Math.exp(-since * 1.8) * Math.sin(since * 4.2 + i) : 0, rise = ease((goK - 0.1) / 0.6) * 8;
      const vis = u > 0 ? 1 : 0;
      m4.compose(v3.set(x, y + (1 - e) * 7.5 + rise, z), q4.setFromEuler(e3.set(sw, i * 0.4, sw * 0.6)), s3.set(s * vis, s * vis, s * vis));
      lamps.setMatrixAt(i, m4);
      let litN = 0;
      for (let c = 0; c < CANDLES_A_LAMP; c++) {
        const ct = candleT(i) + (c / CANDLES_A_LAMP) * 0.22, lit = ease((t - ct) / 0.18) * (1 - ease(goK / 0.12 - ((c * 7) % 5) * 0.12)) * vis;
        const [cx, cy, cz] = candleAt[c]; tmp.set(cx, cy, cz).applyMatrix4(m4);
        aF.setXYZW(BAYS + i * CANDLES_A_LAMP + c, tmp.x, tmp.y, tmp.z, lit * (0.85 + 0.25 * (s > 2 ? 1 : 0)));
        litN += lit;
      }
      lightsU[BAYS + i].set(x, y + (1 - e) * 7.5 + rise + 0.1 * s, z, (litN / CANDLES_A_LAMP) * 2.6 * (s > 2 ? 1.4 : 1));
    }
    lamps.instanceMatrix.needsUpdate = true; aF.needsUpdate = true;
  }
  /** The cues: each thing as it comes, said once. */
  function cues(t) {
    const C = st.C, once = (k) => (st.said[32 + k] ? false : (st.said[32 + k] = 1));
    if (t >= T.boards && once(0)) say('boards', { p: C.clone() });
    for (let i = 0; i < BAYS; i++) if (t >= colT(i) && !st.said[16 + i]) { st.said[16 + i] = 1; const a = colAt[i]; say('column', { i, n: BAYS, p: new THREE.Vector3(C.x + Math.cos(a) * COL_R, C.y, C.z + Math.sin(a) * COL_R) }); }
    if (t >= T.drape && once(1)) say('drape', { p: C.clone().setY(C.y + DRAPE_TOP) });
    if (t >= T.win && once(2)) say('window', { p: C.clone().setY(C.y + 5) });
    // (each light, as it is lit: the candles on the columns, then the lights hung)
    const order = BAYS + LAMPS.length;
    for (let i = 0; i < BAYS; i++) if (t >= sconceT(i) && once(3 + i)) { const a = colAt[i]; say('candle', { i: colStepOf[i] * 2 + (i < 6 ? 0 : 1), n: order, p: new THREE.Vector3(C.x + Math.cos(a) * (COL_R - 0.9), C.y + 5, C.z + Math.sin(a) * (COL_R - 0.9)) }); }
    for (let i = 0; i < LAMPS.length; i++) if (t >= candleT(i) && once(3 + BAYS + i)) { const [x, y, z] = lampPos[i]; say('candle', { i: BAYS + i, n: order, p: new THREE.Vector3(C.x + x, C.y + y, C.z + z) }); }
  }
  /** The shadows under whoever stands on it: whoever plays, she, her dancers. */
  let feetN = 0;
  function put(x, z, w, yaw) { if (feetN < FEET) feetU[feetN++].set(x - st.C.x, z - st.C.z, yaw, w); }
  function feetFrom(s) {
    feetN = 0;
    if (s.you) put(s.you.x, s.you.z, 0.85, s.youYaw ?? 0);
    if (s.her && (s.herK ?? 1) > 0.02) put(s.her.x, s.her.z, 0.85 * (s.herK ?? 1), s.herYaw ?? 0);
    if (s.dancers) for (const d of s.dancers) { if (d.fade > 0.02) put(d.at.x, d.at.z, 0.8 * d.fade, d.yaw ?? 0); }
    for (let i = feetN; i < FEET; i++) feetU[i].w = 0;
  }
  function show(v) { group.visible = v; sky.visible = v; }
  const hall = {
    start(C, { y, real, front, moon }) {
      st.on = true; st.going = false; goK = 0; st.goT = 0; st.rate = 1 / BREAK; st.t = 0; st.said.fill(0); st.stage = 'hush';
      lay(C, y, real);
      U.uA0.value = front; U.uB.value = 0; U.uLit.value = 0; U.uAmb.value = 0; U.uGo.value = 0; encU.uDark.value = 0; skyU.uSky.value = 0;
      if (moon) skyU.uMoon.value.copy(moon);
      // (she stands where the hall was asked for; the floor runs out from her feet)
      place(front);
      for (let i = 0; i < FEET; i++) feetU[i].w = 0;
      for (let i = 0; i < lightsU.length; i++) lightsU[i].w = 0;
      pose(0); show(true);
      say('hush', { p: st.C.clone() });
    },
    /** The highest the land comes under its floor about C (read at every point of the floor, as it will be laid). */
    landTop(C, real) {
      const pos = fgeo.attributes.position; let top = -1e9;
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); if (x * x + z * z <= (FLOOR_R + 0.6) ** 2) top = Math.max(top, real(C.x + x, C.z + z)); }
      return top;
    },
    /** Where the floor begins to run from (her feet, from the hall's middle). */
    from(x, z) { st.from.set(x - st.C.x, z - st.C.z); },
    darkWant(t) { return t < T.boards ? DARK.hush : t < T.lit ? DARK.build : DARK.lit; },
    frame(dt, s) {
      clockU.value += dt;
      if (!group.visible) return;
      sky.position.copy(camera.position);
      if (st.going) {
        st.goT += dt; goK = Math.min(1, goK + dt * st.rate); U.uGo.value = goK;
        // (the floor still follows the land as the levelling goes, that nobody stands in it)
        if (s) flU.uFlatK.value = s.flatK;
        skyU.uSky.value = 1;
        pose(st.t); U.uLit.value = litShare(st.t) * (1 - ease(goK / 0.5));
        // (what is left of it is seen by the day coming back, not as black against it)
        U.uAmb.value = Math.max(U.uAmb.value * (1 - ease(goK / 0.5)), 2.2 * ease(goK / 0.45));
        if (s) feetFrom(s);
        if (goK >= 1) { show(false); st.on = false; st.going = false; st.stage = ''; }
        return;
      }
      if (!s) return;
      const t = st.t = s.t; U.uB.value = t;
      skyU.uSky.value = ease((t - T.sky[0]) / (T.sky[1] - T.sky[0]));
      encU.uDark.value = ease((t - T.dark[0]) / (T.dark[1] - T.dark[0]));
      U.uLit.value = litShare(t); U.uAmb.value = ease((t - T.boards) / 0.8) * (1 - U.uLit.value);
      flU.uFlatK.value = s.flatK; flU.uFlatY.value = st.C.y;
      st.stage = t < T.boards ? 'hush' : t < T.col ? 'boards' : t < T.drape ? 'columns' : t < T.win ? 'hangings' : t < T.sconce ? 'windows' : t < T.lit ? 'candles' : 'lit';
      pose(t); if (t < T.lit + 0.5) cues(t); feetFrom(s);
    },
    breakStart(from) { if (!st.on || st.going) return; st.going = true; st.goT = 0; st.rate = 1 / BREAK; if (from) st.from.set(from.x - st.C.x, from.z - st.C.z); st.stage = 'breaking'; },
    end() {
      if (!group.visible) { st.on = false; return; }
      // (cut short, or what was left of its going: over a little while still, never at once)
      if (!st.going) { st.going = true; st.goT = 0; st.rate = 1 / END; }
      else st.rate = Math.max(st.rate, (1 - goK) / END);
      st.stage = 'ending';
    },
    clear() { show(false); st.on = false; st.going = false; goK = 0; U.uGo.value = 0; st.stage = ''; },
    get on() { return group.visible; },
    get lights() { return lightsU.map((l) => [l.x, l.y, l.z, l.w]); },
    get debug() { return { stage: st.stage, t: +st.t.toFixed(2), lit: +U.uLit.value.toFixed(2), go: +goK.toFixed(2), shown: group.visible, columns: colAt.length ? colAt.map((_, i) => +out((st.t - colT(i)) / T.colRise).toFixed(2)) : [], from: [+st.from.x.toFixed(2), +st.from.y.toFixed(2)], front: +U.uA0.value.toFixed(3), C: [+st.C.x.toFixed(2), +st.C.y.toFixed(3), +st.C.z.toFixed(2)], lamps: lampPos.map((l) => l.map((v) => +v.toFixed(2))) }; },
    T, DARK, WALL, FLOOR_R, BARE: T.bare, KEEP: COL_R - 1.25,
  };
  return hall;
}
