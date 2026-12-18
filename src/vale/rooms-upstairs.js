// The rooms over the shops. Nearly everything faces the landing, leaving the
// cross-room sightlines and the two open ends of the gallery clear.
import { framedView } from './architecture-art.js';
import { drum, cap, orb, hoop, wedge } from './buildings-kit.js';
import { guildSign } from './architecture-shops.js';
import { writingTable, smallRing } from './rooms-writing.js';
import { bedCoverlet } from './rooms-bedding.js';

const oak = 0x78402d,
  walnut = 0x4a2a28,
  brass = 0xeeb24e,
  copper = 0xbd6539,
  iron = 0x3c3739;
const flax = 0xffe4ae,
  red = 0xae3c3b,
  teal = 0x227977,
  blue = 0x38558b,
  plum = 0x874573;
const sides = [-1, 1],
  turn = Math.PI / 2;
const basic = { detail: 1 },
  fine = { detail: 3 },
  round = { geometry: drum };
const coin = { geometry: drum, pitch: turn },
  triangle = { geometry: wedge };

// A keepsake over the bed, the contents of the ledge, work left out on the
// writing table and a second dye colour. Two neighbours in the same trade
// needn't have the same private interests.
const rooms = {
  baker: ['hills', 'loaves', 'quill', teal],
  tallow: ['moon', 'wax', 'purse', red],
  tailor: ['silk', 'bolts', 'thread', blue],
  weaver: ['hills', 'bolts', 'quill', red],
  dyer: ['silk', 'bottles', 'thread', plum],
  canary: ['hills', 'bottles', 'quill', teal],
  ferryman: ['coast', 'boat', 'cup', teal],
  books: ['moon', 'folios', 'quill', plum],
  spicer: ['coast', 'bottles', 'scales', red],
  candle: ['silk', 'wax', 'quill', plum],
  grocer: ['hills', 'preserves', 'scales', teal],
  eastgate: ['coast', 'letters', 'purse', blue],
  inn: ['hills', 'preserves', 'cup', red],
  leather: ['silk', 'bolts', 'purse', copper],
  scholars: ['moon', 'globe', 'quill', blue],
  fellows: ['hills', 'folios', 'cup', plum],
  rectory: ['silk', 'globe', 'quill', plum],
  rigger: ['moon', 'boat', 'thread', blue],
  importer: ['coast', 'letters', 'scales', teal],
  ropewalk: ['coast', 'bolts', 'thread', copper],
  spice: ['moon', 'bottles', 'scales', teal],
  fishmonger: ['coast', 'preserves', 'purse', red],
  shipwright: ['hills', 'boat', 'quill', blue],
};

// U goes left to right when looking from the room, V towards the viewer.
// All dimensions and heights are local metres above the upper floor.
function face(a, parent, inset, z, k = a.stairSide) {
  return (u, y, v, w, h, d, color, mat = 'wood', opts) =>
    a.trim(a.id + '/' + parent, k * (inset - a.halfW + v), a.upper + y, z - k * u, w, h, d, color, mat, {
      detail: 2,
      ...opts,
      yaw: k * turn + (opts?.yaw ?? 0),
    });
}

export function dressUpstairs(a) {
  if (!a.tall) return;
  const name = a.id.slice(a.id.lastIndexOf('/') + 1);
  const [view, stock, work, dye] = rooms[name] ?? (a.trade === 'books' ? rooms.scholars : rooms.eastgate);
  const wall = 'side-1-' + -a.stairSide + '-';
  const keepsakes = { canary:'stream', spicer:'vessel', shipwright:'vessel', grocer:'stream', fellows:'college', books:'college', eastgate:'college' };
  keepsake(face(a, wall + '-1', a.wall, 2.04 - a.halfD), keepsakes[name] ?? view, dye, a.paint.awning);
  ledge(face(a, wall + '1', a.wall, a.halfD - 1.96), stock, dye, a);
  writingTable(face(a, 'desk', 1.12, a.halfD - 1.72), work, dye, a);
  // These are the same two exclusive supports as in addInterior.
  if (a.variant % 2 && a.style !== 'academy') packedChest(face(a, 'chest', 1.06, 1.64 - a.halfD), dye);
  else quilt(a, dye);
  landing(a, dye, view);
  overhead(a);
}

