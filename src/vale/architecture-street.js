// Street-facing craft. All instances belong to real, destructible bearings.
// Details share the existing static batches and never affect the floor plan.
import { hasMarketDisplay, isLanternShop } from './architecture-lane-craft.js';
import { onCanal, onLanding, finishCanal, spiceLantern } from './architecture-canal.js';
import { drum, wedge, cap, hoop, pennant, orb } from './buildings-kit.js';
import { bouquet, pot, trailIvy } from './architecture-ivy.js';
import { dressLanternRow } from './architecture-lane.js';
const oak = '#795037',
  brass = '#ca883b',
  iron = '#4a3630',
  limestone = '#e2c399';
const flora = ['#e66abe', '#f6cb3f', '#f5ead4', '#a177e4', '#f95b55', '#f78d32'];
const sides = [-1, 1];
const secondary = { detail: 2 },
  fine = { detail: 3 };

export function finishStreet(a, roof, fronts) {
  if (a.style !== 'merchant' && a.style !== 'port') return;
  const [ground, loft] = fronts;
  doorway(ground);
  if (!hasMarketDisplay(ground.id)) display(ground);
  sillGarden(ground);
  roofline(a, roof);
  sideWalls(a);
  if (a.style === 'port') sailLoft(loft, roof);
  else {
    windowGarden(loft);
    gableStairs(a, roof);
    if (onCanal(a.id)) finishCanal(a, roof, loft);
    dressLanternRow(ground);
  }
}

// A narrow route stays readable from either end of the arcade. The plinths
// step outwards on the jamb side, away from the door clearance.
function doorway(a) {
  const { trim, halfDoor, halfD, paint, trade, style, stairSide, header } = a;
  const stone = style === 'port' ? paint.lower : paint.trim;
  const banded = style === 'port' || trade === 'books' || trade === 'ale';
  for (const s of sides) {
    const owner = a.jambs[s],
      x = s * (halfDoor + 0.139);
    trim(owner, x, 0.194, halfD + 0.041, 0.283, 0.425, 0.379, stone, 'stone');
    trim(owner, x, 2.087, halfD + 0.123, 0.314, 0.137, 0.275, paint.trim, 'stone');
    trim(owner, x, 2.196, halfD + 0.123, 0.361, 0.069, 0.303, paint.trim, 'stone', secondary);
    if (banded) {
      for (let n = 0; n < 3; n++)
        trim(owner, x, 0.575 + n * 0.533, halfD + 0.052, 0.217, 0.265, 0.259, limestone, 'stone', { detail: 2 });
    }
  }
  trim(header, 0, 2.65, halfD + 0.117, 0.213, 0.344, 0.184, paint.trim, 'stone', secondary);
  if (style === 'merchant' && ['books', 'herbs', 'leather', 'cargo'].includes(trade)) {
    // Short tiled weather hood in place of the market awning.
    const z = halfD + 0.383;
    trim(header, 0, 2.951, z, 3.18, 0.145, 1.092, paint.roof, 'slate', { pitch: 0.326 });
    trim(header, 0, 2.749, z + 0.498, 3.211, 0.132, 0.126, paint.beam);
    for (const s of sides)
      trim(a.jambs[s], s * (halfDoor + 0.106), 2.536, z, 0.135, 0.117, 0.927, paint.beam, 'wood', { pitch: -0.56 });
  }
  // The lamp's iron pyramid is separate from the light-emitting windows.
  const px = -(a.halfW - 0.35),
    z = halfD + 0.63;
  const bracket = a.headers.find((h) => h.x < 0).id;
  trim(bracket, px, 2.806, z, 0.457, 0.194, 0.457, iron, 'metal', { geometry: cap, detail: 2 });
  trim(bracket, px, 2.288, z, 0.111, 0.119, 0.111, brass, 'metal', secondary);
  trim(bracket, px, 2.764, halfD + 0.157, 0.098, 0.084, 0.522, paint.beam, 'wood', { pitch: -0.76, detail: 2 });
  if (style === 'merchant' && !isLanternShop(a.id)) {
    const other = a.headers.find((h) => h.x > 0).id;
    const hanger = a.halfW - 0.37;
    // A brass edge protects the painted guild disc.
    trim(other, hanger, 2.42, halfD + 1.01, 0.872, 0.872, 0.149, brass, 'metal', {
      geometry: hoop,
      yaw: Math.PI * 0.5,
      detail: 3,
    });
    trim(other, hanger, 2.965, halfD + 1.421, 0.176, 0.208, 0.149, brass, 'metal', fine);
    if (!onLanding(a.id) && (trade === 'bread' || trade === 'cloth' || trade === 'fruit' || trade === 'spices')) {
      const x = -stairSide * 1.94;
      // A continuous oak pole and iron buttons tension the canvas.
      trim(
        a.headers.find((h) => Math.sign(h.x) === -stairSide).id,
        x,
        2.61,
        halfD + 1.204,
        3.383,
        0.079,
        0.097,
        paint.beam,
        'wood',
        secondary
      );
      for (const s of sides)
        trim(
          a.headers.find((h) => Math.sign(h.x) === -stairSide).id,
          x + s * 1.638,
          2.61,
          halfD + 1.204,
          0.136,
          0.126,
          0.125,
          brass,
          'metal',
          fine
        );
    }
  }
}

