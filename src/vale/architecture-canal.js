// The waterside trading houses. The physical glazing, sills, roof panels
// and parapet courses stay in the house kit. Fit details to each bearing
// separately so that a side or a ceiling can give way independently.
import { drum, hoop } from './buildings-kit.js';
import { clothPanel } from './architecture-lane-craft.js';

const houses = new Set(['bellbridge/spicer', 'bellbridge/candle', 'bellbridge/grocer', 'bellbridge/eastgate', 'bellbridge/inn']);
export const onCanal = (id) => houses.has(id);
export const onLanding = (id) => id === 'bellbridge/spicer' || id === 'bellbridge/candle';
const sides = [-1, 1],
  secondary = { detail: 2 },
  fine = { detail: 3 };
const chestnut = '#73472f',
  fir = '#925d38',
  teak = '#543525',
  lead = '#463737',
  slate = '#48566b',
  ashlar = '#cdaf8e',
  chalk = '#e7cca0';
const satin = '#b8844c';

// A thick sill with three projecting knees under the window. Keep the
// central mullion and side muntins on the breakable glass itself.
export function canalOriel(a, p) {
  const { trim, bottom, halfD, sill } = a;
  const { x, width: w, pane, sideHeader: head, id: seat } = p;
  const z = halfD + 0.62,
    y = bottom + sill;
  const board = onLanding(a.id) ? '#935e38' : '#855535';
  trim(seat, x, bottom + 0.042, z - 0.302, w + 0.261, 0.175, 0.936, teak, 'wood');
  trim(seat, x, y - 0.067, z - 0.326, w + 0.239, 0.123, 0.939, chestnut, 'wood');
  trim(seat, x, bottom + 0.336, z + 0.036, w + 0.047, 0.464, 0.131, board, 'panel');
  trim(seat, x, bottom + 0.139, z + 0.109, w + 0.192, 0.072, 0.121, fir, 'moulding', secondary);
  trim(seat, x, bottom + 0.544, z + 0.139, w + 0.091, 0.083, 0.094, teak, 'wood', secondary);
  for (const d of [-1, 0, 1]) {
    const u = x + d * (w * 0.431);
    trim(seat, u, bottom - 0.182, z - 0.328, 0.132, 0.168, 0.862, chestnut, 'wood', { pitch: -0.625, detail: d === 0 ? 2 : 1 });
    trim(seat, u, bottom - 0.096, z - 0.163, 0.162, 0.142, 0.559, teak, 'wood', secondary);
    trim(seat, u, bottom - 0.022, z + 0.148, 0.137, 0.153, 0.111, fir, 'wood', fine);
    trim(seat, u, bottom + 0.336, z + 0.125, 0.084, 0.46, 0.092, chestnut, 'wood', { detail: d ? 2 : 1 });
  }
  // The leaded panes are already part of the real window. The cornice
  // and shallow roof stop at its top, clear of the broken opening.
  trim(pane, x, bottom + 1.521, z + 0.039, 0.07, 1.593, 0.098, chestnut, 'wood');
  trim(pane, x, bottom + 2.374, z + 0.033, w + 0.063, 0.168, 0.145, chestnut, 'wood');
  trim(pane, x, bottom + 1.828, z + 0.039, w, 0.069, 0.093, fir, 'wood', secondary);
  for (const k of sides) {
    const u = x + k * (w * 0.5 + 0.072);
    trim(seat, u, bottom + 1.271, z + 0.041, 0.134, 2.45, 0.136, chestnut, 'wood');
    trim(seat, u, bottom + 0.386, z - 0.319, 0.141, 0.515, 0.674, board, 'panel', secondary);
    trim(pane, u - k * 0.083, bottom + 1.504, z + 0.006, 0.069, 1.603, 0.117, chestnut, 'wood', secondary);
    trim(pane, u - k * 0.115, bottom + 1.524, z - 0.303, 0.082, 1.571, 0.059, chestnut, 'wood', fine);
    trim(head, u, bottom + 2.521, z - 0.337, 0.119, 0.144, 0.821, teak, 'wood');
    // A brass diamond where the tenons meet.
    trim(seat, x + k * w * 0.216, bottom + 0.341, z + 0.118, 0.193, 0.194, 0.046, '#80502f', 'wood', {
      roll: Math.PI / 4,
      detail: 2,
    });
    trim(seat, x + k * w * 0.216, bottom + 0.341, z + 0.148, 0.095, 0.096, 0.028, satin, 'metal', {
      roll: Math.PI / 4,
      detail: 3,
    });
  }
  const pitch = 0.553;
  trim(head, x, bottom + 2.883, halfD + 0.429, w + 0.486, 0.169, 1.257, slate, 'slate', { pitch });
  trim(head, x, bottom + 2.531, z + 0.063, w + 0.304, 0.151, 0.17, teak, 'wood');
  trim(head, x, bottom + 2.539, halfD + 0.956, w + 0.51, 0.107, 0.14, '#826047', 'copper');
  trim(head, x, bottom + 2.946, halfD + 0.346, w + 0.505, 0.057, 1.052, '#505d6d', 'slate', { pitch, detail: 2 });
  for (const k of sides) {
    trim(head, x + k * (w * 0.5 + 0.141), bottom + 2.756, halfD + 0.414, 0.136, 0.131, 1.074, teak, 'wood', { pitch, detail: 2 });
    trim(head, x + k * 0.866, bottom + 2.472, z + 0.045, 0.176, 0.224, 0.181, fir, 'wood', fine);
  }
}

