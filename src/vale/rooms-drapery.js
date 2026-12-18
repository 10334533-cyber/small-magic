// One accent per upper room. The plain panes still frame views
// down the alley or over the court. Face -1 is the bed, 0 the long wall,
// 1 the street. The second dye is picked up by the smaller window shade.
import { PlaneGeometry } from 'three';
import { drum } from './buildings-kit.js';
import { clothPanel } from './architecture-lane-craft.js';

const swatches = {
  baker: [-1, 0xc24436, 0xe6ba78],
  tallow: [-1, 0x287477, 0xe0a452],
  candle: [1, 0x975274, 0xe6bd6d],
  dyer: [0, 0x944c91, 0x225f7b],
  weaver: [1, 0xb83d60, 0x2b8384],
  tailor: [-1, 0x374f98, 0xb74e3b],
  books: [-1, 0x7a467e, 0xc0844e],
  canary: [0, 0x638a46, 0xf0ca87],
  grocer: [1, 0x3f8661, 0xd9814c],
  leather: [-1, 0xb85634, 0xc99158],
  inn: [-1, 0x9e3b45, 0xd5884d],
  spicer: [1, 0xb34b46, 0xe3a749],
  eastgate: [0, 0x386782, 0xce8154],
  scholars: [-1, 0x53499f, 0x7053a2],
  fellows: [0, 0x893f84, 0x455487],
  rectory: [1, 0x764889, 0x764889],
  ferryman: [0, 0x218581, 0xd6b581],
  rigger: [0, 0x326c99, 0xd9b885],
  ropewalk: [-1, 0xb36538, 0xe0b68b],
  importer: [-1, 0x287d76, 0xdf9c4d],
  spice: [1, 0xb25642, 0xe9aa5a],
  fishmonger: [1, 0x357a89, 0xe1c49b],
  shipwright: [0, 0x365b86, 0xc49a61],
};
const colours = (a) => swatches[a.id.slice(a.id.lastIndexOf('/') + 1)] ?? swatches.inn;
const brass = 0xe5a94f;
const canvas = (a) => a.id === 'saltwind/rigger' || (a.style === 'port' && a.trade !== 'spices' && a.trade !== 'cargo');
const marketCloth = new Set(['bread', 'cloth', 'dye', 'herbs', 'fruit']);

// Bunch the pleats at the woven tie (-.067 on the cloth shader). The
// uneven hems swing forward just clear of the wooden window surround.
function curtain(steps, rows) {
  const cloth = new PlaneGeometry(1, 1, steps, rows.length - 1);
  const p = cloth.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = rows[Math.floor(i / (steps + 1))];
    const tension = Math.exp(-((v + 0.067) ** 2) * 21);
    const ridge = Math.cos(u * Math.PI * 6);
    const width = 0.935 - 0.552 * tension + 0.096 * v;
    const depth = ((0.346 - 0.254 * tension) * ridge + 0.103 * (1 - 4 * v * v)) * (1 - 0.89 * (v + 0.5) ** 8);
    const hem = (0.5 - v) ** 4 * (0.016 * (1 - 4 * u * u) + 0.007 * ridge);
    // On Low, tuck the top edge directly under the valance in place
    // of the separate timber batten fitted to each jamb.
    p.setXYZ(i, width * u, v + hem, v > 0.5 ? -0.345 : depth);
  }
  cloth.computeVertexNormals();
  return cloth;
}
const damask = curtain(10, [0.5, 0.31, 0.102, -0.067, -0.217, -0.371, -0.5]);
damask.qualityVariants = {
  medium: curtain(6, [0.5, 0.152, -0.067, -0.242, -0.5]),
  low: curtain(2, [0.536, -0.067, -0.5]),
};

// Positive inset goes into the room. Cloth always presents its local +Z
// face to the room, regardless of which landing wall it is mounted on.
function fit(a, sign, side) {
  const edge = (side ? a.halfW : a.halfD) - a.wall;
  const yaw = side ? (-sign * Math.PI) / 2 : sign > 0 ? Math.PI : 0;
  return (owner, u, y, inset, w, h, d, colour, mat, options) => {
    const n = sign * (edge - inset);
    a.trim(owner, side ? n : u, a.upper + y, side ? u : n, w, h, d, colour, mat, { trim: true, detail: 2, yaw, ...options });
  };
}

