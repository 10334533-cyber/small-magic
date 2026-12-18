// Each address has a trade. Stock stays attached to its display, so destroying
// one physical shelf is enough to scatter an entire shop without hundreds of
// independent little bodies in the simulation.
import { hasMarketDisplay, loaf, stallFrame } from './architecture-lane-craft.js';
import { drum, orb, wedge, hoop, cap } from './buildings-kit.js';
import { bouquet, pot } from './architecture-ivy.js';
import { coilHeight, finishDisplay, shelfVessels } from './rooms-workshop.js';

const brass = '#cb9141',
  ink = '#493c3a',
  chalk = '#ffe0a2',
  wax = '#f9ca69',
  tea = '#8f4938',
  pine = '#895539';
const cloth = ['#bd4744', '#527d8f', '#eca43f', '#64804e', '#7d464f', '#ded183'];
const bands = ['#b46242', '#3d826d', '#a74b4d', '#4d5b96', '#bb9a59', '#896181'];
const fruit = ['#c6422e', '#e6a632', '#a4be3f', '#695599'];
const round = { geometry: drum },
  flat = { geometry: orb },
  tube = { geometry: drum, pitch: Math.PI / 2 };
const candles = ['#fbd387', '#f5ae49', '#c67146'];
const trades = {
  baker: 'bread',
  candle: 'wax',
  tallow: 'wax',
  dyer: 'dye',
  tailor: 'cloth',
  weaver: 'cloth',
  books: 'books',
  canary: 'herbs',
  grocer: 'fruit',
  inn: 'ale',
  leather: 'leather',
  eastgate: 'cargo',
  spicer: 'spices',
  spice: 'spices',
  shipwright: 'timber',
  ferryman: 'rope',
  importer: 'cargo',
  fishmonger: 'fish',
  ropewalk: 'rope',
};
export function tradeFor(id, style, variant) {
  if (style === 'academy') return 'books';
  if (style === 'cabin' || style === 'farm') return 'home';
  return (
    trades[id.slice(id.lastIndexOf('/') + 1)] ??
    (style === 'port' ? 'cargo' : ['bread', 'books', 'cloth', 'wax', 'herbs', 'fruit'][variant % 6])
  );
}
export function guildSign(trade) {
  const signs = {
    bread: 'loaf',
    wax: 'candle',
    cloth: 'spool',
    dye: 'spool',
    leather: 'spool',
    books: 'book',
    spices: 'bottle',
    herbs: 'bottle',
    ale: 'mug',
    fish: 'fish',
    fruit: 'apple',
    rope: 'anchor',
    timber: 'anchor',
    cargo: 'emblem',
  };
  return signs[trade] ?? 'emblem';
}

function candle({ trim }, parent, x, y, z, h, lit = false) {
  trim(parent, x, y + h / 2, z, 0.105, h, 0.105, wax, 'cloth', round);
  if (lit) trim(parent, x, y + h + 0.069, z, 0.079, 0.157, 0.079, '#ffb640', 'glow', flat);
}

function barrel({ trim, paint }, parent, x, y, z, r = 0.34, h = 0.73) {
  trim(parent, x, y + h / 2, z, 2 * r, h, 2 * r, paint.floor, 'panel', round);
  for (const k of [0.17, 0.8]) trim(parent, x, y + h * k, z, 2 * r + 0.032, 0.055, 2 * r + 0.032, ink, 'metal', round);
}

function pileOfBooks({ trim, variant }, parent, x, y, z, n = 3) {
  for (let i = 0; i < n; i++) {
    const yaw = i * 0.25 - 0.16;
    trim(parent, x, y + 0.051 + i * 0.1, z, 0.41, 0.1, 0.31, bands[(variant + i) % 6], i % 2 ? 'bindingBack' : 'binding', { yaw });
  }
}