function landing(a, dye, view) {
  // The stair wall has two blank high panels. Keep the entire display
  // shallower than the existing cap on the wainscot, including the oars.
  const k = a.stairSide,
    wall = 'side-1-' + k + '-';
  const front = face(a, wall + '1', a.wall, a.halfD - 2.09, -k);
  const back = face(a, wall + '-1', a.wall, 2.06 - a.halfD, -k);
  const nautical = (a.style === 'port' && !['cargo', 'spices'].includes(a.trade)) || a.id === 'saltwind/rigger';
  const crest = a.style === 'academy' ? 'emblem' : a.style === 'port' && a.trade === 'cargo' ? 'anchor' : guildSign(a.trade);
  // A framed guild plate or college ribbon faces the morning desk.
  const diameter = nautical ? 1.162 : 0.683;
  // On Low the guild plate takes the place of the mountain in the other rooms.
  if (!nautical) front(0, 1.677, 0.022, 1.205, 1.449, 0.05, dye, 'rug', view === 'silk' ? basic : undefined);
  front(0, 1.677, 0.041, diameter, 0.095, diameter, a.paint.awning, crest, {
    ...round,
    roll: turn,
    yaw: turn,
    detail: view === 'silk' || view === 'coast' ? 1 : 2,
  });

  if (nautical) {
    // Opposite blades hang at different depths where the shafts cross.
    for (const s of sides) {
      const depth = 0.052 + s * 0.022;
      back(0, 1.745, depth, 0.071, 1.911, 0.064, oak, 'wood', { roll: s * 0.843 });
      back(s * 0.556, 1.25, depth, 0.262, 0.502, 0.077, s > 0 ? dye : flax, 'wood', { roll: s * 0.843 });
    }
  } else if (a.trade === 'books') {
    back(0, 1.747, 0.036, 1.913, 1.192, 0.08, walnut);
    for (const s of sides) back(0, 1.747 + s * 0.264, 0.086, 1.715, 0.439, 0.077, oak, 'tomes');
  } else if (['cloth', 'dye', 'leather', 'wax'].includes(a.trade)) {
    back(0, 2.337, 0.048, 1.973, 0.089, 0.107, oak);
    for (let i = 0; i < 3; i++) {
      const h = 0.835 + ((a.variant + i) % 3) * 0.28;
      back(
        (i - 1) * 0.555,
        2.339 - h / 2,
        0.082,
        0.493,
        h,
        0.046,
        [dye, flax, a.paint.awning][i],
        a.trade === 'leather' ? 'cloth' : 'rug',
      );
    }
  } else {
    // Pinned recipes, shipping bills and orders, still under the same seal.
    back(0, 1.764, 0.027, 1.934, 1.128, 0.064, oak, 'plank');
    back(-0.346, 1.767, 0.068, 0.755, 0.833, 0.031, flax, 'vellum', { roll: 0.092 });
    back(0.416, 1.817, 0.076, 0.589, 0.696, 0.038, 0xe5c48b, 'vellum', { roll: -0.103 });
    back(-0.157, 1.461, 0.092, 0.14, 0.046, 0.14, red, 'cloth', coin);
  }
}

