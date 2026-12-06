// Gashes of blood left in the air where a blow went: her claws' three, side by side along the way her hand took; or
// great broad ones laid along any path at all, coiled through one another, as a whirl she throws.
//
// Each gash is drawn as the hand (or the path) goes: it is only where the hand has been, so it comes into being from
// where the blow began to where it is now, thin and dark at its tail, thick and bright at its head, which is the
// hand's place and is a drop drawn out, not a bead on a thread. Its edge is torn. It is wet: lit as a thing that is
// round across, a sheen on it, threads of brighter blood running in it toward its head. It hangs a moment, sags, and
// goes from its tail: it is eaten through into pieces there, and those pieces are drops that fall. Drops are thrown
// off it as it is drawn, the way the hand went and with its speed, so that a trail of them is left behind it; and
// those that reach the ground lie there a moment as a spatter, and go.
//
// It is the same blood as hers (carmilla.js `streamMat`: her colours, the light through it, threads slipping toward
// the end): not light, not fire, nothing added to what is behind it. What is laid flat across the eye is only its
// breadth (the line it lies along is in the world, and is hidden by what stands before it), as a cut of the Cleave is.
//
//   const gashes = createGashes({ scene, air, ground })   once, when the one who strikes is made (made hidden: warmed)
//   const h = gashes.rake({ claws, spread, wide, hold, go, way, carry, most, hook, shed })   a blow begins: three
//                                      gashes (claws) side by side, `spread` m apart, `way` across (else the way it bends)
//   gashes.feed(h, at, base)           each frame of the blow, after the body is posed: where the hand is (and the body,
//                                      whose step the gashes go with while they are drawn: `carry`)
//   gashes.end(h)                      the blow is done: they hang, then go
//   gashes.TURN                        what a turn all the way round is raked with: rake(gashes.TURN)
//   gashes.lay(points, { wide, draw, hold, go, claws, spread, delay })   a whole path, drawn along in `draw` seconds
//   gashes.whirl(centre, { n, r, axis, wide, draw, stagger, turns, spin, move })   n broad coiled gashes about a centre
//                                      (move: m/s, the whirl travelling as it is drawn)
//   gashes.splash(at, dir, n)          blood off whoever a gash struck, the way it went
//   gashes.frame(dt)                   each frame (the world's time: what stops the world stops them)
//   gashes.clear()                     all gone at once (a reset, a way out)
//   gashes.live                        how many are drawn; gashes.drops: how many drops
import * as THREE from 'three';

// How many blows at once (each up to three gashes), the points kept along a blow, the points each gash is drawn by.
// What a blow is if nothing else is said (m, s): her claws.
// (most: the longest it is drawn back from its head, m; hook: how far its head curls on round, in its own breadths)
// (carry: how much of the way the striker's own body goes while the blow is drawn is taken by what is drawn of it, that
// a blow struck stepping in is seen as the arc of the hand, not as a streak along the step)
// (FAT: the look of the second round, after his pick was set beside the first: each gash two to three times as broad
// and swelling to a lobed head, the fresh red bright along its leading third, a dense plume of drops behind it and a
// spatter under its head. false: the first round's look, every number as it was.)
// (Round 4: the whirl alone made again: rings 4 to 6 m across in planes far apart, interlocking, a knot to see into; each a
// clean sword's arc of three quarters of a turn and more, drawn head first, its newest third brilliant; fine ink behind.
// Round 3: after the critic, a crescent and not a cone, gaps between the three, drops drawn out and thrown back from the
// tail, a whirl of flat ribbons; 2: FAT, broad and bright; 1: as first made. Each round's numbers are kept.)
// Two rounds, one for what her claws draw (a rake: its gashes, the drops off them, the spatter under them, how they are
// let go, `splash`) and one for the whirl (its rings, its ink, its drops). He chose the claws of the third round, set
// beside the second and the fourth: "on prend la deuxieme" (the middle one of the three, 2026-12-05); the whirl was not in
// that picture and keeps the fourth. CLAW_ROUND 4 gives back the claws of bb9c6d1; WHIRL_ROUND 3 the whirl of f03715e.
// (The claws of rounds 1 and 2 drew with a shader of their own: they come back whole with the whirl at 1 or 2 too.)
const CLAW_ROUND = 3, WHIRL_ROUND = 4;
// WHIRL_THROWN  a whirl of the fourth round thrown (given `move`) flies as one knot along its way (true), or is laid as
//               before, its rings begun about her hand and each drawn out along the lane (false: bb9c6d1's).
//   THROWN      each ring's drawing, s; how much of its own drawing it is drawn out behind the knot (0 not at all, 1 as
//               before); how long a ring before the last stands and goes, s; how many fine strokes of ink leave her hand
const WHIRL_THROWN = true, THROWN = { draw: 0.12, drag: 0.2, hold: 0.05, go: 0.3, ink: 3 };
// AIR_LOOK  the blood of her air acts (a stroke that names its `claws`: her ground claws never do; and a whirl), after
//           « rend la ronde et l'attaque aerienne plus clean, plus lisible » (2026-12-06): 'clean', fewer shapes, each
//           one clean and soon gone, never lying over whoever plays' eye; 'sparse', the same thinner by a third and
//           fewer again; 'today', as they were before it (with only their faults mended: the ring seen edge on, the
//           ring by the eye, the light clamped).
//   claws    strokes to a blow (one, where there were three); a blow begun by her other hand in the same frame is not
//            drawn at all, that one line tells it and not a pair
//   wide     its breadth, times; hold, go: the most it hangs and takes to go (s); most: the longest drawn back (m); shed:
//            its drops, times
//   ringN    rings of a thrown whirl at the most; knotN, knotDraw, knotHold, knotGo: a whirl laid where it stands (her
//            landing's ring, the round's knot): how many, its drawing times, its hold and going (s)
//   ringWide its rings' breadth, times; ringMost: how much of each ring is drawn back from its head, of its length
//   nearW, nearR  within these (m) of the eye a ring, and an air act's stroke, thins to nothing: the eye stands four or
//            five metres behind whoever plays, and her round's strokes swung through the near side of them, over them and her
//   ink      the fine strokes of ink a thrown whirl leaves her hand with
const AIR_LOOK = 'clean';
const AIR = AIR_LOOK === 'today' ? null
  : AIR_LOOK === 'sparse' ? { claws: 1, wide: 0.67, hold: 0.04, go: 0.16, most: 1.5, shed: 0.15, ringN: 3, knotN: 1, knotDraw: 0.4, knotHold: 0.02, knotGo: 0.08, ringWide: 0.5, ringMost: 0.45, nearW: [1.7, 3.8], nearR: [2.8, 4.6], ink: 0 }
    : { claws: 1, wide: 1, hold: 0.05, go: 0.2, most: 1.8, shed: 0.35, ringN: 4, knotN: 1, knotDraw: 0.4, knotHold: 0.02, knotGo: 0.1, ringWide: 0.75, ringMost: 0.55, nearW: [1.5, 3.5], nearR: [2.5, 4.2], ink: 0 };
const AIR_GL = AIR ? 1 : 0, gl2 = (v) => `${v[0].toFixed(2)}, ${v[1].toFixed(2)}`, NEAR_W = AIR ? gl2(AIR.nearW) : '1.2, 3.0', NEAR_R = AIR ? gl2(AIR.nearR) : '1.2, 3.0';
// (round four found that a gash whose belly is near neither side fills its whole band as one flat slab, and held the
// choice off nothing; a cure of a fault and not of a look, kept for the claws of the third round as well: false, and
// they are f03715e's to the last pixel even where that slab was)
const BELLY_FLOOR = true;
const FLOOR = CLAW_ROUND >= 4 || BELLY_FLOOR;
const FAT = CLAW_ROUND >= 2, R3 = CLAW_ROUND >= 3, R4 = CLAW_ROUND >= 4;
const WF = WHIRL_ROUND >= 2, W3 = WHIRL_ROUND >= 3, W4 = WHIRL_ROUND >= 4, ANY3 = R3 || W3;
// (points each gash is drawn by: the claws' and the whirl's, each its own round's; the band is made for the more)
const RC = R4 ? 96 : R3 ? 64 : 40, RW = W4 ? 96 : W3 ? 64 : 40;
const RAKES = ANY3 ? 18 : 12, MAXS = ANY3 ? 128 : 64, R = Math.max(RC, RW);
// How many drops at once (in the air and lying on the ground).
const DROPS = FAT || WF ? 1600 : 900;
const clawsOf = (n) => n >= 4 ? { claws: 3, spread: 0.55, wide: 0.44, hold: 0.18, go: 0.5, shed: 2, carry: 0.85, most: 2.2, hook: 0.9 }
  : n >= 3 ? { claws: 3, spread: 0.7, wide: 0.44, hold: 0.18, go: 0.5, shed: 2, carry: 0.85, most: 3.2, hook: 0.9 }
  : n >= 2 ? { claws: 3, spread: 0.46, wide: 0.44, hold: 0.18, go: 0.55, shed: 2.4, carry: 0.85, most: 3.2, hook: 0.8 }
  : { claws: 3, spread: 0.5, wide: 0.2, hold: 0.16, go: 0.55, shed: 1, carry: 0.85, most: 3.2, hook: 1.6 };
// (what a ring of the whirl is not told it takes from its own round: its rings are set off across by `spread`)
const CLAWS = clawsOf(CLAW_ROUND), CLAWS_W = clawsOf(WHIRL_ROUND);
// (the shader's numbers that FAT changes: how the breadth swells to the head, the lobe at the head, where the fresh red
// begins, the red of the body, of the head, and the light of its own)
const LOOK = FAT ? { swell: '1.25', lobe: '0.4', heatFrom: '0.4', body: 'vec3(0.42, 0.006, 0.016)', head: 'vec3(1.15, 0.07, 0.045)', own: 'vec3(0.3, 0.008, 0.012)', tail: '0.18', sheen: '0.45' }
  : { swell: '2.1', lobe: '0.0', heatFrom: '0.62', body: 'vec3(0.3, 0.006, 0.014)', head: 'vec3(1.3, 0.16, 0.05)', own: 'vec3(0.26, 0.006, 0.014)', tail: '0.14', sheen: '0.16' };
// (her claws' turn all the way round: wider apart, and drawn back less far, that a ring of it is not a line)
const TURN = R3 ? { spread: 0.62, wide: 0.26, most: 2.2 } : FAT ? { spread: 0.55, wide: 0.38, most: 2.2 } : { spread: 0.6, wide: 0.2, most: 2.2 };
// (how big the drops are thrown off it, and how many lie under its head at once)
// (the claws' by their round, the whirl's by its own)
const splashOf = (n) => n >= 4 ? { size: 0.02, more: 0.03, big: 0, under: 34 } : n >= 3 ? { size: 0.01, more: 0.02, big: 0, under: 30 } : n >= 2 ? { size: 0.024, more: 0.04, big: 0.16, under: 34 } : { size: 0.018, more: 0.03, big: 0.08, under: 14 };
const SPLASH = splashOf(CLAW_ROUND), SPLASH_W = splashOf(WHIRL_ROUND);
// The longest a blow is fed before it is let go of by itself (s): a blow cut off by something else never hangs.
const LONGEST = 1.5;
// How a drop falls (m/s/s), and how long one lies on the ground (s).
const FALL = -11, LIES = 0.9;

