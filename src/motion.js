// What any figure posed by code may take for its motion, whoever it is: nothing here knows of one of them.
//
// A figure of this game is posed each frame by what it is doing: a wanted pose (`W`: hips, hipTurn, spine, chest, neck,
// head as [x, y, z]; armL and armR as { at, bend }), and springs that carry the drawn pose to it at a stiffness
// (`snap`). What follows is for the ways from one pose to the next, so that a blow is one curve and nothing begins
// from nothing nor stops dead (asked of Carmilla first: "inspire toi du dernier boss du parent pour la fluidité des
// attaques", 2026-12-05; Lize, the King, Ansel and Mahoraga may take them as they are, later).
//   flow        a pose read from keys along a time: one curve through them, which goes on through a key where what
//               comes to it and what leaves it go the same way (Mahoraga's, copied out of src/mahoraga.js, his own
//               copy left where it is);
//   mixPose     one wanted pose drawn toward another by a share, key by key: what an act hands to what follows it, for
//               a moment, or what a recovery leans toward when the next thing is known;
//   copyPose    a pose kept (into a pose of its own shape, made once);
//   easeSnap    the springs' stiffness carried across a change: up quickly, down more slowly, or up at once for a blow;
//   carried     how much of its speed a body keeps along its way: all of it for so long, then less, gently, to none;
//   turnToward  a turn toward a way, a share of what is left each frame as before, but with a ceiling to how fast, and
//               begun gently;
//   lagged      the share of a stroke a part of the body has made, when it sets off after another (the hips first, the
//               chest after them, the hand last).
// None of them makes anything as it is called, so long as the caller gives them where to write (an `out` array or
// pose, made once): what they give back is written into what they are given.

const clamp01 = (u) => (u < 0 ? 0 : u > 1 ? 1 : u);
const TAU = Math.PI * 2;
const wrap = (a) => a - Math.round(a / TAU) * TAU;
/** smoothstep of a share already between nought and one */
export const smooth01 = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); };

/**
 * One curve through keys `[[t, value], ...]` (a value is a number or an array of numbers), a cubic that never overshoots:
 * where what it poses goes on the same way through a key, it does not stop there and start again; where it turns back,
 * it comes to rest and turns. A cut goes through, where eased from key to key it halted in the middle of itself.
 * (Mahoraga's `flow`, src/mahoraga.js:59, as it is there, written out without the little functions it made at each
 * call.) For keys of arrays, `out` is the array the answer is written into and given back: pass one, made once, in
 * anything done every frame (with none, a new array is made, as Mahoraga's own does).
 */
export function flow(t, list, out = null) {
  const n = list.length;
  let i = 1;
  if (t <= list[0][0]) i = 0; else if (t >= list[n - 1][0]) i = n; else while (list[i][0] < t) i++;
  const arr = Array.isArray(list[0][1]), m = arr ? list[0][1].length : 1, o = arr ? out ?? new Array(m) : null;
  if (i === 0 || i === n) {
    const v = list[i === 0 ? 0 : n - 1][1];
    if (!arr) return v;
    for (let j = 0; j < m; j++) o[j] = v[j];
    return o;
  }
  const t0 = list[i - 1][0], t1 = list[i][0], h = Math.max(t1 - t0, 1e-6), u = (t - t0) / h, a = list[i - 1][1], b = list[i][1];
  const pa = i > 1 ? list[i - 2] : null, pb = i < n - 1 ? list[i + 1] : null;
  const h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u;
  const ta = pa ? Math.max(t0 - pa[0], 1e-6) : 1, tb = pb ? Math.max(pb[0] - t1, 1e-6) : 1;
  for (let j = 0; j < m; j++) {
    const x = arr ? a[j] : a, y = arr ? b[j] : b, d = (y - x) / h;
    let m0 = 0, m1 = 0;
    // (the slope at a key: none if what comes to it and what leaves it go opposite ways, or either is still; else between the two, and never more than thrice the gentler)
    if (pa) { const d0 = (x - (arr ? pa[1][j] : pa[1])) / ta; m0 = d0 * d <= 0 ? 0 : Math.sign(d0) * Math.min((Math.abs(d0) + Math.abs(d)) / 2, 3 * Math.abs(d0), 3 * Math.abs(d)); }
    if (pb) { const d1 = ((arr ? pb[1][j] : pb[1]) - y) / tb; m1 = d * d1 <= 0 ? 0 : Math.sign(d) * Math.min((Math.abs(d) + Math.abs(d1)) / 2, 3 * Math.abs(d), 3 * Math.abs(d1)); }
    const v = h00 * x + h10 * h * m0 + h01 * y + h11 * h * m1;
    if (!arr) return v;
    o[j] = v;
  }
  return o;
}

