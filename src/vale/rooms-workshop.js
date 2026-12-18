// Ground-floor sales fittings. No independent pieces of cover. All of the
// ornament, including the shop goods, leaves with the counter or shelf.
import { drum, wedge } from './buildings-kit.js';

const walnut = 0x4e3027, oak = 0x855039, maple = 0xb97845;
const iron = 0x3c3434, brass = 0xbf7a36, gilt = 0xe9b65b, paper = 0xf4d49b;
const sides = [-1, 1], low = { detail: 1 }, close = { detail: 3 };
const round = { geometry: drum }, fineRound = { geometry: drum, ...close };

// A 100 mm coil on the five-sided hoop reaches 95.1 mm between crests.
// Seat each turn on the one below, even on the finer mesh.
export const coilHeight = .095;

// Each rack has a 144 mm shelf beyond its backboard. Let the jars sit a
// little proud of the wood, with the label facing into the room.
export function shelfVessels(a, id, x, y, z, row, palette) {
  const wax = a.trade === 'wax', k = a.stairSide;
  for (let i = 0; i < 4; i++) {
    const n = i + row + (wax ? 0 : a.variant);
    const h = .226 + .068 * ((a.variant + i + row) % 3);
    const color = palette[n % palette.length];
    const centre = x + k * .349, offset = z + (i - 1.5) * .372;
    const body = (height, w, t, d, pigment, mat, opt) =>
      a.trim(id, centre, y + height, offset, w, t, d, pigment, mat, opt);
    body(h * .5, .18, h, .233, color, wax ? 'cloth' : 'clay', round);
    if (wax) {
      body(h + .018, .023, .048, .024, walnut, 'wood', close);
      if (n % 2 === 0) body(.088, .189, .077, .241, paper, 'cloth', { ...round, detail: 2 });
    } else {
      body(h + .022, .191, .057, .244, n % 3 === 1 ? brass : oak, 'wood', { ...round, detail: 2 });
      if (n % 3 !== 0) a.trim(id, centre + .086 * k, y + h * .52, offset, .021, .098, .137, paper, 'vellum', { detail: 2 });
    }
  }
}

function trestle(f) {
  // The long aprons stay at every tier. The two foot rails and their
  // central stretcher appear together, leaving no loose timber on Low.
  for (const s of sides) {
    f(.55 * s, .637, 0, .098, .157, 1.476, oak, 'moulding', low);
    f(0, .637, .746 * s, 1.094, .157, .103, oak, 'moulding');
    f(0, .218, .746 * s, 1.116, .111, .107, walnut);
    for (const t of sides) {
      f(.55 * t, .097, .746 * s, .169, .106, .177, walnut, 'moulding');
      if (t > 0) f(.55, .614, .746 * s, .168, .097, .171, maple, 'moulding', close);
    }
    f(.622, .217, .746 * s, .054, .071, .077, maple, 'wood', close);
  }
  f(0, .218, 0, .124, .133, 1.678, oak, 'wood');
  f(0, .714, 0, 1.338, .043, 1.779, walnut, 'moulding');
}

function cabinet(f, w, d, port) {
  // The narrow outer lip sits below the existing worktop. Keep each
  // drawer, painted sign and notice on the open panel between the stiles.
  f(0, .067, 0, w + .08, .108, d + .079, walnut, 'moulding', low);
  f(0, .961, 0, w + .072, .057, d + .078, port ? oak : maple, 'moulding', low);
  f(0, .881, 0, w + .054, .037, d + .058, walnut, 'wood');
  for (const sx of sides) for (const sz of sides) {
    const x = sx * (w * .5 - .034), z = sz * (d * .5 - .034);
    f(x, .533, z, .107, .671, .108, walnut, 'moulding');
    if (sx > 0 || w > d) {
      f(x, .234, z, .121, .085, .123, port ? iron : oak, 'wood', close);
      f(x, .828, z, .122, .058, .124, port ? iron : maple, 'metal', close);
    }
  }
}

function holder(p, x, z) {
  p(x, .019, z, .217, .041, .217, 0x794128, 'metal', round);
  p(x, .067, z, .137, .084, .137, gilt, 'metal', round);
  p(x, .109, z, .17, .033, .17, brass, 'metal', fineRound);
}

function pitchers(p) {
  for (const s of sides) {
    const z = s * .41;
    p(0, .187, z, .216, .029, .216, gilt, 'metal', round);
    p(0, .203, z, .175, .009, .175, walnut, 'plain', round);
    for (const y of [.061, .154]) p(0, y, z + s * .127, .052, .034, .084, brass, 'metal');
    p(0, .109, z + s * .155, .048, .107, .037, gilt, 'metal');
  }
  p(0, .173, 0, .208, .126, .21, paper, 'cloth', round);
  p(0, .479, 0, .131, .038, .131, 0x346049, 'glass', round);
  p(0, .532, 0, .083, .06, .083, maple, 'wood', round);
}