// Each tread has a single projecting block. The crown is narrower than
// the last physical step, echoing the stone returns on the street corners.
export function coping(a, block, i, steps, width, h, z) {
  const { trim, halfW } = a;
  const span = halfW / steps;
  if (i < steps - 1) {
    for (const k of sides) {
      const x = k * (width - span) * 0.5;
      trim(block, x, h - 0.031, z + 0.026, span + 0.133, 0.262, 0.593, i % 2 ? ashlar : '#d6ba98', 'stone');
    }
    return;
  }
  trim(block, 0, h - 0.036, z + 0.028, width + 0.13, 0.242, 0.576, ashlar, 'stone');
  trim(block, 0, h + 0.17, z + 0.008, 0.758, 0.421, 0.339, a.paint.upper, 'plaster');
  trim(block, 0, h + 0.407, z + 0.016, 0.899, 0.221, 0.559, chalk, 'stone');
}

// A single tie, two pairs of lifting slings and a braced packing crate
// share the hoist's attachment. All hang well above the playable windows.
export function cargoHoist(a, parent, peak, dz) {
  const { trim } = a;
  const y = peak - 0.709,
    reach = dz + 2.524;
  const py = y - 2.754;
  const girth = 1.087,
    depth = 0.992;
  trim(parent, 0, y, dz + 1.329, 0.232, 0.268, 2.873, chestnut, 'wood');
  trim(parent, 0, y - 0.617, dz + 0.904, 0.174, 0.207, 2.327, teak, 'wood', { pitch: -0.608 });
  trim(parent, 0, y - 0.283, reach, 0.392, 0.159, 0.392, lead, 'metal', { geometry: drum, roll: Math.PI * 0.5 });
  trim(parent, 0, y - 0.274, reach, 0.153, 0.22, 0.153, satin, 'metal', { geometry: drum, roll: Math.PI * 0.5, detail: 2 });
  trim(parent, 0, y - 0.908, reach, 0.066, 1.356, 0.067, '#bd8b46', 'wood');
  trim(parent, 0, y - 1.574, reach, 0.201, 0.222, 0.097, lead, 'metal', { geometry: hoop, detail: 2 });
  trim(parent, 0, py, reach, girth, 0.882, depth, '#ad7747', 'panel');
  for (const s of sides) {
    // Four slings run out from the swivel to the corners of the crate.
    for (const t of sides)
      trim(parent, s * 0.236, py + 0.843, reach + t * 0.208, 0.061, 1.018, 0.061, '#be8f50', 'wood', {
        roll: s * 0.484,
        pitch: -t * 0.483,
      });
    trim(parent, s * 0.465, py + 0.439, reach, 0.101, 0.1, depth + 0.085, teak, 'wood');
    trim(parent, s * 0.451, py, reach, 0.078, 0.921, depth + 0.048, chestnut, 'wood', secondary);
    trim(parent, 0, py + s * 0.382, reach, girth + 0.057, 0.127, depth + 0.039, fir, 'wood');
    trim(parent, 0, py, reach + s * 0.504, 0.093, 1.061, 0.046, chestnut, 'wood', { roll: 0.842, detail: 2 });
    trim(parent, 0, py, reach + s * 0.504, 0.093, 1.061, 0.046, chestnut, 'wood', { roll: -0.842, detail: 2 });
    trim(parent, s * 0.54, py, reach, 0.057, 1.118, 0.105, chestnut, 'wood', { pitch: s * 0.868, detail: 2 });
    trim(parent, s * 0.431, py + 0.293, reach + 0.528, 0.079, 0.079, 0.042, lead, 'metal', fine);
    trim(parent, 0, y, dz + (s > 0 ? 2.577 : 0.277), 0.258, 0.286, 0.146, lead, 'metal', secondary);
  }
}