function drapes(a, put, header, jamb, width, dye, side) {
  const formal = a.style === 'academy';
  const sail = canvas(a);
  const top = 2.598;
  const drop = sail ? 1.602 : side ? 1.738 : formal ? 2.134 : 1.941;
  const panel = side ? 0.427 : 0.494;
  const length = width + panel * 2 + 0.126;
  // The complete pelmet stays above the escape window's 2.62 m head.
  // In the sailors' rooms the shorter curtains hang under furled canvas.
  if (sail) {
    put(header, 0, 2.722, 0.081, 0.176, length, 0.176, colours(a)[2], 'bolt', {
      geometry: drum,
      roll: Math.PI / 2,
      detail: 1,
    });
  } else {
    put(header, 0, 2.741, 0.062, length, 0.198, 0.134, dye, 'curtain', { detail: 1 });
    put(header, 0, 2.859, 0.079, length + 0.078, 0.063, 0.171, a.paint.floor, 'moulding');
    put(header, 0, 2.648, 0.127, length + 0.018, 0.046, 0.083, brass, 'metal');
  }
  for (const k of [-1, 1]) {
    const u = k * (width * 0.5 + panel * 0.5 + 0.032);
    put(jamb(k), u, top - drop * 0.5, 0.156, panel, drop, 0.107, dye, 'curtain', { geometry: damask, detail: 1 });
    put(jamb(k), u, top - 0.008, 0.078, panel + 0.047, 0.059, 0.169, a.paint.beam, 'wood');
    if (sail) put(header, u, 2.724, 0.083, 0.074, 0.189, 0.184, a.paint.beam, 'wood');
    else put(header, k * (length * 0.5 - 0.045), 2.735, 0.154, 0.072, 0.221, 0.044, brass, 'metal', { detail: 3 });
  }
  if (formal) {
    put(header, 0, 2.742, 0.161, 0.226, 0.052, 0.226, 0x573581, 'emblem', { geometry: drum, pitch: Math.PI / 2 });
  }
}

function shade(a, put, header, width, tint) {
  if (a.style === 'port' && !canvas(a)) {
    put(header, 0, 2.721, 0.071, 0.152, width + 0.207, 0.152, tint, 'bolt', { geometry: drum, roll: Math.PI / 2 });
    for (const k of [-1, 1])
      put(header, k * width * 0.38, 2.721, 0.075, 0.064, 0.168, 0.16, a.paint.beam, 'wood', { detail: 3 });
  } else if (!marketCloth.has(a.trade)) {
    put(header, 0, 2.717, 0.06, width + 0.152, 0.14, 0.118, a.paint.floor, 'moulding');
    put(header, 0, 2.697, 0.127, width + 0.132, 0.026, 0.024, brass, 'metal');
  } else {
    // A shallow scalloped shade repeats the street awning's folded edge.
    put(header, 0, 2.759, 0.101, width + 0.241, 0.251, 0.183, tint, 'curtain', { geometry: clothPanel });
    put(header, 0, 2.882, 0.063, width + 0.36, 0.066, 0.143, a.paint.beam, 'moulding');
  }
}

export function dressEndWindow(a) {
  if (a.open) return;
  const [focus, dye, tint] = colours(a);
  const put = fit(a, a.face, false);
  if (a.face === focus) drapes(a, put, a.header, (k) => a.jambs[k], 2 * a.halfDoor, dye, false);
  else if (a.face < 0) shade(a, put, a.header, 2 * a.halfDoor, tint);
}

export function dressSideWindow(a, side, bay, end) {
  const [focus, dye, tint] = colours(a);
  const put = fit(a, side, true);
  if (focus === 0) drapes(a, put, end + '-lintel', (k) => end + '-' + k, bay, dye, true);
  else if (focus < 0) shade(a, put, end + '-lintel', bay, tint);
}