/** The keys of a pose: those with three numbers, and the two arms with where the hand is and the way the elbow goes. */
export const POSE_KEYS = ['hips', 'hipTurn', 'spine', 'chest', 'neck', 'head'];
export const ARM_KEYS = ['armL', 'armR'];
const BEND_AT_EASE = [0, -0.3, -1];

/** A pose of the shape above, made once, to keep one in or to write a mixed one into. */
export function makePose() {
  const p = {}; for (const k of POSE_KEYS) p[k] = [0, 0, 0];
  for (const k of ARM_KEYS) p[k] = { at: [0, 0, 0], bend: [0, 0, 0] };
  return p;
}

/** `src` kept in `dst` (both of the shape above; an arm with no `bend` is kept with the one the springs would give it). */
export function copyPose(dst, src) {
  for (const k of POSE_KEYS) { const s = src[k] ?? dst[k], d = dst[k]; d[0] = s[0]; d[1] = s[1] ?? 0; d[2] = s[2] ?? 0; }
  for (const k of ARM_KEYS) { const s = src[k], d = dst[k]; if (!s?.at) continue; const b = s.bend ?? BEND_AT_EASE; for (let j = 0; j < 3; j++) { d.at[j] = s.at[j]; d.bend[j] = b[j]; } }
  return dst;
}

/**
 * The wanted pose `W` drawn toward `from` by the share `k` (0: W as it is; 1: from), key by key; the answer written into
 * `out` (a pose of its own, made once with makePose) and W's keys pointed at it, so that whoever wrote W this frame
 * keeps what it wrote. `skip` (a Set of keys, or null): keys left as W has them.
 */
export function mixPose(W, from, k, out, skip = null) {
  if (k <= 0) return W;
  for (const key of POSE_KEYS) {
    if (skip?.has(key)) continue;
    const w = W[key] ?? from[key], f = from[key], o = out[key];
    for (let j = 0; j < 3; j++) o[j] = (w[j] ?? 0) + ((f[j] ?? 0) - (w[j] ?? 0)) * k;
    W[key] = o;
  }
  for (const key of ARM_KEYS) {
    if (skip?.has(key)) continue;
    const w = W[key], f = from[key], o = out[key]; if (!w?.at) continue;
    const wb = w.bend ?? BEND_AT_EASE;
    for (let j = 0; j < 3; j++) { o.at[j] = w.at[j] + (f.at[j] - w.at[j]) * k; o.bend[j] = wb[j] + (f.bend[j] - wb[j]) * k; }
    W[key] = o;
  }
  return W;
}

/**
 * The springs' stiffness as drawn, `cur`, carried toward what this frame asks, `want`: up over `up` seconds (at once if
 * `now`: a blow is a whip and must be one), down over `down` seconds. Taken all at once, a stiffness that falls lets
 * the pose coast past where it was going; one that rises jerks it from its first frame. 0 for either: as before, at once.
 */
export function easeSnap(cur, want, dt, up, down, now = false) {
  if (want >= cur) return now || up <= 0 ? want : cur + (want - cur) * Math.min(1, dt / up);
  return down <= 0 ? want : cur + (want - cur) * Math.min(1, dt / down);
}

/**
 * How much of its speed a body keeps at the share `u` of its way (Hyperion's `carried`): all of it until `holds`, then
 * less and less, gently, to `end` at the end (0 to 1 of the speed it had).
 */
export function carried(u, holds = 0.6, end = 0) {
  if (u <= holds) return 1;
  return 1 - (1 - end) * smooth01((u - holds) / Math.max(1 - holds, 1e-6));
}

