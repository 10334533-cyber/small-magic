// How the painted world is finally seen.
//   1. shafts of sun: where the sun is in front of the eye and things stand between, light streams past them;
//   2. bright things glow a little into what is round them;
//   3. it is brought into the range a screen can show, kept rich in colour, and the corners are let fall away.
// The staff is drawn last, by itself, over everything.
import * as THREE from 'three';
import { SIGIL } from './sigil.js';

/** The colours of an instant held (see `pyre`), when none are given: fire's, dark to light. */
const PYRE_FIRE = [[0.44, 0.03, 0.0], [1.0, 0.42, 0.04], [1.0, 0.86, 0.32]];
/** The drawings of an instant held (see `pyre`; `inkFrame` names them): a short one's and a long one's, each begun on paper or turned about; and how far through its while each gives way to the next. */
const PYRE_RUNS = [[[1, 6], [2, 6]], [[1, 2, 6], [2, 1, 6]]], PYRE_ENDS = [[0.6, 1], [0.38, 0.7, 1]];
/** How often an instant held is drawn at all: a lesser one's chance and a great one's (held a tenth of a second and more); the least while between two that are (s); and how long one is played over, whatever its own short while (s). */
const PYRE_ODDS = [0.3, 0.6], PYRE_GAP = 0.7, PYRE_LASTS = [0.5, 0.7], PYRE_WAVE = 0.3;