// A row of stock, measured from a horizontal wooden surface. The same
// arrangement can face a street or the middle of a room.
function wares(a, parent, x, y, z, street) {
  const { trade, trim, variant, stairSide, paint } = a;
  const s = street ? 1 : stairSide;
  const item = (u, v, h, w, t, d, color, mat, extra) =>
    street
      ? trim(parent, x + u, y + h, z + v, w, t, d, color, mat, extra)
      : trim(parent, x + s * v, y + h, z + u, d, t, w, color, mat, extra);
  if (trade === 'bread') {
    for (let i = 0; i < 5; i++) {
      const u = i < 3 ? (i - 1) * 0.42 : (i - 3) * 0.403 - 0.426;
      item(
        u,
        i < 3 ? 0.144 : -0.136,
        0.107,
        0.39,
        0.22,
        0.265,
        i % 2 ? '#c97538' : '#eca446',
        'baked',
        { geometry: loaf, pitch: 0.11, yaw: (i % 3 - 1) * 0.17, detail: i > 2 ? 2 : 1 }
      );
    }
    for (let i = 0; i < 3; i++)
      item(0.28 + i * 0.145, -0.22, 0.31 + i * 0.023, 0.58 + 0.088 * i, 0.118, 0.112, '#d98837', 'baked', {
        geometry: loaf,
        roll: Math.PI / 2 - (i - 1) * 0.152,
        pitch: -0.143,
        detail: !street && i === 1 ? 2 : 1,
      });
  } else if (trade === 'wax') {
    for (let i = 0; i < 7; i++) {
      const u = (i - 3) * 0.176,
        v = i % 2 ? 0.1 : -0.09,
        h = 0.24 + 0.09 * ((3 * i + variant) % 5);
      item(u, v, h / 2, 0.154, h, 0.154, candles[i % 3], 'cloth', round);
      if (i % 3 === 0) item(u, v, h + 0.068, 0.093, 0.151, 0.093, '#ffb341', 'glow', { geometry: orb, light: i === 3 });
    }
  } else if (trade === 'cloth' || trade === 'leather' || trade === 'dye') {
    for (let i = 0; i < 5; i++) {
      const tuck = i > 2;
      // The Weaver keeps a small posy at the near end of the street counter.
      const weaver = street && a.id === 'bellbridge/weaver';
      const u = (tuck ? i - 3.5 : i - 1) * (weaver ? 0.334 : 0.39) - (weaver ? 0.123 : 0);
      const color = trade === 'leather' ? [tea, pine, '#6d4335', '#ac6643', ink][i] : cloth[(variant + i) % 6];
      if (street) {
        item(u, 0, tuck ? 0.434 : 0.142, 0.326, 0.58, 0.326, color, 'bolt', tube);
        item(u, 0.303, tuck ? 0.434 : 0.142, 0.102, 0.042, 0.102, chalk, 'bolt', { ...tube, detail: 2 });
      } else {
        // The ends of the rolls face the aisle. The upper pair rests in
        // the gaps between the three lower bolts, beneath the shop window.
        item(u * .815, (i % 3 - 1) * .019, tuck ? .374 : .143, .302, .529, .302, color, 'bolt', {
          geometry: drum, roll: Math.PI / 2,
        });
      }
    }
  } else if (trade === 'books') {
    for (let k = -1; k <= 1; k++) pileOfBooks(a, parent, x + (street ? k * 0.48 : 0), y, z + (street ? 0 : k * 0.48), 3 + k);
  } else if (trade === 'spices' || trade === 'herbs') {
    for (let i = 0; i < 4; i++) {
      const h = 0.26 + ((i + variant) % 3) * 0.09;
      item((i - 1.5) * 0.32, 0, h * 0.5, 0.309, h, 0.309, i % 2 ? tea : '#c37546', 'clay', { geometry: pot });
      if (trade === 'spices')
        item((i - 1.5) * 0.32, 0, h + 0.043, 0.287, 0.14, 0.287, fruit[(i + 1) % 4], 'grass', { geometry: cap });
      else if (street && a.id !== 'bellbridge/canary')
        item((i - 1.5) * .32, 0, h + .12, .38, .33, .38, i % 2 ? '#638648' : '#81aa42', 'grass', flat);
      else {
        // The florist's folded petals have a front face. Point each spray
        // toward the customer and let a shorter one fall over the back.
        const u = (i - 1.5) * .32, yaw = (street ? 0 : s * Math.PI / 2) + u * .68;
        const petals = street ? [0xffb646, 0xff8382, 0xffedb5, 0xa885e4][i] : [0xbc8ade, 0xffce52, 0xff8171, 0xffefd1][i];
        item(u, .023, h + .104, .426, street ? .475 : .558, .43, petals, 'bouquet', { geometry: bouquet, yaw });
        item(u, -.05, h + .068, .329, .361, .348, petals, 'bouquet', { geometry: bouquet, yaw: yaw + 2.84 });
      }
    }
  } else if (trade === 'fish') {
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * 0.309;
      item(u, 0.044, 0.062, 0.19, 0.135, 0.43, i % 2 ? '#5f93a4' : '#80a7b8', 'metal', flat);
      item(u, -0.21, 0.052, 0.18, 0.16, 0.079, '#638197', 'metal', { geometry: wedge, pitch: 1.57, yaw: street ? 0 : 1.57 });
    }
  } else if (trade === 'rope' || trade === 'timber') {
    for (let i = 0; i < 3; i++) {
      if (trade === 'rope') {
        // The aisle display swaps width and depth before tipping a ring flat.
        const w = street ? .397 : .1, d = street ? .1 : .397;
        for (let j = 0; j <= i; j++) {
          // The cloth over the street crate stands 7 mm above the boards.
          const h = (j + .5) * coilHeight + (street ? .0065 : 0);
          item((i - 1) * .42, 0, h, w, .397, d, '#bf8448', street ? 'wood' : 'weave', { geometry: hoop, pitch: Math.PI / 2 });
        }
      } else item((i - 1) * .39, 0, street ? .17 : .154, .31, .31, .76, paint.floor, 'wood');
    }
  } else if (trade === 'ale' || trade === 'home') {
    for (let i = 0; i < 3; i++) {
      const h = 0.19 + 0.154 * (i % 2);
      item((i - 1) * 0.41, 0, h / 2, 0.2, h, 0.2, i % 2 ? '#396554' : brass, i % 2 ? 'glass' : 'metal', round);
      if (i % 2) item(0, 0, h + 0.078, 0.11, 0.18, 0.11, '#3b6847', 'glass', round);
    }
  } else if (trade === 'cargo') {
    for (let i = 0; i < 2; i++) {
      item((i - 0.5) * 0.62, 0, 0.223, 0.54, 0.45, 0.62, i ? pine : paint.floor, 'panel');
      item((i - 0.5) * 0.62, 0, 0.242, 0.11, 0.46, 0.634, ink, 'metal');
    }
  } else
    for (let i = 0; i < 3; i++)
      for (const k of [-1, 1]) {
        item((i - 1) * 0.401, k * 0.165, 0.105, 0.36, 0.294, 0.33, fruit[(i + variant) % 4], 'cloth', flat);
      }
}

