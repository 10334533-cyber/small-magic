// The Vale, as it was made in Blender (tools/vale-map.py) and written out (public/maps/vale.bin): how high the land is
// at every second metre of two kilometres each way; what it is, more coarsely (rock, wood, flowers, tilled ground);
// where its streets, its path and its waters run; what is built on it, and which way each thing faces; its trees and
// its boulders. Read once, before anything is made, and only when the Vale is the place (place.js).
//
// The file: 'VALE1', then how long what is said of it is, then that (JSON), then the numbers it names, each at a
// place counted from the end of the JSON.
import { VALE } from './place.js';

async function read() {
  const res = await fetch('./maps/vale.bin');
  if (!res.ok) throw new Error(`the Vale could not be read (${res.status})`);
  const buf = await res.arrayBuffer(), dv = new DataView(buf), len = dv.getUint32(8, true), said = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 12, len))), base = 12 + len;
  const n = said.n, q = new Uint16Array(buf.slice(base + said.heights.at, base + said.heights.at + said.heights.bytes)), h = new Float32Array(n * n), k = (said.high - said.low) / 65535;
  for (let i = 0; i < h.length; i++) h[i] = said.low + q[i] * k;
  const masks = new Uint8Array(buf, base + said.masks.at, said.masks.bytes), trees = new Float32Array(buf.slice(base + said.trees.at, base + said.trees.at + said.trees.bytes)), rocks = new Float32Array(buf.slice(base + said.rocks.at, base + said.rocks.at + said.rocks.bytes));
  return { ...said, h, masks, mn: said.masks.n, trees, rocks, x0: -said.size / 2, cell: said.size / (n - 1) };
}
/** The Vale: null anywhere else. */
export const LAND = VALE ? await read() : null;

// (a curve through four heights in a row: the land between its points is smooth, not folded along them)
const cub = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
/** How high the Vale's land is at a place, as it was made (m). Beyond its edge, as at its edge. */
export function landHeight(x, z) {
  const L = LAND, n = L.n, u = Math.min(n - 1.001, Math.max(0, (x - L.x0) / L.cell)), v = Math.min(n - 1.001, Math.max(0, (z - L.x0) / L.cell));
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, h = L.h;
  const i0 = i > 0 ? i - 1 : 0, i2 = i + 1, i3 = i + 2 < n ? i + 2 : n - 1, j0 = j > 0 ? j - 1 : 0, j2 = j + 1, j3 = j + 2 < n ? j + 2 : n - 1;
  const row = (r) => cub(h[r + i0], h[r + i], h[r + i2], h[r + i3], fu);
  return cub(row(j0 * n), row(j * n), row(j2 * n), row(j3 * n), fv);
}
/** One of the Vale's coarser pictures at a place, 0 to 1: 0 rock, 1 wood, 2 flowers, 3 tilled ground. */
export function landKind(x, z, c) {
  const L = LAND, m = L.mn, u = Math.min(m - 1.001, Math.max(0, ((x - L.x0) / L.size) * m - 0.5)), v = Math.min(m - 1.001, Math.max(0, ((z - L.x0) / L.size) * m - 0.5));
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, d = L.masks, k = (j * m + i) * 4 + c;
  return ((d[k] * (1 - fu) + d[k + 4] * fu) * (1 - fv) + (d[k + m * 4] * (1 - fu) + d[k + m * 4 + 4] * fu) * fv) / 255;
}