// Keep planters under the glazed sash, against the stone. Existing pots
// stand on the ground at four addresses, the others hang on the sill.
function sillGarden(a) {
  const { trade, style, variant, trim, paint, halfD, stairSide } = a;
  const port = style === 'port';
  if (port && trade !== 'spices' && trade !== 'fish') return;
  if (['books', 'herbs', 'fruit', 'cloth', 'cargo'].includes(trade)) return;
  const win = a.windows.find((p) => p.pane);
  const { x, id, width } = win,
    z = halfD + 0.246;
  const pigment = port ? '#6698ff' : trade === 'bread' ? '#fff6de' : trade === 'wax' ? '#ab78ef' : flora[(variant + 2) % 6];
  const size = width * 0.904;
  trim(id, x, 0.631, z, size, 0.232, 0.318, paint.floor, 'plank');
  trim(id, x, 0.729, z + 0.154, size + 0.046, 0.075, 0.071, paint.beam, 'wood', secondary);
  for (const s of sides) {
    trim(id, x + s * size * 0.369, 0.494, z, 0.105, 0.164, 0.367, paint.beam, 'wood', { pitch: -0.49, detail: 2 });
    trim(
      id,
      x + s * size * 0.224,
      0.882,
      z + 0.05,
      size * 0.564,
      0.72,
      0.536,
      s === stairSide ? pigment : flora[(variant + 5) % 6],
      'bouquet',
      { geometry: bouquet, yaw: s * 0.573 }
    );
  }
  if (!port && trade !== 'ale') trailIvy(trim, id, x + stairSide * size * 0.272, 0.897, z + 0.214, 0.571, 0.63, 0, '#729843');
}