// Hang the silk from the side header, with sturdy brackets at the inner
// and outer piers. Even the scalloped hem clears the top of the doorway.
export function landingSilk(a) {
  const { trim, halfW, halfD, halfDoor } = a;
  const spice = a.trade === 'spices';
  const support = a.headers.find((h) => h.x < 0).id;
  const x = -1.939,
    span = 3.39,
    reach = spice ? 1.628 : 1.501,
    count = 7;
  const cloth = spice ? '#dc872e' : '#aa4334';
  for (let i = 0; i < count; i++) {
    const u = x + span * ((i + 0.5) / count - 0.5);
    trim(
      support,
      u,
      3.017,
      halfD + reach * 0.5 - 0.028,
      span / count + 0.001,
      0.779,
      reach,
      i % 2 ? '#ffe3ae' : cloth,
      'awning',
      { geometry: clothPanel }
    );
  }
  trim(support, x, 3.365, halfD + 0.046, span + 0.066, 0.115, 0.173, teak, 'wood');
  trim(support, x, 2.893, halfD + reach - 0.149, span + 0.022, 0.073, 0.084, chestnut, 'wood');
  for (const u of [-halfW + 0.605, -halfDoor - 0.217]) {
    trim(support, u, 2.9, halfD + 0.055, 0.135, 0.736, 0.183, chestnut, 'wood');
    trim(support, u, 2.832, halfD + (reach - 0.149) / 2, 0.113, 0.109, reach - 0.057, teak, 'wood', { pitch: -0.093 });
    trim(support, u, 2.697, halfD + 0.28, 0.088, 0.091, 0.761, chestnut, 'wood', { pitch: -0.487, detail: 2 });
  }
}

// The stone at the front wraps partway down the side wall. Staggering
// the long and short blocks breaks up a bright outline at grazing angles.
export function canalCorner(a, pier, side) {
  const { trim, halfW, halfD, bottom } = a;
  for (let i = 0; i < 4; i++) {
    const long = i % 2 === 0,
      w = long ? 0.483 : 0.327,
      d = long ? 0.378 : 0.603;
    trim(
      pier,
      side * (halfW + 0.079 - w * 0.5),
      bottom + 0.236 + i * 0.779,
      halfD + 0.099 - d * 0.5,
      w,
      0.425,
      d,
      i % 3 === 1 ? ashlar : chalk,
      'stone'
    );
  }
}

// The candle shop has no projecting bay. Its shallow hood
// and seat stay on the closed side, with every cross-bar on the real pane.
function candleWindow(a, loft) {
  const { trim, upper, halfD } = a;
  const { x, id, width, pane, sideHeader: head } = loft.windows.find((p) => p.glazed);
  const z = halfD;
  trim(id, x, upper + 0.446, z + 0.103, width + 0.143, 0.375, 0.358, chestnut, 'panel');
  trim(id, x, upper + 0.602, z + 0.117, width + 0.241, 0.093, 0.434, teak, 'wood', secondary);
  trim(pane, x, upper + 1.549, z + 0.03, 0.093, 1.739, 0.287, chestnut, 'wood');
  trim(pane, x, upper + 1.711, z + 0.048, width, 0.087, 0.307, fir, 'wood', secondary);
  for (const k of sides) {
    const u = x + k * (width * 0.5 + 0.068);
    trim(id, u, upper + 1.453, z + 0.103, 0.117, 2.191, 0.141, chestnut);
    trim(id, u, upper + 0.323, z + 0.116, 0.113, 0.443, 0.145, teak, 'wood', { pitch: -0.572, detail: 2 });
    trim(id, x + k * 0.413, upper + 0.425, z + 0.3, 0.175, 0.175, 0.056, satin, 'wood', { roll: Math.PI / 4, detail: 2 });
  }
  trim(head, x, upper + 2.758, z + 0.231, width + 0.396, 0.141, 0.774, slate, 'slate', { pitch: 0.516 });
  trim(head, x, upper + 2.539, z + 0.562, width + 0.424, 0.09, 0.128, '#6a5845', 'copper');
  trim(head, x, upper + 2.52, z + 0.175, width + 0.231, 0.121, 0.552, teak, 'wood', secondary);
}

