// District silhouettes: stair-step gables, slate spires, sail-loft framing,
// planted log roofs and red wood farmhouses. All trim belongs to a real support.
import { isLanternShop } from './architecture-lane-craft.js';
import { onCanal, onLanding, canalCorner, canalOriel, cargoHoist, coping, landingSilk } from './architecture-canal.js';
import { landingCarpet, marketCarpet } from './rooms-rugs.js';
import { hangingLight } from './rooms-lights.js';
import { bedstead } from './rooms-bedding.js';
import { drum, orb, wedge, cap, hoop } from './buildings-kit.js';
import { guildSign, shopInterior, streetStock } from './architecture-shops.js';
import { trailIvy, bouquet } from './architecture-ivy.js';

const stone = '#b1a391',
  dark = '#604033',
  honey = '#a26b3e',
  gold = '#d69843';
const walls = ['#e6ba62', '#c9654f', '#96a266', '#cb8857', '#538f89', '#df7356'];
const roof = ['#47576a', '#475665', '#57616a', '#596476', '#3f525d', '#4b5667'];
const cloth = ['#e39a2f', '#51736c', '#9d4545', '#b8483e', '#3c6e8e', '#b97432'];
const chalk = '#f9dfa1',
  oak = '#845035';

export function palette(style, variant) {
  const n = variant % 6;
  const common = {
    stone,
    beam: dark,
    floor: honey,
    trim: '#dbbd91',
    pane: n % 2 ? '#d98937' : '#50728e',
    lower: stone,
    lowerMat: 'stone',
    upper: '#dbb176',
    upperMat: 'plaster',
    roof: roof[n],
    roofMat: 'slate',
    awning: cloth[n],
  };
  switch (style) {
    case 'academy':
      return {
        ...common,
        lower: '#d2b681',
        upper: '#d9bc87',
        upperMat: 'stone',
        trim: '#f1daab',
        pane: '#7c7ce8',
        roof: '#334773',
        beam: '#84715f',
        floor: '#b18a5b',
      };
    case 'port':
      return {
        ...common,
        lower: ['#bea58c', '#b3a592', '#c2ad90', '#baa28c', '#b3a397', '#c3ab8f'][n],
        upper: ['#af5f42', '#edcd95', '#d18d57', '#a55540', '#b4573c', '#ac7955'][n],
        cladding: ['brick', 'plaster', 'brick', 'brick', 'brick', 'panel'][n],
        pane: ['#e7aa4e', '#719591', '#d48a44', '#688498', '#fbcc65', '#dc8b49'][n],
        upperMat: n % 3 === 0 ? 'brick' : 'plaster',
        trim: '#cfb790',
        roof: ['#b44f34', '#964838', '#ba603b', '#9b4230', '#aa4633', '#8f443b'][n],
        roofMat: 'tile',
        beam: '#543a35',
      };
    case 'cabin':
      return {
        ...common,
        lower: n % 2 ? '#76503a' : '#684535',
        upper: '#855e43',
        lowerMat: 'log',
        upperMat: 'plank',
        pane: '#efa041',
        roof: '#8baa3e',
        roofMat: 'grass',
        trim: '#d29c65',
        floor: '#a06d44',
      };
    case 'farm':
      return {
        ...common,
        lower: n % 2 ? '#bc5745' : '#dfbf76',
        lowerMat: 'panel',
        upper: '#ba7d45',
        upperMat: 'panel',
        pane: '#d6883a',
        trim: '#edcc8d',
        roof: '#806142',
        roofMat: 'thatch',
      };
    default:
      return { ...common, lower: walls[n], upper: walls[n], lowerMat: 'plaster', trim: n % 2 ? '#efcc9d' : '#dfbe93' };
  }
}