// A hanging basket, right below the open upper shutter. Vines sweep down
// the brick, leaving the shop sign, lamp and the actual firing lanes clear.
function windowGarden(a) {
  const { trim, halfW, halfD, stairSide, paint, variant, trade, upper } = a;
  const win = a.windows.find((p) => p.x * stairSide < 0);
  const pier = win.pier,
    sign = -stairSide;
  const x = sign * (halfW - 0.266),
    z = halfD + 0.574,
    y = upper + 0.41;
  const petals = flora[(variant + 1) % flora.length];
  const deep = ['cloth', 'herbs', 'books', 'fruit', 'bread'].includes(trade);
  if (deep) {
    trim(pier, x, y + 1.02, halfD + 0.351, 0.099, 0.105, 0.746, oak);
    trim(pier, x, y + 0.891, halfD + 0.218, 0.087, 0.087, 0.524, oak, 'wood', { pitch: -0.687, detail: 2 });
    for (const s of sides) trim(pier, x + s * 0.103, y + 0.49, z, 0.034, 0.94, 0.034, iron, 'metal', { roll: s * 0.238 });
    trim(pier, x, y, z, 0.605, 0.427, 0.605, '#c08346', 'weave', { geometry: pot });
    trim(pier, x, y + 0.327, z, 0.929, 0.896, 0.69, petals, 'bouquet', { geometry: bouquet });
    trim(pier, x, y + 0.26, z - 0.215, 0.869, 0.783, 0.753, flora[(variant + 4) % 6], 'bouquet', {
      geometry: bouquet,
      yaw: 2.58,
      detail: 2,
    });
    trailIvy(trim, pier, x, y + 0.223, z + 0.22, 0.637, 0.725, 0, '#7b9b36');
  } else {
    const k = sign * (halfW - 0.081);
    trailIvy(trim, win.sideHeader, k, upper + 3.109, halfD + 0.266, 0.745, 1.72, 0, '#789436');
  }
  // Growing across the first courses rather than down to the open doorway.
  const sx = win.x + sign * 0.41;
  trailIvy(trim, win.id, sx, upper + 0.719, halfD + 0.499, 0.574, deep ? 1.064 : 0.742, 0, '#829f40');
  trim(win.id, win.x, upper + 0.462, halfD + 0.444, win.width + 0.067, 0.069, 0.061, paint.beam, 'wood', secondary);
  for (const s of sides)
    trim(win.id, win.x + s * win.width * 0.36, upper + 0.436, halfD + 0.291, 0.071, 0.253, 0.41, iron, 'metal', {
      pitch: 0.669,
      detail: 3,
    });
  // The projected oriel has its own copper drip and recessed panels.
  const bay = a.windows.find((p) => p.bay);
  if (bay && !onCanal(a.id)) {
    trim(bay.sideHeader, bay.x, upper + 2.339, halfD + 0.845, bay.width + 0.431, 0.077, 0.116, '#926348', 'copper');
    trim(bay.id, bay.x, upper + 0.542, halfD + 0.635, bay.width, 0.069, 0.099, paint.beam, 'wood', secondary);
    for (const s of sides)
      trim(bay.id, bay.x + s * 0.56, upper + 0.339, halfD + 0.66, 0.139, 0.139, 0.056, brass, 'metal', {
        roll: 0.785,
        detail: 3,
      });
  }
}

// A fold of coarse cloth over each market stall. Stock and hardware vanish
// when their own cart breaks, independently of the arch and canopy overhead.
function display(a) {
  const { trim, id, stairSide, halfW, halfD, paint, trade } = a;
  if (trade === 'ale' || trade === 'dye') return;
  const x = -stairSide * (halfW + 1.2) * 0.5,
    z = halfD + 0.57,
    owner = id + '/display';
  const cart = trade === 'bread' || trade === 'fruit';
  const textile = trade === 'cloth' || trade === 'leather';
  const cloth = trade === 'bread' ? '#bb543a' : trade === 'wax' ? '#6b6687' : trade === 'fruit' ? '#657d3e' : paint.awning;
  const fabric = cart ? 0.642 : 0.932;
  trim(owner, x, 0.627, z, fabric, 0.02, 0.841, cloth, 'cloth');
  trim(owner, x, 0.389, z + 0.435, fabric, 0.428, 0.038, cloth, 'cloth');
  trim(owner, x, 0.197, z + 0.459, fabric, 0.052, 0.027, '#ffe2a8', 'cloth', secondary);
  for (const s of sides) trim(owner, x + s * fabric * 0.407, 0.389, z + 0.459, 0.028, 0.435, 0.026, brass, 'cloth', fine);
  if (trade === 'bread') {
    // The oven side of the tray is stacked higher than the street side.
    trim(owner, x - 0.173, 0.714, z - 0.189, 0.875, 0.173, 0.373, oak, 'wood', { pitch: 0.233 });
    for (let j = -1; j <= 1; j++) {
      trim(owner, x - 0.177 + 0.269 * j, 0.872, z - 0.172, 0.311, 0.213, 0.286, '#dc8731', 'crust', {
        geometry: orb,
        pitch: 0.193,
        yaw: 0.17 * j,
      });
    }
    trim(owner, x + 0.445, 0.742, z - 0.201, 0.479, 0.294, 0.365, '#c7904e', 'weave', { geometry: pot });
    for (let j = 0; j < 3; j++) {
      trim(owner, x + 0.333 + 0.115 * j, 1.068, z - 0.21, 0.119, 0.756 + j * 0.064, 0.123, '#efa347', 'crust', {
        geometry: orb,
        pitch: 0.15,
        roll: 0.11 - j * 0.195,
        detail: 2,
      });
    }
  } else if (trade === 'fruit') {
    for (let j = -1; j <= 1; j++) {
      trim(owner, x + 0.33 * j, 0.935, z, 0.295, 0.241, 0.269, ['#ef7c27', '#86b339', '#df4a31'][j + 1], 'cloth', {
        geometry: orb,
        detail: 2,
      });
    }
  } else if (trade === 'wax') {
    trim(owner, x, 0.691, z, 1.362, 0.091, 0.594, brass, 'metal', secondary);
    for (const s of sides)
      trim(owner, x + s * 0.607, 0.739, z + 0.334, 0.154, 0.207, 0.125, '#b88345', 'clay', { geometry: pot, detail: 2 });
  } else if (trade === 'books') {
    trim(owner, x - 0.414, 0.949, z - 0.044, 0.51, 0.028, 0.359, '#e5c37d', 'vellum', { yaw: -0.347, detail: 2 });
  } else if (textile) {
    trim(owner, x, 0.784, z - 0.285, 1.419, 0.228, 0.137, oak, 'wood', secondary);
  }
}