const GLSL_NOISE = 'float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }';

const GASH_VERT = /* glsl */ `
  attribute vec3 aT; attribute vec4 aA; attribute vec4 aB; attribute vec3 aK; attribute vec2 aC;
  varying float vU; varying float vV; varying float vM; varying float vH; varying vec4 vB; varying vec3 vW; varying vec3 vS; varying float vEdge; varying vec2 vC;
  void main() {
    vC = aC;
    float wide = aA.w;
    // (a gash not in use is put where nothing is drawn)
    if (wide <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
    vec3 e = cameraPosition - position, s = cross(normalize(aT + vec3(0.0, 1e-5, 0.0)), e);
    // (where it runs straight at the eye it has no breadth to be seen by: there it is let thin out, not shown as a bar)
    float k = abs(dot(normalize(aT + vec3(0.0, 1e-5, 0.0)), normalize(e)));
    // (round three: let go of sooner as it turns end on, where the band twists from one point to the next and its edge
    // would kink into teeth)
    vEdge = 1.0 - smoothstep(${ANY3 ? '0.38, 0.75' : '0.55, 0.88'}, k);
    // (AIR_LOOK: a ring of a whirl (sweep) and a stroke of an air act (a rake marked by its tone))
    bool sweepS = aC.x > 1.5 && aC.x < 2.5, airS = ${AIR_GL} > 0 && sweepS, airR = ${AIR_GL} > 0 && aC.x < 0.5 && aC.y > 1.5;
    // (and narrower where it is seen end on, as its length is: that its head stays a drop and not a slab. Not for the air
    // acts' blood: a breadth that changes from one point to the next bends the band's middle at every second triangle,
    // and that was the saw of its edge and of its core)
    if (!airS && !airR) wide *= 1.0 - 0.7 * k;
    s = length(s) > 1e-5 ? normalize(s) : vec3(1.0, 0.0, 0.0);
    // (a ring is drawn in a plane: seen edge on, it is a straight line, and a band turned to the eye along it was a bar
    // across the view. How edge on: its plane's normal against the eye)
    float ek = 1.0;
    if (sweepS) { vec3 nn = cross(aT, aK); if (dot(nn, nn) > 1e-14) ek = abs(dot(normalize(nn), normalize(e))); }
    // (AIR_LOOK: the ring's band lies in its own plane, across its curve: its two edges run side by side, so nothing
    // bends between its triangles, and it thins as its plane turns edge on, as a blade of blood seen from its side)
    if (airS && dot(aK, aK) > 1e-14) { s = normalize(aK); vEdge = smoothstep(0.1, 0.4, ek); }
    else if (sweepS) vEdge *= smoothstep(0.05, 0.3, ek);
    // (its belly is on the outside of its curve, whichever side of it the eye is on. Round three: not by turning the band
    // over, which flipped it point by point along a gash nearly flat to the eye and made a saw of its edge, but by which
    // side of the band is called its belly, eased across where that changes)
    ${ANY3 ? `float flip = clamp(-dot(s, aK) / max(length(aK), 1e-5) * 4.0, -1.0, 1.0);${W4 && FLOOR ? ' flip = aC.x > 0.5 ? 1.0 : sign(flip) * max(abs(flip), 0.55);' : W4 ? ' if (aC.x > 0.5) flip = 1.0;' : FLOOR ? ' if (aC.x < 0.5) flip = sign(flip) * max(abs(flip), 0.55);' : ''} if (airR || airS) flip = 1.0;` : 'if (dot(s, aK) > 0.0) s = -s; float flip = 1.0;'}
    // (round four: a ribbon or a sweep has no belly to choose; and a gash's choice never comes near nothing, where the
    // whole of its band was filled as one slab)
    // (the band is half as broad again as the gash: room for its torn edge and its belly)
    vec3 p = position + s * aA.y * wide * 1.7;
    vU = aA.x; vV = aA.y * 1.7 * flip; vM = aA.z; vH = wide; vB = aB; vW = p; vS = s;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }`;

const GASH_FRAG_12 = /* glsl */ `
  uniform vec3 uSun; uniform float uT;
  varying float vU; varying float vV; varying float vM; varying float vH; varying vec4 vB; varying vec3 vW; varying vec3 vS; varying float vEdge;
  ${GLSL_NOISE}
  void main() {
    float u = vU, seed = vB.x, front = vB.y, born = vB.z, wideM = max(vH, 0.02), m = vM, q = m / wideM;
    // How broad it is here, as a share of its own breadth: a hair at its tail, swelling to its head, fuller the nearer;
    // its head drawn round over about its own breadth, as a drop drawn out is (vM: metres from its head; q: in breadths).
    float head = clamp(q / 1.4, 0.0, 1.0);
    float body = (0.05 + 0.95 * pow(u, ${LOOK.swell})) * (1.0 + ${LOOK.lobe} * exp(-pow((u - 0.86) / 0.11, 2.0))) * sqrt(max(0.0, 1.0 - (1.0 - head) * (1.0 - head)));
    // (torn: its edges not the same on its two sides, bitten in and out along it, finer bites over larger ones)
    float n1 = vn(vec2(q * 1.1 + seed * 17.0, 1.7)), n2 = vn(vec2(q * 0.9 + seed * 29.0, 7.3));
    float f1 = vn(vec2(q * 4.2 + seed * 5.0, 3.1)), f2 = vn(vec2(q * 3.7 + seed * 11.0, 9.4));
    float hi = body * (1.0 + 0.5 * (n1 - 0.5) + 0.3 * (f1 - 0.5)), lo = -body * (0.55 + 0.4 * (n2 - 0.5) + 0.3 * (f2 - 0.5));
    if (hi - lo < 1e-3) discard;
    float c0 = 0.5 * (hi + lo), hw = 0.5 * (hi - lo), x = (vV - c0) / hw, ax = abs(x);
    float aa = fwidth(vV) / hw * 1.3 + 0.03;
    float a = 1.0 - smoothstep(1.0 - aa, 1.0, ax);
    // (toward its tail it is no longer whole: drawn out in pieces, which thin into nothing)
    float brk = vn(vec2(q * 1.8 + seed * 3.0, x * 0.7 + seed * 5.0));
    a *= smoothstep(0.0, 0.12, brk - 0.55 * (1.0 - smoothstep(0.08, 0.5, u))) * smoothstep(0.0, 0.2, u);
    // (no longer than so far back from its head (vB.w, m): a long sweep's tail is let go of, not drawn on as a line)
    a *= 1.0 - smoothstep(vB.w * 0.6, vB.w, m);
    // (going: eaten through from its tail into pieces, which are what falls)
    if (front > -0.5) {
      float g = clamp((front - u) * 3.0 + 0.25, 0.0, 1.2);
      float blob = vn(vec2(q * 1.3 + seed * 7.0, x * 1.3 + seed)) * 0.7 + vn(vec2(q * 3.5 + seed * 3.0, x * 3.0)) * 0.3;
      a *= smoothstep(g - 0.06, g + 0.06, blob);
    }
    // (nothing of it laid across the eye itself: what comes within a pace or two of it thins away)
    a *= born * vEdge * smoothstep(0.6, 1.8, length(cameraPosition - vW));
    if (a < 0.01) discard;
    // (lit a little from her sun: it is a thing, not a light; most of its look is its own)
    vec3 e = normalize(cameraPosition - vW), sn = normalize(uSun);
    vec3 n = normalize(vS * x + e * sqrt(max(0.0, 1.0 - ax * ax)));
    float l = dot(n, sn), rim = pow(ax, 2.5);
    // (it runs toward its head: streaks of brighter and darker blood drawn out along it, slipping that way)
    float run = q * ${FAT ? '1.2' : '0.55'} + uT * (2.2 + 1.6 * u);
    float st = vn(vec2(x * 3.2 + seed * 9.0, run)) * 0.65 + vn(vec2(x * 7.0 + 9.0, run * 2.3 + 4.0)) * 0.35;
    float thr = smoothstep(0.5, 0.8, st), clot = smoothstep(0.35, 0.12, st);
    float fresh = 1.0 - smoothstep(0.0, 1.0, max(front, 0.0) * 1.3), heat = smoothstep(${LOOK.heatFrom}, 0.95, u) * fresh;
    // (its belly the bright side of it, the blood thick and fresh there; its inner side a dark hollow)
    float belly = smoothstep(-0.2, 0.75, x);
    vec3 c = mix(vec3(0.04, 0.0, 0.004), ${LOOK.body}, 0.25 + 0.55 * belly + 0.2 * smoothstep(-0.3, 0.6, l));
    c = mix(c, vec3(0.02, 0.0, 0.002), clot * 0.55);
    c = mix(c, vec3(0.8, 0.035, 0.035), clamp(thr * (0.3 + 0.5 * heat) * (0.4 + 0.6 * belly), 0.0, 1.0));
    c = mix(c, ${LOOK.head}, heat * (${FAT ? '0.42 + 0.5 * belly' : '0.6 * belly'}) * (1.0 - rim * 0.7));
    ${FAT ? `// (and, broad as it is now, it is not one flat red: brighter threads down its belly toward its head, its clots
    // darker, its inner side a deep hollow)
    c = mix(c, ${LOOK.head} * 1.15, thr * heat * 0.55);
    c = mix(c, vec3(0.03, 0.0, 0.003), clot * 0.35 * (1.0 - heat * 0.5));
    c *= mix(0.42, 1.0, smoothstep(-0.95, 0.15, x));` : ''}
    // (dark to its tail, as the end of a stroke of it dries; and dark at its torn edges)
    c *= mix(${LOOK.tail}, 1.0, smoothstep(0.0, 0.6, u)) * mix(1.0, 0.5, rim);
    // (wet: a thin sheen along its belly, broken)
    float sheen = smoothstep(0.12, 0.0, abs(x - 0.5 - 0.15 * (n1 - 0.5))) * smoothstep(0.62, 0.85, vn(vec2(q * 2.0 + seed * 13.0, 2.0)));
    c += vec3(0.9, 0.42, 0.38) * sheen * (0.04 + ${LOOK.sheen} * heat);
    // (a little of its own, that it is not lost at night)
    c += ${LOOK.own} * heat * ${FAT ? '(0.5 + 0.5 * belly)' : 'belly'};
    // (where a band's edge crosses a pixel only in part, the picture of many samples asks this at the pixel's middle,
    // off the band, and is told a light past 1 or below nothing: kept as such in the half-float picture, it showed black,
    // a dotted line along the edge in the sky. Every value that was right is left as it was)
    a = clamp(a, 0.0, 1.0); c = max(c, vec3(0.0));
    gl_FragColor = vec4(c * a, a);
  }`;