// Five or seven individual arch stones frame an opening. The arch is trim,
// inside a true rectangular clearance of 2.4m wide by 2.62m high.
function arch({ trim, header, jambs, halfDoor, halfD, bottom, paint, face, style, floor }) {
  const front = face * (halfD + 0.022),
    stoneStyle = style === 'merchant' || style === 'academy' || style === 'port';
  const color = stoneStyle ? paint.trim : paint.floor;
  const rise = stoneStyle ? 0.49 : 0;
  const h = 2.62 - rise,
    r = halfDoor + 0.085;
  for (const k of [-1, 1]) trim(jambs[k], k * r, bottom + h / 2, front, 0.18, h, 0.23, color, stoneStyle ? 'stone' : 'wood');
  if (stoneStyle) {
    const n = 7;
    for (const k of [-1, 1])
      trim(
        header,
        k * (halfDoor - 0.012),
        bottom + 2.44,
        face * (halfD - 0.13),
        1.11,
        0.36,
        0.248,
        floor ? paint.upper : paint.lower,
        floor ? paint.upperMat : paint.lowerMat,
        { geometry: wedge, roll: Math.PI }
      );
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * i) / n,
        b = (Math.PI * (i + 1)) / n;
      const x1 = Math.cos(a) * r,
        x2 = Math.cos(b) * r;
      const y1 = Math.sin(a) * rise,
        y2 = Math.sin(b) * rise;
      trim(
        header,
        (x1 + x2) / 2,
        bottom + h + (y1 + y2) / 2,
        front,
        Math.hypot(x2 - x1, y2 - y1) + 0.03,
        i === 3 ? 0.29 : 0.19,
        0.23,
        i === 3 ? '#f5d59e' : color,
        'stone',
        { roll: Math.atan2(y2 - y1, x2 - x1) }
      );
    }
  } else trim(header, 0, bottom + h + 0.1, front, 2 * r + 0.4, 0.22, 0.26, color);
}

function canopy(a) {
  if (onLanding(a.id)) return landingSilk(a);
  const { halfD, paint, trim, stairSide, trade } = a;
  const offset = trade === 'bread' || trade === 'fruit' || trade === 'cloth' || trade === 'spices';
  const x = offset ? -stairSide * 1.94 : 0;
  const header = offset ? a.headers.find((h) => Math.sign(h.x) === -stairSide).id : a.header;
  const count = offset ? 7 : 9,
    stripe = offset ? 0.446 : 0.458,
    depth = halfD + 0.61;
  for (let i = 0; i < count; i++) {
    const tint = i % 2 ? chalk : paint.awning;
    const px = x + (i - (count - 1) * 0.5) * stripe;
    // Scalloped valance attached to the same header as the striped canvas.
    trim(header, px, 2.92, depth, stripe + 0.002, 0.077, 1.51, tint, 'awning', { pitch: 0.36 });
    trim(header, px, 2.556, depth + 0.697, stripe, 0.205, 0.084, tint, 'awning');
    if (offset)
      trim(header, px, 2.469, depth + 0.697, stripe, 0.082, 0.24, tint, 'awning', { geometry: drum, pitch: Math.PI / 2 });
  }
  // Anchor each arm on masonry instead of crossing a doorway.
  for (const k of [-1, 1]) {
    const px = offset ? -stairSide * (k < 0 ? a.halfDoor + 0.169 : a.halfW - 0.604) : k * (a.halfDoor + 0.169);
    trim(header, px, 2.447, halfD + 0.58, 0.093, 0.1, 1.42, dark, 'wood', { pitch: -0.297 });
  }
}

function chandelier(trim, parent, x, y, z, hang = 0.41) {
  trim(parent, x, y + hang / 2, z, 0.052, hang, 0.052, dark, 'metal');
  trim(parent, x, y, z, 0.297, 0.34, 0.297, '#ffad44', 'lantern', { light: true });
  for (const k of [-1, 1]) trim(parent, x, y + k * 0.19, z, 0.33, 0.062, 0.33, '#4e3933', 'metal');
}