const QUAD = /* glsl */ `out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export function createPage(renderer, samples = 4) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const scene = new THREE.WebGLRenderTarget(size.x, size.y, { samples, type: THREE.HalfFloatType, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  scene.depthTexture = new THREE.DepthTexture(size.x, size.y, THREE.UnsignedIntType);
  const print = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false,
    uniforms: { uSharp: { value: 0 }, uInkC: { value: new THREE.Vector4(0, 0, 0, 0) }, uClock: { value: 0 }, uInkB: { value: new THREE.Vector2(0, 0) }, uInkAt: { value: new THREE.Vector2(0.5, 0.5) }, uInkDir: { value: new THREE.Vector2(0, 0) }, uInkCol: { value: new THREE.Vector3(1, 0.1, 0.05) }, uSear: { value: new THREE.Vector4(0.5, 0.5, 0, 0) }, uSearB: { value: new THREE.Vector4(0, 0, 0, 0) }, uNova: { value: new THREE.Vector4(0, 0, 0, 0) }, uNovaAt: { value: new THREE.Vector3(0.5, 0.5, 0.1) }, uPyre: { value: new THREE.Vector4(0.5, 0.5, 0, 1) }, uPyreDir: { value: new THREE.Vector2(0, 0) }, uPyreWide: { value: 0.15 }, uInkWide: { value: 0.15 }, uInkD: { value: new THREE.Vector4(1, 1, 0.13, 0) }, uInkCol2: { value: new THREE.Vector3(1, 0.1, 0.05) }, uPyreK: { value: new THREE.Vector4(0, 0, 0, 0) }, uPyreS: { value: new THREE.Vector2(0.13, 0) }, uInkInvVP: { value: new THREE.Matrix4() }, uInkWho: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uInkWhoH: { value: new Float32Array(4) }, uInkLine: { value: 0 }, uPyreG: { value: 1 }, uInkEnd: { value: new THREE.Vector4() }, uInkEndAt: { value: new THREE.Vector2(0.5, 0.5) }, uPyreWave: { value: 0 }, uDrain: { value: new THREE.Vector4(0.5, 0.5, 0, 0) }, uPyreG2: { value: 1 }, uPyreA: { value: new THREE.Vector3(0.44, 0.03, 0.0) }, uPyreB: { value: new THREE.Vector3(1.0, 0.42, 0.04) }, uPyreC: { value: new THREE.Vector3(1.0, 0.86, 0.32) }, uSky: { value: new THREE.Vector4() }, uSkyDir: { value: new THREE.Vector4() }, uSkyCrack: { value: new THREE.Vector4() }, uSkyCrO: { value: new THREE.Vector4() }, uSkyCrU: { value: new THREE.Vector4(1, 0, 0, 1) }, uSkyCrV: { value: new THREE.Vector4(0, 1, 0, 0) }, uSkyInvVP: { value: new THREE.Matrix4() }, uSkyCam: { value: new THREE.Vector3() }, uSkyFwd: { value: new THREE.Vector3(0, 0, -1) }, uSkyWd: { value: new THREE.Vector4(0, 1, 0, 1) }, uSkyWf: { value: new THREE.Vector3(1, 1, 0) }, uCloth: { value: new THREE.Vector4(0, 0, 0, 30) }, uClothB: { value: new THREE.Vector4() }, uClothFold: { value: new THREE.Vector4() }, uClothInvVP: { value: new THREE.Matrix4() }, uClothCam: { value: new THREE.Vector3() }, uSkyB: { value: new THREE.Vector4() }, uSkyPath: { value: Array.from({ length: 64 }, () => new THREE.Vector2()) }, uSkyPathW: { value: new Float32Array(64) }, uQuake: { value: new THREE.Vector4() }, uSkyZ: { value: new THREE.Vector4(1, 1, 1, 0) }, uSkyNF: { value: new THREE.Vector2(0.12, 1000) }, tDrawn: { value: scene.texture }, tDepth: { value: scene.depthTexture }, uSize: { value: size.clone() }, uSunUv: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color('#fff0d2') }, uHeat: { value: 0 }, uShrine: { value: new THREE.Vector4() }, uShrineB: { value: new THREE.Vector3() }, uShrineCam: { value: new THREE.Vector3() }, uShrineInvVP: { value: new THREE.Matrix4() }, uShrineVP: { value: new THREE.Matrix4() }, uShrineNF: { value: new THREE.Vector2(0.1, 1000) }, uCutLine: { value: new THREE.Vector4() }, uCutFx: { value: new THREE.Vector4() }, uCutRing: { value: new THREE.Vector2() }, uCutDraw: { value: new THREE.Vector4() }, uCutWorld: { value: new THREE.Vector4() }, uCutWorldN: { value: new THREE.Vector4(0, 1, 0, 0) }, uCutInvVP: { value: new THREE.Matrix4() }, uCutCam: { value: new THREE.Vector3() }, uCutMid: { value: new THREE.Vector3(0, 0, 1) }, uCutDome: { value: new THREE.Vector2(0.5, 0.5) }, uCutStep: { value: new THREE.Vector4() }, tRunes: { value: null }, uDoom: { value: 0 }, uDoomWarm: { value: 0 }, uRewind: { value: 0 }, uWave: { value: 9 }, uInk: { value: 0 }, uWhite: { value: 0 }, uBlaze: { value: 0 }, uShock: { value: new THREE.Vector4(0.5, 0.5, 0, 0) }, uHole: { value: new THREE.Vector4(0.5, 0.5, 0, 0) }, uHoleB: { value: new THREE.Vector4(0, 0, 0, 0) }, uHoleC: { value: new THREE.Vector4(0.1, 1000, 1, 1) }, uDoomCol: { value: new THREE.Vector3(0.5, 0.06, 0.05) }, uDoomKeep: { value: 0.05 }, uCutPal: { value: 0 }, uCutMark: { value: new THREE.Vector4() }, uNeg: { value: 0 }, uDust: { value: new THREE.Vector4() }, uDustB: { value: new THREE.Vector4(10, 0, 0, 8) }, uDustCam: { value: new THREE.Vector3() }, uDustInvVP: { value: new THREE.Matrix4() }, uDustNF: { value: new THREE.Vector2(0.12, 6000) } },
    vertexShader: QUAD,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uSharp; uniform sampler2D tDrawn; uniform sampler2D tDepth; uniform vec4 uSear; uniform vec4 uSearB; uniform vec4 uNova; uniform vec3 uNovaAt; uniform vec2 uInkB; uniform vec4 uInkC; uniform float uClock; uniform vec2 uInkAt; uniform vec2 uInkDir; uniform vec3 uInkCol; uniform vec4 uPyre; uniform vec2 uPyreDir; uniform float uPyreWide; uniform float uInkWide; uniform vec4 uInkD; uniform vec3 uInkCol2; uniform vec4 uPyreK; uniform vec2 uPyreS; uniform mat4 uInkInvVP; uniform vec4 uInkWho[4]; uniform float uInkWhoH[4]; uniform float uInkLine; uniform float uPyreG; uniform vec4 uInkEnd; uniform vec2 uInkEndAt; uniform float uPyreWave; uniform vec4 uDrain; uniform float uPyreG2; uniform vec3 uPyreA; uniform vec3 uPyreB; uniform vec3 uPyreC; uniform vec2 uSize; uniform vec3 uSunUv; uniform vec3 uSunCol; uniform float uHeat; uniform vec4 uShrine; uniform vec3 uShrineB; uniform vec3 uShrineCam; uniform mat4 uShrineInvVP; uniform mat4 uShrineVP; uniform vec2 uShrineNF; uniform vec4 uCutLine; uniform vec4 uCutFx; uniform vec2 uCutRing; uniform vec4 uCutDraw; uniform vec4 uCutWorld; uniform vec4 uCutWorldN; uniform mat4 uCutInvVP; uniform vec3 uCutCam; uniform vec3 uCutMid; uniform vec2 uCutDome; uniform vec4 uCutStep; uniform sampler2D tRunes; uniform float uDoom; uniform float uDoomWarm; uniform float uRewind; uniform float uWave; uniform float uInk; uniform float uWhite; uniform float uBlaze; uniform vec4 uShock; uniform vec4 uHole; uniform vec4 uHoleB; uniform vec4 uHoleC; uniform vec3 uDoomCol; uniform float uDoomKeep; uniform float uCutPal; uniform vec4 uCutMark; uniform float uNeg;
      in vec2 vUv;
      layout(location = 0) out vec4 outC;
      // Sky Manipulation (sky.js): where the space before the eye is grabbed (x, y on the screen, how wide in heights of
      // the view, how hard), the way it is drawn (x, y), the time; and where it has broken like glass (x, y, how wide, how much)
      uniform vec4 uSky; uniform vec4 uSkyDir; uniform vec4 uSkyCrack; uniform vec4 uSkyCrO; uniform vec4 uSkyCrU; uniform vec4 uSkyCrV; uniform mat4 uSkyInvVP; uniform vec3 uSkyCam; uniform vec3 uSkyFwd; uniform vec4 uSkyWd; uniform vec3 uSkyWf; uniform vec4 uCloth; uniform vec4 uClothB; uniform vec4 uClothFold; uniform mat4 uClothInvVP; uniform vec3 uClothCam; uniform vec2 uSkyPath[64]; uniform float uSkyPathW[64]; uniform vec4 uQuake; uniform vec4 uSkyZ; uniform vec2 uSkyNF;
      // (and where it is drawn to: the hand that holds it, x, y on the screen; how thin it is there, 0 to 1)
      uniform vec4 uSkyB;
      vec2 skyHash(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      uniform vec4 uDust; uniform vec4 uDustB; uniform vec3 uDustCam; uniform mat4 uDustInvVP; uniform vec2 uDustNF;
      // (where a ray from o along d goes into and out of a ball of radius R about the middle: no hit, the first is past the second)
      vec2 dustBall(vec3 o, vec3 d, float R) { float b = dot(o, d), h = b * b - dot(o, o) + R * R; if (h < 0.0) return vec2(1e9, -1e9); h = sqrt(h); return vec2(-b - h, -b + h); }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float sn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      // The drawings of an impact (see where they are used, below), after a film of drawings' own: little on the
      // sheet, and that little bold. A star of four points, as a pen makes a glint: 1 inside it. (p: from its
      // middle; s: how long its points are)
      float inkStar(vec2 p, float s) { p = abs(p) / s; return step(pow(p.x + 1e-4, 0.58) + pow(p.y + 1e-4, 0.58), 1.0); }
      // (a needle: a stroke thin as a hair, a point at either end. p: from its middle, x along it; l, w: half its length and half its breadth)
      float inkNeedle(vec2 p, float l, float w) { p = abs(p); return step(p.x / l + p.y / w, 1.0); }
      // The world drawn out toward a place, as an eye thrown in at it through one frame smears it: how light, 0 to 1.
      float inkPull(vec2 at, vec2 to, float far) {
        float s = 0.0, j = hash(at * 913.0 + fract(uClock));
        for (int i = 0; i < 6; i++) s += dot(textureLod(tDrawn, at + (to - at) * (0.05 + (float(i) + j) / 6.0 * far), 0.0).rgb, vec3(0.299, 0.587, 0.114));
        s /= 6.0; return pow(s / (1.0 + s), 0.5);
      }
      // Whoever stands in the fight (main.js says where, each frame: uInkWho, feet and how far out they reach;
      // uInkWhoH, how tall): whether what is seen at a point of the view is one of them, 1 or 0. A figure says that
      // it is one by a mark in the picture's alpha (0.75: lize-body.js, mahoraga-body.js); where that is, on the
      // point and on two of the four beside it, it is one of them, whole, however far their limbs or wings reach
      // from where they stand (a reach was asked of them too, and it cut Mahoraga in two: 2026-12-06). So a wall
      // behind them, or the ground, is never taken with them. One who bears no mark (the rival, the dummy: a height
      // below nought) is found by reach alone, from how deep the picture is: narrow at the feet, the ground left out.
      vec3 inkAt(vec2 at) { vec4 q = uInkInvVP * vec4(at * 2.0 - 1.0, textureLod(tDepth, at, 0.0).r * 2.0 - 1.0, 1.0); return q.xyz / q.w; }
      float inkWho(vec2 at) {
        if (uInkWho[0].w + uInkWho[1].w + uInkWho[2].w + uInkWho[3].w <= 0.0) return 0.0;
        float mk = textureLod(tDrawn, at, 0.0).a, marked = step(0.744, mk) * step(mk, 0.756), k = 0.0, bare = 0.0; vec3 w = inkAt(at);
        // (and only where two of the four points beside it bear the mark too: a leaf here and there whose own alpha
        // falls on it is not a figure; a limb a few points wide, seen far off, still is)
        if (marked > 0.5) { vec2 mp = 1.5 / uSize; vec4 mn = vec4(textureLod(tDrawn, at + vec2(mp.x, 0.0), 0.0).a, textureLod(tDrawn, at - vec2(mp.x, 0.0), 0.0).a, textureLod(tDrawn, at + vec2(0.0, mp.y), 0.0).a, textureLod(tDrawn, at - vec2(0.0, mp.y), 0.0).a); marked = step(1.5, dot(step(vec4(0.744), mn) * step(mn, vec4(0.756)), vec4(1.0))); }
        for (int i = 0; i < 4; i++) {
          vec4 e = uInkWho[i]; float tall = uInkWhoH[i], up = w.y - e.y, h = up / max(abs(tall), 0.1), on = step(0.001, e.w), off = length(w.xz - e.xz);
          if (tall > 0.0) k = max(k, on * marked);
          else bare = max(bare, on * step(0.1, up) * step(h, 1.35) * step(off, e.w * mix(0.3, 1.0, smoothstep(0.03, 0.4, h))) * (h < 0.5 ? 2.0 : 1.0));
        }
        if (bare > 0.5 && k < 0.5) {
          vec3 wx = inkAt(at + vec2(1.5 / uSize.x, 0.0)) - w, wy = inkAt(at + vec2(0.0, 1.5 / uSize.y)) - w, n = cross(wx, wy);
          float lies = step(0.72 * length(n), abs(n.y)) * step(dot(wx, wx) + dot(wy, wy), 0.09);
          k = bare > 1.5 ? 1.0 - lies : 1.0;
        }
        return k;
      }
      // The figure of a blow, as one stroke of a loaded brush would put it down where it landed: a blot with a mane
      // of claws thrown out the way the blow went (every way, for what bursts), each its own length and bent a
      // little, drops shed past their points; the blot a stain, lobed, with drops thrown about it and a spatter; and in it a head: a clear middle, a ring, and a band of short
      // strokes round it, on the side the blow came from. p: from the place, in the figure's own lengths, x the way
      // it went; one: whether it went a way at all; wide: how far round the mane opens (0: a thrust; 1: all about);
      // run: the figure's own number, by which its claws are settled; det: this drawing's, by which its small things
      // are; u: how far it has grown, 0 to 1 (the blot swells and its claws run out of it one by one, each in its
      // own time: none are there at first); torn: how ragged its
      // edge (0: cut clean, as ink on paper is; 1: torn, as light is). Gives: x, inked; y, the head's clear places,
      // cut out of it; z, how near its edge from outside (1 on it, 0 a way off: a glow is laid by it).
      vec3 inkFig(vec2 p, float one, float wide, float run, float det, float u, float torn) {
        float r = length(p), th = atan(p.y, p.x), open = max(wide, 1.0 - one); vec2 rn = p / max(r, 1e-4);
        float fan = mix(0.75, 4.6, pow(min(open, 1.0), 1.6)), within = 1.0 - smoothstep(fan * 0.7, fan, abs(th));
        float tw = th + (hash(vec2(run, 1.3)) - 0.5) * 0.3 * r + (sn2(rn * 1.7 + vec2(run, r * 1.5)) - 0.5) * 0.42 + (sn2(vec2(r * 3.1 + run, th * 5.0)) - 0.5) * 0.06;
        float N = floor(mix(33.0, 21.0, smoothstep(0.0, 0.9, open)) + 5.0 * hash(vec2(run, 2.0)));
        float sa = tw / 6.2831853 * N + hash(vec2(run, 3.0)), id = floor(sa), f = abs(fract(sa) - 0.5) * 2.0;
        float h1 = hash(vec2(id, run)), h2 = hash(vec2(id, run + 5.0));
        float len = (0.3 + 3.0 * pow(h1, 2.4)) * smoothstep(h2 * 0.62, h2 * 0.62 + 0.38, u);
        float body = (mix(0.5, 0.8, (1.0 - smoothstep(fan * 0.35, fan * 1.7, abs(th))) * one) + 0.14 * (sn2(rn * 1.3 + run) - 0.5)) * (0.62 + 0.38 * smoothstep(0.0, 0.3, u));
        // (a stain's edge: lobed, and uneven within the lobes, as ink that fell is; never a round)
        body *= 1.0 + 0.34 * (sn2(rn * 2.6 + run * 1.7) - 0.5) + 0.16 * (sn2(rn * 6.5 + det) - 0.5) + 0.07 * (sn2(rn * 15.0 + run) - 0.5);
        float R = body + len * within * pow(1.0 - f, 2.1 + 2.2 * h2);
        float R0 = R; R = max(R + torn * ((sn2(p * 7.0 + det) - 0.5) * 0.12 + (sn2(rn * 8.0 + vec2(det, r * 2.0)) - 0.5) * 0.3) * (0.3 + min(r, 2.5)), 0.05);
        float ink = step(r, R);
        float rho = body + len * within * 1.1 + 0.12 + 0.3 * u * h1;
        ink = max(ink, step(length(vec2(r - rho, f * 3.1416 * r / N)), 0.018 + 0.035 * h2) * step(0.5, h2) * step(0.3, within) * step(h2 * 0.62 + 0.3, u));
        // (and what it threw as it fell: drops about it, a ring of them near and a ring far, long ones and round. They
        // do not go out with the stain: each flies at a speed of its own, fast, and is down where it lies long before
        // the stain has spread; and a fine spatter lies between them and it)
        float ta = th / 6.2831853 + 0.5, da = ta * 13.0 + run, di = floor(da), d1 = hash(vec2(di, run + 21.0)), d2 = hash(vec2(di, run + 22.0));
        ink = max(ink, step(0.28, d2) * step(length(vec2((r - (0.95 + 1.5 * d1) * (1.0 - pow(1.0 - min(1.0, u * (2.4 + 4.0 * d2)), 2.0))) * mix(0.45, 1.0, d2), (fract(da) - 0.5 - (d2 - 0.5) * 0.5) * 6.2831853 * r / 13.0)), (0.025 + 0.08 * d2 * d2) * step(0.012, u)));
        float ea = ta * 9.0 + run * 1.7, ei = floor(ea), e1 = hash(vec2(ei, run + 31.0)), e2 = hash(vec2(ei, run + 32.0));
        ink = max(ink, step(0.4, e2) * step(length(vec2((r - (2.1 + 2.0 * e1) * (1.0 - pow(1.0 - min(1.0, u * (1.7 + 3.2 * e2)), 2.0))) * 0.5, (fract(ea) - 0.5 - (e1 - 0.5) * 0.5) * 6.2831853 * r / 9.0)), (0.018 + 0.05 * e2) * step(0.012, u)));
        ink = max(ink, step(0.84, sn2(p * 12.0 + run * 3.0)) * step(0.5, sn2(p * 2.6 + det)) * step(body, r) * (1.0 - smoothstep(body + 0.2, body + 1.9, r)) * step(0.012, u));
        float back = mix(1.0, smoothstep(0.6, 1.5, abs(th)), one * (1.0 - smoothstep(0.55, 0.95, wide)));
        float core = step(r, 0.095 + 0.03 * sn2(rn * 2.0 + det));
        float ring = step(abs(r - 0.185), 0.022) * back;
        float ha = th / 6.2831853 * 36.0 + det, hh = hash(vec2(floor(ha), det));
        float bars = step(abs(fract(ha) - 0.5), 0.16 + 0.14 * hh) * step(0.228, r) * step(r, 0.28 + 0.16 * hh) * back * step(0.18, hh);
        return vec3(ink, max(core, max(ring, bars)), 1.0 - smoothstep(R0, R0 * 1.4 + 0.14, r));
      }
      // A cut, as one stroke of a loaded brush lays it across the sheet (the Cleave's figure, where a blow has the one
      // above): pointed at both ends, thick and thin as the hand pressed, its edge a little torn, the hairs of the
      // brush parting toward its ends, and splinters thrown off it to one side and the other. p: from its middle, in
      // the figure's lengths, x along it; span: half its length; u: how swollen; g: how far it has grown, 0 to 1 (it
      // is drawn from its one end to its other, then its splinters come out of it one by one);
      // the rest, and what it gives, as inkFig.
      vec3 inkStroke(vec2 p, float span, float run, float det, float u, float torn, float g) {
        float x = p.x / span, tap = pow(max(1.0 - x * x, 0.0), 0.55);
        float w = (0.07 + 0.11 * u) * tap * (0.5 + 1.0 * sn2(vec2(p.x * 1.3 + run, 3.0)));
        float y = p.y + (sn2(vec2(p.x * 9.0, det)) - 0.5) * 0.05 * tap + torn * (sn2(p * 9.0 + det) - 0.5) * 0.14 * tap, ay = abs(y);
        float ink = step(ay, w) * step(0.001, tap) * step(x, mix(-1.0, 1.05, smoothstep(0.0, 0.3, g))) * (1.0 - step(0.72, sn2(vec2(p.x * 4.0 + 3.0, p.y * 60.0 + run))) * smoothstep(0.5, 1.0, abs(x)));
        float sc = p.x / 0.3 + run, sid = floor(sc), sh = hash(vec2(sid, run)), sl = (0.2 + 1.1 * sh * sh) * smoothstep(sh * 0.55 + 0.1, sh * 0.55 + 0.45, g) * tap;
        ink = max(ink, step(0.5, sh) * step(abs(fract(sc) - 0.5) * 2.0, 0.42 * max(1.0 - (ay - w) / max(sl, 0.01), 0.0)) * step(w, ay) * step(0.0, y * (hash(vec2(sid, det + 2.0)) - 0.5)));
        return vec3(ink, 0.0, (1.0 - smoothstep(w, w * 1.5 + 0.16, ay)) * step(0.001, tap));
      }
      // One drawing of an impact. st: which (nought: the picture itself, as it is): (1) paper: the sheet all but
      // bare, what is there a pale wash and a pencil's line, and the blow's figure on it in black; (2) the same
      // turned about: the dark, the world drawn out toward the place as the eye is thrown in at it, the figure
      // greater, in light, torn, the blow's colour a glow about it; (3) the world in grey, a burst of light on the
      // place with strokes of speed and a black cross through it; (4) paper again: a black ball with a star of four
      // points in it, and needles; (5) before any of them, over the game's own picture: the ground the blow takes,
      // lit, white and then its colour, its claws in it; (6) after them, the game's own picture coming back: the
      // colour as a jagged burst going out in pieces, a ball of light thinning, a cross of light, stars black and
      // white; (7, 8) what is there in white with black line and the same turned about, still (time, stopped).
      // seed: this drawing's own number; u: how far through its moment it is, 0 to 1, by which all of it moves (so
      // that no two frames of it are one picture); run: its figure's number; grow: how far the run's figure has
      // grown, 0 to 1, from the run's first frame to its last ink (its claws come out one by one over the whole run,
      // not over one drawing: gradual, as he asked, 2026-12-06); q: from the place; dir, wide: the way
      // the blow went on the view (none: it burst), and how wide; S: the figure's size, in heights of the view;
      // back: how far behind the place whoever struck stands, in the figure's lengths (the lit ground begins there);
      // line: for a cut, half its length in the figure's lengths (its figure is then the stroke, inkStroke; nought: a blow); lum,
      // edge: how light the picture is here, and whether its light changes sharply here; bl: the world drawn out
      // (inkPull); who: whether one of those who fight is seen here (inkWho): they are filled in, ink on the sheet
      // and light on the dark, and where the blow's figure lies over them the two change places; pic; paper, ink,
      // col, col2: the sheet, the ink, the blow's colour and its second.
      vec3 inkDraw(float st, float seed, float u, float run, float grow, vec2 q, vec2 dir, float wide, float S, float back, float line, float lum, float edge, float bl, float who, vec3 pic, vec3 paper, vec3 ink, vec3 col, vec3 col2) {
        if (st < 0.5) return pic;
        if (st > 6.5) { if (st < 7.5) { vec3 t = vec3(smoothstep(0.3, 0.34, lum) * (1.0 - edge)); return mix(t, col * 1.4, smoothstep(0.8, 0.84, lum) * 0.85); } return vec3(1.0 - smoothstep(0.34, 0.38, lum) * (1.0 - edge)); }
        float one = step(0.25, dot(dir, dir)), uu = min(u, 1.0); vec2 e = one > 0.5 ? dir : vec2(1.0, 0.0);
        vec2 p = vec2(dot(q, e), dot(q, vec2(-e.y, e.x))) / S; float pr = length(p);
        // (glints about the place, three, each coming and going in its own time)
        float stars = 0.0;
        for (int i = 0; i < 3; i++) { float fi = float(i); vec2 sp = (vec2(hash(vec2(seed, 20.0 + fi)), hash(vec2(seed, 30.0 + fi))) - 0.5) * vec2(3.4, 2.3) + vec2(0.5, 0.0); stars = max(stars, inkStar(p - sp, (0.1 + 0.2 * hash(vec2(seed, 40.0 + fi))) * (0.35 + 0.65 * sin(3.1416 * clamp(uu * 1.25 - 0.2 * fi + 0.15, 0.0, 1.0))))); }
        // (the sheet: the world's darks a pale wash on it, its edges a pencil's line)
        vec3 sheet = paper * (1.0 - 0.2 * (1.0 - smoothstep(0.08, 0.4, lum))); sheet = mix(sheet, mix(paper, ink, 0.5), edge * edge * 0.5);
        // (the drawing's one figure, settled before it is drawn and worked out once: each drawing below had its own
        // call of inkFig and of inkStroke, five and three, and the card, which lays every call out in full, took
        // minutes to make the programme: 2026-12-06. fsc: its size; ft, sq: how torn, as a blow's figure and as a cut's)
        float fsc = 0.8 + 0.34 * uu, fone = one, fwide = wide, frun = run, fgrow = grow, ft = 0.0, sq = 0.0, su = uu, sg = grow; bool cut = line > 0.0, figd = true;
        if (st < 1.5) { }
        else if (st < 2.5) { fsc = 1.05 + 0.5 * uu; ft = 1.0; sq = 1.0; su = 1.3 + 0.9 * uu; }
        else if (st < 3.5) { fsc = 0.5 + 0.22 * uu; fone = 0.0; fwide = 1.0; frun = run + 3.0; fgrow = 1.0; ft = 0.7; cut = false; }
        else if (st < 4.5) { figd = false; }
        else if (st < 5.5) { fsc = 1.05; fone = 0.0; fwide = 1.0; fgrow = uu; figd = !cut && one < 0.5; cut = false; }
        else { fsc = 0.55 + 0.5 * uu; fwide = max(wide, 0.7); frun = run + 5.0; fgrow = 1.0; ft = 0.5; sq = 0.6; su = 0.6 + uu; sg = 1.0; }
        vec3 f = vec3(0.0);
        if (figd) { if (cut) f = inkStroke(p, line, run, seed, su, sq, sg); else f = inkFig(p / fsc, fone, fwide, frun, seed, fgrow, ft); }
        if (st < 1.5) {
          vec3 d = mix(sheet, ink, abs(who - max(f.x * (1.0 - f.y), stars)));
          return mix(d, col, step(pr, 0.045) * 0.9 * step(line, 0.0));
        }
        if (st < 2.5) {
          vec3 d = mix(ink, paper, 0.05 + 0.5 * bl);
          d += col * f.z * (1.0 - f.x) * 0.6;
          return mix(d, paper, abs(who - max(f.x, stars)));
        }
        if (st < 3.5) {
          vec3 d = mix(ink, paper, lum * 0.62 * (1.0 - who));
          // (strokes of speed: few and broad, in from the edge of the view toward the place, along the way it went)
          float th = atan(p.y, p.x), wa = th / 6.2831853 * 26.0 + seed, wh = hash(vec2(floor(wa), seed + 5.0));
          float along = one > 0.5 ? smoothstep(0.55, 0.9, abs(cos(th))) : 1.0;
          float speed = step(0.6, wh) * along * step(abs(fract(wa) - 0.5), 0.3 * smoothstep(mix(3.0, 1.5, uu) + 1.6 * wh, 9.0, pr) * (0.4 + 0.6 * wh));
          float lines = max(inkNeedle(p, 2.4 + 1.6 * uu, 0.03), max(inkNeedle(p - vec2(0.5, 0.22), 1.3 + uu, 0.016), inkNeedle(p + vec2(0.7, 0.17), 1.0 + uu, 0.012)));
          d = mix(d, paper, max(max(f.x, lines), speed));
          d += col * f.z * (1.0 - f.x) * 0.35;
          return mix(d, ink, max(inkNeedle(p, 0.9, 0.014), inkNeedle(p.yx, 1.25, 0.014)));
        }
        if (st < 4.5) {
          float ball = step(pr, 0.33 * (1.0 - 0.3 * uu) + 0.1 * (sn2(p / max(pr, 1e-4) * 4.0 + seed) - 0.3));
          float lines = max(inkNeedle(p - vec2(0.0, 0.05), 2.6 - uu, 0.022), max(inkNeedle(p - vec2(0.3, -0.19), 1.5 - 0.5 * uu, 0.012), inkNeedle(p + vec2(0.4, -0.27), 1.0, 0.01)));
          return mix(sheet, ink, abs(who - max(max(ball * (1.0 - inkStar(p, 0.3 * (0.55 + 0.45 * sin(3.1416 * uu)))), lines), stars)));
        }
        if (st < 5.5) {
          // (the ground it takes: from whoever struck, where it is narrow, up to the place, its front round and running out; all about, for what bursts)
          float hot = 1.0 - smoothstep(0.05, 0.5, uu), cx = mix(-min(back, 1.7), 0.35, smoothstep(0.0, 0.62, uu));
          // (a cut's: a band of light along it, running from its one end to its other)
          if (line > 0.0) {
            float lx = p.x / line, ltap = pow(max(1.0 - lx * lx, 0.0), 0.5), lw = (0.3 + 0.5 * hot) * ltap * (0.6 + 0.8 * sn2(vec2(p.x * 1.5 + seed, 7.0)));
            float lon = step(lx, mix(-1.0, 1.05, smoothstep(0.0, 0.6, uu))) * step(0.001, ltap), band = step(abs(p.y), lw) * lon, heart = step(abs(p.y), lw * 0.4) * lon;
            vec3 lc = mix(mix(col, vec3(1.0), 0.12), vec3(1.0), max(hot, heart));
            return mix(mix(pic, lc, band * mix(0.6, 0.96, max(hot, heart)) * smoothstep(0.0, 0.12, uu)), vec3(1.0), stars * (1.0 - hot));
          }
          vec2 pn = p + (vec2(sn2(p * 3.0 + seed), sn2(p * 3.0 + seed + 9.0)) - 0.5) * 0.22;
          float bta = atan(pn.y, pn.x) / 6.2831853 * 9.0 + seed, brr = 2.1 * smoothstep(0.0, 0.7, uu) * (0.45 + 0.75 * (1.0 - abs(fract(bta) - 0.5) * 2.0) * (0.4 + 0.6 * hash(vec2(floor(bta), seed))));
          float lit = one > 0.5 ? (pn.x < cx ? step(abs(pn.y), 0.62 * max(1.0 - 0.85 * (cx - pn.x) / back, 0.1)) : step(length(pn - vec2(cx, 0.0)), 0.62)) * (1.0 - smoothstep(0.55 * back, back, cx - p.x)) : step(length(pn), brr);
          vec2 pin = one > 0.5 ? vec2(cx + (pn.x - cx) * 1.12 + 0.07, pn.y * 1.16) : pn * 1.1;
          float lip = lit * (1.0 - (one > 0.5 ? (pin.x < cx ? step(abs(pin.y), 0.62 * max(1.0 - 0.85 * (cx - pin.x) / back, 0.1)) : step(length(pin - vec2(cx, 0.0)), 0.62)) : step(length(pin), brr)));
          vec3 fc = mix(mix(col, vec3(1.0), 0.12), vec3(1.0), max(hot, lip * 0.85));
          // (its claws, in the colour's second: a few strokes trailing back from its front, each its own length and bent a little; a burst of them, for what bursts)
          float xb = cx - p.x + 0.4, yc = p.y / 0.27 + seed, sh = hash(vec2(floor(yc), run));
          float claws = one > 0.5 ? step(abs(fract(yc) - 0.5 + 0.13 * sin(xb * 2.2 + sh * 6.2831853)), 0.42 * smoothstep(0.0, 0.3, xb) * max(1.0 - xb / ((0.8 + 2.0 * sh) * smoothstep(sh * 0.5, sh * 0.5 + 0.5, uu) + 0.01), 0.0)) * step(abs(p.y), 0.62) : f.x;
          fc = mix(fc, col2, claws * (1.0 - hot) * (1.0 - lip) * 0.9);
          vec3 d = mix(pic, fc, lit * max(mix(0.5, 0.96, hot), max(lip, claws * 0.9)) * smoothstep(0.0, 0.12, uu));
          return mix(d, vec3(1.0), max(inkStar(p - vec2(one > 0.5 ? cx + 0.45 : 0.0, 0.0), 0.5 * (1.0 - hot)), stars * (1.0 - hot)));
        }
        // (and back to the game: all of this is nothing by the end of its moment)
        float gone = 1.0 - uu;
        vec3 d = mix(pic, col, f.x * step(sn2(p * 5.0 + seed) * 0.9 + 0.1, gone * 1.25) * min(1.0, gone * 1.6) * 0.9);
        d = mix(d, vec3(1.0), (1.0 - smoothstep(0.3, 0.36, pr / (1.0 + 0.9 * uu))) * gone * gone * 0.85 * step(line, 0.0));
        d = mix(d, vec3(1.0), max(max(inkNeedle(p, 0.2 + 3.0 * gone, 0.018 * gone + 0.002), inkNeedle(p.yx, 0.15 + 2.0 * gone, 0.016 * gone + 0.002)), stars) * step(0.04, gone));
        vec2 bs = (vec2(hash(vec2(seed, 51.0)), hash(vec2(seed, 52.0))) - 0.5) * vec2(2.6, 1.6);
        return mix(d, ink, max(inkStar(p - bs, 0.26 * gone), inkStar(p + bs * 0.8 + vec2(0.3, 0.2), 0.17 * gone)) * step(0.04, gone));
      }
      ${SIGIL}
      // The rim of the game's own circle, as every spell writes it (sigil.js): its two rings with the marks of a dial
      // between them, its band of runes, and its broken ring. c: across the circle; r: how far out (it lies from 0.69 to 1).
      float sgBand(vec2 c, float r, float turn, float px, float rim) {
        float a = atan(c.y, c.x), I = sgLine(abs(r - 0.972), rim, px) + sgLine(abs(r - 0.9), 0.006, px);
        float ta = (a + turn * 0.3) / 6.2832 * 96.0;
        I += sgLine(abs(fract(ta) - 0.5) / 96.0 * 6.2832 * r, 0.004, px) * step(0.908, r) * step(r, 0.927 + 0.022 * step(mod(floor(ta), 8.0), 0.5));
        float k1 = (a + turn) / 6.2832 * 22.0;
        I += sgGlyph(floor(k1) * 5.0 + 3.0, vec2(fract(k1) * 1.16 - 0.08, (r - 0.757) / 0.13));
        I += sgLine(abs(r - 0.742), 0.006, px);
        I += sgLine(abs(r - 0.705), 0.005, px) * step(0.36, fract((a - turn * 0.6) / 6.2832 * 30.0));
        return I;
      }
      // (2D value noise, and folds of cloth made of it: noise whose own coordinates are pushed about by noise, strongly,
      // as a noise texture's Distortion does, so that its bands are drawn into the flowing folds of a cloth)
      float vn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      float clothN(vec2 p, float t) {
        vec2 w = vec2(vn2(p * 0.9 + vec2(0.0, t * 0.35)), vn2(p * 0.9 + vec2(5.2, 1.3) - vec2(t * 0.3, 0.0))) - 0.5;
        vec2 w2 = vec2(vn2(p * 1.7 + w * 2.0 + 9.1), vn2(p * 1.7 + w * 2.0 + 3.7 + t * 0.2)) - 0.5;
        vec2 q = p + w * 3.2 + w2 * 1.4;
        return vn2(q) * 0.65 + vn2(q * 2.1 + 4.0) * 0.35;
      }
      float vnoise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(vec2(i, 1.7)), hash(vec2(i + 1.0, 1.7)), f); }
      float fbm2(vec2 p) { return 0.55 * vn2(p) + 0.3 * vn2(p * 2.1 + 7.3) + 0.15 * vn2(p * 4.3 + 19.1); }
      // The Cleave's rings lie in the world, round the middle of the cut, each in a sheet of its own (N: which way
      // that sheet faces): where the ray through a point of the view meets it, and how far that is from the middle
      // (1e4: it does not).
      float cutR(vec2 uv, vec3 N, out vec3 P) {
        vec4 q = uCutInvVP * vec4(uv * 2.0 - 1.0, 1.0, 1.0); vec3 dir = normalize(q.xyz / q.w - uCutCam);
        float dn = dot(dir, N); P = vec3(0.0);
        if (abs(dn) < 1e-5) return 1e4;
        float t = dot(uCutWorld.xyz - uCutCam, N) / dn;
        if (t <= 0.0) return 1e4;
        P = uCutCam + dir * t; return length(P - uCutWorld.xyz);
      }
      void main() {
        // a blast's ring in the air bends what is seen through it, and splits its colours a little
        vec2 at = vUv, asp0 = vec2(uSize.x / uSize.y, 1.0), sd = (vUv - uShock.xy) * asp0; float sl = length(sd), bend = 0.0;
        if (uShock.w > 0.0) { float so = (sl - uShock.z) / (0.02 + uShock.z * 0.08); bend = exp(-so * so) * uShock.w; at -= (sd / max(sl, 1e-4)) / asp0 * bend * 0.035; }
        if (uNova.x > 2.5 && uNova.x < 3.5) { float nj = floor(uNova.z); at += (vec2(hash(vec2(nj, 11.0)), hash(vec2(nj, 12.0))) - 0.5) * vec2(0.02, 0.015); at = 0.5 + (at - 0.5) * (1.0 - 0.04 * hash(vec2(nj, 13.0))); at = clamp(at, vec2(0.001), vec2(0.999)); }
        // Zenith's heat: the air wavers, a little everywhere and hard about the sun itself, rising as it goes (what is in the hand is left still)
        if (uSear.w > 0.0 && textureLod(tDepth, vUv, 0.0).r > 0.011) {
          vec2 hp = vUv * asp0; float ht = uSearB.x;
          float hn = exp(-length((vUv - uSear.xy) * asp0) / max(uSear.z * 2.4, 0.06)) * uSearB.z;
          float ha = uSear.w * (0.0014 + 0.008 * hn);
          at += vec2(sn2(vec2(hp.x * 34.0, hp.y * 21.0 - ht * 2.6)) - 0.5, sn2(vec2(hp.x * 27.0 + 9.0, hp.y * 16.0 - ht * 3.4)) - 0.5) * ha * 2.0 / asp0;
          at = clamp(at, vec2(0.001), vec2(0.999));
        }
        // A singularity. It has no light of its own: it is seen by what it does to the light from behind it, which is
        // bent round it (what is seen at an angle from it comes from nearer it, and close in, from its other side).
        // What stands nearer the eye than it does is left alone.
        vec2 hd = (vUv - uHole.xy) * asp0; float hl = length(hd), hdep = textureLod(tDepth, vUv, 0.0).r, hback = uHole.w > 0.0 ? step(uHoleB.y, hdep) : 0.0, hworld = uHole.w > 0.0 ? step(0.011, hdep) : 0.0;
        // (what is nearer the eye than it is left alone, its own disc where that crosses in front of it too; and from there back the bending comes on by degrees, so that there is no seam)
        if (hworld > 0.5 && hl > uHoleB.x) {
          float fall = 1.0 - smoothstep(uHole.z * 1.5, uHole.z * 6.0, hl);
          float hz = uHoleC.x * uHoleC.y / (uHoleC.y - hdep * (uHoleC.y - uHoleC.x)), hw = smoothstep(uHoleC.w - 2.4 * uHoleC.z, uHoleC.w + 0.3 * uHoleC.z, hz);
          at = clamp(uHole.xy + hd * (1.0 - (uHole.z * uHole.z) / (hl * hl) * fall * uHole.w * hw) / asp0, vec2(0.001), vec2(0.999));
        }
        // The Cleave's line on the screen: how far from it this is (in heights of the view), and how far along it
        vec2 cA = uCutLine.xy, cAB = (uCutLine.zw - uCutLine.xy) * asp0, cP = (vUv - cA) * asp0;
        float cH = clamp(dot(cP, cAB) / max(dot(cAB, cAB), 1e-6), 0.0, 1.0); vec2 cOff = cP - cAB * cH; float cD = length(cOff), cRing = 0.0;
        // After the cut: rings go out in the cut's own sheet, round its middle (the sheet is tipped a little, so that
        // the eye is just over it and sees them: flat rings hugging the cut, then great arcs as they come at the eye,
        // and far out, lines along the cut itself). First dark rings, thin, several, broken, at their own speeds;
        // through them a thick shell of glass that bends all that is seen through it and splits its colours; it is
        // past the eye in a tenth of a second, and the thin rings trail after it.
        float cutGold = 0.0, cutBand = 0.0, cutWave = 0.0, cGap = 0.0, domeRim = 0.0, domeIn = 0.0, cutSplitK = 0.16; vec2 cutDisp = vec2(0.0);
        // The cut itself is a sheet through the eye, seen as a line. The rings are ON it: each lies in a sheet through
        // the line of the cut where that crosses what was struck, turned a little about that line, some one way and some
        // the other (as rings round a planet seen nearly from their own level, each at its own slant). So together
        // they straddle the cut, the flattest of them all but lying along it, and they have a thickness to be seen by.
        if (uCutWorld.w > 0.0) {
          float age = uCutWorld.w, ce = 0.003, Dd = max(uCutStep.z, 6.0);
          // (they are there all at once, large enough to be read, and for three frames all but still: only then do
          // they burst outward, and the shell of glass with them. Seen moving from the first, they were not seen.)
          float cHold = 0.1, bu = max(age - cHold, 0.0), pop = 1.0 + 0.07 * min(age / cHold, 1.0);
          vec3 kN = uCutWorldN.xyz, kM = uCutMid, kA = normalize(cross(kN, kM));
          // (they are out in the world, not on the glass of the eye: whatever stands nearer than they do hides them)
          vec4 qf = uCutInvVP * vec4(0.0, 0.0, 1.0, 1.0); vec3 fwd = normalize(qf.xyz / qf.w - uCutCam);
          float sz0 = textureLod(tDepth, vUv, 0.0).r, sz = 0.12 * uCutDraw.w / (uCutDraw.w - sz0 * (uCutDraw.w - 0.12));
          // The shock itself: a ball of glass that swells from the middle of the cut. Seen from outside it is a lens:
          // all that is seen through it is drawn larger, and pinched hard round its edge, with facets radiating in it
          // and its colours parted; it takes in whoever stands before the eye as well as what is behind. When it has
          // passed over the eye the whole picture shudders, two or three times, its colours parting toward its edges,
          // and is still.
          if (bu > 0.0001) {
            vec3 toC = uCutWorld.xyz - uCutCam; float dist = max(length(toC), 0.5); vec3 dC = toC / dist;
            vec4 q0 = uCutInvVP * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 dir = normalize(q0.xyz / q0.w - uCutCam);
            float Rs = Dd * (0.3 + 7.5 * bu);
            vec2 dv = (vUv - uCutDome) * asp0; float dl = max(length(dv), 1e-4); vec2 dn = dv / dl / asp0;
            if (Rs < dist) {
              float sa = Rs / dist, ct = dot(dir, dC), rho = ct > 0.0 ? sqrt(max(1.0 - ct * ct, 0.0)) / sa : 9.0;
              if (rho < 1.0) {
                // (as it comes to fill the view its middle is drawn less large, or the whole picture would leap)
                float m0 = mix(0.58, 0.86, smoothstep(0.45, 1.0, sa)), m = m0 + (1.0 - m0) * rho * rho;
                float facet = (vnoise(atan(dv.y, dv.x) * 9.0 + 3.0) - 0.5) * 0.36 * rho * (1.0 - rho);
                float rim = smoothstep(0.76, 0.96, rho) * (1.0 - smoothstep(0.96, 1.0, rho));
                cutDisp = (vUv - uCutDome) * (1.0 - m) + dn * (facet * 0.12 - rim * 0.05);
                cutWave = 0.3 + 0.7 * rim; cutSplitK = 0.05 + 0.3 * rim;
                domeRim = smoothstep(0.93, 0.985, rho) * (1.0 - smoothstep(0.985, 1.0, rho)) * 0.5;
                domeIn = 1.0 - rho * rho;
              } else cutDisp = -dn * 0.012 * exp(-(rho - 1.0) * 9.0);
            } else {
              float tw = bu - max((dist / Dd - 0.3) / 7.5, 0.0), k = exp(-tw * 15.0);
              if (k > 0.01) { cutDisp = dn * 0.022 * k * sin(dl * 24.0 - tw * 90.0); cutWave = k * (0.35 + 1.3 * smoothstep(0.15, 0.9, dl)); cutSplitK = 0.1 + 0.5 * smoothstep(0.25, 0.9, dl); }
            }
            // (never so far as to look off the edge of the picture: there it is turned back, as in a mirror)
            at -= cutDisp; at = 1.0 - abs(1.0 - abs(at));
          }
          // three of the circle's rims, one inside another, turning against each other, each going out at its own
          // speed and each at its own slant about the cut: one over the line, one under it, one all but on it
          for (int i = 0; i < 3; i++) {
            float fi = float(i), tip = i == 0 ? 0.2 : i == 1 ? -0.13 : 0.06;
            vec3 Ni = normalize(kN * cos(tip) - kM * sin(tip)), P0, P1, P2;
            float r0 = cutR(vUv, Ni, P0), r1 = cutR(vUv + vec2(ce, 0.0), Ni, P1), r2 = cutR(vUv + vec2(0.0, ce), Ni, P2);
            if (r0 > 1e3 || r1 > 1e3 || r2 > 1e3) continue;
            float Ri = Dd * ((0.52 - 0.12 * fi) * pop + (7.4 - 2.2 * fi) * bu), rn = r0 / Ri;
            if (rn < 0.6 || rn > 1.03) continue;
            float gl = max(length(vec2(r1 - r0, r2 - r0)) / ce, 1e-4), rz = dot(P0 - uCutCam, fwd), seen = smoothstep(rz - 0.9, rz - 0.15, sz);
            vec3 rel = P0 - uCutWorld.xyz; vec2 cc = vec2(dot(rel, kA), dot(rel, cross(Ni, kA)));
            float fadeI = smoothstep(0.0, 0.012, age) * (1.0 - smoothstep(0.85, 2.3, Ri / Dd)) * (1.0 - smoothstep(0.2, 0.4, bu)) * seen;
            cutGold = max(cutGold, sgBand(cc / Ri, rn, (age * 5.0 + fi * 2.1) * (i == 1 ? -1.0 : 1.0), gl / (uSize.y * Ri), 0.008) * fadeI * 0.92);
            // (a band of shade under each, broad, and broader for the outermost: ink laid on with the flat of the brush)
            cutBand = max(cutBand, smoothstep(0.6, 0.7, rn) * (1.0 - smoothstep(0.99, 1.03, rn)) * fadeI * (i == 0 ? 0.95 : 0.7));
          }
          // and thin rings of light after them, broken, close about the cut on either side of it: far out they lie along it
          for (int i = 0; i < 5; i++) {
            float fi = float(i), h1 = hash(vec2(fi, 9.0)), h2 = hash(vec2(fi, 4.0));
            float tip = i == 0 ? 0.035 : i == 1 ? -0.06 : i == 2 ? 0.095 : i == 3 ? -0.028 : 0.15;
            vec3 Ni = normalize(kN * cos(tip) - kM * sin(tip)), P0, P1, P2;
            float r0 = cutR(vUv, Ni, P0), r1 = cutR(vUv + vec2(ce, 0.0), Ni, P1), r2 = cutR(vUv + vec2(0.0, ce), Ni, P2);
            if (r0 > 1e3 || r1 > 1e3 || r2 > 1e3) continue;
            float gl = max(length(vec2(r1 - r0, r2 - r0)) / ce, 1e-4), rz = dot(P0 - uCutCam, fwd), seen = smoothstep(rz - 0.9, rz - 0.15, sz);
            vec3 rel = P0 - uCutWorld.xyz; float ang = atan(dot(rel, cross(Ni, kA)), dot(rel, kA));
            float Ri = Dd * ((0.2 + 0.085 * fi) * pop + (8.6 - 1.5 * fi) * (0.85 + 0.3 * h1) * bu);
            float px = abs(r0 - Ri) / gl, wpx = (0.001 + 0.0018 * h2) * (0.5 + 1.0 * vnoise(ang * (3.0 + fi) + fi * 13.0));
            float gate = smoothstep(0.3, 0.5, vnoise(ang * (1.3 + 0.45 * fi) + fi * 7.3 + age * 2.0));
            float fadeI = smoothstep(0.0, 0.012, age) * (1.0 - smoothstep(1.5, 3.4, Ri / Dd)) * (1.0 - smoothstep(0.2, 0.42, bu)) * seen;
            cutGold = max(cutGold, exp(-(px * px) / (wpx * wpx)) * gate * fadeI * 0.8);
          }
        }
        // While it is aimed and drawn the eye is held on the middle of the view: the view opens wide, as through a
        // wide lens, and toward its edges goes dark and soft, its colours parting. (Dark, not pale: the world is
        // bright, and it is the dark that makes the middle shine.)
        float cFocus = uCutDraw.x, cR = length((vUv - 0.5) * asp0), cEdge = smoothstep(0.26, 0.92, cR), cLens = cFocus * 0.3;
        if (abs(cLens) > 0.001) { vec2 lq = (at - 0.5) * asp0; float lr = dot(lq, lq); at = 0.5 + lq * (1.0 - cLens * lr) / (1.0 + cLens * 0.25) / asp0; }
        // The instant: the picture itself is cut. What lies to either side of the line is moved along it, opposite ways,
        // and a little apart, and light stands in the gap. (Less beyond the ends of the stroke, and nothing far past them.)
        // (It is shown as it will happen: what is above the cut is lifted off it, by about as much as it will really
        // have risen by then, and what is below stays; only within the stroke's own length; and only what the cut can
        // reach, so the sky, and whoever stands before the eye, are left whole.)
        if (uCutStep.w > 0.0) {
          vec2 ld = normalize(cAB + vec2(1e-5)), ln = vec2(-ld.y, ld.x) * uCutDraw.z;
          float sd = dot(cP, ln), hh = dot(cP, ld) / max(length(cAB), 1e-4), win = 1.0 - smoothstep(0.0, 0.1, max(-hh, hh - 1.0));
          float dz = textureLod(tDepth, vUv, 0.0).r, zz = 0.12 * uCutDraw.w / (uCutDraw.w - dz * (uCutDraw.w - 0.12));
          float lift = 0.024 * uCutStep.w * win * smoothstep(4.5, 6.5, zz) * (1.0 - smoothstep(85.0, 95.0, zz));
          if (sd > 0.0 && lift > 0.0002) { at -= (ln * lift + ld * lift * 0.15) / asp0; cGap = 1.0 - smoothstep(lift * 0.7, lift, sd); }
        }
        // (in the dark of the instant the picture itself is knocked about: each beat it is somewhere else, and a
        // little nearer or further)
        if (uCutFx.x > 2.5 && uCutFx.x < 3.5) { float jf = floor(uCutStep.x); at += (vec2(hash(vec2(jf, 1.0)), hash(vec2(jf, 2.0))) - 0.5) * vec2(0.016, 0.012); at = 0.5 + (at - 0.5) * (1.0 - 0.03 * hash(vec2(jf, 3.0))); }
        // The space grabbed and drawn out like cloth: what is seen through it is drawn along the way it is pulled,
        // rippling across, the more the nearer its middle; and where it broke, the picture is in shards, each a little
        // out of place, with cracks between them.
        // (it is drawn out from where it was grabbed to the hand that holds it: a strand, broad where it was taken and
        // thinner the further it is drawn, and what is seen in it is the space where it was taken, drawn out along it)
        vec2 skAtPre = at;
        vec2 skAB = (uSkyB.xy - uSky.xy) * asp0, skRel = (vUv - uSky.xy) * asp0;
        float skTr = dot(skRel, skAB) / max(dot(skAB, skAB), 1e-6), skT = clamp(skTr, 0.0, 1.0);
        vec2 skOff = skRel - skAB * skT; float skL = length(skOff); vec2 skBase = uSky.xy;
        // (sent off, it is drawn along the way it went, bent as that was: the nearest place on it, of sixty-three stretches)
        float skTubeW = 0.0;
        if (uSkyDir.w > 0.5) {
          float cum = 0.0, best = 1e9, atL = 0.0, wNear = 0.0; vec2 off = vec2(0.0), seg = vec2(1.0, 0.0), nearP = uSkyPath[0];
          for (int i = 0; i < 63; i++) {
            vec2 a = uSkyPath[i] * asp0, b = uSkyPath[i + 1] * asp0, ab = b - a, rel = vUv * asp0 - a; float l = length(ab);
            float s = clamp(dot(rel, ab) / max(l * l, 1e-8), 0.0, 1.0); vec2 o = rel - ab * s; float d = length(o);
            if (d < best) { best = d; atL = cum + s * l; off = o; if (l > 1e-5) seg = ab / l; nearP = (a + ab * s) / asp0; wNear = mix(uSkyPathW[i], uSkyPathW[i + 1], s); }
            cum += l;
          }
          skT = cum > 1e-5 ? atL / cum : 0.0; skTr = skT; skOff = off; skL = best; skAB = seg * max(cum, 1e-4); skBase = nearP; skTubeW = wNear;
        }
        // (its width as a logarithm of the way to the hand: broad nearly all along, then pinched, ever faster, to a point in it)
        float skW = uSky.z * mix(log(1.0 + 9.0 * (1.0 - skT)) / log(10.0) * mix(1.0, uSkyB.z, skT) + 0.006, 1.0 - 0.35 * smoothstep(0.85, 1.0, skT), uSkyDir.w);
        skW *= 1.0 + 0.16 * sin(skT * 11.0 - uSkyDir.z * 2.4) * sin(skT * 3.1416) + 0.06 * sin(skT * 23.0 + uSkyDir.z * 3.1);
        // (held, it is a band of cloth whose breadth lies one way in the world, as it was taken: seen square it is broad,
        // seen edge on, thin; seen aslant, slanted; never turned about itself as the eye goes round it. uSkyWd: which way
        // its breadth goes on the screen at its two ends; uSkyWf: how square it is seen there; z: whether it is held)
        if (uSkyDir.w < 0.5 && uSkyWf.z > 0.5 && length(skAB) > 1e-4) {
          vec2 abn = skAB / length(skAB), pp = vec2(-abn.y, abn.x);
          vec2 wd = normalize(mix(uSkyWd.xy, uSkyWd.zw, skT) + vec2(1e-5)); float wf = mix(uSkyWf.x, uSkyWf.y, skT);
          float wp = dot(wd, pp) * wf, wa = dot(wd, abn) * wf;
          if (abs(wp) < 0.18) wp = wp < 0.0 ? -0.18 : 0.18;
          float bq = dot(skRel, pp), tn = bq / (wp * skW);
          skTr = (dot(skRel, abn) - tn * wa * skW) / length(skAB); skT = clamp(skTr, 0.0, 1.0);
          // (past either end it is not there: how far past, along it, counts as well as how far off it)
          skOff = pp * bq + abn * (skTr - skT) * length(skAB); skL = length(skOff); skW *= abs(wp);
        }
        // (sent off it is a tube going through the air: as wide as it is where it is, whatever the eye's distance; thin
        // at its tail, full along it, rounded at its head)
        if (uSkyDir.w > 0.5) skW = skTubeW * sqrt(max(0.0, 1.0 - pow(smoothstep(0.82, 1.0, skT), 2.0)) * 0.9 + 0.1) * (1.0 + 0.05 * sin(skT * 19.0 - uSkyDir.z * 6.0));
        float skFold = 0.0, skFoldW = 0.0;
        float skSceneZ = uSkyNF.x * uSkyNF.y / (uSkyNF.y - textureLod(tDepth, vUv, 0.0).r * (uSkyNF.y - uSkyNF.x));
        float skF = uSky.w > 0.0 ? (1.0 - smoothstep(skW * 0.3, skW, skL)) * min(1.0, uSky.w) : 0.0;
        skF *= smoothstep(-0.9, 0.1, skSceneZ - mix(uSkyZ.x, uSkyZ.y, skT));
        // (past where it was taken it does not end on a line: it fades, over about its own width)
        float skBack = max(0.0, -skTr) * length(skAB) / max(uSky.z, 1e-4); skF *= 1.0 - smoothstep(0.0, 0.9, skBack);
        vec2 skDir = length(skAB) > 1e-4 ? -normalize(skAB) * 0.045 : uSkyDir.xy; float crEdgeS = 0.0, crSheen = 0.0, crTint = 0.0;
        if (skF > 0.0) {
          vec2 across = vec2(-skAB.y, skAB.x) / max(length(skAB), 1e-4);
          float rip = sin(skT * 40.0 - uSkyDir.z * 9.0) * 0.5 + 0.5, wav = sin(dot(skOff, across) / max(skW, 1e-4) * 9.0 + uSkyDir.z * 5.0);
          vec2 src = skAB * skT * 0.1 + skOff * min(uSky.z / max(skW, 1e-4), 3.0) * 0.55 + across * wav * min(skW, 0.12) * 0.09 * (0.6 + 0.4 * rip);
          at = mix(at, (uSkyDir.w > 0.5 ? skBase - skAB * skT * 0.1 / asp0 : uSky.xy) + src / asp0, smoothstep(0.0, 0.35, skF));
          { float sxn = dot(skOff, across) / max(skW, 1e-4);
            // (its folds: the cloth's noise along it and across it, in its own measures, moving as it does; laid over
            // the folds it had, which run across it, so that it is still seen to be pulled one way)
            vec2 cq = vec2(skT * length(skAB) * 7.0, sxn * 1.8);
            float cn = clothN(cq, uSkyDir.z), cn2 = clothN(cq + vec2(0.37, 0.0), uSkyDir.z);
            float ph = sxn * 3.0 + cn * 14.0 + sin(skT * 3.0 + uSkyDir.z * 0.9) * 0.6;
            skFold = sin(ph); skFoldW = skF * (1.0 - smoothstep(0.85, 1.0, abs(sxn)));
            vec2 along = skAB / max(length(skAB), 1e-4);
            at += (across * cos(ph) * 0.013 + along * (cn2 - cn) * 0.9) * skFoldW / asp0; }
          if (uSkyB.w > 0.0) {
            vec2 sg = vec2(skT * length(skAB) * 18.0, dot(skOff, across) / max(skW, 1e-4) * 2.2), si = floor(sg), sf = fract(sg);
            float e1 = 9.0, e2 = 9.0; vec2 sn = vec2(0.0);
            for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), pt = o + skyHash(si + o + 50.0) * 0.8; float d = length(pt - sf); if (d < e1) { e2 = e1; e1 = d; sn = si + o; } else if (d < e2) e2 = d; }
            // (thinning out toward its sides, unevenly: no edge to be seen where the cracked panes end)
            float sv = abs(dot(skOff, across)) / max(skW, 1e-4), sFade = 1.0 - smoothstep(0.25 + 0.3 * skyHash(sn + 4.0).x, 0.85, sv);
            float lit = clamp((uSkyB.w - skyHash(sn + 7.0).x * 0.9) * 6.0, 0.0, 1.0) * sFade;
            crEdgeS = (1.0 - smoothstep(0.0, 0.035, e2 - e1)) * lit * skF * 0.75;
            // cracks that run along it, out from where it was taken toward the hand, as far as it is drawn tight; jagged, branching
            float sx = dot(skOff, across) / max(skW, 1e-4), sL = length(skAB);
            for (int i = 0; i < 7; i++) {
              float fi = float(i); vec2 hh = skyHash(vec2(fi, 17.3));
              float lane = (hh.x - 0.5) * 1.3, reachT = clamp(uSkyB.w * (1.1 + 0.6 * hh.y) - 0.1 * hh.x, 0.0, 1.0);
              if (skT < reachT && uSkyB.w > 0.25 * hh.x) {
                float along = skT * sL * 30.0;
                float jag = (skyHash(vec2(floor(along), fi + 40.0)).x - 0.5) * 0.16 + sin(along * 0.9 + fi * 2.0) * 0.07 + skT * (hh.y - 0.5) * 0.5;
                float off = abs(sx - lane - jag), w = 0.022 * (1.0 - 0.6 * skT / max(reachT, 1e-3));
                float line = (1.0 - smoothstep(w * 0.3, w, off)) * (1.0 - smoothstep(0.55, 0.95, abs(sx)));
                // (and branches off it)
                float bseg = floor(along / 4.0); vec2 bh = skyHash(vec2(bseg, fi + 60.0));
                if (bh.x > 0.5) { float b0 = (bseg + 0.5) * 4.0, bl = along - b0; if (bl > 0.0 && bl < 3.0 * bh.y) { float bo = abs(sx - lane - jag - (bh.y - 0.5 > 0.0 ? 1.0 : -1.0) * bl * 0.09); line = max(line, (1.0 - smoothstep(0.006, 0.02, bo)) * (1.0 - smoothstep(0.55, 0.95, abs(sx)))); } }
                crEdgeS = max(crEdgeS, line * skF * 0.8);
              }
            }
            vec2 sh = skyHash(sn + 31.0); float tl = sh.x * 6.2832, band = dot(sg, vec2(cos(tl), sin(tl))) * (0.9 + 0.8 * sh.y) + uSkyDir.z * (0.5 + sh.y);
            crSheen = max(crSheen, lit * skF * pow(smoothstep(0.9, 1.0, sin(band)), 2.0) * (0.2 + 0.5 * sh.y) * step(0.45, sh.y));
            crTint = max(crTint, lit * skF * (0.5 + 0.5 * sin(band * 0.35 + sh.x * 6.0)) * 0.16);
          }
        }
        // Cracks in it, as glass cracks: not on the screen but in a pane of the world, about where the sky was
        // taken, facing as the eye faced when it was taken, and so seen from wherever the eye goes after, turned as it
        // is. They run out over it unevenly, far in some ways and hardly at all in others (no edge to it that is a
        // circle); behind them the pieces between them come loose one by one, and each, some while after, begins to
        // catch the light. (uSkyCrack.w: how much of it is seen; uSkyCrO.w: how far its cracks have run, in widths.)
        float crFront = uSkyCrO.w * step(0.001, uSkyCrack.w), crEdge = crEdgeS, crSheen0 = crSheen, crTint0 = crTint, crHitZ = 1e9;
        if (crFront > 0.0) {
          vec4 fw4 = uSkyInvVP * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 rd = normalize(fw4.xyz / fw4.w - uSkyCam);
          vec3 cU = uSkyCrU.xyz, cV = uSkyCrV.xyz, cN = normalize(cross(cU, cV)); float cRR = max(uSkyCrU.w, 0.1), seed = uSkyCrV.w;
          float dn = dot(rd, cN), th = abs(dn) > 1e-4 ? dot(uSkyCrO.xyz - uSkyCam, cN) / dn : -1.0;
          if (th > 0.05) {
            vec3 hv = uSkyCam + rd * th - uSkyCrO.xyz;
            vec2 q = vec2(dot(hv, cU), dot(hv, cV)) / cRR; float ql = length(q);
            crHitZ = th * dot(rd, uSkyFwd);
            // (seen edge on, it is hardly seen; a pixel there, in its widths: no crack drawn finer than that)
            float face = smoothstep(0.04, 0.22, abs(dn)) * min(1.0, uSkyCrack.w * 1.6), px = th * 1.6 / (uSize.y * cRR);
            if (ql < crFront * 1.4) {
              // great cracks out from the place, each as long as it will be (some across all of it, some short), jagged, branching
              for (int i = 0; i < 18; i++) {
                float fi = float(i); vec2 hh = skyHash(vec2(fi, 3.7 + seed)), h3 = skyHash(vec2(fi, 9.1 + seed));
                float a0 = fi * 0.349 + (hh.x - 0.5) * 0.5, len = 0.18 + 1.0 * hh.y * hh.y + 0.15 * h3.y, st = 0.25 * h3.x;
                float reach = len * clamp((crFront - st) / 0.9, 0.0, 1.2);
                vec2 dv = vec2(cos(a0), sin(a0)); float along = dot(q, dv);
                if (along > 0.0 && along < reach) {
                  float jag = (skyHash(vec2(floor(along * 22.0), fi)).x - 0.5) * 0.02 + sin(along * 37.0 + fi * 3.0) * 0.008 + along * along * (hh.x - 0.5) * 0.35;
                  float off = abs(dot(q, vec2(-dv.y, dv.x)) - jag), w = max(0.0017 * (1.0 - 0.65 * along / max(reach, 1e-3)), px * 0.8);
                  float lead = 1.0 - smoothstep(0.0, 0.06, reach - along);
                  crEdge = max(crEdge, (1.0 - smoothstep(w * 0.35, w, off)) * (0.75 + 0.5 * lead) * face);
                  float bseg = floor(along * 6.0); vec2 bh = skyHash(vec2(bseg, fi + 20.0 + seed));
                  if (bh.x > 0.45) { vec2 bo = dv * ((bseg + 0.5) / 6.0); float ba = a0 + (bh.y - 0.5) * 1.8; vec2 bd = vec2(cos(ba), sin(ba)); float bl = dot(q - bo, bd);
                    if (bl > 0.0 && bl < 0.2 * bh.y * clamp((reach - (bseg + 0.5) / 6.0) * 4.0, 0.0, 1.0)) crEdge = max(crEdge, (1.0 - smoothstep(max(0.0012, px * 0.5), max(0.0032, px), abs(dot(q - bo, vec2(-bd.y, bd.x))))) * 0.7 * face); }
                }
              }
              // the pieces between them: each comes loose when the cracks have run past it, which is far sooner one
              // way than another (lobes of it, never round), and only then, slowly, begins to shine
              vec2 g = q * 7.0, gi = floor(g), gf = fract(g);
              float d1 = 9.0, d2 = 9.0; vec2 near = vec2(0.0);
              for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), pt = o + skyHash(gi + o + seed) * 0.85; float d = length(pt - gf); if (d < d1) { d2 = d1; d1 = d; near = gi + o; } else if (d < d2) d2 = d; }
              vec2 nc = (near + 0.5) / 7.0; float ncl = length(nc); vec2 ncd = ncl > 1e-5 ? nc / ncl : vec2(1.0, 0.0);
              float lobe = 0.25 + 1.05 * vn2(ncd * 1.6 + seed) * (0.55 + 0.45 * vn2(ncd * 4.1 + seed * 1.7 + 3.0));
              float arrive = ncl / lobe * (0.8 + 0.4 * skyHash(near + 5.0 + seed).x);
              float passed = clamp((crFront - arrive) * 6.0, 0.0, 1.0) * face;
              float lit = smoothstep(arrive + 0.05, arrive + 0.55, crFront) * face;
              crEdge = max(crEdge, (1.0 - smoothstep(0.0, max(0.03, px * 7.0), d2 - d1)) * passed * 0.38);
              vec2 sh = skyHash(near + 13.0 + seed); float tl = sh.x * 6.2832;
              float band = dot(q, vec2(cos(tl), sin(tl))) * (9.0 + 7.0 * sh.y) + uSkyDir.z * (0.5 + 0.8 * sh.y) + sh.y * 6.0;
              crSheen = max(crSheen, lit * pow(smoothstep(0.86, 1.0, sin(band)), 2.0) * (0.25 + 0.6 * sh.y) * step(0.35, sh.y));
              crTint = max(crTint, lit * (0.5 + 0.5 * sin(band * 0.3 + sh.x * 6.0)) * 0.18 + passed * 0.05 * skyHash(near + 2.0).x);
              at += (skyHash(near + seed) - 0.5) * 0.012 * passed * min(1.0, crFront) / asp0;
            }
          }
        }
        // (the cracks, too, only where nothing stands before them)
        { float occ = smoothstep(-0.9, 0.1, skSceneZ - crHitZ); crEdge = max(crEdgeS, crEdge * occ); crSheen = max(crSheen0, crSheen * occ); crTint = max(crTint0, crTint * occ); }
        // The quake (Thin Ice Breaker's, after it is struck): the sky itself cracked, across the whole view, with
        // nothing behind it to crack: great cracks running out from where it was struck to past the edges of the view,
        // jagged and branching, rings of crack joining them, and the panes of sky between them knocked out of true.
        // In front of all, as the air is. (uQuake: where it was struck on the screen, how long ago (s), how hard.)
        if (uQuake.w > 0.0) {
          vec2 qd = (vUv - uQuake.xy) * asp0; float ql = length(qd), qa = atan(qd.y, qd.x);
          float run = clamp(uQuake.z * 2.4, 0.0, 1.0) * 1.9, qFade = 1.0 - smoothstep(1.9, 2.7, uQuake.z), qe = 0.0;
          for (int i = 0; i < 22; i++) {
            float fi = float(i); vec2 hh = skyHash(vec2(fi, 71.3));
            float a0 = fi * 0.2856 + (hh.x - 0.5) * 0.24, reach = run * (0.55 + 0.75 * hh.y);
            vec2 dv = vec2(cos(a0), sin(a0)); float along = dot(qd, dv);
            if (along > 0.0 && along < reach) {
              float jag = (skyHash(vec2(floor(along * 30.0), fi)).x - 0.5) * 0.02 + sin(along * 23.0 + fi) * 0.012 + along * along * (hh.x - 0.5) * 0.1;
              float off = abs(dot(qd, vec2(-dv.y, dv.x)) - jag), w = 0.0055 * (1.0 - 0.55 * along / max(reach, 1e-3)) * (0.7 + 0.5 * uQuake.w);
              qe = max(qe, 1.0 - smoothstep(w * 0.3, w, off));
              float bseg = floor(along * 6.0); vec2 bh = skyHash(vec2(bseg, fi + 40.0));
              if (bh.x > 0.5) { vec2 bo = dv * ((bseg + 0.5) / 6.0); float ba = a0 + (bh.y - 0.5) * 1.5; vec2 bd = vec2(cos(ba), sin(ba)); float bl = dot(qd - bo, bd);
                if (bl > 0.0 && bl < 0.16 * bh.y * clamp((reach - (bseg + 0.5) / 6.0) * 5.0, 0.0, 1.0)) qe = max(qe, (1.0 - smoothstep(0.0012, 0.0035, abs(dot(qd - bo, vec2(-bd.y, bd.x))))) * 0.8); }
            }
          }
          for (int r = 1; r <= 5; r++) {
            float fr = float(r), R = fr * 0.2 * (0.85 + 0.3 * skyHash(vec2(fr, 5.0)).x);
            if (R < run) { float ring = abs(ql - R - sin(qa * 7.0 + fr * 2.0) * 0.014 - (skyHash(vec2(floor(qa * 9.0), fr)).x - 0.5) * 0.01);
              // (in pieces, each its own length: a ring of crack is never whole, and never even)
              float cell = floor((qa + 3.1416) / 6.2832 * (5.0 + fr * 3.0) + skyHash(vec2(fr, 9.0)).x * 3.0), gap = step(0.42, skyHash(vec2(cell, fr + 11.0)).x);
              qe = max(qe, (1.0 - smoothstep(0.0012, 0.0042, ring)) * gap * 0.85); }
          }
          vec2 pid = vec2(floor((qa + 3.1416) / 6.2832 * 22.0), floor(ql / 0.2));
          float inside = step(ql, run) * smoothstep(0.02, 0.06, ql) * qFade;
          at += (skyHash(pid + 3.0) - 0.5) * 0.016 * uQuake.w * inside;
          crEdge = max(crEdge, qe * qFade * smoothstep(0.015, 0.04, ql));
          crTint = max(crTint, inside * 0.07 * skyHash(pid).x);
          crSheen = max(crSheen, inside * 0.25 * pow(smoothstep(0.92, 1.0, sin(dot(qd, vec2(13.0, 7.0)) + skyHash(pid).y * 6.0)), 2.0));
        }
        // Cloth of the Sky (Takako Uro's domain, cloth.js): within it all space is one cloth. What is seen in it
        // ripples in slow folds, laid on the world itself (they stay where they are as the eye moves); its wall is the
        // sky woven, warp and weft bent with the cloth, with seams of every colour; and a fold, where someone was put
        // somewhere else, a ring of it for a moment.
        vec3 clothGlow = vec3(0.0);
        if (uClothB.x > 0.001) {
          float con = uClothB.x, ct = uClothB.y;
          vec4 cf4 = uClothInvVP * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 crd = normalize(cf4.xyz / cf4.w - uClothCam);
          float cdz = textureLod(tDepth, vUv, 0.0).r;
          vec4 cp4 = uClothInvVP * vec4(vUv * 2.0 - 1.0, cdz * 2.0 - 1.0, 1.0); vec3 cWp = cp4.xyz / cp4.w;
          float cSceneT = cdz >= 0.99999 ? 1e6 : length(cWp - uClothCam);
          // (what is seen within it: folded)
          float cIn = (1.0 - smoothstep(uCloth.w * 0.8, uCloth.w, length(cWp - uCloth.xyz))) * step(cdz, 0.99999) * con;
          if (cIn > 0.0) {
            vec2 wq = cWp.xz * 0.06 + vec2(cWp.y * 0.04, -cWp.y * 0.03);
            float n0 = clothN(wq, ct * 0.5), nx = clothN(wq + vec2(0.04, 0.0), ct * 0.5), ny = clothN(wq + vec2(0.0, 0.04), ct * 0.5);
            vec2 grad = vec2(nx - n0, ny - n0) / 0.04;
            at += grad * 0.0045 * cIn / asp0;
            float ridge = sin(n0 * 16.0 + ct * 0.6);
            clothGlow += (0.55 + 0.45 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + n0 * 2.0 + ct * 0.05))) * pow(max(ridge, 0.0), 16.0) * 0.1 * cIn;
          }
          // (its wall: met first going out from inside, or going in from outside; only where nothing stands before it)
          vec2 cb = dustBall(uClothCam - uCloth.xyz, crd, uCloth.w);
          float tw = cb.x > 0.0 ? cb.x : cb.y;
          if (cb.y > 0.0 && tw < cSceneT) {
            vec3 sn = (uClothCam + crd * tw - uCloth.xyz) / uCloth.w;
            float wall = con * smoothstep(-0.02, 0.08, sn.y) * (1.0 - smoothstep(0.9, 1.0, sn.y) * 0.5);
            if (wall > 0.0) {
              vec2 sq = vec2(atan(sn.z, sn.x) * 7.0, asin(clamp(sn.y, -1.0, 1.0)) * 9.0);
              float w = clothN(sq * 0.45, ct * 0.35);
              vec2 sq2 = sq + vec2(w * 2.4, w * 1.8);
              vec2 fl = abs(fract(sq2 * 2.5) - 0.5);
              float thread = (1.0 - smoothstep(0.0, 0.07, fl.x)) + (1.0 - smoothstep(0.0, 0.07, fl.y));
              float seam = 1.0 - smoothstep(0.0, 0.06, abs(sin(sq2.x * 0.45 + sq2.y * 0.3 + w * 3.0)));
              vec3 iri = 0.55 + 0.45 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + w * 1.6 + sn.y + ct * 0.03));
              at += vec2(cos(w * 9.0 + ct * 0.7), sin(w * 7.0 - ct * 0.6)) * 0.01 * wall / asp0;
              clothGlow += (iri * (thread * 0.06 + seam * 0.45) + vec3(0.75, 0.82, 1.0) * 0.05) * wall;
            }
          }
          // (a fold, a moment)
          if (uClothFold.w > 0.0) { vec2 fd = (vUv - uClothFold.xy) * asp0; float fdl = length(fd), fr = uClothFold.z, ring = exp(-pow((fdl - fr) / (0.02 + fr * 0.2), 2.0)); at -= fd / max(fdl, 1e-4) * ring * 0.025 * uClothFold.w / asp0; clothGlow += vec3(0.9, 0.95, 1.15) * ring * 0.35 * uClothFold.w; }
        }
        // The end of an impact's frames, as the game's own picture comes back: the eye is thrown in a little at the place
        // and let back, and trembles (uInkEnd: how much, 1 to nought over the way back; the tremble, across and up; how
        // much it is drawn out; uInkEndAt: the place). Small, and bounded here: four and a half parts in a hundred at
        // the most, and the tremble half a part.
        if (uInkEnd.x > 0.0) at = uInkEndAt + (at - uInkEndAt) * (1.0 - 0.045 * uInkEnd.x) + uInkEnd.yz;
        at = clamp(at, vec2(0.002), vec2(0.998));
        float cLod = cEdge * cFocus * 2.4;
        vec3 c = textureLod(tDrawn, at, cLod).rgb;
        if (uSharp > 0.0 && cLod < 0.01) {
          vec2 sp = 1.0 / uSize;
          vec3 sn = textureLod(tDrawn, at + vec2(0.0, sp.y), 0.0).rgb, ss = textureLod(tDrawn, at - vec2(0.0, sp.y), 0.0).rgb, se = textureLod(tDrawn, at + vec2(sp.x, 0.0), 0.0).rgb, sw = textureLod(tDrawn, at - vec2(sp.x, 0.0), 0.0).rgb;
          vec3 lo = min(min(c, sn), min(min(ss, se), sw)), hi = min(max(max(c, sn), max(max(ss, se), sw)), vec3(1.0));
          vec3 amp = sqrt(clamp(min(lo, 1.0 - hi) / max(hi, vec3(1e-4)), 0.0, 1.0)), wgt = -amp * mix(0.125, 0.2, clamp(uSharp, 0.0, 1.0));
          c = max((c + (sn + ss + se + sw) * wgt) / (1.0 + 4.0 * wgt), vec3(0.0));
        }
        // (and drawn out toward the place: a blur that goes as the eye settles)
        if (uInkEnd.w > 0.0) { vec2 ed = (uInkEndAt - at) * 0.07 * uInkEnd.w; c = (c + textureLod(tDrawn, at + ed * 0.33, 0.0).rgb + textureLod(tDrawn, at + ed * 0.66, 0.0).rgb + textureLod(tDrawn, at + ed, 0.0).rgb + textureLod(tDrawn, at - ed * 0.5, 0.0).rgb) * 0.2; }
        // (and smeared along the way it is drawn, its colours parting at the edges of the pull)
        if (skF > 0.02) {
          vec3 sm = c; for (int i = 1; i <= 5; i++) sm += textureLod(tDrawn, clamp(at + skDir * skF * float(i) * 0.16 / asp0, vec2(0.002), vec2(0.998)), 0.0).rgb;
          c = mix(c, sm / 6.0, min(1.0, skF * 3.0));
          // (its edges a fade of what it shows into what is there, not a seam)
          c = mix(textureLod(tDrawn, clamp(skAtPre, vec2(0.002), vec2(0.998)), cLod).rgb, c, smoothstep(0.0, 0.85, skF));
          c.r = mix(c.r, textureLod(tDrawn, clamp(at + skDir * skF * 0.35 / asp0, vec2(0.002), vec2(0.998)), 0.0).r, min(1.0, skF * 2.0));
          c *= 1.0 + 0.25 * skF;
        }
        // (the colours part toward the edge of the view: as it is aimed, and as it comes back from the instant)
        float cSplit = uCutFx.w + cFocus * cEdge * 2.6;
        if (cSplit > 0.0) { vec2 fo = (vUv - 0.5) * min(cSplit, 2.6) * 0.009; c.r = textureLod(tDrawn, clamp(at + fo, vec2(0.002), vec2(0.998)), cLod).r; c.b = textureLod(tDrawn, clamp(at - fo, vec2(0.002), vec2(0.998)), cLod).b; }
        if (cFocus > 0.0) { float cl = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(c, vec3(cl), cEdge * cFocus * 0.35) * (1.0 - cFocus * 0.86 * pow(cEdge, 1.25)); c *= 1.0 + 0.1 * cFocus * (1.0 - cEdge); }
        if (abs(cutWave) > 0.002) {
          c.r = textureLod(tDrawn, clamp(1.0 - abs(1.0 - abs(at - cutDisp * cutSplitK)), vec2(0.002), vec2(0.998)), 0.0).r;
          c.b = textureLod(tDrawn, clamp(1.0 - abs(1.0 - abs(at + cutDisp * cutSplitK)), vec2(0.002), vec2(0.998)), 0.0).b;
          c += (0.5 + 0.5 * cos(6.2832 * (cutWave * 1.6 + vec3(0.0, 0.33, 0.67)))) * abs(cutWave) * 0.07;
        }
        // (the ball of glass: a little light held in it, and a bright line round its edge)
        if (domeIn + domeRim > 0.0) c = c * (1.0 + 0.1 * domeIn) + vec3(1.0, 0.96, 0.86) * domeRim;
        // (and for a moment after, the day is pale, as if the light had been knocked out of it)
        if (uCutWorldN.w > 0.0) { float hl = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(c, vec3(hl) * 1.1 + vec3(0.24, 0.2, 0.12), uCutWorldN.w * 0.3); }
        // Gather's shock (gather.js): not a skin but a thickness of dust, as a great blast raises: a ball of it that
        // swells from the place, thickest just behind its front and thinning for many metres behind that, thick along
        // the ground it has torn up and thin overhead. It is looked through as far as whatever stands in the view, so
        // it is in front of what is beyond it and behind what is nearer; and whoever it goes over is inside it.
        if (uDust.w > 0.0) {
          vec4 dq = uDustInvVP * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 dd = normalize(dq.xyz / dq.w - uDustCam);
          vec4 df = uDustInvVP * vec4(0.0, 0.0, 1.0, 1.0); vec3 dfw = normalize(df.xyz / df.w - uDustCam);
          float ddep = textureLod(tDepth, vUv, 0.0).r, dzz = uDustNF.x * uDustNF.y / (uDustNF.y - ddep * (uDustNF.y - uDustNF.x)), tEnd = dzz / max(dot(dd, dfw), 0.05);
          vec3 oo = uDustCam - uDust.xyz; float Rw = uDust.w, Tk = uDustB.x;
          vec2 so = dustBall(oo, dd, Rw), si = dustBall(oo, dd, max(Rw - Tk, 0.01));
          float od = 0.0, pale = 0.0, jit = hash(gl_FragCoord.xy + 7.0);
          for (int seg = 0; seg < 2; seg++) {
            if (seg == 1 && si.x >= si.y) break;
            float a0 = seg == 0 ? max(so.x, 0.0) : max(si.y, 0.0), a1 = min(seg == 0 ? (si.x < si.y ? si.x : so.y) : so.y, tEnd);
            if (a1 <= a0) continue;
            // (looked at closely where it is thick, which is just behind its front: the steps along the way are
            // short at whichever end of this stretch is nearer the front, and longer and longer away from it)
            float len = a1 - a0; bool atA = length(oo + dd * a0) > length(oo + dd * a1);
            for (int i = 0; i < 9; i++) {
              float ua = float(i) / 9.0, ub = float(i + 1) / 9.0, um = (float(i) + jit) / 9.0, st = len * (ub * ub - ua * ua), tq = len * um * um;
              vec3 pp = oo + dd * (atA ? a0 + tq : a1 - tq); float rr = max(length(pp), 0.01), sb = Rw - rr;
              float dn = smoothstep(0.0, 0.9, sb) * exp(-sb / (Tk * 0.4));
              // (not even: it is torn, in streaks that lie along the way it goes)
              dn *= 0.35 + 0.65 * (vnoise(pp.x / rr * 13.0 + sb * 0.2) + vnoise(pp.z / rr * 13.0 - sb * 0.16 + 5.0)) * (0.6 + 0.6 * vnoise(pp.y * 0.45 + pp.x / rr * 37.0));
              dn *= 0.22 + 0.78 * exp(-max(pp.y + uDust.y - uDustB.z, 0.0) / uDustB.w);
              od += dn * st; pale += dn * st * exp(-sb / 2.2);
            }
          }
          float cover = 1.0 - exp(-od * uDustB.y);
          vec3 dustC = mix(vec3(0.5, 0.41, 0.3), vec3(0.93, 0.88, 0.78), clamp(pale / max(od, 1e-3), 0.0, 1.0) * 0.7);
          c = mix(c, dustC * (0.9 + 0.25 * jit), cover * 0.98);
        }
        // time wound back: the colours part, more toward the edge of the view, and the picture is drawn out along the way to its middle
        if (uRewind > 0.0) {
          vec2 rd = at - 0.5, off = rd * length(rd * asp0) * 0.03 * uRewind; vec3 acc = vec3(0.0);
          for (int i = 0; i < 4; i++) { float k = float(i) / 3.0; acc += vec3(textureLod(tDrawn, at - off * (0.5 + k), 0.0).r, textureLod(tDrawn, at - off * k * 0.5, 0.0).g, textureLod(tDrawn, at + off * (0.4 + k), 0.0).b); }
          c = mix(c, acc * 0.25, min(1.0, uRewind * 1.4));
        }
        // (and all that is seen is drawn out toward it)
        if (uHoleB.z > 0.0 && hworld > 0.5) { vec2 to = (uHole.xy - at) * uHoleB.z; vec3 acc = c; float got = 1.0, hj = hash(gl_FragCoord.xy + 3.0); for (int i = 0; i < 10; i++) { vec2 q = at + to * (float(i) + hj) * 0.1; float back = step(0.011, textureLod(tDepth, q, 0.0).r); acc += textureLod(tDrawn, q, 0.0).rgb * back; got += back; } c = acc / got; }
        if (bend > 0.01) c.r = textureLod(tDrawn, at - (sd / max(sl, 1e-4)) / asp0 * bend * 0.012, 0.0).r;
        // --- shafts of sun ---
        if (uSunUv.z > 0.0) {
          vec2 asp = vec2(uSize.x / uSize.y, 1.0), to = uSunUv.xy - vUv;
          float acc = 0.0, j = hash(gl_FragCoord.xy);
          for (int i = 0; i < 24; i++) {
            vec2 uv = vUv + to * ((float(i) + j) / 24.0);
            if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) continue;
            // (open sky, near the sun: light comes from there)
            acc += step(0.9999999, textureLod(tDepth, uv, 0.0).r) * exp(-length((uv - uSunUv.xy) * asp) * 3.2);
          }
          c += uSunCol * (acc / 24.0) * uSunUv.z * 0.5;
        }
        // --- glow ---
        vec3 glow = vec3(0.0);
        for (int i = 2; i <= 6; i++) glow += max(textureLod(tDrawn, vUv, float(i)).rgb - 0.95, 0.0) * (i < 4 ? 0.14 : 0.22);
        c += glow * (0.55 + 0.3 * uHeat);
        // the hole itself: nothing; with the last light that gets round it as a thin bright ring at its edge
        if (hback > 0.5) {
          float hpx = 1.5 / uSize.y, ho = (hl - uHoleB.x * 1.07) / (uHoleB.x * 0.04 + hpx);
          c *= smoothstep(uHoleB.x - hpx, uHoleB.x + hpx, hl);
          c += (vec3(3.4, 2.9, 2.4) * exp(-ho * ho) + vec3(0.45, 0.25, 1.0) * exp(-max(hl - uHoleB.x, 0.0) / (uHoleB.x * 0.7)) * 0.3 * step(uHoleB.x, hl)) * uHole.w;
        }
        // by a fire everything is seen a little through its light
        // (the eye closes down for it: all else is darker and redder, and the fire itself still white)
        c *= mix(vec3(1.0), vec3(0.76, 0.6, 0.52), uHeat);
        // a great spell being gathered: the day goes dark and red, and only what burns keeps its light
        float dl = dot(c, vec3(0.2126, 0.7152, 0.0722));
        // (stopped time drains the colour from everything but what is warm: fire, embers and red flowers keep theirs)
        float warm = uDoomWarm * smoothstep(0.25, 0.6, (c.r - c.b) / max(c.r, 0.001)) * smoothstep(0.0, 0.25, (c.r - c.g) / max(c.r, 0.001)) * smoothstep(0.015, 0.06, c.r);
        c = mix(c, dl * uDoomCol + c * uDoomKeep, uDoom * (1.0 - smoothstep(1.5, 3.0, dl)) * (1.0 - 0.9 * warm) * (uWave > 8.0 ? 1.0 : 1.0 - smoothstep(uWave - 0.2, uWave, length((vUv - 0.5) * asp0))));
        // The Shrine, from inside it (domain.js): what stands in it is nearly black, and cold, so that the red over it
        // and the light of its cuts are all the colour there is; what is red keeps its red; and mist lies on its floor
        // out toward its wall. (Only what is inside it: its wall, and what is beyond, are left as they were drawn.)
        if (uShrineB.x > 0.0) {
          vec4 zq = uShrineInvVP * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 zd = normalize(zq.xyz / zq.w - uShrineCam);
          vec4 zf = uShrineInvVP * vec4(0.0, 0.0, 1.0, 1.0); vec3 zfw = normalize(zf.xyz / zf.w - uShrineCam);
          float zdep = textureLod(tDepth, vUv, 0.0).r, zz = uShrineNF.x * uShrineNF.y / (uShrineNF.y - zdep * (uShrineNF.y - uShrineNF.x));
          vec3 zw = uShrineCam + zd * (zz / max(dot(zd, zfw), 0.05)) - uShrine.xyz;
          // Its floor of water (which gives nothing to the picture's alpha: that is how it is known here). What stands
          // in it is seen in it: back along the look thrown off the water, a few steps, each further than the last,
          // until something is nearer the eye than the step is; and what is drawn there is put in the water.
          if (uShrineB.y > 0.5 && zd.y < -0.02 && textureLod(tDrawn, vUv, 0.0).a < 0.5) {
            vec3 zp = zw + uShrine.xyz;
            // (the water is never quite still)
            vec2 zwob = vec2(sin(zp.x * 2.3 + zp.z * 1.1 + uShrineB.z * 1.7), sin(zp.z * 2.7 - zp.x * 0.9 - uShrineB.z * 1.3)) * 0.02;
            vec3 zr = normalize(vec3(zd.x + zwob.x, -zd.y, zd.z + zwob.y));
            float zt = 0.3, zt0 = 0.0, zhit = 0.0; vec2 zuv = vUv;
            for (int i = 0; i < 18; i++) {
              vec3 zq3 = zp + zr * zt;
              if (length(zq3 - uShrine.xyz) > uShrine.w * 0.95) break;
              vec4 zc = uShrineVP * vec4(zq3, 1.0); if (zc.w <= 0.0) break;
              vec2 zs = zc.xy / zc.w * 0.5 + 0.5; if (zs.x < 0.0 || zs.x > 1.0 || zs.y < 0.0 || zs.y > 1.0) break;
              float zsz = uShrineNF.x * uShrineNF.y / (uShrineNF.y - textureLod(tDepth, zs, 0.0).r * (uShrineNF.y - uShrineNF.x)), zqz = dot(zq3 - uShrineCam, zfw);
              if (zsz < zqz - 0.04 && zqz - zsz < 1.2 + 0.3 * zt && textureLod(tDrawn, zs, 0.0).a > 0.5) {
                // (found: and where, more nearly, between the last step and this)
                float za = zt0, zb = zt;
                for (int j = 0; j < 5; j++) {
                  float zm = 0.5 * (za + zb); vec3 zq4 = zp + zr * zm; vec4 zc4 = uShrineVP * vec4(zq4, 1.0); vec2 zs4 = zc4.xy / zc4.w * 0.5 + 0.5;
                  if (uShrineNF.x * uShrineNF.y / (uShrineNF.y - textureLod(tDepth, zs4, 0.0).r * (uShrineNF.y - uShrineNF.x)) < dot(zq4 - uShrineCam, zfw) - 0.04) { zb = zm; zs = zs4; } else za = zm;
                }
                zhit = smoothstep(0.0, 0.05, zs.y) * (1.0 - smoothstep(0.93, 1.0, zs.y)) * smoothstep(0.0, 0.04, zs.x) * (1.0 - smoothstep(0.96, 1.0, zs.x)); zuv = zs; break;
              }
              zt0 = zt;
              zt *= 1.33;
            }
            if (zhit > 0.0) c = mix(c, textureLod(tDrawn, zuv, 0.0).rgb, zhit * (0.3 + 0.7 * pow(1.0 - clamp(-zd.y, 0.0, 1.0), 3.0)) * 0.9);
          }
          float zin = 1.0 - smoothstep(0.93, 0.99, length(zw) / uShrine.w), zl = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float zred = smoothstep(0.5, 0.8, (c.r - max(c.g, c.b)) / max(c.r, 0.001)) * smoothstep(0.02, 0.1, c.r);
          vec3 zg = mix(zl * vec3(0.07, 0.2, 0.22), c, max(zred, smoothstep(1.3, 2.6, zl)));
          float zmist = smoothstep(0.4, 0.98, length(zw.xz) / uShrine.w) * exp(-max(zw.y, 0.0) / (0.06 * uShrine.w));
          zg = mix(zg, vec3(0.2, 0.33, 0.36), zmist * 0.6 * (uShrineB.y > 0.5 ? 0.03 : 1.0));
          c = mix(c, zg, uShrineB.x * zin);
        }
        // (time stopping: the edge of that wave, as it goes out from the middle of the view)
        if (uWave < 8.0) { float wd = (length((vUv - 0.5) * asp0) - uWave) / 0.018; c += vec3(1.0, 0.85, 0.55) * exp(-wd * wd) * 0.5 * (1.0 - uWave / 1.5); }
        // Zenith: a second sun. All that is seen is brighter and warmer for it, what was light already gone to white-gold, and its glare stands in the air about it
        if (uSearB.y > 0.0) {
          float nl = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c = c * (1.0 + 0.3 * uSearB.y) * mix(vec3(1.0), vec3(1.08, 0.99, 0.82), uSearB.y) + vec3(1.0, 0.78, 0.36) * 0.2 * smoothstep(0.45, 1.1, nl) * uSearB.y;
          c += vec3(1.0, 0.72, 0.3) * exp(-length((vUv - uSear.xy) * asp0) / max(uSear.z * 1.6, 0.06)) * 0.1 * uSearB.y * uSearB.z;
        }
        // a blast's light is on everything: shade goes red-brown and the whole of what is seen is lifted toward its orange
        c = mix(c, c * vec3(0.55, 0.25, 0.16), min(1.0, uBlaze * 1.2) * (1.0 - smoothstep(1.2, 2.6, dl))) + vec3(1.0, 0.33, 0.08) * min(uBlaze, 1.2) * 0.6;
        // --- seen ---
        c *= 1.02;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c *= (1.0 + l / 9.0) / (1.0 + l * 0.62);
        l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, 1.16);
        c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
        // a little more depth in the darks, and the corners eased
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
        // The instant it lands: drawn in ink, as a film of drawings has its impact frames, and moving all through, as
        // the world-cutting slash's does: the game is not held for it. A run of drawings (inkDraw, above; main.js,
        // inkFrames, says which and in what order): the ground the blow takes lit in its colour, over the game's own
        // picture; then the sheet all but bare with the blow's one figure on it in black, and the same turned about
        // with the world drawn out toward the place, by turns; a grey one with a cross through the place; a black
        // ball with a star in it; and the game's own picture back, under a burst of the colour that goes out in
        // pieces. Each moves for as long as it is up, and the next comes in over it from the place outward, a ragged
        // front with a line of light on it: so the first comes in over the game, and the last gives way to it.
        // (uInk: the one that is up, nought the game's own picture; uInkC: the one coming in, how far in it is, how
        // far through its moment the one that is up is, how far the run's figure has grown; uInkB: this drawing's number, and how far through its moment
        // the one coming in is; uInkD: the figure of each, its size, and how far behind the place whoever struck stands; uInkAt: the place; uInkCol, uInkCol2.)
        bool inkOn = uInk != 0.0 || uInkC.y > 0.0; float iLum = 0.0, iEdge = 0.0, iWho = 0.0;
        // (whoever fights, looked for once, for all that fills them in from here down: these frames, the drawing in
        // of the world-cutting slash and its own instant. It was asked in four places, and the card laid inkWho out
        // four times over: most of the while it took to make the programme, 2026-12-06)
        if (inkOn || uPyre.z > 0.0 || uDrain.z > 0.0 || (uCutFx.x > 0.5 && uCutPal > 1.0)) iWho = inkWho(at);
        if (inkOn || uPyre.z > 0.0) {
          iLum = dot(c, vec3(0.299, 0.587, 0.114));
          vec2 ipx = 1.6 / uSize;
          vec3 ex = textureLod(tDrawn, at + vec2(ipx.x, 0.0), 0.0).rgb - textureLod(tDrawn, at - vec2(ipx.x, 0.0), 0.0).rgb;
          vec3 ey = textureLod(tDrawn, at + vec2(0.0, ipx.y), 0.0).rgb - textureLod(tDrawn, at - vec2(0.0, ipx.y), 0.0).rgb;
          iEdge = smoothstep(0.35, 0.95, (length(ex) + length(ey)) / (dot(textureLod(tDrawn, at, 0.0).rgb, vec3(0.333)) + 0.06));
        }
        // (what each of the two asks of inkDraw is made ready here, and asked below, in one place for both: i.., the
        // ink's own run; p.., an instant of one of the four)
        vec2 iq = vec2(0.0), pq = vec2(0.0); float ir = 0.0, ifront = -1.0, ibl = 0.0, pbl = 0.0, pln = 0.0, pfr = -1.0, pseed = 0.0; bool inx = false, pnx = false;
        vec3 ppap = vec3(0.0), pblk = vec3(0.0), pcol2 = vec3(0.0);
        if (inkOn) {
          iq = (vUv - uInkAt) * asp0; ir = length(iq); float ia = atan(iq.y, iq.x) / 6.2831853 + 0.5;
          // (given the way the blow went (uInkDir): the next drawing comes in not from about the place but along that
          // way, from a little behind it)
          if (dot(uInkDir, uInkDir) > 0.25) { float ifar = mix(4.0, 0.14, uInkWide); vec2 iq2 = iq + uInkDir * ifar; float ial = length(iq2) - ifar, iac = atan(dot(iq2, vec2(-uInkDir.y, uInkDir.x)), dot(iq2, uInkDir)) * ifar; ir = max(ial + 0.1, 0.0) + abs(iac) * 0.3 + max(-ial - 0.1, 0.0) * 1.3; ia = fract(iac * 0.6 + 0.5); }
          ibl = (abs(uInk - 2.0) < 0.5 || abs(uInkC.x - 2.0) < 0.5) ? inkPull(at, uInkAt, 0.3) : 0.0;
          // (which of the two a point shows is settled first, and that one alone is drawn: the front between them is a
          // hard one, and to draw both for every point was to have the whole of inkDraw twice over in the programme)
          if (uInkC.y > 0.0) { float ifa = ia * 22.0 + uInkB.x; ifront = uInkC.y * 1.95 - 0.12 + (1.0 - abs(fract(ifa) - 0.5) * 2.0) * hash(vec2(floor(ifa), uInkB.x)) * 0.4 * (0.25 + uInkC.y); inx = ir <= ifront; }
        } else c = mix(c, vec3(1.0, 0.97, 0.9), uWhite);
        // An instant held by one of the four (lize.js, king.js, penitent.js, carmilla.js, their frame): the same
        // drawings, in whoever's three colours it is: the sheet their palest, the ink their darkest, the colour
        // between them. (uPyre: where on the view; how much; its number. uPyreK: the drawing that is up, the one
        // coming in, how far in, how far through its moment. uPyreS: the figure's size, and how far through its
        // moment the one coming in is.)
        if (uPyre.z > 0.0) {
          pq = (vUv - uPyre.xy) * asp0; pseed = uPyre.w;
          ppap = mix(vec3(0.95, 0.935, 0.9), uPyreC, 0.45); pblk = uPyreA * 0.22; pcol2 = mix(uPyreA, uPyreB, 0.4);
          pbl = (abs(uPyreK.x - 2.0) < 0.5 || abs(uPyreK.y - 2.0) < 0.5) ? inkPull(at, uPyre.xy, 0.3) : 0.0;
          pln = length(pq);
          if (uPyreK.z > 0.0) { pfr = uPyreK.z * mix(1.7, 2.7, uPyreWave) - 0.1 + (sn2(vec2(atan(pq.y, pq.x) * 4.0, pseed)) - 0.5) * 0.18; pnx = pln <= pfr; }
        }
        // Both are drawn here, the ink's own run and then the instant over what it left: one place for the two, in a
        // loop of nought, one or two turns by what is up. (The card lays a function out in full wherever it is called,
        // and cannot lay a loop out whose length it does not know beforehand: so it has inkDraw once, where two places
        // had it twice, and is the sooner made for it: 2026-12-06. py: this turn is the instant's.)
        for (int k = inkOn ? 0 : 1; k < (uPyre.z > 0.0 ? 2 : 1); k++) {
          bool py = k == 1;
          vec3 up = inkDraw(py ? (pnx ? uPyreK.y : uPyreK.x) : (inx ? uInkC.x : uInk), py ? (pnx ? pseed + 7.31 : pseed) : (inx ? uInkB.x + 7.31 : uInkB.x), py ? (pnx ? uPyreS.y : uPyreK.w) : (inx ? uInkB.y : uInkC.z), py ? pseed + 3.0 : (inx ? uInkD.y : uInkD.x), py ? (pnx ? uPyreG2 : uPyreG) : uInkC.w,
            py ? pq : iq, py ? uPyreDir : uInkDir, py ? uPyreWide : uInkWide, py ? uPyreS.x : uInkD.z, py ? 2.2 : uInkD.w, py ? 0.0 : uInkLine, iLum, iEdge, py ? pbl : ibl, iWho, c,
            py ? ppap : vec3(0.94, 0.925, 0.89), py ? pblk : vec3(0.016, 0.014, 0.02), py ? uPyreB : uInkCol, py ? pcol2 : uInkCol2);
          if (py) {
            // (a pulse of a thing that has many: what turns the ink about is a wave of their own red going out from the
            // place, its front bright and a wash of it behind)
            if (uPyreK.z > 0.0 && uPyreWave > 0.5) { float wv = pln - pfr; vec3 wc = uPyreA / max(max(uPyreA.r, max(uPyreA.g, uPyreA.b)), 1e-3); up = mix(up, mix(wc, vec3(1.0), 0.12), min(1.0, (1.0 - smoothstep(0.0, 0.06, abs(wv))) + (1.0 - smoothstep(0.0, 0.35, -wv)) * step(wv, 0.0) * 0.4)); }
            c = mix(c, up, smoothstep(0.15, 0.5, uPyre.z));
          } else {
            if (uInkC.y > 0.0) up = mix(up, vec3(1.0), (1.0 - smoothstep(0.0, 0.009, abs(ir - ifront))) * step(0.03, uInkC.y) * step(uInkC.y, 0.97) * 0.9);
            c = up;
          }
        }
        c *= 1.0 - (0.3 + 0.25 * uDoom) * pow(length(vUv - 0.5) * 1.25, 3.0);
        // Zenith's instant (zenith.js, nova), in the sun's own colours: (1) white, the world in flat black, black
        // lines of speed from where it struck; (2) black, the place a disc of light with rays of gold, the world's
        // edges drawn in fire; (3) three flat tones of fire, rays of white and black by turns, new each beat; (4) a
        // blink of white with the world drawn in fire; (5) the day coming back through gold.
        if (uNova.x > 0.5) {
          float nm = uNova.x, nf = floor(uNova.z), nlum = dot(c, vec3(0.299, 0.587, 0.114));
          vec2 npx = 1.6 / uSize; float n1 = dot(textureLod(tDrawn, at + vec2(npx.x, 0.0), 0.0).rgb, vec3(0.3, 0.59, 0.11)), n2 = dot(textureLod(tDrawn, at - vec2(npx.x, 0.0), 0.0).rgb, vec3(0.3, 0.59, 0.11)), n3 = dot(textureLod(tDrawn, at + vec2(0.0, npx.y), 0.0).rgb, vec3(0.3, 0.59, 0.11)), n4 = dot(textureLod(tDrawn, at - vec2(0.0, npx.y), 0.0).rgb, vec3(0.3, 0.59, 0.11));
          float nedge = smoothstep(0.15, 0.4, abs(n1 - n2) + abs(n3 - n4));
          vec2 nq = (vUv - uNovaAt.xy) * asp0; float nr = length(nq), na = atan(nq.y, nq.x), nR = uNovaAt.z;
          // (rays from the place, every one new each beat: some long, some short, each a wedge that widens as it goes; they leave a ragged disc clear about the place)
          float nbt = na / 6.2832 * 84.0 + hash(vec2(nf, 7.0)), nid = floor(nbt), nh = hash(vec2(nid, nf + 9.0)), nw = abs(fract(nbt) - 0.5) * 2.0;
          float nfrom = nR * (0.9 + 2.6 * nh * nh), nray = step(0.42, nh) * step(nw, 0.18 + 0.7 * hash(vec2(nid, nf + 3.0))) * step(nfrom, nr) * smoothstep(nfrom, nfrom + nR * 0.6, nr);
          // (and finer ones between, far out: lines of speed at the edges of the view)
          float nbt2 = na / 6.2832 * 260.0 + hash(vec2(nf, 17.0)), nid2 = floor(nbt2), nh2 = hash(vec2(nid2, nf + 5.0));
          float nfine = step(0.6, nh2) * step(abs(fract(nbt2) - 0.5) * 2.0, 0.5) * step(0.32 + 0.4 * nh2, nr);
          float ncore = 1.0 - smoothstep(nR * 0.82, nR, nr + (hash(vec2(nid, nf)) - 0.5) * nR * 0.45);
          vec3 INK = vec3(0.035, 0.012, 0.0), EMBER = vec3(0.72, 0.09, 0.01), FLAME = vec3(1.0, 0.44, 0.04), SUN = vec3(1.0, 0.8, 0.24), HOT = vec3(1.0, 0.98, 0.9);
          if (nm < 1.5) {
            float shade = 1.0 - smoothstep(0.3, 0.34, nlum);
            c = mix(HOT, INK, max(shade, nedge * 0.75));
            c = mix(c, INK, max(nray, nfine) * 0.96);
            c = mix(c, HOT, ncore);
            c = mix(c, INK, (1.0 - smoothstep(0.0, 0.012, abs(nr - nR * (1.05 + 0.5 * uNova.y)))) * 0.9);
          } else if (nm < 2.5) {
            c = mix(INK, EMBER * 0.55, smoothstep(0.2, 0.9, nlum) * (0.35 + 0.4 * uNova.y));
            c = mix(c, FLAME, nedge * 0.85);
            c = mix(c, SUN, nray);
            c = mix(c, FLAME * 0.8, nfine * 0.7);
            c += SUN * exp(-nr / (nR * 1.4)) * 0.55;
            c = mix(c, HOT, ncore);
          } else if (nm < 3.5) {
            float tone = smoothstep(0.2, 0.25, nlum) + smoothstep(0.48, 0.55, nlum);
            c = tone < 1.0 ? mix(EMBER * 0.32, FLAME, tone) : mix(FLAME, SUN, tone - 1.0);
            c = mix(c, INK, nedge * 0.62);
            c = mix(c, mod(nid, 2.0) < 0.5 ? HOT : INK, nray * 0.94);
            c = mix(c, INK, nfine * 0.6);
            c += SUN * exp(-nr / (nR * (1.3 + 1.2 * uNova.y))) * 0.6;
            c = mix(c, HOT, ncore);
          } else if (nm < 4.5) {
            c = mix(HOT, FLAME, nedge * 0.9);
            c = mix(c, EMBER, (1.0 - smoothstep(0.2, 0.24, nlum)) * 0.92);
            c = mix(c, EMBER, nfine * 0.5);
          } else {
            vec3 warm = mix(EMBER * 0.45, SUN, smoothstep(0.1, 0.7, nlum));
            c = mix(warm, c, uNova.y) + SUN * exp(-nr / (nR * 2.2)) * (1.0 - uNova.y) * 0.7;
          }
        }
        // The world-cutting slash, as he makes ready: the colours of all that is seen are drawn out of it and into him.
        // What they leave is ink: black, with nothing on it but the line he makes ready (all that is as bright as it) and whoever fights, filled in
        // white. It closes in on him from the edges of the view, ragged, in tongues; what is not yet taken is deeper
        // in colour for it, and at the front the colours crowd, bright, in strokes that run in toward him. (uDrain:
        // where he is on the view, and how far it has gone, nought to 1.)
        if (uDrain.z > 0.0) {
          vec2 dq = (vUv - uDrain.xy) * asp0; float dr = length(dq), dk = uDrain.z, dlum = dot(c, vec3(0.299, 0.587, 0.114)); vec2 dn = dq / max(dr, 1e-4);
          vec3 dink = vec3(max(iWho, smoothstep(0.9, 0.985, dlum)));
          float dfront = mix(2.4, -0.3, dk) + 0.3 * (sn2(dn * 1.6 + uClock * 0.6) - 0.5) + 0.12 * (sn2(dn * 6.0 - uClock * 1.3) - 0.5);
          float dgone = smoothstep(dfront - 0.03, dfront + 0.22, dr), dnear = exp(-abs(dr - dfront) * 9.0) * (1.0 - dgone);
          vec3 dcol = mix(vec3(dlum), c, 1.0 + 1.1 * dk);
          float dlane = step(0.5, hash(vec2(floor((atan(dn.y, dn.x) / 6.2831853 + 0.5) * 90.0), 3.0)));
          dcol += dcol * dnear * (0.5 + 1.2 * dlane);
          c = mix(dcol, dink, dgone);
        }
        // The Cleave's instant: (1) two colours, frozen, light cracking in at the edge of the view; (2) turned about:
        // white, with what is dark in black; (3) black, with white streaks bursting from the line; (4) back again
        // from white with black streaks. And as it is let go, a thin ring round the view.
        // The Cleave's own colours: the indigo and the parchment gold of the game's circles and its frames.
        // (or, struck by a domain, the Shrine's: black, and red)
        // (or, past 1, toward 2: black and white, with every colour in turn where it is cut. The world-cutting slash's.)
        float palR = min(uCutPal, 1.0), palW = clamp(uCutPal - 1.0, 0.0, 1.0);
        vec3 INDIGO = mix(mix(vec3(0.055, 0.04, 0.12), vec3(0.018, 0.004, 0.006), palR), vec3(0.0), palW), VIOLET = mix(mix(vec3(0.3, 0.22, 0.5), vec3(0.32, 0.02, 0.03), palR), vec3(0.2), palW), GOLD = mix(mix(vec3(0.96, 0.84, 0.56), vec3(0.95, 0.1, 0.07), palR), vec3(0.94), palW), LIGHT = mix(mix(vec3(1.0, 0.97, 0.88), vec3(1.0, 0.32, 0.24), palR), vec3(1.0), palW);
        // (after: the rings, written in gold, on a shade of their own so that they are read against a bright day)
        if (cutBand > 0.0) c = mix(c, c * 0.42 + INDIGO * 0.5, min(cutBand * 0.72, 0.8));
        if (cutGold > 0.0) { c = mix(c, GOLD, min(cutGold, 1.0)); c += LIGHT * max(cutGold - 1.0, 0.0) * 0.5; }
        // The instant, in its own beats (cleave.js): (1) the day in two colours, indigo and gold, and light spilling
        // from the line; (2) a blink of light, all that is dark in indigo; (3) the dark: the world in indigo, its edges
        // drawn in gold, parted along the line with light in the gap and slivers of gold thrown from it; (4) the day
        // coming back through gold.
        if (uCutFx.x > 0.5) {
          float mode = uCutFx.x, lum = dot(c, vec3(0.299, 0.587, 0.114)), ky = uCutFx.y, fs = uCutStep.x, fo = floor(uCutStep.x);
          // (what the view holds, as lines: where its light changes sharply)
          vec2 px = 1.6 / uSize; float l1 = dot(textureLod(tDrawn, at + vec2(px.x, 0.0), 0.0).rgb, vec3(0.3, 0.59, 0.11)), l2 = dot(textureLod(tDrawn, at - vec2(px.x, 0.0), 0.0).rgb, vec3(0.3, 0.59, 0.11)), l3 = dot(textureLod(tDrawn, at + vec2(0.0, px.y), 0.0).rgb, vec3(0.3, 0.59, 0.11)), l4 = dot(textureLod(tDrawn, at - vec2(0.0, px.y), 0.0).rgb, vec3(0.3, 0.59, 0.11));
          float lines = smoothstep(0.3, 0.6, abs(l1 - l2) + abs(l3 - l4));
          vec2 ld = normalize(cAB + vec2(1e-5)), ln = vec2(-ld.y, ld.x);
          float sd = dot(cP, ln), hh = dot(cP, ld) / max(length(cAB), 1e-4), win = 1.0 - smoothstep(0.0, 0.45, max(-hh, hh - 1.0));
          float core = (1.0 - smoothstep(0.0022, 0.006, abs(sd))) * win;
          // (slivers: long thin splinters of light thrown off the line to both sides, lying mostly along it, further off
          // each frame; and here and there a four-pointed glint)
          float sliver = 0.0;
          for (int i = 0; i < 22; i++) {
            float fi = float(i), re = mod(fi, 2.0) > 0.5 ? fo * 1.7 : 0.0, h1 = hash(vec2(fi, 3.3 + re)), h2 = hash(vec2(fi, 8.1 + re)), sgn = h2 < 0.5 ? -1.0 : 1.0;
            vec2 pc = cAB * (0.04 + 0.92 * h1) + ln * sgn * (0.006 + (0.02 + 0.2 * fract(h2 * 7.0) * fract(h2 * 7.0)) * ky) + ld * (hash(vec2(fi, 12.7)) - 0.5) * 0.05 * ky;
            float tilt = (hash(vec2(fi, 5.5)) - 0.5) * 1.1 + sgn * 0.3 * ky + (hash(vec2(fi, fs)) - 0.5) * 0.25;
            vec2 dr = ld * cos(tilt) + ln * sin(tilt), q = cP - pc;
            float x = dot(q, dr), y = dot(q, vec2(-dr.y, dr.x)), len = 0.02 + 0.075 * hash(vec2(fi, 6.6)), wid = 0.002 + 0.0042 * hash(vec2(fi, 7.7)); float keepS = 1.0; if (palW > 0.5) { keepS = step(mod(fi, 3.0), 0.5); len *= 1.1 + 1.5 * hash(vec2(fi, 21.0 + re)); y += (hash(vec2(fi, 31.0)) - 0.5) * 2.4 * x * x / max(len, 0.001); wid = (wid * 3.4 + 0.004) * (0.3 + 1.25 * vn2(vec2(x * 55.0 + fi * 7.0, fi * 3.0 + fo))); }
            if (mod(fi, 5.0) > 3.5) sliver = max(sliver, keepS * max(step(abs(x) / (len * 0.55) + abs(y) / (wid * 0.7), 1.0), step(abs(y) / (len * 0.55) + abs(x) / (wid * 0.7), 1.0)));
            else sliver = max(sliver, keepS * step(abs(x) / len + abs(y) / wid, 1.0));
          }
          // (a burst of rays from the middle of the cut, long along it and short across, every ray new each beat)
          vec2 bq = cP - cAB * (0.5 + palW * (hash(vec2(fo, 41.0)) - 0.5) * 0.5); float br = length(bq), ba = atan(dot(bq, ln), dot(bq, ld)) + palW * (fbm2(bq * 5.0 + fo * 1.7) - 0.5) * 1.1, bt = ba / 6.2832 * mix(120.0, 26.0, palW) + hash(vec2(fo, 7.0));
          float rid = floor(bt), rh = hash(vec2(rid, fo + 9.0)), rr = (0.04 + 0.62 * rh * rh) * (0.22 + 0.78 * abs(cos(ba))) * (0.75 + 0.45 * ky);
          float burst = step(0.004, br) * step(br, rr) * step(0.3, rh) * step(abs(fract(bt) - 0.5) * 2.0, (0.25 + 0.6 * hash(vec2(rid, 3.0))) * (1.0 - br / rr));
          burst = max(burst, exp(-br / 0.016));
          burst *= mix(1.0, smoothstep(0.2, 0.42, vn2(vec2(rid * 5.0 + 3.0, br * 22.0 - fo))), palW * step(0.03, br));
          if (mode < 1.5) {
            float tone = smoothstep(0.2, 0.26, lum) + smoothstep(0.55, 0.62, lum);
            c = tone < 1.0 ? mix(INDIGO, VIOLET, tone) : mix(VIOLET, GOLD, tone - 1.0);
            c = mix(c, INDIGO * 0.7, lines * 0.45);
            // light from the line: a sheet of it to both sides, in rays, wider at the second beat
            float ray = 0.75 + 0.25 * step(0.5, hash(vec2(floor(hh * 70.0), 2.0 + fs)));
            c = mix(c, LIGHT, exp(-abs(sd) / ((0.012 + 0.07 * ky) * ray)) * win * 0.9);
            c = mix(c, vec3(1.0), core);
          } else if (mode < 2.5) {
            // A blink of light, and the world is still there in it: what is dark in the view stays, as flat shapes of
            // indigo; what is half dark, as indigo hatched across; and the edges of things as thin lines. (All light,
            // it was the world gone for an instant, and the cut had nothing to be a cut of.) The blink after the dark
            // keeps less, and has the burst in it, dark on light.
            float after = step(0.6, ky), d0 = after > 0.5 ? 0.23 : 0.31, d1 = after > 0.5 ? 0.36 : 0.47;
            float fha = 0.9 + 1.4 * hash(vec2(fo, 6.0)), fhatch = step(0.5, fract((gl_FragCoord.x * cos(fha) + gl_FragCoord.y * sin(fha)) * (1080.0 / uSize.y) / 6.0));
            float shade = 1.0 - smoothstep(d0, d0 + 0.03, lum), half_ = (1.0 - smoothstep(d1, d1 + 0.03, lum)) * fhatch;
            c = mix(LIGHT, INDIGO, max(shade, half_ * 0.85));
            c = mix(c, mix(INDIGO, VIOLET, 0.35), lines * (after > 0.5 ? 0.35 : 0.6) * (1.0 - shade));
            c = mix(c, INDIGO, max(max(sliver, core), after * burst * 0.9));
          } else if (mode < 3.5) {
            // The dark, and no two beats of it alike. One beat the world is its edges, drawn in gold; the next it is
            // what was bright in it, as shards of gold hatched across, the hatching laid a new way; and so on by turns,
            // the dark itself deeper or paler. And from the middle of the cut a burst of rays, long along the cut and
            // short across it, every ray new each beat.
            float odd = mod(fo, 2.0), edges = smoothstep(0.15, 0.4, abs(l1 - l2) + abs(l3 - l4));
            c = mix(vec3(0.02, 0.014, 0.05), VIOLET * (0.48 + 0.26 * hash(vec2(fo, 4.0))), smoothstep(0.1, 0.8, lum));
            if (odd < 0.5) c = mix(c, GOLD * 0.9, edges * 0.8);
            else {
              float th = 0.36 + 0.2 * hash(vec2(fo, 5.0)), ha = 0.5 + 2.2 * hash(vec2(fo, 6.0));
              float hatch = step(0.4, fract((gl_FragCoord.x * cos(ha) + gl_FragCoord.y * sin(ha)) * (1080.0 / uSize.y) / 5.5));
              // (in long splinters lying the way of the hatching, here and there: the frame stays dark)
              vec2 hu = vUv * asp0, hv = vec2(dot(hu, vec2(cos(ha), sin(ha))), dot(hu, vec2(-sin(ha), cos(ha))));
              float srow = floor(hv.y * 30.0 + fo * 2.7), scol = floor(hv.x * 2.4 + hash(vec2(srow, fo)) * 7.0), sx = fract(hv.x * 2.4 + hash(vec2(srow, fo)) * 7.0);
              // (each splinter thin, and pointed at both ends)
              float strip = step(0.68, hash(vec2(scol, srow) + fo)) * step(abs(fract(hv.y * 30.0 + fo * 2.7) - 0.5) * 2.0, 4.0 * sx * (1.0 - sx));
              c = mix(c, GOLD * 0.88, smoothstep(th, th + 0.03, lum) * hatch * strip * 0.85);
              c = mix(c, GOLD * 0.9, edges * 0.3);
            }
            c += GOLD * exp(-abs(sd) / (0.018 + 0.03 * hash(vec2(fo, 8.0)))) * win * 0.35;
            c = mix(c, LIGHT, max(max(max(sliver, core), cGap), burst));
          } else {
            // (the world-cutting slash's comes back out of its black, whoever fights still white a moment, and not through light)
            c = mix(mix(LIGHT, vec3(0.0), palW), mix(c, GOLD, 0.35 * (1.0 - ky) * (1.0 - palW)), smoothstep(0.0, 1.0, ky));
            if (palW > 0.5) c = mix(c, vec3(1.0), iWho * (1.0 - smoothstep(0.25, 0.6, ky)));
            c = mix(c, LIGHT, cGap);
          }
          if (palW > 0.0) {
            // Black and white, in flat shapes and nothing fine: what is dark in black on white, or what is bright in white
            // on black, by turns. Broad wedges of charcoal come in from the edges of the view toward the middle of the cut,
            // hatched coarsely. And the cut itself is a black blade across the picture, pointed at both ends, with light
            // split about it as through a prism: each colour a little further out than the last, running along it, a film
            // of colours that shifts; and the picture itself is parted by it, so that every shape near the cut has an
            // edge of red on one side and of blue on the other.
            // (Nothing of it is ruled. Three fields of noise, drifting: by them the colours are parted more here and less
            // there, and this way or that; the band of light about the blade swells and thins and wanders off it in
            // tongues; the order of its colours turns about; the wedges are bent and their edges torn.)
            vec2 nq = cP * 5.0; float n1 = fbm2(nq + vec2(fs * 0.21, 0.0)), n2 = fbm2(nq * 1.8 + vec2(11.0, fs * 0.17)), n3 = fbm2(vec2(hh * 9.0 - fs * 0.25, sd * 15.0 + 3.0));
            float da = (n1 - 0.5) * 2.8; vec2 dn = (ln * cos(da) + ld * sin(da)) / asp0; float near = exp(-abs(sd) / 0.42), disp = (0.002 + 0.02 * min(ky, 1.0)) * (0.25 + 0.75 * near) * smoothstep(0.28, 0.72, n2) * 1.5;
            float lc = dot(textureLod(tDrawn, at, 0.0).rgb, vec3(0.3, 0.59, 0.11)) + 0.02;
            vec3 L3 = lum * vec3((dot(textureLod(tDrawn, at + dn * disp, 0.0).rgb, vec3(0.3, 0.59, 0.11)) + 0.02) / lc, 1.0, (dot(textureLod(tDrawn, at - dn * disp, 0.0).rgb, vec3(0.3, 0.59, 0.11)) + 0.02) / lc);
            vec2 gq = cP - cAB * 0.5; float gr = length(gq), ga = atan(gq.y, gq.x) + (fbm2(gq * 3.2 + fo * 2.3) - 0.5) * 0.9;
            float wc = ga / 6.2832 * 15.0 + hash(vec2(fo, 2.0)), wi = floor(wc), wh = hash(vec2(wi, fo * 1.3 + 4.0)), win0 = 0.16 + 0.5 * hash(vec2(wi, 9.0 + fo)) + (n1 - 0.5) * 0.3;
            float wedge = step(0.5, wh) * step(abs(fract(wc) - 0.5) * 2.0, (0.35 + 0.6 * hash(vec2(wi, 6.0 + fo))) * smoothstep(win0, win0 + 0.5, gr) * (0.55 + 0.9 * vn2(vec2(wi * 3.0 + fo, gr * 8.0))));
            // (and the tooth of the paper: a speckle of the other tone, where the charcoal did not take)
            float tooth = step(0.83, vn2(gl_FragCoord.xy * 0.17 * (1080.0 / uSize.y) + fo * 13.0)) * smoothstep(0.45, 0.7, vn2(gl_FragCoord.xy * 0.02 * (1080.0 / uSize.y) + fo * 5.0));
            float ha = 0.7 + 1.6 * hash(vec2(fo, 6.0)), coarse = step(0.32, fract((gl_FragCoord.x * cos(ha) + gl_FragCoord.y * sin(ha)) * (1080.0 / uSize.y) / 17.0));
            vec3 bw = c;
            if (mode < 1.5) {
              // (2026-12-06: its ground is black all through, where two of its beats were white: what was light on them
              // is a dim grey here, so that whoever fights, filled in white below, and the cut's own colours, are
              // the light of the picture)
              bw = smoothstep(vec3(0.34), vec3(0.38), L3) * 0.2;
              bw = mix(bw, vec3(1.0), exp(-abs(sd) / (0.012 + 0.07 * ky)) * win * 0.9);
            } else if (mode < 2.5) {
              float aft = step(0.6, ky), d0 = aft > 0.5 ? 0.22 : 0.3;
              // (what was the blink of white: turned about. What is dark in the view in grey on black, the wedges flat and paler on it, with no hatching and no speckle (2026-12-06), the slivers and the burst in white)
              bw = (1.0 - smoothstep(vec3(d0), vec3(d0 + 0.03), L3)) * 0.5;
              bw = max(bw, vec3(wedge * 0.17));
              bw = mix(bw, vec3(1.0), max(sliver, aft * burst));
            } else if (mode < 3.5) {
              float th = 0.2 + 0.13 * hash(vec2(fo, 5.0));
              // (the dark: the blink turned about. What is dark in the view, in white; all the rest, the sky with it, black)
              bw = (1.0 - smoothstep(vec3(th), vec3(th + 0.04), L3)) * 0.6;
              bw = max(bw, vec3(wedge * 0.12));
              bw = mix(bw, vec3(1.0), max(max(sliver, burst), cGap));
            }
            // (whoever fights, filled in white on it: page inkWho, as in the ink's own frames)
            if (mode < 3.5) bw = mix(bw, vec3(1.0), iWho);
            if (mode < 3.5) {
              float tp = fs * 0.3, hx = hh * 2.0 - 1.0, taper = pow(max(1.0 - hx * hx * 0.97, 0.0), 0.6) * win;
              float wv = (0.05 + 0.085 * min(ky, 1.0)) * taper * (0.4 + 1.35 * n2) + 1e-4, y = (sd + (n3 - 0.5) * 0.06 * taper) / wv, ay = abs(y);
              vec3 split = vec3(exp(-pow((y - 0.3) / 0.17, 2.0)), exp(-pow((ay - 0.47) / 0.16, 2.0)), exp(-pow((y + 0.32) / 0.17, 2.0)));
              vec3 film = 0.5 + 0.5 * cos(6.2832 * (ay * 1.1 + hh * 1.6 + tp + 1.1 * n1 + 0.7 * n3 + vec3(0.0, 0.33, 0.67)));
              split = mix(split, split.brg, smoothstep(0.42, 0.58, n1));
              split = mix(split, film * exp(-pow((ay - 0.55) / 0.36, 2.0)), 0.72) * step(0.002, taper) * (0.55 + 0.9 * n3);
              // (tongues of it, off the blade)
              split += film * smoothstep(0.5, 0.76, n3) * exp(-abs(sd) / (0.09 + 0.13 * min(ky, 1.0))) * taper * 0.85;
              float most = max(max(split.r, split.g), split.b), blade = (1.0 - smoothstep(0.07, 0.12, ay)) * step(0.002, taper);
              // (on white it is laid as colour; on black it is light)
              // (on black it is light, in every beat now; and the blade has a hair of white down its middle: the line itself, in ink turned about)
              bw += split * 1.9;
              c = mix(bw, vec3(0.0), blade);
              c = mix(c, vec3(1.0), (1.0 - smoothstep(0.012, 0.03, ay)) * step(0.002, taper));
            }
            // (and the cut lets the colours go: branches of them out from it to both sides, each its own length and in
            // its own time, parting as they go, across the whole of the view, and fading as the day comes back)
            if (mode < 4.5) {
              float bg = clamp((fs - 5.0) / 7.5, 0.0, 1.0), bsd = abs(sd), bsi = sd < 0.0 ? 0.0 : 3.7;
              // (they fan as they go; and nothing of them is ruled: the way they lie is bent by noise that drifts)
              float bh = (hh - 0.5) / (1.0 + 1.5 * bsd) + 0.5;
              vec2 bwv = vec2(fbm2(vec2(bh * 3.2 + bsi, bsd * 2.6 - fs * 0.05)), fbm2(vec2(bh * 3.2 + 7.0 + bsi, bsd * 2.6 + fs * 0.04))) - 0.5;
              // (how far they have run, here: further in some places than in others, so that they go out in tongues)
              float breach = (0.06 + 1.7 * bg) * (0.35 + 1.1 * fbm2(vec2(bh * 5.0 + bsi * 2.0, 2.0 + fs * 0.03)));
              float bin = (1.0 - smoothstep(breach * 0.45, breach, bsd + bwv.y * 0.22)) * step(-0.15, bh) * step(bh, 1.15);
              // (veins: thin where two of the noise's slopes meet, long the way they run, forking where it folds)
              float bv1 = 1.0 - abs(2.0 * fbm2(vec2(bh * 11.0 + bwv.x * 3.0 + bsi, bsd * 1.7 - fs * 0.07)) - 1.0), bv2 = 1.0 - abs(2.0 * fbm2(vec2(bh * 23.0 - bwv.y * 4.0 + bsi, bsd * 3.1 + 5.0)) - 1.0);
              float bvein = smoothstep(0.62, 0.97, bv1) + 0.55 * smoothstep(0.72, 0.98, bv2) * (1.0 - smoothstep(0.0, 0.6, bsd / max(breach, 1e-3)));
              vec3 bcol = 0.5 + 0.5 * cos(6.2832 * (bsd * 0.9 + bwv.x * 1.8 + bh * 1.4 + fs * 0.05 + vec3(0.0, 0.33, 0.67)));
              c += bcol * bin * (0.16 + 0.95 * min(bvein, 1.0)) * (1.0 - smoothstep(0.55, 1.0, bg)) * 0.95;
            }
          }
        }
        // The mark of a cut, after its instant (the world-cutting slash's): a thin white line, not laid on the picture but
        // on the world: wherever the sheet of the cut goes through something that is there (a wall, a trunk, a roof, a
        // rise of the ground, whoever stood in it), there is the line across it, level, at the height it was cut. As drawn
        // with a brush, thick and thin; a little light about it; a glint goes along it the way the blade went, from his
        // left round to his right; and it goes breaking up. (uCutWorld: a point of the sheet, which is level; uCutMid: the
        // way he faced.)
        if (uCutMark.x > 0.0) {
          float mz = textureLod(tDepth, vUv, 0.0).r, mzz = 0.12 * uCutDraw.w / (uCutDraw.w - mz * (uCutDraw.w - 0.12));
          vec4 mq = uCutInvVP * vec4(vUv * 2.0 - 1.0, mz * 2.0 - 1.0, 1.0); vec3 mp = mq.xyz / mq.w, mv = mp - uCutWorld.xyz, mN = normalize(uCutWorldN.xyz); float mdn = dot(mv, mN);
          // (how far off the sheet, in so many of the picture's own points: so that the line is as thin far off as near)
          float mpt = mzz * 1.2 / uSize.y, mfw = fwidth(mdn), mpx = abs(mdn) / clamp(mfw, mpt * 0.2, mpt * 6.0), mt = uCutStep.x;
          vec3 mM = normalize(uCutMid - mN * dot(uCutMid, mN) + vec3(0.0, 0.0, 1e-5)), mL = cross(mN, mM);
          float mr = length(mv - mN * mdn), mth = atan(dot(mv, mL), dot(mv, mM));
          // (only what the cut reached: before him and to either side, as far as it went; and nothing of the sky)
          float mIn = step(1.5, mr) * (1.0 - smoothstep(uCutMark.w * 0.91, uCutMark.w, mr)) * (1.0 - smoothstep(uCutMark.z - 0.08, uCutMark.z, abs(mth))) * step(mz, 0.99999) * smoothstep(0.3, 0.7, mfw / mpt);
          float mw = 1.5 + 0.9 * vn2(vec2(mp.x + mp.z, mp.z - mp.x) * 0.16 + mt * 0.03);
          float mleft = smoothstep(0.0, 0.3, uCutMark.x - 0.75 * vn2(vec2(mp.x - mp.z, mp.x + mp.z) * 0.7 + 11.0) * (1.0 - smoothstep(0.75, 1.0, uCutMark.x)));
          // (smooth: how much of the line lies on this point of the picture is taken over it and the four about it, so
          // that its edge is soft and it is not broken where what it crosses is rough)
          float mgr = clamp(mfw, mpt * 0.2, mpt * 6.0), mcov = (1.0 - smoothstep(mw * 0.45, mw * 1.5, mpx)) * 2.0;
          for (int mi = 0; mi < 4; mi++) {
            vec2 mo = (mi == 0 ? vec2(1.0, 0.0) : mi == 1 ? vec2(-1.0, 0.0) : mi == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0)) * 1.25 / uSize;
            float mz2 = textureLod(tDepth, vUv + mo, 0.0).r; vec4 mq2 = uCutInvVP * vec4((vUv + mo) * 2.0 - 1.0, mz2 * 2.0 - 1.0, 1.0);
            mcov += 1.0 - smoothstep(mw * 0.45, mw * 1.5, abs(dot(mq2.xyz / mq2.w - uCutWorld.xyz, mN)) / mgr);
          }
          float mline = smoothstep(0.22, 0.75, mcov / 6.0) * mIn * mleft;
          float mglow = exp(-mpx / 4.5) * 0.3 * mIn * mleft * uCutMark.x;
          // (the glint: where his blade is in its sweep, the line is a hard light and a soft one about it)
          float gs = (0.5 - mth / (2.0 * uCutMark.z)) - uCutMark.y, gk = step(-0.2, uCutMark.y) * step(uCutMark.y, 1.2) * mIn;
          float glint = (exp(-gs * gs / 0.0016) * (exp(-mpx / 10.0) * 1.5 + mline * 1.4) + exp(-gs * gs / 0.02) * exp(-mpx / 3.0) * 0.6) * gk;
          c = mix(c, vec3(1.0), clamp(mline, 0.0, 1.0));
          c += vec3(1.0, 0.985, 0.95) * (mglow + glint);
          c += (0.5 + 0.5 * cos(6.2832 * (gs * 5.0 + mpx * 0.05 + vec3(0.0, 0.33, 0.67)))) * exp(-gs * gs / 0.004) * exp(-mpx / 8.0) * 0.2 * gk;
        }
        // The game's circle round the view, from the instant it is let go: written round in two frames, turning a
        // notch each beat; gold, and indigo over the blinks of light.
        if (uCutStep.y > 0.5) {
          vec2 qc = (vUv - 0.5) * asp0 / 0.47; float rn = length(qc);
          if (rn > 0.66 && rn < 1.03) {
            float written = uCutStep.y < 1.5 ? uCutFx.z : 1.0, aa = fract(atan(qc.x, qc.y) / 6.2832);
            float I = sgBand(qc, rn, floor(uCutStep.x) * 0.26, (1.0 / uSize.y) / 0.47, 0.013) * step(aa, written);
            c = mix(c, uCutStep.y > 2.5 ? INDIGO : mix(GOLD, LIGHT, 0.4), min(I, 1.0));
          }
        }
        // the cracks of broken space: iridescent, every colour in turn along them, and a white light in them
        // (glass that has cracked: a line of white light along the crack, a darker one just by it where the pieces meet
        // out of true, and what is seen through it a little bent)
        if (skFoldW > 0.0) { float ridge = skFold * 0.5 + 0.5; c *= mix(1.0, 0.6 + 0.55 * ridge, skFoldW * 0.9); c += vec3(0.95, 0.97, 1.05) * pow(ridge, 6.0) * 0.3 * skFoldW; }
        vec3 crIri = 0.6 + 0.4 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + dot(vUv, vec2(2.6, 1.7)) + uSkyDir.z * 0.15));
        c += mix(vec3(0.5, 0.62, 0.78), crIri, 0.4) * crTint + mix(vec3(1.1, 1.12, 1.18), crIri * 1.3, 0.2) * crSheen * 1.2;
        if (crEdge > 0.0) {
          // (a crack in glass: the split edge catches the light in a fine bright line; either side of it the edge is
          // seen through the glass's thickness, dark and a little green; what is seen past it is bent)
          float ce = min(1.0, crEdge), core = pow(ce, 4.0), halo = clamp(ce * (1.0 - ce) * 4.0, 0.0, 1.0);
          vec3 through = textureLod(tDrawn, clamp(at + vec2(0.006, -0.004) * ce, vec2(0.002), vec2(0.998)), 0.0).rgb;
          c = mix(c, through * vec3(0.42, 0.5, 0.46), halo * 0.55);
          c += vec3(1.7, 1.75, 1.8) * core + vec3(0.6, 0.66, 0.7) * ce * 0.35 + crIri * core * 0.12;
        }
        c += clothGlow;
        // (the world turned to its negative a moment, and back)
        if (uNeg > 0.0) c = mix(c, vec3(1.0) - clamp(c, 0.0, 1.0), uNeg);
        outC = vec4(c, 1.0);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), print);
  quad.frustumCulled = false;
  const stage = new THREE.Scene();
  stage.add(quad);
  const flat = new THREE.Camera(), v = new THREE.Vector3(), fwd = new THREE.Vector3();
  const w2 = new THREE.Vector2(), vs = new THREE.Vector3();
  const onScreen = (camera, p, out) => { vs.copy(p).applyMatrix4(camera.matrixWorldInverse); if (vs.z > -0.3) vs.z = -0.3; vs.applyMatrix4(camera.projectionMatrix); return out.set(vs.x * 0.5 + 0.5, vs.y * 0.5 + 0.5); };
  const domeAt = new THREE.Vector3();
  const pyreRun = { flip: 0, big: 0, seed: 1, size: 0.13, shown: false, last: -9, certain: false, clock: 0, t0: -9, total: 0.5, k: 1, wide: 0.3, pal: null, at: new THREE.Vector3(), dir: new THREE.Vector3(), hasDir: false, under: 0, sus: false, from: 0, to: 1, wave0: -9, sus0: -9, first: 0, drain: 0 };
  let sunDim = 1;
  return {
    depth: scene.depthTexture,
    /** How much fire is in the eye, 0 to 1. */
    set heat(v) { print.uniforms.uHeat.value = v; },
    /** A great spell: how dark and red the day is, the ink of the instant it lands (1, -1 or 0), and how white-blind. */
    set doom(v) { print.uniforms.uDoom.value = v; },
    set doomWarm(v) { print.uniforms.uDoomWarm.value = v; },
    set rewind(v) { print.uniforms.uRewind.value = v; },
    set wave(v) { print.uniforms.uWave.value = v; },
    /** The colour the day goes dark to. */
    doomTint(r, g, b, keep = 0.05) { print.uniforms.uDoomCol.value.set(r, g, b); print.uniforms.uDoomKeep.value = keep; },
    /** A singularity as the eye sees it: at a place in the world, of so great a radius (m), so strongly there (0 none), and how hard the view is drawn to it. */
    hole(camera, place, radius, power, pull, front = 0, back = 0) {
      const u = print.uniforms.uHole.value, b = print.uniforms.uHoleB.value;
      v.copy(place).project(camera);
      if (power <= 0 || v.z > 1 || v.z < -1) { u.w = 0; b.z = 0; return; }
      const k = 1 / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(camera.position.distanceTo(place), 1));
      u.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, radius * 1.6 * k, power); b.set(radius * k, v.z * 0.5 + 0.5, pull, 0);
      // (`back`: only what is so much further off than the place is bent: a thing that stands there itself is left as it is)
      print.uniforms.uHoleC.value.set(camera.near, camera.far, radius, -v.copy(place).applyMatrix4(camera.matrixWorldInverse).z + back);
    },
    set ink(v) { print.uniforms.uInk.value = v; },
    /**
     * A frame of an impact, drawn in ink (the page's own account of it is where it is drawn). `up`: the drawing that is
     * up (1 paper, 2 turned about, 3 grey, 4 the ball, 5 the lit ground, 6 the game coming back, 7 and 8 time's stills;
     * 0: the game's own picture); `next`, `into`: the one coming in over it (0: the game's picture) and how far in it
     * is (0: none is); `u`, `uNext`: how far through its moment each is; `seed`: the number of the one that is up (the
     * next has the one after); `run`: how far the run's figure has grown, 0 to 1; where on the view; the colour; the way it went on the
     * view and how wide; `size`: its figure's, in heights of the view; `fig`, `figNext`: which figure each draws;
     * `col2`: the colour's second (the claws in the lit ground); `back`: how far behind the place whoever struck
     * stands on the view, in the figure's lengths (the lit ground begins there); `line`: for a cut, half its length
     * on the view in the figure's lengths: its figure is then a stroke of a brush along it. All nought: none.
     */
    inkFrame(up, next = 0, into = 0, u = 0, uNext = 0, seed = 0, run = 0, x = 0.5, y = 0.5, col = null, dx = 0, dy = 0, wide = 0.3, size = 0.13, fig = 1, figNext = 1, col2 = null, back = 2.2, line = 0) {
      const U = print.uniforms; U.uInk.value = up; U.uInkC.value.set(next, into, u, run); U.uInkDir.value.set(dx, dy); U.uInkWide.value = wide;
      if (!up && !(into > 0)) return;
      U.uInkB.value.set(seed, uNext); U.uInkAt.value.set(x, y); U.uInkD.value.set(fig, figNext, size, back); U.uInkLine.value = line; if (col) U.uInkCol.value.set(col[0], col[1], col[2]);
      const c2 = col2 ?? col; if (c2) U.uInkCol2.value.set(c2[0], c2[1], c2[2]);
      if (up === 6) this.inkEnd(u, x, y);
    },
    /**
     * The end of an impact's frames, as the game's own picture comes back (« ajoute des mini zoom et tremblement et
     * flou à la fin de l'impact frame aussi », 2026-12-06): the eye thrown in a little at the place and let back, a
     * tremble, and the picture drawn out toward the place, all three going to nothing by the end of the way back.
     * `u`: how far through the way back (below nought: none; said first each frame by `pyre`, which is called before
     * `inkFrame`); the greater of the two's is kept. Bounded in the page: the zoom 4.5 parts in a hundred, the tremble
     * 0.55 of a hundredth of the view.
     */
    inkEnd(u, x = 0.5, y = 0.5) {
      const E = print.uniforms.uInkEnd.value;
      if (u < 0) { E.set(0, 0, 0, 0); return; }
      const left = Math.max(0, 1 - u), k = left * left * Math.min(1, u / 0.12);
      if (k <= E.x) return;
      const t = print.uniforms.uClock.value, a = 0.0055 * Math.pow(left, 1.5) * Math.min(1, u / 0.06);
      E.set(k, a * Math.sin(t * 97), a * Math.cos(t * 131), left * left * Math.min(1, u / 0.12)); print.uniforms.uInkEndAt.value.set(Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y)));
    },
    /**
     * Whoever stands in the fight, for the ink to fill in (inkWho, in the page): up to four of `list` that are alive
     * ({ pos: their feet, height, alive, inkBare: whose figure bears no mark, Mahoraga's }), and `more`, feet of one
     * who is not in it and bears none either (the rival, the dummy). No mark is said by a height below nought. Each is taken to reach half their height and a little
     * out from where they stand.
     */
    inkWho(camera, list, more = null) {
      const U = print.uniforms, W = U.uInkWho.value, Hs = U.uInkWhoH.value; let n = 0;
      for (let i = 0; i < list.length && n < 4; i++) { const e = list[i]; if (!e.alive || !e.pos) continue; const h = e.height ?? 1.9; W[n].set(e.pos.x, e.pos.y, e.pos.z, e.inkBare ? 0.42 * h : 0.5 * h + 0.35); Hs[n] = e.inkBare ? -h : h; n++; }
      if (more && n < 4) { W[n].set(more.x, more.y, more.z, 1.3); Hs[n] = -1.9; n++; }
      for (; n < 4; n++) W[n].w = 0;
      U.uInkInvVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    },
    /** The clock on the wall (s), for what is drawn that moves of itself. */
    set clock(v) { print.uniforms.uClock.value = v % 1000; },

    /**
     * The world-cutting slash, as he makes ready (mahoraga.js `drain`): how far the colours of all that is seen are
     * drawn out of it and into him, nought to 1, and where he is. Below nought: none, at once (his cut has begun, and
     * its own instant has the view). Let go otherwise, it comes back over a fifth of a second and does not jump.
     */
    drain(camera, k, at, dt = 1 / 60) {
      const D = print.uniforms.uDrain.value, R = pyreRun;
      R.drain = k < 0 || !at ? 0 : k >= R.drain ? k : Math.max(k, R.drain - dt * 5);
      if (R.drain <= 0.001) { D.z = 0; return; }
      v.copy(at).project(camera); const back = v.z > 1 || v.z < -1;
      D.set(back ? 0.5 : Math.min(1.3, Math.max(-0.3, v.x * 0.5 + 0.5)), back ? 0.5 : Math.min(1.3, Math.max(-0.3, v.y * 0.5 + 0.5)), R.drain, 0);
    },
    /** For tools: whether an impact frame of either kind is being drawn this frame. */
    get inkUp() { const U = print.uniforms; return U.uInk.value !== 0 || U.uInkC.value.y > 0 || U.uPyre.value.z > 0; },
    /** For tools and films: every instant held is drawn, whatever the chances are. */
    set certain(v) { pyreRun.certain = Boolean(v); },

    /**
     * An instant held by one of the four, in their colours (lize.js, king.js, penitent.js, carmilla.js `frame`): about
     * a place in the world, so much (0: none); a new one is known by its `flip`, and is then played here over half a
     * second, or seven tenths for a great one (`PYRE_LASTS`), on the frame's own time `dt`, whatever the few
     * hundredths they themselves hold it (« rend plus progressif l'impact frame en général, quitte à ce que ce soit
     * plus long, genre 0.5 secondes en tout, 0.7 secondes », 2026-12-06); `pal`: its three colours, dark to light (none given: fire's). What is drawn is the
     * ink's own drawings (inkDraw) in those colours, and which of them is settled here, by how far through its while
     * the instant is: paper and its figure, the same turned about (the other way round every other time, as `flip`
     * says), and the game back under a burst of the colour; a short one (one beat of a charge) has but the one
     * drawing and the way back. Not every one is drawn (« rends les moins fréquentes pour les boss aussi »,
     * 2026-12-06): by chance, a great one more often than a lesser (PYRE_ODDS), and none so soon after the last
     * that was (PYRE_GAP).
     */
    pyre(camera, f, dt = 1 / 60) {
      const U = print.uniforms, u = U.uPyre.value, K = U.uPyreK.value, R = pyreRun;
      R.clock += dt; this.inkEnd(-1); U.uPyreWave.value = 0;
      const keep = f ? f.keep ?? 0 : 0;
      // (a new one: whether it is drawn at all; and if it is, what it is kept, for it is played on after they have let it go)
      if (!f) R.flip = 0;
      else if (f.flip !== R.flip && f.left > 0) {
        R.flip = f.flip; let take = false;
        if (keep > 0) {
          // (a pulse of a thing that has many, as Sister Lize's arrow while she draws it: the ink stays up for the whole
          // of it, and each pulse turns it about, paper and the dark by turns; \xc2\xab j'aimerais que chaque Pulse d'impact
          // frame alterne entre noir et blanc encre, avec la couleur rouge comme onde qui fait changer l'un \xc3\xa0 l'autre,
          // et pendant toute la dur\xc3\xa9e de son attaque \xc2\xbb, 2026-12-06)
          if (!R.sus) { R.sus = true; R.sus0 = R.clock; R.from = 0; R.to = f.flip > 0 ? 1 : 2; R.shown = false; R.seed = Math.abs(f.flip) * 7.13 + 11; R.size = 0.2 * Math.min(1.5, Math.max(0.75, Math.sqrt(10 / Math.max(camera.position.distanceTo(f.at), 1)))); }
          else { R.from = R.to; R.to = 3 - R.to; }
          R.wave0 = R.clock; take = true;
        } else if (R.sus) {
          // (its last: one whole run from where the ink stands, and back to the game)
          R.sus = false; R.shown = true; R.last = R.t0 = R.clock; R.big = 1; R.total = PYRE_LASTS[1]; R.first = R.to === 1 ? 1 : 0; R.under = R.to; take = true;
          R.size = 0.2 * Math.min(1.5, Math.max(0.75, Math.sqrt(10 / Math.max(camera.position.distanceTo(f.at), 1))));
        } else {
          R.big = f.left >= 0.1 ? 1 : 0;
          if (R.certain || (R.clock - R.last > PYRE_GAP && Math.random() < PYRE_ODDS[R.big])) {
            R.shown = true; R.last = R.t0 = R.clock; R.total = PYRE_LASTS[R.big]; R.first = f.flip > 0 ? 0 : 1; R.under = 0; take = true;
            R.seed = Math.abs(f.flip) * 7.13 + (((f.at.x * 3.7 + f.at.z * 1.3) % 1) + 1) % 1 * 40;
            // (its figure: greater for a great one, and for one that lands near the eye)
            R.size = (R.big ? 0.2 : 0.14) * Math.min(1.5, Math.max(0.75, Math.sqrt(10 / Math.max(camera.position.distanceTo(f.at), 1))));
          }
        }
        if (take) { R.k = f.k; R.wide = f.wide ?? 0.3; R.pal = f.pal ?? PYRE_FIRE; R.at.copy(f.at); R.hasDir = Boolean(f.dir); if (f.dir) R.dir.copy(f.dir); }
      }
      // (the thing was let go with no last pulse, cut short or missed: the game comes back all the same)
      if (R.sus && !f) { R.sus = false; R.shown = true; R.big = 0; R.first = R.to - 1; R.total = PYRE_LASTS[0]; R.t0 = R.clock - PYRE_ENDS[0][0] * R.total; R.under = 0; }
      const t = R.sus ? 0 : (R.clock - R.t0) / R.total;
      if (!R.sus && (!R.shown || t >= 1)) { u.z = 0; R.shown = false; return; }
      // (`dir`, a way in the world: its figure is thrown that way on the view)
      U.uPyreWide.value = R.wide;
      { const d2 = U.uPyreDir.value; if (R.hasDir) { const a0 = v.copy(R.at).project(camera), x0 = a0.x, y0 = a0.y; v.copy(R.at).add(R.dir).project(camera); d2.set((v.x - x0) * camera.aspect, v.y - y0); if (d2.lengthSq() > 1e-8) d2.normalize(); else d2.set(0, 0); } else d2.set(0, 0); }
      U.uPyreA.value.fromArray(R.pal[0]); U.uPyreB.value.fromArray(R.pal[1]); U.uPyreC.value.fromArray(R.pal[2]);
      v.copy(R.at).project(camera);
      const back = v.z > 1 || v.z < -1, px = back ? 0.5 : Math.min(1.2, Math.max(-0.2, v.x * 0.5 + 0.5)), py = back ? 0.5 : Math.min(1.2, Math.max(-0.2, v.y * 0.5 + 0.5));
      u.set(px, py, R.k, R.seed);
      if (R.sus) {
        // (held: the wave takes the ink from what it was to what it is now; then that stands, moving, until the next)
        const w = (R.clock - R.wave0) / PYRE_WAVE, uu = Math.min(1, (R.clock - R.wave0) / 0.9);
        if (w < 1) { K.set(R.from, R.to, w, 1); U.uPyreWave.value = 1; } else K.set(R.to, 0, 0, uu);
        U.uPyreS.value.set(R.size, Math.min(1, w) * 0.3);
        // (each pulse's stain spreads fast: whole by the time its wave has passed; the one it takes the place of stays whole under the wave)
        U.uPyreG.value = 1; U.uPyreG2.value = Math.min(1, 0.15 + w);
        return;
      }
      const kinds = PYRE_RUNS[R.big][R.first], ends = PYRE_ENDS[R.big], n = kinds.length, X0 = 0.22 * ends[0];
      let i = 0; while (i < n - 1 && t >= ends[i]) i++;
      const a = i ? ends[i - 1] : 0, b = ends[i], X = 0.34 * (b - a);
      let into = 0;
      // (the first comes in over the game from the place, or over the ink where it stood; each gives way to the next over the last of its beat; the last is the game's own picture by its end)
      if (t < X0) { into = t / X0; K.set(R.under, kinds[0], into, 1); if (R.under) U.uPyreWave.value = 1; }
      else { if (i < n - 1 && t > b - X) into = (t - (b - X)) / X; K.set(kinds[i], i < n - 1 ? kinds[i + 1] : 0, into, (t - a) / (b - a)); }
      U.uPyreS.value.set(R.size, into * 0.2);
      // (how far its figure has grown: its claws come out one by one over the whole of it, not all at once)
      U.uPyreG.value = U.uPyreG2.value = R.under ? 1 : Math.min(1, t / ends[n - 2]);
      if (kinds[i] === 6 && t >= X0 && R.k > 0.5) this.inkEnd((t - a) / (b - a), px, py);
    },
    /** The Cleave (cleave.js → post): its line on the screen, which beat of its instant, the ring as it is let go, the colours parting, and its rings. */
    cleave(o) {
      const u = print.uniforms;
      u.uCutLine.value.set(o.a.x, o.a.y, o.b.x, o.b.y);
      u.uCutFx.value.set(o.mode, o.k, o.written, o.fringe);
      // (the world-cutting slash's way back has the end of an impact's frames too: the eye thrown in, trembling, the picture drawn out)
      if (o.mode === 4 && (o.red ?? 0) > 1.5) this.inkEnd(Math.min(1, Math.max(0, (o.k - 0.3) / 0.7)), (o.a.x + o.b.x) / 2, (o.a.y + o.b.y) / 2);
      if (o.atlas && !u.tRunes.value) u.tRunes.value = o.atlas;
      u.uCutRing.value.set(o.ring, o.ringPower);
      u.uCutDraw.value.set(o.focus, o.pulse, o.up ?? 1, o.camera?.far ?? 6000);
      u.uCutWorld.value.set(o.C.x, o.C.y, o.C.z, o.age);
      // (where the middle of the cut is on the picture: the ball of glass swells from there)
      if (o.age > 0 && o.camera) { domeAt.copy(o.C).project(o.camera); u.uCutDome.value.set(domeAt.x * 0.5 + 0.5, domeAt.y * 0.5 + 0.5); }
      u.uCutWorldN.value.set(o.N.x, o.N.y, o.N.z, o.haze); if (o.M) u.uCutMid.value.copy(o.M);
      u.uCutStep.value.set(o.frame, o.circle, o.D ?? 20, o.split);
      u.uCutPal.value = o.red ?? 0; u.uCutMark.value.set(o.mark ?? 0, o.shine ?? 0, o.half ?? 1.5, o.reach ?? 140);
      if ((o.age > 0 || o.mark > 0) && o.camera) { u.uCutInvVP.value.multiplyMatrices(o.camera.matrixWorld, o.camera.projectionMatrixInverse); u.uCutCam.value.copy(o.camera.position); }
    },
    set white(v) { print.uniforms.uWhite.value = v; },
    /** How far the picture is turned to its negative (0 to 1). */
    set neg(v) { print.uniforms.uNeg.value = v; },
    /** Gather's shock, a ball of dust (o: `on`, where its middle is `C`, how far out its front `R`, how thick `T`, how dense `power`, the ground's height `floor`, how high it stands `tall`). */
    dust(camera, o) {
      const u = print.uniforms;
      if (!o || !o.on) { u.uDust.value.w = 0; return; }
      u.uDust.value.set(o.C.x, o.C.y, o.C.z, o.R); u.uDustB.value.set(o.T, o.power, o.floor, o.tall);
      u.uDustInvVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.uDustCam.value.copy(camera.position); u.uDustNF.value.set(camera.near, camera.far);
    },
    /** How much of the sun's shafts are left (1: all; less while something stands before it). */
    set sunDim(v) { sunDim = v; },
    /** The Shrine, seen from inside it (domain.js): o: how far (`k`), its middle `C`, how wide `R`. Nothing, and it is off. */
    shrine(camera, o) {
      const u = print.uniforms;
      if (!o || !(o.k > 0)) { u.uShrineB.value.x = 0; return; }
      u.uShrine.value.set(o.C.x, o.C.y, o.C.z, o.R); u.uShrineB.value.set(o.k, o.wet ? 1 : 0, o.now ?? 0);
      u.uShrineVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      u.uShrineInvVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.uShrineCam.value.copy(camera.position); u.uShrineNF.value.set(camera.near, camera.far);
    },
    /** Zenith's landing (zenith.js `nova`): which frame of its instant, and where on the picture it struck. */
    nova(o) { const u = print.uniforms.uNova.value; if (!o || !o.on) { u.x = 0; return; } u.set(o.mode, o.k, o.frame, 0); print.uniforms.uNovaAt.value.set(o.at.x, o.at.y, o.r); },
    /** Zenith (zenith.js `sear`): where its sun is and how big, how hard the air wavers with it (`power`), and how far the day has gone white-gold (`noon`). `now`: the world's clock. */
    sear(camera, o, now) {
      const u = print.uniforms.uSear.value, b = print.uniforms.uSearB.value;
      if (!o || !o.on) { u.w = 0; b.y = 0; return; }
      v.copy(o.C).project(camera);
      const front = v.z < 1 && v.z > -1 ? 1 : 0;
      u.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, o.R / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(camera.position.distanceTo(o.C), 1)), o.power);
      b.set(now % 1000, o.noon, front, 0);
    },
    set blaze(v) { print.uniforms.uBlaze.value = v; },
    /**
     * Space grabbed and drawn out (sky.js): about a place in the world, so wide (m), so hard (0: none), drawn along
     * `drag` (on the screen: x right, y up, in heights of the view); `t` its clock.
     */
    sky(camera, place, radius, power, drag, t, tube = 0) {
      const u = print.uniforms.uSky.value, d = camera.position.distanceTo(place);
      if (power <= 0) { u.w = 0; return; }
      // (where it was taken may be behind the eye, or right by it: drawn then from off to that side, no wider than up close)
      onScreen(camera, place, w2);
      u.set(w2.x, w2.y, Math.min(0.9, radius / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(d, 1))), power);
      print.uniforms.uSkyDir.value.set(drag.x, drag.y, t, tube);
    },
    /** Where the strand of grabbed space is drawn to (x, y on the screen, 0 to 1) and how thin it is there (0 to 1). */
    /** How far from the eye (along its look) where it was taken, its tip and its cracks are, that what stands before them may hide them. */
    skyDepth(camera, from, tip, crack) {
      const z = (p) => { vs.copy(p).applyMatrix4(camera.matrixWorldInverse); return Math.max(0.2, -vs.z); };
      print.uniforms.uSkyZ.value.set(z(from), z(tip), z(crack), 0); print.uniforms.uSkyNF.value.set(camera.near, camera.far);
    },
    /** The way the strand went when sent off (eight points, world), laid on the screen. */
    skyPath(camera, pts, radius = 1) { const a = print.uniforms.uSkyPath.value, w = print.uniforms.uSkyPathW.value, k = 2 * Math.tan((camera.fov * Math.PI) / 360); for (let i = 0; i < 64; i++) { onScreen(camera, pts[i], a[i]); const r = typeof radius === 'number' ? radius : radius[i]; w[i] = Math.min(0.5, r / (k * Math.max(1, camera.position.distanceTo(pts[i])))); } },
    /** Uro's domain (cloth.js): its dome, how much of it, and its last fold. */
    cloth(camera, o) {
      const p = print.uniforms;
      if (!o || o.on < 0.002) { p.uClothB.value.x = 0; return; }
      p.uCloth.value.set(o.centre.x, o.centre.y, o.centre.z, o.radius * (0.3 + 0.7 * Math.min(1, o.on * 1.4)));
      p.uClothB.value.set(o.on, o.t, 0, 0);
      p.uClothInvVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); p.uClothCam.value.copy(camera.position);
      if (o.foldAge < 0.6) { v.copy(o.foldAt).project(camera); const f = p.uClothFold.value; if (v.z < 1) f.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, 0.02 + o.foldAge * 0.5, 1 - o.foldAge / 0.6); else f.w = 0; } else p.uClothFold.value.w = 0;
    },
    /** The quake after Thin Ice Breaker: where it was struck, how long ago (s; below 0, none), how hard (0 to 1). */
    quake(camera, place, t, k) {
      const u = print.uniforms.uQuake.value;
      if (t < 0) { u.w = 0; return; }
      onScreen(camera, place, w2); u.set(w2.x, w2.y, t, Math.max(0.35, k));
    },
    /** The held strand's breadth (sky.js across): the way it lies in the world, from `from` to `to`; null: none. */
    skyAcross(camera, from, to, W) {
      const p = print.uniforms;
      if (!W) { p.uSkyWf.value.z = 0; return; }
      const end = (e, o) => { onScreen(camera, e, w2); const x0 = w2.x, y0 = w2.y; v.copy(e).add(W); onScreen(camera, v, w2); const dx = (w2.x - x0) * camera.aspect, dy = w2.y - y0, l = Math.hypot(dx, dy) || 1; p.uSkyWd.value.setComponent(o, dx / l); p.uSkyWd.value.setComponent(o + 1, dy / l); v.copy(e).sub(camera.position).normalize(); return Math.sqrt(Math.max(0, 1 - v.dot(W) ** 2)); };
      const fa = end(from, 0), fb = end(to, 2);
      p.uSkyWf.value.set(fa, fb, 1);
    },
    skyTo(x, y, thin, cracked = 0) { print.uniforms.uSkyB.value.set(x, y, thin, cracked); },
    /** Space broken like glass about a place, so wide (m), so much (0 to 1: none to all). */
    /** ...in a pane of the world (its two ways, across and up, as it faces: U, V; seed, its own cracks), run so far across it (grow, in its widths). */
    skyCrack(camera, place, radius, amount, grow = amount, U = null, V = null, seed = 0) {
      const p = print.uniforms, u = p.uSkyCrack.value;
      if (amount <= 0 || grow <= 0) { u.w = 0; p.uSkyCrO.value.w = 0; return; }
      u.w = amount; p.uSkyCrO.value.set(place.x, place.y, place.z, grow);
      if (U && V) { p.uSkyCrU.value.set(U.x, U.y, U.z, radius); p.uSkyCrV.value.set(V.x, V.y, V.z, seed); }
      else { vs.set(1, 0, 0).applyQuaternion(camera.quaternion); p.uSkyCrU.value.set(vs.x, vs.y, vs.z, radius); vs.set(0, 1, 0).applyQuaternion(camera.quaternion); p.uSkyCrV.value.set(vs.x, vs.y, vs.z, seed); }
      p.uSkyInvVP.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); p.uSkyCam.value.copy(camera.position); camera.getWorldDirection(p.uSkyFwd.value);
    },
    /** The ring a blast sends out, as the eye sees it: round a place in the world, so far out, so strong. */
    shock(camera, place, radius, power) {
      const u = print.uniforms.uShock.value, d = camera.position.distanceTo(place);
      v.copy(place).project(camera);
      if (v.z > 1 || v.z < -1) { u.w = 0; return; }
      u.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, radius / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(d, 1)), power);
    },
    set sharp(v) { print.uniforms.uSharp.value = v; },
    get sharp() { return print.uniforms.uSharp.value; },
    /** How many times each point of the picture is sampled, for smooth edges (it is made again at once). */
    set samples(n) { if (scene.samples !== n) { scene.samples = n; scene.dispose(); } },
    resize() {
      renderer.getDrawingBufferSize(size);
      scene.setSize(size.x, size.y);
      print.uniforms.uSize.value.copy(size);
    },
    /**
     * Has the card build what the world and the hand are drawn with, without the page waiting on it: resolves when
     * all of it is built. It is asked for as it will be drawn, onto the page's own sheet, since a thing drawn there
     * is built differently from the same thing drawn straight to the screen.
     */
    async compile(world, camera, hand) {
      renderer.setRenderTarget(scene);
      const waits = [renderer.compileAsync(world, camera)];
      if (hand) waits.push(renderer.compileAsync(hand.scene, hand.camera));
      renderer.setRenderTarget(null);
      waits.push(renderer.compileAsync(stage, flat));
      await Promise.all(waits);
    },
    /** world, camera: what is seen. hand: { scene, camera }, drawn over it. sun: the way to the sun. */
    render(world, camera, hand, sun) {
      // where the sun is on the page, and how squarely the eye faces it
      camera.getWorldDirection(fwd);
      const facing = fwd.dot(sun);
      v.copy(camera.position).addScaledVector(sun, 1000).project(camera);
      print.uniforms.uSunUv.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, facing > 0 ? Math.min(1, facing * 1.6) * sunDim : 0);
      renderer.setRenderTarget(scene);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(world, camera);
      if (hand) renderer.render(hand.scene, hand.camera);
      renderer.setRenderTarget(null);
      renderer.render(stage, flat);
    },
  };
}