/**
 * A heading `yaw` (radians) turned toward `want`: the share `rate * dt` of what is left, as a turn has always been
 * done here, but never more than `most` radians a second, and that share itself grown from nought over the first part
 * of the turn by `inK` (0 to 1). Gives back the new heading.
 */
export function turnToward(yaw, want, dt, rate, most = Infinity, inK = 1) {
  // (a rate of Infinity: all that is left, at once, but for the ceiling; and a frame of no time turns nothing)
  const share = rate === Infinity ? 1 : Math.min(1, dt * rate);
  let step = wrap(want - yaw) * share * clamp01(inK);
  const cap = most === Infinity ? Infinity : most * dt;
  if (step > cap) step = cap; else if (step < -cap) step = -cap;
  return yaw + step;
}

/** The share of a stroke made at `u` (0 to 1) by a part that sets off `lag` after the first and arrives as late. */
export function lagged(u, lag) { return smooth01((u - lag) / Math.max(1 - lag, 1e-6)); }

// ------------------------------------------------------------------------------------------------- passages
// "ajoute des animations de transition en général, pour fluidifier les animations" (2026-12-06). What one thing of a
// figure ends in is carried to what comes next along a passage, not faded: the hips set off first, the chest after
// them, the hands last, the head a little ahead of all (it looks before the body goes); the weight settles at its
// middle (the hips a little down, as a dancer takes a step between two figures); and an arm whose elbow must go from
// one side of it to the other is carried round on the sphere, never straight through, where it has no way to point
// and turns over in a frame. The length grows with how far the hands have to go, between a least and a most, so a
// near pose is handed over quickly and a far one is not snapped. Nothing here knows of a figure: Carmilla first, the
// others at his word.
//   makePassage   one of them, made once, to be begun and laid on a pose as often as wanted;
//   passageBegin  begun from a pose (what the figure was doing, kept), its length found from where the hands are now
//                 and where they were (`keys`: least, most, per metre of hand, settle m, lag of each part);
//   passageFrame  laid on the wanted pose W after whatever writes it this frame: W carried toward what it began from,
//                 each part by its own share; gives back how far down the hips are to be settled this frame (m). It
//                 puts arrays of its own in W's place (as mixPose does): the figure must write EVERY key of W each frame
//                 before it is laid, or a key left unwritten is carried on from the passage's own last frame;
//   mixBend       one way of an elbow drawn toward another on the sphere (what passageFrame does with each `bend`).

/** Keys of a passage: s at least and at most, s more for each metre the hands have to go, the settle (m), the lags. */
export const PASSAGE_KEYS = { least: 0.12, most: 0.22, per: 0.16, settle: 0.035, lag: { hips: 0, hipTurn: 0, spine: 0.08, chest: 0.15, neck: 0.05, head: -0.2, armL: 0.3, armR: 0.3 } };

/** One passage, made once. */
export function makePassage() { return { t: 9, long: 0, waited: false, from: makePose(), out: makePose(), keys: PASSAGE_KEYS }; }

/** What is left at `u` (0 to 1) of the share of a part whose lag is `g`: behind (g >= 0) it sets off at g and arrives
 * as late; ahead (g < 0) it is done by 1 + g. */
function leftOf(u, g) { return 1 - (g < 0 ? smooth01(u / (1 + g)) : lagged(u, g)); }

/** The passage begun from `from` (a pose of makePose's shape, or a wanted pose), toward whatever `to` will be written
 * (its hands only read, for the length: `to` may be null, and the length is then found from the first pose laid under
 * it that is not `from` itself). Begun while another runs, it begins from the pose as that one has it now, each part
 * where its own share has carried it, not from `from` as written. */