function overhead(a) {
  const { trim, ceiling, halfW, halfD, eave, paint } = a;
  const inside = halfW - a.wall,
    soffit = eave - 0.26;
  const college = a.style === 'academy',
    port = a.style === 'port',
    painted = ['cloth', 'dye', 'wax'].includes(a.trade);
  const provisions = port && (a.trade === 'fish' || a.trade === 'spices');
  const collar = college ? 0x364367 : port ? 0x474249 : painted ? paint.awning : walnut;
  const peg = college ? brass : port ? 0xca8250 : 0xdd9e57;
  for (const k of sides)
    for (const end of sides) {
      const roof = end > 0 ? ceiling[k < 0 ? 0 : 1] : a.id + '/ceiling-back-' + k;
      const side = a.id + '/side-1-' + k + '-' + end;
      const z = (end * halfD) / 2;
      // Distance below the ceiling lining. The existing tie beam extends
      // 170 mm below it. Each half of the centre splice stays on its own lid.
      const fit = (owner, x, drop, w, h, d, color, mat = 'wood', detail = 2, slope = 0) =>
        trim(owner, k * x, soffit - drop, z, w, h, d, color, mat, { trim: true, detail, roll: k * slope });

      if (provisions) {
        // In the provisions stores a milled oak knee seats directly in the wall.
        fit(roof, inside - 0.375, 0.281, 0.843, 0.148, 0.177, 0x875839, 'moulding', 2, -0.454);
        continue;
      }
      // The bed stone or timber shoe stays with the wall. A pegged knee
      // remains fixed to the tie even if the wall is breached underneath.
      fit(side, inside - 0.038, 0.293, 0.131, 0.48, 0.227, college ? paint.trim : paint.beam, college ? 'stone' : 'wood');
      fit(roof, inside - 0.403, 0.288, 0.811, 0.149, 0.153, paint.beam, 'wood', 2, -0.454);
      fit(roof, inside - 0.813, 0.175, 0.315, 0.097, 0.222, port ? collar : paint.floor, port ? 'metal' : 'moulding');
      fit(roof, inside - 0.735, 0.156, 0.064, 0.064, 0.238, peg, 'metal', 3, Math.PI / 4);
      fit(roof, 0.119, 0.092, 0.23, 0.193, 0.216, collar, port ? 'metal' : 'moulding');
      fit(roof, 0.116, 0.09, 0.065, 0.065, 0.24, peg, 'metal', 3, Math.PI / 4);

      if (college) {
        // Stepped limestone springers, a narrow gilt quirk and indigo fillet.
        fit(side, inside - 0.059, 0.444, 0.183, 0.075, 0.29, paint.trim, 'stone');
        fit(roof, inside - 0.813, 0.198, 0.323, 0.027, 0.232, brass, 'metal', 3);
        fit(roof, 1.479, 0.174, 2.5, 0.038, 0.117, collar, 'moulding', 3);
      } else if (port) {
        // Iron straps and a pair of old copper bands around the ship knee.
        for (const s of sides)
          fit(roof, inside - 0.403 + s * 0.147, 0.288 + s * 0.072, 0.068, 0.175, 0.184, peg, 'metal', 3, -0.454);
      } else {
        fit(side, inside - 0.05, 0.458, 0.151, 0.069, 0.253, paint.floor, 'moulding', 3);
        if (painted) fit(roof, 1.473, 0.172, 2.383, 0.032, 0.065, collar, 'wood', 3);
      }
    }
}

function quilt(a, dye) {
  const { trim, halfW, halfD, upper, stairSide } = a;
  const id = a.id + '/bed',
    x = -stairSide * (halfW - 1.06),
    z = 1.64 - halfD;
  bedCoverlet((u, y, v, ...args) => trim(id, x + u, upper + y, z + v, ...args), dye, flax);
  // Turned caps fit either side of the existing headboard.
  for (const s of sides) {
    trim(id, x + s * 0.54, upper + 0.995, z - 1.044, 0.145, 0.057, 0.146, oak, 'moulding', { detail: 2 });
    trim(id, x + s * 0.54, upper + 1.065, z - 1.044, 0.121, 0.131, 0.121, brass, 'metal', { geometry: orb, detail: 2 });
  }
}