// A shed is tucked into the pitched roof. The triangular cheeks and both
// caps meet the slope behind its face so that no edges float over the tiles.
function dormer(a, roof, side, end) {
  const { id, trim, paint, style, variant } = a;
  const parent = id + (end < 0 ? '/roof-back-' : '/roof-') + side;
  const x = roof.run * 0.741,
    z = end * roof.roofDepth * 0.248;
  const y = roof.peak - roof.slope * x + roof.thickness * 0.5 * Math.hypot(1, roof.slope);
  const face = side * (x + 0.03),
    inset = 1.36 / roof.slope;
  const mid = side * (x - inset * 0.5);
  const terracotta = style === 'port',
    timber = terracotta ? paint.beam : oak;
  trim(parent, mid, y + 0.356, z, inset, 0.942, 1.362, paint.upper, paint.cladding || paint.upperMat);
  trim(parent, mid, y + 1.067, z, 1.366, 0.514, inset, paint.upper, paint.cladding || paint.upperMat, {
    geometry: wedge,
    yaw: Math.PI / 2,
  });
  for (const s of sides) {
    trim(parent, mid + side * 0.074, y + 0.993, z + s * 0.403, inset + 0.373, 0.128, 1.072, paint.roof, paint.roofMat, {
      pitch: s * 0.641,
    });
    trim(parent, face + side * 0.176, y + 0.914, z + s * 0.411, 0.091, 0.134, 1.042, timber, 'wood', {
      pitch: s * 0.641,
      detail: 2,
    });
    trim(parent, face, y + 0.325, z + s * 0.588, 0.133, 0.829, 0.132, timber, 'wood', secondary);
  }
  trim(parent, face, y + 0.351, z, 0.119, 0.851, 0.975, timber);
  const amber = variant % 2 === 1 || end === 1;
  trim(parent, face + side * 0.064, y + 0.353, z, 0.057, 0.689, 0.781, amber ? '#ffc363' : '#618297', 'casement');
  trim(parent, face, y - 0.009, z, 0.324, 0.083, 1.172, terracotta ? paint.floor : paint.trim, terracotta ? 'wood' : 'stone');
}