// (the third round's gash: a crescent and not a cone. Its leading quarter a bright wet rim, its inner half over the head
// a dark hollow eaten through, its tail drawn out in threads, three tones: the fresh head, the crimson body, the black
// tail. Or, for a whirl, a flat ribbon: a thin bright core, crimson flanks falling to black and torn out to nothing.)
const GASH_FRAG_3 = /* glsl */ `
  uniform vec3 uSun; uniform float uT;
  varying float vU; varying float vV; varying float vM; varying float vH; varying vec4 vB; varying vec3 vW; varying vec3 vS; varying float vEdge; varying vec2 vC;
  ${GLSL_NOISE}
  // (two scales and a third, turned off one another: no period shows along an edge)
  float fb(vec2 p) { return vn(p) * 0.55 + vn(p * 2.13 + vec2(5.2, 1.3)) * 0.3 + vn(p * 4.71 + vec2(1.7, 9.2)) * 0.15; }
  void main() {
    float u = vU, seed = vB.x, front = vB.y, born = vB.z, wideM = max(vH, 0.02), m = vM, q = m / wideM, ribbon = step(0.5, vC.x), sweep = step(1.5, vC.x), ink = step(2.5, vC.x), tone = vC.y;
    vec2 E = vec2(q * 0.9 + seed * 17.0, q * 0.31 + seed * 3.0);
    float head = clamp(q / 1.2, 0.0, 1.0), rnd0 = sqrt(max(0.0, 1.0 - (1.0 - head) * (1.0 - head)));
    float body = ribbon > 0.5 ? (0.12 + 0.88 * pow(u, 0.6)) * rnd0 : (0.05 + 0.95 * pow(u, 1.25)) * (1.0 + 0.4 * exp(-pow((u - 0.86) / 0.11, 2.0))) * rnd0;
    // (round four's sweep: a sword's arc, broad in its middle and drawn to a point at both ends, thinner in its old half;
    // and the fine ink of the way the blow came)
    if (sweep > 0.5) body = ink > 0.5 ? pow(sin(3.14159 * u), 0.7) : pow(sin(3.14159 * u), 0.6) * mix(0.45, 1.0, smoothstep(0.15, 0.6, u));
    float n1 = fb(E), n2 = fb(E.yx * 1.3 + 11.0), tearE = sweep > 0.5 ? (${AIR_GL} > 0 && ink < 0.5 ? 0.22 : 0.06) : ribbon > 0.5 ? 0.45 : ${R4 ? '0.18' : '0.45'};
    ${R4 ? `// (round four: as it is let go, thinned to nothing from both its edges over a quarter of a second, before it is eaten)
    if (ribbon < 0.5 && front > -0.5) body *= 1.0 - smoothstep(-0.15, 0.5, front);` : ''}
    float hi = body * (1.0 + tearE * (n1 - 0.5)), lo = -body * (sweep > 0.5 ? 1.0 + tearE * (n2 - 0.5) : ribbon > 0.5 ? 1.0 + 0.45 * (n2 - 0.5) : ${R4 ? '0.7 + 0.14' : '0.5 + 0.35'} * (n2 - 0.5));
    if (hi - lo < 1e-3) discard;
    float c0 = 0.5 * (hi + lo), hw = 0.5 * (hi - lo), x = (vV - c0) / hw, ax = abs(x);
    float aa = fwidth(vV) / hw * 1.3 + 0.03;
    float a = 1.0 - smoothstep(1.0 - aa, 1.0, ax);
    // (soft over its outer seventh: no stair shows in its edge where it turns; the fourth round's, for the claws or the
    // whirl, whichever is of it)
    ${R4 && W4 ? 'a *= 1.0 - smoothstep(0.85, 1.0, ax);' : W4 ? 'if (ribbon > 0.5) a *= 1.0 - smoothstep(0.85, 1.0, ax);' : R4 ? 'if (ribbon < 0.5) a *= 1.0 - smoothstep(0.85, 1.0, ax);' : ''}
    if (ribbon < 0.5) {
      // (its tail no wedge: three to five threads drawn out along it)
      float tailK = 1.0 - smoothstep(0.3, 0.6, u);
      float fil = vn(vec2(x * 2.4 + seed * 7.0, q * 0.22 + seed));
      a *= mix(1.0, smoothstep(0.44, 0.6, fil), tailK);
      // (the inside of its curl over its head half eaten through: a hollow, the bright rim round it)
      float hk = smoothstep(0.42, 0.68, u), inner = smoothstep(0.3, -0.05, x) * smoothstep(-0.98, -0.7, x);
      a *= 1.0 - hk * inner * smoothstep(0.44, 0.62, fb(vec2(x * 1.8 + seed * 4.0, q * 0.55 + seed)) + 0.05)${R4 ? ' * smoothstep(0.3, 0.45, vC.y)' : ''};
    } else if (sweep > 0.5) {
      // (clean over its length: torn only in the last tenth of its tail)
      if (ink < 0.5) a *= mix(smoothstep(0.35, 0.55, fb(vec2(x * 1.7 + seed * 5.0, q * 0.8 + seed)) + u * 2.5), 1.0, smoothstep(0.08, 0.14, u));
      // (its flanks thinning out to its edge, not cut like a band)
      ${AIR ? `// (AIR_LOOK: a clean edge, and its oldest part gone into nothing, not a black arc left in the sky)
      if (ink < 0.5) a *= smoothstep(0.05, 0.42, u); else a *= mix(1.0, 1.0 - smoothstep(0.62, 1.0, ax), 0.75);` : 'a *= mix(1.0, 1.0 - smoothstep(0.62, 1.0, ax), 0.75);'}
    } else {
      // (its flanks torn out to nothing)
      a *= 1.0 - smoothstep(0.5, 0.95, ax + (fb(vec2(x * 1.7 + seed * 5.0, q * 0.8 + seed)) - 0.5) * 0.7);
    }
    a *= smoothstep(0.0, 0.15, u) * (1.0 - smoothstep(vB.w * 0.6, vB.w, m));
    // (going: eaten by a threshold of noise that has no grain, its front soft)
    if (front > -0.5) {
      float g = clamp((front - u) * 2.0 + 0.3, 0.0, 1.3);
      a *= smoothstep(g - 0.12, g + 0.12, fb(vec2(q * 1.6 + seed * 7.0, x * 1.6 + seed * 2.0)));
    }
    float dEye = length(cameraPosition - vW);
    a *= born * vEdge * smoothstep(0.6, 1.8, dEye);
    // (a ring, and the air acts' strokes, thin to nothing within a few paces of the eye: a ring coiled about whoever plays
    // was a great dark arc across the view)
    if (sweep > 0.5 && ink < 0.5) a *= smoothstep(${NEAR_W}, dEye);
    if (${AIR_GL} > 0 && ribbon < 0.5 && tone > 1.5) a *= smoothstep(${NEAR_R}, dEye);
    if (a < 0.01) discard;
    float fresh = 1.0 - smoothstep(0.0, 1.0, max(front, 0.0) * 1.3);
    float run = q * 1.1 + uT * (2.2 + 1.6 * u);
    float st = vn(vec2(x * 3.2 + seed * 9.0, run)) * 0.65 + vn(vec2(x * 7.0 + 9.0, run * 2.3 + 4.0)) * 0.35;
    vec3 c;
    if (ribbon < 0.5) {
      vec3 black = vec3(0.022, 0.0, 0.003), crimson = vec3(0.3, 0.004, 0.012), freshC = vec3(1.15, 0.07, 0.045);
      c = mix(black, crimson, smoothstep(0.08, 0.5, u));
      c *= 0.8 + 0.4 * smoothstep(0.4, 0.8, st);
      // (its leading quarter: the fresh blood, bright and wet)
      float rimL = smoothstep(${R4 ? '0.12, 0.35' : '0.32, 0.6'}, x) * smoothstep(0.3, 0.75, u) * fresh;
      c = mix(c, freshC, rimL * (0.78 + 0.22 * smoothstep(0.5, 0.8, st)));
      // (its hollow dark where it is not eaten through; its torn edge a little darker)
      ${R4 ? `// (its hollow dark wet blood, half the fresh red, not black)
      c = mix(c, freshC * 0.34, smoothstep(0.1, -0.25, x) * smoothstep(0.42, 0.68, u) * fresh);
      c *= mix(1.0, 0.6, smoothstep(-0.55, -0.85, x) * smoothstep(0.42, 0.68, u));` : 'c *= mix(1.0, 0.2, smoothstep(0.2, -0.2, x) * smoothstep(0.42, 0.68, u));'}
      c *= mix(1.0, 0.6, smoothstep(0.86, 1.0, ax));
      float sheen = smoothstep(0.1, 0.0, abs(x - 0.72 - 0.12 * (n1 - 0.5))) * smoothstep(0.55, 0.8, vn(vec2(q * 2.0 + seed * 13.0, 2.0)));
      c += vec3(0.9, 0.42, 0.38) * sheen * 0.4 * rimL + vec3(0.25, 0.006, 0.01) * rimL;
    } else if (sweep > 0.5) {
      if (ink > 0.5) {
        // (the ink: near black, a breath of crimson in its middle)
        c = mix(vec3(0.05, 0.0, 0.005), vec3(0.012, 0.0, 0.002), smoothstep(0.0, 0.8, ax));
      } else if (${AIR_GL} > 0) {
        // (AIR_LOOK: the three tones of her claws, and no core: dark where it is oldest (and that gone into nothing),
        // crimson, and its leading edge on its newest half the fresh red, wet; each older ring a little darker)
        vec3 black = vec3(0.022, 0.0, 0.003), crimson = vec3(0.3, 0.004, 0.012), freshC = vec3(1.15, 0.07, 0.045);
        c = mix(black, crimson, smoothstep(0.0, 0.3, u));
        c *= 0.9 + 0.2 * smoothstep(0.4, 0.8, st);
        float rimL = smoothstep(0.2, 0.7, x) * smoothstep(0.45, 0.85, u) * fresh;
        c = mix(c, freshC, rimL * (0.78 + 0.22 * smoothstep(0.5, 0.8, st)));
        c *= mix(1.0, 0.6, smoothstep(0.86, 1.0, ax)) * mix(1.0, tone, 0.5);
        c += vec3(0.25, 0.006, 0.01) * rimL;
      } else {
        // (black and thin where it is oldest, crimson after, the newest third deep fresh red, and down the middle of
        // that third a core as bright as the brightest of her fresh blood, a quarter of its breadth at the head and
        // narrowing to nothing by half way; each older ring a little darker, never its core)
        float cw = 0.25 * smoothstep(0.5, 0.8, u) * fresh;
        float core = cw > 0.002 ? 1.0 - smoothstep(cw * 0.7, cw, abs(x - 0.08 * (n1 - 0.5))) : 0.0;
        c = mix(vec3(0.015, 0.0, 0.002), vec3(0.3, 0.004, 0.012), smoothstep(0.4, 0.68, u));
        c *= mix(1.0, 0.45, smoothstep(0.5, 1.0, ax)) * (0.85 + 0.3 * smoothstep(0.45, 0.8, st));
        c = mix(c, vec3(0.95, 0.045, 0.035), smoothstep(0.6, 0.85, u) * fresh * (1.0 - 0.45 * ax));
        c *= mix(1.0, tone, 0.8);
        c = mix(c, vec3(1.3, 0.13, 0.07), core);
        c += vec3(0.35, 0.012, 0.015) * core;
      }
    } else {
      // (a thin bright core, a tenth of its breadth, the newest of it; crimson about it falling to black at its flanks)
      float core = 1.0 - smoothstep(0.07, 0.15, abs(x - 0.12 * (n1 - 0.5)));
      c = mix(vec3(0.34, 0.005, 0.014), vec3(0.05, 0.0, 0.004), smoothstep(0.25, 1.0, ax));
      c *= 0.75 + 0.5 * smoothstep(0.45, 0.8, st);
      float newK = smoothstep(0.3, 0.85, u) * fresh;
      c = mix(c, vec3(1.2, 0.28, 0.2), core * newK);
      c *= mix(0.22, 1.0, smoothstep(0.0, 0.5, u)) * tone;
      c += vec3(0.2, 0.005, 0.01) * core * newK * tone;
    }
    // (where a band's edge crosses a pixel only in part, the picture of many samples asks this at the pixel's middle,
    // off the band, and is told a light past 1 or below nothing: kept as such in the half-float picture, it showed black,
    // a dotted line along the edge in the sky. Every value that was right is left as it was)
    a = clamp(a, 0.0, 1.0); c = max(c, vec3(0.0));
    gl_FragColor = vec4(c * a, a);
  }`;