function packedChest(f, dye) {
  // A boarded travel chest with separate straps on the lid, joint plates,
  // a hinged tongue and a padlock. The brass fittings follow the same owner.
  const leather = 0x90502c, rivet = { roll: Math.PI / 4, ...fine };
  f(0, 0.087, 0, 1.804, 0.115, 1.125, walnut, 'moulding', basic);
  f(0, 0.688, 0, 1.788, 0.069, 1.113, walnut, 'wood', basic);
  f(0, 0.751, 0, 1.816, 0.096, 1.145, oak, 'moulding', basic);
  f(0, 0.804, 0, 1.766, 0.014, 1.087, 0x8d4d2e, 'plank');
  for (const s of sides) {
    const u = s * 0.578;
    f(u, 0.405, 0.548, 0.093, 0.781, 0.041, leather, 'wood', basic);
    f(u, 0.819, 0, 0.103, 0.034, 1.177, leather, 'moulding', basic);
    for (const end of sides) f(u, 0.835, 0.456 * end, 0.041, 0.013, 0.041, brass, 'metal', { ...fine, yaw: Math.PI / 4 });
    f(u, 0.699, 0.568, 0.109, 0.252, 0.041, copper, 'metal');
    f(u, 0.135, 0.564, 0.108, 0.201, 0.047, iron, 'metal');
    f(u, 0.514, 0.571, 0.113, 0.112, 0.023, brass, 'metal');
    f(u, 0.514, 0.584, 0.076, 0.072, 0.012, leather, 'wood', fine);
    for (const y of [0.084, 0.182, 0.328, 0.416, 0.616, 0.763])
      f(u, y, y > 0.59 || y < 0.2 ? 0.589 : 0.569, 0.026, 0.026, 0.013, brass, 'metal', rivet);
    f(0.836 * s, 0.395, 0.542, 0.101, 0.688, 0.027, walnut, 'wood');
    for (const y of [0.123, 0.65]) {
      f(0.817 * s, y, 0.557, 0.146, 0.1, 0.025, iron, 'metal');
      f(0.838 * s, y, 0.571, 0.038, 0.038, 0.015, brass, 'metal', rivet);
    }
    // The carrying ring hangs below a bracket on each end panel.
    f(0.887 * s, 0.393, 0, 0.017, 0.437, 0.866, oak, 'moulding');
    f(0.894 * s, 0.498, 0, 0.021, 0.125, 0.234, iron, 'metal');
    f(0.899 * s, 0.51, 0, 0.022, 0.039, 0.111, copper, 'metal');
    f(0.896 * s, 0.424, 0, 0.179, 0.183, 0.027, brass, 'metal', { ...smallRing(), yaw: turn });
  }
  f(0, 0.681, 0.57, 0.21, 0.237, 0.031, iron, 'metal', basic);
  f(0, 0.65, 0.591, 0.117, 0.236, 0.025, brass, 'metal', basic);
  f(0, 0.713, 0.609, 0.051, 0.169, 0.051, copper, 'metal', { ...round, roll: turn });
  f(0, 0.555, 0.608, 0.109, 0.115, 0.039, iron, 'metal', smallRing());
  f(0, 0.48, 0.615, 0.149, 0.135, 0.07, brass, 'metal', basic);
  f(0, 0.498, 0.652, 0.043, 0.009, 0.043, walnut, 'plain', coin);
  f(0, 0.471, 0.652, 0.022, 0.052, 0.008, walnut, 'plain');

  // The wrapped dispatch lies between the lid straps. One end of the tie
  // crosses the tag, held in place by a dab of sealing wax.
  f(-0.039, 0.932, -0.081, 0.729, 0.245, 0.517, dye, 'cloth');
  f(-0.039, 1.046, -0.081, 0.736, 0.034, 0.522, dye, 'cloth');
  f(-0.119, 0.935, -0.081, 0.036, 0.268, 0.532, flax, 'cloth');
  f(-0.039, 1.064, -0.124, 0.741, 0.013, 0.036, flax, 'cloth');
  for (const s of sides) {
    f(-0.039 + s * 0.367, 0.935, -0.124, 0.012, 0.258, 0.036, flax, 'cloth', fine);
    f(-0.119 + s * 0.06, 1.076, -0.124, 0.143, 0.069, 0.024, flax, 'cloth', { ...smallRing(), pitch: turn, yaw: s * 0.447, ...fine });
  }
  f(0.139, 1.071, 0.052, 0.222, 0.011, 0.154, flax, 'vellum', { yaw: 0.161 });
  f(0.209, 1.083, 0.112, 0.057, 0.018, 0.057, red, 'cloth', { ...round, ...fine });
}