// An open threshold remains beneath every sign. Stock is set back against
// the sill rather than obstructing the cut-through to the opposite entrance.
export function streetStock(a) {
  const { trade, add, trim, paint, halfW, halfD, stairSide, variant } = a;
  const x = (-stairSide * (halfW + 1.2)) / 2,
    z = halfD + 0.57;
  if (trade === 'ale' || trade === 'dye') {
    for (const k of [-1, 1]) {
      const px = x + k * 0.39,
        h = k > 0 ? 0.99 : 0.76;
      const vat = add('vat-' + k, 'prop', px, h / 2 - 0.16, z, 0.71, h, 0.71, paint.floor, 'panel', { render: false });
      barrel(a, vat, px, -0.16, z, 0.35, h);
      if (trade === 'dye') {
        trim(vat, px, h - 0.15, z, 0.65, 0.029, 0.65, k < 0 ? '#502769' : '#b42c20', 'glass', round);
        trim(vat, px + 0.04, h + 0.067, z, 0.058, 0.6, 0.063, paint.beam, 'wood', { roll: k * 0.32 });
      }
    }
  } else {
    const cart = trade === 'fruit' || trade === 'bread';
    const bespoke = hasMarketDisplay(a.id);
    const crate = add('display', 'prop', x, 0.24, z, 1.49, 0.78, 0.78, paint.floor, 'plank',
      bespoke ? { visualGeometry: stallFrame } : {});
    if (!bespoke) {
      for (const k of [-1, 1]) trim(crate, x + k * 0.688, 0.24, z, 0.096, 0.81, 0.857, paint.beam);
      trim(crate, x, 0.602, z + 0.38, 1.55, 0.16, 0.09, paint.beam);
      if (cart) {
        for (const k of [-1, 1]) {
          const px = x + k * 0.665;
          trim(crate, px, 0.17, z + 0.454, 0.669, 0.669, 0.102, ink, 'metal', { geometry: hoop });
          trim(crate, px, 0.17, z + 0.458, 0.15, 0.165, 0.15, brass, 'metal', tube);
          for (let j = 0; j < 3; j++)
            trim(crate, px, 0.17, z + 0.454, 0.58, 0.05, 0.071, paint.beam, 'wood', { roll: (j * Math.PI) / 3 });
        }
      }
      wares(a, crate, x, 0.63, z, true);
    }
  }
  // On otherwise plain façades a raised flower tub marks the shop entrance.
  if (trade === 'books' || trade === 'herbs' || trade === 'fruit' || trade === 'cloth') {
    const px = stairSide * (halfW - 0.87);
    const planter = add('planter', 'prop', px, 0.2, z, 0.77, 0.71, 0.77, paint.floor, 'panel', round);
    for (const y of [0, 0.44]) trim(planter, px, y, z, 0.83, 0.07, 0.83, paint.beam, 'metal', round);
    for (let i = 0; i < 5; i++) {
      const t = i * 2.4,
        dx = Math.sin(t) * 0.25,
        dz = Math.cos(t) * 0.25;
      trim(planter, px + dx, 0.62, z + dz, 0.45, 0.36, 0.45, i % 2 ? '#719340' : '#477643', 'grass', {
        geometry: drum,
        detail: i === 1 ? 2 : 1,
      });
      trim(
        planter,
        px + dx,
        0.793,
        z + dz,
        0.62,
        0.712,
        0.52,
        ['#ee6154', '#fff4c8', '#d377eb', '#ffce49', '#927edf'][(i + variant) % 5],
        'bouquet',
        { geometry: bouquet, yaw: t, detail: i === 1 || i === 4 ? 2 : 1 }
      );
    }
  }
}

