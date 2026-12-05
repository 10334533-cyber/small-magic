// What stands in the meadow to be broken: a hamlet at the foot of the path. A keep with its forecourt by the ford,
// a cottage with its yard, garden and shed, a windmill on the pond's side, and the ruin of an abbey, its nave open
// to the sky, looked down from where the path begins. Further out across the stream, more of the same: two keeps
// on hills, two cottages and another mill. And west of it all, a golem of stone twenty-two metres high,
// standing still, facing the path: a thing to try the spells on.
//
// Each is built piece by piece, as it would be: stone laid in bond with its corners tied, a timber frame with panels
// between its posts, purlins from gable to gable with the roof laid on them, boards on joists. Every piece is a
// box; the builder welds each to what it touches, and the physics gives each weld the strength of what it carries
// (physics/structure.ts). So each comes down by what held it up.
//
// The meadow is made for them: the ground is levelled where each stands (PADS), lanes are worn from the path to
// their doors (LANES), their yards are trodden bare (YARDS) and the garden is sown (GARDENS). The meadow reads
// those when it is made; all four are in the meadow's own measures (x, z).
//
// Inside `plan` the measures are the physics' own: x east, y north (the meadow's z, the other way about), z up.
import { Builder, frame, len, lerp3, norm, qmul, sub } from './physics/builder.ts';
import { CITY, VALE } from './place.js';
import { CARS, LAMPS, LOTS, PLAN, STOREY } from './city.js';
import { LAND } from './vale.js';

const S2 = Math.SQRT1_2;
/** Where each stands (x, z). */
// (The Vale's are read from its file (vale.js): each a kind, a place, and how many quarter turns it is turned from how
// the meadow's stand (counted as the physics counts: x east, y north; a cottage's door, south unturned, is then east,
// north, west). Its level ground is turned with it.)
const TURNS = {}, KIND = {};
const PAD_OF = { keep: [6.4, 7.4, 6, 2.9], cottage: [9.5, 7.3, 5, 0.3], mill: [3.6, 4.2, 4, 0.4], abbey: [10.6, 5.6, 5, 0] };
if (VALE) for (const o of LAND.built) { TURNS[o.name] = o.rot; KIND[o.name] = o.kind; }
export const SITES = VALE ? Object.fromEntries(LAND.built.map((o) => [o.name, [o.x, o.z]])) : { keep: [-22, 17], cottage: [-10, 30], mill: [22.5, 20.5], abbey: [27, 42], golem: [-42, 46], keep2: [64, -62], cottage2: [-56, -20], mill2: [46, -28], cottage3: [-30, -62], keep3: [-82, -48] };
/** Ground made level: about (x, z), so far each way, easing back into the meadow over `fall`. Those of one group lie at one height. */
const valePads = () => LAND.built.map((o) => {
  const [hx, hz, fall, off] = PAD_OF[o.kind], k = o.rot, [dx, dz] = k === 1 ? [off, 0] : k === 2 ? [0, -off] : k === 3 ? [-off, 0] : [0, off];
  return { name: o.name, x: o.x + dx, z: o.z + dz, hx: k % 2 ? hz : hx, hz: k % 2 ? hx : hz, fall };
});
export const PADS = VALE ? valePads() : CITY ? [] : [
  { name: 'keep', group: 'west', x: -22, z: 19.9, hx: 6.4, hz: 7.4, fall: 4.5 },
  { name: 'cottage', group: 'west', x: -10, z: 30.3, hx: 9.5, hz: 7.3, fall: 5 },
  { name: 'mill', x: 22.5, z: 20.9, hx: 3.6, hz: 4.2, fall: 4 },
  { name: 'abbey', x: 27, z: 42, hx: 10.6, hz: 5.6, fall: 5 },
  { name: 'golem', x: -42, z: 46, hx: 7, hz: 7, fall: 6 },
  { name: 'keep2', x: 64, z: -59.1, hx: 6.4, hz: 7.4, fall: 6 },
  { name: 'cottage2', x: -56, z: -19.7, hx: 9.5, hz: 7.3, fall: 5 },
  { name: 'mill2', x: 46, z: -27.6, hx: 3.6, hz: 4.2, fall: 4 },
  { name: 'cottage3', x: -30, z: -61.7, hx: 9.5, hz: 7.3, fall: 5 },
  { name: 'keep3', x: -82, z: -45.1, hx: 6.4, hz: 7.4, fall: 6 },
];
/** Lanes, from the path to each door. */
export const LANES = CITY || VALE ? [] : [
  [[-0.8, 31], [-5, 32.6], [-10.6, 33.1]],
  [[-10.6, 33.3], [-17, 31.4], [-21.6, 28], [-22, 20.6]],
  [[-0.7, 29], [8, 30], [16, 27], [22.5, 23.6]],
  [[0, 36], [8, 40], [17.6, 42]],
];
/** Ground trodden bare (x0, z0, x1, z1), and ground sown with flowers. */
export const YARDS = CITY || VALE ? [] : [[-16, 32.7, -8, 35.3], [-26.4, 20.5, -17.6, 25.4], [20.6, 22.6, 24.4, 24.4]];
export const GARDENS = CITY || VALE ? [] : [[-7.5, 34.0, -2.6, 36.9]];

/**
 * The golem's bones: each a name, the bone it hangs from, and the point it turns about, in the golem's own measures
 * as it was built (x its front, y its left, z up from the ground under it). Its pieces are each given one (plan's
 * `golem.pieces`), and while it lives they go where their bone takes them (golem.js).
 */
export const GOLEM_BONES = [
  { name: 'root', parent: -1, pivot: [0, 0, 9.8] },
  { name: 'torso', parent: 0, pivot: [0, 0, 10.6] },
  { name: 'head', parent: 1, pivot: [0, 0, 19.2] },
  { name: 'upperL', parent: 1, pivot: [0, 5.9, 17.6] },
  { name: 'foreL', parent: 3, pivot: [0, 5.9, 11.3] },
  { name: 'upperR', parent: 1, pivot: [0, -5.9, 17.6] },
  { name: 'foreR', parent: 5, pivot: [0, -5.9, 11.3] },
  { name: 'thighL', parent: 0, pivot: [0, 2.4, 9.0] },
  { name: 'shinL', parent: 7, pivot: [0, 2.4, 4.8] },
  { name: 'thighR', parent: 0, pivot: [0, -2.4, 9.0] },
  { name: 'shinR', parent: 9, pivot: [0, -2.4, 4.8] },
];