// The upper shop bay has a deep wood sill you can stand on. The space
// between the transom and sill is open for firing back into the street.
function oriel(a, window) {
  if (onCanal(a.id)) return canalOriel(a, window);
  const { trim, paint, bottom, sill, halfD } = a;
  const header = window.sideHeader;
  const { id, width: w, x } = window;
  const z = halfD + 0.62,
    y = bottom + sill;
  trim(id, x, bottom + 0.023, z - 0.37, w + 0.18, 0.15, 0.94, paint.beam);
  trim(id, x, y, z - 0.34, w + 0.21, 0.11, 0.92, paint.beam);
  trim(header, x, bottom + 2.56, z - 0.24, w + 0.37, 0.15, 1.05, paint.roof, 'slate', { pitch: 0.39 });
  trim(header, x, bottom + 2.3, z, w, 0.125, 0.13, paint.beam);
  trim(window.pane, x, bottom + 1.53, z + 0.05, 0.066, 1.6, 0.085, paint.beam);
  for (const k of [-1, 1]) {
    const side = x + (k * (w - 0.095)) / 2;
    trim(id, side, bottom + 1.24, z, 0.105, 2.31, 0.11, paint.beam);
    trim(id, side, bottom - 0.21, z - 0.35, 0.13, 0.13, 0.76, paint.beam, 'wood', { pitch: -0.68 });
    trim(header, side, bottom + 2.29, z - 0.35, 0.09, 0.13, 0.66, paint.beam);
    trim(id, x + k * w * 0.245, bottom + 0.35, z, 0.08, 0.66, 0.07, paint.beam);
  }
}