function hearth(a, x, z) {
  const { add, trim, paint, stairSide: k, trade } = a;
  const bake = trade === 'bread';
  const id = add('hearth', 'prop', x, 1.02, z, 1.24, 2.04, 1.86, bake ? '#a05538' : paint.stone, bake ? 'brick' : 'stone');
  trim(id, x, 2.7, z, 0.74, 1.42, 0.91, paint.stone, 'stone');
  trim(id, x, 2.059, z, 1.46, 0.16, 2.03, paint.trim, 'stone');
  const opening = x + k * 0.62;
  const face = (out, y, u, w, h, d, color, mat = 'stone', opts) =>
    trim(id, opening + k * out, y, z + u, w, h, d, color, mat, { trim: true, ...opts });
  const spring = bake ? 0.856 : 0.918;
  const iron = '#413333', accent = { detail: 2 }, fine = { detail: 3 };
  // Hushwood's workshop already supplies this same recess. A lower arch in
  // the baker's rear oven leaves the ledge under its cooling loaves intact.
  const workshop = a.id.startsWith('hushwood/');
  if (!workshop) face(0.061, spring, 0, 0.037, bake ? 1.01 : 1.146, 1.164, '#65342b', 'firebox');
  else face(0.036, 1.944, 0, 0.117, 0.078, 1.86, paint.beam, 'wood', accent);
  face(0.083, 0.318, 0, 0.309, 0.208, 1.569, paint.trim);
  for (const side of [-1, 1]) face(0.094, (spring + 0.42) / 2, side * 0.621, 0.195, spring - 0.41, 0.185, '#c99973');
  if (bake) face(0.074, 1.576, 0, 0.265, 0.152, 1.46, paint.trim);
  else face(0.045, 1.965, 0, 0.156, 0.054, 1.943, '#91694e');
  // The glowing seam in the charred log keeps the original lamp position,
  // registration order and support. The flame itself runs on the shared clock.
  face(0.147, 0.488, 0, 0.124, 0.97, 0.144, '#502a23', 'wood', tube);
  face(0.124, 0.577, 0, 0.043, 0.047, 0.062, '#d54116', 'glow', { light: true, pitch: 0.57 });
  const rise = bake ? 0.531 : 0.609;
  for (let i = 0; i < 7; i++) {
    const t = ((i + 0.5) * Math.PI) / 7, key = i === 3;
    const pitch = Math.atan2(rise * Math.cos(t), 0.62 * Math.sin(t));
    const stone = key ? '#f2c994' : i % 2 ? '#c89165' : '#dfb180';
    face(key ? 0.122 : 0.089 + (i % 2) * 0.012, spring + rise * Math.sin(t), 0.62 * Math.cos(t),
      0.192, key ? 0.211 : 0.18, 0.317, stone, 'stone', { pitch });
  }
  // Low iron andirons leave plenty of room to see the burning coals.
  face(0.223, 0.488, 0, 0.041, 0.042, 1.013, iron, 'metal');
  for (const side of [-1, 1]) {
    // The two spandrels conceal the square shoulders of the inset panel.
    face(0.054, spring + rise - 0.034, side * 0.588, 0.736, 0.368, 0.116, '#ad7b57', 'stone',
      { geometry: wedge, yaw: Math.PI / 2, roll: side * Math.PI / 4 });
    face(0.116, spring + rise - 0.041, side * 0.598, 0.028, 0.079, 0.079, brass, 'copper', { pitch: Math.PI / 4, detail: 2 });
    face(0.222, 0.551, side * 0.462, 0.05, 0.272, 0.055, iron, 'metal');
    face(0.222, 0.681, side * 0.462, 0.066, 0.057, 0.069, brass, 'metal', accent);
    face(0.098, spring - 0.01, side * 0.62, 0.23, 0.069, 0.251, paint.trim, 'stone', accent);
    face(0.163, 0.561, side * 0.214, 0.049, 0.069, 0.363, '#512820', 'wood', { pitch: -side * 0.107, detail: 2 });
    face(0.06, bake ? 1.877 : 1.834, side * 0.784, 0.142, 0.211, 0.145, '#b18966', 'stone', fine);
  }
  for (const u of [-0.24, 0, 0.24]) face(0.224, 0.515, u, 0.033, 0.194, 0.032, iron, 'metal', accent);

  // Seen on entering from the street. Hushwood uses this face for its own
  // workshop tools. Keep the rail and both implements under the mantel lip.
  if (!workshop) {
    const rack = (u, y, v, w, h, d, color, mat = 'metal', opts) =>
      trim(id, x + k * u, y, z + 0.93 + v, w, h, d, color, mat, { trim: true, detail: 2, ...opts });
    rack(0, 1.611, 0.016, 0.887, 0.114, 0.044, paint.beam, 'wood');
    for (const side of [-1, 1]) {
      const u = side * 0.192;
      rack(u, 1.075, 0.043, 0.037, 0.864, 0.034, iron);
      rack(u, 1.531, 0.048, 0.069, 0.252, 0.055, pine, 'wood');
      rack(u, 1.629, 0.049, 0.093, 0.054, 0.068, brass);
      rack(u, 1.417, 0.048, 0.074, 0.041, 0.059, brass, 'metal', fine);
    }
    rack(-0.143, 0.696, 0.043, 0.036, 0.14, 0.034, iron, 'metal', { roll: -k * 0.76 });
    const blade = a.style === 'farm' ? '#a55b36' : '#505157';
    rack(0.192, 0.727, 0.043, 0.229, 0.131, 0.044, blade, 'metal', { geometry: wedge });
    rack(0.192, 0.586, 0.043, 0.229, 0.158, 0.044, blade);
    rack(0.192, 0.517, 0.056, 0.236, 0.024, 0.027, '#a59d90', 'metal', fine);
  }
}