export function plan(gnd, trees = [], parts = []) {
  const b = new Builder(11), R = b.random, floors = [], G = -0.19;
  let golem = null;

  /** A site: the means to build there, measured from its middle and from the level its walls start at. (G: where the bare ground is, a little lower.) */
  const site = (name) => {
    const [wx, wz] = SITES[name], pad = PADS.find((p) => p.name === name), base = gnd(wx, wz) + 0.15, O = [wx, -wz, base];
    // (turned so many quarters: every measure given from its middle is turned about it, and a piece that lies at a slant is turned too)
    const k = TURNS[name] ?? 0, tr = (x, y) => (k === 1 ? [-y, x] : k === 2 ? [-x, -y] : k === 3 ? [y, -x] : [x, y]);
    const turn = k ? [0, 0, Math.sin((k * Math.PI) / 4), Math.cos((k * Math.PI) / 4)] : null;
    b.group = name;
    // the level ground itself, for the physics: things set down on it stay; walls built on it are footed in it
    b.span('ground', [pad.x - Math.min(pad.hx, 9.9), -(pad.z + pad.hz), base + G - 3], [pad.x + Math.min(pad.hx, 9.9), -(pad.z - pad.hz), base + G], { fixed: true, role: 'ground' });
    const box = (mat, x0, y0, z0, x1, y1, z1, o = {}) => { const [ax, ay] = tr(x0, y0), [bx, by] = tr(x1, y1); return b.span(mat, [O[0] + Math.min(ax, bx), O[1] + Math.min(ay, by), O[2] + z0], [O[0] + Math.max(ax, bx), O[1] + Math.max(ay, by), O[2] + z1], o); };
    const at = (x, y, z) => { const [ax, ay] = tr(x, y); return [O[0] + ax, O[1] + ay, O[2] + z]; };
    /** What a building stands on: stone flags laid on the level ground, flush with its walls' feet. It is walked on.
     *  (Pieces like any other: they are mortared to the ground, to one another and to the walls on them, and can be
     *  broken up, thrown, and dropped into a hole. Nothing of a building is beyond breaking.) */
    const foot = (x0, y0, x1, y1, role = 'footing') => {
      const nx = Math.max(1, Math.round((x1 - x0) / 1.25)), ny = Math.max(1, Math.round((y1 - y0) / 1.25));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) box('stone', x0 + ((x1 - x0) * i) / nx, y0 + ((y1 - y0) * j) / ny, G, x0 + ((x1 - x0) * (i + 1)) / nx, y0 + ((y1 - y0) * (j + 1)) / ny, 0, { role }); { const [ax, ay] = tr(x0, y0), [bx, by] = tr(x1, y1); floors.push({ x0: wx + Math.min(ax, bx), x1: wx + Math.max(ax, bx), z0: wz - Math.max(ay, by), z1: wz - Math.min(ay, by), y: base }); } };
    return { O, box, at, foot, turn, k };
  };

  /** Stone laid in a square ring, each course breaking joint with the last and bonded at the corners. Openings: { wall: 'y-' | 'y+' | 'x-' | 'x+', c0, c1, w, t }
   * (from course c0 up to c1, w wide, centred t along the wall). Corner stones are quoins; the courses in `bands` are a different stone. */
  const ring = (s, { n, L = 1.0, courses, H = 0.5, z0 = 0, openings = [], bands = [], role = 'stone' }) => {
    const W = L / 2, S = n * L, c0 = S / 2 - W / 2;
    const lay = (c, wall, ta, tb, r) => {
      const side = wall[1] === '-' ? -1 : 1, za = z0 + c * H, zb = za + H;
      // what is left of this block once the openings in its wall are taken out of it
      let parts = [[ta, tb]];
      for (const o of openings) if (o.wall === wall && c >= o.c0 && c < o.c1) { const a = (o.t ?? 0) - o.w / 2, e = (o.t ?? 0) + o.w / 2; parts = parts.flatMap(([p, q]) => (e <= p || a >= q ? [[p, q]] : [[p, Math.min(q, a)], [Math.max(p, e), q]].filter(([u, v]) => v - u > 0.05))); }
      for (const [p, q] of parts) { if (wall[0] === 'y') s.box('stone', p, side * c0 - W / 2, za, q, side * c0 + W / 2, zb, { role: r }); else s.box('stone', side * c0 - W / 2, p, za, side * c0 + W / 2, q, zb, { role: r }); }
    };
    for (let c = 0; c < courses; c++) {
      const even = c % 2 === 0, r = bands.includes(c) ? 'band' : c === 0 && z0 === 0 ? 'base' : role;
      for (const sd of ['-', '+']) {
        // the walls that run the whole side this course (their end stones are the quoins), and those that fit between them
        for (let k = 0; k < n; k++) { const t = -S / 2 + L / 2 + k * L; lay(c, (even ? 'y' : 'x') + sd, t - L / 2, t + L / 2, (k === 0 || k === n - 1) && r === role ? 'quoin' : r); }
        for (let k = 0; k < n - 1; k++) { const t = -(S / 2 - W) + L / 2 + k * L; lay(c, (even ? 'x' : 'y') + sd, t - L / 2, t + L / 2, r); }
      }
    }
    return S;
  };

  /** A straight wall of bonded blocks. along: 'x' or 'y'; at: where its middle line is on the other; from, to: its ends. open: [{ a, b, c0, c1 }], holes in it.
   * reach(c): how far course c runs, for a wall that is broken off or comes to a gable. cope: the top course's stone. */
  const wall = (s, { along, at, from, to, thick, courses, H = 0.5, z0 = 0, L = 1.1, role = 'ashlar', open = [], reach = null, cope = null }) => {
    for (let c = 0; c < courses; c++) {
      const [ra, rb] = reach ? reach(c) : [from, to];
      if (rb - ra < 0.2) continue;
      let runs = [[ra, rb]];
      for (const o of open) if (c >= o.c0 && c < o.c1) runs = runs.flatMap(([p, q]) => (o.b <= p || o.a >= q ? [[p, q]] : [[p, Math.min(q, o.a)], [Math.max(p, o.b), q]].filter(([u, v]) => v - u > 0.05)));
      for (const [p, q] of runs) {
        // (cut at every L from a start that shifts each course, so no joint stands over another)
        const marks = [p]; for (let m = from + (c % 2 ? L / 2 : 0); m < q - 0.25; m += L) if (m > p + 0.25) marks.push(m); marks.push(q);
        for (let i = 0; i + 1 < marks.length; i++) { const r = cope && c === courses - 1 ? cope : role, za = z0 + c * H, zb = za + H; if (along === 'x') s.box('stone', marks[i], at - thick / 2, za, marks[i + 1], at + thick / 2, zb, { role: r }); else s.box('stone', at - thick / 2, marks[i], za, at + thick / 2, marks[i + 1], zb, { role: r }); }
      }
    }
  };

  /** A pitched roof with its ridge along one axis, from gable to gable. h: half the span, to the wall line. a0, a1: where the gables stand along the ridge. off: where
   * the ridge is across. z0: the top of the wall plate. stop: where the roof ends along the ridge (it overhangs the gables unless told). */
  const gable = (s, { h, a0, a1, z0, along = 'x', off = 0, wall: mat = 'plaster', over = 0.3, stop = null }) => {
    const n = Math.floor((h + 0.1 - 0.3) / 0.4 + 0.001) + 1, P = (a, c, z) => (along === 'x' ? [a, c + off, z] : [c + off, a, z]);
    const span = (m, aA, cA, zA, aB, cB, zB, o) => { const p = P(aA, cA, zA), q = P(aB, cB, zB); return s.box(m, p[0], p[1], p[2], q[0], q[1], q[2], o); };
    // the gables: stepped rows, each narrower than the last
    for (const a of [a0, a1]) for (let i = 0; i < n; i++) span(mat, a - 0.1, -(h + 0.1 - 0.4 * i), z0 + 0.4 * i, a + 0.1, h + 0.1 - 0.4 * i, z0 + 0.4 * (i + 1), { role: mat === 'plaster' ? 'gable' : 'cladding' });
    // purlins from gable to gable, one on each step, and the ridge on the peak
    const segs = Math.max(1, Math.round((a1 - a0) / 2.4)), cut = (k) => a0 - 0.1 + ((a1 - a0 + 0.2) * k) / segs;
    for (let k = 0; k < segs; k++) {
      for (let i = 1; i < n; i++) for (const e of [-1, 1]) span('timber', cut(k), e * (h + 0.3 - 0.4 * i) - 0.08, z0 + 0.4 * i, cut(k + 1), e * (h + 0.3 - 0.4 * i) + 0.08, z0 + 0.4 * i + 0.16, { role: 'purlin' });
      span('timber', cut(k), -0.08, z0 + 0.4 * n, cut(k + 1), 0.08, z0 + 0.4 * n + 0.16, { role: 'purlin' });
    }
    // Between the top of each side wall and the underside of the roof there is more than half a metre (the roof
    // rides on purlins that stand on the gables' steps), and the sky was seen through it under the eaves. It is
    // closed: a low run of wall on the plate, on the wall's outer face, clear of the lowest purlin behind it.
    { const m = Math.max(1, Math.round((a1 - a0) / 1.2)); for (const e of [-1, 1]) for (let k = 0; k < m; k++) span(mat, a0 + 0.1 + ((a1 - a0 - 0.2) * k) / m, e > 0 ? h : -(h + 0.1), z0, a0 + 0.1 + ((a1 - a0 - 0.2) * (k + 1)) / m, e > 0 ? h + 0.1 : -h, z0 + 0.42, { role: mat === 'plaster' ? 'gable' : 'cladding' }); }
    // the roof: slabs of tile laid on the slope, each nailed to the purlins under it
    const c0 = z0 + h + 0.58, t = 0.1, eave = h + 0.55, top = 0.06, rows = Math.max(1, Math.round(((eave - top) * Math.SQRT2) / 1.4)), dc = (eave - top) / rows;
    const r0 = a0 - over, r1 = stop ?? a1 + over, cols = Math.max(1, Math.round((r1 - r0) / 1.3)), da = (r1 - r0) / cols, tops = [];
    for (const e of [-1, 1]) for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const cA = eave - r * dc, cB = cA - dc, cm = (cA + cB) / 2, am = r0 + (k + 0.5) * da;
      const ang = ((along === 'x' ? -e : e) * Math.PI) / 4, rot = along === 'x' ? [Math.sin(ang / 2), 0, 0, Math.cos(ang / 2)] : [0, Math.sin(ang / 2), 0, Math.cos(ang / 2)];
      const size = along === 'x' ? [da, dc * Math.SQRT2, t] : [dc * Math.SQRT2, da, t];
      const id = b.box('tile', s.at(...P(am, e * (cm + (t / 2) * S2), c0 - cm + (t / 2) * S2)), size, { rot: s.turn ? qmul(s.turn, rot) : rot, role: (along === 'x') === (s.k % 2 === 0) ? 'tile' : 'tile-x', shade: R() });
      const aw = Math.min(a1, Math.max(a0, am));
      for (let i = 1; i < n; i++) { const c = h + 0.3 - 0.4 * i; if (c > cB - 0.06 && c < cA + 0.06) b.weldToAny(id, s.at(...P(aw, e * c, z0 + 0.4 * i + 0.1)), 0.02); }
      if (r === rows - 1) { b.weldToAny(id, s.at(...P(aw, 0, z0 + 0.4 * n + 0.1)), 0.02); tops.push([id, am, e]); }
    }
    // and a cap along the ridge, that ties the two slopes together
    for (let k = 0; k < cols; k++) {
      const cap = span('tile', r0 + k * da, -0.2, c0 + 0.03, r0 + (k + 1) * da, 0.2, c0 + 0.13, { role: 'ridge', manual: true });
      for (const [id, am, e] of tops) if (Math.abs(am - (r0 + (k + 0.5) * da)) < 0.01) b.weld(cap, id, s.at(...P(am, e * 0.12, c0 - 0.02)));
    }
  };

  // (in the city, none of the hamlet nor the golem: its towers in their place, buildCity below)
  if (!CITY) {
  // ============================================================================================================ the keep, and its forecourt
  const buildKeep = (name) => {
    const s = site(name), N = 26;
    s.foot(-3.3, -3.3, 3.3, 3.3);
    // six metres square and thirteen high: a door to the south, a window in each wall at two heights, and three bands of darker stone
    const openings = [{ wall: 'y-', c0: 0, c1: 5, w: 1.0 }];
    for (const c of [9, 17]) for (const sd of ['-', '+']) { openings.push({ wall: 'y' + sd, c0: c, c1: c + 2, w: 1.0 }); openings.push({ wall: 'x' + sd, c0: c + 1, c1: c + 3, w: 1.0 }); }
    ring(s, { n: 6, courses: N, openings, bands: [8, 16, 23] });
    s.box('board', -0.5, -2.62, 0, 0.5, -2.54, 2.5, { role: 'door' });
    // three floors of boards on joists; the highest is the roof
    for (const z of [4.5, 8.5, 12.5]) {
      for (const y of [-2, -1, 0, 1, 2]) s.box('timber', -2.5, y - 0.1, z - 0.2, 2.5, y + 0.1, z, { role: 'joist' });
      for (let k = 0; k < 5; k++) s.box('board', -2.5, -2.5 + k, z, 2.5, -1.5 + k, z + 0.07, { role: 'floor' });
    }
    // the parapet stands out from the wall on a ring of its own, and is battlemented
    ring(s, { n: 7, courses: 2, z0: 12.0, role: 'band' });
    for (const e of [-1, 1]) { for (const t of [-3, -1, 1, 3]) s.box('stone', t - 0.5, e * 3.25 - 0.25, 13.0, t + 0.5, e * 3.25 + 0.25, 13.7, { role: 'quoin' }); for (const t of [-2, 0, 2]) s.box('stone', e * 3.25 - 0.25, t - 0.5, 13.0, e * 3.25 + 0.25, t + 0.5, 13.7, { role: 'quoin' }); }
    // a pole on the roof, with a long banner
    for (let k = 0; k < 5; k++) s.box('timber', 1.9, 1.9, 12.57 + 0.9 * k, 2.04, 2.04, 13.47 + 0.9 * k, { role: 'pole' });
    s.box('board', -0.3, 1.94, 15.4, 1.9, 2.0, 16.9, { role: 'banner' });
    // the forecourt: a low wall round it on three sides, coped, with piers at the gate
    for (const e of [-1, 1]) {
      wall(s, { along: 'y', at: e * 5, from: -9.25, to: -3.0, thick: 0.5, courses: 3, z0: G, L: 1.0, role: 'stone', cope: 'band' });
      wall(s, { along: 'x', at: -3.25, from: e < 0 ? -4.75 : 3.3, to: e < 0 ? -3.3 : 4.75, thick: 0.5, courses: 3, z0: G, L: 1.0, role: 'stone', cope: 'band' });
      wall(s, { along: 'x', at: -9, from: e < 0 ? -4.75 : 2.2, to: e < 0 ? -2.2 : 4.75, thick: 0.5, courses: 3, z0: G, L: 1.0, role: 'stone', cope: 'band' });
      for (let c = 0; c < 5; c++) s.box('stone', e * 1.7 - 0.5, -9.35, G + 0.5 * c, e * 1.7 + 0.5, -8.65, G + 0.5 * c + 0.5, { role: c === 4 ? 'band' : 'quoin' });
      s.box('stone', e * 1.7 - 0.3, -9.2, G + 2.5, e * 1.7 + 0.3, -8.8, G + 2.9, { role: 'quoin' });
    }
    // set down in it: a rack of barrels and a stack of crates
    for (const [x, y, z] of [[-4.2, -5.2, 0], [-4.2, -4.4, 0], [-4.15, -4.8, 0.9]]) s.box('board', x, y, G + z, x + 0.65, y + 0.65, G + z + 0.9, { role: 'barrel', manual: true });
    for (const [x, y, z] of [[3.4, -4.6, 0], [3.5, -5.5, 0], [3.45, -5.0, 0.75]]) s.box('board', x, y, G + z, x + 0.75, y + 0.75, G + z + 0.75, { role: 'crate', manual: true });
  };
  if (!VALE) { buildKeep('keep'); buildKeep('keep2'); buildKeep('keep3'); }

  // ============================================================================================================ the cottage: its yard, shed and garden
  const buildCottage = (name) => {
    const s = site(name);
    s.foot(-3.9, -2.7, 3.9, 2.7);
    // a low wall of stone all round, that the frame stands on
    for (const e of [-1, 1]) { for (let k = 0; k < 6; k++) s.box('stone', -3.75 + 1.25 * k, e * 2.4 - 0.15, 0, -2.5 + 1.25 * k, e * 2.4 + 0.15, 0.6, { role: 'base' }); for (let k = 0; k < 4; k++) s.box('stone', e * 3.6 - (e > 0 ? 0.15 : 0.1), -2.25 + 1.125 * k, 0, e * 3.6 + (e > 0 ? 0.1 : 0.15), -1.125 + 1.125 * k, 0.6, { role: 'base' }); }
    // the frame: posts, a rail half way up, and the plate along the top
    const post = (x, y) => s.box('timber', x - 0.1, y - 0.1, 0.6, x + 0.1, y + 0.1, 3.0, { role: 'post' });
    for (const e of [-1, 1]) { for (let k = 0; k <= 6; k++) post(-3.6 + 1.2 * k, e * 2.4); for (let k = 1; k <= 3; k++) post(e * 3.6, -2.4 + 1.2 * k); }
    for (const e of [-1, 1]) { for (const [xa, xb] of [[-3.7, 0], [0, 3.7]]) s.box('timber', xa, e * 2.4 - 0.1, 3.0, xb, e * 2.4 + 0.1, 3.2, { role: 'plate' }); s.box('timber', e * 3.6 - 0.1, -2.3, 3.0, e * 3.6 + 0.1, 2.3, 3.2, { role: 'plate' }); }
    // between the posts: plaster below the rail and above it; a door in one bay; in some a window, with shutters, a bar down its middle and a light behind
    const bay = (face, k, kind) => {
      const long = face[0] === 'y', e = face[1] === '-' ? -1 : 1, a0 = (long ? -3.6 : -2.4) + 1.2 * k + 0.1, a1 = a0 + 1.0, w = long ? 2.4 : 3.6;
      const put = (mat, za, zb, half, role, aA = a0, aB = a1, in0 = 0) => (long ? s.box(mat, aA, e * (w - in0) - half, za, aB, e * (w - in0) + half, zb, { role }) : s.box(mat, e * (w - in0) - half, aA, za, e * (w - in0) + half, aB, zb, { role }));
      put('timber', 1.8, 1.95, 0.1, 'rail');
      if (kind === 'door') put('board', 0.6, 1.8, 0.04, 'door'); else put('plaster', 0.6, 1.8, 0.07, 'panel');
      if (kind === 'window') { put('plaster', 1.95, 2.2, 0.07, 'panel'); put('plaster', 2.8, 3.0, 0.07, 'panel'); put('timber', 2.2, 2.8, 0.04, 'bar', (a0 + a1) / 2 - 0.04, (a0 + a1) / 2 + 0.04); put('board', 2.2, 2.8, 0.03, 'shutter', a0, a0 + 0.22); put('board', 2.2, 2.8, 0.03, 'shutter', a1 - 0.22, a1); put('board', 2.2, 2.8, 0.015, 'pane', a0 + 0.22, a1 - 0.22, 0.06); }
      else put('plaster', 1.95, 3.0, 0.07, 'panel');
    };
    for (let k = 0; k < 6; k++) { bay('y-', k, k === 2 ? 'door' : k === 0 || k === 4 ? 'window' : 'wall'); bay('y+', k, k === 1 || k === 4 ? 'window' : 'wall'); }
    for (let k = 0; k < 4; k++) { bay('x-', k, k === 1 ? 'window' : 'wall'); bay('x+', k, 'wall'); }
    // the roof; it stops short at the east end, where the chimney stands against the gable
    gable(s, { h: 2.4, a0: -3.6, a1: 3.6, z0: 3.2, stop: 3.68 });
    for (let c = 0; c < 15; c++) for (const [ya, yb] of c % 2 ? [[-0.4, 0], [0, 0.4]] : [[-0.4, 0.4]]) s.box('brick', 3.7, ya, c * 0.5, 4.4, yb, (c + 1) * 0.5, { role: 'chimney' });
    s.box('stone', 3.62, -0.48, 7.5, 4.48, 0.48, 7.68, { role: 'cap' });

    // --- the shed, west of it: boarded, with a roof of its own ---
    {
      const xa = -8.5, xb = -5.6, yc = 0.6, h = 1.4, top = 2.0;
      for (const x of [xa, xb]) for (const e of [-1, 1]) s.box('timber', x - 0.08, yc + e * h - 0.08, G, x + 0.08, yc + e * h + 0.08, top, { role: 'post' });
      const n = 5, w = (xb - xa - 0.16) / n;
      for (let k = 0; k < n; k++) { const a0 = xa + 0.08 + k * w; s.box('board', a0, yc + h - 0.04, G, a0 + w, yc + h + 0.04, top, { role: 'cladding', shade: R() }); if (k !== 2) s.box('board', a0, yc - h - 0.04, G, a0 + w, yc - h + 0.04, top, { role: 'cladding', shade: R() }); else s.box('board', a0, yc - h - 0.04, 1.75, a0 + w, yc - h + 0.04, top, { role: 'cladding', shade: R() }); }
      const m = 5, v = (2 * h - 0.16) / m;
      for (const x of [xa, xb]) for (let k = 0; k < m; k++) s.box('board', x - 0.04, yc - h + 0.08 + k * v, G, x + 0.04, yc - h + 0.08 + (k + 1) * v, top, { role: 'cladding', shade: R() });
      gable(s, { h, a0: xa, a1: xb, z0: top, off: yc, wall: 'board', over: 0.25 });
    }

    // --- the yard: things that are only set down, and go where they are sent ---
    const loose = (mat, x0, y0, z0, x1, y1, z1, role) => s.box(mat, x0, y0, G + z0, x1, y1, G + z1, { role, manual: true });
    for (const [x, y, z] of [[0.3, -4.0, 0], [1.1, -4.0, 0], [0.7, -3.95, 0.7], [0.2, -4.85, 0]]) loose('board', x, y, z, x + 0.7, y + 0.7, z + 0.7, 'crate');
    for (const [x, y] of [[-3.4, -3.5], [-2.7, -3.6], [-3.1, -4.3]]) loose('board', x, y, 0, x + 0.6, y + 0.6, 0.9, 'barrel');
    // hay, stacked against the shed
    for (const [x, y, z] of [[-8.3, -2.4, 0], [-7.1, -2.4, 0], [-8.3, -1.7, 0], [-7.1, -1.7, 0], [-7.7, -2.4, 0.55], [-7.7, -1.7, 0.55], [-7.7, -2.05, 1.1]]) loose('board', x, y, z, x + 1.15, y + 0.65, z + 0.55, 'hay');
    // a well: a kerb of stone, two posts, a beam, and a little roof of boards
    for (const c of [0, 1]) for (const e of [-1, 1]) { s.box('stone', -6.3, -5.0 + e * 0.55 - 0.15, G + c * 0.35, -4.9, -5.0 + e * 0.55 + 0.15, G + (c + 1) * 0.35, { role: 'kerb' }); s.box('stone', -5.6 + e * 0.55 - 0.15, -5.4, G + c * 0.35, -5.6 + e * 0.55 + 0.15, -4.6, G + (c + 1) * 0.35, { role: 'kerb' }); }
    for (const e of [-1, 1]) s.box('timber', -5.6 + e * 0.55 - 0.07, -5.07, G + 0.7, -5.6 + e * 0.55 + 0.07, -4.93, G + 2.3, { role: 'post' });
    s.box('timber', -6.3, -5.07, G + 2.3, -4.9, -4.93, G + 2.44, { role: 'beam' });
    for (const e of [-1, 1]) s.box('board', -6.4, -5.0 + (e < 0 ? -0.6 : 0), G + 2.44, -4.8, -5.0 + (e < 0 ? 0 : 0.6), G + 2.5, { role: 'floor' });
    // the garden: a fence of posts and two rails round it, with a gap for the gate
    {
      const x0 = 2.4, x1 = 7.5, y0 = -7.0, y1 = -3.9, posts = [];
      for (let x = x0; x <= x1 + 0.01; x += 1.7) { posts.push([x, y0]); posts.push([x, y1]); }
      for (let y = y0 + 1.55; y < y1 - 0.5; y += 1.55) { posts.push([x0, y]); posts.push([x1, y]); }
      for (const [x, y] of posts) s.box('timber', x - 0.06, y - 0.06, G, x + 0.06, y + 0.06, G + 1.0, { role: 'pole' });
      for (const z of [0.4, 0.8]) {
        for (let x = x0; x < x1 - 0.1; x += 1.7) { s.box('timber', x + 0.06, y0 - 0.03, G + z, x + 1.64, y0 + 0.03, G + z + 0.08, { role: 'pole' }); if (Math.abs(x - 4.1) > 0.1) s.box('timber', x + 0.06, y1 - 0.03, G + z, x + 1.64, y1 + 0.03, G + z + 0.08, { role: 'pole' }); }
        for (let y = y0; y < y1 - 0.1; y += 1.55) for (const x of [x0, x1]) s.box('timber', x - 0.03, y + 0.06, G + z, x + 0.03, y + 1.49, G + z + 0.08, { role: 'pole' });
      }
    }
  };
  if (!VALE) { buildCottage('cottage'); buildCottage('cottage2'); buildCottage('cottage3'); }

  // ============================================================================================================ the windmill
  const buildMill = (name) => {
    const s = site(name), H = 0.5;
    s.foot(-2.3, -2.3, 2.3, 2.3);
    // a base of stone five courses high, with a door in it
    ring(s, { n: 5, L: 0.8, courses: 5, H, openings: [{ wall: 'y-', c0: 0, c1: 4, w: 0.8 }], bands: [4] });
    s.box('board', -0.4, -1.72, 0, 0.4, -1.64, 2.0, { role: 'door' });
    for (let k = 0; k < 5; k++) s.box('board', -2.0, -2.0 + 0.8 * k, 2.5, 2.0, -1.2 + 0.8 * k, 2.6, { role: 'floor' });
    // three storeys of boarded frame, each a little narrower than the one under it
    let z = 2.6;
    for (let j = 0; j < 3; j++) {
      const hw = 1.9 - 0.25 * j, top = z + 2.1;
      for (const ex of [-1, 1]) for (const ey of [-1, 1]) s.box('timber', ex * (hw - 0.1) - 0.1, ey * (hw - 0.1) - 0.1, z, ex * (hw - 0.1) + 0.1, ey * (hw - 0.1) + 0.1, top, { role: 'post' });
      const span = 2 * hw - 0.4, n = Math.round(span / 0.55), w = span / n;
      for (const e of [-1, 1]) for (let k = 0; k < n; k++) {
        const a0 = -hw + 0.2 + k * w, a1 = a0 + w, window = j === 1 && k === Math.floor(n / 2);
        for (const [za, zb] of window && e < 0 ? [[z, z + 0.8], [z + 1.5, top]] : [[z, top]]) s.box('board', a0, e * (hw - 0.1) - 0.04, za, a1, e * (hw - 0.1) + 0.04, zb, { role: 'cladding', shade: R() });
        for (const [za, zb] of window ? [[z, z + 0.8], [z + 1.5, top]] : [[z, top]]) s.box('board', e * (hw - 0.1) - 0.04, a0, za, e * (hw - 0.1) + 0.04, a1, zb, { role: 'cladding', shade: R() });
      }
      for (let k = 0; k < 4; k++) s.box('board', -hw, -hw + (hw / 2) * k, top, hw, -hw + (hw / 2) * (k + 1), top + 0.1, { role: 'floor' });
      z = top + 0.1;
    }
    // the cap: a roof with its ridge running back from the sails
    gable(s, { h: 1.3, a0: -1.3, a1: 1.3, z0: z, along: 'y', wall: 'board', over: 0.3 });
    // the sails: a shaft out of the front gable, a hub, four arms and the cloth on each
    const zc = z + 0.65, y0 = -2.75, y1 = -2.63;
    s.box('timber', -0.15, -2.55, zc - 0.15, 0.15, -1.4, zc + 0.15, { role: 'shaft' });
    s.box('timber', -0.28, -2.82, zc - 0.28, 0.28, -2.55, zc + 0.28, { role: 'hub' });
    for (let k = 0; k < 5; k++) {
      s.box('timber', -0.08, y0, zc + 0.28 + k, 0.08, y1, zc + 1.28 + k, { role: 'spar' }); s.box('timber', -0.08, y0, zc - 1.28 - k, 0.08, y1, zc - 0.28 - k, { role: 'spar' });
      s.box('timber', 0.28 + k, y0, zc - 0.08, 1.28 + k, y1, zc + 0.08, { role: 'spar' }); s.box('timber', -1.28 - k, y0, zc - 0.08, -0.28 - k, y1, zc + 0.08, { role: 'spar' });
    }
    for (let k = 0; k < 3; k++) {
      s.box('board', 0.08, -2.73, zc + 1.0 + 1.4 * k, 1.15, -2.65, zc + 2.4 + 1.4 * k, { role: 'sail' }); s.box('board', -1.15, -2.73, zc - 2.4 - 1.4 * k, -0.08, -2.65, zc - 1.0 - 1.4 * k, { role: 'sail' });
      s.box('board', 1.0 + 1.4 * k, -2.73, zc - 1.15, 2.4 + 1.4 * k, -2.65, zc - 0.08, { role: 'sail' }); s.box('board', -2.4 - 1.4 * k, -2.73, zc + 0.08, -1.0 - 1.4 * k, -2.65, zc + 1.15, { role: 'sail' });
    }
    // sacks of flour by the door
    for (const [x, y, z] of [[1.0, -3.3, 0], [1.75, -3.25, 0], [1.35, -3.3, 0.42], [-2.2, -3.1, 0]]) s.box('board', x, y, G + z, x + 0.7, y + 0.5, G + z + 0.42, { role: 'sack', manual: true });
  };
  if (!VALE) { buildMill('mill'); buildMill('mill2'); }

  // ============================================================================================================ the abbey, what is left of it
  const buildAbbey = (name) => {
    const s = site(name);
    s.foot(-9.6, -4.75, 9.95, 4.75, 'paving');
    // The nave: two rows of five columns (a foot, six drums, a head), each row carrying an arcade: from each head the stones step out to either side
    // until they meet over the bay. The far row stands whole, with what is left of the wall above it; the near row is broken down toward the east.
    const XS = [-6.4, -3.2, 0, 3.2, 6.4];
    const arcade = (y, drums) => {
      XS.forEach((x, i) => {
        s.box('stone', x - 0.5, y - 0.5, 0, x + 0.5, y + 0.5, 0.3, { role: 'foot' });
        for (let k = 0; k < drums[i]; k++) s.box('stone', x - 0.35, y - 0.35, 0.3 + 0.8 * k, x + 0.35, y + 0.35, 1.1 + 0.8 * k, { role: 'drum' });
        if (drums[i] < 6) return;
        s.box('stone', x - 0.5, y - 0.5, 5.1, x + 0.5, y + 0.5, 5.4, { role: 'foot' });
        s.box('stone', x - 0.7, y - 0.3, 5.4, x + 0.7, y + 0.3, 5.9, { role: 'ashlar' });
        for (const e of [-1, 1]) { s.box('stone', e < 0 ? x - 1.1 : x, y - 0.3, 5.9, e < 0 ? x : x + 1.1, y + 0.3, 6.4, { role: 'ashlar' }); s.box('stone', e < 0 ? x - 1.1 : x, y - 0.3, 6.4, e < 0 ? x : x + 1.1, y + 0.3, 6.9, { role: 'band' }); }
        // the stone that closes the bay, where the next column stands to share it; and at the east end, the last reach to the wall
        if (i < 4 && drums[i + 1] === 6) s.box('stone', x + 1.1, y - 0.3, 6.4, x + 2.1, y + 0.3, 6.9, { role: 'quoin' });
        if (i === 4) s.box('stone', x + 1.1, y - 0.3, 6.4, 8.6, y + 0.3, 6.9, { role: 'band' });
      });
    };
    arcade(2.6, [6, 6, 6, 6, 6]);
    arcade(-2.6, [6, 6, 6, 4, 2]);
    wall(s, { along: 'x', at: 2.6, from: -7.5, to: 8.6, thick: 0.6, courses: 4, z0: 6.9, open: [-4.8, -1.6, 1.6, 4.8].map((x) => ({ a: x - 0.45, b: x + 0.45, c0: 0, c1: 3 })), reach: (c) => (c < 2 ? [-7.5, 8.6] : c === 2 ? [-5.2, 8.6] : [-0.9, 8.6]) });
    // the east wall: eleven metres to its broken gable, with the great window in it (pointed, two bars of stone up it and one across) and a lancet either side
    wall(s, {
      along: 'y', at: 8.95, from: -4.4, to: 4.4, thick: 0.7, courses: 22,
      open: [{ a: -1.65, b: 1.65, c0: 4, c1: 15 }, { a: -1.1, b: 1.1, c0: 15, c1: 16 }, { a: -0.55, b: 0.55, c0: 16, c1: 17 }, { a: 2.72, b: 3.28, c0: 5, c1: 12 }, { a: -3.28, b: -2.72, c0: 5, c1: 12 }],
      reach: (c) => { const half = c < 16 ? 4.4 : 4.4 - 0.62 * (c - 15); return c < 19 ? [-half, half] : [-half, half * 0.25]; },
    });
    for (const e of [-1, 1]) for (let k = 0; k < 5; k++) s.box('stone', 8.78, e * 0.55 - 0.12, 2.0 + k, 9.12, e * 0.55 + 0.12, 3.0 + k, { role: 'drum' });
    for (const [ya, yb] of [[-1.65, -0.55], [-0.55, 0.55], [0.55, 1.65]]) s.box('stone', 8.78, ya, 7.0, 9.12, yb, 7.5, { role: 'quoin' });
    // buttresses against it outside, and an altar before it inside
    for (const e of [-1, 1]) wall(s, { along: 'x', at: e * 3.6, from: 9.3, to: 9.9, thick: 0.7, courses: 14, L: 2, reach: (c) => (c < 10 ? [9.3, 9.9] : [9.3, 9.62]), cope: 'band' });
    for (const e of [-1, 1]) s.box('stone', 7.0, e * 0.6 - 0.2, 0, 7.5, e * 0.6 + 0.2, 0.9, { role: 'ashlar' });
    s.box('stone', 6.8, -1.0, 0.9, 7.7, 1.0, 1.1, { role: 'quoin' });
    // the west front: only the foot of it, and the doorway
    wall(s, { along: 'y', at: -8.95, from: -4.4, to: 4.4, thick: 0.7, courses: 7, open: [{ a: -0.9, b: 0.9, c0: 0, c1: 6 }], reach: (c) => (c < 3 ? [-4.4, 4.4] : [-4.4, 3.6 - (c - 3) * 1.25]) });
    // and what has already fallen lies about
    for (const [x, y, w] of [[2.4, -3.4, 0.7], [3.9, -1.3, 0.7], [5.3, -3.6, 0.7], [1.0, -0.6, 1.1], [5.6, -0.9, 0.7], [-2.2, -0.4, 2], [4.4, -4.3, 0.7], [7.0, -3.0, 1.1]]) s.box('stone', x, y, 0, x + (w > 1.5 ? 1.4 : 0.7), y + (w > 1.5 ? 0.6 : 0.7), w > 1.5 ? 0.5 : w > 1 ? 0.5 : 0.8, { role: w > 1.5 ? 'ashlar' : 'drum', manual: true });
  };
  if (!VALE) buildAbbey('abbey');

  // ============================================================================================================ the golem
  // A golem of dressed stone some twenty-three metres high, with the long arms of an ape, so that its fists can come
  // down on the ground before it. It is laid like everything else here, course on course, each course split the other
  // way from the one under it so that no joint runs through two, and welded where it touches; so it stands by what
  // holds it up, and comes apart by what breaks. Feet with toes, shins with greaves and knee-caps, thighs, a pelvis
  // with a belt of stone, a waist and a broad chest with plates on it and a glowing core in its breast, a ridge down
  // its back, shoulders with pauldrons, upper arms, elbows, forearms, fists with fingers and a thumb, a neck, and a
  // head with a brow, a jaw, horns and two red eyes. It faces east (x here is its front).
  //
  // Every piece is written down with the part of the body it belongs to (GOLEM_BONES), so that the golem can be moved
  // (golem.js): while it lives its pieces are carried by its bones; what is broken off it is the physics' again.
  // (taken out of the meadow, at the word of whoever the game is for: it is built only where it is asked for by name, ?golem)
  if (!VALE && (() => { try { return new URLSearchParams(location.search).has('golem'); } catch { return false; } })()) {
    const s = site('golem');
    s.foot(-3.4, -5, 3.6, 5);
    let bone = 0;
    const pieces = [];
    const put = (mat, x0, y0, z0, x1, y1, z1, role = 'golem') => { const id = s.box(mat, x0, y0, z0, x1, y1, z1, { role }); pieces.push([id, bone]); return id; };
    /** Where a course is split along one way: n pieces; or, offset, half a piece at each end and n - 1 whole between, so its joints fall over the middles of those below. */
    const cuts = (a, b, n, off) => { const w = (b - a) / n, out = [a]; if (off && n > 1) { for (let i = 0; i < n; i++) out.push(a + w * (i + 0.5)); out[out.length - 1] = b; } else for (let i = 1; i <= n; i++) out.push(a + w * i); return out; };
    /** A mass of it in nz courses from z0 to z1, each split nx by ny, every other course offset one way and then the other, so the joints never line up. */
    const courses = (x0, x1, y0, y1, z0, z1, nx, ny, nz, role = 'golem') => {
      for (let k = 0; k < nz; k++) {
        const xs = cuts(x0, x1, nx, k % 2 === 1), ys = cuts(y0, y1, ny, k % 2 === 0 && nz > 1), az = z0 + ((z1 - z0) * k) / nz, bz = z0 + ((z1 - z0) * (k + 1)) / nz;
        for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) put('stone', xs[i], ys[j], az, xs[i + 1], ys[j + 1], bz, role);
      }
    };
    const B = GOLEM_BONES.reduce((o, b, i) => ((o[b.name] = i), o), {});
    for (const e of [1, -1]) {
      const side = e > 0 ? 'L' : 'R', Y = (a, b) => (e > 0 ? [a, b] : [-b, -a]);
      // the leg below the knee, and the foot: a heel, three toes, a shin in four courses, a greave down its front, a knee-cap
      bone = B['shin' + side];
      { const [a, b] = Y(0.8, 4.0); put('stone', -1.6, a, 0, 1.2, b, 1.0, 'golem-dark'); const w = (b - a) / 3; for (let t = 0; t < 3; t++) put('stone', 1.2, a + w * t + 0.04, 0, 3.4 - (t === 1 ? 0 : 0.35), a + w * (t + 1) - 0.04, 0.85, 'golem-dark'); }
      { const [a, b] = Y(1.0, 3.8); courses(-1.2, 1.2, a, b, 1.0, 4.8, 2, 3, 4); put('stone', 1.2, a + 0.25, 1.4, 1.55, b - 0.25, 3.1, 'golem-light'); put('stone', 1.2, a + 0.25, 3.1, 1.55, b - 0.25, 4.6, 'golem-light'); put('stone', 1.4, a + 0.5, 4.6, 2.0, b - 0.5, 5.5, 'golem-light'); }
      // the thigh
      bone = B['thigh' + side];
      { const [a, b] = Y(0.9, 3.9); courses(-1.4, 1.4, a, b, 4.8, 9.0, 3, 2, 4); }
    }
    // the pelvis, and a belt of stone round it
    bone = B.root;
    courses(-2.2, 2.2, -4.3, 4.3, 9.0, 10.6, 3, 6, 1, 'golem-dark');
    for (const y of [-3.6, -1.2, 1.2]) put('stone', 2.2, y, 9.3, 2.55, y + 2.4, 10.3, 'golem-light');
    // the waist, the chest, the core in its breast with plates about it, and the ridge down its back
    bone = B.torso;
    courses(-1.8, 1.8, -3.0, 3.0, 10.6, 12.6, 2, 4, 2);
    put('stone', 1.8, -2.4, 10.9, 2.15, -0.1, 12.4, 'golem-light'); put('stone', 1.8, 0.1, 10.9, 2.15, 2.4, 12.4, 'golem-light');
    courses(-2.4, 2.4, -4.2, 4.2, 12.6, 17.0, 3, 6, 4);
    put('stone', 2.4, -1.4, 13.7, 2.75, 1.4, 15.9, 'golem-dark');
    put('board', 2.75, -0.9, 14.0, 2.95, 0.9, 15.6, 'core');
    for (const [a, b] of [[-4.0, -1.5], [1.5, 4.0]]) { put('stone', 2.4, a, 13.0, 2.8, b, 14.8, 'golem-light'); put('stone', 2.4, a, 14.9, 2.8, b, 16.6, 'golem-light'); }
    for (let z = 12.7; z < 16.8; z += 1.1) put('stone', -2.95, -0.45, z, -2.4, 0.45, z + 1.0, 'golem-dark');
    // the shoulders, and the neck
    courses(-2.6, 2.6, -6.4, 6.4, 17.0, 18.2, 3, 8, 1, 'golem-light');
    courses(-1.0, 1.0, -1.0, 1.0, 18.2, 19.0, 2, 2, 1, 'golem-dark');
    for (const e of [1, -1]) {
      const side = e > 0 ? 'L' : 'R', Y = (a, b) => (e > 0 ? [a, b] : [-b, -a]);
      // a pauldron over the shoulder
      { const [a, b] = Y(4.4, 7.3); courses(-1.9, 1.9, a, b, 18.2, 19.0, 2, 2, 1, 'golem-light'); const [c, d] = Y(4.9, 6.8); put('stone', -1.3, c, 19.0, 1.3, d, 19.5, 'golem-dark'); }
      // the upper arm, five courses, and the elbow
      bone = B['upper' + side];
      { const [a, b] = Y(4.9, 6.9); courses(-1.1, 1.1, a, b, 11.6, 17.0, 2, 2, 5); const [c, d] = Y(4.75, 7.05); put('stone', -1.25, c, 11.0, 1.25, d, 11.6, 'golem-dark'); }
      // the forearm, widening to the wrist; the fist; four fingers along its front and a thumb on its inside
      bone = B['fore' + side];
      { const [a, b] = Y(4.7, 7.1); courses(-1.3, 1.3, a, b, 4.6, 11.0, 2, 2, 5); }
      { const [a, b] = Y(4.4, 7.4); courses(-1.7, 1.7, a, b, 2.6, 4.6, 2, 2, 2, 'golem-dark'); const w = (b - a) / 4; for (let f = 0; f < 4; f++) put('stone', 1.7, a + w * f + 0.05, 2.4, 2.35, a + w * (f + 1) - 0.05, 4.1, 'golem-dark'); const [c, d] = Y(4.0, 4.4); put('stone', 0.2, c, 2.9, 1.5, d, 4.3, 'golem-dark'); }
      bone = B.torso;
    }
    // the head: two courses, a jaw, a brow over the eyes, and horns
    bone = B.head;
    courses(-1.8, 1.8, -1.8, 1.8, 19.8, 22.4, 2, 3, 2);
    put('stone', -1.6, -1.6, 19.0, 1.6, 1.6, 19.8, 'golem-dark');
    put('stone', 1.8, -1.5, 19.8, 2.3, 1.5, 20.5, 'golem-dark');
    put('stone', 1.8, -1.9, 21.4, 2.6, 1.9, 22.1, 'golem-light');
    for (const e of [-1, 1]) {
      put('board', 1.8, e < 0 ? -1.3 : 0.4, 20.6, 1.95, e < 0 ? -0.4 : 1.3, 21.3, 'eye');
      put('stone', -0.6, e < 0 ? -1.7 : 1.1, 22.4, 0.4, e < 0 ? -1.1 : 1.7, 23.4, 'golem-light');
      put('stone', -0.4, e < 0 ? -1.6 : 1.2, 23.4, 0.2, e < 0 ? -1.2 : 1.6, 24.2, 'golem-light');
    }
    golem = { O: s.O, pieces };
  }

  // (the Vale's: a village, a hamlet by the lake, farmsteads, keeps, mills and two churches, each where its file has it)
  if (VALE) for (const o of LAND.built) ({ keep: buildKeep, cottage: buildCottage, mill: buildMill, abbey: buildAbbey })[o.kind]?.(o.name);
  } else buildCity(b, gnd);

  // ============================================================================================================ the trees
  // Of each tree only its trunk is here, a piece for every stretch of it along its own line, and each is held fast where it stands: a thing to be struck, to stop what is
  // thrown at it. A tree is not moved by the physics (trees.js does that, by rule). When a tree is destroyed these are let go, and are then logs like any other timber.
  b.group = 'trees';
  const Ph = (v) => [v[0], -v[2], v[1]];
  for (const t of trees) {
    if (!t || !t.parts?.length || !t.kind) continue;
    for (const id of t.parts) {
      const p = parts[id];
      if (p.kind !== 'trunk' || p.light) continue;
      const a = Ph(p.a), e = Ph(p.b), d = sub(e, a), w = p.r * 1.8;
      p.piece = b.box('timber', lerp3(a, e, 0.5), [len(d), w, w], { rot: frame(norm(d)), manual: true, fixed: true, role: 'tree' });
    }
  }

  // ============================================================================================================ the ground about them
  // What falls must land on something: squares of ground five metres across, each as high as the meadow is there.
  b.group = 'ground';
  const T = 5, seen = new Set();
  if (!CITY) for (const [wx, wz] of Object.values(SITES)) for (let i = Math.floor((wx - 24) / T); i <= Math.floor((wx + 24) / T); i++) for (let j = Math.floor((wz - 24) / T); j <= Math.floor((wz + 24) / T); j++) {
    if (seen.has(i + ',' + j)) continue;
    seen.add(i + ',' + j);
    const top = gnd((i + 0.5) * T, (j + 0.5) * T) - 0.08;
    b.span('ground', [i * T, -(j + 1) * T, top - 6], [(i + 1) * T, -j * T, top], { fixed: true, manual: true, role: 'ground' });
  }
  // (and further off, wherever anything may be thrown or a tree may fall, in broader squares)
  // (where the land is steep, in squares a quarter as big, so that nothing lies far under the slope or over it)
  const T2 = 8, square = (x0, z0, T, deeper) => {
    let top = 1e9, hi = -1e9; for (let u = 0; u <= 1; u += 0.5) for (let v = 0; v <= 1; v += 0.5) { const g = gnd(x0 + u * T, z0 + v * T); top = Math.min(top, g); hi = Math.max(hi, g); }
    if (deeper && hi - top > 0.9) { for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) square(x0 + (a * T) / 2, z0 + (c * T) / 2, T / 2, deeper - 1); return; }
    // (never higher than the lowest of the meadow there: on a slope a square at its middle's height would bury the foot of whatever stands on it)
    top -= 0.1;
    b.span('ground', [x0, -(z0 + T), top - 6], [x0 + T, -z0, top], { fixed: true, manual: true, role: 'ground' });
  };
  // (the city is level, and far wider: squares of twelve metres where its ground can be dug (the middle of it, as far
  // as the picture of the ground's height reaches), and of twenty beyond, out to where anything can be thrown)
  if (CITY) {
    const far = PLAN.EDGE + 34, flat = (x0, z0, T) => { const top = gnd(x0 + T / 2, z0 + T / 2) - 0.1; b.span('ground', [x0, -(z0 + T), top - 6], [x0 + T, -z0, top], { fixed: true, manual: true, role: 'ground' }); };
    for (let i = -16; i < 16; i++) for (let j = -16; j < 16; j++) if (Math.hypot((i + 0.5) * 12, (j + 0.5) * 12) < far + 9) flat(i * 12, j * 12, 12);
    for (let i = -16; i < 16; i++) for (let j = -16; j < 16; j++) { const cx = (i + 0.5) * 20, cz = (j + 0.5) * 20; if (Math.max(Math.abs(cx), Math.abs(cz)) > 181 && Math.hypot(cx, cz) < far + 15) flat(i * 20, j * 20, 20); }
    // (where the two meet, at the edge of what can be dug, they lie one over the other for a few metres: no harm)
  } else for (let i = Math.floor(-145 / T2); i <= Math.floor(145 / T2); i++) for (let j = Math.floor(-149 / T2); j <= Math.floor(141 / T2); j++) {
    const cx = (i + 0.5) * T2, cz = (j + 0.5) * T2;
    if (Math.hypot(cx, cz + 4) > 145 || Object.values(SITES).some(([wx, wz]) => Math.abs(cx - wx) < 20 && Math.abs(cz - wz) < 20)) continue;
    square(i * T2, j * T2, T2, 1);
  }
  // (and far under all of it, one floor: whatever slips through the ground where it has been dug comes to rest there, out of sight, and the physics can rest too)
  b.group = 'ground';
  { const far = CITY ? PLAN.EDGE + 75 : VALE ? 1100 : 170; b.span('ground', [-far, -far, -16], [far, far, -14], { fixed: true, manual: true, role: 'bedrock' }); }
  // ============================================================================================================ earth
  // What the ground is broken into, when it is broken: sods (a slab of earth with its turf on it) and clods. They are
  // pieces like the rest, so every spell does to them what it does to a stone. Until the ground is broken somewhere
  // they are kept out of the way, on a shelf of their own far off and far down, and when it is they are put there.
  b.group = 'earth';
  {
    const X = 400, Y = 0, Z = -30, GAP = 2.7, ROW = 16;
    b.span('ground', [X - 3, Y - 3, Z - 2], [X + ROW * GAP + 1, Y + 15 * GAP + 1, Z], { fixed: true, manual: true, role: 'shelf' });
    const SODS = [[1.7, 1.3, 0.42], [1.3, 1.1, 0.36], [2.1, 1.5, 0.46], [1.0, 0.9, 0.32], [1.5, 1.0, 0.4]], CLODS = [[0.56, 0.5, 0.4], [0.42, 0.4, 0.34], [0.34, 0.3, 0.26], [0.7, 0.5, 0.36]];
    for (let q = 0; q < 224; q++) {
      const sod = q < 72, size = sod ? SODS[q % SODS.length] : CLODS[q % CLODS.length];
      b.box('earth', [X + (q % ROW) * GAP, Y + Math.floor(q / ROW) * GAP, Z + size[2] / 2 + 0.003], size, { manual: true, role: sod ? 'sod' : 'clod' });
    }
  }
  // Rock: what earth magic raises its pillars of (earth.js). Kept on a shelf of their own, far off, until they are wanted.
  {
    const X = 520, Y = 0, Z = -30, GAP = 3.2, ROW = 20, N = 420;
    b.span('ground', [X - 3, Y - 3, Z - 2], [X + ROW * GAP + 1, Y + Math.ceil(N / ROW) * GAP + 1, Z], { fixed: true, manual: true, role: 'shelf' });
    // (each welded to the next, in one long chain: a pillar is made of a run of them, and the welds between those of
    // one pillar are made again where they now meet, so that it stands and falls as one piece of rock, not as blocks)
    const at = (q) => [X + (q % ROW) * GAP, Y + Math.floor(q / ROW) * GAP, Z + 1.25 + 0.003], ids = [];
    for (let q = 0; q < N; q++) ids.push(b.box('stone', at(q), [2.1, 2.1, 2.5], { manual: true, role: 'pillar' }));
    for (let q = 1; q < N; q++) { const a = at(q - 1), c = at(q); b.weld(ids[q - 1], ids[q], [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]); }
  }
  b.autoWeld();
  // (the golem is welded to nothing but itself: it stands on its flags, and when it walks it leaves them)
  if (golem) { const inG = new Set(golem.pieces.map((p) => p[0])); for (let i = b.welds.length - 1; i >= 0; i--) { const w = b.welds[i]; if (inG.has(w.a) !== inG.has(w.b)) b.welds.splice(i, 1); } }
  return { builder: b, floors, golem };
}