const GASH_FRAG = ANY3 ? GASH_FRAG_3 : GASH_FRAG_12;

// (a drop is drawn as the round of what threw it was: the claws' or the whirl's, which it carries with it (iC.w); where
// the two are of one round, one look and no choosing)
const LO = Math.min(CLAW_ROUND, WHIRL_ROUND), HI = Math.max(CLAW_ROUND, WHIRL_ROUND);
const byRound = (f, v) => f(LO) === f(HI) ? f(LO) : `(${v} > ${(HI - 0.5).toFixed(1)} ? ${f(HI)} : ${f(LO)})`;
const fleckOf = (n) => n >= 4 ? '1.01' : n >= 3 ? '0.75' : n >= 2 ? '0.5' : '0.72';
const DROP_VERT = /* glsl */ `
  attribute vec4 iA; attribute vec4 iB; attribute vec4 iC;
  varying vec2 vC; varying vec4 vI; varying float vSp; varying float vNear; varying float vRd;
  void main() {
    vec2 c = position.xy; float size = iA.w, state = iC.y, seed = iC.x, rd = iC.w; vNear = 1.0; vRd = rd;
    float FLECK = ${byRound(fleckOf, 'rd')};
    vC = c; vI = vec4(iB.w, seed, state, iC.z);
    if (state > 0.5) {
      // (lying on the ground: flat on it, turned anyhow)
      float a = seed * 37.0; vec3 ax = vec3(cos(a), 0.0, sin(a)), az = vec3(-sin(a), 0.0, cos(a));
      vSp = 0.0;
      gl_Position = projectionMatrix * viewMatrix * vec4(iA.xyz + (ax * c.x + az * c.y) * size + vec3(0.0, 0.025, 0.0), 1.0);
      return;
    }
    vec4 mv = viewMatrix * vec4(iA.xyz, 1.0);
    vec2 dir = (viewMatrix * vec4(iB.xyz, 0.0)).xy; float sp = length(dir); dir = sp > 1e-4 ? dir / sp : vec2(0.0, -1.0);
    // (drawn out along the way it goes, the more the faster; a fleck is not)
    // (round three: drawn out three to six times its breadth along its flight, a streak of blood and not a bead)
    float fleck = step(FLECK, seed), stretch = mix(${byRound((n) => n >= 4 ? '1.5 + min(sp * 0.1, 1.0)' : n >= 3 ? '3.0 + min(sp * 0.25, 3.0)' : '1.0 + min(sp * 0.04, 1.6)', 'rd')}, 1.0, fleck), thin = ${byRound((n) => n >= 4 ? '0.8' : n >= 3 ? '0.55' : '1.0', 'rd')};
    // (round four: never bigger on the screen than a small blot, and gone within two and a half metres of the eye)
    ${HI >= 4 ? `${LO >= 4 ? '' : 'if (rd > 3.5) '}{ float dist = -mv.z; size = min(size, dist * 0.01); vNear = smoothstep(0.9, 2.5, dist); }` : ''}
    if (fleck > 0.5) { float r = seed * 61.0 + iB.w * 6.0; dir = vec2(cos(r), sin(r)); }
    vSp = stretch;
    mv.xy += (dir * c.y * stretch + vec2(-dir.y, dir.x) * c.x * mix(thin, 1.0, fleck)) * size;
    gl_Position = projectionMatrix * mv;
  }`;

const DROP_FRAG = /* glsl */ `
  varying vec2 vC; varying vec4 vI; varying float vSp; varying float vNear; varying float vRd;
  ${GLSL_NOISE}
  void main() {
    float life = vI.x, seed = vI.y, state = vI.z, tone = vI.w, x = vC.x, y = vC.y, d, rd = vRd;
    float FLECK = ${byRound(fleckOf, 'rd')};
    vec3 c;
    if (state > 0.5) {
      // (a spatter: a blot with fingers out of it, which shrinks into itself as it goes)
      float an = atan(y, x), r = length(vC);
      float edge = 0.42 + 0.18 * vn(vec2(an * 2.2 + seed * 40.0, seed * 9.0)) + 0.22 * pow(vn(vec2(an * 5.0 + seed * 13.0, 3.0)), 3.0) * 2.0;
      d = r - edge * (1.0 - 0.75 * smoothstep(0.45, 1.0, life));
      float sheen = smoothstep(0.1, 0.0, abs(r - edge * 0.55)) * 0.25;
      c = mix(vec3(0.05, 0.0, 0.004), vec3(0.16, 0.003, 0.008), tone) + vec3(0.5, 0.25, 0.22) * sheen * (1.0 - life);
    } else if (seed > FLECK) {
      // (a fleck: torn small)
      float an = atan(y, x), r = length(vC);
      d = r - (0.42 + 0.3 * vn(vec2(an * 1.6 + seed * 50.0, 1.0)));
      c = mix(vec3(0.09, 0.0, 0.005), vec3(0.42, 0.01, 0.02), tone);
    } else {
      // (a drop: round where it leads, drawn out to a point behind)
      float dh = length(vec2(x, (y - 0.38) * 1.3)) - 0.58;
      float dt2 = y < 0.38 ? abs(x) - 0.58 * clamp((y + 1.0) / 1.38, 0.0, 1.0) : 9.0;
      d = min(dh, dt2);
      // (round: dark at its rim, the light through its middle, a glint where it is wet)
      float rr = clamp(-d / 0.58, 0.0, 1.0), hl = smoothstep(0.16, 0.0, length(vec2(x + 0.18, y - 0.55)));
      c = ${byRound((n) => n >= 3 ? 'mix(vec3(0.1, 0.0, 0.006), vec3(0.42, 0.008, 0.016), tone) * (0.75 + 0.25 * rr) + 0.0 * hl' : 'mix(vec3(0.03, 0.0, 0.003), mix(vec3(0.3, 0.006, 0.014), vec3(0.62, 0.03, 0.03), tone), smoothstep(0.0, 0.7, rr)) + vec3(0.8, 0.45, 0.4) * hl * 0.45', 'rd')};
    }
    // (and it goes into nothing as its time ends, not all at once)
    float aa = fwidth(d) * 1.2 + 0.01;
    float a = (1.0 - smoothstep(-aa, aa, d + (state > 0.5 ? 0.0 : 0.6 * pow(life, 6.0)))) * vNear;
    if (a < 0.01) discard;
    // (where a band's edge crosses a pixel only in part, the picture of many samples asks this at the pixel's middle,
    // off the band, and is told a light past 1 or below nothing: kept as such in the half-float picture, it showed black,
    // a dotted line along the edge in the sky. Every value that was right is left as it was)
    a = clamp(a, 0.0, 1.0); c = max(c, vec3(0.0));
    gl_FragColor = vec4(c * a, a);
  }`;