// Shallow fascia, hanging rafter tails and a copper gutter follow the
// four independent sloping panels even when the opposite corner is gone.
function roofline(a, roof) {
  const { trim, paint, id, style, trade, variant, halfD } = a;
  const port = style === 'port',
    edge = roof.roofDepth * 0.5;
  const y = roof.peak - roof.run * roof.slope;
  const both = port && (trade === 'fish' || trade === 'cargo');
  for (const side of sides) {
    for (const end of sides) {
      const parent = id + (end === 1 ? '/roof-' : '/roof-back-') + side;
      const z = edge * end * 0.5;
      const out = side * (roof.run + 0.081);
      trim(parent, out, y + 0.017, z, 0.153, 0.176, edge + 0.014, port ? '#914d39' : '#755443', 'copper', secondary);
      // Rafter tails appear at the corners and where the panels meet.
      if (port) {
        for (let i = 0; i < 3; i++)
          trim(
            parent,
            side * (roof.run - 0.241),
            y - 0.217,
            end * edge * ((i + 0.51) / 3),
            0.714,
            0.162,
            0.152,
            paint.beam,
            'wood',
            { roll: -side * 0.257, detail: i === 1 ? 3 : 2 }
          );
      }
      const selected = port
        ? (both && end === 1) || (side === a.stairSide && end === -1 && variant !== 2)
        : (trade === 'books' || trade === 'herbs') && side === -a.stairSide && end === 1;
      if (selected) dormer(a, roof, side, end);
    }
    if (port) {
      // Painted verge and ridge tile form a thin lip above the timber rake.
      const parent = id + '/roof-' + side;
      const mx = (side * roof.run) / 2,
        my = y + (roof.run * roof.slope) / 2;
      trim(
        parent,
        mx,
        my + 0.077,
        edge + 0.116,
        roof.slength + 0.241,
        0.104,
        0.154,
        variant === 5 ? '#9f573d' : '#bb6038',
        'tile',
        { roll: -side * roof.angle }
      );
      const x = side * (a.halfW - 0.237);
      trim(parent, x, y - 0.147, halfD + 0.223, 0.254, 0.196, 0.486, paint.beam);
      trim(parent, x, y - 0.371, halfD + 0.156, 0.121, 0.55, 0.134, paint.floor, 'wood', { pitch: 0.719, detail: 2 });
    }
  }
  if (variant % 3 !== 2) {
    const owner = id + '/chimney',
      x = variant % 2 === 0 ? -1.38 : 1.68,
      z = -halfD * (variant % 2 ? 0.64 : 0.43);
    // Twin fired-clay chimney pots, hollow at the top.
    for (const s of sides) {
      const px = x + s * 0.186,
        py = roof.peak + 0.986;
      trim(owner, px, py, z, 0.243, 0.347, 0.247, '#975038', 'clay', { geometry: drum, detail: 2 });
      trim(owner, px, py + 0.169, z, 0.293, 0.084, 0.292, paint.beam, 'metal', { geometry: drum, detail: 2 });
    }
  }
}

function standard(a, owner, y, z, color, length = 1.437) {
  const { trim } = a;
  trim(owner, 0, y + 0.707, z, 0.077, 1.68, 0.083, oak);
  trim(owner, 0, y + 1.558, z, 0.136, 0.14, 0.136, brass, 'metal', secondary);
  trim(owner, length * 0.499, y + 1.13, z, length, 0.643, 0.036, color, 'flag', { geometry: pennant });
}