function landingWall(a, side, end, roof) {
  const { trim, id, d, halfW, upper } = a;
  const z = end * ((d - 0.52 + 1.86) * 0.25);
  const offset = halfW + 0.102;
  const roofID = id + (end === 1 ? '/roof-' : '/roof-back-') + side;
  const reach = roof.roofDepth * 0.5;
  const edge = roof.peak - roof.run * roof.slope;
  for (let i = 0; i < 4; i++) {
    const t = end * reach * ((i + 0.55) * 0.25);
    trim(roofID, side * (halfW + 0.012), edge - 0.264, t, 0.641, 0.167, 0.157, chestnut, 'wood', {
      roll: -side * 0.211,
      detail: i === 3 && end === 1 ? 1 : 2,
    });
  }
  trim(roofID, side * (halfW + 0.072), edge - 0.172, end * reach * 0.5, 0.198, 0.204, reach, teak, 'wood', secondary);
  if (a.trade === 'fruit' || (a.trade === 'spices' && side === 1)) slateCourses(a, roof, side, end, roofID);
  for (let floor = 0; floor < 2; floor++) {
    const owner = id + '/side-' + floor + '-' + side + '-' + end;
    const y = upper * floor;
    // Jambs meet the higher nosing on each end of the closed casement.
    // These are the painted side panels outside the central firing port.
    for (const k of sides) {
      trim(owner, side * offset, y + 1.714, z + k * 0.511, 0.114, 1.299, 0.099, teak, 'wood', { detail: end === 1 ? 2 : 3 });
    }
    if (end === 1) {
      trim(owner, side * (halfW + 0.084), y + 2.485, z, 0.274, 0.126, 1.481, ashlar, 'stone');
      trim(owner, side * (halfW + 0.057), y + 0.886, z, 0.208, 0.141, 1.131, ashlar, 'stone', secondary);
    }
    if (end === 1 && floor === 0) {
      const tone = a.trade === 'spices' ? '#567266' : '#aa5a44';
      for (const k of sides) {
        trim(owner, side * (halfW + 0.083), y + 1.7, z + k * 0.809, 0.111, 1.331, 0.425, tone, 'panel');
        for (const h of sides)
          trim(owner, side * (halfW + 0.147), y + 1.693 + h * 0.418, z + k * 0.806, 0.048, 0.063, 0.46, lead, 'metal', fine);
      }
    }
    // A diamond plate seals each tie-rod just below the floor joist.
    if (end === 1) {
      const bar = z + 0.974;
      trim(owner, side * (halfW + 0.042), y + 2.927, bar, 0.106, 0.209, 0.207, lead, 'metal', { pitch: Math.PI / 4, detail: 2 });
      trim(owner, side * (halfW + 0.102), y + 2.927, bar, 0.053, 0.077, 0.077, satin, 'metal', fine);
    }
  }
}

// Narrow top light and sawn stone lintel on the golden gable.
export function spiceLantern(a, roof) {
  const { trim, id, halfD, eave, paint } = a;
  const parent = id + '/gable-1-3',
    z = halfD + 0.048;
  const y = eave + (roof.peak - eave) * 0.745;
  trim(parent, 0, y, z, 0.786, 0.757, 0.136, teak, 'panel');
  trim(parent, 0, y, z + 0.083, 0.601, 0.718, 0.06, paint.pane, 'leaded');
  for (const k of sides) trim(parent, 0, y + k * 0.407, z + 0.071, 0.989, 0.146, 0.327, k === 1 ? chalk : ashlar, 'stone');
}

// Caulked seam below the cornice and short wrought-iron tie plates.
// The dark line is broken at the actual header joins.
export function finishCanal(a, roof, loft) {
  const { trim, id, halfD, eave, halfW } = a;
  const landing = onLanding(id);
  if (a.trade === 'wax') candleWindow(a, loft);
  for (const h of loft.headers) {
    trim(h.id, h.x, eave - 0.29, halfD + 0.037, h.width, 0.093, 0.269, '#8d6747', 'wood', { detail: landing ? 1 : 2 });
    if (h.x === 0) continue;
    const s = Math.sign(h.x),
      u = s * (halfW - 0.458);
    trim(h.id, u, eave - 0.463, halfD + 0.034, 0.084, 0.551, 0.136, lead, 'metal', secondary);
    trim(h.id, u, eave - 0.446, halfD + 0.053, 0.289, 0.078, 0.138, lead, 'metal', fine);
  }
  if (landing) {
    for (const side of sides) for (const end of sides) landingWall(a, side, end, roof);
    sideCasement(a, -a.stairSide);
    stairHatch(a);
  } else if (id === 'bellbridge/grocer') {
    // This side of the house faces out over the west bridge approach.
    for (const end of sides) landingWall(a, -1, end, roof);
    sideCasement(a, -1);
  }
}

