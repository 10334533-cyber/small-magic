// The meadow: open grass and flowers under a wide sky, a stream through it that widens to a pond, round trees
// standing singly and in twos, a few dark pines at its edges, and on a rise at the far side a ring of standing
// stones. Beyond are wooded hills, blue with distance, and one mountain.
//
// What is in it is put there by hand. Only the grass, the flowers and the far woods are scattered. Round the meadow
// the land rises away from the water, and hills stand about it, some high: all of it can be dug into, deep, and the
// Cleave takes the tops off them.
import * as THREE from 'three';
import { GARDENS, LANES, PADS, YARDS } from '../structures.js';
import { noise, rng } from '../noise.js';
import { ball, block, knead, put, roll, sstep } from '../shape.js';
import { AIR, CLEAR_GLSL, CLEAR_ROUND, GROUND, MAP, PARTS, SUN, TREE_ROWS, TREES, shadowed } from '../air.js';
import { createGrass, createFlowers } from '../grass.js';
import { createPaint, createDabs, createSolids } from '../paint.js';
import { CITY, VALE } from '../place.js';
import { PLAN, REACH, SKYLINE } from '../city.js';
import { LAND, landHeight, landKind } from '../vale.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, C = (hex) => new THREE.Color(hex);
// (under the city there is no water to dig down to: it lies lower than any hole can go)
export const WATER = CITY ? -3.0 : -0.14;
// (the Vale is the meadow at the middle of a country thirty times its size: the same home, and far further to go)
const HOME = [0, -4], EDGE = CITY ? PLAN.EDGE : VALE ? LAND.edge : 135;
const CIRCLE = [5, -31], POND = [19, 5, 7.5];
// (hills: the first at the meadow's north end, behind the hamlet, to stand on above its roofs; the rest about the
// meadow, further out, some high and steep. Each: where, how far its foot is, how high. A keep stands on the south-east one.)
// (The Vale's are its file's: the meadow's own seven, its many more (longer one way than the other, so each is given
// room), its tableland and its massif.)
const HILLS = VALE ? [...LAND.hills.map(([x, z, r, h], k) => [x, z, k < 7 ? r : r * 2.2, h]), [LAND.table[0], LAND.table[1], LAND.table[2] + 40, LAND.table[3]], [LAND.massif[0], LAND.massif[1], LAND.massif[2], LAND.massif[3]]] : [[4, 72, 27, 9], [-78, 58, 30, 16], [74, 72, 28, 14], [-82, -48, 32, 18], [64, -62, 30, 20], [0, -98, 26, 12], [-118, 6, 22, 10], [118, 4, 24, 13]];
/** Whether a place is on a hill: the land the Cleave cuts. */
const onHill = (x, z) => (VALE ? landHeight(x, z) > 6.5 : HILLS.some(([hx, hz, r]) => Math.hypot(x - hx, z - hz) < r + 3));
const STREAM = [[-140, 22], [-70, 12], [-34, 7], [-14, 2.5], [0, 4.5], [10, 3.5], [19, 5], [34, 1], [60, -8], [140, -24]];
const WAY = [[0, 36], [-1, 26], [-3, 16], [-1.5, 8], [0, 4.5], [1.5, -2], [0.5, -12], [3, -22], [5, -30]];
const STEPS = [[-0.9, 6.3], [-0.4, 5.2], [0.1, 4.2], [0.5, 3.2], [0.9, 2.3]];

function along(line) {
  const seg = line.slice(1).map(([x1, z1], i) => { const [x0, z0] = line[i], dx = x1 - x0, dz = z1 - z0; return { x0, z0, dx, dz, l2: dx * dx + dz * dz }; });
  // (asked a few hundred thousand times as the ground is made: squares compared, and one root taken at the end)
  return (x, z) => {
    let best = 1e18;
    for (let i = 0; i < seg.length; i++) {
      const s = seg[i];
      let t = ((x - s.x0) * s.dx + (z - s.z0) * s.dz) / s.l2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x - s.x0 - s.dx * t, ez = z - s.z0 - s.dz * t, d2 = ex * ex + ez * ez;
      if (d2 < best) best = d2;
    }
    return Math.sqrt(best);
  };
}
const streamLine = new THREE.CatmullRomCurve3(STREAM.map(([x, z]) => V(x, 0, z))).getPoints(90).map((p) => [p.x, p.z]);
const wayLine = new THREE.CatmullRomCurve3(WAY.map(([x, z]) => V(x, 0, z))).getPoints(60).map((p) => [p.x, p.z]);
const nearStream = along(streamLine), nearWay = along(wayLine);
/** How far inside the water's edge (x, z) is: above 0 in the stream or the pond. */
// The Vale's running waters (its river, the water out of its lake, the one down its gorge): how far inside the edge
// of the nearest each place is, kept for every cell near one. They are walked along once, and what is about them
// marked: so their banks are as fine as the ground's own cells, which the file's heights (two metres apart) are not.
// (How wide each is: tools/vale-map.py has the same, for the land was shaped about them there.)
let runs = null;
const RUN_N = VALE ? 2048 : 1, RUN_CELL = MAP.size / RUN_N;
function running(x, z) {
  if (!runs) {
    runs = new Float32Array(RUN_N * RUN_N).fill(-99);
    const half = { river: (px, pz) => 1.7 + 4.3 * sstep(110, 330, Math.hypot(px - HOME[0], pz - HOME[1])), outflow: () => 5.5, gorge: (px, pz) => 2.2 + 1.6 * sstep(100, 300, pz) };
    for (const [name, line] of Object.entries(LAND.waters)) for (let q = 1; q < line.length; q++) {
      const [ax, az] = line[q - 1], [bx, bz] = line[q], l = Math.hypot(bx - ax, bz - az), steps = Math.max(1, Math.ceil(l / 0.4));
      for (let s = 0; s <= steps; s++) {
        // (away from the meadow no water runs straight nor keeps one width: it wanders a few metres to either side of its line, and is here broad and there narrow)
        const lx = ax + ((bx - ax) * s) / steps, lz = az + ((bz - az) * s) / steps, wild = sstep(120, 200, Math.hypot(lx - HOME[0], lz - HOME[1])), off = wild * 7 * (noise(lx * 0.045 + 31, lz * 0.045 + 7) + 0.35 * noise(lx * 0.13, lz * 0.13 + 3));
        const px = lx - ((bz - az) / l) * off, pz = lz + ((bx - ax) / l) * off, hw = half[name](px, pz) * (1 + wild * 0.7 * noise(lx * 0.06 + 5, lz * 0.06 + 19)), r = hw + 4;
        const i0 = Math.max(0, Math.floor((px - r - MAP.x0) / RUN_CELL)), i1 = Math.min(RUN_N - 1, Math.ceil((px + r - MAP.x0) / RUN_CELL)), j0 = Math.max(0, Math.floor((pz - r - MAP.z0) / RUN_CELL)), j1 = Math.min(RUN_N - 1, Math.ceil((pz + r - MAP.z0) / RUN_CELL));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const v = hw - Math.hypot(MAP.x0 + (i + 0.5) * RUN_CELL - px, MAP.z0 + (j + 0.5) * RUN_CELL - pz); if (v > runs[j * RUN_N + i]) runs[j * RUN_N + i] = v; }
      }
    }
  }
  const u = (x - MAP.x0) / RUN_CELL - 0.5, v = (z - MAP.z0) / RUN_CELL - 0.5, i = Math.floor(u), j = Math.floor(v);
  if (i < 0 || j < 0 || i >= RUN_N - 1 || j >= RUN_N - 1) return -99;
  const fu = u - i, fv = v - j, k = j * RUN_N + i, a = runs[k], b = runs[k + 1], c = runs[k + RUN_N], d = runs[k + RUN_N + 1];
  if (a < -50 && b < -50 && c < -50 && d < -50) return -99;
  // (at the rim of what was marked, where a corner knows nothing, the least of what the others know)
  const low = Math.min(a < -50 ? 9 : a, b < -50 ? 9 : b, c < -50 ? 9 : c, d < -50 ? 9 : d) - 1.5, A = a < -50 ? low : a, B = b < -50 ? low : b, Cc = c < -50 ? low : c, D = d < -50 ? low : d;
  const w = (A * (1 - fu) + B * fu) * (1 - fv) + (Cc * (1 - fu) + D * fu) * fv;
  return Math.max(w, POND[2] - Math.hypot(x - POND[0], z - POND[1]) + 1.2 * noise(x * 0.3, z * 0.3));
}
// (the Vale's waters are its running ones, and wherever its land was made lower than the water (its lake, its mere): the further under, the further in)
const wet = (x, z) => CITY ? -99 : VALE ? Math.max(running(x, z), (WATER + 0.3 - landHeight(x, z)) * 2.2) : Math.max(1.7 - nearStream(x, z), POND[2] - Math.hypot(x - POND[0], z - POND[1]) + 1.2 * noise(x * 0.3, z * 0.3));

function raw(x, z) {
  // (the city: level, above any water, and hills far off about it to close the view)
  // (the Vale: as it was made in Blender; the stepping stones of the ford as ever)
  if (VALE) { let h = landHeight(x, z); const ws = running(x, z); if (ws > -3.4) { const soft = sstep(130, 220, Math.hypot(x - HOME[0], z - HOME[1])), bed = sstep(-1.5 - 1.8 * soft, 1.0, ws + soft * 0.9 * noise(x * 0.4, z * 0.4)); h = h * (1 - bed) - 0.8 * bed; } if (x > -2 && x < 2 && z > 1 && z < 8) for (const [sx, sz] of STEPS) { const d = Math.hypot(x - sx, z - sz); if (d < 0.7) h = Math.max(h, WATER + 0.1 - 0.9 * sstep(0.42, 0.7, d)); } return h; }
  if (CITY) { const r = Math.hypot(x - HOME[0], z - HOME[1]); return 0.6 + sstep(PLAN.FLAT, PLAN.FLAT + 240, r) * (14 + 20 * noise(x * 0.0042 + 11, z * 0.0042) + 7 * noise(x * 0.012, z * 0.012 + 3)); }
  const w = wet(x, z), r = Math.hypot(x - HOME[0], z - HOME[1]);
  // (the land lies low and level by the water, and rolls away from it)
  const roll_ = sstep(-1, -14, w);
  let h = 0.42 + (1.5 * noise(x * 0.014 + 2, z * 0.014) + 0.55 * noise(x * 0.045 + 7, z * 0.045) + 2.1) * roll_;
  h += 3.2 * sstep(26, 5, Math.hypot(x - CIRCLE[0], z - CIRCLE[1]));
  for (const [hx, hz, hr, hh] of HILLS) h += hh * sstep(hr, hr * 0.32, Math.hypot(x - hx, z - hz) + 2.5 * noise(x * 0.06 + 3 + hx, z * 0.06 + 9 + hz));
  // (the land rises away from the water, so that there is earth under it to dig a long way down into; and it rolls more, further out)
  h += 3.2 * sstep(-3, -32, w) + sstep(55, 110, r) * 3.5 * (noise(x * 0.03 + 21, z * 0.03 + 4) + 0.6);
  h += sstep(150, 320, r) * (14 + 20 * noise(x * 0.0042 + 11, z * 0.0042) + 7 * noise(x * 0.012, z * 0.012 + 3));
  const bed = sstep(-1.5, 1.0, w) * sstep(215, 150, r);
  h = h * (1 - bed) - 0.8 * bed;
  for (const [sx, sz] of STEPS) { const d = Math.hypot(x - sx, z - sz); if (d < 0.7) h = Math.max(h, WATER + 0.1 - 0.9 * sstep(0.42, 0.7, d)); }
  return h;
}

// The ground can be dug. How far each place has been moved from how it was made (m): below 0 dug out, above 0 heaped
// up. One number for each cell of the picture of its height, read between cells as the picture is.
// (The Vale's cells are a metre across, not half of one: thirty times the ground at the meadow's fineness would be
// more than a card will hold.)
const DN = VALE ? 2048 : 768, DCELL = MAP.size / DN, dugMap = new Float32Array(DN * DN), bareMap = new Float32Array(DN * DN);
// The ground's maps (tHeight, tKind, and tState, what has been done to it) are sent to the card again when they
// change: once a frame at most, and then only the one stretch of each that changed. Every sending is a wait on the
// card, so they are not sent as they change: a blow that digs, a Cleave that scores the ground along its length, a
// fire, each mark a map in dozens of places a frame (sent row by row as they were marked, that was a hundred and
// more sendings in a frame; and the state, before that, was sent whole twenty times a second whether anything had
// changed or not). What changes is gathered: the least box round all of it since the last frame (`sendRows`), or the
// whole (`sendAll`); and `sendMaps`, once a frame before it is drawn, sends each map's box in one piece (straight out
// of the map's own numbers: three.js's copy of a stretch of one texture into another), or the whole where the box
// is most of it.
const pending = new Map();
const pendingOf = (t) => { let p = pending.get(t); if (!p) pending.set(t, p = { all: false, i0: 0, j0: 0, i1: -1, j1: -1, from: null }); return p; };
const sendAll = (t) => { if (!t) return; pendingOf(t).all = true; };
const sendRows = (t, i0, j0, i1, j1) => {
  if (!t) return;
  const p = pendingOf(t), N = t.image.width, M = t.image.height;
  i0 = Math.max(0, i0 | 0); j0 = Math.max(0, j0 | 0); i1 = Math.min(N - 1, i1 | 0); j1 = Math.min(M - 1, j1 | 0);
  if (p.all || i1 < i0 || j1 < j0) return;
  if (p.i1 >= 0) { i0 = Math.min(i0, p.i0); j0 = Math.min(j0, p.j0); i1 = Math.max(i1, p.i1); j1 = Math.max(j1, p.j1); }
  p.i0 = i0; p.j0 = j0; p.i1 = i1; p.j1 = j1;
};
const sendBox = new THREE.Box2(), sendAt = new THREE.Vector2();
/** What has changed of the ground's maps since the last frame is sent to the card: before the frame is drawn. */
const sendMaps = (renderer) => {
  for (const [t, p] of pending) {
    if (!p.all && p.i1 < 0) continue;
    const w = p.i1 - p.i0 + 1, h = p.j1 - p.j0 + 1;
    if (p.all || !renderer?.copyTextureToTexture || w * h > t.image.width * t.image.height * 0.55) t.needsUpdate = true;
    else {
      // (out of a twin of it that the card never has: the same numbers, read as they are now)
      p.from ??= new THREE.DataTexture(t.image.data, t.image.width, t.image.height, t.format, t.type);
      sendBox.min.set(p.i0, p.j0); sendBox.max.set(p.i1 + 1, p.j1 + 1); sendAt.set(p.i0, p.j0);
      renderer.copyTextureToTexture(p.from, t, sendBox, sendAt);
    }
    p.all = false; p.i1 = p.j1 = -1;
  }
};
// (the rows a change touched: the cells of it, as indices into the maps)
const sendCells = (U, cells) => {
  if (!cells.length) return;
  let i0 = DN, j0 = DN, i1 = -1, j1 = -1;
  for (const c of cells) { const i = c % DN, j = (c - i) / DN; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; }
  sendRows(U.tHeight.value, i0, j0, i1, j1); sendRows(U.tKind.value, i0, j0, i1, j1);
};
// (A hole can go this far below the water that lies under the meadow, at the height of the stream: then there is water in the bottom of it.)
const SUNK = CITY ? -0.26 : 2.6;
// (and how far under that the land may be cut by what takes it away whole (`scoop`: the two of Limitless made one), which
// no crater reaches: the map is given this much depth for it. Land that was cut and lies more than `PIT` under the
// water has no water drawn over it: it is a hole, and dry.)
const ABYSS = 46, PIT = CITY ? -0.02 : SUNK + 0.4;
/** Small holes (world.chip) a second, at most, all told. */
const CHIPS = 14;
let chipTokens = CHIPS;
/** Gashes made with `later`: where the physics' ground is to be laid again, all together. */
const pend = { box: null, small: 2, t: 0 };
let dugAny = false;
export function dugAt(x, z) {
  if (!dugAny) return 0;
  const u = (x - MAP.x0) / DCELL - 0.5, v = (z - MAP.z0) / DCELL - 0.5, i = Math.floor(u), j = Math.floor(v);
  if (i < 0 || j < 0 || i >= DN - 1 || j >= DN - 1) return 0;
  const fu = u - i, fv = v - j, k = j * DN + i;
  return (dugMap[k] * (1 - fu) + dugMap[k + 1] * fu) * (1 - fv) + (dugMap[k + DN] * (1 - fu) + dugMap[k + DN + 1] * fu) * fv;
}

// Where something is built the ground is made level for it, easing back into the meadow round about (structures.js).
// (Where there are many of them, as in the Vale, each place asks only those near it: the map is cut in squares, and
// each square keeps the few whose easing reaches into it.)
let levelled = false, padsBy = null;
const PG = 48, padKey = (x, z) => Math.floor(x / PG) * 4096 + Math.floor(z / PG);
export function ground(x, z) {
  if (!levelled) {
    levelled = true;
    const groups = {};
    for (const p of PADS) { p.y = raw(p.x, p.z); (groups[p.group ?? p.name] ??= []).push(p); }
    for (const list of Object.values(groups)) { const y = list.reduce((a, p) => a + p.y, 0) / list.length; for (const p of list) p.y = y; }
    if (PADS.length > 16) {
      padsBy = new Map();
      for (const p of PADS) for (let i = Math.floor((p.x - p.hx - p.fall) / PG); i <= Math.floor((p.x + p.hx + p.fall) / PG); i++) for (let j = Math.floor((p.z - p.hz - p.fall) / PG); j <= Math.floor((p.z + p.hz + p.fall) / PG); j++) { const key = i * 4096 + j; if (!padsBy.has(key)) padsBy.set(key, []); padsBy.get(key).push(p); }
    }
  }
  const h = heights ? kept(x, z) : lie(x, z);
  return dugAny ? h + dugAt(x, z) : h;
}
/** The ground as it lies undug: the land, made level where something is built. */
function lie(x, z) {
  let h = raw(x, z);
  const near = padsBy ? padsBy.get(padKey(x, z)) : PADS;
  if (near) for (const p of near) { const d = Math.hypot(Math.max(Math.abs(x - p.x) - p.hx, 0), Math.max(Math.abs(z - p.z) - p.hz, 0)); if (d < p.fall) h += (p.y - h) * (1 - sstep(0, p.fall, d)); }
  return h;
}
// The meadow's height is asked for hundreds of times a frame when much is going on (every cut of the Shrine, every
// tile of ground laid again under it, every foot and every spark set on the ground), and each asking worked it out
// from nothing: a dozen fields of noise, and how far it is from the stream, link by link. It does not change (what is
// dug is added to it: `dugAt`): so it is worked out once at each point of the ground's own map, the first time it
// is wanted there, and read between the four about a place after, which is how the card draws it too (tHeight is
// the same points, the same half metre apart). The meadow only: the Vale's is read from its file already, and the
// city's is level.
const heights = !VALE && !CITY ? new Float32Array(DN * DN).fill(NaN) : null;
function kept(x, z) {
  const u = (x - MAP.x0) / DCELL - 0.5, v = (z - MAP.z0) / DCELL - 0.5, i = Math.floor(u), j = Math.floor(v);
  if (!(i >= 0 && j >= 0 && i < DN - 1 && j < DN - 1)) return lie(x, z);
  const k = j * DN + i, x0 = MAP.x0 + (i + 0.5) * DCELL, z0 = MAP.z0 + (j + 0.5) * DCELL;
  let a = heights[k], b = heights[k + 1], c = heights[k + DN], d = heights[k + DN + 1];
  if (a !== a) a = heights[k] = lie(x0, z0);
  if (b !== b) b = heights[k + 1] = lie(x0 + DCELL, z0);
  if (c !== c) c = heights[k + DN] = lie(x0, z0 + DCELL);
  if (d !== d) d = heights[k + DN + 1] = lie(x0 + DCELL, z0 + DCELL);
  const fu = u - i, fv = v - j;
  return (a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + d * fu) * fv;
}
const laneLines = LANES.map((l) => along(new THREE.CatmullRomCurve3(l.map(([x, z]) => V(x, 0, z))).getPoints(24).map((p) => [p.x, p.z])));
const nearLane = (x, z) => Math.min(...laneLines.map((f) => f(x, z)));
const inside = (list, x, z) => Math.max(...list.map(([x0, z0, x1, z1]) => Math.min(x - x0, x1 - x, z - z0, z1 - z)));

// What is under the meadow, going down: topsoil, earth, clay, stone.
// (Under the city: the black of the road, the grey of what it is laid on, pale concrete, and dark again.)
const EARTH = (CITY ? ['#141518', '#55565b', '#8d8a83', '#47464a'] : ['#3a2b20', '#80603f', '#b89060', '#6e5a48']).map((hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; });