function gableStairs(a, roof) {
  const { trim, paint, variant, id, trade, halfD, eave, halfW } = a;
  const tip = id + '/gable-1-4';
  const riser = (roof.peak - eave) / 5;
  const z = halfD - 0.119;
  // The canal houses have larger coping stones over the exposed ends.
  const canal = onCanal(id);
  if (!canal) {
    for (let i = 0; i < 5; i++) {
      const p = id + '/gable-1-' + i;
      for (const s of sides) {
        const x = s * (halfW * (1 - i / 5) - 0.126);
        trim(p, x, eave + riser * (i + 0.477), z + 0.148, 0.313, riser * 0.39, 0.226, paint.trim, 'stone', { detail: 2 });
      }
    }
  }
  const flag = (trade === 'wax' && variant === 0) || trade === 'ale';
  if (trade === 'bread' || trade === 'books') {
    trim(tip, 0, roof.peak + 0.327, z, 0.838, 0.318, 0.376, paint.upper, 'plaster');
    trim(tip, 0, roof.peak + 0.493, z, 1.006, 0.134, 0.48, limestone, 'stone');
    trim(tip, 0, roof.peak + 0.663, z, 0.224, 0.232, 0.227, brass, 'metal', { geometry: drum, detail: 2 });
  } else if (flag) {
    standard(a, tip, roof.peak + (canal ? 0.43 : 0.127), z, trade === 'ale' ? '#af4142' : '#936955');
  } else if (id === 'bellbridge/spicer') {
    spiceLantern(a, roof);
  } else if (variant % 3 === 2) {
    if (canal) return; // The timber hoist includes corner slings and a braced crate.
    // Rigging around the suspended bale protects the corners.
    const parent = id + '/gable-1-' + Math.floor(5 - 0.74 / riser);
    for (const s of sides) trim(parent, 0.237 * s, roof.peak - 3.14, z + 2.314, 0.059, 0.648, 0.747, iron, 'metal', secondary);
    trim(parent, 0, roof.peak - 3.14, z + 2.314, 0.849, 0.074, 0.751, oak, 'wood', secondary);
  } else {
    const parent = id + '/gable-1-3';
    const y = eave + riser * 3.694;
    trim(parent, 0, y, z + 0.183, 0.594, 0.119, 0.594, paint.beam, 'wood', { geometry: drum, pitch: Math.PI / 2 });
    trim(parent, 0, y, z + 0.264, 0.472, 0.071, 0.472, paint.pane, 'casement', { geometry: drum, pitch: Math.PI / 2 });
    trim(parent, 0, y, z + 0.278, 0.673, 0.673, 0.136, paint.trim, 'stone', { geometry: hoop, detail: 3 });
  }
  // The canal windows already carry deep individual sills on the gable.
  if (canal) return;
  // The narrow attic lights have deep side reveals and projecting lintels.
  const owner = id + '/gable-1-1';
  for (const s of sides) {
    const wy = eave + riser * 1.4;
    trim(owner, s * 1.31, wy - riser * 0.837, z + 0.214, 0.981, 0.093, 0.297, paint.trim, 'stone', secondary);
    trim(owner, s * 1.31, wy + riser * 0.797, z + 0.214, 1.015, 0.087, 0.304, paint.trim, 'stone', secondary);
  }
}