function bookcase(a, x, z) {
  const { add, trim, paint, stairSide: k, variant } = a;
  const id = add('shelves', 'prop', x, 1.17, z, 0.61, 2.34, 1.83, paint.beam, 'panel');
  for (let j = 0; j < 4; j++) {
    const base = 0.384 + j * 0.497;
    trim(id, x, base, z, 0.78, 0.077, 1.88, paint.floor);
    for (let i = 0; i < 6; i++) {
      const h = 0.282 + 0.042 * ((i + j * 3) % 4);
      const pos = z + (i - 2.5) * 0.256;
      trim(id, x + 0.291 * k, base + 0.035 + h / 2, pos, 0.126, h, 0.208, bands[(j + i + variant) % 6], 'tomes');
      if (i % 3 === 0) trim(id, x + 0.35 * k, base + 0.14, pos, 0.037, 0.042, 0.184, brass, 'metal');
    }
  }
}

function loom(a, x, z) {
  const { add, trim, paint, stairSide: k, variant, trade } = a;
  const id = add('loom', 'prop', x, 1.037, z, 0.71, 2.07, 1.851, paint.floor, 'wood', { render: false });
  for (const side of [-1, 1]) {
    trim(id, x, 1.036, z + side * 0.845, 0.156, 2.07, 0.146, paint.floor);
    trim(id, x, 0.13, z + side * 0.845, 0.74, 0.26, 0.24, paint.beam);
  }
  for (let i = 0; i < 6; i++) {
    const h = 1.234 + 0.12 * ((i + variant) % 3);
    trim(
      id,
      x + 0.051 * k,
      1.914 - h / 2,
      z + (i - 2.5) * 0.257,
      0.056,
      h,
      0.256,
      trade === 'leather' ? tea : cloth[(variant + (i % 2)) % 6],
      'cloth'
    );
  }
  for (const y of [0.64, 1.92]) trim(id, x + 0.1 * k, y, z, 0.169, 2.03, 0.169, paint.beam, 'wood', tube);
  trim(id, x + 0.115 * k, 0.862, z, 0.089, 0.08, 1.59, chalk, 'cloth');
}