export function addFront(a) {
  const { trim, paint, w, halfW, halfD, bottom, floor, face, header, open, windows, sill, head, style, variant } = a;
  const z = (n = 0) => face * (halfD + n),
    merchant = style === 'merchant',
    port = style === 'port',
    acad = style === 'academy';
  const cabin = style === 'cabin';
  const front = face === 1;
  const beam = paint.beam,
    braced = port || cabin || style === 'farm';
  const band = (side) => a.headers.find((h) => Math.sign(h.x) === side).id;
  // Break these at the same joins as the masonry underneath.
  for (const h of a.headers) {
    const sign = Math.sign(h.x);
    trim(
      h.id,
      h.x + sign * 0.05,
      bottom + (floor ? 3.23 : 3.47),
      z(0.03),
      h.width + Math.abs(sign) * 0.1,
      0.21,
      0.39,
      braced ? beam : paint.trim,
      braced ? 'wood' : 'stone'
    );
    if (port && floor)
      trim(h.id, h.x + sign * 0.06, bottom + 0.015, z(0.245), h.width + Math.abs(sign) * 0.12, 0.28, 0.53, beam, 'wood');
  }
  if (open && (front || !floor)) arch(a);

  for (const p of windows) {
    const { x, width, id, centre, pier, lintel = header, sideHeader = header } = p;
    const out = front ? 0.015 : 0,
      frame = braced ? paint.floor : paint.trim;
    if (p.bay) oriel(a, p);
    else trim(id, x, bottom + sill - 0.034, z(out), width + 0.22, 0.115, 0.49, frame, braced ? 'wood' : 'stone');
    trim(lintel, x, bottom + head + 0.06, z(0.01), width + 0.19, 0.17, 0.39, frame, braced ? 'wood' : 'stone');
    if (front) {
      if (!p.bay && (merchant || acad)) {
        // The lower course is narrower than the projecting drip edge.
        trim(id, x, bottom + sill - 0.119, z(0.014), width + 0.084, 0.084, 0.317, frame, 'stone', { detail: 2 });
        trim(lintel, x, bottom + head + 0.171, z(0.042), width + 0.315, 0.071, 0.436, frame, 'stone', { detail: 2 });
        for (const k of [-1, 1])
          trim(id, x + k * (width * 0.36), bottom + sill - 0.211, z(0.065), 0.162, 0.205, 0.22, frame, 'stone', {
            pitch: 0.41,
            detail: 2,
          });
      }
      for (const k of [-1, 1])
        trim(id, x + k * (width / 2 + 0.01), bottom + (sill + head) / 2, z(), 0.089, head - sill, 0.32, beam);
      // A shaded upper pane leaves the lower window completely open to shoot
      // through. At the centre, leave the full opening to jump out of.
      if (!centre && !p.glazed) trim(lintel, x, bottom + 2.27, z(-0.05), width, 0.34, 0.07, paint.pane, 'leaded');
      if (floor && !centre && merchant && Math.sign(x) === (variant % 2 ? 1 : -1)) {
        for (const k of [-1, 1]) {
          const px = x + k * (width / 2 + 0.263);
          trim(id, px, bottom + 1.45, z(0.099), 0.365, 1.36, 0.096, cloth[(variant + 1) % 6], 'panel', { yaw: -k * 0.15 });
          for (const dir of [-1, 1])
            trim(id, px, bottom + 1.45 + dir * 0.47, z(0.154), 0.36, 0.062, 0.056, beam, 'metal', { yaw: -k * 0.15, detail: 2 });
        }
        trim(id, x, bottom + sill - 0.18, z(0.29), width, 0.23, 0.31, oak, 'plank');
        for (let i = -2; i <= 2; i++) {
          trim(id, x + i * 0.246, bottom + sill - 0.017, z(0.31), 0.292, 0.207, 0.255, i % 2 ? '#638544' : '#9aac42', 'grass', {
            geometry: drum,
            detail: i % 2 ? 2 : 1,
          });
          if (i % 2)
            trim(
              id,
              x + i * 0.246,
              bottom + sill + 0.073,
              z(0.314),
              0.693,
              0.785,
              0.48,
              variant % 2 ? '#cb69e3' : '#fdc449',
              'bouquet',
              { geometry: bouquet, yaw: i * 0.22 }
            );
        }
      }
    }
    if (!pier) continue;
    const k = Math.sign(x);
    // A small interior post covers the junction of the independently breakable walls.
    trim(pier, k * (halfW - 0.31), bottom + 1.56, z(-0.31), 0.16, 3.16, 0.16, beam);
    if (!front) {
      trim(id, x, bottom + sill - 0.012, z(-0.26), width + 0.14, 0.115, 0.18, beam, 'wood', { detail: 2 });
      trim(lintel, x, bottom + head + 0.024, z(-0.26), width + 0.14, 0.11, 0.18, beam, 'wood', { detail: 2 });
    }
    if (braced || acad) {
      const color = acad ? paint.trim : beam;
      if (!acad) trim(pier, k * (halfW - 0.07), bottom + 1.6, z(0.04), 0.19, 3.19, 0.29, color, 'wood');
      if (acad) {
        const px = k * (halfW - 0.2);
        trim(pier, px, bottom + 1.68, z(0.11), 0.49, 3.54, 0.49, paint.trim, 'stone');
        trim(pier, px, bottom + 0.18, z(0.12), 0.65, 0.42, 0.61, paint.lower, 'stone');
        trim(pier, px, bottom + 3.25, z(0.13), 0.65, 0.24, 0.57, paint.trim, 'stone');
        if (floor) {
          trim(sideHeader, px, bottom + 3.74, z(0.11), 0.44, 0.84, 0.44, paint.trim, 'stone');
          trim(sideHeader, px, bottom + 4.19, z(0.11), 0.6, 0.12, 0.6, paint.trim, 'stone');
          trim(sideHeader, px, bottom + 4.83, z(0.11), 0.62, 1.28, 0.62, paint.roof, 'slate', { geometry: cap });
          trim(sideHeader, px, bottom + 5.51, z(0.11), 0.14, 0.2, 0.14, gold, 'metal', { geometry: orb });
        }
      }
      if (floor && port) {
        trim(pier, x, bottom + 0.19, z(0.06), 1.79, 0.31, 0.16, variant % 2 ? paint.beam : paint.floor, 'panel');
        trim(pier, k * (halfW - 2.36), bottom + 1.54, z(0.075), 0.145, 3.09, 0.18, beam);
        trim(pier, x, bottom + 2.87, z(0.043), 1.6, 0.13, 0.15, beam, 'wood', { roll: 0.44 * k });
      }
      if (cabin)
        for (let i = 0; i < 10; i++)
          trim(pier, k * (halfW - 0.07), 0.18 + i * 0.31, z(0.13), 0.295, 0.28, 0.295, '#c99159', 'wood', {
            geometry: drum,
            pitch: Math.PI / 2,
          });
    } else if (front && onCanal(a.id)) {
      canalCorner(a, pier, k);
    } else {
      for (let i = 0; i < 4; i++)
        trim(pier, k * (halfW - 0.13), bottom + 0.25 + i * 0.76, z(0.034), 0.36, 0.33, 0.22, paint.trim, 'stone');
    }
  }
  if (port && floor) {
    // The sail loft's broad projecting sill sits on four timber corbels.
    for (const k of [-1, 1])
      for (const x of [1.65, halfW - 0.23]) {
        trim(band(k), k * x, bottom - 0.23, z(0.24), 0.19, 0.17, 0.68, paint.floor, 'wood');
        trim(band(k), k * x, bottom - 0.475, z(0.18), 0.14, 0.14, 0.66, beam, 'wood', { pitch: -face * 0.81 });
      }
  }
  if (!front) {
    if (merchant) {
      const k = a.stairSide;
      if (floor) {
        trailIvy(trim, band(k), k * (halfW - 0.448), bottom + 3.244, z(0.214), 0.92, 1.904, Math.PI);
        const sill = windows.find((p) => p.centre);
        if (sill) {
          trim(sill.id, 0, bottom + 0.585, z(0.193), 1.516, 0.225, 0.42, paint.floor, 'plank');
          trailIvy(trim, sill.id, 0, bottom + 0.782, z(0.424), 1.34, 0.94, Math.PI, '#82a246');
        }
      } else {
        const px = k * 1.46;
        trim(band(k), px, bottom + 2.964, z(0.29), 0.092, 0.104, 0.716, beam);
        chandelier(trim, band(k), px, bottom + 2.59, z(0.521));
        // Shallow rain hood over the passage to the back lane.
        if (variant % 2 === 1) {
          trim(header, 0, 2.945, z(0.407), 2.59, 0.125, 1.057, paint.roof, 'slate', { pitch: -0.316 });
          for (const side of [-1, 1])
            trim(a.jambs[side], side * 1.254, 2.617, z(0.218), 0.11, 0.113, 0.866, paint.beam, 'wood', { pitch: 0.74 });
        }
      }
    }
    return;
  }
  if (merchant && !floor && !isLanternShop(a.id) && !['books', 'herbs', 'leather', 'cargo'].includes(a.trade)) canopy(a);
  if (!floor && (merchant || port || !a.tall)) {
    const px = -(halfW - 0.35),
      py = 2.29;
    trim(band(-1), px, py + 0.66, z(0.35), 0.115, 0.13, 0.84, beam);
    chandelier(trim, band(-1), px, py + 0.245, z(0.63));
  }
  if (merchant && !floor) {
    streetStock(a);
    if (isLanternShop(a.id)) return; // One hanging sign with the custom awning.
    // Perpendicular signs can be read while looking along the row of shops.
    const px = halfW - 0.37;
    trim(band(1), px, 3.05, z(0.7), 0.12, 0.13, 1.56, beam, 'wood');
    trim(band(1), px, 2.85, z(0.36), 0.095, 0.09, 0.95, beam, 'wood', { pitch: -0.52 });
    trim(band(1), px, 2.9, z(1.01), 0.07, 0.32, 0.074, gold, 'metal');
    trim(band(1), px, 2.42, z(1.01), 0.83, 0.13, 0.83, paint.awning, guildSign(a.trade), { geometry: drum, roll: Math.PI / 2 });
  }
  if (cabin && !floor) {
    const px = a.stairSide * (halfW - 1.39);
    const stack = a.add('firewood', 'prop', px, 0.21, halfD + 0.68, 1.22, 0.74, 1.16, paint.floor, 'wood', { render: false });
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 4 - row; i++) {
        const length = 1.17 + 0.07 * ((i + row + variant) % 3);
        const x = px + (i - 1.5 + row * 0.5) * 0.31,
          y = 0.01 + row * 0.264;
        trim(stack, x, y, halfD + 0.68, 0.315, length, 0.315, paint.lower, 'wood', { geometry: drum, pitch: Math.PI / 2 });
        trim(stack, x, y, halfD + 0.68 + length / 2, 0.266, 0.02, 0.266, '#d9a56d', 'wood', {
          geometry: drum,
          pitch: Math.PI / 2,
        });
      }
  }
  if (port && !floor) streetStock(a);
  if (style === 'farm' && !floor) {
    // A pair of sliding doors has been rolled back along the outside rail.
    trim(header, 0, 2.92, z(0.14), w - 0.3, 0.11, 0.11, '#474035', 'metal');
    for (const k of [-1, 1]) {
      const x = k * 1.49;
      trim(header, x, 1.39, z(0.18), 0.48, 2.67, 0.13, paint.lower, 'panel');
      for (const y of [0.23, 2.52]) trim(header, x, y, z(0.26), 0.52, 0.12, 0.12, beam);
      trim(header, x, 1.34, z(0.29), 0.07, 0.43, 0.06, '#5a4637', 'metal');
      trim(header, x, 2.76, z(0.22), 0.13, 0.34, 0.1, '#46414a', 'metal');
    }
  }
  if (acad && floor) {
    for (let side of [-1, 1]) {
      const px = side * 1.24;
      trim(header, px, bottom + 2.02, z(0.22), 0.68, 2.55, 0.06, '#7240a9', 'cloth');
      trim(header, px, bottom + 2.06, z(0.27), 0.31, 0.31, 0.06, gold, 'metal', { roll: Math.PI / 4 });
      trim(header, px, bottom + 0.56, z(0.22), 0.68, 0.36, 0.06, '#7240a9', 'cloth', { geometry: wedge, roll: Math.PI });
      trim(header, px, bottom + 3.31, z(0.22), 0.96, 0.07, 0.11, gold, 'metal');
    }
  }
}