// A keel-shaped gable and the ironwork of a port hoist distinguish the
// covered wharves from the stepped frontages of the market.
function sailLoft(a, roof) {
  const { trim, paint, id, variant, halfW, halfD, trade, eave, upper, header } = a;
  const timber = paint.beam,
    z = halfD + 0.182;
  const width = halfW - 0.06,
    dockside = trade === 'fish' || trade === 'spices';
  const hoist = trade === 'rope' || trade === 'timber';
  const owner = id + '/gable-1-1';
  const rise = roof.peak - eave;
  const top = id + '/gable-1-' + (roof.steps - 1);
  for (const s of sides) {
    const win = a.windows.find((w) => w.x * s > 0);
    trim(win.sideHeader, s * (width * 0.5 + 0.295), eave - 0.36, z, width - 0.44, 0.15, 0.205, timber);
    trim(win.id, win.x, upper + 0.697, z, win.width + 0.257, 0.123, 0.202, timber);
    // Infill battens sit on either side of a true, breakable window.
    for (const k of sides) {
      trim(win.id, win.x + k * (0.503 * win.width + 0.025), upper + 1.526, z, 0.128, 1.758, 0.175, timber);
      trim(win.id, win.x + k * 0.486, upper + 0.435, z, 0.094, 0.589, 0.114, timber, 'wood', { roll: -k * 0.763, detail: 2 });
    }
    if (win.glazed) {
      trim(win.pane, win.x, upper + 1.589, halfD - 0.041, 0.149, 1.753, 0.161, timber);
      trim(win.pane, win.x, upper + 1.837, halfD - 0.044, win.width, 0.122, 0.149, timber);
    }
    const spread = s * (halfW - 1.104),
      h = 1.407 * roof.slope;
    trim(owner, spread, eave + h * 0.5, z - 0.08, 0.112, h, 0.089, timber, 'wood', secondary);
    if (variant === 0 || variant === 2 || variant === 4) {
      trim(owner, s * 1.776, eave + 0.631, z - 0.08, 0.122, 1.337, 0.151, timber);
      trim(owner, s * 1.777, eave + 0.681, z - 0.077, 0.137, 1.974, 0.149, timber, 'wood', { roll: -s * 0.791, detail: 2 });
    }
    const pier = a.headers.find((h) => Math.sign(h.x) === s);
    if (!dockside) {
      trim(pier.id, s * (halfW - 0.236), upper - 0.397, halfD + 0.112, 0.179, 0.193, 0.873, oak, 'wood', { pitch: -0.987 });
    }
  }
  trim(header, 0, eave - 0.346, z, 2.31, 0.155, 0.208, timber);
  trim(owner, 0, eave + 0.106, z, 2 * halfW + 0.077, 0.164, 0.149, timber);
  // The spice merchant's canopy forms a broad secondary pitch over
  // the first-floor shutters, pitched outwards along the street.
  if (trade === 'spices') {
    for (const s of sides) {
      const parent = a.headers.find((h) => Math.sign(h.x) === s).id;
      const x = s * (halfW * 0.5 + 0.058);
      trim(parent, x, eave - 0.317, halfD + 0.438, halfW + 0.116, 0.167, 1.195, paint.roof, 'tile', { pitch: 0.416 });
      trim(parent, x, eave - 0.574, halfD + 0.974, halfW + 0.116, 0.154, 0.163, timber);
      for (const j of [1.042, halfW - 0.299]) {
        trim(parent, j * s, eave - 0.807, halfD + 0.381, 0.152, 0.157, 1.15, oak, 'wood', { pitch: -0.516, detail: 2 });
      }
    }
  }
  if (hoist) {
    // A rope store suspends a coil, the shipwright's hoist a slatted crate.
    const py = roof.peak - 0.564,
      tip = halfD + 1.571;
    const hook = id + '/gable-1-' + Math.floor(roof.steps * (1 - 0.564 / rise));
    trim(hook, 0, py, halfD + 0.788, 0.173, 0.163, 1.914, oak);
    trim(hook, 0, py - 0.286, halfD + 0.498, 0.138, 0.131, 1.343, timber, 'wood', { pitch: -0.623 });
    trim(hook, 0, py - 0.141, tip, 0.319, 0.14, 0.319, brass, 'metal', { geometry: drum, roll: Math.PI / 2 });
    trim(hook, 0, py - 1.321, tip, 0.044, 2.459, 0.044, '#aa7b47', 'wood');
    if (trade === 'rope') {
      for (let j = 0; j < 3; j++)
        trim(hook, 0, py - 2.433, tip + 0.08 * j, 0.826, 0.834, 0.106, '#d3a566', 'weave', {
          geometry: hoop,
          detail: j === 1 ? 2 : 1,
        });
      trim(hook, 0, py - 2.079, tip + 0.071, 0.137, 0.224, 0.32, '#b18545', 'wood');
    } else {
      trim(hook, 0, py - 2.666, tip, 0.904, 0.649, 0.768, '#ac7340', 'plank');
      for (const s of sides) trim(hook, s * 0.323, py - 2.671, tip, 0.076, 0.675, 0.799, timber);
    }
  } else if (trade === 'fish' || variant === 0) {
    standard(a, top, roof.peak + 0.04, halfD - 0.114, trade === 'fish' ? '#386b83' : '#99343a', 1.22);
  } else {
    trim(
      id + '/gable-1-' + Math.floor(roof.steps * (1 - 0.746 / rise)),
      0,
      roof.peak - 0.746,
      z,
      0.441,
      0.441,
      0.129,
      brass,
      'metal',
      { roll: 0.785 }
    );
  }
  // Individual sail-loft shades are tied to the brace above the stock.
  if (dockside) {
    const side = -a.stairSide;
    const parent = id + '/ground-front-' + (side === 1 ? 'e' : 'w') + '-header';
    const x = (side * (halfW + 1.2)) / 2;
    const hue = trade === 'fish' ? '#43788e' : '#d69e3b';
    for (let i = -2; i <= 2; i++) {
      const tint = i % 2 ? '#f4dfa3' : hue;
      trim(parent, x + i * 0.48, 2.79, halfD + 0.568, 0.482, 0.082, 1.426, tint, 'awning', { pitch: 0.381 });
      trim(parent, x + i * 0.48, 2.423, halfD + 1.186, 0.48, 0.257, 0.071, tint, 'awning');
    }
    for (const s of sides)
      trim(parent, x + s * 1.03, 2.389, halfD + 0.562, 0.078, 0.086, 1.302, timber, 'wood', { pitch: -0.218, detail: 2 });
  }
}

