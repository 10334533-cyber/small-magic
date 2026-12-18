// The college's eight-point star repeats in the painted ceiling. The boards
// follow the roof halves. The dressed arch, hangers and tie follow the truss.
import { PI, gold, oak, trim, wedge } from './buildings-kit.js';
import { lancet, pier } from './buildings-gothic.js';

const chestnut = 0x874a2b;
const lapis = 0x34487c;
const stone = 0xe6ce9e;

export function paintedCeiling(q, roof) {
  if (q.ctx.headless) return;
  const pitch = Math.atan2(6.64, 8.2);
  const c = Math.cos(pitch),
    s = Math.sin(pitch);
  for (const f of [-1, 1]) {
    const owner = roof[f < 0 ? 0 : 1];
    // Measure from the ridge down the slope, then inwards from the roof
    // centre plane. The lining tucks into the 12 cm underside of the slate.
    const point = (r, inset, z) => [f * (r * c - inset * s), 16.76 - r * s - inset * c, z];
    const board = trim(owner, { roll: -f * pitch });
    q.add(...point(4.84, 0.139, 0), 9.72, 0.065, 21.76, lapis, 'panel', 'trim', board);
    for (const r of [2.36, 7.24])
      q.add(...point(r, 0.244, 0), 0.253, 0.218, 21.82, chestnut, 'moulding', 'trim', board);
    // Split the inlay down the slope. The two halves make one star and
    // stay between the trusses when the renderer culls each room's trim.
    for (const z of [-6.555, -2.2, 2.2, 6.555]) {
      for (const a of [-1, 1]) {
        const pose = trim(owner, { yaw: (a * PI) / 2, pitch: a * f * pitch, detail: 2 });
        q.add(...point(4.8 + a * 1.1315, 0.174, z), 4.112, 0.022, 2.263, 0x415488, 'astralRunner', 'trim', pose);
      }
    }
  }
}

export function hallTruss(q, ridge, z) {
  if (q.ctx.headless) return;
  const { add, beam } = q;
  const frame = trim(ridge);
  const fine = { ...frame, detail: 2 };
  const shaft = trim(ridge, { geometry: pier });
  const central = Math.abs(z) < 7;
  // One wraparound chestnut facing on each stone tie. A single thin
  // brass strip picks up the light along both sides of the moulding.
  add(0, 10.08, z, 14.63, 0.537, 0.679, chestnut, 'moulding', 'trim', frame);
  add(0, 9.844, z, 14.13, 0.061, 0.711, gold, 'metal', 'trim', frame);
  for (const n of [-1, 1]) {
    // Preserve the full inner profile. The second, lighter order steps
    // out from a dark painted chamfer, leaving a thin line in shadow.
    const yaw = n > 0 ? 0 : PI;
    lancet(q, ridge, 0, 6.228, z + 0.151 * n, 14.61, 4.261, 0.323, 0x665572, yaw);
    lancet(q, ridge, 0, 6.555, z + 0.332 * n, 14.86, 3.967, 0.236, 0xf2d4a2, yaw);
    if (z) add(6.89 * n, 3.25, z, 0.46, 6.5, 0.63, stone, 'stone', 'trim', shaft);
    add(6.926 * n, 6.209, z, 0.729, 0.282, 0.887, 0xa57953, 'stone', 'trim', frame);
    beam([7.1 * n, 10.312, z], [0, 16.336, z], 0.422, oak, 'wood', 'trim', frame);
    if (central) {
      add(6.892 * n, 6.415, z, 0.769, 0.178, 0.986, stone, 'stone', 'trim', frame);
      add(6.898 * n, 6.078, z, 0.592, 0.085, 0.773, gold, 'metal', 'trim', fine);
      // Only the middle arch is above a doorway. Its exposed corbel
      // tapers into the crown of the doorway instead of a full shaft.
      if (z === 0)
        add(
          6.899 * n,
          5.902,
          z,
          0.766,
          0.484,
          0.548,
          stone,
          'stone',
          'trim',
          trim(ridge, { geometry: wedge, yaw: PI / 2, roll: PI }),
        );
      beam([0, 12.673, z], [2.894 * n, 10.242, z], 0.267, chestnut, 'wood', 'trim', fine);
    }
  }
  // Keep the rose windows unobstructed at the outer two trusses.
  if (central) {
    add(0, 13.392, z, 0.312, 6.218, 0.327, chestnut, 'wood', 'trim', frame);
    add(0, 12.761, z, 0.364, 0.169, 0.397, gold, 'metal', 'trim', fine);
    add(0, 9.851, z, 0.599, 1.191, 0.989, 0xd2a368, 'stone', 'trim', frame);
    add(0, 9.307, z, 0.676, 0.259, 0.954, 0x7d4628, 'moulding', 'trim', frame);
    add(0, 9.188, z, 0.712, 0.063, 0.983, gold, 'metal', 'trim', fine);
  }
}