// The grocer and the western walls have a real firing opening. Recess
// both jambs against the solid panels on either side of it. Even when the
// sill breaks the new frame stays clear of the original rectangular cut.
function sideCasement(a, side) {
  const { trim, id, halfW, upper } = a;
  const x = side * (halfW + 0.044);
  for (let floor = 0; floor < 2; floor++) {
    const y = upper * floor,
      key = id + '/side-' + floor + '-' + side + '-';
    const sill = key + 'sill',
      head = key + 'lintel';
    trim(head, x, y + 2.537, 0, 0.314, 0.189, 2.182, ashlar, 'stone');
    trim(head, x, y + 2.654, 0, 0.394, 0.079, 2.291, chalk, 'stone', secondary);
    trim(sill, x, y + 0.776, 0, 0.246, 0.116, 1.908, ashlar, 'stone', secondary);
    for (const f of sides) {
      const panel = key + f;
      trim(panel, x, y + 1.636, 0.996 * f, 0.207, 1.646, 0.119, chestnut, 'wood');
      trim(
        panel,
        x,
        y + 1.66,
        1.276 * f,
        0.12,
        1.493,
        0.388,
        a.id === 'bellbridge/grocer' ? '#b46039' : '#80513b',
        'panel',
        secondary
      );
      for (const k of sides)
        trim(panel, x + side * 0.071, y + 1.673 + k * 0.493, 1.282 * f, 0.051, 0.062, 0.424, lead, 'metal', fine);
      trim(sill, x, y + 0.639, f * 0.693, 0.257, 0.218, 0.122, chalk, 'stone', fine);
    }
  }
}

// A shuttered hatch on the stair side avoids suggesting a shot through
// the solid wall. The lintel matches the opposite opening across the alley.
function stairHatch(a) {
  const { trim, id, halfW, stairSide } = a;
  const pier = id + '/side-0-' + stairSide + '-sill';
  const x = stairSide * (halfW + 0.039);
  trim(pier, x, 1.671, 0, 0.107, 1.409, 1.398, teak, 'panel');
  trim(pier, x, 0.976, 0, 0.271, 0.137, 1.535, ashlar, 'stone');
  trim(pier, x, 2.382, 0, 0.237, 0.164, 1.549, ashlar, 'stone');
  for (const f of sides) {
    const u = x + stairSide * 0.063;
    trim(pier, u, 1.676, 0.326 * f, 0.054, 1.222, 0.602, chestnut, 'panel');
    trim(pier, u + stairSide * 0.037, 1.674, 0.329 * f, 0.047, 1.216, 0.073, fir, 'wood', { pitch: f * 0.372, detail: 2 });
    for (const k of sides)
      trim(pier, u + stairSide * 0.041, 1.682 + k * 0.454, 0.334 * f, 0.054, 0.08, 0.647, fir, 'wood', secondary);
    trim(pier, u + stairSide * 0.039, 1.717, 0.093 * f, 0.043, 0.111, 0.078, lead, 'metal', fine);
  }
}

// Replacement slates on the canal-facing pitches. Each strip is a run of
// whole tiles in one row. Leave a broken edge around the repaired area
// and a wider patch just below the grocer's chimney.
// Rows count down from the ridge, columns from the back of each panel.
const repairs = {
  fruit: [
    [[8, 6, 3], [9, 5, 5], [10, 6, 3], [16, 2, 4]],
    [[4, 7, 3], [5, 6, 5], [13, 1, 5], [14, 2, 3]],
  ],
  spices: [
    [[3, 4, 3], [4, 3, 5], [12, 7, 3], [13, 8, 4]],
    [[7, 4, 5], [8, 3, 6], [9, 4, 3], [16, 8, 4]],
  ],
};
function slateCourses(a, roof, side, end, owner) {
  const strips = repairs[a.trade][end === 1 ? 1 : 0];
  const blue = a.trade === 'fruit' ? ['#354854', '#394f62', '#304556'] : ['#394a5f', '#41556b', '#37485b'];
  const c = Math.cos(roof.angle), s = Math.sin(roof.angle);
  const off = roof.thickness * 0.5 + 0.008;
  // Match the shader's 345 mm slate, 290 mm exposure and half bond.
  // The physical slab extends 25 mm past the ridge at its upper end.
  for (const [row, column, count] of strips) {
    const down = (row + 0.5) * 0.29 - 0.025;
    const x = side * (down * c + s * off);
    const y = roof.peak - down * s + c * off;
    const z = (end < 0 ? -roof.roofDepth * 0.5 : 0) + (column + (row % 2) * 0.5 + count * 0.5) * 0.345;
    const tint = blue[(row + count) % 3];
    a.trim(owner, x, y, z, 0.288, 0.028, count * 0.345, tint, 'slate', { roll: -side * (roof.angle - 0.024) });
  }
}