// The merchant roof runs from front to back behind its stair-step parapet.
// Each roof half is a real sloping collider. Its supporting gables are divided
// horizontally so blasts can take the crown off without removing the storey.
export function addGables(a) {
  const { style, variant, w, d, halfD, halfW, paint, eave, add, trim } = a;
  const merchant = style === 'merchant',
    acad = style === 'academy',
    port = style === 'port',
    cabin = style === 'cabin';
  const slope = merchant ? 0.93 + (variant % 3) * 0.123 : acad ? 1.11 : cabin ? 0.7 : port ? 0.73 : 0.53;
  const rise = halfW * slope,
    peak = eave + rise,
    angle = Math.atan(slope);
  const overhang = merchant ? 0.17 : cabin ? 0.52 : acad ? 0.21 : 0.38;
  const roofDepth = d + (merchant ? -0.32 : cabin ? 0.96 : 0.65);
  const thickness = cabin ? 0.42 : merchant ? 0.23 : 0.34;
  const run = halfW + overhang;
  const slength = run * Math.hypot(1, slope);
  for (const side of [-1, 1]) {
    const x = (side * run) / 2,
      y = peak - (run * slope) / 2;
    for (const k of [-1, 1]) {
      const z = (k * roofDepth) / 4;
      const roofID = add(
        (k > 0 ? 'roof-' : 'roof-back-') + side,
        'roof',
        x,
        y,
        z,
        slength + 0.05,
        thickness,
        roofDepth / 2,
        paint.roof,
        paint.roofMat,
        { roll: -side * angle, parent: a.atticAt(side, k) }
      );
      trim(roofID, side * run, eave - overhang * slope - 0.12, z, 0.16, 0.23, roofDepth / 2 + 0.04, paint.beam);
      if (side === 1) trim(roofID, 0, peak + 0.067, z, 0.26, 0.18, roofDepth / 2 + 0.06, paint.roof, paint.roofMat);
      if (merchant && k > 0) continue;
      trim(
        roofID,
        x,
        y - 0.06,
        k * (roofDepth / 2 + 0.038),
        slength + (cabin ? 0.89 : 0.13),
        0.24,
        0.13,
        cabin ? paint.trim : acad ? paint.trim : paint.beam,
        acad ? 'stone' : 'wood',
        { roll: -side * angle }
      );
    }
  }
  const steps = merchant ? 5 : Math.ceil(rise / (thickness * Math.hypot(1, slope) * 0.94));
  for (const k of [-1, 1]) {
    // Hide each horizontal seam within the roof thickness. The Bellbridge
    // parapet deliberately climbs in visible treads above the roof itself.
    const dz = k * (halfD - 0.125);
    let below;
    for (let i = 0; i < steps; i++) {
      const width = w * (1 - (i + (merchant ? 0 : 0.5)) / steps);
      const stair = rise / steps;
      const tag = 'gable-' + k + '-' + i;
      // The wide gable needs both corners. The first corner is a direct
      // dependency, the opposite one is the only remaining bearing.
      const footing = below ? { parent: below } : { parent: a.atticAt(-1, k), supports: [a.atticAt(1, k)] };
      const block = add(tag, 'roof', 0, eave + (i + 0.5) * stair, dz, width, stair, 0.25, paint.upper, paint.upperMat, footing);
      below = block;
      if (k === 1 && onCanal(a.id)) {
        coping(a, block, i, steps, width, eave + (i + 1) * stair, dz);
      } else if (merchant && k === 1) {
        const edge = width / 2,
          ws = halfW / steps;
        for (const side of [-1, 1]) {
          trim(block, side * (edge - ws / 2), eave + (i + 1) * stair, dz, ws + 0.1, 0.13, 0.46, paint.trim, 'stone');
          if (i === steps - 1 && side === 1)
            trim(block, 0, eave + (i + 1) * stair + 0.13, dz, width * 0.9, 0.17, 0.35, paint.upper, 'plaster');
        }
      }
      if (i !== 1) continue;
      if (acad && k === 1) {
        // Radial trefoil light below the twin pinnacles. Its raised stone
        // ring and tracery are attached to the gable, clear of the roof.
        const y = eave + rise * 0.389,
          z = dz + 0.26;
        trim(block, 0, y, z - 0.13, 2.21, 0.18, 2.21, '#6a70d5', 'stained', { geometry: drum, pitch: Math.PI / 2 });
        trim(block, 0, y, z, 2.37, 2.37, 0.19, paint.trim, 'stone', { geometry: hoop });
        for (let i = 0; i < 6; i++) {
          const t = (i * Math.PI) / 3;
          trim(block, 0.583 * Math.sin(t), y + 0.583 * Math.cos(t), z, 0.68, 0.97, 0.145, paint.trim, 'stone', {
            geometry: hoop,
            roll: -t,
          });
        }
        trim(block, 0, y, z + 0.015, 0.53, 0.5, 0.135, gold, 'metal', { geometry: hoop });
        trim(block, 0, y, z - 0.046, 0.43, 0.1, 0.43, '#c180fa', 'glow', { geometry: drum, pitch: Math.PI / 2 });
        continue;
      }
      // Recessed loft light, standing above the playable floor.
      const y = eave + rise * 0.335;
      const z = dz + k * 0.17;
      const lightWidth = merchant ? 0.78 : 0.73;
      if (merchant && k > 0) {
        for (const side of [-1, 1]) {
          const wx = side * 1.31,
            wy = eave + rise * 0.275;
          trim(block, wx, wy, z, 0.82, rise * 0.29, 0.125, paint.beam);
          trim(block, wx, wy, z + 0.07, 0.65, rise * 0.25, 0.062, paint.pane, 'leaded');
          for (const v of [-1, 1]) trim(block, wx, wy + v * rise * 0.15, z + 0.06, 0.96, 0.115, 0.26, paint.trim, 'stone');
        }
        trim(block, 0, eave + rise * 0.531, z + 0.04, 1.16, 0.14, 0.28, paint.trim, 'stone');
      }
      trim(block, 0, y, z, lightWidth + 0.2, rise * 0.37 + 0.14, 0.135, paint.beam);
      trim(block, 0, y, z + k * 0.08, lightWidth, rise * 0.37, 0.048, paint.pane, 'leaded');
      trim(block, 0, y - rise * 0.185 - 0.07, z + k * 0.1, lightWidth + 0.35, 0.13, 0.28, paint.trim, 'stone');
      if (style === 'farm' && k === 1) {
        for (const side of [-1, 1]) {
          trim(block, side * 0.74, y, z + 0.04, 0.49, 0.88, 0.12, paint.floor, 'panel');
          trim(block, side * 0.74, y, z + 0.12, 0.1, 0.91, 0.08, paint.beam, 'wood', { roll: -side * 0.52 });
          trim(block, side * 1.82, eave + rise * 0.25, z, 0.13, rise * 0.6, 0.17, paint.beam, 'wood', { roll: side * 0.74 });
        }
      }
      if (port || cabin) {
        for (const side of [-1, 1]) {
          const height = (halfW - 0.81) * slope - 0.08;
          const dx = halfW * 0.66 - 0.81;
          trim(block, side * 0.79, eave + height / 2, z, 0.15, height, 0.18, paint.beam);
          trim(block, side * (0.81 + dx / 2), eave + height / 2, z, 0.15, Math.hypot(height, dx), 0.18, paint.beam, 'wood', {
            roll: side * Math.atan2(dx, height),
          });
        }
      }
      if (acad) {
        for (const side of [-1, 1])
          trim(block, side * 0.29, y + 0.94, z + 0.04, 0.92, 0.18, 0.18, paint.trim, 'stone', { roll: -side * 0.95 });
      }
      if (k === 1 && merchant && variant % 3 === 2) {
        // Projecting hoist for the loft's goods. Anchor it to the actual
        // masonry course behind the spar, including the hanging load.
        const hoist = a.id + '/gable-1-' + Math.floor((rise - 0.74) / stair);
        if (onCanal(a.id)) {
          cargoHoist(a, hoist, peak, dz);
          continue;
        }
        trim(hoist, 0, peak - 0.74, dz + 1.22, 0.19, 0.19, 2.69, oak);
        trim(hoist, 0, peak - 0.69, dz + 2.32, 0.31, 0.115, 0.31, paint.beam, 'metal', { geometry: drum, roll: Math.PI / 2 });
        for (const s of [-1, 1])
          trim(hoist, s * 0.23, peak - 2.73, dz + 2.32, 0.049, 0.71, 0.049, '#91643a', 'wood', { roll: s * 0.65 });
        trim(hoist, 0, peak - 1.29, dz + 0.86, 0.14, 0.15, 2.03, oak, 'wood', { pitch: -0.54 });
        trim(hoist, 0, peak - 1.91, dz + 2.32, 0.057, 2.42, 0.057, '#91643a');
        trim(hoist, 0, peak - 3.14, dz + 2.32, 0.82, 0.62, 0.7, '#af7743', 'plank');
      }
    }
  }
  if (!acad && variant % 3 !== 2) {
    const chimneyX = variant % 2 === 0 ? -1.38 : 1.68;
    const chimneyZ = -halfD * (variant % 2 ? 0.64 : 0.43);
    const chim = add(
      'chimney',
      'roof',
      chimneyX,
      peak - 0.26,
      chimneyZ,
      0.72,
      2.32,
      0.76,
      cabin ? '#978770' : merchant ? '#9d5646' : '#a9614b',
      cabin ? 'stone' : 'brick',
      { parent: a.atticAt(Math.sign(chimneyX), -1) }
    );
    trim(chim, chimneyX, peak + 0.83, chimneyZ, 0.87, 0.16, 0.92, paint.stone, 'stone');
  }
  return { slope, peak, run, slength, angle, roofDepth, thickness, steps };
}