// Long façades are seen in pairs on the approaches. Drain spouts, darker
// stone bases and planting break up the lane between neighbouring shops.
function sideWalls(a) {
  const { trim, id, halfW, halfD, stairSide, variant, style, paint, upper, d } = a;
  const port = style === 'port';
  if (port) {
    // Two shuttered freight leaves mark the solid stair wall at the quay.
    // Opposite windows stay clear on both floors.
    const parent = id + '/side-1-' + stairSide + '-sill';
    const x = stairSide * (halfW + 0.066),
      y = upper + 1.618;
    const tone = variant % 2 ? '#895c3c' : '#754334';
    trim(parent, x, y, 0, 0.158, 1.981, 1.684, paint.beam, 'wood');
    for (const k of sides) {
      const z = k * 0.372;
      trim(parent, x + stairSide * 0.093, y, z, 0.072, 1.787, 0.715, tone, 'panel');
      trim(parent, x + stairSide * 0.141, y, z, 0.063, 1.838, 0.079, oak, 'wood', { pitch: -k * 0.342, detail: 2 });
      for (const t of sides) trim(parent, x + stairSide * 0.157, y + t * 0.686, z, 0.084, 0.101, 0.726, iron, 'metal', fine);
    }
    trim(parent, x + stairSide * 0.065, y + 1.061, 0, 0.651, 0.116, 1.991, paint.roof, 'tile', { roll: -stairSide * 0.321 });
    trim(parent, x, y - 1.049, 0, 0.489, 0.161, 1.846, paint.beam, 'wood', secondary);
  }
  for (const s of sides) {
    const x = s * (halfW + 0.113),
      end = stairSide * s;
    const rung = (d - 0.52 + 1.86) / 4;
    const pz = -end * (halfD - 0.574);
    for (let floor = 0; floor < 2; floor++) {
      const edge = id + '/side-' + floor + '-' + s + '-' + -end;
      const y = floor * upper;
      const length = floor ? 3.006 : 3.517;
      trim(
        edge,
        x,
        y + length * 0.5,
        pz,
        0.142,
        length,
        0.141,
        port ? paint.beam : '#674737',
        port ? 'wood' : 'copper',
        secondary
      );
      trim(edge, x, y + length - 0.119, pz, 0.189, 0.138, 0.211, iron, 'metal', fine);
      if (port) {
        const direction = s * Math.PI * 0.5;
        if (!floor) {
          const w = (d - 0.52 - 1.86) / 2;
          for (const k of sides)
            trim(
              id + '/side-0-' + s + '-' + k,
              s * (halfW + 0.068),
              0.144,
              k * rung,
              0.23,
              0.376,
              w,
              paint.lower,
              'stone',
              secondary
            );
        } else {
          for (const k of sides) {
            const panel = id + '/side-1-' + s + '-' + k;
            trim(panel, x, y + 0.81, k * rung, 0.134, 0.133, 2.49, paint.beam, 'wood', secondary);
            trim(panel, x, y + 2.59, k * rung, 0.134, 0.133, 2.49, paint.beam, 'wood', secondary);
          }
          if (s === stairSide) trailIvy(trim, edge, x, y + 0.971, -end * rung, 1.054, 1.604, direction, '#798f38');
        }
      }
    }
    if (!port) {
      const owner = id + '/side-1-' + s + '-' + end;
      const hue = flora[(variant + (s > 0 ? 1 : 3)) % 6];
      trim(owner, s * (halfW + 0.274), upper + 1.156, end * rung, 1.115, 0.624, 0.49, hue, 'bouquet', {
        geometry: bouquet,
        yaw: s * Math.PI * 0.5,
        detail: 2,
      });
    }
  }
}