export async function createWorld({ air, scene, say, turn, grade = null }) {
  const U = air.uniforms, group = new THREE.Group(), R = rng(4242), any = (list) => list[Math.floor(R() * list.length)];
  const paint = createPaint(air);
  // (what is being added to: the meadow's own leaves and solids; or, while the Vale's woods are planted, those of the square of them in hand)
  let dabs = createDabs(paint.leaf, paint.leafDepth), solids = createSolids(paint.solid, paint.solidDepth);
  const colliders = [], crowns = [], tmp = new THREE.Color(), nrm = V(0, 1, 0);
  let seed = 10, kindMap = null, heightData = null;
  const madeAt = new Float32Array(DN * DN);
  const floors = [], caps = [];
  /** A cell of the picture of the ground's height is written again, from how it was made and how far it has been moved. */
  // ---- what is cut off the land and goes on its way (cap, slide) ----
  // A block is columns of earth over cells of the ground as it was made: for each cell how thick (cells), how far its
  // underside is above the flat underside its cut gave it (b), and how far its top is below the turf (d: 0 is turf).
  // A body is blocks that move as one stiff thing. rideMap says which block the grass of a cell rides on.
  const rideMap = new Uint8Array(DN * DN), riding = [], RIDES = 16, capQ = new THREE.Quaternion(), capV = V(0, 0, 0), capN = V(0, 1, 0), capW = V(0, 0, 0);
  let capRank = 0;
  const cellXZ = (c) => { const i = c % DN; return [MAP.x0 + (i + 0.5) * DCELL, MAP.z0 + ((c - i) / DN + 0.5) * DCELL]; };
  // (a new body lies where its cut put it; one made `from` another, broken or cut off it, begins as that one lies now)
  const capBody = (cap, blocks, rank, from) => {
    let n = 0, x = 0, z = 0; for (const bl of blocks) { x += bl.mid[0] * bl.cells.size; z += bl.mid[1] * bl.cells.size; n += bl.cells.size; } x /= Math.max(1, n); z /= Math.max(1, n);
    const p0 = V(x, cap.planeAt(x, z), z), q0 = from ? from.q.clone() : new THREE.Quaternion(), p1 = from ? p0.clone().applyMatrix4(from.M) : p0.clone(), n0 = cap.n.clone().applyQuaternion(q0);
    return { blocks, rank, p0, p1, at0: p1.clone(), q0, n0, q: q0.clone(), nrm: n0.clone(), v: [0, 0], vy: 0, still: 0, age: 0, rest: false, M: new THREE.Matrix4(), Mi: new THREE.Matrix4() };
  };
  const capPose = (cap, bd) => {
    bd.q.setFromUnitVectors(bd.n0, bd.nrm).multiply(bd.q0); bd.M.makeRotationFromQuaternion(bd.q); capV.copy(bd.p0).applyQuaternion(bd.q);
    bd.M.setPosition(bd.p1.x - capV.x, bd.p1.y - capV.y, bd.p1.z - capV.z); bd.Mi.copy(bd.M).invert();
    for (const bl of bd.blocks) { bl.mesh.matrix.copy(bd.M); bl.mesh.matrixWorldNeedsUpdate = true; if (bl.id) U.uRide.value[bl.id - 1].copy(bd.M); }
  };
  // (how far a body's top is above its flat underside at a place given in cells: smooth from cell to cell, as its mesh is)
  const thickAt = (blocks, fx, fz) => {
    const i = Math.floor(fx - 0.5), j = Math.floor(fz - 0.5), u = fx - 0.5 - i, w = fz - 0.5 - j; let sum = 0, any = false;
    for (let dj = 0; dj < 2; dj++) for (let di = 0; di < 2; di++) { const c = (j + dj) * DN + i + di; for (const bl of blocks) { const t = bl.cells.get(c); if (t !== undefined) { any = true; sum += (di ? u : 1 - u) * (dj ? w : 1 - w) * (t + (bl.b.get(c) ?? 0)); break; } } }
    return any ? sum : null;
  };
  // (a body's top over a place, and its underside there)
  const bodyTop = (bd, x, z, step = false) => {
    const yb = bd.p1.y - (bd.nrm.x * (x - bd.p1.x) + bd.nrm.z * (z - bd.p1.z)) / bd.nrm.y;
    capW.set(x, yb, z).applyMatrix4(bd.Mi);
    const fx = (capW.x - MAP.x0) / DCELL, fz = (capW.z - MAP.z0) / DCELL; let best = null;
    if (step) { const c = Math.floor(fz) * DN + Math.floor(fx); for (const bl of bd.blocks) { const t = bl.cells.get(c); if (t !== undefined && t + (bl.b.get(c) ?? 0) >= 0.15) best = yb + (t + (bl.b.get(c) ?? 0)) / bd.nrm.y; } }
    else { const h = thickAt(bd.blocks, fx, fz); if (h !== null && h >= 0.15) best = yb + h / bd.nrm.y; }
    return best === null ? null : [best, yb];
  };
  // (the top of whatever of it is at a place, for feet at a height: nothing where there is none, or where it is overhead and can be walked under)
  const capTop = (x, z, y) => {
    let best = null;
    for (const cp of caps) for (const bd of cp.bodies) { const r = bodyTop(bd, x, z); if (!r || (y !== undefined && r[1] > y + 1.8)) continue; if (best === null || r[0] > best) best = r[0]; }
    return best;
  };
  // (a block's shape, from its columns: a top, an underside, and at its edges the top brought down to the underside over one cell)
  const capGeo = (cells, bm, dm, planeAt, n) => {
    const index = new Map(), pos = [], nor = [], th = [], face = [], tri = [], quads = new Set();
    const high = (c, own) => { const t = cells.get(c); if (t === undefined) return own; const [x, z] = cellXZ(c); return planeAt(x, z) + (bm.get(c) ?? 0) + t; };
    const vert = (i, j, top, edge = false) => {
      const key = (j * DN + i) * 4 + (top ? 1 : 0) + (edge ? 2 : 0);
      let v = index.get(key);
      if (v !== undefined) return v;
      const c = j * DN + i, [x, z] = cellXZ(c), y = planeAt(x, z), has = cells.has(c);
      let t = cells.get(c) ?? 0, b = bm.get(c) ?? 0, d = dm.get(c) ?? 0;
      if (!has) for (const o of [c + 1, c - 1, c + DN, c - DN, c + DN + 1, c + DN - 1, c - DN + 1, c - DN - 1]) if (cells.has(o)) { b = bm.get(o) ?? 0; d = (dm.get(o) ?? 0) + cells.get(o); break; }
      v = pos.length / 3; index.set(key, v);
      pos.push(x, y + b + (top ? t : 0), z);
      const turf = top && has && d === 0 && !edge;
      th.push(top ? (turf ? t : d) : d + t); face.push(turf ? 1 : 0);
      if (top && has) { const own = y + b + t, hx = (high(c + 1, own) - high(c - 1, own)) / (2 * DCELL), hz = (high(c + DN, own) - high(c - DN, own)) / (2 * DCELL), l = Math.hypot(hx, 1, hz); nor.push(-hx / l, 1 / l, -hz / l); } else if (top) nor.push(n.x, n.y, n.z); else nor.push(-n.x, -n.y, -n.z);
      return v;
    };
    for (const c of cells.keys()) { const i = c % DN, j = (c - i) / DN; for (const [qi, qj] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) quads.add(qj * DN + qi); }
    for (const k of quads) {
      const i = k % DN, j = (k - i) / DN;
      // (a square at its edge, with a corner that is not of it, is the face it was cut or broken by: earth)
      const edge = !cells.has(k) || !cells.has(k + 1) || !cells.has(k + DN) || !cells.has(k + DN + 1);
      const a = vert(i, j, true, edge), b2 = vert(i + 1, j, true, edge), c = vert(i, j + 1, true, edge), d = vert(i + 1, j + 1, true, edge);
      tri.push(a, c, b2, b2, c, d);
      const e = vert(i, j, false), f = vert(i + 1, j, false), g = vert(i, j + 1, false), h = vert(i + 1, j + 1, false);
      tri.push(e, f, g, f, h, g);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('aThick', new THREE.Float32BufferAttribute(th, 1)); geo.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 1));
    geo.setIndex(tri);
    return geo;
  };
  const capSome = (bl) => { let q = 0, x = 0, z = 0; bl.some = []; for (const c of bl.cells.keys()) { const [cx, cz] = cellXZ(c); x += cx; z += cz; if (q++ % 5 === 0) bl.some.push([cx, cz]); } bl.mid = [x / Math.max(1, bl.cells.size), z / Math.max(1, bl.cells.size)]; };
  const capRemesh = (cap, bl) => { const old = bl.mesh.geometry; bl.mesh.geometry = capGeo(bl.cells, bl.b, bl.d, cap.planeAt, cap.n); old.dispose(); capSome(bl); };
  // (a block is no more: its mesh, its number, and the grass that rode on it)
  const capGone = (bl) => { group.remove(bl.mesh); bl.mesh.geometry.dispose(); for (const c of bl.cells.keys()) if (bl.id && rideMap[c] === bl.id) { rideMap[c] = 0; show(c); } if (bl.id) { riding[bl.id] = false; U.uRide.value[bl.id - 1].identity(); bl.id = 0; } bl.cells = new Map(); };
  // (a cut, and all that was cut from what it cut, put away: reset, and time wound back past it)
  const capDrop = (cap) => { for (const k of cap.kids) capDrop(k); for (const bl of cap.blocks) capGone(bl); cap.dead = true; const q = caps.indexOf(cap); if (q >= 0) caps.splice(q, 1); sendAll(U.tHeight.value); };
  /**
   * The Cleave's sheet through blocks that were cut before: each one it passes through is cut again. What of a block
   * is above the sheet becomes a block of its own, in the same frame as the one it came off and lying as that one
   * lies, which then goes on its way as any cut piece does; what is below keeps a flat cut top. Says how many.
   */
  const capRecut = ({ eye, n, d0, e1, e2, theta, reach, slide }) => {
    let made = 0;
    const flat = Math.hypot(slide.x, slide.z) || 1;
    for (const cp of [...caps]) {
      if (cp.phase === 'hang') continue;
      for (const bd of [...cp.bodies]) for (const bl of [...bd.blocks]) {
        // the sheet, as it lies in this block's own frame
        const nh = n.clone().applyQuaternion(capQ.copy(bd.q).invert());
        if (nh.y < 0.25) continue;
        capV.setFromMatrixPosition(bd.M);
        const dh = d0 - n.dot(capV), sheet = (x, z) => (dh - nh.x * x - nh.z * z) / nh.y, planeAt = cp.planeAt;
        const stay = new Map(), go = new Map(); let split = 0, most = 0, turf = false;
        for (const [c, t] of bl.cells) {
          const [x, z] = cellXZ(c), ref = planeAt(x, z), b = bl.b.get(c) ?? 0, d = bl.d.get(c) ?? 0, h = sheet(x, z) - ref;
          capW.set(x, ref + b + t * 0.5, z).applyMatrix4(bd.M);
          const vx = capW.x - eye.x, vy = capW.y - eye.y, vz = capW.z - eye.z, a = Math.atan2(vx * e2.x + vy * e2.y + vz * e2.z, vx * e1.x + vy * e1.y + vz * e1.z);
          if (Math.hypot(vx, vy, vz) > reach || a < -0.03 || a > theta + 0.03 || h >= b + t - 0.05) { stay.set(c, [t, b, d]); continue; }
          if (d === 0) turf = true;
          if (h <= b + 0.05) { go.set(c, [t, Math.max(0, b - h), d]); most = Math.max(most, t); continue; }
          split++; stay.set(c, [h - b, b, d + (b + t - h)]); go.set(c, [b + t - h, 0, d]); most = Math.max(most, b + t - h);
        }
        if (split < 12 || go.size < 40 || most < 0.5 || stay.size < 12) continue;
        let id = 0;
        if (turf) { for (let k = 1; k <= RIDES; k++) if (!riding[k]) { id = k; break; } if (!id) continue; riding[id] = true; }
        // what stays, with its flat new top
        bl.cells = new Map(); bl.b = new Map(); bl.d = new Map();
        for (const [c, [t, b, d]] of stay) { bl.cells.set(c, t); if (b) bl.b.set(c, b); if (d) bl.d.set(c, d); }
        capRemesh(cp, bl);
        // what goes, and takes its grass with it
        const kid = { cells: new Map(), b: new Map(), d: new Map(), id, un: 0, unf: 0, some: [], mid: [0, 0] };
        for (const [c, [t, b, d]] of go) { kid.cells.set(c, t); if (b) kid.b.set(c, b); if (d) kid.d.set(c, d); else if (id) { rideMap[c] = id; show(c); } }
        const root = cp.root ?? cp;
        const kc = { n: nh, planeAt: sheet, way: [slide.x / flat, slide.z / flat], steep: Math.sqrt(Math.max(0, 1 - n.y * n.y)), t: 0, phase: 'hang', blocks: [kid], bodies: [], kids: [], root, most, dead: false };
        kid.mesh = new THREE.Mesh(capGeo(kid.cells, kid.b, kid.d, sheet, nh), capMat);
        kid.mesh.frustumCulled = false; kid.mesh.castShadow = true; kid.mesh.receiveShadow = false; kid.mesh.matrixAutoUpdate = false;
        group.add(kid.mesh); capSome(kid);
        kc.bodies.push(capBody(kc, [kid], 2e9 + capRank++, bd)); capPose(kc, kc.bodies[0]);
        root.kids.push(kc); caps.push(kc);
        sendAll(U.tHeight.value);
        made++;
      }
    }
    return made;
  };
  /** Whatever of a block is within a blast is gone (dig): the blast and its dust are what hide the block's shape changing. */
  const capBite = (x, z, r) => {
    const rr = (0.8 * r) ** 2;
    for (const cp of [...caps]) {
      if (cp.phase === 'hang') continue;
      for (const bd of [...cp.bodies]) for (const bl of [...bd.blocks]) {
        let gone = 0;
        for (const [c, t] of [...bl.cells]) {
          const [cx, cz] = cellXZ(c); capW.set(cx, cp.planeAt(cx, cz) + (bl.b.get(c) ?? 0) + t, cz).applyMatrix4(bd.M);
          if (((capW.x - x) ** 2 + (capW.z - z) ** 2) / rr > 1 + 0.35 * (noise(cx * 0.7, cz * 0.7) - 0.5)) continue;
          bl.cells.delete(c); bl.b.delete(c); bl.d.delete(c); gone++;
          if (bl.id && rideMap[c] === bl.id) { rideMap[c] = 0; show(c); }
        }
        if (!gone) continue;
        if (bl.cells.size < 30) { capGone(bl); bd.blocks.splice(bd.blocks.indexOf(bl), 1); if (!bd.blocks.length) cp.bodies.splice(cp.bodies.indexOf(bd), 1); } else capRemesh(cp, bl);
        sendAll(U.tHeight.value);
      }
    }
  };
  const show = (c) => { heightData[c * 4 + 3] = THREE.DataUtils.toHalfFloat(rideMap[c]); heightData[c * 4] = THREE.DataUtils.toHalfFloat(madeAt[c] + dugMap[c]); heightData[c * 4 + 1] = THREE.DataUtils.toHalfFloat(dugMap[c]); heightData[c * 4 + 2] = THREE.DataUtils.toHalfFloat(bareMap[c]); };
  // The trees magic can touch: where each is, the boughs of its crown, and what has happened to it. (0 is no tree.)
  const trees = [null], treeData = new Uint8Array(TREES * TREE_ROWS * 4), treeTex = new THREE.DataTexture(treeData, TREES, TREE_ROWS, THREE.RGBAFormat, THREE.UnsignedByteType);
  treeTex.magFilter = treeTex.minFilter = THREE.NearestFilter;
  treeTex.needsUpdate = true;
  U.tTrees.value = treeTex;
  let growing = null;
  // (far: one of the far woods, only seen. far 2: one of the Vale's woods: few touches, but a tree that magic reaches, while there is room for it)
  // (the trees by the square they grew in, sixty-four metres a side: made when first asked for, and again if more have been grown since)
  let treesBy = null;
  const TG = 64, aboutOut = [];
  const treesAbout = (x0, z0, x1, z1) => {
    if (!treesBy || treesBy.n !== trees.length) { treesBy = new Map(); treesBy.n = trees.length; for (let i = 1; i < trees.length; i++) { const key = Math.floor(trees[i].x / TG) * 4096 + Math.floor(trees[i].z / TG); if (!treesBy.has(key)) treesBy.set(key, []); treesBy.get(key).push(i); } }
    aboutOut.length = 0;
    for (let i = Math.floor(x0 / TG); i <= Math.floor(x1 / TG); i++) for (let j = Math.floor(z0 / TG); j <= Math.floor(z1 / TG); j++) { const list = treesBy.get(i * 4096 + j); if (list) for (const t of list) aboutOut.push(t); }
    return aboutOut;
  };
  const begin = (x, z, y, h, r, far) => { growing = far === true || (far === 2 && (trees.length >= TREES * TREE_ROWS || parts.length >= PARTS - 1)) ? null : { id: trees.length, x, z, y, h, r, clumps: [], parts: [], kind: null, burnt: 0, frost: 0, burning: 0, warm: 0 }; if (growing) trees.push(growing); dabs.tree = solids.tree = growing ? growing.id : 0; };
  const end = () => { growing = null; dabs.tree = solids.tree = 0; dabs.part = solids.part = 0; };
  // The parts a tree is grown in, that it may be broken into: stretches of its trunk, and the boughs of its crown. (0 is no part.)
  const parts = [null];
  let seed2 = 9000;
  const newPart = (o) => { const id = parts.length; parts.push({ id, tree: growing.id, ...o }); growing.parts.push(id); return id; };
  /** A trunk that can be broken. It is one piece to look at, as it always was; but each stretch of its height is a part of its own, and where two
   * meet there is the pale wood that shows if they come apart. Under its foot, out of sight until it is torn up, the earth its roots hold. */
  function trunk(pts, rad, K, bark, o) {
    const g = knead(roll(pts, rad, { around: o.around, every: o.every }), o.amount, o.grain, seed++);
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), N = 80, S = [];
    for (let i = 0; i <= N; i++) S.push(curve.getPointAt(i / N));
    const yA = pts[0].y, yB = pts[pts.length - 1].y, cut = (k) => { if (k >= K) return N; const y = yA + ((yB - yA) * k) / K; let i = 0; while (i < N && S[i].y < y) i++; return i; };
    const ids = [];
    for (let k = 0; k < K; k++) { const a = S[cut(k)], b = S[cut(k + 1)]; ids.push(newPart({ kind: 'trunk', a: [a.x, a.y, a.z], b: [b.x, b.y, b.z], c: [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], r: rad((cut(k) + cut(k + 1)) / 2 / N), wide: o.wide ? o.wide((k + 0.5) / K) : 0 })); }
    const at = (y) => ids[Math.max(0, Math.min(K - 1, Math.floor(((y - yA) / (yB - yA)) * K)))];
    solids.add(g, bark, { bark: true, scale: o.scale, moss: o.moss, partOf: (cx, cy) => at(cy) });
    const disc = (i, up, part) => { const t = curve.getTangentAt(i / N); if (!up) t.negate(); const d = new THREE.CircleGeometry(rad(i / N) * 0.97, 9); d.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), t)); d.translate(S[i].x, S[i].y, S[i].z); solids.part = part; solids.add(d, '#e0bd8a', { scale: 7 }); };
    for (let k = 1; k < K; k++) { disc(cut(k), true, ids[k - 1]); disc(cut(k), false, ids[k]); }
    // (the earth its roots hold: a rough ball of it, no wider than the foot of the trunk and a little more)
    const rr = rad(0.0) * 0.8;
    solids.part = ids[0];
    solids.add(put(knead(ball(1, 2).scale(rr, rr * 0.5, rr), rr * 0.3, 2.4 / rr, seed2++, 5, rr * 0.6), pts[0].x, pts[0].y - rr * 0.3, pts[0].z, 0), '#3f2f24', { scale: 4 });
    // and the roots themselves: a few, going out and down from the foot
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + seed2 * 1.7, l = rr * (1.3 + 0.5 * ((i * 7) % 3)), b0 = pts[0]; solids.add(roll([V(b0.x + Math.cos(a) * rr * 0.4, b0.y + 0.15, b0.z + Math.sin(a) * rr * 0.4), V(b0.x + Math.cos(a) * l * 0.6, b0.y - 0.25, b0.z + Math.sin(a) * l * 0.6), V(b0.x + Math.cos(a + 0.3) * l, b0.y - 0.65, b0.z + Math.sin(a + 0.3) * l)], (u) => rad(0.3) * (0.42 - 0.34 * u), { around: 6, every: 0.3 }), bark, { bark: true, scale: 14 }); }
    solids.part = 0;
    return { ids, at };
  }

  // ============================================================================================== the maps of the ground
  say('Waking the meadow');
  await turn();
  {
    const N = DN, h = heightData = new Uint16Array(N * N * 4), kind = kindMap = new Uint8Array(N * N * 4);
    // (the Vale's streets and its path are walked along once, and the ground under them marked: asking of each of
    // four million cells how far it is from every street would take the morning)
    let trod = null;
    if (VALE) {
      trod = new Float32Array(N * N);
      const stamp = (x, z, r, soft) => {
        const i0 = Math.max(0, Math.floor((x - r - MAP.x0) / DCELL)), i1 = Math.min(N - 1, Math.ceil((x + r - MAP.x0) / DCELL)), j0 = Math.max(0, Math.floor((z - r - MAP.z0) / DCELL)), j1 = Math.min(N - 1, Math.ceil((z + r - MAP.z0) / DCELL));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const cx = MAP.x0 + (i + 0.5) * DCELL, cz = MAP.z0 + (j + 0.5) * DCELL, d = Math.hypot(cx - x, cz - z) + soft * noise(cx * 0.6, cz * 0.6), v = sstep(r, r * 0.4, d); if (v > trod[j * N + i]) trod[j * N + i] = v; }
      };
      const walkLine = (line, r) => { for (let q = 1; q < line.length; q++) { const [ax, az] = line[q - 1], [bx, bz] = line[q], l = Math.hypot(bx - ax, bz - az), steps = Math.max(1, Math.ceil(l / 0.5)); for (let s = 0; s <= steps; s++) stamp(ax + ((bx - ax) * s) / steps, az + ((bz - az) * s) / steps, r, 0.35); } };
      for (const [name, line] of Object.entries(LAND.streets)) walkLine(line, name === 'high' || name === 'cross' ? 2.4 : 1.8);
      walkLine(LAND.way, 1.5);
      stamp(LAND.square[0], LAND.square[1], LAND.square[2] + 2, 1.5);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = MAP.x0 + ((i + 0.5) / N) * MAP.size, z = MAP.z0 + ((j + 0.5) / N) * MAP.size, k = (j * N + i) * 4, y = ground(x, z);
      madeAt[j * N + i] = y; h[(j * N + i) * 4] = THREE.DataUtils.toHalfFloat(y);
      if (VALE) {
        // (the Vale: its ways, its shores, flowers where they were sown, grass but for rock and the deep of the woods; tilled ground bare in strips)
        const rock = landKind(x, z, 0), wood = landKind(x, z, 1), till = landKind(x, z, 3), dry = sstep(WATER + 0.05, WATER + 0.35, y);
        const bare = sstep(0.25, 0.6, rock), path = Math.max(trod[j * N + i], 0.75 * till) * dry, shore = sstep(WATER + 0.75, WATER + 0.2, y);
        kind[k] = path * 255; kind[k + 1] = shore * 255; kind[k + 2] = landKind(x, z, 2) * (1 - path) * (1 - shore) * (1 - bare) * 255; kind[k + 3] = (1 - path) * sstep(WATER + 0.02, WATER + 0.22, y) * (1 - 0.45 * wood) * (1 - bare) * 255;
        continue;
      }
      // the path, the lanes that leave it for each door, and the yards trodden bare
      const lane = Math.max(sstep(0.95, 0.35, nearLane(x, z) + 0.3 * noise(x * 0.7 + 9, z * 0.7)), 0.8 * sstep(-0.1, 0.6, inside(YARDS, x, z) + 0.5 * noise(x * 0.8, z * 0.8)));
      const path = Math.max(sstep(1.25, 0.5, nearWay(x, z) + 0.35 * noise(x * 0.6, z * 0.6)), lane) * sstep(WATER + 0.05, WATER + 0.35, y), w = wet(x, z);
      const shore = sstep(-1.6, -0.2, w), ring = Math.hypot(x - CIRCLE[0], z - CIRCLE[1]);
      // flowers: thick in drifts, none on the path, the shore or among the stones
      // (and thickest of all in a garden)
      const drift = Math.max(0.07 + 0.62 * sstep(0.12, 0.6, noise(x * 0.035 + 50, z * 0.035) + 0.5 * noise(x * 0.11, z * 0.11 + 9)), sstep(0, 0.5, inside(GARDENS, x, z))) * (1 - path) * (1 - shore);
      const grass = (1 - path) * sstep(WATER + 0.02, WATER + 0.22, y) * (1 - 0.55 * sstep(3.2, 1.6, ring));
      if (CITY) { kind[k] = 255; kind[k + 1] = 0; kind[k + 2] = 0; kind[k + 3] = 0; continue; }
      kind[k] = path * 255; kind[k + 1] = shore * 255; kind[k + 2] = drift * 255; kind[k + 3] = grass * 255;
    }
    const tex = (data, format, type) => { const t = new THREE.DataTexture(data, N, N, format, type); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; };
    U.tHeight.value = tex(h, THREE.RGBAFormat, THREE.HalfFloatType);
    U.tKind.value = tex(kind, THREE.RGBAFormat, THREE.UnsignedByteType);
  }
  // what has been done to the ground: nothing yet. Magic writes here.
  const STATE = VALE ? 1024 : 384, state = new Uint8Array(STATE * STATE * 4), stateTex = new THREE.DataTexture(state, STATE, STATE, THREE.RGBAFormat, THREE.UnsignedByteType);
  stateTex.magFilter = stateTex.minFilter = THREE.LinearFilter;
  stateTex.needsUpdate = true;
  U.tState.value = stateTex;
  // (sent to the card again when it changes, and only then, by its one stretch that changed: `sendRows`, above)
  const stateAll = () => sendAll(stateTex), stateRows = (i0, j0, i1, j1) => sendRows(stateTex, i0, j0, i1, j1);

  // ============================================================================================================ the sky
  say('Painting the sky');
  await turn();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { uNow: U.uNow, uSun: U.uSun, uZenith: { value: C(CITY ? '#050818' : '#2f79e6') }, uHorizon: { value: C(CITY ? '#30204a' : '#b9e2ff') }, uCloud: { value: CITY ? C('#3b2d4e') : C('#fffaf0').multiplyScalar(1.45) }, uCloudMid: { value: C(CITY ? '#231c38' : '#f6e4ee') }, uCloudShade: { value: C(CITY ? '#0e0e1e' : '#9fb4ea') }, uEclipse: { value: new THREE.Vector4(0, 0, 0, 0.023) }, uBlow: { value: new THREE.Vector4(0, 1, 0, 0) }, uBlowK: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir; uniform float uNow; uniform vec3 uSun; uniform vec4 uEclipse; uniform vec4 uBlow; uniform float uBlowK; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uCloud; uniform vec3 uCloudMid; uniform vec3 uCloudShade;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
      // how much cloud there is one way: heaped clouds with level bottoms, bigger and closer together toward the horizon
      float cloud(vec3 d) {
        vec2 p = d.xz / (d.y + 0.2) * 1.35 + vec2(uNow * 0.006, 0.0);
        float m = fbm(p * 0.9 + 3.0) + 0.22 * fbm(p * 3.3), ds = dot(d, uSun);
        // (none stands before the sun; and for Gather they draw right back from it)
        // (the gap they leave is no circle: its edge wanders, as theirs do)
        // (worked out only near the sun: the rest of the sky is as cheap as it was)
        if (ds > 0.7) { float gap = ds + 0.07 * (n2(p * 1.7 + 11.0) - 0.5) + 0.035 * (n2(p * 4.3 + 5.0) - 0.5); m -= 0.42 * max(smoothstep(0.9, 0.99, gap), uEclipse.x * smoothstep(0.7, 0.95, ds)); }
        // (Gather's landing: they are blown away in a ring that goes out across the sky from over the place)
        if (uBlowK > 0.0) m -= 0.55 * uBlowK * (1.0 - smoothstep(uBlow.w - 0.16, uBlow.w, acos(clamp(dot(d, uBlow.xyz), -1.0, 1.0))));
        return smoothstep(0.6, 0.76, m) * smoothstep(0.0, 0.07, d.y);
      }
      void main() {
        vec3 d = normalize(vDir);
        float up = clamp(d.y, 0.0, 1.0), toSun = max(dot(d, uSun), 0.0);
        vec3 col = mix(uHorizon, uZenith, pow(up, 0.55));
        // (the sun, and its glare: none of it when something stands before it)
        ${CITY ? `// (night over the city: its own glow low in the sky, amber and rose; stars higher, few, for all its light; and the moon)
        col = mix(col, mix(vec3(0.62, 0.27, 0.3), vec3(0.72, 0.4, 0.2), n2(d.xz * 2.0 + 3.0)), pow(1.0 - up, 7.0) * 0.6);
        { vec2 sp = d.xz / (d.y + 0.4) * 190.0; float st = h2(floor(sp)); vec2 sf = fract(sp) - 0.5; col += vec3(0.85, 0.9, 1.0) * step(0.9965, st) * smoothstep(0.35, 0.05, length(sf)) * smoothstep(0.12, 0.5, d.y) * (0.55 + 0.45 * sin(uNow * 1.7 + st * 300.0)); }
        col += vec3(0.8, 0.86, 1.0) * (smoothstep(0.99962, 0.99974, toSun) * (1.3 - 0.35 * n2(d.xy * 260.0)) + pow(toSun, 300.0) * 0.22 + pow(toSun, 24.0) * 0.07) * (1.0 - uEclipse.y);` : `col = mix(col, vec3(1.0, 0.93, 0.8), pow(toSun, 6.0) * 0.5 * (1.0 - uEclipse.y));
        col += vec3(1.0, 0.9, 0.7) * (pow(toSun, 900.0) * 30.0 + pow(toSun, 60.0) * 0.5) * (1.0 - uEclipse.y);`}
        // clouds, painted in three tones: lit where they face the sun, rose in their bodies, blue underneath
        float c = cloud(d);
        if (c > 0.0) {
          vec3 toS = normalize(uSun - d * dot(uSun, d));
          float c2 = cloud(normalize(d + toS * 0.045)), c3 = cloud(normalize(d - vec3(0.0, 0.05, 0.0)));
          float light = clamp((c - c2) * 2.2 + 0.55, 0.0, 1.0), under = clamp((c3 - c) * 1.5 + 0.2, 0.0, 1.0);
          vec3 cc = mix(uCloudShade, uCloudMid, smoothstep(0.15, 0.5, light));
          cc = mix(cc, uCloud, smoothstep(0.5, 0.85, light));
          cc = mix(cc, uCloudShade * 0.9, under * 0.5);
          col = mix(col, cc, c * 0.96);
        }
        if (uEclipse.y > 0.0 || uEclipse.z > 0.0) {
          // (Gather: something stands before the sun. The day goes out of the sky: deep blue overhead, and an ember of
          // light left along the whole horizon. What light gets round the thing is a thin hot ring at its edge and a
          // crown standing out from it in streamers; and as the spell grows, gold, in long rays)
          vec3 sx = normalize(cross(uSun, vec3(0.0, 1.0, 0.0))), sy = cross(sx, uSun);
          float ang = atan(dot(d, sy), dot(d, sx)), ts = max(dot(d, uSun), 0.0);
          float rays = 0.5 + 0.5 * sin(ang * 7.0 + 1.7 * sin(ang * 3.0 + uNow * 0.11)) * sin(ang * 19.0 - uNow * 0.07);
          float lum = dot(col, vec3(0.3, 0.5, 0.2));
          vec3 dusk = mix(vec3(0.56, 0.31, 0.15), vec3(0.035, 0.055, 0.14), smoothstep(-0.02, 0.4, d.y + 0.05 * (rays - 0.5)));
          col = mix(col, dusk * (0.3 + 1.0 * lum), uEclipse.y * 0.92);
          float past = max(acos(min(dot(d, uSun), 1.0)) - uEclipse.w, 0.0);
          float crown = exp(-past / 0.006) * 2.2 + exp(-past / 0.06) * (0.2 + 0.8 * rays) * 0.75 + exp(-past / 0.22) * 0.16;
          col += vec3(1.0, 0.95, 0.86) * crown * uEclipse.y;
          col = mix(col, dot(col, vec3(0.3, 0.5, 0.2)) * vec3(1.25, 0.95, 0.6), uEclipse.z * 0.5 * (1.0 - 0.6 * pow(ts, 1.5)));
          col += vec3(1.0, 0.8, 0.42) * uEclipse.z * (pow(ts, 5.0) * 0.62 * (0.15 + 0.85 * rays) + pow(ts, 16.0) * 0.5);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  group.add(sky);

  // ========================================================================================================= the ground
  say('Rolling out the grass');
  await turn();
  // (the land near by has a point for each cell of the picture of its height, and is set where the picture says as it
  // is drawn: so what is dug out of it, or heaped on it, is seen at once and costs nothing more)
  // The Vale's is too much for one sheet (four million points): it is laid in squares, a hundred and twenty-eight
  // cells a side, each drawn as finely as how far off it is asks (every cell, every second, fourth, eighth,
  // sixteenth), and not at all when it is out of sight. Each has a skirt hung down from its edge, so that where a
  // fine square meets a coarse one nothing shows through between them.
  const CHUNK = 128, LODS = [1, 2, 4, 8, 16];
  const landNear = VALE ? null : new THREE.PlaneGeometry(MAP.size - DCELL, MAP.size - DCELL, DN - 1, DN - 1).rotateX(-Math.PI / 2);
  landNear?.deleteAttribute('uv');
  const chunkGeo = (step) => {
    const n = CHUNK / step, pos = [], skirt = [], index = [], W2 = n + 3, at = (i, j) => (j + 1) * W2 + i + 1;
    // (a ring of points more all round: the same places as the edge, hung lower)
    for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) { const e = i < 0 || j < 0 || i > n || j > n; pos.push(Math.min(n, Math.max(0, i)) * step * DCELL, 0, Math.min(n, Math.max(0, j)) * step * DCELL); skirt.push(e ? 1.5 + 1.2 * step : 0); }
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) index.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSkirt', new THREE.Float32BufferAttribute(skirt, 1)); g.setIndex(index);
    // (how high the land in it stands is not known here: a ball about all it could be)
    g.boundingSphere = new THREE.Sphere(V(CHUNK * DCELL / 2, 55, CHUNK * DCELL / 2), Math.hypot(CHUNK * DCELL * 0.71, 75));
    return g;
  };
  const landMat = (near) => {
    const m = shadowed(air, {
      key: `land-${near}`, clear: false, dusk: false,
      vertexPars: `varying vec3 vWorld; varying vec3 vNw;${near === 'square' ? ' attribute float aSkirt;' : ''}`,
      vertex: near ? /* glsl */ `#include <begin_vertex>
  vec3 lAt = ${near === 'square' ? '(modelMatrix * vec4(position, 1.0)).xyz' : 'position'};
  vec2 lUv = mapUv(lAt.xz); float lE = 1.0 / ${DN}.0;
  transformed.y = texture2D(tHeight, lUv).r${near === 'square' ? ' - aSkirt' : ''};
  float lhx = texture2D(tHeight, lUv + vec2(lE, 0.0)).r - texture2D(tHeight, lUv - vec2(lE, 0.0)).r, lhz = texture2D(tHeight, lUv + vec2(0.0, lE)).r - texture2D(tHeight, lUv - vec2(0.0, lE)).r;
  vWorld = vec3(lAt.x, transformed.y, lAt.z); vNw = normalize(vec3(-lhx, 2.0 * uMap.w * lE, -lhz));` : '#include <begin_vertex>\n  vWorld = position; vNw = normal;',
      fragmentPars: 'varying vec3 vWorld; varying vec3 vNw;',
      fragment: /* glsl */ `
  ${CLEAR_ROUND ? 'if (uClearOn > 0.5 && clearGoneLand(vWorld)) discard;' : ''}
  vec2 xz = vWorld.xz, uv = mapUv(xz);
  float inMap = step(abs(uv.x - 0.5), 0.498) * step(abs(uv.y - 0.5), 0.498);
  ${near ? '' : 'if (inMap > 0.5) discard;'}
  vec4 lKind = mix(vec4(0.0, 0.0, 0.0, 1.0), texture2D(tKind, uv), inMap), lSt = stateAt(xz) * inMap;
  vec3 lRoot, lTip; meadow(xz, lRoot, lTip);
  float lD = distance(vWorld, cameraPosition);
  // near, it is the dark between the blades; further, where the blades give out, it is the grass itself seen from above
  vec3 lCol = mix(lRoot * 1.2, lTip * 0.8, smoothstep(5.0, 44.0, lD));
  // the far hills are wooded: darker in drifts
  lCol = mix(lCol, uG4 * 0.4, (1.0 - inMap) * smoothstep(0.42, 0.62, aNoise(xz * 0.02 + 5.0) * 0.7 + aNoise(xz * 0.07) * 0.3) * 0.8);
  // (burnt ground is not one black: char, and paler drifts of ash on it)
  lCol = mix(lCol, mix(uAsh * 0.7, vec3(0.2, 0.19, 0.18), smoothstep(0.4, 0.72, aNoise(xz * 1.9 + 11.0)) * 0.7 * lSt.r), max(lSt.r, min(1.0, lSt.b * 1.7)) * 0.92);
  lCol = mix(lCol, uEarth * (0.82 + 0.36 * smoothstep(0.3, 0.7, aNoise(xz * 1.3))), lKind.r);
  lCol = mix(lCol, mix(uSand, uEarth * 0.55, smoothstep(0.3, 0.8, aNoise(xz * 0.8))), lKind.g);
  ${VALE ? `{
    // (the Vale's steep and high ground is rock: grey, bedded, paler in bands; and snow lies on the heights, where it is not too steep to lie)
    float vSteep = 1.0 - normalize(vNw).y, vHigh = vWorld.y;
    float vRock = clamp(smoothstep(0.17, 0.3, vSteep + 0.06 * (aNoise(xz * 0.35) - 0.5)) + smoothstep(60.0, 94.0, vHigh + 10.0 * (aNoise(xz * 0.03) - 0.5)) * 0.85, 0.0, 1.0);
    vec3 vStone = mix(vec3(0.3, 0.3, 0.33), vec3(0.58, 0.55, 0.5), smoothstep(0.3, 0.7, aNoise(vec2(xz.x * 0.07 + xz.y * 0.05, vHigh * 0.6)) * 0.6 + aNoise(xz * 0.9) * 0.4));
    vStone *= 0.84 + 0.3 * aNoise(xz * 3.1);
    lCol = mix(lCol, vStone, vRock * (1.0 - lKind.r) * (1.0 - lKind.g));
    float vSnow = smoothstep(94.0, 106.0, vHigh + 7.0 * (aNoise(xz * 0.05 + 3.0) - 0.5)) * (1.0 - smoothstep(0.4, 0.6, vSteep));
    lCol = mix(lCol, vec3(0.92, 0.95, 1.0), vSnow);
  }` : ''}
  // (the city: its ground is asphalt, pavement and lots, worked out here from where it is (city.js, its plan): two
  // avenues crossing at the middle in a scramble crossing, its stripes across each arm and corner to corner over
  // it, and streets every eighty metres, with their own stripes where they meet. It is night: what light lies on
  // it is the street's own, from shop fronts along the pavements, the lamps over the avenues, the screens at the
  // crossing, and all of it thrown back by the wet of the road.)
  vec3 lCity = vec3(0.0), lWet = vec3(0.0);
  ${CITY ? `{
    const float cA = ${PLAN.A.toFixed(1)}, cAW = ${PLAN.AW.toFixed(1)}, cP = ${PLAN.P.toFixed(1)}, cS = ${PLAN.S.toFixed(1)}, cSW = ${PLAN.SW.toFixed(1)}, cZ0 = ${PLAN.ZEB0.toFixed(1)}, cZ1 = ${PLAN.ZEB1.toFixed(1)}, cDG = ${PLAN.DIAG.toFixed(1)}, cRCH = ${REACH.toFixed(1)};
    float cx = abs(xz.x), cz = abs(xz.y);
    // (how far from the nearest street's middle line, each way; none nearer the middle than the first)
    vec2 cg = abs(mod(xz + cP * 0.5, cP) - cP * 0.5);
    float sX = step(cP * 0.5, cz) * step(cz, cRCH), sZ = step(cP * 0.5, cx) * step(cx, cRCH);
    float aveX = step(cz, cA), aveZ = step(cx, cA), stX = step(cg.y, cS) * sX, stZ = step(cg.x, cS) * sZ;
    float cRoad = max(max(aveX, aveZ), max(stX, stZ));
    float cWalk = max(max(step(cz, cAW), step(cx, cAW)), max(step(cg.y, cSW) * sX, step(cg.x, cSW) * sZ)) * (1.0 - cRoad);
    float cWet = smoothstep(0.5, 0.74, aNoise(xz * 0.21 + 5.0) * 0.7 + aNoise(xz * 0.9) * 0.3);
    vec3 cAsph = vec3(0.115, 0.12, 0.135) * (0.8 + 0.3 * aNoise(xz * 0.9) + 0.12 * aNoise(xz * 7.0)) * (1.0 - 0.35 * cWet);
    vec3 cPave = vec3(0.5, 0.49, 0.48) * (0.9 + 0.14 * aNoise(xz * 2.0));
    cPave *= 1.0 - 0.16 * max(step(fract(xz.x * 1.25), 0.05), step(fract(xz.y * 1.25), 0.05));
    // (the kerb: a pale line where pavement meets road)
    float cKerb = cWalk * max(max(step(abs(cz - cA - 0.2), 0.2) * step(cA, cx), step(abs(cx - cA - 0.2), 0.2) * step(cA, cz)), max(step(abs(cg.y - cS - 0.2), 0.2) * sX, step(abs(cg.x - cS - 0.2), 0.2) * sZ));
    cPave = mix(cPave, vec3(0.66, 0.65, 0.62), cKerb);
    vec3 cLot = vec3(0.3, 0.3, 0.31) * (0.88 + 0.14 * aNoise(xz * 1.3)) * (1.0 - 0.14 * max(step(fract(xz.x / 3.0), 0.02), step(fract(xz.y / 3.0), 0.02)));
    vec3 cc = mix(mix(cLot, cPave, cWalk), cAsph, cRoad);
    // the scramble's stripes: across each arm (a ladder of white bars), and from corner to corner over the middle
    float cArm = max(step(cZ0, cx) * step(cx, cZ1) * step(cz, cA) * step(0.5, fract(xz.y * 0.8)), step(cZ0, cz) * step(cz, cZ1) * step(cx, cA) * step(0.5, fract(xz.x * 0.8)));
    float cd1 = abs(xz.x - xz.y) * 0.7071, cd2 = abs(xz.x + xz.y) * 0.7071;
    float cDiag = step(cx, cA) * step(cz, cA) * max(step(cd1, cDG) * step(0.5, fract((xz.x + xz.y) * 0.5657)), step(cd2, cDG) * step(0.5, fract((xz.x - xz.y) * 0.5657)));
    // (the lesser crossings: stripes over a street where it comes to an avenue or to another street, and over the avenue beside it)
    float cMeetX = max(step(abs(cx - cAW - 2.0), 1.6), step(abs(cg.x - cSW - 2.0), 1.6) * sZ), cMeetZ = max(step(abs(cz - cAW - 2.0), 1.6), step(abs(cg.y - cSW - 2.0), 1.6) * sX);
    float cZeb = max(stX * cMeetX * (1.0 - aveZ) * (1.0 - stZ) * step(0.5, fract(xz.y * 0.9)), stZ * cMeetZ * (1.0 - aveX) * (1.0 - stX) * step(0.5, fract(xz.x * 0.9)));
    cZeb = max(cZeb, max(aveX * step(abs(cg.x - cSW - 2.0), 1.6) * sZ * step(0.5, fract(xz.y * 0.9)), aveZ * step(abs(cg.y - cSW - 2.0), 1.6) * sX * step(0.5, fract(xz.x * 0.9))));
    // (lines down the avenues: one whole down the middle, broken ones between the lanes, and where to stop)
    float far1 = step(cZ1 + 2.5, cx), far2 = step(cZ1 + 2.5, cz);
    float cLane = max(step(cz, 0.14) * far1, step(cx, 0.14) * far2);
    cLane = max(cLane, max(step(abs(cz - cA * 0.5), 0.1) * far1 * step(fract(xz.x * 0.11), 0.5), step(abs(cx - cA * 0.5), 0.1) * far2 * step(fract(xz.y * 0.11), 0.5)));
    cLane = max(cLane, max(stX * step(cg.y, 0.09) * step(fract(xz.x * 0.14), 0.45) * step(cAW + 5.0, cx) * step(cSW + 5.0, cg.x), stZ * step(cg.x, 0.09) * step(fract(xz.y * 0.14), 0.45) * step(cAW + 5.0, cz) * step(cSW + 5.0, cg.y)));
    float cStop = max(step(abs(cx - cZ1 - 1.6), 0.28) * step(cz, cA), step(abs(cz - cZ1 - 1.6), 0.28) * step(cx, cA));
    float cWhite = max(max(max(cArm, cDiag), cZeb), max(cLane, cStop)) * (0.82 + 0.18 * aNoise(xz * 3.0));
    cc = mix(cc, vec3(0.66, 0.66, 0.65), cWhite * cRoad);
    lCol = cc;
    // ---- its light ----
    // (the colour of the street here: amber, rose, and now and then the blue of a sign)
    vec3 cHue = mix(mix(vec3(1.0, 0.7, 0.42), vec3(0.95, 0.42, 0.8), aNoise(xz * 0.03)), vec3(0.4, 0.8, 1.0), 0.55 * smoothstep(0.55, 0.8, aNoise(xz * 0.021 + 9.0)));
    float cIn = step(max(cx, cz), cRCH + 4.0);
    lCity = cHue * (0.44 * cWalk + 0.13 * cRoad + 0.07) * cIn;
    // (the lamps over the avenues, each a pool on the road under its arm; and those of the streets)
    float lt1 = mod(cx - 30.0 + 13.5, 27.0) - 13.5, lt2 = mod(cz - 30.0 + 13.5, 27.0) - 13.5, la = cA - 1.2;
    float cPool = exp(-(lt1 * lt1 + (cz - la) * (cz - la)) / 34.0) * step(16.0, cx) * step(cx, cRCH) + exp(-(lt2 * lt2 + (cx - la) * (cx - la)) / 34.0) * step(16.0, cz) * step(cz, cRCH);
    float st1 = mod(xz.x + 226.0, 40.0) - 20.0, st2 = mod(xz.y + 226.0, 40.0) - 20.0;
    cPool += 0.7 * (exp(-(st1 * st1 + cg.y * cg.y) / 40.0) * sX * step(cz, 2.5 * cP) * step(cAW, cx) + exp(-(st2 * st2 + cg.x * cg.x) / 40.0) * sZ * step(cx, 2.5 * cP) * step(cAW, cz)) * step(max(cx, cz), cRCH);
    lCity += vec3(1.0, 0.84, 0.6) * cPool * 0.6;
    // (the crossing itself, under its screens: lit by whatever picture they show now)
    float cSc = floor(uNow / 5.0), cK = aHash(vec2(cSc, 3.0));
    lCity += mix(vec3(0.9, 0.9, 1.0), 0.5 + 0.5 * cos(6.2832 * (cK + vec3(0.0, 0.33, 0.67))), 0.6) * (0.85 + 0.5 * exp(-fract(uNow / 5.0) * 30.0)) * exp(-dot(xz, xz) / 2600.0) * 0.36;
    // (and the wet of the road throws it back: long smears of it, the brighter where water stands)
    float cSmear = smoothstep(0.35, 0.8, aNoise(xz * vec2(0.9, 0.16) + 7.0)) * aveX + smoothstep(0.35, 0.8, aNoise(xz * vec2(0.16, 0.9) + 3.0)) * aveZ * (1.0 - aveX) + smoothstep(0.4, 0.8, aNoise(xz * 0.4 + 1.0)) * (1.0 - max(aveX, aveZ));
    lWet = (cHue * 0.05 + lCity * 0.07) * cRoad * (0.35 + 0.65 * cSmear) * (0.5 + 1.2 * cWet) * (1.0 - cWhite) * cIn;
  }` : ''}
  // Dug ground. What is under the meadow lies in layers, and a hole shows them as rings down its sides: a dark line of
  // topsoil under the turf, brown earth, ochre clay, and stony ground at the bottom of a deep one. Earth thrown out
  // and heaped is loose: brown, and dark where it is damp. (None of it is one flat colour, and its edge is ragged.)
  vec4 lHt = texture2D(tHeight, uv) * inMap; float lDug = lHt.g, lDeep = max(-lDug, 0.0), lHeap = max(lDug, 0.0);
  float lBare = smoothstep(0.22, 0.5, lHt.b + (aNoise(xz * 2.1 + 4.0) - 0.5) * 0.4 + (aNoise(xz * 7.0) - 0.5) * 0.15);
  if (lBare > 0.0) {
    float lw = lDeep + (aNoise(xz * 0.9 + 5.0) - 0.5) * 0.34 + (aNoise(xz * 4.0 + 9.0) - 0.5) * 0.1;
    vec3 lE0 = mix(${EARTH[0]}, ${EARTH[1]}, smoothstep(0.16, 0.24, lw));
    lE0 = mix(lE0, ${EARTH[2]}, smoothstep(0.95, 1.05, lw));
    lE0 = mix(lE0, ${EARTH[3]}, smoothstep(1.95, 2.08, lw));
    // (a thin dark seam where one layer gives way to the next; and stones in the lowest)
    lE0 *= 1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.05, abs(lw - 1.0))) - 0.28 * (1.0 - smoothstep(0.0, 0.05, abs(lw - 2.0)));
    lE0 *= 0.9 + 0.2 * smoothstep(0.2, 0.8, aNoise(xz * 2.3 + 3.0));
    lE0 = mix(lE0, vec3(0.42, 0.39, 0.35), smoothstep(1.95, 2.1, lw) * smoothstep(0.66, 0.74, aNoise(xz * 2.6 + 40.0)) * 0.6);
    // (deeper: grey rock, in beds, and then the dark rock under all)
    lE0 = mix(lE0, vec3(0.4, 0.39, 0.38) * (0.85 + 0.3 * aNoise(vec2(xz.x * 0.3, lw * 3.0))), smoothstep(3.9, 4.2, lw));
    lE0 = mix(lE0, vec3(0.2, 0.19, 0.21) * (0.85 + 0.3 * aNoise(xz * 1.7 + 77.0)), smoothstep(7.8, 8.4, lw));
    lE0 *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.07, abs(lw - 4.05))) - 0.3 * (1.0 - smoothstep(0.0, 0.08, abs(lw - 8.1)));
    // (what was thrown out: clods, lighter where they have dried)
    vec3 lE1 = mix(${EARTH[0]} * 1.7, ${EARTH[1]} * 1.05, smoothstep(0.15, 0.85, aNoise(xz * 1.9 + 13.0)));
    lE0 = mix(lE0, lE1, smoothstep(0.0, 0.06, lHeap) * (1.0 - smoothstep(0.0, 0.1, lDeep)));
    // (soot where it was burnt, in streaks: never the whole of it black)
    lE0 = mix(lE0, uAsh * 1.4, lSt.r * 0.5 * smoothstep(0.4, 0.75, aNoise(xz * 1.1 + 31.0)));
    lCol = mix(lCol, lE0, lBare);
  }
  // frost lies on whatever is there: grass, a path, a shore
  lCol = mix(lCol, uFrost * (0.78 + 0.14 * aNoise(xz * 2.2 + 3.0)), lSt.g * 0.85);
  vec3 lN = normalize(vNw + lBare * 0.3 * vec3(aNoise(xz * 4.3 + 1.0) - 0.5, 0.0, aNoise(xz * 4.3 + 7.0) - 0.5));
  // (dug ground shades itself: the side of a hole toward the sun throws its shadow across the floor. The picture of
  // the ground's height is walked toward the sun a little way, and only where the ground has been dug.)
  float lSelf = 1.0, lHollow = 0.0;
  if (lBare > 0.0) for (int i = 1; i <= 9; i++) { vec3 lq = vWorld + vec3(0.0, 0.05, 0.0) + uSun * (float(i) * 0.75); lSelf = min(lSelf, smoothstep(-0.22, 0.03, lq.y - texture2D(tHeight, mapUv(lq.xz)).r)); }
  // (and a hollow is dark: what lies lower than the ground a pace to each side of it sees less of the sky, and less of the sun)
  if (lBare > 0.0) { float le = 1.1 * uMap.z; lHollow = clamp((0.25 * (texture2D(tHeight, uv + vec2(le, 0.0)).r + texture2D(tHeight, uv - vec2(le, 0.0)).r + texture2D(tHeight, uv + vec2(0.0, le)).r + texture2D(tHeight, uv - vec2(0.0, le)).r) - vWorld.y) * 1.3, 0.0, 0.8); }
  float lSun = smoothstep(-0.1, 0.55, dot(lN, uSun)) * outgoingLight.g * lSelf * (1.0 - 0.6 * lHollow);
  // (the bottom of a hole sees less of the sky)
  vec3 lC = lit(lCol, lSun * mix(1.0, 0.62, lKind.a * (1.0 - lBare)), (1.0 - 0.55 * smoothstep(0.3, 2.4, lDeep) - 0.15 * smoothstep(3.0, 12.0, lDeep)) * (1.0 - 0.75 * lHollow)) + lCol * lamps(vWorld);
  // where it is alight the ground glows between the blades; and a seal is drawn on it in light
  float lTurf = (1.0 - lKind.r) * (1.0 - lKind.g) * (1.0 - lBare);
  lC += vec3(2.2, 0.55, 0.06) * lSt.b * smoothstep(0.35, 0.75, aNoise(xz * 5.0 + uNow * vec2(0.7, 1.3))) * lTurf;
  lC += vec3(1.6, 0.3, 0.03) * lTurf * lSt.r * (1.0 - lSt.b) * smoothstep(0.78, 0.9, aNoise(xz * 9.0 + 17.0)) * (0.5 + 0.5 * sin(uNow * 2.0 + xz.x * 3.0)) * step(lSt.r, 0.98);
  lC += lCol * lCity + lWet * (1.0 - lBare);
  lC += sealLight(xz) * 1.1;
  gl_FragColor = vec4(air(lC, vWorld), 1.0);`,
    });
    return m;
  };
  const squares = [];
  {
    if (VALE) {
      const geos = LODS.map(chunkGeo), mat = landMat('square'), side = DN / CHUNK;
      for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
        const m = new THREE.Mesh(geos[LODS.length - 1], mat);
        m.position.set(MAP.x0 + (i * CHUNK + 0.5) * DCELL, 0, MAP.z0 + (j * CHUNK + 0.5) * DCELL); m.updateMatrix(); m.matrixAutoUpdate = false; m.updateMatrixWorld(true);
        m.receiveShadow = true; m.frustumCulled = true;
        squares.push({ m, geos, cx: m.position.x + CHUNK * DCELL / 2, cz: m.position.z + CHUNK * DCELL / 2, lod: LODS.length - 1 });
        group.add(m);
      }
    } else {
      const near = new THREE.Mesh(landNear, landMat(true));
      near.receiveShadow = true; near.frustumCulled = false;
      group.add(near);
    }
    // (beyond the square the pictures are laid over: land that is only seen. The Vale's goes on a long way past its mountains.)
    const wide = VALE ? 6400 : 1800, fg = new THREE.PlaneGeometry(wide, wide, 300, 300).rotateX(-Math.PI / 2), p = fg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, VALE ? ground(x, z) - 0.6 + 26 * sstep(0, 900, Math.max(Math.abs(x), Math.abs(z)) - MAP.size / 2) * (noise(x * 0.004 + 3, z * 0.004) + 0.4) : ground(x, z) - 0.25); }
    fg.computeVertexNormals();
    const far = new THREE.Mesh(fg, landMat(false));
    far.frustumCulled = false;
    group.add(far);
  }
  /** Each square of the Vale's land, as fine as it need be from where the eye is. */
  const landFrame = (eye) => {
    const half = CHUNK * DCELL * 0.71;
    for (const s of squares) {
      const d = Math.hypot(eye.x - s.cx, eye.z - s.cz) - half, lod = d < 90 ? 0 : d < 230 ? 1 : d < 480 ? 2 : d < 950 ? 3 : 4;
      if (lod !== s.lod) { s.lod = lod; s.m.geometry = s.geos[lod]; }
    }
  };
  // What is cut off the land (see `cap`): painted as the land is. On top, the green the meadow is where it came from,
  // as grass is seen from a little way off; beneath, and where it thins to nothing at its edge, the layers of the earth.
  const capMat = shadowed(air, {
    key: 'cap', side: THREE.DoubleSide, clear: false, dusk: false,
    vertexPars: 'attribute float aThick; attribute float aFace; varying vec3 vWorld; varying vec3 vNw; varying vec2 vHome; varying float vThick; varying float vFace;',
    vertex: '#include <begin_vertex>\n  vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz; vNw = normalize(mat3(modelMatrix) * normal); vHome = position.xz; vThick = aThick; vFace = aFace;',
    fragmentPars: 'varying vec3 vWorld; varying vec3 vNw; varying vec2 vHome; varying float vThick; varying float vFace;',
    fragment: /* glsl */ `
  vec3 cRoot, cTip; meadow(vHome, cRoot, cTip);
  float cw = vThick + (aNoise(vHome * 0.9 + 5.0) - 0.5) * 0.34 + (aNoise(vHome * 4.0 + 9.0) - 0.5) * 0.1;
  vec3 cE = mix(${EARTH[0]}, ${EARTH[1]}, smoothstep(0.16, 0.24, cw));
  cE = mix(cE, ${EARTH[2]}, smoothstep(0.95, 1.05, cw));
  cE = mix(cE, ${EARTH[3]}, smoothstep(1.95, 2.08, cw));
  cE *= 1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.05, abs(cw - 1.0))) - 0.28 * (1.0 - smoothstep(0.0, 0.05, abs(cw - 2.0)));
  cE *= 0.9 + 0.2 * smoothstep(0.2, 0.8, aNoise(vHome * 2.3 + 3.0));
  // (the turf: strokes of the meadow's two greens, as its grass is at a distance)
  vec3 cG = mix(cRoot * 1.3, cTip * 0.82, smoothstep(0.25, 0.7, aNoise(vHome * 3.1) * 0.6 + aNoise(vHome * 9.0 + 4.0) * 0.4));
  vec3 cCol = vFace > 0.5 ? mix(cE, cG, smoothstep(0.1, 0.32, vThick)) : cE;
  vec3 cN = normalize(vNw);
  float cSun = smoothstep(-0.1, 0.55, dot(cN, uSun)) * outgoingLight.g;
  gl_FragColor = vec4(air(lit(cCol, cSun * (vFace > 0.5 ? 0.8 : 1.0), 1.0) + cCol * lamps(vWorld), vWorld), 1.0);`,
  });
  // grass in two rings, and the flowers
  const lawns = [
    createGrass(air, { count: 300000, tile: 30, segs: 4, fade: [10, 15, 6, -100], size: [0.016, 0.42, 0.012], seed: 11 }),
    createGrass(air, { count: 420000, tile: 104, segs: 2, fade: [34, 52, 14, 9], size: [0.03, 0.46, 0.022], seed: 23 }),
    createFlowers(air, { count: 110000, tile: 84, fade: [32, 42, 8, -100], seed: 37 }),
  ];
  // (Not in the city: its ground is bare everywhere, so every blade and flower there is of no size; and all of them,
  // near four million triangles, were given to the card each frame to draw nothing. They are made all the same, so
  // that what is scattered by chance after them falls where it fell: the city is drawn as it was, to the pixel.)
  if (!CITY) group.add(...lawns);

  // ============================================================================================================= water
  {
    const water = new THREE.Mesh(new THREE.CircleGeometry(VALE ? 1500 : 270, 120).rotateX(-Math.PI / 2).translate(0, WATER, 0), new THREE.ShaderMaterial({
      uniforms: { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), uDeep: { value: C('#2a78a4') }, uShallow: { value: C('#6fd0c4') }, uSkyLow: { value: C('#b9e2ff') }, uSkyHigh: { value: C('#3f86ea') } },
      vertexShader: /* glsl */ `varying vec3 vWorld; void main() { vWorld = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: AIR + GROUND + (CLEAR_ROUND ? '#define air(c, w) airS(c, w)\n' : '') + /* glsl */ `
        varying vec3 vWorld; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSkyLow; uniform vec3 uSkyHigh;
        // Cracks in ice: long and nearly straight, running a few ways, each there for a stretch and then not, some
        // broad and some no more than a hair.
        float cracks(vec2 p) {
          float m = 0.0;
          // (none is straight: each bends as it goes, and jogs)
          p += (vec2(aNoise(p * 0.3), aNoise(p * 0.3 + 19.0)) - 0.5) * 1.8 + (vec2(aNoise(p * 1.9 + 7.0), aNoise(p * 1.9 + 43.0)) - 0.5) * 0.22;
          for (int k = 0; k < 3; k++) {
            float fk = float(k), an = fk * 1.07 + 0.4 + 0.3 * sin(fk * 5.0), fr = 0.36 + 0.13 * fk;
            vec2 d = vec2(cos(an), sin(an));
            float f = dot(p, d) * fr + fk * 3.7, id = floor(f), h = aHash(vec2(id, fk * 7.0)), h2 = aHash(vec2(id + 31.0, fk * 3.0));
            float there = smoothstep(0.5, 0.56, aNoise(vec2(id * 5.3 + fk * 11.0, dot(p, vec2(-d.y, d.x)) * 0.13 + h * 30.0)));
            m = max(m, (1.0 - smoothstep(0.0, 0.007 + 0.045 * h * h * h, abs(fract(f) - (0.25 + 0.5 * h2)) / fr)) * there);
          }
          return m;
        }
        void main() {
          // (taken out of a domain's round with the land: the Unlimited Void, void.js)
          ${CLEAR_ROUND ? 'if (uClearOn > 0.5 && clearGoneLand(vWorld)) discard;' : ''}
          vec2 xz = vWorld.xz;
          vec4 wh = texture2D(tHeight, mapUv(xz)); float depth = vWorld.y - wh.r;
          // (nor over land that was cut away far under it: scoop)
          if (depth < -0.02) discard;
          if (wh.g < -0.5) { float deepest = depth; for (int q = 0; q < 4; q++) { vec2 o = (q == 0 ? vec2(2.5, 0.0) : q == 1 ? vec2(-2.5, 0.0) : q == 2 ? vec2(0.0, 2.5) : vec2(0.0, -2.5)); vec4 nh = texture2D(tHeight, mapUv(xz + o)); if (nh.g < -0.5) deepest = max(deepest, vWorld.y - nh.r); } if (deepest > ${PIT.toFixed(2)}) discard; }
          vec4 st = stateAt(xz);
          vec3 V = normalize(cameraPosition - vWorld);
          // ripples: long soft ones, drawn out along the way the water goes
          vec2 f = xz * vec2(0.55, 1.6) + vec2(uNow * 0.35, 0.0);
          float r1 = aNoise(f), r2 = aNoise(f * 2.3 + 9.0 - vec2(uNow * 0.2, 0.0));
          vec3 N = normalize(vec3((r1 - 0.5) * 0.22, 1.0, (r2 - 0.5) * 0.22));
          float fres = pow(1.0 - max(dot(V, N), 0.0), 3.0);
          vec3 bed = mix(uShallow, uDeep, smoothstep(0.0, 0.6, depth));
          vec3 refl = mix(uSkyLow, uSkyHigh, clamp(reflect(-V, N).y * 1.4, 0.0, 1.0));
          vec3 col = mix(lit(bed, 0.75, 1.0), refl * 1.05, clamp(0.12 + fres * 0.85, 0.0, 1.0));
          // painted streaks of light on it, and where the sun is, glints
          col += vec3(1.0) * smoothstep(0.6, 0.74, r1 * 0.6 + r2 * 0.4) * 0.07;
          col += uSunCol * smoothstep(0.93, 0.97, aNoise(xz * vec2(3.0, 9.0) + vec2(uNow * 1.1, uNow * 0.3))) * pow(max(dot(reflect(-V, N), uSun), 0.0), 6.0) * 5.0;
          // a pale line where it meets the land
          float foam = 1.0 - smoothstep(0.02, 0.09, depth + (aNoise(xz * 4.0 + uNow * 0.25) - 0.5) * 0.06);
          col = mix(col, vec3(1.25), foam * 0.75);
          // frozen: pale ice, cracked, with a little of the sky in it and no ripple
          float ice = smoothstep(0.3, 0.55, st.g);
          if (ice > 0.0) {
            // Ice is looked into, not at: cracks on its face, and cracks seen again deeper down, dimmer and bluer,
            // sliding under the first as the eye moves. Bubbles are caught in it, and frost lies on it in drifts.
            vec2 into = V.xz / max(V.y, 0.3);
            float body = aNoise(xz * 0.5 + 3.0) * 0.6 + aNoise(xz * 1.7) * 0.4;
            vec3 iceCol = mix(vec3(0.22, 0.54, 0.8), vec3(0.62, 0.86, 0.97), body) * mix(1.08, 0.86, smoothstep(0.0, 0.6, depth));
            float c0 = cracks(xz), c1 = cracks(xz - into * 0.1 + 31.0), c2 = cracks(xz * 0.8 - into * 0.26 + 77.0);
            iceCol += vec3(0.2, 0.5, 0.8) * c2 * 0.4 + vec3(0.5, 0.82, 1.0) * c1 * 0.55;
            vec2 bp = (xz - into * 0.16) * 9.0;
            iceCol += vec3(0.6, 0.85, 1.0) * 0.5 * step(0.9, aHash(floor(bp))) * (1.0 - smoothstep(0.1, 0.36, length(fract(bp) - 0.5))) * smoothstep(0.52, 0.72, aNoise(xz * 0.6 + 50.0));
            vec3 iced = lit(iceCol, 0.85, 1.0);
            iced = mix(iced, mix(uSkyLow, uSkyHigh, clamp(V.y * 1.4, 0.0, 1.0)) * 1.05, clamp(0.03 + pow(1.0 - max(V.y, 0.0), 3.0) * 0.3, 0.0, 0.35));
            iced = mix(iced, lit(vec3(0.93, 0.98, 1.0), 1.0, 1.0), c0 * 0.92);
            // (it is frosted over, white and matt, with windows of clear ice in it: nothing like the water beside it)
            float drift = smoothstep(0.4, 0.68, aNoise(xz * 0.45 + 13.0) * 0.65 + aNoise(xz * 1.9 + 5.0) * 0.35);
            iced = mix(iced, lit(vec3(0.84, 0.93, 1.0), 0.92, 1.0), 0.1 + drift * 0.78);
            iced += uSunCol * pow(max(dot(reflect(-V, vec3(0.0, 1.0, 0.0)), uSun), 0.0), 50.0) * 2.2 * (1.0 - drift);
            // snow lies along its edge
            iced = mix(lit(vec3(0.96, 0.98, 1.0), 0.95, 1.0), iced, smoothstep(0.5, 0.96, st.g));
            col = mix(col, iced, ice);
          }
          col += (mix(bed, vec3(1.0), 0.3) * lamps(vWorld)) + sealLight(xz) * 0.9;
          gl_FragColor = vec4(air(col, vWorld), 1.0);
        }`,
    }));
    water.frustumCulled = false;
    group.add(water);
    for (const [sx, sz] of STEPS) solids.add(put(knead(ball(1, 3).scale(0.55 + 0.1 * R(), 0.2, 0.5 + 0.1 * R()), 0.05, 2.5, seed++), sx, WATER - 0.02, sz, R() * 3), any(['#b4aea4', '#c0b8aa', '#a8a298']), { scale: 1.6, moss: 0.25 });
  }

  // ============================================================================================================= trees
  say('Growing the trees');
  await turn();
  const GREEN = { ramp: ['#0f4a3a', '#1f7a3c', '#4fa83a', '#9fd040', '#e2e85a'].map(C), gold: C('#f4d84a') };
  const WARM = { ramp: ['#1f5236', '#3c8a3a', '#84b838', '#cfd844', '#f6ec6a'].map(C), gold: C('#ffd24a') };
  const PINE = { ramp: ['#062a30', '#0d4038', '#1b5c40', '#3c8448', '#86b050'].map(C) };
  const FAR = { ramp: ['#134a3c', '#256e40', '#4f983e', '#93c446', '#d8e060'].map(C), gold: C('#ecd658') };
  const ramp = (pal, t) => { t = Math.min(0.999, Math.max(0, t)) * 4; const i = Math.floor(t); return tmp.copy(pal.ramp[i]).lerp(pal.ramp[i + 1], t - i); };
  /** A bough of leaves: a dark mass, and touches of leaves all over it and loosely round its edge. `mid`: the middle of the whole crown. */
  function clump(c, r, pal, mid, { leaf = 0.2, dens = 150, squash = 0.8, sway = 0.6 } = {}, part = 0) {
    if (Math.hypot(c.x - HOME[0], c.z - HOME[1]) < 80) crowns.push([c.x, c.y, c.z, r]);
    growing?.clumps.push([c.x, c.y, c.z, r, part]);
    dabs.part = part;
    nrm.copy(c).sub(mid).normalize();
    dabs.add(c.x, c.y - r * 0.08, c.z, { w: r * 0.86, h: r * 0.8 * squash, turn: R() * TAU, seed: R(), kind: 2, colour: ramp(pal, 0.12 + 0.1 * R()), normal: nrm.clone(), inner: 0.35, sway });
    const n = Math.round(dens * r * r);
    for (let i = 0; i < n * 1.3; i++) {
      const edge = i >= n, u = R() * 2 - 1, a = R() * TAU, s = Math.sqrt(1 - u * u), k = edge ? 0.95 + 0.32 * R() : 0.4 + 0.6 * Math.cbrt(R());
      const px = c.x + Math.cos(a) * s * r * k, py = c.y + u * r * squash * k, pz = c.z + Math.sin(a) * s * r * k;
      // (which way out of the crown it faces: half from the bough it is on, half from the whole tree)
      nrm.set(Math.cos(a) * s, u, Math.sin(a) * s).multiplyScalar(0.55).add(V(px - mid.x, py - mid.y, pz - mid.z).normalize().multiplyScalar(0.75)).normalize();
      // (its own green: lighter the more it faces the sky and the sun, with a little chance in it)
      const tone = 0.2 + 0.5 * (nrm.dot(SUN) * 0.5 + 0.5) + 0.22 * (nrm.y * 0.5 + 0.5) + 0.2 * (R() - 0.5) + (edge ? 0.05 : 0);
      ramp(pal, tone);
      if (pal.gold && tone > 0.7 && R() < 0.12) tmp.lerp(pal.gold, 0.5);
      tmp.offsetHSL((R() - 0.5) * 0.025, 0, (R() - 0.5) * 0.04);
      const w = leaf * (0.75 + 0.6 * R()) * (edge ? 0.8 : 1);
      dabs.add(px, py, pz, { w, turn: R() * TAU, seed: R(), kind: 0, colour: tmp, normal: nrm.clone(), inner: edge ? 1 : 0.45 + 0.55 * Math.min(1, k), sway });
    }
  }
  /** A round tree: a trunk that forks, boughs out to its crown, and the crown a dome of boughs of leaves. */
  function tree(x, z, { h = 9, spread = 4, pal = GREEN, lean = 0, far = false, bark = '#8f5a3c' } = {}) {
    const y0 = ground(x, z) - 0.25, r0 = 0.1 + h * 0.034;
    begin(x, z, y0, h, spread, far);
    const fork = V(x + lean * 0.4 + (R() - 0.5) * 0.4, y0 + h * 0.42, z + (R() - 0.5) * 0.4), top = V(x + lean, y0 + h * 0.66, z + (R() - 0.5) * 0.5), mid = V(x + lean, y0 + h * 0.66, z);
    let stem = null, core = 0;
    if (!far) {
      growing.kind = 'tree';
      stem = trunk([V(x, y0, z), V(x + lean * 0.1 + (R() - 0.5) * 0.3, y0 + h * 0.2, z + (R() - 0.5) * 0.3), fork, top], (t) => r0 * (1.3 - 0.95 * t) * (1 + 0.9 * Math.max(0, 0.1 - t) / 0.1), 4, bark, { around: 12, every: 0.3, amount: 0.03, grain: 2.2, scale: 13, moss: 0.35 });
      // (the middle of the crown is one part; each bough that reaches out from it is another)
      core = newPart({ kind: 'crown', c: [mid.x, mid.y + spread * 0.5, mid.z], side: spread * 1.0, to: stem.ids[3], at: [top.x, top.y, top.z] });
      colliders.push({ x, z, r: r0 + 0.25, tree: growing });
    } else {
      // (one of a wood: the whole of it is one part, so that it can go over, or be thrown, as one thing)
      if (growing) { growing.kind = 'tree'; core = newPart({ kind: 'trunk', light: true, a: [x, y0, z], b: [top.x, top.y, top.z], c: [(x + top.x) / 2, (y0 + top.y) / 2, (z + top.z) / 2], r: r0, wide: 0 }); solids.part = core; colliders.push({ x, z, r: r0 + 0.2, tree: growing }); }
      solids.add(roll([V(x, y0, z), top], (t) => r0 * (1.2 - 0.8 * t), { around: far === 2 ? 4 : 6, every: far === 2 ? 3 : 1.5 }), bark, { bark: true, scale: 5 });
      solids.part = 0;
    }
    // (one of a wood (far 2): there are thousands, so each is a few broad touches: a top and two boughs)
    const boughs = far === 2 ? 2 : far ? 4 : 7, opts = far === 2 ? { leaf: 0.95, dens: 7 } : far ? { leaf: 0.42, dens: 34 } : {};
    clump(top.clone().add(V(0, spread * 0.55, 0)), spread * 0.52, pal, mid, opts, core);
    if (!far) for (let i = 0; i < 3; i++) clump(top.clone().add(V((R() - 0.5) * spread * 0.9, spread * (0.5 + 0.3 * R()), (R() - 0.5) * spread * 0.9)), spread * 0.36, pal, mid, opts, core);
    for (let i = 0; i < boughs; i++) {
      const a = (i / boughs) * TAU + R() * 0.6, out = spread * (0.62 + 0.22 * R()), end = V(mid.x + Math.cos(a) * out, mid.y + (R() - 0.25) * spread * 0.4, mid.z + Math.sin(a) * out);
      let bough = far ? core : 0;
      if (!far) {
        const from = fork.clone().lerp(top, R() * 0.7);
        bough = newPart({ kind: 'crown', c: [end.x, end.y + spread * 0.1, end.z], side: spread * 0.6, to: stem.at(from.y), at: [from.x, from.y, from.z] });
        solids.part = bough;
        solids.add(roll([from, from.clone().lerp(end, 0.55).add(V(0, 0.2 * out, 0)), end], (t) => r0 * (0.42 - 0.34 * t), { around: 7, every: 0.45 }), bark, { bark: true, scale: 16 });
        solids.part = 0;
      }
      clump(end, spread * (0.4 + 0.12 * R()), pal, mid, opts, bough);
      if (!far) clump(V(end.x + (R() - 0.5) * spread * 0.5, end.y + spread * (0.22 + 0.2 * R()), end.z + (R() - 0.5) * spread * 0.5), spread * (0.3 + 0.1 * R()), pal, mid, opts, bough);
    }
    for (let i = 0; i < (far === 2 ? 0 : far ? 2 : 4); i++) clump(V(mid.x + (R() - 0.5) * spread * 0.9, mid.y + spread * (0.3 + 0.3 * R()), mid.z + (R() - 0.5) * spread * 0.9), spread * (0.34 + 0.1 * R()), pal, mid, opts, core);
    end();
  }
  /** A pine: a tall dark stem, tiers of boughs that droop and lift at their ends, bare stubs low down. */
  function pine(x, z, h = 15, far = false) {
    const y0 = ground(x, z) - 0.25, r0 = 0.16 + h * 0.016, mid = V(x, y0 + h * 0.6, z);
    begin(x, z, y0, h, h * 0.25, far);
    const pts = [V(x, y0, z), V(x + (R() - 0.5) * 0.3, y0 + h * 0.5, z + (R() - 0.5) * 0.3), V(x, y0 + h * 0.98, z)], rad = (t) => r0 * (1.25 - 1.1 * t) * (1 + 0.7 * Math.max(0, 0.08 - t) / 0.08);
    let stem = null, whole = 0;
    if (growing && far === 2) {
      // (one of a wood: one part, all of it)
      growing.kind = 'pine';
      whole = newPart({ kind: 'trunk', light: true, a: [x, y0, z], b: [pts[2].x, pts[2].y, pts[2].z], c: [x, y0 + h * 0.49, z], r: r0, wide: 0 });
      for (const t of [0.35, 0.6, 0.85]) growing.clumps.push([x, y0 + h * t, z, (1 - t) * h * 0.28 + 0.6, whole]);
      colliders.push({ x, z, r: r0 + 0.2, tree: growing });
      solids.part = whole; solids.add(knead(roll(pts, rad, { around: 5, every: 3 }), 0.02, 2.5, seed++), '#6a4030', { bark: true, scale: 12, moss: 0.2 }); solids.part = 0;
    } else if (growing) {
      growing.kind = 'pine';
      // (each stretch of its stem carries the tiers of boughs that leave it there)
      stem = trunk(pts, rad, 5, '#6a4030', { around: 10, every: 0.5, amount: 0.02, grain: 2.5, scale: 12, moss: 0.2, wide: (f) => (f < 0.2 ? 0 : ((1 - (f - 0.2) / 0.8) ** 0.85 * h * 0.3 + 0.5) * 1.1) });
      for (const t of [0.3, 0.5, 0.7, 0.88]) growing.clumps.push([x, y0 + h * t, z, (1 - t) * h * 0.28 + 0.6, stem.at(y0 + h * t)]);
      colliders.push({ x, z, r: r0 + 0.25, tree: growing });
    } else solids.add(knead(roll(pts, rad, { around: 6, every: 1.5 }), 0.02, 2.5, seed++), '#6a4030', { bark: true, scale: 12, moss: 0.2 });
    const wood = far === 2, tiers = wood ? Math.max(4, Math.round(h * 0.36)) : Math.round(h * 0.95), from = 0.2;
    for (let k = 0; k < tiers; k++) {
      const t = k / (tiers - 1), y = y0 + h * (from + (1 - from) * t), reach = (1 - t) ** 0.85 * h * 0.3 + 0.5, arms = wood ? 4 : far ? 5 : 7 + Math.floor(R() * 2);
      dabs.part = stem ? stem.at(y) : whole;
      for (let j = 0; j < arms; j++) {
        const a = (j / arms) * TAU + k * 0.9 + R() * 0.5, dx = Math.cos(a), dz = Math.sin(a), len = reach * (0.75 + 0.4 * R()), steps = wood ? Math.max(2, Math.round(len / 1.7)) : Math.max(3, Math.round(len / (far ? 0.8 : 0.27)));
        for (let s = 1; s <= steps; s++) {
          const u = s / steps, out = len * u, droop = -len * 0.34 * Math.sin(u * 2.4) + len * 0.1 * u * u;
          nrm.set(dx * 0.6, 0.75, dz * 0.6).normalize();
          ramp(PINE, (0.25 + 0.55 * u + 0.25 * (R() - 0.5)) * (0.7 + 0.3 * (nrm.dot(SUN) * 0.5 + 0.5)));
          const w = (wood ? 1.9 : far ? 1.0 : 0.44) * (1.05 - 0.4 * u) * (0.85 + 0.3 * R());
          // (the bough itself, under its needles: a dark flat mass, so that a pine is a solid thing and not a haze of lines)
          if (s % 2 === 1 || far) { const body = PINE.ramp[0].clone().lerp(PINE.ramp[1], 0.3 + 0.5 * u); dabs.add(x + dx * out * 0.96, y + droop - 0.1, z + dz * out * 0.96, { w: w * 1.15, h: w * 0.42, turn: (R() - 0.5) * 0.3, seed: R(), kind: 2, colour: body, normal: nrm.clone(), inner: 0.4 + 0.5 * u, sway: 0.3 + 0.5 * u }); }
          dabs.add(x + dx * out + (R() - 0.5) * 0.15, y + droop + (R() - 0.5) * 0.1, z + dz * out + (R() - 0.5) * 0.15, { w, h: w * 1.05, turn: (R() - 0.5) * 0.7, seed: R(), kind: 1, colour: tmp, normal: nrm.clone(), inner: 0.45 + 0.55 * u, sway: 0.3 + 0.5 * u });
        }
      }
    }
    // the stubs of boughs it has lost
    if (!far) for (let i = 0; i < 5; i++) { const a = R() * TAU, y = y0 + h * (0.1 + 0.2 * R()), l = 0.5 + 0.9 * R(); solids.part = stem.at(y); solids.add(roll([V(x, y, z), V(x + Math.cos(a) * l, y + 0.15 * l, z + Math.sin(a) * l)], (t) => 0.06 - 0.045 * t, { around: 5, every: 0.5 }), '#4a2c26', { bark: true, scale: 14 }); }
    end();
  }
  /** A bush: a low heap of leaves. */
  function bush(x, z, r = 1, pal = GREEN) {
    const y = ground(x, z), mid = V(x, y + r * 0.3, z);
    begin(x, z, y, r, r, false);
    clump(V(x, y + r * 0.5, z), r, pal, mid, { leaf: 0.15, dens: 170, squash: 0.7 });
    for (let i = 0; i < 2; i++) clump(V(x + (R() - 0.5) * r * 1.5, y + r * 0.34, z + (R() - 0.5) * r * 1.5), r * 0.62, pal, mid, { leaf: 0.15, dens: 170, squash: 0.7 });
    end();
  }
  if (!CITY) {
  tree(-9, 15, { h: 11.5, spread: 5.2, lean: -0.6 });
  tree(12.5, 21, { h: 9, spread: 4.2, pal: WARM });
  tree(-23, -2, { h: 10, spread: 4.6, pal: WARM, lean: 0.5 });
  tree(23, -13, { h: 10.5, spread: 4.8 });
  tree(-14, -25, { h: 9.5, spread: 4.4 });
  tree(-31, 23, { h: 10, spread: 4.6 });
  tree(31, 27, { h: 9.5, spread: 4.4, pal: WARM });
  tree(-5, -47, { h: 11, spread: 5 });
  tree(27, -39, { h: 9, spread: 4.2, pal: WARM });
  tree(29, 11.5, { h: 8.5, spread: 3.8, lean: -0.8 });
  tree(-36, -30, { h: 10, spread: 4.6 });
  tree(14, -44, { h: 8.5, spread: 3.8, pal: WARM });
  for (const [x, z, h] of [[-40, -14, 17], [-44, -3, 15], [39, -26, 17], [43, -12, 14.5], [-33, -43, 16], [18, -55, 17.5], [-12, -58, 15.5], [-46, 12, 16], [46, 6, 15]]) pine(x, z, h);
  for (const [x, z, r] of [[-12.5, 12, 1.1], [15, 18.5, 0.9], [-20, 1, 1.0], [25.5, -10, 1.1], [-17, -22, 0.9], [9, 9.5, 0.8], [-7, -6, 0.9], [12, -20, 1.0], [-27, 13, 1.1], [33, 20, 1.0], [-3, -40, 0.9], [22, -33, 1.0], [26, 14, 0.8]]) bush(x, z, r, R() < 0.4 ? WARM : GREEN);

  }
  // ===================================================================================================== rocks and stones
  say('Setting the stones');
  await turn();
  const ROCK = ['#b4aea4', '#a8a298', '#c0b8aa', '#9c988f'];
  /** A boulder: a lump with flats on it. */
  function boulder(x, z, s = 1, sink = 0.25) {
    const g = knead(ball(1, 2).scale(s * (0.9 + 0.4 * R()), s * (0.6 + 0.25 * R()), s * (0.8 + 0.35 * R())), s * 0.16, 1.1 / s, seed++, 5, s * 0.8);
    solids.add(put(g, x, ground(x, z) + s * (0.3 - sink), z, R() * 6), any(ROCK), { scale: 0.9 / s + 0.5, moss: 0.4 });
    if (s > 0.7) colliders.push({ x, z, r: s * 0.85 });
  }
  for (const [x, z, s] of CITY ? [] : [[-5.5, 6.5, 0.9], [-7, 5.4, 0.5], [4.5, 2.2, 0.7], [6, 6.2, 1.1], [13, 1, 0.8], [27, 7, 1.3], [24.5, 11.5, 0.7], [-18, 6.5, 1.0], [-21, 3.2, 0.6], [-3.5, 20, 0.6], [8, -8, 1.4], [9.6, -9.6, 0.6], [-10, -14, 0.9], [18, -24, 1.2], [-25, -16, 1.5], [-26.6, -14.2, 0.7], [33, -2, 1.0], [-30, 8, 0.8]]) boulder(x, z, s);
  // the ring of standing stones on the rise
  const stones = [];
  {
    const [cx, cz] = CIRCLE, n = CITY ? 0 : 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.35, x = cx + Math.cos(a) * 6.2, z = cz + Math.sin(a) * 6.2, y = ground(x, z), h = 2.7 + 1.1 * R(), w = 0.95 + 0.35 * R(), d = 0.5 + 0.2 * R(), face = Math.atan2(cx - x, cz - z);
      const fallen = i === 4;
      const g = knead(block(w, h, d, 0.12, 0.3), 0.07, 1.2, seed++, 6, 0.5);
      // (each leans a little; one has fallen)
      if (fallen) g.rotateX(Math.PI / 2 - 0.12).translate(0, d * 0.4, h * 0.3); else g.rotateZ((R() - 0.5) * 0.14).rotateX((R() - 0.5) * 0.12).translate(0, h / 2 - 0.35, 0);
      solids.add(put(g, x, y, z, face), any(ROCK), { scale: 0.75, moss: 0.3 });
      colliders.push({ x, z, r: fallen ? 1.2 : 0.7 });
      if (!fallen) stones.push({ x, y, z, h, d, face });
    }
    if (!CITY) solids.add(put(knead(turned_(1.5, 0.5), 0.05, 1.5, seed++, 4, 0.6), cx, ground(cx, cz) - 0.05, cz), ROCK[1], { scale: 0.8, moss: 0.3 });
    if (!CITY) colliders.push({ x: cx, z: cz, r: 1.5 });
  }
  function turned_(r, h) { const g = block(r * 2, h, r * 2, 0.16, 0.3); return g.translate(0, h / 2, 0); }

  // The runes on the standing stones: each stone has three, cut one under another into its inward face, and they
  // glow, slowly, not all together. The letters are this world's own: every one is a stave with strokes off it.
  {
    const COLS = 8, ROWS = 4, cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256;
    const g = cv.getContext('2d'), RR = rng(77);
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < COLS * ROWS; k++) {
      const ox = (k % COLS) * 64, oy = Math.floor(k / COLS) * 64, P = (c, r) => [ox + 20 + c * 12, oy + 10 + r * 11];
      g.lineWidth = 4.5;
      const line = (a, b) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
      const stave = Math.floor(RR() * 3);
      if (RR() < 0.85) line(P(stave, 0), P(stave, 4));
      const strokes = 2 + Math.floor(RR() * 2);
      for (let s = 0; s < strokes; s++) {
        const r0 = Math.floor(RR() * 4), c1 = (stave + 1 + Math.floor(RR() * 2)) % 3, r1 = Math.min(4, Math.max(0, r0 + (RR() < 0.5 ? 1 : -1) * (1 + Math.floor(RR() * 2))));
        line(P(stave, r0), P(c1, r1));
        if (RR() < 0.35) line(P(c1, r1), P(stave, Math.min(4, r1 + 1)));
      }
      if (RR() < 0.3) { const [x, y] = P(Math.floor(RR() * 3), Math.floor(RR() * 5)); g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill(); }
    }
    const atlas = new THREE.CanvasTexture(cv);
    atlas.colorSpace = THREE.NoColorSpace;
    atlas.generateMipmaps = false; atlas.minFilter = atlas.magFilter = THREE.LinearFilter;
    U.tRunes.value = atlas;
    const pos = [], uv = [], ph = [], index = [];
    stones.forEach((s, si) => {
      for (let k = 0; k < 3; k++) {
        const glyph = Math.floor(R() * COLS * ROWS), u0 = (glyph % COLS) / COLS, v0 = 1 - (Math.floor(glyph / COLS) + 1) / ROWS, yc = s.y + s.h * (0.62 - 0.2 * k) - 0.35, hw = 0.24, hh = 0.24, out = s.d / 2 + 0.06;
        const cx = s.x + Math.sin(s.face) * out, cz = s.z + Math.cos(s.face) * out, rx = Math.cos(s.face), rz = -Math.sin(s.face), p = pos.length / 3;
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(cx + rx * a * hw, yc + b * hh, cz + rz * a * hw); uv.push(u0 + ((a + 1) / 2) / COLS, v0 + ((b + 1) / 2) / ROWS); ph.push(si * 1.7 + k * 0.6); }
        index.push(p, p + 1, p + 2, p, p + 2, p + 3);
      }
    });
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    rg.setAttribute('phase', new THREE.Float32BufferAttribute(ph, 1));
    rg.setIndex(index);
    const runes = new THREE.Mesh(rg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uNow: U.uNow, tRunes: { value: atlas }, uGlow: { value: C('#6fe6ff') }, ...(CLEAR_ROUND ? { uClear: U.uClear, uClearT: U.uClearT, uClearOn: U.uClearOn, uDuskMul: U.uDuskMul } : {}) },
      vertexShader: /* glsl */ `attribute float phase; varying vec2 vUv; varying float vPhase; varying vec3 vW; void main() { vUv = uv; vPhase = phase; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        ${CLEAR_ROUND ? CLEAR_GLSL : ''}
        varying vec2 vUv; varying float vPhase; varying vec3 vW; uniform float uNow; uniform sampler2D tRunes; uniform vec3 uGlow;
        void main() {
          ${CLEAR_ROUND ? 'if (uClearOn > 0.5 && clearGone(vW)) discard;' : ''}
          float a = texture2D(tRunes, vUv).r, pulse = 0.55 + 0.45 * sin(uNow * 0.8 + vPhase);
          gl_FragColor = vec4(uGlow * a * (0.9 + 2.6 * pulse), 1.0);
        }`,
    }));
    runes.frustumCulled = false;
    runes.renderOrder = 4;
    group.add(runes);
    world_.atlas = atlas;
  }

  // ========================================================================================================= the Vale's woods
  // Its trees and its boulders are where its file has them: thousands of them, so they are made in squares of a
  // quarter of a kilometre, each square its own leaves and its own solids, and a square that is out of sight is not
  // drawn. Each is a few broad touches, and one part: so it burns and freezes as the meadow's trees do, goes over
  // whole when it is struck or cut, and is gone in leaves and splinters when it is broken up (it has no trunk in
  // the physics to be left lying as logs: there are too many of them for that).
  const woods = [];
  if (VALE) {
    say('Planting the woods');
    await turn();
    const T = LAND.trees, K = LAND.rocks, CW = 256, by = new Map(), keepD = dabs, keepS = solids;
    const sq = (x, z) => { const i = Math.floor((x - MAP.x0) / CW), j = Math.floor((z - MAP.z0) / CW), key = j * 64 + i; if (!by.has(key)) by.set(key, { i, j, trees: [], rocks: [] }); return by.get(key); };
    for (let q = 0; q < T.length; q += 4) sq(T[q], T[q + 1]).trees.push(q);
    for (let q = 0; q < K.length; q += 3) sq(K[q], K[q + 1]).rocks.push(q);
    let done = 0;
    for (const c of by.values()) {
      dabs = createDabs(paint.leaf, paint.leafDepth); solids = createSolids(paint.solid, paint.solidDepth);
      for (const q of c.trees) {
        const x = T[q], z = T[q + 1], h = T[q + 2];
        if (T[q + 3] > 0.5) pine(x, z, h, 2); else tree(x, z, { h, spread: h * (0.4 + 0.08 * R()), pal: any([GREEN, GREEN, WARM, FAR]), far: 2 });
      }
      for (const q of c.rocks) boulder(K[q], K[q + 1], K[q + 2]);
      const ball = new THREE.Sphere(V(MAP.x0 + (c.i + 0.5) * CW, 60, MAP.z0 + (c.j + 0.5) * CW), Math.hypot(CW * 0.71 + 14, 85));
      for (const m of [c.trees.length ? dabs.build() : null, solids.build()]) { if (!m) continue; m.geometry.boundingSphere = ball; m.frustumCulled = true; group.add(m); if (m.userData.less) woods.push(m); }
      if (++done % 6 === 0) await turn();
    }
    dabs = keepD; solids = keepS;
  }

  // =========================================================================================================== far off
  say('Laying in the hills');
  await turn();
  {
    // woods on the hills beyond: trees and pines, hundreds of them, small with distance
    let made = 0;
    for (let i = 0; i < 2400 && made < (CITY || VALE ? 0 : 300); i++) {
      const a = R() * TAU, r = 158 + 240 * R() * R(), x = HOME[0] + Math.cos(a) * r, z = HOME[1] + Math.sin(a) * r;
      if (wet(x, z) > -5 || noise(x * 0.02 + 5, z * 0.02) * 0.7 + noise(x * 0.07, z * 0.07) * 0.3 < -0.05) continue;
      if (R() < 0.3) pine(x, z, 13 + 6 * R(), true); else tree(x, z, { h: 8 + 5 * R(), spread: 3.6 + 1.6 * R(), pal: FAR, far: true });
      made++;
    }
    // and the ranges past them, one behind another, to the mountain
    const RANGES = [
      { far: 520, lo: 2.5, hi: 6.5, f: 2.4, pig: '#2f8a52', s: 3, wood: 1 },
      { far: 900, lo: 4.5, hi: 9.5, f: 2.0, pig: '#3f7fa0', s: 11, wood: 0.5 },
      { far: 1500, lo: 6.5, hi: 13, f: 1.7, pig: '#5f86c8', s: 19, wood: 0 },
      { far: 2400, lo: 8, hi: 14, f: 1.4, pig: '#8fa8e0', s: 29, wood: 0, peak: true },
    ];
    // (the Vale has mountains of its own a kilometre off: the painted ones stand behind those)
    if (VALE) for (const r of RANGES) r.far = r.far * 1.6 + 1500;
    const SEG = 720, pos = [], col = [], dat = [], index = [], pig = new THREE.Color();
    RANGES.forEach(({ far, lo, hi, f, pig: colour, s, wood, peak }, layer) => {
      const first = pos.length / 3;
      pig.set(colour);
      for (let i = 0; i <= SEG; i++) {
        const a = (i / SEG) * TAU, ca = Math.cos(a), sa = Math.sin(a);
        const sw = Math.min(1, Math.max(0, 0.5 + 0.55 * noise(ca * f + s, sa * f + s * 1.7) + 0.26 * noise(ca * f * 2.9 + s * 3, sa * f * 2.9) + 0.08 * noise(ca * f * 8 + 5, sa * f * 8 + s)));
        let deg = lo + (hi - lo) * sw;
        // the mountain: to the north, a little left of the way ahead
        if (peak) { const da = Math.atan2(Math.sin(a + 1.86), Math.cos(a + 1.86)); deg += 15 * Math.exp(-((Math.abs(da) / 0.2) ** 1.5)) * (0.92 + 0.12 * noise(a * 30, 3)) + 7 * Math.exp(-((Math.abs(da - 0.4) / 0.14) ** 1.6)); }
        const top = far * Math.tan((deg * Math.PI) / 180);
        pos.push(ca * far, top, HOME[1] + sa * far, ca * far, -30, HOME[1] + sa * far);
        for (let k = 0; k < 2; k++) { col.push(pig.r, pig.g, pig.b); dat.push(a, k, top, wood + (peak ? 10 : 0)); }
        if (i) { const p = first + (i - 1) * 2; index.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('dat', new THREE.Float32BufferAttribute(dat, 4));
    g.setIndex(index);
    const ranges = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, vertexColors: true, uniforms: Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])),
      vertexShader: /* glsl */ `attribute vec4 dat; varying vec3 vCol; varying vec4 vDat; varying vec3 vWorld; void main() { vCol = color; vDat = dat; vWorld = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: AIR + /* glsl */ `
        varying vec3 vCol; varying vec4 vDat; varying vec3 vWorld;
        void main() {
          float a = vDat.x, top = vDat.z, down = (top - vWorld.y) / max(top, 1.0), wood = mod(vDat.w, 10.0), peak = step(5.0, vDat.w);
          // painted in planes: spurs that catch the sun on one side and are blue on the other
          float spur = aNoise(vec2(a * 46.0 + down * 5.0, down * 3.0 + vDat.z * 0.01)), plane = smoothstep(0.42, 0.56, spur);
          vec3 col = vCol * mix(0.62, 1.2, plane);
          // woods on the nearer ones: darker, in drifts along the crest and down the folds
          col = mix(col, vCol * 0.5, wood * smoothstep(0.4, 0.6, aNoise(vec2(a * 120.0, down * 14.0))) * 0.6);
          // snow on the mountain, lying further down in the gullies
          float snow = peak * (1.0 - smoothstep(0.2, 0.34, down + (spur - 0.5) * 0.22)) * step(520.0, top);
          col = mix(col, mix(vec3(0.62, 0.74, 1.0), vec3(1.25, 1.2, 1.15), plane), snow);
          gl_FragColor = vec4(air(col * (uSunCol * 0.75 + uSkyCol * 0.6), vWorld), 1.0);
        }`,
    }));
    ranges.frustumCulled = false;
    group.add(ranges);
  }

  // (the city goes on beyond where anyone can go: towers, only seen, hundreds of them, each a box with its windows
  // painted on it, some lit; a red light winking on the tall ones; all of it sinking into the night's own air)
  if (CITY) {
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), seeds = new Float32Array(SKYLINE.length), m4 = new THREE.Matrix4();
    const far = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
      uniforms: Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])),
      vertexShader: /* glsl */ `attribute float aSeed; varying vec3 vWorld; varying vec3 vAt; varying vec3 vSize; varying vec3 vN; varying float vSeed;
        void main() { vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vAt = position * vSize; vN = normal; vSeed = aSeed; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: AIR + /* glsl */ `
        varying vec3 vWorld; varying vec3 vAt; varying vec3 vSize; varying vec3 vN; varying float vSeed;
        void main() {
          vec3 n = abs(vN); float s = n.x > 0.5 ? vAt.z : vAt.x, face = n.x > 0.5 ? 1.0 : 0.0;
          vec3 col = vec3(0.016, 0.017, 0.026) + uSkyCol * 0.035 * (0.6 + 0.4 * vN.y);
          // (lit from the street at its foot)
          col += vec3(0.16, 0.08, 0.1) * exp(-vAt.y / 14.0);
          if (n.y < 0.5) {
            vec2 w = vec2(s / 3.1, vAt.y / 3.6), id = floor(w), f = fract(w);
            float h = aHash(id + vec2(vSeed * 97.0 + face * 13.0, vSeed * 41.0)), h2 = aHash(id * 1.7 + vSeed * 7.0);
            // (whole floors dark on some, whole floors lit on others: offices)
            float row = aHash(vec2(id.y, vSeed * 19.0)), on = step(h, 0.16 + 0.5 * step(0.72, row) - 0.12 * step(row, 0.25)) * step(0.14, f.x) * step(f.x, 0.86) * step(0.3, f.y) * step(f.y, 0.86) * step(vAt.y, vSize.y - 1.6);
            col += (h2 < 0.6 ? vec3(1.0, 0.78, 0.48) : h2 < 0.88 ? vec3(0.66, 0.84, 1.0) : vec3(1.0, 0.55, 0.75)) * on * (0.5 + 0.6 * h2);
            // (a band of light round the top of a few, or a sign down a corner)
            if (vSeed > 0.78) col += (0.5 + 0.5 * cos(6.2832 * (vSeed * 9.0 + vec3(0.0, 0.33, 0.67)))) * 0.9 * step(vSize.y - 2.6, vAt.y) * step(vAt.y, vSize.y - 1.2);
            if (vSeed < 0.22 && face > 0.5) col += (0.5 + 0.5 * cos(6.2832 * (vSeed * 31.0 + vec3(0.1, 0.4, 0.75)))) * 1.1 * step(abs(s - (vSeed * 4.0 - 0.45) * vSize.z), 0.9) * step(vSize.y * 0.25, vAt.y) * step(vAt.y, vSize.y * 0.85);
          }
          // (the red light on a tall one)
          if (vSize.y > 100.0) col += vec3(2.4, 0.12, 0.06) * step(vSize.y - 1.4, vAt.y) * step(abs(s), 1.2) * step(0.5, fract(uNow * 0.5 + vSeed * 5.0)) * step(n.y, 0.5);
          gl_FragColor = vec4(air(col, vWorld), 1.0);
        }`,
    }), SKYLINE.length);
    SKYLINE.forEach((t, k) => { m4.makeScale(t.w, t.h, t.d).setPosition(t.x, ground(t.x, t.z) - 0.4, t.z); far.setMatrixAt(k, m4); seeds[k] = t.seed; });
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    far.frustumCulled = false;
    group.add(far);
  }

  const leaves = dabs.build();
  group.add(solids.build(), leaves);
  scene.add(group);

  // ============================================================================================================ the light
  // (the lamp is only there to throw shadows: see air.js)
  const lamp = new THREE.DirectionalLight('#ffffff', Math.PI);
  lamp.position.copy(SUN).multiplyScalar(CITY ? 420 : 220).add(V(HOME[0], 0, HOME[1]));
  lamp.target.position.set(HOME[0], 0, HOME[1]);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(grade?.shadow ?? 4096, grade?.shadow ?? 4096);
  Object.assign(lamp.shadow.camera, CITY ? { left: -290, right: 290, top: 290, bottom: -290, near: 20, far: 900 } : { left: -140, right: 140, top: 140, bottom: -140, near: 20, far: 420 });
  lamp.shadow.camera.updateProjectionMatrix();
  if (VALE) { lamp.shadow.camera.far = 560; lamp.shadow.camera.updateProjectionMatrix(); }
  let lampAt = [1e9, 0, 0];
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.05;
  lamp.shadow.radius = 1.4;
  scene.add(lamp, lamp.target);
  const lampWide = { left: lamp.shadow.camera.left, right: lamp.shadow.camera.right, top: lamp.shadow.camera.top, bottom: lamp.shadow.camera.bottom };
  const lampDir = SUN.clone().normalize(), lampRight = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), lampDir).normalize(), lampUp = new THREE.Vector3().crossVectors(lampDir, lampRight), lampLook = new THREE.Vector3(), lampMid = new THREE.Vector3();
  const LAMP_TIGHT = Number(new URLSearchParams(location.search).get('tight') ?? (CITY ? 120 : 70)), LAMP_FAR = CITY ? 420 : VALE ? 260 : 220;
  let lampTight = 0;

  const [sx, sz] = WAY[0];
  // The trunks and stones near a place: kept by squares of the ground, so that whoever walks is not tried against
  // every one of them every frame (there are thousands of trees in the Vale). They do not move once made: the
  // squares are made again only when there are more or fewer of them. Given back in the order they were made in,
  // which is the order they are tried in; in one list, used again the next time it is asked for.
  const CSQ = 8, csq = new Map(), cnear = [];
  let csqN = -1, cMost = 0;
  const collidersNear = (x, z, r = 0) => {
    if (csqN !== colliders.length) {
      csq.clear(); cMost = 0; csqN = colliders.length;
      for (let i = 0; i < colliders.length; i++) { const c = colliders[i]; c.i = i; if (c.r > cMost) cMost = c.r; const k = (Math.floor(c.x / CSQ) + 4096) * 8192 + Math.floor(c.z / CSQ) + 4096, l = csq.get(k); if (l) l.push(c); else csq.set(k, [c]); }
    }
    cnear.length = 0;
    const R = r + cMost, i0 = Math.floor((x - R) / CSQ), i1 = Math.floor((x + R) / CSQ), j0 = Math.floor((z - R) / CSQ), j1 = Math.floor((z + R) / CSQ);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = csq.get((i + 4096) * 8192 + j + 4096); if (l) for (let n = 0; n < l.length; n++) cnear.push(l[n]); }
    if (i1 > i0 || j1 > j0) cnear.sort((a, b) => a.i - b.i);
    return cnear;
  };
  Object.assign(world_, {
    ground, colliders, collidersNear, home: HOME, edge: EDGE, water: WATER, trees, paint,
    /** What has changed of the ground's maps is sent to the card: once a frame, before it is drawn. */
    sendMaps,
    /** The ground as it is walked on: frozen water bears a walker. */
    walk(x, z, y) { let g = ground(x, z); if (caps.length) { const t = capTop(x, z, y); if (t !== null && t > g && (y === undefined || t <= y + 0.75)) g = t; } if (g < WATER && state[(Math.floor((z - MAP.z0) / (MAP.size / STATE)) * STATE + Math.floor((x - MAP.x0) / (MAP.size / STATE))) * 4 + 1] > 110) g = WATER + 0.02; if (!dugAny || dugAt(x, z) > -0.2) for (const f of floors) if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1 && f.y > g) g = f.y; return g; },
    /** The parts trees are grown in. */
    parts,
    /** The ground is torn bare about a place (where a tree was pulled up). */
    bare(x, z, r) {
      const at = (v, o) => Math.floor(((v - o) / MAP.size) * DN);
      // (what was there is kept, so that the spell of time can put it back)
      const kept = { k: [], was: [] };
      (kindMap.bares ??= []).push(kept);
      for (let j = Math.max(0, at(z - r, MAP.z0)); j <= Math.min(DN - 1, at(z + r, MAP.z0)); j++) for (let i = Math.max(0, at(x - r, MAP.x0)); i <= Math.min(DN - 1, at(x + r, MAP.x0)); i++) {
        const d = Math.hypot(MAP.x0 + ((i + 0.5) / DN) * MAP.size - x, MAP.z0 + ((j + 0.5) / DN) * MAP.size - z) / r, k = (j * DN + i) * 4;
        if (d < 1) { const f = 1 - d * d; kept.k.push(k); kept.was.push(kindMap[k], kindMap[k + 2], kindMap[k + 3]); kindMap[k] = Math.max(kindMap[k], 255 * f); kindMap[k + 2] *= 1 - f; kindMap[k + 3] *= 1 - f; }
      }
      sendAll(U.tKind.value);
    },
    /** How many times the ground has been torn bare; and back to how it was after only so many of them. */
    bared: 0,
    unbare(n) {
      const all = kindMap.bares ?? [];
      let box = null;
      while (all.length > n) {
        const b = all.pop();
        for (let i = b.k.length - 1; i >= 0; i--) { const k = b.k[i]; kindMap[k] = b.was[i * 3]; kindMap[k + 2] = b.was[i * 3 + 1]; kindMap[k + 3] = b.was[i * 3 + 2]; }
        // (what was dug is filled again, and what was heaped taken away)
        if (b.cap) b.cap.drop();
        if (b.dug) { for (let i = b.dug.c.length - 1; i >= 0; i--) { const c = b.dug.c[i]; dugMap[c] = b.dug.was[i]; bareMap[c] = b.dug.bare[i]; show(c); } box = box ? [Math.min(box[0], b.box[0]), Math.min(box[1], b.box[1]), Math.max(box[2], b.box[2]), Math.max(box[3], b.box[3])] : [...b.box]; }
      }
      sendAll(U.tKind.value);
      if (box) { dugAny = dugMap.some((v) => v !== 0); sendAll(U.tHeight.value); world_.onDig?.(box); }
    },
    /**
     * The ground is dug out about a place: a bowl `r` across its half and `depth` deep, steep under its edge, with
     * a lip of earth thrown up round it and streaks of it flung further. No two are the same shape. Nothing grows in
     * it. It is put back with the rest (`unbare`), last dug first.
     */
    /**
     * A small hole, for a blow that lands (a shot, a fist, a pillar): as dig, but no more than so many a second all
     * told, since each lays the physics' ground again there. Says whether it was dug. Never in the water.
     */
    chip(x, z, r, depth, o = {}) {
      if (!world_.digs || chipTokens < 1 || ground(x, z) <= WATER + 0.05) return false;
      chipTokens--;
      world_.dig(x, z, r, depth, o);
      return true;
    },
    dig(x, z, r, depth, { lip = 0.17 * depth, rays = 1, spread = 2.4, later = false } = {}) {
      if (caps.length) capBite(x, z, r);
      // (`spread`: how far out, in radii, anything is changed. A hole with no lip and nothing flung needs less than a crater does, and costs less.
      // `later`: whoever keeps the physics' ground is not told now, which is most of what a hole costs: the stretch is kept in `dugLater` for `tellDug`)
      const at = (v, o) => Math.floor(((v - o) / MAP.size) * DN), far = r * spread, sd = x * 0.37 + z * 0.73;
      const kept = { k: [], was: [], dug: { c: [], was: [], bare: [] }, box: [x - far, z - far, x + far, z + far] };
      (kindMap.bares ??= []).push(kept);
      // (no deeper than a little way into the water under the meadow)
      const room = ground(x, z) - (WATER - SUNK + 0.1), deep = Math.min(depth, Math.max(0.4, room * 0.94)), k0 = deep / depth;
      for (let j = Math.max(0, at(z - far, MAP.z0)); j <= Math.min(DN - 1, at(z + far, MAP.z0)); j++) for (let i = Math.max(0, at(x - far, MAP.x0)); i <= Math.min(DN - 1, at(x + far, MAP.x0)); i++) {
        const px = MAP.x0 + (i + 0.5) * DCELL, pz = MAP.z0 + (j + 0.5) * DCELL, dx = px - x, dz = pz - z, d = Math.hypot(dx, dz);
        if (d > far) continue;
        const ax = dx / (d || 1), az = dz / (d || 1);
        // (its edge is not a circle: it wanders in and out as it goes round)
        const wob = 1 + 0.2 * (noise(ax * 1.6 + sd, az * 1.6 - sd) - 0.5) + 0.1 * (noise(ax * 4.3 - sd, az * 4.3 + sd) - 0.5), u = d / (r * wob);
        let dl = 0;
        // (the bowl: steep under its edge, and its floor not level)
        if (u < 1) dl -= deep * (1 - u ** 2.4) * (0.9 + 0.2 * noise(px * 0.4 + 7, pz * 0.4)) + 0.16 * (noise(px * 1.1, pz * 1.1 + 3) - 0.5) * (1 - u);
        // (the lip: a bank just outside the edge, higher in some places than others; beyond it a thin litter of earth, and streaks of what was flung furthest)
        const bank = 0.65 + 0.7 * noise(ax * 2.2 + sd * 2, az * 2.2 + 9), ray = sstep(0.5, 0.74, noise(ax * 9 + sd, az * 9 - 5)) * sstep(2.35, 1.3, u) * sstep(1.0, 1.25, u);
        dl += k0 * (lip * Math.exp(-(((u - 1.12) / 0.2) ** 2)) * bank + 0.05 * sstep(1.9, 1.15, u) * sstep(0.95, 1.1, u) + rays * 0.08 * ray * (0.5 + noise(px * 2.3, pz * 2.3)));
        // (and how much of the turf is gone: all of it in the bowl and on the bank, less and less beyond, and along the streaks)
        const gone = Math.max(sstep(1.62, 1.22, u + 0.34 * (noise(px * 0.8 + 11, pz * 0.8) - 0.5)), 0.9 * ray);
        const c = j * DN + i, k = c * 4, was = dugMap[c], bareWas = bareMap[c];
        const now = Math.min(1.5, Math.max(Math.min(was, WATER - SUNK - madeAt[c]), was + dl)), bare = Math.max(bareWas, gone);
        if (now === was && bare === bareWas) continue;
        kept.dug.c.push(c); kept.dug.was.push(was); kept.dug.bare.push(bareWas); dugMap[c] = now; bareMap[c] = bare; show(c);
        const f = sstep(0.15, 0.6, bare);
        if (f > 0) { kept.k.push(k); kept.was.push(kindMap[k], kindMap[k + 2], kindMap[k + 3]); kindMap[k + 2] *= 1 - f; kindMap[k + 3] *= 1 - f; }
      }
      dugAny = true;
      sendCells(U, kept.dug.c);
      if (later) world_.dugLater.push(kept.box); else world_.onDig?.(kept.box);
      return kept.dug.c.length;
    },
    /**
     * The land is cut as a ball cuts it: what of it lies within r of (x, y, z) is not there any more, and what is left
     * has the ball's own shape, with no bank, no ragged edge and nothing thrown ("là le sol n'est pas effacé avec la
     * fusion, quitte à ajouter de la profondeur à la map"). It may go far below what a crater may (`ABYSS` under the
     * water's bed), and where it does there is no water. Put back with the rest (`unbare`). Says how many squares of
     * the land it changed.
     */
    scoop(x, y, z, r, { later = false } = {}) {
      if (caps.length) capBite(x, z, r);
      const at = (v, o) => Math.floor(((v - o) / MAP.size) * DN), far = r + 1.2, floor = WATER - SUNK - ABYSS;
      const kept = { k: [], was: [], dug: { c: [], was: [], bare: [] }, box: [x - far, z - far, x + far, z + far] };
      (kindMap.bares ??= []).push(kept);
      for (let j = Math.max(0, at(z - far, MAP.z0)); j <= Math.min(DN - 1, at(z + far, MAP.z0)); j++) for (let i = Math.max(0, at(x - far, MAP.x0)); i <= Math.min(DN - 1, at(x + far, MAP.x0)); i++) {
        const px = MAP.x0 + (i + 0.5) * DCELL, pz = MAP.z0 + (j + 0.5) * DCELL, d = Math.hypot(px - x, pz - z);
        if (d >= r) continue;
        const c = j * DN + i, k = c * 4, was = dugMap[c], bareWas = bareMap[c], top = madeAt[c] + was, cut = Math.max(floor, y - Math.sqrt(r * r - d * d));
        if (cut >= top) continue;
        kept.dug.c.push(c); kept.dug.was.push(was); kept.dug.bare.push(bareWas); dugMap[c] = cut - madeAt[c]; bareMap[c] = 1; show(c);
        kept.k.push(k); kept.was.push(kindMap[k], kindMap[k + 2], kindMap[k + 3]); kindMap[k + 2] = 0; kindMap[k + 3] = 0;
      }
      if (!kept.dug.c.length) return 0;
      dugAny = true; if (U.uPitOn) U.uPitOn.value = 1;
      sendCells(U, kept.dug.c);
      if (later) world_.dugLater.push(kept.box); else world_.onDig?.(kept.box);
      return kept.dug.c.length;
    },
    /**
     * The ground is gashed along a line (points [x, z], in order): a furrow `w` to either side and `depth` deep at
     * its middle, its sides thrown up a little, wider in some places than others. Put back with the rest (`unbare`).
     * `small`: how finely the physics is to follow it (m).
     */
    gash(pts, w, depth, { lip = 0.16 * depth, small = 2, later = false, relay = true } = {}) {
      if (pts.length < 2) return 0;
      const at = (v, o) => Math.floor(((v - o) / MAP.size) * DN), far = w * 2.4;
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (const [x, z] of pts) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
      const kept = { k: [], was: [], dug: { c: [], was: [], bare: [] }, box: [x0 - far, z0 - far, x1 + far, z1 + far] };
      (kindMap.bares ??= []).push(kept);
      const seen = new Map();
      // (each stretch of the line in turn: the cells near it, and for each how near the line it is, kept if nearer than by any other stretch)
      for (let q = 0; q < pts.length - 1; q++) {
        const [ax, az] = pts[q], [bx, bz] = pts[q + 1], ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez;
        if (l2 > 49 || l2 < 1e-6) continue;
        for (let j = Math.max(0, at(Math.min(az, bz) - far, MAP.z0)); j <= Math.min(DN - 1, at(Math.max(az, bz) + far, MAP.z0)); j++) for (let i = Math.max(0, at(Math.min(ax, bx) - far, MAP.x0)); i <= Math.min(DN - 1, at(Math.max(ax, bx) + far, MAP.x0)); i++) {
          const px = MAP.x0 + (i + 0.5) * DCELL, pz = MAP.z0 + (j + 0.5) * DCELL, t = Math.min(1, Math.max(0, ((px - ax) * ex + (pz - az) * ez) / l2)), d = Math.hypot(px - ax - ex * t, pz - az - ez * t), c = j * DN + i;
          if (d < far && d < (seen.get(c) ?? 1e9)) seen.set(c, d);
        }
      }
      for (const [c, d] of seen) {
        const i = c % DN, j = (c - i) / DN, px = MAP.x0 + (i + 0.5) * DCELL, pz = MAP.z0 + (j + 0.5) * DCELL;
        const u = d / (w * (0.85 + 0.3 * noise(px * 0.35 + 3, pz * 0.35 + 8)));
        let dl = 0;
        if (u < 1) dl -= depth * (1 - u) ** 1.2 * (0.8 + 0.4 * noise(px * 0.8, pz * 0.8 + 5));
        dl += lip * Math.exp(-(((u - 1.3) / 0.3) ** 2)) * (0.4 + 1.2 * noise(px * 1.3 + 9, pz * 1.3));
        const gone = sstep(2.0, 1.45, u + 0.4 * (noise(px * 1.1 + 11, pz * 1.1) - 0.5)), k = c * 4, was = dugMap[c], bareWas = bareMap[c];
        const now = Math.min(1.5, Math.max(Math.min(was, WATER - SUNK - madeAt[c]), was + dl)), bare = Math.max(bareWas, gone);
        if (now === was && bare === bareWas) continue;
        kept.dug.c.push(c); kept.dug.was.push(was); kept.dug.bare.push(bareWas); dugMap[c] = now; bareMap[c] = bare; show(c);
        const f = sstep(0.15, 0.6, bare);
        if (f > 0) { kept.k.push(k); kept.was.push(kindMap[k], kindMap[k + 2], kindMap[k + 3]); kindMap[k + 2] *= 1 - f; kindMap[k + 3] *= 1 - f; }
      }
      dugAny = true;
      sendCells(U, kept.dug.c);
      // (many at once, a domain's: the physics' ground is laid again for all of them together, a few times a second)
      if (!relay) { /* (a scratch: seen, but the physics' ground is not laid again for it) */ } else if (later) { const b = kept.box; pend.box = pend.box ? [Math.min(pend.box[0], b[0]), Math.min(pend.box[1], b[1]), Math.max(pend.box[2], b[2]), Math.max(pend.box[3], b[3])] : [...b]; pend.small = Math.max(pend.small, small); }
      else world_.onDig?.(kept.box, small);
      return kept.dug.c.length;
    },
    /**
     * A sheet cuts the land (the Cleave's: from `eye`, facing up along `n`, swept from `e1` round to `e2` by `theta`,
     * as far as `reach`). Whatever of the ground stands above it, a rise or the top of a hill, is taken off: the land
     * there is lowered to the sheet, and what was above it becomes a piece of its own, its turf on top and the layers
     * of the earth on its underside, as on the face it was cut from. That piece is lifted, hangs a moment, and goes
     * the way `slide` says, in blocks that break off as they lose what is under them (`slide`, below).
     * Says whether anything was taken off. (Only a sheet that lies somewhat level takes a top off; not under buildings.)
     */
    cap({ eye, n, e1, e2, theta, reach, slide }) {
      if (n.y < 0.3) return false;
      const d0 = n.dot(eye), planeAt = (x, z) => (d0 - n.x * x - n.z * z) / n.y, at = (v, o) => Math.floor(((v - o) / MAP.size) * DN);
      // (blocks cut before are cut again, before the land is: so that what this cut takes off the land is not cut by it twice)
      const recut = capRecut({ eye, n, d0, e1, e2, theta, reach, slide });
      // (only the hill is looked over, since only the hill is cut: looking over all the stroke could reach took as long as the cut)
      const rects = [];
      for (const [hx, hz, hrr] of HILLS) {
        const hr = hrr + 3;
        if (Math.hypot(hx - eye.x, hz - eye.z) > reach + hr) continue;
        rects.push([Math.max(1, at(eye.x - reach, MAP.x0), at(hx - hr, MAP.x0)), Math.min(DN - 2, at(eye.x + reach, MAP.x0), at(hx + hr, MAP.x0)), Math.max(1, at(eye.z - reach, MAP.z0), at(hz - hr, MAP.z0)), Math.min(DN - 2, at(eye.z + reach, MAP.z0), at(hz + hr, MAP.z0))]);
      }
      const all = new Map();
      for (const [i0, i1, j0, j1] of rects) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const c = j * DN + i, x = MAP.x0 + (i + 0.5) * DCELL, z = MAP.z0 + (j + 0.5) * DCELL, y = planeAt(x, z), t = madeAt[c] + dugMap[c] - y;
        // (only what is thick enough to be a piece of the hill: a sheet that all but grazed the land took off a skin of turf, a shell standing on edge)
        if (t < 0.8) continue;
        // (within the sweep of the stroke, and no further than it reaches)
        const vx = x - eye.x, vy = y - eye.y, vz = z - eye.z, far = Math.hypot(vx, vy, vz), a = Math.atan2(vx * e2.x + vy * e2.y + vz * e2.z, vx * e1.x + vy * e1.y + vz * e1.z);
        if (far > reach || a < -0.03 || a > theta + 0.03) continue;
        if (PADS.some((p) => Math.abs(x - p.x) < p.hx + p.fall && Math.abs(z - p.z) < p.hz + p.fall)) continue;
        // (the hills only: across the meadow a sheet took off every rise behind the buildings, which is not good enough yet)
        if (!onHill(x, z)) continue;
        all.set(c, t);
      }
      // (each rise the sheet goes through is a piece of its own: cells that touch are of one piece)
      const pieces = [];
      for (const c0 of all.keys()) {
        if (!all.has(c0) || all.get(c0) < 0) continue;
        const cells = new Map(), stack = [c0];
        while (stack.length) { const c = stack.pop(), t = all.get(c); if (t === undefined || t < 0) continue; cells.set(c, t); all.set(c, -1); stack.push(c + 1, c - 1, c + DN, c - DN); }
        let top = 0; for (const t of cells.values()) top = Math.max(top, t);
        // (not too great a piece: a whole hilltop, metres thick, slid off in stepped slabs and looked like nothing on earth;
        // then the Cleave cuts its ravine instead, cleave.js)
        if (cells.size >= 80 && cells.size <= 1200 && top >= 1.4 && top <= 3.5) pieces.push(cells);
      }
      if (!pieces.length) return recut ? { recut } : false;
      let told = null;
      const flat = Math.hypot(slide.x, slide.z) || 1, way = [slide.x / flat, slide.z / flat];
      const xz = (c) => { const i = c % DN; return [MAP.x0 + (i + 0.5) * DCELL, MAP.z0 + ((c - i) / DN + 0.5) * DCELL]; };
      for (const thick of pieces) {
        // (each block has a number of its own, for the grass that rides on it: with none left, this rise is not cut)
        const free = []; for (let id = 1; id <= RIDES; id++) if (!riding[id]) free.push(id);
        if (!free.length) continue;
        let most = 0, s0 = 1e9, s1 = -1e9, mx = 0, mz = 0; const lo = [1e9, 1e9], hi = [-1e9, -1e9];
        for (const [c, t] of thick) { const i = c % DN, j = (c - i) / DN, [x, z] = xz(c), s = x * way[0] + z * way[1]; most = Math.max(most, t); s0 = Math.min(s0, s); s1 = Math.max(s1, s); mx += x; mz += z; lo[0] = Math.min(lo[0], i); lo[1] = Math.min(lo[1], j); hi[0] = Math.max(hi[0], i); hi[1] = Math.max(hi[1], j); }
        // ---- it is one piece until it breaks, and where it can break is settled now: in bands across the way it will go ----
        const nb = Math.max(1, Math.min(free.length, 6, Math.round((s1 - s0) / 11)));
        const bandOf = (c) => { const [x, z] = xz(c); return Math.max(0, Math.min(nb - 1, Math.floor(((x * way[0] + z * way[1] - s0) / (s1 - s0 + 1e-6)) * nb))); };
        const bandAt = new Map(); for (const c of thick.keys()) bandAt.set(c, bandOf(c));
        const quadBand = (i, j) => { const a = j * DN + i; for (const c of [a, a + 1, a + DN, a + DN + 1]) { const b = bandAt.get(c); if (b !== undefined) return b; } return -1; };
        const blocks = [];
        for (let b = 0; b < nb; b++) {
          const cells = new Map(); for (const [c, t] of thick) if (bandAt.get(c) === b) cells.set(c, t);
          if (!cells.size) continue;
          // over every cell that has any of it at a corner, a top (the land as it was) and an underside (the sheet);
          // and where the next band begins, a face that is only seen once they have parted
          const index = new Map(), pos = [], nor = [], th = [], face = [], tri = [];
          const vert = (i, j, top) => {
            const key = (j * DN + i) * 2 + (top ? 1 : 0);
            let v = index.get(key);
            if (v !== undefined) return v;
            const c = j * DN + i, x = MAP.x0 + (i + 0.5) * DCELL, z = MAP.z0 + (j + 0.5) * DCELL, y = planeAt(x, z), t = thick.get(c) ?? 0;
            v = pos.length / 3; index.set(key, v);
            pos.push(x, top ? y + t : y, z); th.push(t); face.push(top ? 1 : 0);
            if (top) { const hx = (madeAt[c + 1] + dugMap[c + 1] - madeAt[c - 1] - dugMap[c - 1]) / (2 * DCELL), hz = (madeAt[c + DN] + dugMap[c + DN] - madeAt[c - DN] - dugMap[c - DN]) / (2 * DCELL), l = Math.hypot(hx, 1, hz); nor.push(-hx / l, 1 / l, -hz / l); } else nor.push(-n.x, -n.y, -n.z);
            return v;
          };
          const wall = (i, j, i2, j2, nx, nz) => {
            const add = (i, j, top) => { const c = j * DN + i, x = MAP.x0 + (i + 0.5) * DCELL, z = MAP.z0 + (j + 0.5) * DCELL, y = planeAt(x, z), t = thick.get(c) ?? 0, v = pos.length / 3; pos.push(x, top ? y + t : y, z); th.push(top ? 0.02 : t); face.push(0); nor.push(nx, 0.25, nz); return v; };
            const a = add(i, j, true), b2 = add(i2, j2, true), c = add(i, j, false), d = add(i2, j2, false);
            tri.push(a, c, b2, b2, c, d);
          };
          for (let j = lo[1] - 1; j <= hi[1]; j++) for (let i = lo[0] - 1; i <= hi[0]; i++) {
            if (quadBand(i, j) !== b) continue;
            const a = vert(i, j, true), b2 = vert(i + 1, j, true), c = vert(i, j + 1, true), d = vert(i + 1, j + 1, true);
            tri.push(a, c, b2, b2, c, d);
            const e = vert(i, j, false), f = vert(i + 1, j, false), g = vert(i, j + 1, false), h = vert(i + 1, j + 1, false);
            tri.push(e, f, g, f, h, g);
            const r = quadBand(i + 1, j), l = quadBand(i - 1, j), u = quadBand(i, j + 1), dn = quadBand(i, j - 1);
            if (r >= 0 && r !== b) wall(i + 1, j, i + 1, j + 1, 1, 0);
            if (l >= 0 && l !== b) wall(i, j, i, j + 1, -1, 0);
            if (u >= 0 && u !== b) wall(i, j + 1, i + 1, j + 1, 0, 1);
            if (dn >= 0 && dn !== b) wall(i, j, i + 1, j, 0, -1);
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
          geo.setAttribute('aThick', new THREE.Float32BufferAttribute(th, 1)); geo.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 1));
          geo.setIndex(tri);
          const mesh = new THREE.Mesh(geo, capMat);
          // (it throws a shadow and takes none: thin as it is at its edges, its own shadow fell on it in stripes)
          mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = false; mesh.matrixAutoUpdate = false;
          group.add(mesh);
          const id = free.shift(), some = [];
          let q = 0, bx = 0, bz = 0;
          for (const c of cells.keys()) { const [x, z] = xz(c); bx += x; bz += z; if (q++ % 5 === 0) some.push([x, z]); rideMap[c] = id; }
          riding[id] = true;
          blocks.push({ id, mesh, cells, b: new Map(), d: new Map(), some, mid: [bx / cells.size, bz / cells.size], un: 0, unf: 0 });
        }
        // ---- the land under it: lowered to the sheet, bare. Its grass is not taken away: it rides on the blocks (rideMap) ----
        const kept = { k: [], was: [], dug: { c: [], was: [], bare: [] }, box: [MAP.x0 + lo[0] * DCELL - 2, MAP.z0 + lo[1] * DCELL - 2, MAP.x0 + (hi[0] + 1) * DCELL + 2, MAP.z0 + (hi[1] + 1) * DCELL + 2] };
        (kindMap.bares ??= []).push(kept);
        for (const [c, t] of thick) { kept.dug.c.push(c); kept.dug.was.push(dugMap[c]); kept.dug.bare.push(bareMap[c]); dugMap[c] -= t; bareMap[c] = 1; show(c); }
        dugAny = true;
        sendAll(U.tHeight.value);
        const cap = {
          n: n.clone(), planeAt, way, steep: Math.sqrt(Math.max(0, 1 - n.y * n.y)), t: 0, phase: 'hang', blocks, bodies: [], kids: [], most, mid: [mx / thick.size, mz / thick.size], dead: false,
          drop() { capDrop(cap); },
        };
        cap.bodies.push(capBody(cap, [...blocks], 1e9));
        kept.cap = cap; caps.push(cap);
        world_.onCap?.((x, z) => thick.has(at(z, MAP.z0) * DN + at(x, MAP.x0)), slide);
        world_.onDig?.(kept.box, 2);
        told = { pieces: pieces.length, blocks: (told?.blocks ?? 0) + blocks.length, cells: (told?.cells ?? 0) + thick.size, most: Math.max(told?.most ?? 0, most), mid: cap.mid };
      }
      return told ?? (recut ? { recut } : null);
    },
    /**
     * What was cut off the land goes on its way: `real` seconds by the clock on the wall (while it hangs), `dt` by the
     * world's. It is not worked out by the engine that works out stones: each body of blocks is one stiff thing that
     * lies on the ground under it (a plane laid through the ground there, lifted clear of the highest of it), slides
     * as that ground slopes, slowly on turf and easily on a fresh cut, and breaks where it was always going to break
     * when the block at its end has little left under it. What comes to rest becomes ground.
     */
    slide(dt, real, fx, heave) {
      let moving = 0;
      const at = (v, o) => Math.floor(((v - o) / MAP.size) * DN);
      const dust = (x, y, z, n, big) => { if (fx) for (let i = 0; i < n; i++) fx.spawn({ kind: 2, x: x + fx.rnd(1.5), y: y + 0.3, z: z + fx.rnd(1.5), vx: fx.rnd(2), vy: 0.6 + 1.6 * Math.random(), vz: fx.rnd(2), life: 1.6 + 1.4 * Math.random(), size: big ? [1.8, 7] : [1.2, 4.5], colour: [0.5, 0.4, 0.3], alpha: 0.38, drag: 0.85 }); };
      for (const cp of [...caps]) {
        if (cp.phase === 'done' || cp.dead) continue;
        moving++;
        cp.t += cp.phase === 'hang' ? real : dt;
        if (cp.phase === 'hang') {
          // (lifted off its bed quickly, and held: as what the Cleave cuts off a building is)
          const u = Math.min(1, cp.t / 0.2), e = 1 - (1 - u) ** 3, bd = cp.bodies[0];
          if (!bd) { cp.phase = 'done'; continue; }
          bd.p1.copy(bd.at0).addScaledVector(bd.n0, 0.7 * e); capPose(cp, bd);
          if (cp.t >= 1.0) { cp.phase = 'go'; cp.t = 0; const v0 = 2.2 + 6 * cp.steep; bd.v[0] = cp.way[0] * v0; bd.v[1] = cp.way[1] * v0; }
          continue;
        }
        let awake = 0;
        for (const bd of [...cp.bodies]) {
          if (bd.rest || !bd.blocks.length) continue;
          awake++; bd.age += dt;
          const calm = bd.settle !== undefined;
          if (!calm) { bd.p1.x += bd.v[0] * dt; bd.p1.z += bd.v[1] * dt; }
          capPose(cp, bd);
          // ---- what is under it: the ground, and any block that lies still or broke off before it. What stands a metre
          // over its underside is a wall to it: not lain on, and it stops there ----
          const pts = [];
          let bed = 0, hits = 0;
          for (let bi = 0; bi < bd.blocks.length; bi++) for (const [x, z] of bd.blocks[bi].some) {
            capV.set(x, cp.planeAt(x, z), z).applyMatrix4(bd.M);
            const X = capV.x, Y = capV.y, Z = capV.z, ci = at(X, MAP.x0), cj = at(Z, MAP.z0);
            let g = Math.max(ground(X, Z), WATER - 0.4), slick = ci >= 0 && cj >= 0 && ci < DN && cj < DN && bareMap[cj * DN + ci] > 0.5, other = null;
            for (const oc of caps) { if (oc.phase === 'hang') continue; for (const o of oc.bodies) { if (o === bd || (!o.rest && o.rank >= bd.rank)) continue; const r = bodyTop(o, X, Z, true); if (r && r[0] > g) { g = r[0]; slick = true; other = o; } } }
            // (a block does not climb another block, though it will go a metre up the land: what of one stands over its
            // underside is a wall to it while it is coming at it. Two that have just parted go the same way, and are not)
            if (g > Y + (other ? 0.35 : 1.0)) { if ((X - bd.p1.x) * (bd.v[0] - (other ? other.v[0] : 0)) + (Z - bd.p1.z) * (bd.v[1] - (other ? other.v[1] : 0)) > 0.02) hits++; continue; }
            if (slick) bed++;
            pts.push([X - bd.p1.x, Z - bd.p1.z, g, bi]);
          }
          // ---- how it would lie there. A plane through what is under it, twice: plainly, and leaning on what is highest
          // (so it lies on its bed with its end in the air). It lies the second way while its middle is held up, and the
          // first when it is not: then it tips. Both are settled by where it is alone, so it cannot hunt between them ----
          const fit = (w) => {
            let s1 = 0, sx = 0, sz = 0, sg = 0, sxx = 0, szz = 0, sxz = 0, sxg = 0, szg = 0;
            for (let i = 0; i < pts.length; i++) { const k = w ? w[i] : 1, x = pts[i][0], z = pts[i][1], g = pts[i][2]; s1 += k; sx += k * x; sz += k * z; sg += k * g; sxx += k * x * x; szz += k * z * z; sxz += k * x * z; sxg += k * x * g; szg += k * z * g; }
            const det = sxx * (szz * s1 - sz * sz) - sxz * (sxz * s1 - sz * sx) + sx * (sxz * sz - szz * sx);
            if (Math.abs(det) < 1e-6) return [0, 0, sg / Math.max(1e-6, s1)];
            return [(sxg * (szz * s1 - sz * sz) - sxz * (szg * s1 - sz * sg) + sx * (szg * sz - szz * sg)) / det, (sxx * (szg * s1 - sz * sg) - sxg * (sxz * s1 - sz * sx) + sx * (sxz * sg - szg * sx)) / det, (sxx * (szz * sg - sz * szg) - sxz * (sxz * sg - szg * sx) + sxg * (sxz * sz - szz * sx)) / det];
          };
          let a = 0, b = 0, c = bd.p1.y - 1;
          for (const bl of bd.blocks) bl.unf = 0;
          if (pts.length >= 3) {
            const plain = fit(null);
            let lean = plain;
            for (let pass = 0; pass < 2; pass++) lean = fit(pts.map(([x, z, g]) => Math.exp(1.5 * Math.max(-4, Math.min(2, g - (lean[0] * x + lean[1] * z + lean[2]))))));
            let far = 0; for (const [x, z] of pts) far = Math.max(far, x * x + z * z);
            let near = 0, under = 0; for (const [x, z, g] of pts) if (x * x + z * z < 0.12 * far) { near++; under += g - (lean[0] * x + lean[1] * z + lean[2]); }
            [a, b, c] = !near || under / near > -0.6 ? lean : plain;
            const tilt = Math.hypot(a, b); if (tilt > 1.2) { a *= 1.2 / tilt; b *= 1.2 / tilt; }
            // (set down on the highest of what is under it)
            let lift = -1e9; for (const [x, z, g] of pts) lift = Math.max(lift, g - (a * x + b * z + c));
            c += lift - 0.05;
            // (how much of each block has nothing under it)
            const cnt = bd.blocks.map(() => 0), un = bd.blocks.map(() => 0);
            for (const [x, z, g, bi] of pts) { cnt[bi]++; if (g < a * x + b * z + c - 0.5) un[bi]++; }
            bd.blocks.forEach((bl, bi) => { bl.unf = cnt[bi] ? un[bi] / cnt[bi] : 0; });
          }
          capN.set(-a, 1, -b).normalize();
          bd.nrm.lerp(capN, 1 - Math.exp(-6 * dt)).normalize();
          // ---- it falls to that, or is lifted onto it ----
          let grounded = true;
          if (bd.p1.y > c + 0.02) {
            bd.vy -= 9.8 * dt; bd.p1.y += bd.vy * dt; grounded = bd.p1.y < c + 0.25;
            if (bd.p1.y <= c) {
              if (bd.vy < -3) { for (const bl of bd.blocks) for (let i = 0; i < bl.some.length; i += 4) { capV.set(bl.some[i][0], cp.planeAt(bl.some[i][0], bl.some[i][1]), bl.some[i][1]).applyMatrix4(bd.M); dust(capV.x, capV.y, capV.z, 1, true); if (i % 16 === 0) heave?.(capV.x, capV.z, 1.2, { sods: 0, clods: 2, power: 0.5 }); } }
              bd.p1.y = c; bd.vy = 0;
            }
          } else { bd.p1.y += Math.min(c - bd.p1.y, 8 * dt); bd.vy = 0; }
          // ---- and goes as what is under it slopes: easily on a fresh cut, hardly on turf ----
          let sp = Math.hypot(bd.v[0], bd.v[1]);
          if (grounded && !calm) {
            const mu = 0.42 - 0.32 * (bed / Math.max(1, pts.length)), fr = mu * 9.8 * bd.nrm.y, ax = 9.8 * bd.nrm.y * bd.nrm.x, az = 9.8 * bd.nrm.y * bd.nrm.z;
            if (sp < 0.2 && Math.hypot(ax, az) <= fr) { bd.v[0] = bd.v[1] = 0; sp = 0; } else {
              bd.v[0] += ax * dt; bd.v[1] += az * dt; sp = Math.hypot(bd.v[0], bd.v[1]);
              const k = sp > 0 ? Math.min(16, Math.max(0, sp - fr * dt)) / sp : 0; bd.v[0] *= k; bd.v[1] *= k; sp *= k;
            }
          }
          if (hits >= 3 || calm) { bd.v[0] = bd.v[1] = 0; sp = 0; }
          // (earth and dust shaken off it as it goes)
          if (sp > 0.5 && Math.random() < 6 * dt * bd.blocks.length) { const bl = bd.blocks[Math.floor(Math.random() * bd.blocks.length)], s = bl.some[Math.floor(Math.random() * bl.some.length)]; if (s) { capV.set(s[0], cp.planeAt(s[0], s[1]), s[1]).applyMatrix4(bd.M); dust(capV.x, capV.y, capV.z, 1, false); } }
          // ---- the block at an end with little left under it breaks off, and is a body of its own ----
          if (bd.blocks.length > 1 && grounded && !calm) {
            for (const bl of [bd.blocks[bd.blocks.length - 1], bd.blocks[0]]) {
              if (bl.unf < 0.55) continue;
              const nw = capBody(cp, [bl], capRank++, bd);
              nw.v[0] = bd.v[0]; nw.v[1] = bd.v[1]; nw.vy = bd.vy;
              bd.blocks.splice(bd.blocks.indexOf(bl), 1);
              const left = capBody(cp, bd.blocks, bd.rank, bd);
              bd.p0.copy(left.p0); bd.p1.copy(left.p1); bd.at0.copy(left.at0); bd.q0.copy(left.q0); bd.n0.copy(left.n0); bd.nrm.copy(left.nrm);
              cp.bodies.push(nw); capPose(cp, nw); capPose(cp, bd);
              for (let i = 0; i < bl.some.length; i += 3) { capV.set(bl.some[i][0], cp.planeAt(bl.some[i][0], bl.some[i][1]), bl.some[i][1]).applyMatrix4(nw.M); dust(capV.x, capV.y, capV.z, 1, true); }
              heave?.(nw.p1.x, nw.p1.z, 2.5, { sods: 2, clods: 6, power: 0.6 });
              break;
            }
          }
          // ---- once it has all but stopped it is let settle, and then it sleeps: a block at rest is never worked out again ----
          bd.still = grounded && sp < 0.08 ? bd.still + dt : 0;
          if (!calm && (bd.still > 0.35 || bd.age > 14)) { bd.settle = 0.7; bd.v[0] = bd.v[1] = 0; }
          if (calm) { bd.settle -= dt; if (bd.settle <= 0 && (grounded || bd.age > 17)) bd.rest = true; }
          capPose(cp, bd);
        }
        if (!awake) cp.phase = 'done';
      }
      return moving;
    },
    /** For looking at it from outside: where each body of blocks is, and whether it sleeps. */
    capState() { return caps.flatMap((cp) => cp.bodies.map((bd) => ({ at: [bd.p1.x, bd.p1.y, bd.p1.z], lie: [bd.nrm.x, bd.nrm.y, bd.nrm.z], rest: bd.rest, blocks: bd.blocks.length, cells: bd.blocks.reduce((s, bl) => s + bl.cells.size, 0), phase: cp.phase, cut: cp.root ? 2 : 1 }))); },
    /** How far the ground at a place has been moved from how it was made (m): below 0 dug, above 0 heaped. */
    dugAt,
    onHill,
    /**
     * A speck of what the Cleave cuts off the land, drawn while the game loads (under the ground, where nobody sees it),
     * with its shadow: a card builds a thing the first time it draws it, and for this that was the first cut on the hill,
     * a tenth of a second with the picture stopped.
     */
    /**
     * How much of the meadow is drawn (quality.js: `leaves`, `leafSize`, `leafShadow`, `shadow`, `grass`, `grassWide`).
     * All of it is always there: this says how many of the leaves and blades the card is given, how big each is,
     * and how fine the shadows are. It can be said again at any time.
     */
    less(g) {
      leaves.userData.less(g.leaves); paint.leafGrow.value = g.leaves < 1 ? g.leafSize : 1; leaves.castShadow = Boolean(g.leafShadow);
      for (const m of woods) { m.userData.less(g.leaves); m.castShadow = Boolean(g.leafShadow); }
      lawns.forEach((l, i) => l.userData.less([g.grassNear ?? g.grass, g.grass, g.flowers ?? g.grass][i], i === 0 ? g.grassNearWide ?? g.grassWide : g.grassWide));
      if (lamp.shadow.mapSize.x !== g.shadow) { lamp.shadow.mapSize.set(g.shadow, g.shadow); lamp.shadow.map?.dispose(); lamp.shadow.map = null; }
      const tight = g.shadow <= 1024 && LAMP_TIGHT > 0 ? LAMP_TIGHT : 0;
      if (tight !== lampTight) {
        lampTight = tight; lampAt = [1e9, 0, 0];
        Object.assign(lamp.shadow.camera, tight ? { left: -tight, right: tight, top: tight, bottom: -tight } : lampWide); lamp.shadow.camera.updateProjectionMatrix();
        if (!tight && !VALE) { lamp.position.copy(SUN).multiplyScalar(CITY ? 420 : 220).add(V(HOME[0], 0, HOME[1])); lamp.target.position.set(HOME[0], 0, HOME[1]); lamp.target.updateMatrixWorld(); lamp.updateMatrixWorld(); }
      }
    },
    warm(on) {
      if (on && !world_.speck) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.02, 0, 0, 0, 0, 0.02], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
        g.setAttribute('aThick', new THREE.Float32BufferAttribute([1, 1, 1], 1)); g.setAttribute('aFace', new THREE.Float32BufferAttribute([1, 0, 1], 1));
        const m = world_.speck = new THREE.Mesh(g, capMat);
        m.frustumCulled = false; m.castShadow = true; m.receiveShadow = false; m.position.set(HOME[0], -40, HOME[1]);
        group.add(m);
      } else if (!on && world_.speck) { group.remove(world_.speck); world_.speck.geometry.dispose(); world_.speck = null; }
    },
    /** Feet are kept out of what was cut off the land where its face is too high to step up: put back where they last stood clear. */
    capBlock(f) {
      if (!caps.length) return;
      const high = (x, z) => { const t = capTop(x, z, f.y); return t !== null && t > f.y + 0.75 && t > ground(x, z) + 0.75; };
      if (!high(f.x, f.z)) { f.capOk = [f.x, f.z]; return; }
      // (unless where they stood is in it too: a block has come over them, and they may walk out)
      if (!f.capOk || high(f.capOk[0], f.capOk[1])) return;
      if (!high(f.x, f.capOk[1])) f.z = f.capOk[1]; else if (!high(f.capOk[0], f.z)) f.x = f.capOk[0]; else { f.x = f.capOk[0]; f.z = f.capOk[1]; }
    },
    /** A terrace is laid: it is walked on at its own height, and nothing grows through it. */
    pave(f) {
      floors.push(f);
      const at = (v, o) => Math.floor(((v - o) / MAP.size) * DN);
      for (let j = Math.max(0, at(f.z0 - 0.4, MAP.z0)); j <= Math.min(DN - 1, at(f.z1 + 0.4, MAP.z0)); j++) for (let i = Math.max(0, at(f.x0 - 0.4, MAP.x0)); i <= Math.min(DN - 1, at(f.x1 + 0.4, MAP.x0)); i++) { kindMap[(j * DN + i) * 4] = 255; kindMap[(j * DN + i) * 4 + 2] = 0; kindMap[(j * DN + i) * 4 + 3] = 0; }
      sendAll(U.tKind.value);
    },
    /** What has been done to the ground, for whoever works on it: the numbers, how to find a place in them, and how to say they changed. */
    state: { N: STATE, data: state, cell: MAP.size / STATE, x0: MAP.x0, z0: MAP.z0,
      /** They have changed: all of them; or, said which, only the squares i0..i1 by j0..j1 (as indices into them). */
      touch(i0, j0, i1, j1) { if (i0 === undefined) stateAll(); else stateRows(i0, j0, i1, j1); } },
    /** How well grass grows at a place, 0 to 1. */
    /** How much of a trodden path a place is, 0 to 1. */
    pathAt(x, z) { const i = Math.floor(((x - MAP.x0) / MAP.size) * DN), j = Math.floor(((z - MAP.z0) / MAP.size) * DN); return i < 0 || j < 0 || i > DN - 1 || j > DN - 1 ? 0 : kindMap[(j * DN + i) * 4] / 255; },
    grassAt(x, z) { const i = Math.floor(((x - MAP.x0) / MAP.size) * DN), j = Math.floor(((z - MAP.z0) / MAP.size) * DN); return i < 0 || j < 0 || i > DN - 1 || j > DN - 1 ? 0 : kindMap[(j * DN + i) * 4 + 3] / 255; },
    /** Says a tree has changed, so that its leaves and trunk show it. */
    treeChanged(t) { treeData.set([t.burnt * 255, t.frost * 255, t.burning * 255, (t.shake ?? 0) * 255], t.id * 4); treeTex.needsUpdate = true; },
    /** What a line from o along d first meets within `max`: the ground (or the water), or a tree's crown. */
    aim(o, d, max = 70) {
      let hit = max, tree = null;
      // (where there are thousands of trees, only those about the line are asked: they are kept by the square they grew in)
      const some = trees.length > 400 ? treesAbout(Math.min(o.x, o.x + d.x * max) - 16, Math.min(o.z, o.z + d.z * max) - 16, Math.max(o.x, o.x + d.x * max) + 16, Math.max(o.z, o.z + d.z * max) + 16) : null;
      for (let q = some ? 0 : 1, n = some ? some.length : trees.length; q < n; q++) for (const [x, y, z, r] of trees[some ? some[q] : q].clumps) {
        const i = some ? some[q] : q;
        if (trees[i].burnt > 0.9) break;
        const lx = x - o.x, ly = y - o.y, lz = z - o.z, s = lx * d.x + ly * d.y + lz * d.z;
        if (s < 0 || s - r > hit) continue;
        const off2 = lx * lx + ly * ly + lz * lz - s * s, rr = r * r * 0.8;
        if (off2 < rr) { const at = s - Math.sqrt(rr - off2); if (at > 0 && at < hit) { hit = at; tree = trees[i]; } }
      }
      const over = (t) => o.y + d.y * t - Math.max(ground(o.x + d.x * t, o.z + d.z * t), WATER);
      let a = 0, found = false;
      for (let t = 0.6; t < hit; t += 0.6 + t * 0.02) { if (over(t) < 0) { let b = t; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (over(m) < 0) b = m; else a = m; } hit = b; tree = null; found = true; break; } a = t; }
      const point = V(o.x + d.x * hit, o.y + d.y * hit, o.z + d.z * hit);
      return { point, dist: hit, tree, ground: found, water: found && ground(point.x, point.z) < WATER, none: !found && !tree };
    },
    start: { x: sx, z: sz, yaw: Math.atan2(WAY[1][0] - sx, WAY[1][1] - sz) },
    way: new THREE.CatmullRomCurve3(WAY.map(([x, z]) => V(x, 0, z))).getPoints(160).map((p) => [p.x, p.z]),
    fov: 62, far: 6000, sun: SUN,
    /** Holes dug with `later`: so many of them (all, if none is said) are now told to whoever keeps the physics' ground, laid so coarsely (m). */
    dugLater: [],
    tellDug(n = Infinity, coarse = 2) { while (n-- > 0 && world_.dugLater.length) world_.onDig?.(world_.dugLater.shift(), coarse); },
    /**
     * Gather: how far the clouds have drawn back from the sun; how much of the sun is covered (0 to 1: the sky goes
     * dark, and so does the light on everything under it); how far it has all gone to gold; and how big the thing
     * before the sun is, as the eye sees it (its half-width, in radians).
     */
    eclipse(clear, cover = 0, gold = 0, wide = 0.023) {
      sky.material.uniforms.uEclipse.value.set(clear, cover, gold, wide);
      if (cover === world_.covered) return;
      world_.covered = cover;
      const L = (world_.day ??= { sun: U.uSunCol.value.clone(), sky: U.uSkyCol.value.clone(), haze: U.uHaze.value.clone(), hazeSun: U.uHazeSun.value.clone(), dSun: new THREE.Color(0.14, 0.105, 0.07), dSky: new THREE.Color(0.085, 0.105, 0.2), dHaze: new THREE.Color(0.1, 0.12, 0.2), dHazeSun: new THREE.Color(0.5, 0.33, 0.19) });
      U.uSunCol.value.copy(L.sun).lerp(L.dSun, cover); U.uSkyCol.value.copy(L.sky).lerp(L.dSky, cover);
      U.uHaze.value.copy(L.haze).lerp(L.dHaze, cover); U.uHazeSun.value.copy(L.hazeSun).lerp(L.dHazeSun, cover);
    },
    covered: 0,
    /** Gather's landing: the clouds are gone within so wide a circle of the sky (radians) about a way, so wholly (0 to 1). */
    blow(dir, wide, k) { const u = sky.material.uniforms; u.uBlow.value.set(dir.x, dir.y, dir.z, wide); u.uBlowK.value = k; },
    /**
     * Gather's landing: the turf is stripped from the ground where a wall of air has just passed, between r0 and r1
     * metres of a place: all of it near, in streaks further out, none past `far`. Put back with the rest (`unbare`).
     */
    scour(x, z, r0, r1, far) {
      const at = (v, o) => Math.floor(((v - o) / MAP.size) * 512), kept = { k: [], was: [] }, sd = x * 0.37 + z * 0.73;
      for (let j = Math.max(0, at(z - r1, MAP.z0)); j <= Math.min(511, at(z + r1, MAP.z0)); j++) {
       // (of each row, the two stretches the ring crosses, left of its middle and right of it; one stretch where the row misses its hollow)
       const pz = MAP.z0 + ((j + 0.5) / 512) * MAP.size, dz = pz - z, o2 = r1 * r1 - dz * dz;
       if (o2 <= 0) continue;
       const outer = Math.sqrt(o2), inner = r0 > Math.abs(dz) ? Math.sqrt(r0 * r0 - dz * dz) : 0;
       let next = Math.max(0, at(x - outer, MAP.x0) - 1);
       for (let side = 0; side < 2; side++) {
        const i0 = Math.max(next, side ? at(x + inner, MAP.x0) - 1 : 0), i1 = Math.min(511, (side ? at(x + outer, MAP.x0) : inner > 0 ? at(x - inner, MAP.x0) : at(x + outer, MAP.x0)) + 1);
        next = Math.max(next, i1 + 1);
        for (let i = i0; i <= i1; i++) {
        const px = MAP.x0 + ((i + 0.5) / 512) * MAP.size, dx = px - x, d = Math.hypot(dx, dz);
        if (d < r0 || d >= r1 || d >= far) continue;
        // (how much goes: everything out to six tenths of the way; past that, less and less, and in streaks that lie along the way the air went)
        const ax = dx / (d || 1), az = dz / (d || 1), streak = Math.min(1, Math.max(0, 0.5 + 0.42 * noise(ax * 7 + sd, az * 7 - sd) + 0.28 * noise(px * 0.17 + 3, pz * 0.17))), t = Math.max(0, (d / far - 0.6) / 0.4);
        const f = sstep(t - 0.16, t + 0.1, streak) * (1 - t * t * t);
        if (f < 0.03) continue;
        const k = (j * 512 + i) * 4;
        kept.k.push(k); kept.was.push(kindMap[k], kindMap[k + 2], kindMap[k + 3]);
        kindMap[k] = Math.max(kindMap[k], 215 * f); kindMap[k + 2] *= 1 - f; kindMap[k + 3] *= 1 - f;
        }
        if (inner <= 0) break;
       }
      }
      if (!kept.k.length) return 0;
      (kindMap.bares ??= []).push(kept);
      sendAll(U.tKind.value);
      return kept.k.length;
    },
    counts: { dabs: dabs.count, pieces: solids.count },
    /** A domain takes the world out of its round, in the illusion only (air.js `clearRound`, CLEAR_ROUND): (x, z, r, top, k 0 to 1, slot, edge). */
    clearRound: (...a) => air.clearRound(...a),
    /** Writes to what has been done to the ground: channel 0 burnt, 1 frozen, 2 wet, 3 overgrown; amount -1 to 1. */
    mark(x, z, radius, channel, amount) {
      const cell = MAP.size / STATE, i0 = Math.max(0, Math.floor((x - radius - MAP.x0) / cell)), i1 = Math.min(STATE - 1, Math.ceil((x + radius - MAP.x0) / cell)), j0 = Math.max(0, Math.floor((z - radius - MAP.z0) / cell)), j1 = Math.min(STATE - 1, Math.ceil((z + radius - MAP.z0) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = Math.hypot(MAP.x0 + (i + 0.5) * cell - x, MAP.z0 + (j + 0.5) * cell - z) / radius;
        if (d < 1) { const k = (j * STATE + i) * 4 + channel; state[k] = Math.min(255, Math.max(0, state[k] + amount * 255 * (1 - d * d))); }
      }
      stateRows(i0, j0, i1, j1);
    },
    /** How much sun reaches a place, 0 to 1: less under a tree. */
    sunAt(p) {
      let open = 1;
      for (const [x, y, z, r] of crowns) {
        const dx = x - p.x, dy = y - p.y, dz = z - p.z, s = dx * SUN.x + dy * SUN.y + dz * SUN.z;
        if (s < 0) continue;
        const d = Math.hypot(dx - SUN.x * s, dy - SUN.y * s, dz - SUN.z * s) / r;
        if (d < 1.1) open = Math.min(open, sstep(0.55, 1.1, d));
      }
      return open;
    },
    update(dt, feet, camera, speed = 0) {
      chipTokens = Math.min(CHIPS, chipTokens + dt * CHIPS);
      pend.t += dt;
      if (pend.box && pend.t > 0.2) { world_.onDig?.(pend.box, pend.small); pend.box = null; pend.t = 0; pend.small = 2; }
      sky.position.copy(camera.position);
      // (where whoever walks is: the physics lays the Vale's ground about them, ruin.js)
      world_.whereabouts = feet;
      if (squares.length) landFrame(camera.position);
      // (the Vale is too wide for one lamp to throw every shadow in it: the lamp goes with whoever walks, a few
      // metres at a step so that the shadows it throws do not swim)
      if (lampTight) {
        camera.getWorldDirection(lampLook); const fl = Math.hypot(lampLook.x, lampLook.z) || 1, k = lampTight * 0.4;
        lampMid.set(feet.x + (lampLook.x / fl) * k, feet.y, feet.z + (lampLook.z / fl) * k);
        const step = ((2 * lampTight) / lamp.shadow.mapSize.x) * 16, a = Math.round(lampMid.dot(lampRight) / step) * step, u = Math.round(lampMid.dot(lampUp) / step) * step, d = Math.round(lampMid.dot(lampDir) / 8) * 8;
        if (a !== lampAt[0] || u !== lampAt[1] || d !== lampAt[2]) { lampAt = [a, u, d]; lamp.target.position.copy(lampRight).multiplyScalar(a).addScaledVector(lampUp, u).addScaledVector(lampDir, d); lamp.position.copy(lampDir).multiplyScalar(LAMP_FAR).add(lamp.target.position); lamp.target.updateMatrixWorld(); lamp.updateMatrixWorld(); }
      } else if (VALE) { const cx = Math.round(feet.x / 8) * 8, cy = Math.round(feet.y / 8) * 8, cz = Math.round(feet.z / 8) * 8; if (cx !== lampAt[0] || cy !== lampAt[1] || cz !== lampAt[2]) { lampAt = [cx, cy, cz]; lamp.target.position.set(cx, cy, cz); lamp.position.copy(SUN).multiplyScalar(260).add(lamp.target.position); lamp.target.updateMatrixWorld(); lamp.updateMatrixWorld(); } }
      // the grass parts round whoever walks in it
      U.uPush.value[0].set(feet.x, feet.z, 1.1, 0.5 + 0.25 * Math.min(1, speed / 4));
    },
  });
  // (asked afresh each time: a number copied once would never change)
  Object.defineProperty(world_, 'bared', { get: () => kindMap.bares?.length ?? 0 });
  return world_;
}
const world_ = {};