// (scratch, this module's own)
const UP = new THREE.Vector3(0, 1, 0), XX = new THREE.Vector3(1, 0, 0);
const tW = new THREE.Vector3(), tA = new THREE.Vector3(), tB = new THREE.Vector3(), tC = new THREE.Vector3(), tD = new THREE.Vector3(), tT = new THREE.Vector3(), tN = new THREE.Vector3(), tO = new THREE.Vector3(), tQ = new THREE.Vector3();
const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createGashes({ scene, air, ground = null }) {
  const groundAt = ground ?? (() => -1e4);
  const clock = { value: 0 };

  // ---- the gashes: all of them in one band of points, drawn at once ----
  const SLOTS = RAKES * 3, VPS = R * 2, NV = SLOTS * VPS;
  const pos = new Float32Array(NV * 3), tan = new Float32Array(NV * 3), kur = new Float32Array(NV * 3), sty = new Float32Array(NV * 2), aAa = new Float32Array(NV * 4), aBa = new Float32Array(NV * 4);
  const g = new THREE.BufferGeometry();
  const P = new THREE.BufferAttribute(pos, 3), T = new THREE.BufferAttribute(tan, 3), K = new THREE.BufferAttribute(kur, 3), C2 = new THREE.BufferAttribute(sty, 2), A = new THREE.BufferAttribute(aAa, 4), B = new THREE.BufferAttribute(aBa, 4);
  const SENT = [P, T, K, C2, A, B];
  for (const at of SENT) at.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', P); g.setAttribute('aT', T); g.setAttribute('aK', K); g.setAttribute('aC', C2); g.setAttribute('aA', A); g.setAttribute('aB', B);
  const idx = new Uint16Array(SLOTS * (R - 1) * 6);
  for (let s = 0, o = 0; s < SLOTS; s++) for (let j = 0; j < R - 1; j++) { const a = s * VPS + j * 2; idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], o); o += 6; }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uSun: air?.uniforms?.uSun ?? { value: new THREE.Vector3(0.4, 0.8, 0.3) }, uT: clock },
    vertexShader: GASH_VERT, fragmentShader: GASH_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    // (it covers what is behind it: it is blood, not light; nothing is added)
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.visible = false;
  scene.add(mesh);

  // ---- the drops: one mark each, facing the eye in the air, flat on the ground when they lie there ----
  const dlk = new Float32Array(DROPS), dp = new Float32Array(DROPS * 3), dv = new Float32Array(DROPS * 3), dl = new Float32Array(DROPS), dm = new Float32Array(DROPS), ds = new Float32Array(DROPS), dg = new Float32Array(DROPS), dk = new Float32Array(DROPS), dsd = new Float32Array(DROPS), dtn = new Float32Array(DROPS), ddr = new Float32Array(DROPS), dfl = new Float32Array(DROPS);
  // (dRound: the round of what throws the drops now, the claws' or the whirl's; each drop keeps it)
  let nd = 0, sentD = 0, dRound = CLAW_ROUND;
  const dgeo = new THREE.InstancedBufferGeometry();
  dgeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  dgeo.setIndex([0, 1, 2, 0, 2, 3]);
  const iA = new THREE.InstancedBufferAttribute(new Float32Array(DROPS * 4), 4), iB = new THREE.InstancedBufferAttribute(new Float32Array(DROPS * 4), 4), iC = new THREE.InstancedBufferAttribute(new Float32Array(DROPS * 4), 4);
  const DSENT = [iA, iB, iC];
  for (const at of DSENT) at.setUsage(THREE.DynamicDrawUsage);
  dgeo.setAttribute('iA', iA); dgeo.setAttribute('iB', iB); dgeo.setAttribute('iC', iC);
  dgeo.instanceCount = 0;
  const dmat = new THREE.ShaderMaterial({
    vertexShader: DROP_VERT, fragmentShader: DROP_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const dmesh = new THREE.Mesh(dgeo, dmat);
  dmesh.frustumCulled = false; dmesh.renderOrder = 7; dmesh.visible = false;
  scene.add(dmesh);

  /** One drop: where, how fast, how big (m), for how long (s); `lies`: may it lie on the ground when it comes down. */
  function drop(x, y, z, vx, vy, vz, size, life, drag = 0.9, lies = true) {
    if (nd >= DROPS) return;
    const i = nd++, a = i * 3;
    dp[a] = x; dp[a + 1] = y; dp[a + 2] = z; dv[a] = vx; dv[a + 1] = vy; dv[a + 2] = vz;
    dl[i] = 0; dm[i] = life; ds[i] = size; dk[i] = 0; dsd[i] = Math.random(); dtn[i] = Math.random(); ddr[i] = drag; dfl[i] = lies ? 1 : 0; dlk[i] = dRound;
    dg[i] = groundAt(x, z);
  }
  function dropsFrame(dt) {
    const IA = iA.array, IB = iB.array, IC = iC.array;
    for (let i = 0; i < nd;) {
      dl[i] += dt;
      const a = i * 3;
      if (dl[i] >= dm[i]) {
        const j = --nd;
        if (i !== j) { dp.copyWithin(a, j * 3, j * 3 + 3); dv.copyWithin(a, j * 3, j * 3 + 3); dl[i] = dl[j]; dm[i] = dm[j]; ds[i] = ds[j]; dg[i] = dg[j]; dk[i] = dk[j]; dsd[i] = dsd[j]; dtn[i] = dtn[j]; ddr[i] = ddr[j]; dfl[i] = dfl[j]; dlk[i] = dlk[j]; }
        continue;
      }
      if (dk[i] < 0.5) {
        const k = Math.exp(-ddr[i] * dt);
        dv[a] *= k; dv[a + 1] = dv[a + 1] * k + FALL * dt; dv[a + 2] *= k;
        dp[a] += dv[a] * dt; dp[a + 1] += dv[a + 1] * dt; dp[a + 2] += dv[a + 2] * dt;
        // (come down: it lies there as a spatter, or, if it may not, is gone in a moment)
        if (dp[a + 1] < dg[i] + 0.4) dg[i] = groundAt(dp[a], dp[a + 2]);
        if (dp[a + 1] <= dg[i]) {
          if (dfl[i] > 0.5 && dg[i] > -1e3) { dk[i] = 1; dp[a + 1] = dg[i]; dl[i] = 0; dm[i] = LIES * (0.7 + 0.6 * Math.random()); ds[i] *= (1.7 + Math.random()) * (dlk[i] >= 3 ? 1.2 : dlk[i] >= 2 ? 1.4 : 1); }
          else dl[i] = dm[i];
        }
      }
      const t = dl[i] / dm[i], o = i * 4;
      // (a drop in the air smaller as it goes: the plume thins away from the gash)
      IA[o] = dp[a]; IA[o + 1] = dp[a + 1]; IA[o + 2] = dp[a + 2]; IA[o + 3] = dk[i] > 0.5 || dlk[i] < 2 ? ds[i] : ds[i] * (1 - 0.55 * t);
      IB[o] = dv[a]; IB[o + 1] = dv[a + 1]; IB[o + 2] = dv[a + 2]; IB[o + 3] = t;
      IC[o] = dsd[i]; IC[o + 1] = dk[i]; IC[o + 2] = dtn[i]; IC[o + 3] = dlk[i];
      i++;
    }
    dgeo.instanceCount = nd;
    if (nd > 0 || sentD > 0) for (let q = 0; q < DSENT.length; q++) { const at = DSENT[q]; at.clearUpdateRanges(); at.addUpdateRange(0, Math.max(1, nd) * 4); at.needsUpdate = true; }
    sentD = nd;
    dmesh.visible = nd > 0;
  }

  // ---- a blow: the points its hand went through, and how it is drawn ----
  const rakes = Array.from({ length: RAKES }, () => ({
    on: false, fed: false, t: 0, endT: -1, hold: 0, go: 0, wide: 0, spread: 0, claws: 3, shed: 1, seed: 0, n: 0, born: 0,
    s: new Float32Array(MAXS * 3), len: new Float32Array(MAXS), way: new THREE.Vector3(), wayOwn: false, axis: new THREE.Vector3(), bend: new THREE.Vector3(),
    vel: new THREE.Vector3(), last: new THREE.Vector3(), hasLast: false, base: new THREE.Vector3(), hasBase: false, carry: 0, splat: false, nPath: 0, dtLast: 0,
    path: new Float32Array(MAXS * 3), pathN: 0, draw: 0, delay: 0,
    claw: [0, 1, 2].map(() => ({ off: 0, wide: 1, from: 0, lead: 0, seed: 0 })),
  }));
  let used = 0, lastSlots = 0;

  function take(o) {
    let r = rakes.find((x) => !x.on);
    // (all in use: the oldest is given up, one already let go of before one still being drawn)
    if (!r) { r = null; for (const x of rakes) if (!r || (r.fed && !x.fed) || (r.fed === x.fed && x.t > r.t)) r = x; }
    r.on = true; r.fed = true; r.t = 0; r.endT = -1; r.n = 0; r.hasLast = false; r.pathN = 0; r.nPath = 0; r.draw = 0; r.delay = 0; r.born = 0; r.dtLast = 0; r.splat = false; r.hasBase = false; r.air = false;
    const D = (o.style ?? 0) === 0 ? CLAWS : CLAWS_W;
    r.carry = o.carry ?? D.carry; r.most = o.most ?? D.most; r.hook = o.hook ?? D.hook; r.style = o.style ?? 0; r.tone = o.tone ?? 1;
    r.claws = clamp(Math.round(o.claws ?? D.claws), 1, 3); r.spread = o.spread ?? D.spread; r.wide = o.wide ?? D.wide;
    r.hold = o.hold ?? D.hold; r.go = o.go ?? D.go; r.shed = o.shed ?? D.shed; r.seed = Math.random();
    r.wayOwn = Boolean(o.way); if (o.way) r.way.copy(o.way).normalize(); else r.way.set(0, 0, 0);
    r.bend.set(0, 0, 0); r.vel.set(0, 0, 0);
    // (no two the same: each claw its own breadth, its own start a little after the blow's, its head a little behind or
    // before the hand, its place across a little off the even)
    for (let k = 0; k < 3; k++) {
      const c = r.claw[k], mid = r.claws === 1 ? 0 : k - (r.claws - 1) / 2;
      c.off = mid + rnd(0.12); c.wide = (mid === 0 ? 1.08 : 0.86) * (0.9 + 0.2 * Math.random()); c.from = r.claws === 1 ? 0 : Math.random() * 0.22; c.lead = mid === 0 ? 0 : 0.04 + Math.random() * 0.14; c.seed = Math.random();
    }
    // (a blow begun while others hang: those go now, not after their full hold, so that the blows of a string do not
    // pile up into one block over her)
    if (R3 && r.claws > 1) for (const x of rakes) if (x !== r && x.on && !x.fed && x.claws > 1) x.hold = Math.min(x.hold, x.t - x.endT + 0.08);
    used++;
    return r;
  }
  // (a point more along the blow; one too near the last only moves it, that the head is always where the hand is)
  function push(r, x, y, z) {
    const s = r.s;
    if (r.n > 0) {
      const a = (r.n - 1) * 3, dx = x - s[a], dy = y - s[a + 1], dz = z - s[a + 2], d = Math.hypot(dx, dy, dz);
      if (r.n > 1 && d < 0.035) { s[a] = x; s[a + 1] = y; s[a + 2] = z; return; }
      if (r.n >= MAXS) { s.copyWithin(0, 3, MAXS * 3); r.n = MAXS - 1; }
      // (the way it bends: across the way it goes and the way it turns, summed, so that its gashes lie side by side
      // across the plane it is drawn in)
      if (r.n > 1) { const b = (r.n - 2) * 3; tA.set(s[a] - s[b], s[a + 1] - s[b + 1], s[a + 2] - s[b + 2]); tB.set(dx, dy, dz); tC.crossVectors(tA, tB); if (tC.dot(r.bend) < 0) tC.negate(); r.bend.add(tC); }
    }
    const o = r.n * 3; s[o] = x; s[o + 1] = y; s[o + 2] = z; r.n++;
  }

  // ---- the hand fed in ----
  // ---- round four's whirl. Its rings stand in planes far apart (one near upright, three tipped half way, two near
  // level, one between), about middles of their own so that they pass through one another; each a sword's arc of three
  // quarters of a turn and more, the same way round, drawn head first one after another; and behind, toward whoever
  // threw it, the fine dark ink of the way the blow came. ----
  const W4 = [[8, 0], [55, 20], [60, 140], [58, 260], [82, 80], [85, 200], [35, 320]];
  const wUp = new THREE.Vector3(), wAl = new THREE.Vector3(), wSd = new THREE.Vector3(), wAx = new THREE.Vector3(), wFrom = new THREE.Vector3();
  function whirl4(centre, o) {
    let n = Math.min(o.n ?? 7, W4.length);
    const R0 = o.r ?? 5, wide = (o.wide ?? 1.1) * (AIR ? AIR.ringWide : 1), NP = 96, D = Math.PI / 180;
    let draw = o.draw ?? 0.28, stagger = o.stagger ?? 0.07;
    // (WHIRL_THROWN: a whirl thrown (`move`) is one knot that flies: its rings come one after another along the whole way,
    // each drawn quickly where the knot is as it is drawn, hardly drawn out behind it, the earlier gone soon, the last
    // standing where it lands; where its rings were all begun about her hand and each dragged out along the lane over its
    // whole drawing (they bunched where it was born and smeared along the way: it did not read as thrown). Its ink is a
    // few fine strokes leaving her hand along the way it goes, gone at once, no longer dark rings wound about her hand)
    const thrown = WHIRL_THROWN && o.move && o.move.lengthSq() > 4;
    // (AIR_LOOK: a thrown whirl of fewer rings; one laid where it stands (her landing, her round) a single ring drawn
    // quickly and soon gone)
    if (AIR) { if (thrown) n = Math.min(n, AIR.ringN); else { n = Math.min(n, AIR.knotN); draw *= AIR.knotDraw; } }
    const knot = AIR && !thrown;
    let way = 0;
    if (thrown) { way = (n - 1) * stagger + draw; draw = Math.min(draw, THROWN.draw); stagger = (way - draw) / Math.max(1, n - 1); }
    wUp.copy(o.axis ?? UP).normalize();
    wAl.copy(o.along ?? tW.copy(Math.abs(wUp.y) > 0.9 ? XX : UP).cross(wUp)).normalize();
    wSd.crossVectors(wUp, wAl).normalize();
    const turn0 = Math.random() * Math.PI * 2, spin = o.spin ?? 1, out = [];
    for (let k = 0; k < n; k++) {
      const t = (W4[k][0] + rnd(8)) * D, az = (W4[k][1] + rnd(15)) * D + turn0;
      wAx.copy(wUp).multiplyScalar(Math.cos(t)).addScaledVector(wAl, Math.cos(az) * Math.sin(t)).addScaledVector(wSd, Math.sin(az) * Math.sin(t)).normalize();
      tA.copy(Math.abs(wAx.y) > 0.9 ? XX : UP).cross(wAx).normalize(); tB.crossVectors(wAx, tA);
      const r0 = R0 * (0.8 + 0.4 * Math.random()), len = Math.PI * 2 * (0.76 + 0.18 * Math.random()), a0 = Math.random() * Math.PI * 2, dk = draw * (0.9 + 0.2 * Math.random());
      const ox = rnd(R0 * 0.3), oy = rnd(R0 * 0.25), oz = rnd(R0 * 0.3), dirn = Math.random() < 0.85 ? spin : -spin;
      for (let j = 0; j < NP; j++) {
        const u = j / (NP - 1), an = a0 + dirn * len * u, rr = r0 * (1 - 0.08 * u);
        tO.copy(centre).addScaledVector(tA, Math.cos(an) * rr).addScaledVector(tB, Math.sin(an) * rr);
        tO.x += ox; tO.y += oy; tO.z += oz;
        tO.sub(centre); tO.addScaledVector(wAl, tO.dot(wAl) * 0.15); tO.add(centre);
        if (thrown) tO.addScaledVector(o.move, k * stagger + dk + (u - 1) * dk * THROWN.drag);
        else if (o.move) tO.addScaledVector(o.move, k * stagger + dk * u);
        scratchPath[j * 3] = tO.x; scratchPath[j * 3 + 1] = tO.y; scratchPath[j * 3 + 2] = tO.z;
      }
      const last = k === n - 1;
      out.push(api.lay(scratchPath.subarray(0, NP * 3), { wide: wide * (0.85 + 0.3 * Math.random()), draw: dk, delay: k * stagger, hook: 0, carry: 0, hold: knot ? AIR.knotHold : thrown && !last ? THROWN.hold : o.hold ?? 0.25, go: knot ? AIR.knotGo : thrown && !last ? THROWN.go : o.go ?? 0.7, shed: (o.shed ?? 0.6) * (AIR ? AIR.shed : 1), most: r0 * len * (AIR ? AIR.ringMost : 1.2), style: 2, tone: Math.max(0.55, Math.pow(0.7, n - 1 - k)) }));
    }
    if (thrown) {
      // (its ink: a few fine strokes leaving her hand along the way it goes, each a little bent, gone at once)
      wFrom.copy(o.from ?? centre); tC.copy(o.move).normalize();
      const reach = Math.min(o.move.length() * way * 0.45, 7);
      for (let k = 0; k < (AIR ? AIR.ink : THROWN.ink); k++) {
        tA.copy(Math.abs(tC.y) > 0.9 ? XX : UP).cross(tC).normalize(); tB.crossVectors(tC, tA);
        const a = Math.random() * Math.PI * 2, bend = 0.25 + 0.35 * Math.random(), L = reach * (0.6 + 0.4 * Math.random());
        for (let j = 0; j < NP; j++) {
          const u = j / (NP - 1), off = Math.sin(u * Math.PI) * bend;
          tO.copy(wFrom).addScaledVector(tC, L * u).addScaledVector(tA, Math.cos(a) * off).addScaledVector(tB, Math.sin(a) * off);
          scratchPath[j * 3] = tO.x; scratchPath[j * 3 + 1] = tO.y; scratchPath[j * 3 + 2] = tO.z;
        }
        out.push(api.lay(scratchPath.subarray(0, NP * 3), { wide: 0.05 + 0.04 * Math.random(), draw: 0.12, delay: Math.random() * 0.05, hook: 0, carry: 0, hold: 0.06, go: 0.3, shed: 0, most: L, style: 3, tone: 1 }));
      }
      return out;
    }
    // (the ink: long fine dark arcs about whoever threw it, in the plane of the throw, along the way the blow came)
    wFrom.copy(o.from ?? tW.copy(centre).addScaledVector(wAl, -R0 * 1.3).addScaledVector(wUp, -R0 * 0.35));
    for (let k = 0; k < (AIR ? 0 : o.trail ?? 6); k++) {
      wAx.copy(wSd).applyAxisAngle(wAl, rnd(30) * D).applyAxisAngle(wUp, rnd(25) * D);
      tA.copy(Math.abs(wAx.y) > 0.9 ? XX : UP).cross(wAx).normalize(); tB.crossVectors(wAx, tA);
      const r0 = 1.2 + 2 * Math.random(), len = Math.PI * 2 * (0.5 + 0.2 * Math.random()), a0 = Math.random() * Math.PI * 2, dk = 0.22 * (0.9 + 0.2 * Math.random());
      for (let j = 0; j < NP; j++) {
        const u = j / (NP - 1), an = a0 + spin * len * u;
        tO.copy(wFrom).addScaledVector(tA, Math.cos(an) * r0).addScaledVector(tB, Math.sin(an) * r0).addScaledVector(wAl, rnd(0.02));
        scratchPath[j * 3] = tO.x; scratchPath[j * 3 + 1] = tO.y; scratchPath[j * 3 + 2] = tO.z;
      }
      out.push(api.lay(scratchPath.subarray(0, NP * 3), { wide: 0.1 + 0.08 * Math.random(), draw: dk, delay: Math.random() * 0.08, hook: 0, carry: 0, hold: 0.3, go: 0.6, shed: 0, most: r0 * len, style: 3, tone: 1 }));
    }
    return out;
  }

  const api = {
    rake(o = {}) {
      // (AIR_LOOK: a stroke of an air act names its claws (her ground claws never do): one clean stroke, soon gone, not
      // drawn back far; and her other hand's, begun in the same frame, not drawn at all, that one line tells the blow)
      if (AIR && o.claws != null) {
        for (const x of rakes) if (x.on && x.air && x.fed && x.t === 0) return null;
        const r = take({ ...o, claws: AIR.claws, wide: (o.wide ?? CLAWS.wide) * AIR.wide, hold: Math.min(o.hold ?? CLAWS.hold, AIR.hold), go: Math.min(o.go ?? CLAWS.go, AIR.go), most: Math.min(o.most ?? CLAWS.most, AIR.most), shed: (o.shed ?? CLAWS.shed) * AIR.shed, tone: 2 });
        r.air = true;
        return r;
      }
      return take(o);
    },
    feed(r, at, base = null) {
      if (!r || !r.on || !r.fed) return;
      // (what is drawn so far goes with the body that strikes, by so much)
      if (base) {
        if (r.hasBase && r.carry > 0) { const k = r.carry, dx = (base.x - r.base.x) * k, dy = (base.y - r.base.y) * k, dz = (base.z - r.base.z) * k, s = r.s; for (let i = 0; i < r.n; i++) { s[i * 3] += dx; s[i * 3 + 1] += dy; s[i * 3 + 2] += dz; } if (r.hasLast) { r.last.x += dx; r.last.y += dy; r.last.z += dz; } }
        r.base.copy(base); r.hasBase = true;
      }
      // (the hand turned back on itself: the blow is over, whatever the one who strikes says)
      if (r.n >= 4) { const s = r.s, a = (r.n - 1) * 3, b = (r.n - 3) * 3, dx = at.x - s[a], dy = at.y - s[a + 1], dz = at.z - s[a + 2], d = Math.hypot(dx, dy, dz); if (d > 0.05) { tA.set(s[a] - s[b], s[a + 1] - s[b + 1], s[a + 2] - s[b + 2]).normalize(); if ((tA.x * dx + tA.y * dy + tA.z * dz) / d < -0.3) { api.end(r); return; } } }
      push(r, at.x, at.y, at.z);
      if (r.hasLast && r.dtLast > 0) { tA.set(at.x - r.last.x, at.y - r.last.y, at.z - r.last.z).divideScalar(r.dtLast); r.vel.lerp(tA, 0.6); }
      r.last.copy(at); r.hasLast = true; r.dtLast = 0;
    },
    end(r) { if (r && r.on && r.fed) { r.fed = false; r.endT = r.t; } },
    /** A whole path (an array of Vector3, or [x, y, z, ...]), drawn along from its first point in `draw` seconds. */
    lay(points, o = {}) {
      const r = take({ claws: 1, ...o }), flat = typeof points[0] === 'number', n = flat ? points.length / 3 : points.length;
      // (more points than are kept: every so many of them)
      const step = Math.max(1, n / MAXS); let m = 0;
      for (let f = 0; f < n && m < MAXS; f += step, m++) { const i = Math.floor(f); if (flat) { r.path[m * 3] = points[i * 3]; r.path[m * 3 + 1] = points[i * 3 + 1]; r.path[m * 3 + 2] = points[i * 3 + 2]; } else { r.path[m * 3] = points[i].x; r.path[m * 3 + 1] = points[i].y; r.path[m * 3 + 2] = points[i].z; } }
      r.pathN = m; r.draw = Math.max(1e-3, o.draw ?? 0.25); r.delay = o.delay ?? 0;
      return r;
    },
    /** n broad gashes coiled about `centre`, through one another, as a knot of rings. */
    whirl(centre, o = {}) {
      if (W4) return whirl4(centre, o);
      const n = o.n ?? (WF ? 7 : 9), R0 = o.r ?? 4, wide = o.wide ?? (WF ? 1.0 : 0.95), draw = o.draw ?? 0.3, stagger = o.stagger ?? 0.07, turns = o.turns ?? 0.72;
      const axis = tN.copy(o.axis ?? UP).normalize();
      // (round three: the whirl stretched along the way it is thrown, twice as long as it is broad; its rings drawn with
      // twice the points; the newest the brightest, each older a third darker; flat ribbons)
      const NP = W3 ? 96 : 48, along = tW.copy(o.along ?? tW.copy(Math.abs(axis.y) > 0.9 ? XX : UP).cross(axis)).normalize(), STRETCH = W3 ? 1.9 : 1;
      const out = [];
      for (let k = 0; k < n; k++) {
        // (each a ring of its own: tipped off the whirl's axis its own way, its own breadth, begun at its own place,
        // and wound a little in toward its end, as a thing flung round is)
        const tilt = 0.5 + 0.8 * Math.random(), turn = (k / n) * Math.PI * 2 + rnd(0.6);
        tA.copy(Math.abs(axis.y) > 0.9 ? XX : UP).cross(axis).normalize(); tB.crossVectors(axis, tA);
        tC.copy(tA).multiplyScalar(Math.cos(turn)).addScaledVector(tB, Math.sin(turn));
        const ax = tD.copy(axis).applyAxisAngle(tC, tilt);
        tA.copy(Math.abs(ax.y) > 0.9 ? XX : UP).cross(ax).normalize(); tB.crossVectors(ax, tA);
        const r0 = R0 * (0.75 + 0.45 * Math.random()) * (W3 ? 0.8 : 1), a0 = Math.random() * Math.PI * 2, len = Math.PI * 2 * turns * (0.85 + 0.35 * Math.random()), dirn = o.spin ?? (Math.random() < 0.8 ? 1 : -1);
        // (none of them a circle: each drawn in toward its end, out of round its own way, about a middle of its own)
        const ox = rnd(R0 * 0.28), oy = rnd(R0 * 0.2), oz = rnd(R0 * 0.28), ea = 1.1 + 0.35 * Math.random(), eb = 0.75 + 0.2 * Math.random(), ph = Math.random() * 9;
        const lift = rnd(R0 * 0.18), pts = scratchPath, dk = draw * (0.85 + 0.3 * Math.random()), mv = o.move ?? null;
        for (let j = 0; j < NP; j++) {
          const u = j / (NP - 1), an = a0 + dirn * len * u, rr = r0 * (1 - 0.42 * u) * (1 + 0.13 * Math.sin(u * 6.5 + ph) + 0.07 * Math.sin(u * 13 + ph * 2));
          tO.copy(centre).addScaledVector(tA, Math.cos(an) * rr * ea).addScaledVector(tB, Math.sin(an) * rr * eb).addScaledVector(ax, lift + 0.16 * R0 * Math.sin(u * 4 + ph));
          tO.x += ox; tO.y += oy; tO.z += oz;
          if (STRETCH !== 1) { tO.sub(centre); tO.addScaledVector(along, tO.dot(along) * (STRETCH - 1)); tO.add(centre); }
          // (a whirl that travels: each point of each ring where the whirl will be when that point is drawn; what is
          // drawn stays where it was drawn, a trail behind the whirl as it goes)
          if (mv) tO.addScaledVector(mv, k * stagger + dk * u);
          pts[j * 3] = tO.x; pts[j * 3 + 1] = tO.y; pts[j * 3 + 2] = tO.z;
        }
        out.push(api.lay(scratchPath.subarray(0, NP * 3), { wide: wide * (0.75 + 0.5 * Math.random()), draw: dk, delay: k * stagger, hook: o.hook ?? 0, carry: 0, hold: o.hold ?? 0.22, go: o.go ?? 0.7, shed: o.shed ?? (WF ? 0.35 : 0.5), most: o.most ?? r0 * len * 0.75 * STRETCH, style: W3 ? 1 : 0, tone: W3 ? Math.max(0.4, Math.pow(0.7, n - 1 - k)) : 1 }));
      }
      // (and behind it, the way it came, a few thin dark strokes)
      if (W3) for (let k = 0; k < (o.trail ?? 5); k++) {
        const a0 = Math.random() * Math.PI * 2, len = Math.PI * 2 * (0.3 + 0.2 * Math.random()), r0 = R0 * (0.9 + 0.5 * Math.random()), back = R0 * (0.6 + 0.6 * Math.random());
        tA.copy(Math.abs(axis.y) > 0.9 ? XX : UP).cross(axis).normalize(); tB.crossVectors(axis, tA);
        const lift = rnd(R0 * 0.35), dk = draw * (0.8 + 0.4 * Math.random());
        for (let j = 0; j < NP; j++) {
          const u = j / (NP - 1), an = a0 + len * u;
          tO.copy(centre).addScaledVector(tA, Math.cos(an) * r0).addScaledVector(tB, Math.sin(an) * r0 * 0.6).addScaledVector(axis, lift).addScaledVector(along, -back);
          if (o.move) tO.addScaledVector(o.move, k * stagger + dk * u);
          scratchPath[j * 3] = tO.x; scratchPath[j * 3 + 1] = tO.y; scratchPath[j * 3 + 2] = tO.z;
        }
        out.push(api.lay(scratchPath.subarray(0, NP * 3), { wide: 0.12 + 0.08 * Math.random(), draw: dk, delay: k * stagger * 0.6, hook: 0, carry: 0, hold: 0.15, go: 0.55, shed: 0, most: r0 * len, style: 1, tone: 0.32 }));
      }
      return out;
    },
    /** Blood off whoever a gash struck: thrown on the way it went, and down. */
    splash(at, dir = null, n = 16) {
      dRound = CLAW_ROUND;
      for (let q = 0; q < n; q++) {
        const sp = 2.5 + 6 * Math.random();
        const vx = (dir ? dir.x * sp : 0) + rnd(2.2), vy = (dir ? dir.y * sp : 0) + 1.2 + rnd(2), vz = (dir ? dir.z * sp : 0) + rnd(2.2);
        drop(at.x + rnd(0.1), at.y + rnd(0.1), at.z + rnd(0.1), vx, vy, vz, R4 ? 0.02 + 0.03 * Math.random() : 0.035 + 0.06 * Math.random(), 0.7 + 0.6 * Math.random(), 0.8);
      }
    },
    frame(dt) {
      if (!(dt >= 0)) dt = 0;
      clock.value += dt;
      let slot = 0;
      for (const r of rakes) {
        if (!r.on) continue;
        r.t += dt; r.dtLast = (r.dtLast ?? 0) + dt;
        // (laid along a path: its head goes along it)
        if (r.pathN > 0 && r.fed) {
          const k = clamp((r.t - r.delay) / r.draw, 0, 1), upto = k * (r.pathN - 1);
          if (r.t >= r.delay) {
            const i = Math.floor(upto), f = upto - i, a = i * 3, b = Math.min(r.pathN - 1, i + 1) * 3, pp = r.path;
            tQ.set(pp[a] + (pp[b] - pp[a]) * f, pp[a + 1] + (pp[b + 1] - pp[a + 1]) * f, pp[a + 2] + (pp[b + 2] - pp[a + 2]) * f);
            // (every point it has passed since the last frame, that a long path drawn fast is not cut across)
            for (let j = r.n > 0 ? r.nPath ?? 0 : 0; j <= i; j++) push(r, pp[j * 3], pp[j * 3 + 1], pp[j * 3 + 2]);
            r.nPath = i + 1;
            push(r, tQ.x, tQ.y, tQ.z);
            if (dt > 0 && r.hasLast) { tA.subVectors(tQ, r.last).divideScalar(dt); r.vel.lerp(tA, 0.6); }
            r.last.copy(tQ); r.hasLast = true;
          }
          if (k >= 1) { r.fed = false; r.endT = r.t; }
        }
        if (r.fed && r.t > LONGEST) { r.fed = false; r.endT = r.t; }
        // (gone: from its tail, after it has hung)
        const goneK = r.endT < 0 ? -1 : (r.t - r.endT - r.hold) / r.go;
        if (goneK > 1.25) { r.on = false; continue; }
        if (r.n < 2) continue;
        r.born = Math.min(1, r.born + dt / 0.05);
        // (the length of it, point by point)
        const s = r.s, L = r.len; L[0] = 0;
        for (let i = 1; i < r.n; i++) { const a = i * 3, b = a - 3; L[i] = L[i - 1] + Math.hypot(s[a] - s[b], s[a + 1] - s[b + 1], s[a + 2] - s[b + 2]); }
        const total = L[r.n - 1];
        if (total < 0.02) continue;
        // (across: the way given, or the way it bends; for a blow not yet bent, across it and level)
        const across = tO;
        if (r.wayOwn) across.copy(r.way);
        else if (r.bend.lengthSq() > 1e-6) across.copy(r.bend).normalize();
        else { tA.set(s[(r.n - 1) * 3] - s[0], s[(r.n - 1) * 3 + 1] - s[1], s[(r.n - 1) * 3 + 2] - s[2]); across.crossVectors(tA, UP); if (across.lengthSq() < 1e-8) across.crossVectors(tA, XX); across.normalize(); }
        const front = goneK < 0 ? -1 : goneK * 1.3 - 0.15, spd = r.vel.length();
        // (drawn as its own round: a rake (style 0) as the claws', a ring or its ink as the whirl's)
        const own = r.style === 0, RR = own ? CLAW_ROUND : WHIRL_ROUND, r3 = RR >= 3, r4 = RR >= 4, fat = RR >= 2, Rn = own ? RC : RW, SP = own ? SPLASH : SPLASH_W;
        // (AIR_LOOK: an air act's stroke throws the whirl's drops, kept small on the view and gone near the eye)
        dRound = AIR && r.air ? WHIRL_ROUND : RR;
        for (let k = 0; k < r.claws; k++) {
          if (slot >= SLOTS) break;
          const c = r.claw[k], L0 = total * c.from, L1 = Math.max(L0 + 0.02, total - c.lead * Math.min(total, 1.2) * 0.5), span = L1 - L0;
          const wide = r.wide * c.wide * Math.min(1, total / (r.wide * (r.style === 2 ? 9 : 3))), base = slot * VPS;
          let seg = 0;
          for (let j = 0; j < Rn; j++) {
            const u = j / (Rn - 1), want = L0 + span * u;
            while (seg < r.n - 2 && L[seg + 1] < want) seg++;
            const segL = Math.max(1e-6, L[seg + 1] - L[seg]), f = clamp((want - L[seg]) / segL, 0, 1);
            catmull(s, r.n, seg, f, tB, L);
            // (the claws a little further apart toward their heads, as fingers spread)
            const fan = r.spread * c.off * (0.82 + 0.3 * u);
            tB.addScaledVector(across, fan);
            // (it sags as it hangs and goes: the tail first)
            if (r.endT >= 0) { const hang = Math.max(0, r.t - r.endT - r.hold * 0.4); tB.y -= hang * hang * (1.6 - 0.9 * u); }
            // (its way here: from half a step before to half a step after, along its length, across the kept points; taken
            // within one span of them only, it turned by turns at their ends, and its edge was a saw)
            const dL = (span / (Rn - 1)) * 0.5;
            pointAt(s, L, r.n, want + dL, seg, tC); tT.copy(tC).sub(pointAt(s, L, r.n, want - dL, seg, tD));
            if (tT.lengthSq() < 1e-10) tT.set(0, 1, 0);
            // (the way to the inside of its curve: across it and along it)
            tN.crossVectors(across, tT);
            // (its head hooked on round, tighter than the hand went, as a claw's mark ends: a crescent, not a comet)
            const hk = Math.max(0, (u - 0.72) / 0.28);
            if (r.hook > 0 && hk > 0 && tN.lengthSq() > 1e-10) tB.addScaledVector(tN, (r.hook * wide * hk * hk) / Math.sqrt(tN.lengthSq()));
            for (let e = 0; e < 2; e++) {
              const v = base + j * 2 + e, p3 = v * 3, p4 = v * 4;
              pos[p3] = tB.x; pos[p3 + 1] = tB.y; pos[p3 + 2] = tB.z; tan[p3] = tT.x; tan[p3 + 1] = tT.y; tan[p3 + 2] = tT.z; kur[p3] = tN.x; kur[p3 + 1] = tN.y; kur[p3 + 2] = tN.z;
              aAa[p4] = u; aAa[p4 + 1] = e ? 1 : -1; aAa[p4 + 2] = span * (1 - u); aAa[p4 + 3] = wide;
              aBa[p4] = c.seed + r.seed; aBa[p4 + 1] = front; aBa[p4 + 2] = r.born; aBa[p4 + 3] = r.most; sty[v * 2] = r.style; sty[v * 2 + 1] = r.style === 0 && R4 ? r.t : r.tone;
            }
            // (what it sheds as it is drawn: from near its head, thrown on the way the hand goes and with its speed)
            // (and, as the second round has it, from all along its fresh half: a plume of drops left hanging behind it,
            // bigger near it and fewer and smaller the further they go)
            // (round four's whirl throws its drops off its heads, as it is drawn)
            const shedHere = r3 ? (r.style === 2 && j === Rn - 2 ? 0.5 : 0) : j === Rn - 2 ? 1 : fat && u > 0.35 && j % 4 === 0 ? 0.2 : 0;
            // (round three: none off the fresh stroke; they leave from its tail and are thrown back up the way it came, a
            // plume one and a half to two of its lengths long, thinning)
            // (round four: from its middle back to its tail, densest at the stroke, blots and not hairs)
            const plume = r4 ? r.style === 0 && j % 8 === 4 && u > 0.1 && u < 0.6 : j === 2 || j === 6;
            if (r3 && plume && r.endT < 0 ? r.fed : r3 && plume && r.t - r.endT < r.hold) {
              const back = Math.sqrt(tT.lengthSq()) || 1;
              for (let many = dt * Math.max(4, Math.min(spd, 20)) * (r4 ? 2.4 : 6) * r.shed * (r.fed ? 1 : 0.4); many > Math.random(); many--) {
                const sp2 = r4 ? 0.8 + 3 * Math.random() : 2 + 0.35 * Math.min(spd, 20) * Math.random();
                drop(tB.x + rnd(wide * 0.4), tB.y + rnd(wide * 0.4), tB.z + rnd(wide * 0.4), -tT.x / back * sp2 + rnd(0.6), -tT.y / back * sp2 + 0.5 + rnd(0.6), -tT.z / back * sp2 + rnd(0.6), SP.size + SP.more * Math.random(), 0.6 + 0.6 * Math.random(), 1.8);
              }
            }
            if (shedHere > 0 && r.fed && dt > 0 && spd > 1.5) for (let many = dt * Math.min(spd, 20) * 6 * shedHere * r.shed * (r.claws === 1 ? 1.5 : 1); many > Math.random(); many--) {
              const kk = 0.05 + 0.4 * Math.random();
              drop(tB.x + rnd(wide * 0.6), tB.y + rnd(wide * 0.6), tB.z + rnd(wide * 0.6), r.vel.x * kk + rnd(1.2), r.vel.y * kk + (fat ? 1.1 : 0.6) + rnd(1.2), r.vel.z * kk + rnd(1.2), (SP.size + SP.more * Math.random()) * (r.claws === 1 ? 1.8 : 1) * (j === Rn - 2 ? (fat ? 1.35 : 1) : 0.75) + (Math.random() < SP.big * 0.5 ? 0.035 : 0), 0.7 + 0.7 * Math.random(), fat ? 3.2 : 1.8);
            }
            // (where it is eaten through, its pieces fall)
            if (front > -0.5 && dt > 0 && Math.abs(u - front) < 0.5 / (Rn - 1) && Math.random() < dt * 20 * r.shed * Math.max(1, span / 2)) {
              drop(tB.x + rnd(wide * 0.5), tB.y + rnd(wide * 0.5), tB.z + rnd(wide * 0.5), r.vel.x * 0.05 + rnd(0.4), -0.3 + rnd(0.4), r.vel.z * 0.05 + rnd(0.4), (r4 ? 0.02 + 0.025 * Math.random() : r3 ? 0.01 + 0.018 * Math.random() : (0.02 + 0.035 * Math.random()) * (r.claws === 1 ? 1.6 : 1)), 0.9 + 0.6 * Math.random(), 0.6);
            }
          }
          // (a band of fewer points than the band is made for: the rest laid on its last, where they draw nothing)
          for (let j = Rn; j < R; j++) {
            const to = base + j * 2, from = base + (Rn - 1) * 2;
            pos.copyWithin(to * 3, from * 3, from * 3 + 6); tan.copyWithin(to * 3, from * 3, from * 3 + 6); kur.copyWithin(to * 3, from * 3, from * 3 + 6);
            aAa.copyWithin(to * 4, from * 4, from * 4 + 8); aBa.copyWithin(to * 4, from * 4, from * 4 + 8); sty.copyWithin(to * 2, from * 2, from * 2 + 4);
          }
          // (its head near the ground: a spatter there, low, the way it goes)
          if (r.fed && dt > 0 && k === 0) {
            const hx = tB.x, hz = tB.z, gy = groundAt(hx, hz);
            // (with the stroke, never before it: low flecks thrown along the ground the way it goes, and drips let fall
            // from its head, which lie under it as a dark mass)
            if (!r.splat && tB.y - gy < (fat ? 1.7 : 0.5) && r.t > 0.04) {
              r.splat = true;
              for (let q = 0; q < SP.under; q++) {
                if (fat && q % 3 === 2) drop(hx + rnd(wide), tB.y + rnd(wide * 0.5), hz + rnd(wide), r.vel.x * 0.08 + rnd(0.5), -0.5 - Math.random(), r.vel.z * 0.08 + rnd(0.5), SP.size + SP.more * Math.random(), 1.2, 0.8);
                else drop(hx + rnd(0.45), gy + 0.05 + Math.random() * (fat ? 0.3 : 0.15), hz + rnd(0.45), r.vel.x * 0.2 + rnd(1.6), 0.4 + Math.random() * 1.2, r.vel.z * 0.2 + rnd(1.6), (r4 ? 0.02 : r3 ? 0.012 : fat ? 0.03 : 0.02) + (r4 ? 0.03 : r3 ? 0.018 : fat ? 0.05 : 0.035) * Math.random(), 1.0, 1.4);
              }
            }
          }
          slot++;
        }
      }
      // (only what is drawn is sent)
      if (slot > 0 || lastSlots > 0) {
        const nv = Math.max(1, slot) * VPS;
        for (let q = 0; q < SENT.length; q++) { const at = SENT[q]; at.clearUpdateRanges(); at.addUpdateRange(0, nv * at.itemSize); at.needsUpdate = true; }
      }
      lastSlots = slot;
      g.setDrawRange(0, slot * (R - 1) * 6);
      mesh.visible = slot > 0;
      dropsFrame(dt);
      api.live = slot; api.drops = nd;
    },
    clear() {
      for (const r of rakes) { r.on = false; r.fed = false; }
      nd = 0; dgeo.instanceCount = 0; dmesh.visible = false; mesh.visible = false; g.setDrawRange(0, 0); lastSlots = 0; sentD = 0;
      api.live = 0; api.drops = 0;
    },
    live: 0, drops: 0,
    /** What her claws' turn is drawn with (pass to `rake`). */
    TURN,
    /** For tools: how many blows have been begun since it was made. */
    get begun() { return used; },
    /** The two meshes (for warming, and for tools). */
    meshes: [mesh, dmesh],
  };
  const scratchPath = new Float32Array(96 * 3);
  return api;
}

// (a point on the smooth line through the kept points, so far along it (m), its span found from a span near it)
function pointAt(s, L, n, len, i, out) {
  while (i < n - 2 && L[i + 1] < len) i++;
  while (i > 0 && L[i] > len) i--;
  const sl = Math.max(1e-6, L[i + 1] - L[i]);
  return catmull(s, n, i, clamp((len - L[i]) / sl, 0, 1), out, L);
}
// (a point on the smooth line through the kept points, between point i and the next, f of the way)
// (with the lengths between them, L: the way through each point is weighed by how far apart its neighbours are, so that
// points kept unevenly, near and far by turns as a hand slows and starts, do not make it loop and zigzag)
function catmull(s, n, i, f, out, L = null) {
  const i0 = Math.max(0, i - 1), i1 = i, i2 = Math.min(n - 1, i + 1), i3 = Math.min(n - 1, i + 2);
  const f2 = f * f, f3 = f2 * f;
  if (L) {
    const h = L[i2] - L[i1], d1 = L[i2] - L[i0], d2 = L[i3] - L[i1];
    const k1 = d1 > 1e-6 ? h / d1 : 0, k2 = d2 > 1e-6 ? h / d2 : 0;
    const a0 = 2 * f3 - 3 * f2 + 1, a1 = f3 - 2 * f2 + f, b0 = -2 * f3 + 3 * f2, b1 = f3 - f2;
    for (let c = 0; c < 3; c++) {
      const p0 = s[i0 * 3 + c], p1 = s[i1 * 3 + c], p2 = s[i2 * 3 + c], p3 = s[i3 * 3 + c];
      const v = a0 * p1 + a1 * (p2 - p0) * k1 + b0 * p2 + b1 * (p3 - p1) * k2;
      if (c === 0) out.x = v; else if (c === 1) out.y = v; else out.z = v;
    }
    return out;
  }
  for (let c = 0; c < 3; c++) {
    const p0 = s[i0 * 3 + c], p1 = s[i1 * 3 + c], p2 = s[i2 * 3 + c], p3 = s[i3 * 3 + c];
    const v = 0.5 * (2 * p1 + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 + (-p0 + 3 * p1 - 3 * p2 + p3) * f3);
    if (c === 0) out.x = v; else if (c === 1) out.y = v; else out.z = v;
  }
  return out;
}