export function passageBegin(ps, from, to = null, keys = PASSAGE_KEYS) {
  if (ps.t < ps.long) {
    const u = Math.min(1, ps.t / Math.max(ps.long, 1e-6)), L = ps.keys.lag, f = ps.from;
    for (const key of POSE_KEYS) {
      const k = leftOf(u, L[key] ?? 0), w = from[key] ?? f[key], d = f[key];
      for (let j = 0; j < 3; j++) d[j] = (w[j] ?? 0) + (d[j] - (w[j] ?? 0)) * k;
    }
    for (const key of ARM_KEYS) {
      const w = from[key]; if (!w?.at) continue;
      const k = leftOf(u, L[key] ?? 0), d = f[key];
      for (let j = 0; j < 3; j++) d.at[j] = w.at[j] + (d.at[j] - w.at[j]) * k;
      mixBend(w.bend ?? BEND_AT_EASE, d.bend, k, d.bend);
    }
  } else copyPose(ps.from, from);
  ps.keys = keys; ps.t = 0; ps.waited = false;
  let far = 0;
  if (to) for (const k of ARM_KEYS) { const a = ps.from[k].at, b = to[k]?.at; if (b) far = Math.max(far, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
  ps.long = to ? Math.min(keys.most, keys.least + keys.per * far) : -1;
  return ps;
}

/** `a` (an elbow's way, 3 numbers) drawn toward `b` by `k` on the sphere: its length eased between the two, its way
 * turned through the arc between them; where the two are (nearly) opposite, round by way of `side` made at right angles
 * to `a` (default down and back, where an elbow goes when it has nowhere else): `a` to it over the first half, it to
 * `b` over the second. Written into `out`, which may be `a` or `b`; nothing is made. */
export function mixBend(a, b, k, out, side = BEND_AT_EASE) {
  const la = Math.hypot(a[0], a[1], a[2]) || 1, lb = Math.hypot(b[0], b[1], b[2]) || 1, l = la + (lb - la) * k;
  let px = a[0] / la, py = a[1] / la, pz = a[2] / la, qx = b[0] / lb, qy = b[1] / lb, qz = b[2] / lb, u = k;
  let c = px * qx + py * qy + pz * qz;
  if (c < -0.97) {
    // (the way between: `side` with what lies along `a` taken out; failing it, x, then y, the same)
    let d = side[0] * px + side[1] * py + side[2] * pz, mx = side[0] - d * px, my = side[1] - d * py, mz = side[2] - d * pz;
    let lm = Math.hypot(mx, my, mz);
    if (lm < 1e-3) { d = px; mx = 1 - d * px; my = -d * py; mz = -d * pz; lm = Math.hypot(mx, my, mz); }
    if (lm < 1e-3) { d = py; mx = -d * px; my = 1 - d * py; mz = -d * pz; lm = Math.hypot(mx, my, mz); }
    mx /= lm; my /= lm; mz /= lm;
    if (k < 0.5) { qx = mx; qy = my; qz = mz; u = k * 2; } else { px = mx; py = my; pz = mz; u = k * 2 - 1; }
    c = px * qx + py * qy + pz * qz;
  }
  c = Math.max(-1, Math.min(1, c));
  const th = Math.acos(c), s = Math.sin(th);
  const wa = s < 1e-4 ? 1 - u : Math.sin((1 - u) * th) / s, wb = s < 1e-4 ? u : Math.sin(u * th) / s;
  out[0] = (px * wa + qx * wb) * l; out[1] = (py * wa + qy * wb) * l; out[2] = (pz * wa + qz * wb) * l;
  return out;
}

/** The passage laid on W (after W is written this frame, every key of it): each part carried toward what it began from
 * by what is left of its own share (hips first, hands last, head ahead), the elbows on the sphere; `skip` keys left as
 * W has them. Gives back the hips' settle this frame (m, to be added to the figure's own sinking), 0 once it is over. */
export function passageFrame(ps, W, dt, skip = null) {
  // (begun with nothing to go to: its length found from the first pose laid under it; begun inside the figure's own
  // frame, W is still the pose it was begun from, and it is measured on the next frame instead)
  if (ps.long < 0) {
    let far = 0; for (const k of ARM_KEYS) { const a = ps.from[k].at, b = W[k]?.at; if (b) far = Math.max(far, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
    if (far < 1e-4 && !ps.waited) { ps.waited = true; return 0; }
    ps.long = Math.min(ps.keys.most, ps.keys.least + ps.keys.per * far);
  }
  if (ps.t >= ps.long) return 0;
  ps.t += dt;
  const u = Math.min(1, ps.t / Math.max(ps.long, 1e-6)), K = ps.keys, L = K.lag, f = ps.from, o = ps.out;
  for (const key of POSE_KEYS) {
    if (skip?.has(key)) continue;
    const k = leftOf(u, L[key] ?? 0); if (k <= 0) continue;
    const w = W[key] ?? f[key], fr = f[key], out = o[key];
    for (let j = 0; j < 3; j++) out[j] = (w[j] ?? 0) + ((fr[j] ?? 0) - (w[j] ?? 0)) * k;
    W[key] = out;
  }
  for (const key of ARM_KEYS) {
    if (skip?.has(key)) continue;
    const w = W[key]; if (!w?.at) continue;
    const k = leftOf(u, L[key] ?? 0); if (k <= 0) continue;
    const fr = f[key], out = o[key];
    for (let j = 0; j < 3; j++) out.at[j] = w.at[j] + (fr.at[j] - w.at[j]) * k;
    mixBend(w.bend ?? BEND_AT_EASE, fr.bend, k, out.bend);
    W[key] = out;
  }
  const s = Math.sin(Math.PI * u);
  return K.settle * s * s;
}

// ------------------------------------------------------------------------------------------------- authored passages
// A passage of its own between one thing and a known next, laid over the next thing's tell (asked of Carmilla: "ajoute
// des animations de transition en général", 2026-12-06; and of a before and after of them, "je vois pas trop la diff",
// 2026-12-06): not a fade from where the last left off, but a small motion with a beginning and an end, written by
// hand as keys of what is ADDED to each part over its length: the weight carried over and settled (the hips' place, how
// far they are let down), the chest turned on past where it is going and brought back, the head ahead, and each hand
// carried out on an arc where the straight way would take it through the body. Every key list begins and ends at
// nought, so that the thing under it is had whole at its two ends and nothing jumps. Nothing here knows of a figure.
//   makeAuthored   one, made once;
//   authoredBegin  begun with its keys ({ long: s, hips, hipTurn, spine, chest, neck, head: [[u, [x, y, z]], ...],
//                  armL, armR: the same, of where the hand is (m, as the figure faces), sunk: [[u, m], ...]});
//   authoredFrame  laid on the wanted pose W after whatever writes it this frame (and after any fade or passage), each
//                  part's offset read along its keys at the share made and added; arrays of its own put in W's place,
//                  as mixPose does; gives back how far down the hips are to be let this frame (m), 0 once it is over;
//   authoredEnd    ended where it stands (into a blow, or a thing that holds another).

/** One authored passage, made once. */
export function makeAuthored() { return { t: 9, long: 0, keys: null, out: makePose(), k: [0, 0, 0] }; }

/** Begun with `keys` (see above), over `long` s (or keys.long). */
export function authoredBegin(ap, keys, long = keys.long) { ap.keys = keys; ap.long = Math.max(long ?? 0, 1e-3); ap.t = 0; return ap; }

/** Ended at once. */
export function authoredEnd(ap) { ap.t = ap.long = 9; ap.keys = null; }

/** Whether it is running. */
export const authoredOn = (ap) => Boolean(ap.keys) && ap.t < ap.long;

/** Laid on W: each part with keys carried by what they add at the share made. Gives back the hips' settle (m). */
export function authoredFrame(ap, W, dt) {
  if (!ap.keys || ap.t >= ap.long) return 0;
  ap.t += dt;
  const u = Math.min(1, ap.t / ap.long), K = ap.keys, o = ap.out, k = ap.k;
  for (const key of POSE_KEYS) {
    const list = K[key]; if (!list) continue;
    flow(u, list, k); const w = W[key] ?? o[key], out = o[key];
    for (let j = 0; j < 3; j++) out[j] = (w[j] ?? 0) + k[j];
    W[key] = out;
  }
  for (const key of ARM_KEYS) {
    const list = K[key], w = W[key]; if (!list || !w?.at) continue;
    flow(u, list, k); const out = o[key], b = w.bend ?? BEND_AT_EASE;
    for (let j = 0; j < 3; j++) { out.at[j] = w.at[j] + k[j]; out.bend[j] = b[j]; }
    W[key] = out;
  }
  const settle = K.sunk ? flow(u, K.sunk) : 0;
  if (u >= 1) ap.keys = null;
  return settle;
}