// A local landscape or the house dye on silk over the bed.
function keepsake(f, view, dye, accent) {
  if (view === 'silk') {
    f(0, 1.72, 0.028, 1.395, 1.322, 0.062, dye, 'rug', basic);
    f(0, 2.36, 0.069, 1.742, 0.077, 0.095, oak, 'wood', basic);
    f(0, 1.725, 0.072, 0.485, 0.042, 0.485, accent, 'emblem', { ...round, roll: turn, yaw: turn });
    for (const k of sides) {
      f(k * 0.831, 2.36, 0.069, 0.129, 0.129, 0.129, brass, 'metal', { geometry: orb });
      f(k * 0.527, 1.02, 0.061, 0.067, 0.154, 0.067, brass, 'cloth');
      f(k * 0.527, 0.915, 0.061, 0.132, 0.154, 0.132, accent, 'cloth', { geometry: cap, ...fine });
    }
    return;
  }
  const scene = { hills:'hayfields', moon:'evening', coast:'harbour' }[view] ?? view;
  framedView(f, scene, 1.807, 1.704, dye === plum ? 0x603828 : walnut);
}

// Shallow ledges project only over the back of the desk. The owner's books,
// samples and souvenirs all disappear with the one solid panel behind them.
function ledge(f, stock, dye, a) {
  const accent = a.paint.awning;
  f(0, 1.832, 0.168, 1.976, 0.104, 0.361, a.paint.beam, 'wood', basic);
  for (const k of sides) f(0.793 * k, 1.672, 0.133, 0.083, 0.319, 0.084, oak, 'wood', { pitch: 0.742 });
  // A few tightly bound volumes at the end of the shelf.
  const books = (u, w, h) => f(u, 1.884 + h / 2, 0.155, w, h, 0.264, oak, 'tomes', basic);
  if (stock === 'boat') {
    books(-0.691, 0.411, 0.371);
    f(0.275, 1.951, 0.161, 0.984, 0.147, 0.246, oak, 'wood');
    f(0.275, 2.021, 0.161, 1.071, 0.056, 0.276, brass, 'metal');
    f(0.236, 2.251, 0.171, 0.033, 0.501, 0.034, walnut);
    f(0.029, 2.235, 0.174, 0.381, 0.385, 0.049, flax, 'sail', triangle);
    f(0.452, 2.22, 0.174, 0.397, 0.338, 0.049, dye, 'sail', triangle);
    f(0.346, 2.466, 0.169, 0.228, 0.067, 0.056, red, 'cloth', fine);
  } else if (stock === 'globe') {
    books(0.569, 0.598, 0.453);
    // A little replica of the great sphere in the college court.
    f(-0.332, 1.915, 0.219, 0.318, 0.072, 0.264, oak, 'wood', round);
    f(-0.332, 1.993, 0.219, 0.077, 0.155, 0.077, brass, 'metal', round);
    f(-0.332, 2.202, 0.219, 0.356, 0.352, 0.35, dye, 'plain', { geometry: orb });
    f(-0.332, 2.202, 0.219, 0.526, 0.526, 0.048, brass, 'metal', { geometry: hoop });
    f(-0.332, 2.202, 0.219, 0.468, 0.421, 0.045, brass, 'metal', { geometry: hoop, pitch: 1.06, roll: 0.18 });
    f(-0.332, 2.475, 0.219, 0.073, 0.073, 0.073, brass, 'metal', { geometry: orb, ...fine });
  } else if (stock === 'folios' || stock === 'letters') {
    books(-0.458, 0.823, 0.478);
    if (stock === 'folios') {
      f(0.037, 2.074, 0.164, 0.089, 0.403, 0.254, dye, 'binding', { roll: -0.235 });
      for (let i = 0; i < 3; i++) {
        const y = 1.937 + 0.102 * i;
        f(0.533, y, 0.19, 0.537, 0.107, 0.276, i % 2 ? accent : dye, 'binding', { yaw: i * 0.099 });
      }
    } else {
      // Two leather cases with dispatches tied above them.
      for (const k of sides) {
        const u = 0.453 + k * 0.21;
        f(u, 2.015, 0.175, 0.383, 0.267, 0.277, k > 0 ? dye : oak, 'wood');
        f(u, 2.038, 0.317, 0.093, 0.128, 0.023, brass, 'metal');
        f(u, 2.207, 0.178, 0.113, 0.324, 0.114, flax, 'cloth', { ...round, roll: turn });
        f(u, 2.207, 0.178, 0.124, 0.049, 0.124, red, 'cloth', { ...round, roll: turn, ...fine });
      }
    }
  } else if (stock === 'bottles' || stock === 'preserves') {
    for (let i = 0; i < 3; i++) {
      const jar = stock === 'preserves',
        u = (i - 1) * 0.598;
      const h = 0.254 + ((a.variant + i) % 3) * 0.056,
        color = [dye, 0xcc7b37, teal][i];
      f(u, 1.884 + h / 2, 0.17, 0.265, h, 0.264, color, 'clay', { ...round, detail: i === 1 ? 1 : 2 });
      f(u, 1.899 + h, 0.17, jar ? 0.29 : 0.148, jar ? 0.062 : 0.139, jar ? 0.29 : 0.148, jar ? flax : brass, 'metal', round);
      if (!jar) f(u, 1.992 + h, 0.17, 0.114, 0.069, 0.114, oak, 'wood', { ...round, ...fine });
      f(u, 1.884 + h * 0.466, 0.17, 0.273, 0.094, 0.27, flax, 'cloth', { ...round, ...fine });
    }
  } else if (stock === 'bolts') {
    const leather = a.trade === 'leather';
    for (let i = 0; i < 5; i++) {
      const y = i < 3 ? 2.043 : 2.315,
        u = (i < 3 ? i - 1 : i - 3.5) * 0.326;
      f(u, y, 0.182, 0.315, 0.321, 0.315, [accent, dye, flax, leather ? oak : teal, dye][i], 'bolt', {
        geometry: drum,
        pitch: turn,
        detail: i === 1 ? 1 : 2,
      });
    }
    for (const k of sides) f(k * 0.733, 2.042, 0.177, 0.209, 0.359, 0.21, k < 0 ? dye : accent, 'bolt', round);
  } else if (stock === 'loaves') {
    books(0.632, 0.492, 0.338);
    f(-0.257, 1.989, 0.171, 0.923, 0.214, 0.343, copper, 'weave');
    for (let i = 0; i < 3; i++) {
      f(-0.526 + i * 0.25, 2.187, 0.181, 0.196, 0.522, 0.169, 0xe19c4c, 'crust', { geometry: orb, roll: (1 - i) * 0.184 });
    }
    f(-0.257, 2.083, 0.171, 0.932, 0.045, 0.36, brass, 'cloth', fine);
  } else {
    books(-0.644, 0.46, 0.342);
    for (let i = 0; i < 4; i++) {
      const u = -0.199 + i * 0.315,
        h = 0.211 + ((i + a.variant) % 4) * 0.081;
      f(u, 1.884 + h / 2, 0.182, 0.171, h, 0.171, i % 2 ? flax : 0xefae58, 'cloth', round);
      if (i % 2) f(u, 1.893 + h, 0.182, 0.019, 0.054, 0.019, walnut, 'wood', fine);
    }
  }
}
