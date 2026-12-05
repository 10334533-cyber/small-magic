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