function seaChest(p) {
  for (const s of sides) {
    const z = .31 * s;
    p(0, .37, z, .631, .051, .545, walnut, 'moulding');
    p(.319, .347, z, .046, .134, .097, brass, 'metal');
    p(.346, .331, z, .019, .053, .055, iron, 'metal', close);
    p(.32, .208, z - .139, .022, .135, .149, paper, 'vellum');
  }
}

function produce(p, fish) {
  // A shallow slatted tray, leaving the brackets and till at the ends.
  for (const s of sides) {
    p(.621 * s, .044, 0, .049, .094, .704, oak);
    p(0, .054, .347 * s, 1.293, .119, .035, maple, 'moulding', low);
  }
  if (fish) {
    p(0, .017, 0, 1.21, .032, .642, paper, 'weave');
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * .309;
      p(x - .028, .11, .17, .035, .021, .034, iron, 'plain', close);
      p(x, .127, -.014, .023, .081, .148, 0x43677b, 'metal', { geometry: wedge, yaw: Math.PI / 2 });
    }
  } else {
    for (let i = -1; i <= 1; i++) for (const s of sides) {
      p(i * .401, .262, .165 * s, .027, .083, .032, walnut, 'wood', { pitch: .313 * s });
      p(i * .401 + .048 * s, .275, .165 * s, .121, .029, .054, 0x6a933a, 'cloth', { roll: .305 * s, ...close });
    }
  }
}

function wares(p, trade, variant) {
  if (trade === 'home' || trade === 'ale') pitchers(p);
  else if (trade === 'cargo') seaChest(p);
  else if (trade === 'fruit' || trade === 'fish') produce(p, trade === 'fish');
  else if (trade === 'rope') {
    for (let j = 0; j < 3; j++) {
      const z = (j - 1) * .42, height = (j + 1) * coilHeight;
      p(.179, height * .5, z, .056, height + .012, .077, walnut, 'cloth');
      p(.145, height + .005, z, .132, .019, .085, oak, 'cloth');
      p(.209, height * .5, z, .021, .052, .054, brass, 'metal', close);
    }
  } else if (trade === 'timber') {
    for (let j = -1; j <= 1; j++) {
      p(.381, .155, j * .39, .018, .303, .305, maple, 'endGrain');
      p(-.16, .158, j * .39, .086, .328, .321, walnut, 'cloth');
    }
  } else if (trade === 'wax') {
    p(0, .014, 0, .466, .035, 1.364, brass, 'metal');
    for (let i = 0; i < 7; i++) {
      const x = i % 2 ? .1 : -.09, z = (i - 3) * .176;
      if (i % 3 === 0) p(x, .054, z, .183, .077, .183, walnut, 'metal', round);
      else p(x, .258 + .09 * ((3 * i + variant) % 5), z, .024, .043, .027, iron, 'wood', close);
    }
  }
}

export function finishDisplay(a, id, x, top, z, w, d) {
  const { trade, stairSide: k } = a;
  const f = (u, y, v, width, h, depth, color, mat = 'wood', opt) =>
    a.trim(id, x + k * u, y, z + v, width, h, depth, color, mat, { trim: true, detail: 2, ...opt });
  const p = (u, y, ...args) => f(u, top + y, ...args);
  const table = top < 1;
  if (table) trestle(f);
  else cabinet(f, w, d, a.style === 'port');
  if (table) holder(p, .426, -.34);
  else if (w < d && trade !== 'wax') holder(p, 0, .91);
  wares(p, trade, a.variant);
}

// Small oak brackets directly under the sill, on the same breakable wall.
// Restrict the tall wainscot to the plaster walls nearest the open stair.
export function fitSills(a) {
  if (!a.tall) return;
  for (const face of sides) {
    const wide = face > 0 && (a.trade === 'bread' || a.trade === 'ale');
    const halfDoor = wide ? 1.37 : 1.2;
    const wall = a.halfD - a.wall;
    for (const side of sides) {
      const id = a.id + (face > 0 ? '/ground-front-' : '/ground-back-') + (side < 0 ? 'w' : 'e') + '-sill';
      const x = side * (a.halfW + halfDoor) * .5;
      if (a.style === 'merchant' && side === a.stairSide) {
        a.trim(id, x, .418, face * (wall - .029), 1.684, .792, .069, a.paint.floor, 'panel', { detail: 2 });
        a.trim(id, x, .088, face * (wall - .053), 1.713, .136, .096, a.paint.beam, 'moulding', { detail: 2 });
      } else {
        for (const s of sides) {
          a.trim(id, x + s * .57, .66, face * (wall - .072), .109, .297, .081,
            a.paint.beam, 'wood', { pitch: -face * .38, detail: 2 });
        }
      }
    }
  }
}