// ============================================================================================================ the city
// Shibuya, after the arc of that name (place.js), by night: a scramble crossing at the middle where two avenues meet,
// and about it a city of towers, half a kilometre across (city.js: its plan). At the crossing: a round tower with its
// name lit up its side, one whose face is a great screen, the station, long and low, and a tower with a hoarding on
// its roof; and block after block beyond them, plainer, some very tall.
// Each is built as the hamlet is, piece by piece: columns at the corners of its bays, between them a panel of wall
// and window, a slab of concrete laid in tiles over them, so that it comes down by what held it up. About the
// crossing every floor is its own pieces; a block further out a piece is three floors high, and beyond that four:
// there is ten times the city there was, and it is still pieces all through. Neon signs run up their corners; lamps
// stand along the kerbs, and cars at them. (Measures here are the physics' own: x east, y north, the meadow's z the
// other way about, z up.)
const SLAB = 0.3, COL = 0.45, SKIN = 0.24;
/** How each ring of blocks is built, from the crossing outward: floors to a piece, how wide a bay, how thick a column, how wide a tile of its slabs (m). */
const TIERS = [{ rise: 1, bay: 5.2, col: 0.45, tile: 11 }, { rise: 3, bay: 6.8, col: 0.6, tile: 13 }, { rise: 4, bay: 9.5, col: 0.8, tile: 16 }];
function buildCity(b, gnd) {
  const R = b.random;
  /** A window: lit warm or cool, or dark. */
  const pane = () => { const r = R(); return r < 0.42 ? 'window-warm' : r < 0.72 ? 'window-cool' : 'window-dark'; };
  /** Between two columns at a and b (x, y), one floor from z0: the sill and the glass over it, or a screen, as `fill` says. (The round tower's: its bays are turned.) */
  const bay = (a, c, z0, fill = null, ca = -1, cc = -1) => {
    const d = [c[0] - a[0], c[1] - a[1], 0], L = Math.hypot(d[0], d[1]), u = [d[0] / L, d[1] / L, 0];
    const inner = L - COL, mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    if (inner < 0.3) return;
    const sill = 1.0, top = STOREY - SLAB, role = fill ?? pane(), rot = frame(u);
    const sid = b.box('plaster', [mid[0], mid[1], z0 + sill / 2], [inner, SKIN, sill], { rot, role: 'facade' });
    const gid = b.box('glass', [mid[0], mid[1], z0 + sill + (top - sill) / 2], [inner, SKIN * 0.5, top - sill], { rot, role });
    // (turned: welded by hand, each to both its columns, and the glass to its sill)
    const end = (q, k) => [q[0] + u[0] * k * COL / 2, q[1] + u[1] * k * COL / 2];
    const ea = end(a, 1), ec = end(c, -1);
    for (const [id, z] of [[sid, z0 + sill / 2], [gid, z0 + sill + (top - sill) / 2]]) { if (ca >= 0) b.weld(id, ca, [ea[0], ea[1], z]); if (cc >= 0) b.weld(id, cc, [ec[0], ec[1], z]); }
    b.weld(gid, sid, [mid[0], mid[1], z0 + sill]);
  };
  /** Between two columns of a square tower, a and q, from z0 up H: one panel, wall and windows together (its floors and their windows are painted on it: ruin.js). */
  const panel = (a, q, z0, H, c, role, glass = false, shade = R()) => {
    const ax = Math.abs(q[1] - a[1]) < 1e-6, inner = (ax ? Math.abs(q[0] - a[0]) : Math.abs(q[1] - a[1])) - c, mx = (a[0] + q[0]) / 2, my = (a[1] + q[1]) / 2, h = inner / 2, t = SKIN / 2;
    if (inner < 0.3) return;
    b.span(glass ? 'glass' : 'plaster', ax ? [mx - h, my - t, z0] : [mx - t, my - h, z0], ax ? [mx + h, my + t, z0 + H] : [mx + t, my + h, z0 + H], { role, shade });
  };
  /** A slab over a floor, in tiles no wider than `tile`: over a box from (x0, y0) to (x1, y1), or only those tiles inside `keep`. */
  const slab = (x0, y0, x1, y1, z, keep = null, tile = 7) => {
    const nx = Math.max(1, Math.ceil((x1 - x0) / tile)), ny = Math.max(1, Math.ceil((y1 - y0) / tile));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const a = x0 + ((x1 - x0) * i) / nx, c = x0 + ((x1 - x0) * (i + 1)) / nx, e = y0 + ((y1 - y0) * j) / ny, f = y0 + ((y1 - y0) * (j + 1)) / ny;
      if (keep && !keep((a + c) / 2, (e + f) / 2)) continue;
      b.span('stone', [a, e, z - SLAB], [c, f, z], { role: 'slab' });
    }
  };
  /** A column from z0 up h, at (x, y), c thick. */
  const column = (x, y, z0, h = STOREY - SLAB, c = COL) => b.span('stone', [x - c / 2, y - c / 2, z0], [x + c / 2, y + c / 2, z0 + h], { role: 'concrete' });
  /** What a thing is footed in: the ground under its walls, fixed, in strips no longer than 18 m (a wider piece of ground would be welded to every foot in the city). */
  const footing = (x0, y0, x1, y1, top, apron = 1.7, inward = 1.2) => {
    const strip = (a0, c0, a1, c1) => { const along = a1 - a0 > c1 - c0, n = Math.max(1, Math.ceil((along ? a1 - a0 : c1 - c0) / 18)); for (let k = 0; k < n; k++) b.span('ground', along ? [a0 + ((a1 - a0) * k) / n, c0, top - 1] : [a0, c0 + ((c1 - c0) * k) / n, top - 1], along ? [a0 + ((a1 - a0) * (k + 1)) / n, c1, top] : [a1, c0 + ((c1 - c0) * (k + 1)) / n, top], { fixed: true, role: 'ground' }); };
    strip(x0 - apron, y0 - apron, x1 + apron, y0 + inward); strip(x0 - apron, y1 - inward, x1 + apron, y1 + apron);
    strip(x0 - apron, y0 + inward, x0 + inward, y1 - inward); strip(x1 - inward, y0 + inward, x1 + apron, y1 - inward);
  };
  /** A small piece of ground, fixed, for one thing to stand on. */
  const pad = (x0, y0, x1, y1, top) => b.span('ground', [x0, y0, top - 1], [x1, y1, top], { fixed: true, role: 'ground' });
  /** A sign of neon up a corner, from z0 to z1: a blade of light standing out from (x, y), the way of (ux, uy). */
  const neon = (x, y, ux, uy, z0, z1, colour, c = COL) => {
    const sx = Math.sign(ux), y0 = y - Math.sign(uy) * c / 2;
    b.span('steel', sx > 0 ? [x, y0 - 0.15, z0] : [x - 1.5, y0 - 0.15, z0], sx > 0 ? [x + 1.5, y0 + 0.15, z1] : [x, y0 + 0.15, z1], { role: 'neon-' + colour });
  };

  /** A tower on its lot (city.js LOTS): floor on floor, or several floors to a piece, as its ring of blocks is built. */
  const tower = (L) => {
    b.group = L.name;
    const T = TIERS[L.tier], { x: cx, z: cz, w, d, n } = L, c = T.col, tone = Math.floor(L.tone * 4);
    const base = gnd(cx, cz) + 0.02, X0 = cx - w / 2, X1 = cx + w / 2, Y0 = -cz - d / 2, Y1 = -cz + d / 2;
    const nx = Math.max(2, Math.round(w / T.bay)), ny = Math.max(2, Math.round(d / T.bay));
    footing(X0, Y0, X1, Y1, base);
    // (the corners of its bays, round its edge, in order)
    const ring = [];
    for (let i = 0; i < nx; i++) ring.push([X0 + c / 2 + ((w - c) * i) / nx, Y0 + c / 2, 'y-']);
    for (let j = 0; j < ny; j++) ring.push([X1 - c / 2, Y0 + c / 2 + ((d - c) * j) / ny, 'x+']);
    for (let i = nx; i > 0; i--) ring.push([X0 + c / 2 + ((w - c) * i) / nx, Y1 - c / 2, 'y+']);
    for (let j = ny; j > 0; j--) ring.push([X0 + c / 2, Y0 + c / 2 + ((d - c) * j) / ny, 'x-']);
    for (let f = 0; f < n; f += T.rise) {
      const h = Math.min(T.rise, n - f), z0 = base + f * STOREY, H = h * STOREY - SLAB;
      ring.forEach((p, k) => {
        column(p[0], p[1], z0, H, c);
        const q = ring[(k + 1) % ring.length], side = p[2], cnt = side[0] === 'y' ? nx : ny, idx = side[0] === 'y' ? Math.round(Math.abs(Math.min(p[0], q[0]) - X0) / (w / nx)) : Math.round(Math.abs(Math.min(p[1], q[1]) - Y0) / (d / ny));
        const onScreen = L.screen === side && f >= Math.max(2, T.rise) && f + h < n && (cnt < 3 || (idx >= 1 && idx < cnt - 1));
        if (onScreen) panel(p, q, z0, H, c, 'screen' + Math.floor(L.tone * 6), true, 0);
        else panel(p, q, z0, H, c, (f === 0 ? 'shopwall' : 'wall') + tone);
      });
      slab(X0, Y0, X1, Y1, z0 + h * STOREY, null, T.tile);
    }
    // (a parapet round the roof)
    const top = base + n * STOREY;
    b.span('stone', [X0, Y0, top], [X1, Y0 + 0.3, top + 0.9], { role: 'concrete' }); b.span('stone', [X0, Y1 - 0.3, top], [X1, Y1, top + 0.9], { role: 'concrete' });
    b.span('stone', [X0, Y0 + 0.3, top], [X0 + 0.3, Y1 - 0.3, top + 0.9], { role: 'concrete' }); b.span('stone', [X1 - 0.3, Y0 + 0.3, top], [X1, Y1 - 0.3, top + 0.9], { role: 'concrete' });
    // (what stands on every roof: the house of its lifts; and on a tall one a red light, for whatever flies)
    { const hx = Math.min(3.2, w / 5), hy = Math.min(2.6, d / 5), ox = (R() - 0.5) * (w - 2 * hx - 4), oy = (R() - 0.5) * (d - 2 * hy - 4);
      b.span('stone', [cx + ox - hx, -cz + oy - hy, top], [cx + ox + hx, -cz + oy + hy, top + 2.8], { role: 'plant' });
      if (n >= 15) b.span('steel', [cx + ox - 0.3, -cz + oy - 0.3, top + 2.8], [cx + ox + 0.3, -cz + oy + 0.3, top + 3.5], { role: 'beacon' }); }
    for (const [corner, colour, f0, f1] of L.signs) {
      const x = corner.includes('x+') ? X1 : X0, y = corner.includes('y+') ? Y1 : Y0, ux = corner.includes('x+') ? 1 : -1, uy = corner.includes('y+') ? 1 : -1;
      // (in lengths no longer than its pieces of wall are high: each welded to the column it stands by)
      for (let z = f0; z < f1 - 0.2; z += T.rise) neon(x, y, ux, uy, base + z * STOREY, base + Math.min(f1, z + T.rise) * STOREY - 0.12, colour, c);
    }
    // (a hoarding on its roof: a frame of steel, and the board on it, lit)
    if (L.roof) {
      const y = L.roof === 'y-' ? Y0 + 1.5 : Y1 - 1.5;
      for (const x of [X0 + 3, cx, X1 - 3]) b.span('steel', [x - 0.2, y - 0.2, top], [x + 0.2, y + 0.2, top + 5], { role: 'frame' });
      // (the board stands against the face of its frame, toward the street: one inside the other, they would be joined by nothing)
      const e = L.roof === 'y-' ? -1 : 1;
      b.span('steel', [X0 + 2, y + e * 0.2, top + 1], [X1 - 2, y + e * 0.5, top + 6], { role: 'screen' + Math.floor(L.lit * 6) % 6 });
    }
    // (at its foot, by the door: a machine that sells drinks, lit)
    { const side = L.face[0] ? (L.face[0] > 0 ? 'x+' : 'x-') : L.face[1] ? (L.face[1] > 0 ? 'y-' : 'y+') : ['x+', 'x-', 'y+', 'y-'][Math.floor(R() * 4)], kind = 'vend' + Math.floor(R() * 3);
      const t = (R() - 0.5) * 0.6, g = 0.07;
      if (side[0] === 'x') { const x = side === 'x+' ? X1 + g : X0 - g - 0.75, y = -cz + t * d; b.span('steel', [x, y - 0.55, base], [x + 0.75, y + 0.55, base + 1.85], { role: kind }); }
      else { const y = side === 'y+' ? Y1 + g : Y0 - g - 0.75, x = cx + t * w; b.span('steel', [x - 0.55, y, base], [x + 0.55, y + 0.75, base + 1.85], { role: kind }); } }
  };

  /** A round tower (the crossing's own): about (cx, cz), radius r, n floors, `sides` facets; its name lit up the side toward the crossing. */
  const round = (name, cx, cz, r, n, sides = 12) => {
    b.group = name;
    const base = gnd(cx, cz) + 0.02, X = cx, Y = -cz;
    footing(X - r, Y - r, X + r, Y + r, base, 0.6, 3.4);
    const pts = Array.from({ length: sides }, (_, k) => { const a = (k / sides) * Math.PI * 2; return [X + Math.cos(a) * (r - COL / 2), Y + Math.sin(a) * (r - COL / 2)]; });
    for (let f = 0; f < n; f++) {
      const z0 = base + f * STOREY;
      const cols = pts.map((p) => column(p[0], p[1], z0));
      pts.forEach((p, k) => bay(p, pts[(k + 1) % sides], z0, f === 0 ? 'window-shop' : null, cols[k], cols[(k + 1) % sides]));
      slab(X - r, Y - r, X + r, Y + r, z0 + STOREY, (x, y) => Math.hypot(x - X, y - Y) < r - 1.2);
    }
    // its name, up the side toward the crossing (the crossing is at the middle, 0, 0)
    // (at the column nearest that way: it is to the columns that it is fixed)
    const a = Math.round(Math.atan2(-Y, -X) / ((Math.PI * 2) / sides)) * ((Math.PI * 2) / sides), u = [Math.cos(a), Math.sin(a)];
    const sign = b.box('steel', [X + u[0] * (r + 0.6), Y + u[1] * (r + 0.6), base + (n * STOREY) / 2 + STOREY], [0.3, 2.6, n * STOREY - 3 * STOREY], { rot: frame([u[0], u[1], 0]), role: 'neon-sign' });
    for (let f = 2; f < n - 1; f++) b.weldToAny(sign, [X + u[0] * (r - COL / 2), Y + u[1] * (r - COL / 2), base + f * STOREY + 1], 0.6);
  };

  for (const L of LOTS) { if (L.kind === 'round') round(L.name, L.x, L.z, L.w / 2, L.n); else tower(L); }

  // ---- the street: its lamps, the lights at the crossing, and the cars ----
  b.group = 'street';
  for (const l of LAMPS) {
    const g = gnd(l.x, l.z) + 0.02, X = l.x, Y = -l.z, ux = l.ux, uy = -l.uz, H = 7.4;
    pad(X - 0.45, Y - 0.45, X + 0.45, Y + 0.45, g);
    b.span('steel', [X - 0.12, Y - 0.12, g], [X + 0.12, Y + 0.12, g + H], { role: 'pole' });
    // (its arm, out over the road, and the light in it)
    b.span('steel', [X + (ux ? ux * 0.12 : -0.2), Y + (uy ? uy * 0.12 : -0.2), g + H - 0.24], [X + (ux ? ux * 2.5 : 0.2), Y + (uy ? uy * 2.5 : 0.2), g + H], { role: 'lamp' });
  }
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const X = sx * (PLAN.A + 1.3), Y = sy * (PLAN.A + 1.3), g = gnd(X, -Y) + 0.02;
    pad(X - 0.4, Y - 0.4, X + 0.4, Y + 0.4, g);
    b.span('steel', [X - 0.1, Y - 0.1, g], [X + 0.1, Y + 0.1, g + 5.6], { role: 'pole' });
    // (one light for each road it stands at: red toward the one, green toward the other)
    b.span('steel', [X - sx * 0.1, Y - 0.2, g + 4.2], [X - sx * 0.55, Y + 0.2, g + 5.5], { role: sx * sy > 0 ? 'signal-red' : 'signal-green' });
    b.span('steel', [X - 0.2, Y - sy * 0.1, g + 4.2], [X + 0.2, Y - sy * 0.55, g + 5.5], { role: sx * sy > 0 ? 'signal-green' : 'signal-red' });
  }
  for (const c of CARS) {
    const g = gnd(c.x, c.z) + 0.02, X = c.x, Y = -c.z, ax = c.along === 'x', hl = c.l / 2, hw = c.w / 2, low = c.h * (c.kind ? 0.42 : 0.56), tone = Math.floor(c.tone * 6);
    pad(X - (ax ? hl : hw), Y - (ax ? hw : hl), X + (ax ? hl : hw), Y + (ax ? hw : hl), g);
    b.span('steel', [X - (ax ? hl : hw), Y - (ax ? hw : hl), g], [X + (ax ? hl : hw), Y + (ax ? hw : hl), g + low], { role: (c.kind === 2 ? 'bus' : 'car') + tone, density: 0.9 });
    // (what is over it: glass all round)
    const il = c.kind ? hl - 0.25 : hl * 0.56, iw = hw - 0.12, off = c.kind ? 0 : -0.1 * hl;
    b.span('glass', [X - (ax ? il : iw) + (ax ? off : 0), Y - (ax ? iw : il) + (ax ? 0 : off), g + low], [X + (ax ? il : iw) + (ax ? off : 0), Y + (ax ? iw : il) + (ax ? 0 : off), g + c.h], { role: c.kind === 2 ? 'bus-glass' : 'car-glass', density: 0.5 });
  }
}