function rack(a, x, z) {
  const { add, trim, paint, trade } = a;
  if (trade === 'cargo' || trade === 'timber' || trade === 'rope' || trade === 'fish') {
    const id = add('rack', 'prop', x, 0.59, z, 0.861, 1.18, 1.73, paint.floor, 'plank');
    for (let i = 0; i < 2; i++) {
      const offset = (i - 0.5) * 0.85;
      trim(id, x, 0.56, z + offset, 0.928, 1.21, 0.11, paint.beam, 'metal');
      barrel(a, id, x, 1.18, z + offset, 0.32, 0.745);
    }
    return;
  }
  const id = add('rack', 'prop', x, 1.044, z, 0.578, 2.088, 1.68, paint.beam, 'panel');
  for (let j = 0; j < 3; j++) {
    const base = 0.633 + j * 0.556;
    trim(id, x, base, z, 0.866, 0.099, 1.776, paint.floor);
    shelfVessels(a, id, x, base + .05, z, j, trade === 'wax' ? candles : bands);
  }
}

// No shop fixtures in the central lane or at either stair landing. The
// rear stock differs in both footprint and cover, not just in decoration.
export function shopInterior(a) {
  const { add, trim, paint, halfW, halfD, stairSide: k, trade } = a;
  const back = -halfD + 1.74;
  if (trade === 'bread' || trade === 'ale' || trade === 'home') hearth(a, -k * (halfW - 0.98), back);
  else if (trade === 'books') bookcase(a, -k * (halfW - 0.66), back);
  else if (['cloth', 'dye', 'leather'].includes(trade)) loom(a, -k * (halfW - 0.76), back);
  else rack(a, -k * (halfW - 0.88), back);
  if (trade === 'books' || trade === 'dye' || trade === 'home' || trade === 'ale') {
    const x = -k * (halfW - 1.548),
      z = 1.45;
    const table = add('table', 'prop', x, 0.425, z, 1.3, 0.85, 1.751, pine, 'wood', { render: false });
    trim(table, x, 0.772, z, 1.32, 0.156, 1.76, paint.floor, 'plank');
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        trim(table, x + sx * 0.55, 0.348, z + sz * 0.746, 0.134, 0.696, 0.139, paint.beam);
      }
    wares(a, table, x, 0.85, z, false);
    finishDisplay(a, table, x, .85, z, 1.3, 1.751);
    candle(a, table, x + k * 0.426, 0.85, z - 0.34, 0.319, true);
    if (trade !== 'dye') {
      const bench = add('bench', 'prop', x, 0.212, z + 1.184, 0.962, 0.424, 0.398, paint.beam, 'panel');
      trim(bench, x, 0.42, z + 1.184, 1.046, 0.075, 0.45, paint.awning, 'cloth');
    }
  } else {
    const cross = trade === 'bread' || trade === 'fruit' || trade === 'fish';
    const x = -k * (halfW - (cross ? 1.35 : 1.54)),
      z = cross ? halfD - 1.421 : 0.88;
    const width = cross ? 1.74 : 0.829,
      depth = cross ? 0.804 : 2.405;
    const counter = add('counter', 'prop', x, 0.501, z, width, 1.002, depth, pine, 'panel');
    trim(counter, x, 1.039, z, width + 0.11, 0.139, depth + 0.104, paint.floor, 'plank');
    for (const y of [0.17, 0.927]) trim(counter, x, y, z, width + 0.04, 0.089, depth + 0.05, paint.beam);
    wares(a, counter, x, 1.108, z, cross);
    finishDisplay(a, counter, x, 1.108, z, width, depth);
    if (!cross && trade !== 'wax') candle(a, counter, x, 1.108, z + 0.91, 0.294, true);
  }
}