export function addInterior(a) {
  const { add, trim, paint, tall, halfW, halfD, stairSide, style, variant, upper, base } = a;
  shopInterior(a);
  marketCarpet(a);
  hangingLight(a, tall ? a.rafters[1] : a.ceiling[1], 0, 2.73, 1.56, 0.64);
  const side = tall ? -stairSide : stairSide;
  const bedX = side * (halfW - 1.06),
    bedZ = -halfD + 1.64;
  const y = tall ? upper : 0;
  if (tall && variant % 2 === 1 && style !== 'academy') {
    add('chest', 'prop', bedX, upper + 0.38, bedZ, 1.08, 0.76, 1.77, paint.floor, 'plank');
  } else {
    const bed = add('bed', 'prop', bedX, y + 0.24, bedZ, 1.18, 0.48, 2.16, paint.floor, 'plank');
    bedstead(a, bed, bedX, y, bedZ);
  }
  if (!tall) return;
  hangingLight(a, a.ceiling[0], -0.66, upper + 2.54, 0.12, 0.61, true);
  const deskX = side * (halfW - 1.12),
    deskZ = halfD - 1.72;
  const desk = add('desk', 'prop', deskX, upper + 0.43, deskZ, 1.15, 0.86, 1.48, paint.beam, 'panel');
  trim(desk, deskX, upper + 0.89, deskZ, 1.24, 0.14, 1.55, paint.floor, 'plank');
  for (let i = 0; i < 3; i++) {
    trim(
      desk,
      deskX - side * 0.12,
      upper + 1.02 + i * 0.106,
      deskZ - 0.28,
      0.51,
      0.11,
      0.37,
      [paint.awning, chalk, style === 'academy' ? '#823a9e' : '#3c897b'][i],
      'bindingBack',
      { yaw: i * .147 - .11 + variant * .029 }
    );
  }
  trim(desk, deskX, upper + 0.98, deskZ + 0.29, 0.54, 0.028, 0.37, chalk, 'vellum', { yaw: -0.16 });
  landingCarpet(a);
}
